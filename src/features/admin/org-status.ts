// OWNER: Saransh. Shared DB logic for changing an organisation's status (admin page and report resolution).
// Not a "use server" file: callers (already authorised as platform ADMIN) pass a transaction client.
import type { Prisma } from "@prisma/client";
import { logAudit } from "@/lib/audit";
import { canTransitionOrgStatus, statusNeedsReason, type OrgStatus } from "@/features/organisations/status";

const AUDIT: Record<string, "org.verify" | "org.reject" | "org.suspend" | "org.reinstate"> = {
  VERIFIED: "org.verify",
  REJECTED: "org.reject",
  SUSPENDED: "org.suspend",
};

const NOTIF = { VERIFIED: "ORG_VERIFIED", REJECTED: "ORG_REJECTED", SUSPENDED: "ORG_SUSPENDED" } as const;

export async function applyOrgStatus(
  tx: Prisma.TransactionClient,
  args: { orgId: string; to: Exclude<OrgStatus, "PENDING">; reason?: string; actorId: string },
) {
  const org = await tx.organisation.findUnique({ where: { id: args.orgId }, select: { id: true, name: true, slug: true, status: true, createdById: true } });
  if (!org) throw new Error("Organisation not found");
  const from = org.status as OrgStatus;
  if (!canTransitionOrgStatus(from, args.to)) throw new Error(`Can't change an organisation from ${from} to ${args.to}`);
  const reason = args.reason?.trim() ?? "";
  if (statusNeedsReason(args.to) && reason.length < 3) throw new Error("A reason is required");

  await tx.organisation.update({
    where: { id: org.id },
    data: { status: args.to, statusReason: statusNeedsReason(args.to) ? reason : null },
  });
  // One decision covers both: the creator's organiser account follows the organisation.
  if (args.to === "VERIFIED") {
    await tx.user.updateMany({
      where: { id: org.createdById, role: "ORGANISER", organiserStatus: { in: from === "REJECTED" ? ["PENDING", "REJECTED"] : ["PENDING"] } },
      data: { organiserStatus: "APPROVED" },
    });
  } else if (args.to === "REJECTED") {
    await tx.user.updateMany({
      where: {
        id: org.createdById,
        role: "ORGANISER",
        organiserStatus: "PENDING",
        organisationsCreated: { none: { status: { in: ["PENDING", "VERIFIED"] } } },
      },
      data: { organiserStatus: "REJECTED" },
    });
  }
  await logAudit(
    {
      actorId: args.actorId,
      organisationId: org.id,
      action: from === "SUSPENDED" && args.to === "VERIFIED" ? "org.reinstate" : AUDIT[args.to],
      targetType: "ORGANISATION",
      targetId: org.id,
      meta: { from, to: args.to, reason },
    },
    tx,
  );

  const owners = await tx.organisationMember.findMany({
    where: { organisationId: org.id, role: "OWNER", status: "ACTIVE" },
    select: { userId: true },
  });
  const verb = { VERIFIED: "is now verified", REJECTED: "was rejected", SUSPENDED: "was suspended" }[args.to];
  const notice = { title: `${org.name} ${verb}`, body: reason, href: `/orgs/${org.slug}` };
  if (owners.length > 0) {
    await tx.notification.createMany({
      data: owners.map((o) => ({ userId: o.userId, organisationId: org.id, type: NOTIF[args.to], ...notice })),
    });
  }
  // Callers push to devices after the transaction commits.
  return { userIds: owners.map((o) => o.userId), notice };
}
