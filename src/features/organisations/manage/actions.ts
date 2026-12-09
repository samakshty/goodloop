"use server";

// Org admin server actions (#70, #71, #73). Every action: zod, requireOrgRole, pure rule check, then write.
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireOrgRole } from "@/lib/org-session";
import {
  archiveSchema,
  memberRefSchema,
  roleChangeSchema,
  settingsSchema,
  transferSchema,
  type ManageResult,
} from "./schema";
import {
  decideArchive,
  decideBan,
  decideEditSettings,
  decideJoinRequest,
  decideRemove,
  decideRoleChange,
  decideTransfer,
  decideUnban,
} from "./rules";
import { logAudit } from "@/lib/audit";
import { notifyJoinDecision, notifyRoleChanged } from "./notify";

const fail = (error: string): ManageResult => ({ ok: false, error });
const done = (): ManageResult => ({ ok: true });
const invalid = () => fail("Invalid request");

async function load(organisationId: string, memberId: string) {
  const [org, target] = await Promise.all([
    db.organisation.findUnique({ where: { id: organisationId }, select: { id: true, slug: true, archivedAt: true } }),
    db.organisationMember.findFirst({ where: { id: memberId, organisationId } }),
  ]);
  return { org, target };
}

const refresh = (slug: string) => {
  revalidatePath(`/orgs/${slug}/manage`, "layout");
  revalidatePath(`/orgs/${slug}`);
};

const ownerCountOf = (tx: Prisma.TransactionClient, organisationId: string) =>
  tx.organisationMember.count({ where: { organisationId, role: "OWNER", status: "ACTIVE" } });

export async function changeMemberRole(input: unknown): Promise<ManageResult> {
  const p = roleChangeSchema.safeParse(input);
  if (!p.success) return invalid();
  const { organisationId, memberId, role } = p.data;
  const { user, membership } = await requireOrgRole(organisationId, "ADMIN");
  const { org, target } = await load(organisationId, memberId);
  if (!org || !target) return fail("Member not found");
  if (org.archivedAt) return fail("This organisation is archived and read-only");

  const result = await db.$transaction(async (tx) => {
    const decision = decideRoleChange({
      actorId: user.id,
      actorRole: membership.role,
      targetId: target.userId,
      targetRole: target.role,
      targetStatus: target.status,
      newRole: role,
      ownerCount: await ownerCountOf(tx, organisationId),
    });
    if (!decision.ok) return fail(decision.reason);
    await tx.organisationMember.update({ where: { id: target.id }, data: { role } });
    await logAudit({ actorId: user.id, organisationId, action: "member.role_change", targetType: "MEMBER", targetId: target.userId, meta: { from: target.role, to: role } }, tx);
    return done();
  });
  if (!result.ok) return result;
  await notifyRoleChanged({ organisationId, userId: target.userId, role });
  refresh(org.slug);
  return result;
}

export async function removeMember(input: unknown): Promise<ManageResult> {
  const p = memberRefSchema.safeParse(input);
  if (!p.success) return invalid();
  const { organisationId, memberId } = p.data;
  const { user, membership } = await requireOrgRole(organisationId, "ADMIN");
  const { org, target } = await load(organisationId, memberId);
  if (!org || !target) return fail("Member not found");
  if (org.archivedAt) return fail("This organisation is archived and read-only");

  const result = await db.$transaction(async (tx) => {
    const decision = decideRemove({
      actorId: user.id,
      actorRole: membership.role,
      targetId: target.userId,
      targetRole: target.role,
      targetStatus: target.status,
      ownerCount: await ownerCountOf(tx, organisationId),
    });
    if (!decision.ok) return fail(decision.reason);
    await tx.organisationMember.delete({ where: { id: target.id } });
    await logAudit({ actorId: user.id, organisationId, action: "member.remove", targetType: "MEMBER", targetId: target.userId, meta: { role: target.role } }, tx);
    return done();
  });
  if (!result.ok) return result;
  refresh(org.slug);
  return result;
}

export async function banMember(input: unknown): Promise<ManageResult> {
  const p = memberRefSchema.safeParse(input);
  if (!p.success) return invalid();
  const { organisationId, memberId } = p.data;
  const { user, membership } = await requireOrgRole(organisationId, "ADMIN");
  const { org, target } = await load(organisationId, memberId);
  if (!org || !target) return fail("Member not found");
  if (org.archivedAt) return fail("This organisation is archived and read-only");

  const result = await db.$transaction(async (tx) => {
    const decision = decideBan({
      actorId: user.id,
      actorRole: membership.role,
      targetId: target.userId,
      targetRole: target.role,
      targetStatus: target.status,
      ownerCount: await ownerCountOf(tx, organisationId),
    });
    if (!decision.ok) return fail(decision.reason);
    await tx.organisationMember.update({ where: { id: target.id }, data: { status: "BANNED", role: "MEMBER" } });
    await logAudit({ actorId: user.id, organisationId, action: "member.ban", targetType: "MEMBER", targetId: target.userId }, tx);
    return done();
  });
  if (!result.ok) return result;
  refresh(org.slug);
  return result;
}

export async function unbanMember(input: unknown): Promise<ManageResult> {
  const p = memberRefSchema.safeParse(input);
  if (!p.success) return invalid();
  const { organisationId, memberId } = p.data;
  const { user, membership } = await requireOrgRole(organisationId, "ADMIN");
  const { org, target } = await load(organisationId, memberId);
  if (!org || !target) return fail("Member not found");
  if (org.archivedAt) return fail("This organisation is archived and read-only");
  const decision = decideUnban({ actorId: user.id, actorRole: membership.role, targetStatus: target.status });
  if (!decision.ok) return fail(decision.reason);
  await db.$transaction(async (tx) => {
    await tx.organisationMember.update({ where: { id: target.id }, data: { status: "ACTIVE" } });
    await logAudit({ actorId: user.id, organisationId, action: "member.unban", targetType: "MEMBER", targetId: target.userId }, tx);
  });
  refresh(org.slug);
  return done();
}

async function decideRequest(input: unknown, approve: boolean): Promise<ManageResult> {
  const p = memberRefSchema.safeParse(input);
  if (!p.success) return invalid();
  const { organisationId, memberId } = p.data;
  const { user, membership } = await requireOrgRole(organisationId, "ADMIN");
  const { org, target } = await load(organisationId, memberId);
  if (!org || !target) return fail("Request not found");
  if (org.archivedAt) return fail("This organisation is archived and read-only");
  const decision = decideJoinRequest({ actorId: user.id, actorRole: membership.role, targetStatus: target.status });
  if (!decision.ok) return fail(decision.reason);

  // Conditional write so a double click or two admins can't both act on one request.
  const handled = await db.$transaction(async (tx) => {
    const res = approve
      ? await tx.organisationMember.updateMany({
          where: { id: target.id, status: "PENDING" },
          data: { status: "ACTIVE", role: "MEMBER", joinedAt: new Date() },
        })
      : await tx.organisationMember.deleteMany({ where: { id: target.id, status: "PENDING" } });
    if (res.count === 0) return false;
    await logAudit({ actorId: user.id, organisationId, action: approve ? "request.approve" : "request.deny", targetType: "MEMBER", targetId: target.userId }, tx);
    return true;
  });
  if (!handled) return fail("That request has already been handled");

  await notifyJoinDecision({ organisationId, userId: target.userId, approved: approve });
  refresh(org.slug);
  return done();
}

export async function approveRequest(input: unknown) {
  return decideRequest(input, true);
}
export async function denyRequest(input: unknown) {
  return decideRequest(input, false);
}

export async function updateOrgSettings(input: unknown): Promise<ManageResult | { ok: false; error: string; fieldErrors: Record<string, string> }> {
  const p = settingsSchema.safeParse(input);
  if (!p.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of p.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, error: "Please correct the errors in the form.", fieldErrors };
  }
  const { organisationId, ...data } = p.data;
  const { user, membership } = await requireOrgRole(organisationId, "ADMIN");
  const org = await db.organisation.findUnique({ where: { id: organisationId } });
  if (!org) return fail("Organisation not found");
  const decision = decideEditSettings({ actorRole: membership.role, archivedAt: org.archivedAt });
  if (!decision.ok) return fail(decision.reason);

  await db.$transaction(async (tx) => {
    await tx.organisation.update({ where: { id: organisationId }, data });
    await logAudit({ actorId: user.id, organisationId, action: "org.settings_update", targetType: "ORGANISATION", targetId: organisationId, meta: { previousName: org.name } }, tx);
  });
  refresh(org.slug);
  return done();
}

export async function transferOwnership(input: unknown): Promise<ManageResult> {
  const p = transferSchema.safeParse(input);
  if (!p.success) return invalid();
  const { organisationId, memberId, confirm } = p.data;
  const { user, membership } = await requireOrgRole(organisationId, "OWNER");
  const { org, target } = await load(organisationId, memberId);
  if (!org || !target) return fail("Member not found");
  if (org.archivedAt) return fail("This organisation is archived and read-only");
  if (confirm !== org.slug) return fail("Type the organisation address to confirm");
  const decision = decideTransfer({
    actorId: user.id,
    actorRole: membership.role,
    targetId: target.userId,
    targetRole: target.role,
    targetStatus: target.status,
  });
  if (!decision.ok) return fail(decision.reason);

  await db.$transaction(async (tx) => {
    await tx.organisationMember.update({ where: { id: target.id }, data: { role: "OWNER" } });
    await tx.organisationMember.update({ where: { id: membership.id }, data: { role: "ADMIN" } });
    await logAudit({ actorId: user.id, organisationId, action: "org.transfer", targetType: "MEMBER", targetId: target.userId }, tx);
  });
  await notifyRoleChanged({ organisationId, userId: target.userId, role: "OWNER" });
  refresh(org.slug);
  return done();
}

export async function archiveOrganisation(input: unknown): Promise<ManageResult> {
  const p = archiveSchema.safeParse(input);
  if (!p.success) return invalid();
  const { organisationId, confirm } = p.data;
  const { user, membership } = await requireOrgRole(organisationId, "OWNER");
  const org = await db.organisation.findUnique({ where: { id: organisationId } });
  if (!org) return fail("Organisation not found");
  if (confirm !== org.slug) return fail("Type the organisation address to confirm");
  const decision = decideArchive({ actorRole: membership.role, archivedAt: org.archivedAt });
  if (!decision.ok) return fail(decision.reason);

  await db.$transaction(async (tx) => {
    await tx.organisation.update({ where: { id: organisationId }, data: { archivedAt: new Date() } });
    await logAudit({ actorId: user.id, organisationId, action: "org.archive", targetType: "ORGANISATION", targetId: organisationId }, tx);
  });
  refresh(org.slug);
  revalidatePath("/orgs");
  return done();
}
