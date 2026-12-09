// OWNER: Aditya. Queries for organiser area.
import { db } from "@/lib/db";
import { canManageEvent } from "./access";

type AccessUser = { id: string; role: "USER" | "ORGANISER" | "ADMIN"; organiserStatus: string };

/** Organisations where the user is an ACTIVE ADMIN or OWNER (can host events), not archived. */
export async function getManageableOrgs(userId: string) {
  const rows = await db.organisationMember.findMany({
    where: {
      userId,
      status: "ACTIVE",
      role: { in: ["ADMIN", "OWNER"] },
      organisation: { archivedAt: null },
    },
    select: { organisation: { select: { id: true, name: true } } },
    orderBy: { organisation: { name: "asc" } },
  });
  return rows.map((r) => r.organisation);
}

/** Events the user created plus events of organisations they administer. */
export async function getOrganiserEvents(organiserId: string) {
  const orgs = await getManageableOrgs(organiserId);
  return db.event.findMany({
    where: {
      OR: [{ organiserId }, { organisationId: { in: orgs.map((o) => o.id) } }],
    },
    include: {
      _count: {
        select: { registrations: true },
      },
      organisation: { select: { id: true, name: true, slug: true } },
    },
    orderBy: { startsAt: "asc" },
  });
}

/**
 * The event if `user` may manage it (creator, or admin/owner of its organisation), else null.
 * The one ownership check used by pages and actions.
 */
export async function getManageableEvent(id: string, user: AccessUser) {
  const event = await db.event.findUnique({ where: { id } });
  if (!event) return null;
  let orgRole = null;
  if (event.organisationId) {
    const m = await db.organisationMember.findUnique({
      where: { organisationId_userId: { organisationId: event.organisationId, userId: user.id } },
    });
    orgRole = m && m.status === "ACTIVE" ? m.role : null;
  }
  return canManageEvent({ user, event, orgRole }) ? event : null;
}
