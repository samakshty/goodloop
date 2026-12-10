// Organisation reads for server components. Visibility rules live in ../rules.ts (canSeeOrg).
import type { Cause, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { canSeeOrg, type Membership } from "../rules";
import { PAGE_SIZE, type DirectoryParams } from "../schema";

const activeMembers = { _count: { select: { members: { where: { status: "ACTIVE" as const } } } } };

/** Verified, public, non-archived organisations only; never anything else. */
export async function getOrganisationDirectory(p: DirectoryParams) {
  const where: Prisma.OrganisationWhereInput = {
    status: "VERIFIED",
    visibility: "PUBLIC",
    archivedAt: null,
    ...(p.q ? { name: { contains: p.q, mode: "insensitive" } } : {}),
    ...(p.cause ? { causes: { has: p.cause as Cause } } : {}),
    ...(p.location ? { address: { contains: p.location, mode: "insensitive" } } : {}),
  };
  const [items, total] = await Promise.all([
    db.organisation.findMany({
      where,
      orderBy: [{ name: "asc" }, { id: "asc" }],
      skip: (p.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: { id: true, name: true, slug: true, description: true, causes: true, address: true, logoUrl: true, ...activeMembers },
    }),
    db.organisation.count({ where }),
  ]);
  return { items, total, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/**
 * The organisation for a profile page plus what the current viewer may do with it.
 * Returns null when it doesn't exist or the viewer isn't allowed to see it (render a 404).
 */
export async function getOrganisationForViewer(slug: string) {
  const org = await db.organisation.findUnique({
    where: { slug },
    include: activeMembers,
  });
  if (!org) return null;

  const user = await getCurrentUser();
  // Raw membership (any status) so the UI can show "request pending".
  const membership: Membership = user
    ? await db.organisationMember.findUnique({
        where: { organisationId_userId: { organisationId: org.id, userId: user.id } },
        select: { role: true, status: true },
      })
    : null;

  const facts = { status: org.status, visibility: org.visibility, archived: !!org.archivedAt };
  if (!canSeeOrg(facts, { platformRole: user?.role, membership })) return null;
  return { org, user, membership, facts, isPlatformAdmin: user?.role === "ADMIN" };
}

export function getUpcomingOrgEvents(organisationId: string, take = 10) {
  return db.event.findMany({
    where: { organisationId, status: "PUBLISHED", startsAt: { gte: new Date() } },
    orderBy: { startsAt: "asc" },
    take,
    select: { id: true, title: true, startsAt: true, address: true, cause: true },
  });
}

/** Organisations the signed-in user belongs to (ACTIVE) or has asked to join (PENDING). Banned rows are hidden. */
export async function getMyOrganisations(userId: string) {
  const rows = await db.organisationMember.findMany({
    where: { userId, status: { in: ["ACTIVE", "PENDING"] } },
    orderBy: { joinedAt: "desc" },
    select: {
      role: true,
      status: true,
      joinedAt: true,
      organisation: { select: { id: true, name: true, slug: true, status: true, archivedAt: true, ...activeMembers } },
    },
  });
  return {
    memberships: rows.filter((r) => r.status === "ACTIVE"),
    pending: rows.filter((r) => r.status === "PENDING"),
  };
}

/** Invite plus its organisation, looked up by the secret token. The token is never returned to other pages. */
export function getInviteByToken(token: string) {
  return db.invite.findUnique({
    where: { token },
    include: { organisation: { select: { id: true, name: true, slug: true, description: true, causes: true, logoUrl: true, status: true, visibility: true, archivedAt: true } } },
  });
}

/** Invites for the (admin-only) manage UI. Caller must have passed requireOrgAction(orgId, "manage_join_requests"). */
export function listInvites(organisationId: string) {
  return db.invite.findMany({
    where: { organisationId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, token: true, role: true, email: true, maxUses: true, uses: true, expiresAt: true, revokedAt: true, createdAt: true },
  });
}

/** Active members with the fields the member list needs (names only; callers apply visibleMembers). */
export function getOrgMembersForList(organisationId: string) {
  return db.organisationMember.findMany({
    where: { organisationId, status: "ACTIVE" },
    orderBy: { joinedAt: "asc" },
    take: 200,
    select: { userId: true, status: true, hiddenFromList: true, role: true, user: { select: { name: true } } },
  });
}
