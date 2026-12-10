"use server";

import { grantConsent, hiddenByDefault } from "@/features/privacy/consent-db";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { requireOrgAction } from "@/lib/org-session";
import { decideInvite } from "../rules";
import { createInviteSchema, inviteTokenSchema, revokeInviteSchema } from "../schema";
import type { ActionResult } from "./membership";

const fail = (error: string): ActionResult => ({ ok: false, error });
const DAY = 24 * 60 * 60 * 1000;

/** Admins and owners create an unguessable invite link (MEMBER or MODERATOR only). */
export async function createInvite(input: unknown): Promise<ActionResult> {
  const parsed = createInviteSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const d = parsed.data;
  const { user } = await requireOrgAction(d.organisationId, "manage_join_requests");

  await db.invite.create({
    data: {
      organisationId: d.organisationId,
      token: randomBytes(24).toString("base64url"),
      role: d.role,
      email: d.email ?? null,
      maxUses: d.maxUses ?? null,
      expiresAt: d.expiresInDays ? new Date(Date.now() + d.expiresInDays * DAY) : null,
      createdById: user.id,
    },
  });
  const org = await db.organisation.findUnique({ where: { id: d.organisationId }, select: { slug: true } });
  if (org) revalidatePath(`/orgs/${org.slug}/manage`);
  return { ok: true, message: "Invite link created" };
}

export async function revokeInvite(input: unknown): Promise<ActionResult> {
  const parsed = revokeInviteSchema.safeParse(input);
  if (!parsed.success) return fail("Invite not found");
  const invite = await db.invite.findUnique({
    where: { id: parsed.data.inviteId },
    select: { id: true, organisationId: true, organisation: { select: { slug: true } } },
  });
  if (!invite) return fail("Invite not found");
  const { user } = await requireOrgAction(invite.organisationId, "manage_join_requests");

  await db.$transaction(async (tx) => {
    const r = await tx.invite.updateMany({ where: { id: invite.id, revokedAt: null }, data: { revokedAt: new Date() } });
    if (r.count > 0) {
      await logAudit({ actorId: user.id, organisationId: invite.organisationId, action: "invite.revoke", targetType: "INVITE", targetId: invite.id }, tx);
    }
  });
  revalidatePath(`/orgs/${invite.organisation.slug}/manage`);
  return { ok: true, message: "Invite revoked" };
}

/** Redeem an invite for the signed-in user. Works for OPEN, REQUEST and INVITE_ONLY organisations. */
export async function acceptInvite(input: unknown): Promise<ActionResult> {
  const parsed = inviteTokenSchema.safeParse(input);
  if (!parsed.success) return fail("This invite link is not valid.");
  const { token } = parsed.data;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(`/invite/${token}`)}`);

  const invite = await db.invite.findUnique({ where: { token }, include: { organisation: true } });
  if (!invite) return fail("This invite link is not valid.");
  const org = invite.organisation;

  const membership = await db.organisationMember.findUnique({
    where: { organisationId_userId: { organisationId: org.id, userId: user.id } },
    select: { role: true, status: true },
  });
  const decision = decideInvite(
    { status: org.status, visibility: org.visibility, archived: !!org.archivedAt },
    invite,
    user.email,
    membership,
  );
  if (decision.kind === "deny") return fail(decision.message);
  if (decision.kind === "noop") return { ok: true, message: decision.message };

  const hidden = await hiddenByDefault(user.id); // member-list visibility is opt-in (DPDP s.6)
  try {
    await db.$transaction(async (tx) => {
      // Conditional bump so concurrent redemptions can't exceed maxUses.
      const claimed = await tx.invite.updateMany({
        where: {
          id: invite.id,
          revokedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          ...(invite.maxUses !== null ? { uses: { lt: invite.maxUses } } : {}),
        },
        data: { uses: { increment: 1 } },
      });
      if (claimed.count !== 1) throw new Error("INVITE_UNAVAILABLE");
      await tx.organisationMember.upsert({
        where: { organisationId_userId: { organisationId: org.id, userId: user.id } },
        create: { organisationId: org.id, userId: user.id, role: decision.role, status: "ACTIVE", hiddenFromList: hidden },
        update: { status: "ACTIVE", role: decision.role }, // upgrades a pending request
      });
    });
  } catch (e) {
    if (e instanceof Error && e.message === "INVITE_UNAVAILABLE") return fail("This invite link can no longer be used.");
    throw e;
  }
  await grantConsent(user.id, "ORG_JOIN_SHARING");
  revalidatePath(`/orgs/${org.slug}`);
  revalidatePath("/me/organisations");
  return { ok: true, message: `You joined ${org.name}` };
}
