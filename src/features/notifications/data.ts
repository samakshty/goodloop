// OWNER: Saransh. Notification creation (single and batched fan-out) and own-notification reads/writes (#80).
// Other features call notifyUser / notifyMany / notifyOrgMembers; they never write to the table directly.
import { db } from "@/lib/db";
import { usersWithConsent } from "@/features/privacy/consent-db";
import { pushToUsers } from "@/features/push/send";
import { composeEmail, EMAILABLE, sendEmails } from "./email";
import {
  BELL_LATEST,
  chunk,
  FANOUT_CHUNK,
  normalizeInput,
  ownedWhere,
  PAGE_SIZE,
  retentionCutoff,
  uniq,
  type NotificationInput,
} from "./logic";

export type { NotificationInput } from "./logic";

/** Email the recipients of an emailable notification. Never throws. */
async function emailRecipients(userIds: string[], n: ReturnType<typeof normalizeInput>) {
  if (!EMAILABLE.has(n.type) || userIds.length === 0) return;
  try {
    // DPDP s.6: only people who opted in to email get one (in-app notifications are unaffected).
    const optedIn = await usersWithConsent(userIds, "EMAIL_NOTIFICATIONS");
    const users = await db.user.findMany({ where: { id: { in: userIds.filter((id) => optedIn.has(id)) } }, select: { email: true } });
    await sendEmails(users.map((u) => u.email), composeEmail(n));
  } catch (e) {
    console.error("[email] fan-out failed", e);
  }
}

/** Fan one notification out to many users with batched inserts (one query per FANOUT_CHUNK users). */
export async function notifyMany(userIds: readonly string[], input: NotificationInput): Promise<number> {
  const ids = uniq(userIds);
  if (ids.length === 0) return 0;
  const n = normalizeInput(input);
  for (const part of chunk(ids, FANOUT_CHUNK)) {
    await db.notification.createMany({ data: part.map((userId) => ({ userId, ...n })) });
  }
  await Promise.all([emailRecipients(ids, n), pushToUsers(ids, n)]);
  return ids.length;
}

export const notifyUser = (userId: string, input: NotificationInput) => notifyMany([userId], input);

/** Notify every ACTIVE member of an organisation (optionally skipping e.g. the author). */
export async function notifyOrgMembers(
  orgId: string,
  input: Omit<NotificationInput, "organisationId">,
  opts: { excludeUserIds?: string[] } = {},
): Promise<number> {
  const members = await db.organisationMember.findMany({
    where: { organisationId: orgId, status: "ACTIVE" },
    select: { userId: true },
  });
  const skip = new Set(opts.excludeUserIds ?? []);
  return notifyMany(
    members.map((m) => m.userId).filter((id) => !skip.has(id)),
    { ...input, organisationId: orgId },
  );
}

type OrgRef = { id: string; name: string; slug: string };

/** Hooks for the join and role-management actions (other lanes call these after their DB write). */
export const notifyJoinDecision = (userId: string, org: OrgRef, approved: boolean) =>
  notifyUser(userId, {
    type: approved ? "JOIN_APPROVED" : "JOIN_REJECTED",
    organisationId: org.id,
    title: approved ? `You joined ${org.name}` : `Your request to join ${org.name} was declined`,
    href: approved ? `/orgs/${org.slug}` : null,
  });

export const notifyRoleChanged = (userId: string, org: OrgRef, newRole: string) =>
  notifyUser(userId, {
    type: "ROLE_CHANGED",
    organisationId: org.id,
    title: `Your role in ${org.name} is now ${newRole.toLowerCase()}`,
    href: `/orgs/${org.slug}`,
  });

// ---- Reads and writes scoped to the signed-in user (callers pass the session user's id) ----

export const getUnreadCount = (userId: string) =>
  db.notification.count({ where: { ...ownedWhere(userId), readAt: null } });

export const getLatestNotifications = (userId: string, take = BELL_LATEST) =>
  db.notification.findMany({ where: ownedWhere(userId), orderBy: { createdAt: "desc" }, take });

export async function listNotifications(userId: string, page: number) {
  const p = Math.max(1, Math.floor(page) || 1);
  const [items, total] = await Promise.all([
    db.notification.findMany({
      where: ownedWhere(userId),
      orderBy: { createdAt: "desc" },
      skip: (p - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.notification.count({ where: ownedWhere(userId) }),
  ]);
  return { items, total, page: p, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export const markRead = (userId: string, id: string) =>
  db.notification.updateMany({ where: { ...ownedWhere(userId, id), readAt: null }, data: { readAt: new Date() } });

export const markAllRead = (userId: string) =>
  db.notification.updateMany({ where: { ...ownedWhere(userId), readAt: null }, data: { readAt: new Date() } });

/** Retention: delete read notifications older than 60 days (all users, or just one). */
export const purgeReadNotifications = (opts: { userId?: string; now?: Date } = {}) =>
  db.notification.deleteMany({
    where: { readAt: { not: null, lt: retentionCutoff(opts.now) }, ...(opts.userId ? ownedWhere(opts.userId) : {}) },
  });
