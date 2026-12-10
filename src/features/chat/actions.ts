"use server";
// OWNER: Saransh. Chat server actions (#83, #85, #86, #87). Implements ChatApi from contract.ts.
// Permissions go through requireOrgAction (org-session.ts); zod validates every input.
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOrgAction, getOrgMembership } from "@/lib/org-session";
import { getCurrentUser } from "@/lib/session";
import { canModerateMember, canViewer } from "@/features/organisations/permissions";
import { orgAccess } from "@/features/organisations/status";
import { chatAllowed, MINOR_CHAT_BLOCKED } from "@/features/privacy/consent-db";
import { logAudit } from "@/lib/audit";
import type { ActionResult, ListMessagesResult, SendMessageResult, ChatMessage } from "./contract";
import {
  checkRateLimit,
  DEFAULT_PAGE_SIZE,
  initials,
  isRepeat,
  MAX_BODY_LENGTH,
  MAX_PAGE_SIZE,
  MUTE_MINUTES,
  muteUntil,
  normalizeBody,
  RATE_LIMIT,
  sendBlock,
} from "./limits";

const id = z.string().min(1).max(64);

type Row = {
  id: string;
  organisationId: string;
  body: string;
  createdAt: Date;
  deletedAt: Date | null;
  author: { id: string; name: string | null };
};

/** Never leaks the body of a deleted message or any email. */
function toDto(m: Row): ChatMessage {
  const deleted = m.deletedAt !== null;
  const name = m.author.name ?? "Member";
  return {
    id: m.id,
    orgId: m.organisationId,
    author: { id: m.author.id, name, initials: initials(m.author.name) },
    createdAt: m.createdAt.toISOString(),
    body: deleted ? "" : m.body,
    deleted,
  };
}

const select = {
  id: true,
  organisationId: true,
  body: true,
  createdAt: true,
  deletedAt: true,
  author: { select: { id: true, name: true } },
} as const;

/** Chat only exists for verified, non-archived organisations. */
async function chatOpen(orgId: string) {
  const org = await db.organisation.findUnique({
    where: { id: orgId },
    select: { status: true, archivedAt: true },
  });
  return !!org && orgAccess(org.status).chatEnabled && !org.archivedAt;
}

const listSchema = z
  .object({
    orgId: id,
    after: id.optional(),
    before: id.optional(),
    limit: z.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
  })
  .refine((v) => !(v.after && v.before), "Use either after or before");

/** Cursor pagination on (createdAt, id): stable and non-overlapping. Result is oldest first. */
export async function listMessages(input: unknown): Promise<ListMessagesResult> {
  const parsed = listSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const { orgId, after, before } = parsed.data;
  const limit = parsed.data.limit ?? DEFAULT_PAGE_SIZE;
  const { user: reader } = await requireOrgAction(orgId, "read_chat");
  if (!(await chatAllowed(reader))) return { ok: false, error: MINOR_CHAT_BLOCKED };
  if (!(await chatOpen(orgId))) return { ok: false, error: "Chat is not available for this organisation." };

  const cursorId = after ?? before;
  let cursorWhere = {};
  if (cursorId) {
    const c = await db.message.findFirst({
      where: { id: cursorId, organisationId: orgId },
      select: { createdAt: true, id: true },
    });
    if (!c) return { ok: false, error: "Unknown cursor." };
    const op = after ? "gt" : "lt";
    cursorWhere = {
      OR: [{ createdAt: { [op]: c.createdAt } }, { createdAt: c.createdAt, id: { [op]: c.id } }],
    };
  }
  const forward = !!after;
  const rows = await db.message.findMany({
    where: { organisationId: orgId, ...cursorWhere },
    orderBy: forward
      ? [{ createdAt: "asc" }, { id: "asc" }]
      : [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    select,
  });
  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit);
  if (!forward) page.reverse();
  return { ok: true, messages: page.map(toDto), hasMore };
}

const sendSchema = z.object({ orgId: id, body: z.string().max(MAX_BODY_LENGTH * 4) });

export async function sendMessage(orgId: unknown, body: unknown): Promise<SendMessageResult> {
  const parsed = sendSchema.safeParse({ orgId, body });
  if (!parsed.success) return { ok: false, error: "Invalid message." };
  const { user, membership } = await requireOrgAction(parsed.data.orgId, "send_chat");
  if (!membership) return { ok: false, error: "Only members can send messages." };
  if (!(await chatAllowed(user))) return { ok: false, error: MINOR_CHAT_BLOCKED };
  if (!(await chatOpen(parsed.data.orgId))) return { ok: false, error: "Chat is not available for this organisation." };

  const now = new Date();
  const blocked = sendBlock(membership, now);
  if (!blocked.ok) return blocked;
  const norm = normalizeBody(parsed.data.body);
  if (!norm.ok) return norm;

  const recent = await db.message.findMany({
    where: { authorId: user.id, createdAt: { gt: new Date(now.getTime() - RATE_LIMIT.windowMs) } },
    orderBy: { createdAt: "desc" },
    take: RATE_LIMIT.max,
    select: { createdAt: true },
  });
  const limited = checkRateLimit(recent.map((r) => r.createdAt), now);
  if (!limited.ok) return { ok: false, error: limited.error };

  const last = await db.message.findFirst({
    where: { authorId: user.id, organisationId: parsed.data.orgId, deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: { body: true },
  });
  if (isRepeat(norm.body, last?.body)) return { ok: false, error: "You just sent that exact message." };

  const row = await db.message.create({
    data: { organisationId: parsed.data.orgId, authorId: user.id, body: norm.body },
    select,
  });
  return { ok: true, message: toDto(row) };
}

/** Soft delete: the author, or a moderator+ who may act on the author (platform admins too). */
export async function deleteMessage(messageId: unknown): Promise<ActionResult> {
  const parsed = id.safeParse(messageId);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const msg = await db.message.findUnique({ where: { id: parsed.data } });
  if (!msg || msg.deletedAt) return { ok: false, error: "Message not found." };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };

  const membership = await getOrgMembership(msg.organisationId, user.id);
  const isAuthor = msg.authorId === user.id && !!membership && !membership.chatBanned;
  if (!isAuthor) {
    const { user: actor, membership: actorM } = await requireOrgAction(msg.organisationId, "moderate_chat");
    const target = await getOrgMembership(msg.organisationId, msg.authorId);
    const d = canModerateMember({
      actorId: actor.id,
      actorRole: actorM?.role ?? null,
      actorIsPlatformAdmin: actor.role === "ADMIN",
      targetId: msg.authorId,
      targetRole: target?.role ?? null,
    });
    if (!d.ok) return { ok: false, error: d.reason };
  } else if (!canViewer("read_chat", { userId: user.id, platformRole: user.role, membership })) {
    return { ok: false, error: "Not allowed." };
  }
  await db.$transaction(async (tx) => {
    await tx.message.update({ where: { id: msg.id }, data: { deletedAt: new Date(), deletedById: user.id } });
    if (!isAuthor) {
      await logAudit(
        { actorId: user.id, organisationId: msg.organisationId, action: "message.delete", targetType: "MESSAGE", targetId: msg.id, meta: { authorId: msg.authorId } },
        tx,
      );
    }
  });
  return { ok: true };
}

// ---- Moderation (#85) ----

const modSchema = z.object({ orgId: id, userId: id });

/** Shared checks for mute and ban actions. */
async function moderationGuard(orgId: string, targetUserId: string) {
  const { user, membership } = await requireOrgAction(orgId, "moderate_chat");
  const target = await getOrgMembership(orgId, targetUserId);
  if (!target) return { ok: false as const, error: "That person is not an active member." };
  const d = canModerateMember({
    actorId: user.id,
    actorRole: membership?.role ?? null,
    actorIsPlatformAdmin: user.role === "ADMIN",
    targetId: targetUserId,
    targetRole: target.role,
  });
  if (!d.ok) return { ok: false as const, error: d.reason };
  return { ok: true as const, user };
}

const muteSchema = modSchema.extend({
  minutes: z.number().refine((n) => (MUTE_MINUTES as readonly number[]).includes(n), "Invalid duration"),
});

export async function muteMember(orgId: unknown, userId: unknown, minutes: unknown): Promise<ActionResult> {
  const p = muteSchema.safeParse({ orgId, userId, minutes });
  if (!p.success) return { ok: false, error: "Invalid request." };
  const g = await moderationGuard(p.data.orgId, p.data.userId);
  if (!g.ok) return g;
  const until = muteUntil(new Date(), p.data.minutes);
  await db.$transaction(async (tx) => {
    await tx.organisationMember.update({
      where: { organisationId_userId: { organisationId: p.data.orgId, userId: p.data.userId } },
      data: { chatMutedUntil: until },
    });
    await logAudit({ actorId: g.user.id, organisationId: p.data.orgId, action: "member.chat_mute", targetType: "USER", targetId: p.data.userId, meta: { minutes: p.data.minutes } }, tx);
  });
  return { ok: true };
}

export async function unmuteMember(orgId: unknown, userId: unknown): Promise<ActionResult> {
  const p = modSchema.safeParse({ orgId, userId });
  if (!p.success) return { ok: false, error: "Invalid request." };
  const g = await moderationGuard(p.data.orgId, p.data.userId);
  if (!g.ok) return g;
  await db.$transaction(async (tx) => {
    await tx.organisationMember.update({
      where: { organisationId_userId: { organisationId: p.data.orgId, userId: p.data.userId } },
      data: { chatMutedUntil: null },
    });
    await logAudit({ actorId: g.user.id, organisationId: p.data.orgId, action: "member.chat_unmute", targetType: "USER", targetId: p.data.userId }, tx);
  });
  return { ok: true };
}

export async function setChatBan(orgId: unknown, userId: unknown, banned: unknown): Promise<ActionResult> {
  const p = modSchema.extend({ banned: z.boolean() }).safeParse({ orgId, userId, banned });
  if (!p.success) return { ok: false, error: "Invalid request." };
  const g = await moderationGuard(p.data.orgId, p.data.userId);
  if (!g.ok) return g;
  await db.$transaction(async (tx) => {
    await tx.organisationMember.update({
      where: { organisationId_userId: { organisationId: p.data.orgId, userId: p.data.userId } },
      data: { chatBanned: p.data.banned },
    });
    await logAudit({ actorId: g.user.id, organisationId: p.data.orgId, action: p.data.banned ? "member.chat_ban" : "member.chat_unban", targetType: "USER", targetId: p.data.userId }, tx);
  });
  return { ok: true };
}

const reportSchema = z.object({ messageId: id, reason: z.string().trim().min(3, "Say why").max(500) });

export async function reportMessage(messageId: unknown, reason: unknown): Promise<ActionResult> {
  const p = reportSchema.safeParse({ messageId, reason });
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Invalid request." };
  const msg = await db.message.findUnique({ where: { id: p.data.messageId } });
  if (!msg) return { ok: false, error: "Message not found." };
  const { user } = await requireOrgAction(msg.organisationId, "report_content");
  if (msg.authorId === user.id) return { ok: false, error: "You can't report your own message." };
  const existing = await db.report.findFirst({
    where: { reporterId: user.id, targetType: "MESSAGE", targetId: msg.id, status: "OPEN" },
  });
  if (!existing) {
    await db.report.create({
      data: {
        organisationId: msg.organisationId,
        reporterId: user.id,
        targetType: "MESSAGE",
        targetId: msg.id,
        reason: p.data.reason,
      },
    });
  }
  return { ok: true };
}

// ---- Unread (#87) ----

/** Mark the chat as read for the current member. Platform admins (not members) have no read state. */
export async function markChatRead(orgId: unknown): Promise<ActionResult> {
  const p = id.safeParse(orgId);
  if (!p.success) return { ok: false, error: "Invalid request." };
  const { user, membership } = await requireOrgAction(p.data, "read_chat");
  if (!membership) return { ok: true };
  await db.chatRead.upsert({
    where: { organisationId_userId: { organisationId: p.data, userId: user.id } },
    create: { organisationId: p.data, userId: user.id },
    update: { lastReadAt: new Date() },
  });
  return { ok: true };
}
