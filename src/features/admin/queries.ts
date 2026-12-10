// OWNER: Saransh. Admin-only reads (always call from a page that did requireRole("ADMIN")).
import { db } from "@/lib/db";

export function getOrganisers() {
  return db.user.findMany({
    where: { role: "ORGANISER" },
    select: { id: true, name: true, email: true, organiserStatus: true, createdAt: true },
    orderBy: [{ createdAt: "desc" }],
  });
}

export function getAllEvents() {
  return db.event.findMany({
    select: { id: true, title: true, cause: true, createdAt: true, organiser: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getStats() {
  const [users, organisers, pendingOrganisers, events, registrations] = await Promise.all([
    db.user.count({ where: { role: "USER" } }),
    db.user.count({ where: { role: "ORGANISER" } }),
    db.user.count({ where: { role: "ORGANISER", organiserStatus: "PENDING" } }),
    db.event.count(),
    db.registration.count(),
  ]);
  return { users, organisers, pendingOrganisers, events, registrations };
}

/** Newest users first; optional search on name or email (case-insensitive). Capped to keep the page light. */
export function getUsers(q?: string) {
  const needle = q?.trim();
  return db.user.findMany({
    where: needle
      ? { OR: [{ name: { contains: needle, mode: "insensitive" } }, { email: { contains: needle, mode: "insensitive" } }] }
      : undefined,
    select: { id: true, name: true, email: true, role: true, organiserStatus: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

/** Pending organisations first, then the rest (#88). */
export async function getOrganisationsForAdmin() {
  const orgs = await db.organisation.findMany({
    select: {
      id: true, name: true, slug: true, status: true, statusReason: true, createdAt: true,
      state: true, district: true, phone: true, darpanId: true, sector: true,
      createdBy: { select: { name: true, email: true } },
      _count: { select: { members: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const rank = { PENDING: 0, SUSPENDED: 1, REJECTED: 2, VERIFIED: 3 } as const;
  return orgs.sort((a, b) => rank[a.status] - rank[b.status]);
}

export async function getModerationCounts() {
  const [pendingOrgs, openReports] = await Promise.all([
    db.organisation.count({ where: { status: "PENDING" } }),
    db.report.count({ where: { status: "OPEN" } }),
  ]);
  return { pendingOrgs, openReports };
}
