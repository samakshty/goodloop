// OWNER: Saransh. Chat unread counts (#87). Counts other people's undeleted messages newer than ChatRead.lastReadAt
// (or the join date when the member never opened the chat).
import { db } from "@/lib/db";

/** Unread count for one org and user (0 when not an active member). */
export async function getUnreadCount(orgId: string, userId: string): Promise<number> {
  const m = await db.organisationMember.findUnique({
    where: { organisationId_userId: { organisationId: orgId, userId } },
    select: { status: true, joinedAt: true },
  });
  if (!m || m.status !== "ACTIVE") return 0;
  const read = await db.chatRead.findUnique({
    where: { organisationId_userId: { organisationId: orgId, userId } },
    select: { lastReadAt: true },
  });
  return db.message.count({
    where: {
      organisationId: orgId,
      authorId: { not: userId },
      deletedAt: null,
      createdAt: { gt: read?.lastReadAt ?? m.joinedAt },
    },
  });
}

/** Unread counts for all of a user's active orgs, keyed by organisation id. */
export async function getUnreadCounts(userId: string): Promise<Record<string, number>> {
  const memberships = await db.organisationMember.findMany({
    where: { userId, status: "ACTIVE", organisation: { status: "VERIFIED", archivedAt: null } },
    select: { organisationId: true },
  });
  const entries = await Promise.all(
    memberships.map(async (m) => [m.organisationId, await getUnreadCount(m.organisationId, userId)] as const),
  );
  return Object.fromEntries(entries);
}
