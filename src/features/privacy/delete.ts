// OWNER: Saransh. Account deletion (DB). Keep in step with USER_REFERENCES in rules.ts (a test enforces it).
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { DELETED_USER_EMAIL, DELETED_USER_NAME, planAccountDeletion } from "./rules";

/**
 * Deletes the user and everything that cascades (memberships, registrations, notifications, reports filed...).
 * Chat messages, announcements and organisations they created are re-pointed at a placeholder "Deleted user"
 * so conversations stay readable but anonymous. Events of an organisation go to another active owner.
 */
export async function deleteAccount(userId: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
    if (!user) return { ok: false as const, reason: "Account not found" };

    const mine = await tx.organisationMember.findMany({ where: { userId }, select: { organisationId: true, role: true, status: true } });
    const memberships = await Promise.all(
      mine.map(async (m) => ({
        ...m,
        activeOwnerCount: await tx.organisationMember.count({ where: { organisationId: m.organisationId, role: "OWNER", status: "ACTIVE" } }),
      })),
    );
    const plan = planAccountDeletion({ role: user.role, memberships });
    if (!plan.ok) return { ok: false as const, reason: plan.reason };

    const ghost = await tx.user.upsert({
      where: { email: DELETED_USER_EMAIL },
      update: {},
      create: { email: DELETED_USER_EMAIL, name: DELETED_USER_NAME },
      select: { id: true },
    });
    await tx.message.updateMany({ where: { authorId: userId }, data: { authorId: ghost.id } });
    await tx.announcement.updateMany({ where: { authorId: userId }, data: { authorId: ghost.id } });
    await tx.organisation.updateMany({ where: { createdById: userId }, data: { createdById: ghost.id } });

    const orgEvents = await tx.event.findMany({ where: { organiserId: userId, organisationId: { not: null } }, select: { id: true, organisationId: true } });
    for (const e of orgEvents) {
      const owner = await tx.organisationMember.findFirst({
        where: { organisationId: e.organisationId!, role: "OWNER", status: "ACTIVE", userId: { not: userId } },
        select: { userId: true },
      });
      await tx.event.update({ where: { id: e.id }, data: { organiserId: owner?.userId ?? ghost.id } });
    }

    await logAudit({ action: "user.delete", targetType: "USER", targetId: userId }, tx);
    await tx.user.delete({ where: { id: userId } });
    return { ok: true as const };
  });
}
