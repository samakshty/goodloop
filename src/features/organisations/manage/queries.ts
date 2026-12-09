// Read queries for the org admin area.
import { db } from "@/lib/db";

export const getOrgBySlug = (slug: string) => db.organisation.findUnique({ where: { slug } });

export const countPendingRequests = (organisationId: string) =>
  db.organisationMember.count({ where: { organisationId, status: "PENDING" } });

export function listMembers(organisationId: string, q?: string) {
  const term = q?.trim();
  return db.organisationMember.findMany({
    where: {
      organisationId,
      status: { in: ["ACTIVE", "BANNED"] },
      ...(term
        ? { user: { OR: [{ name: { contains: term, mode: "insensitive" } }, { email: { contains: term, mode: "insensitive" } }] } }
        : {}),
    },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: [{ joinedAt: "asc" }],
    take: 300,
  });
}

export const listPendingRequests = (organisationId: string) =>
  db.organisationMember.findMany({
    where: { organisationId, status: "PENDING" },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { joinedAt: "asc" },
  });

export const listOrgEvents = (organisationId: string) =>
  db.event.findMany({
    where: { organisationId },
    include: { _count: { select: { registrations: true } } },
    orderBy: { startsAt: "desc" },
  });
