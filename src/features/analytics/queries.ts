// OWNER: Aditya. Organisation analytics reads. Callers must have passed requireOrgRole(orgId, "ADMIN").
import { db } from "@/lib/db";
import { memberGrowth, perEventStats, type Range } from "./compute";

export async function getOrgAnalytics(organisationId: string, range: Range) {
  const [activeMembers, baseline, joins, events] = await Promise.all([
    db.organisationMember.count({ where: { organisationId, status: "ACTIVE" } }),
    db.organisationMember.count({ where: { organisationId, status: "ACTIVE", joinedAt: { lt: range.from } } }),
    db.organisationMember.findMany({
      where: { organisationId, status: "ACTIVE", joinedAt: { gte: range.from, lte: range.to } },
      select: { joinedAt: true },
    }),
    db.event.findMany({
      where: { organisationId, status: { not: "DRAFT" }, startsAt: { gte: range.from, lte: range.to } },
      select: { id: true, title: true, registrations: { select: { attendance: { select: { attended: true } } } } },
    }),
  ]);

  const stats = perEventStats(
    events.map((e) => {
      const recs = e.registrations.map((r) => r.attendance).filter((a) => a !== null);
      return {
        id: e.id,
        title: e.title,
        registrations: e.registrations.length,
        recorded: recs.length,
        attended: recs.filter((a) => a.attended).length,
      };
    }),
  );
  const recorded = stats.reduce((n, s) => n + s.recorded, 0);
  const attended = stats.reduce((n, s) => n + s.attended, 0);

  return {
    activeMembers,
    growth: memberGrowth(joins.map((j) => j.joinedAt), range, baseline),
    newMembers: joins.length,
    events: stats,
    totalRegistrations: stats.reduce((n, s) => n + s.registrations, 0),
    recorded,
    attended,
  };
}
