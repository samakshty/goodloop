// OWNER: Aditya. Reads for volunteer hours. Callers must already have passed requireOrgRole (roster) or be the volunteer (totals).
import { db } from "@/lib/db";
import { summarise } from "./totals";

/** Events of the org that have started (attendance can only be recorded for those). */
export const getOrgPastEvents = (organisationId: string) =>
  db.event.findMany({
    where: { organisationId, status: { not: "DRAFT" }, startsAt: { lte: new Date() } },
    orderBy: { startsAt: "desc" },
    select: { id: true, title: true, startsAt: true },
    take: 100,
  });

/** Roster for one event, only if the event belongs to `organisationId`. */
export async function getEventRoster(organisationId: string, eventId: string) {
  const event = await db.event.findFirst({
    where: { id: eventId, organisationId },
    select: { id: true, title: true, startsAt: true },
  });
  if (!event) return null;
  const rows = await db.registration.findMany({
    where: { eventId },
    orderBy: { createdAt: "asc" },
    select: { id: true, user: { select: { name: true, email: true } }, attendance: { select: { attended: true, minutes: true } } },
  });
  return {
    event,
    roster: rows.map((r) => ({
      registrationId: r.id,
      name: r.user.name,
      email: r.user.email,
      recorded: !!r.attendance,
      attended: r.attendance?.attended ?? false,
      minutes: r.attendance?.minutes ?? 0,
    })),
  };
}

/** A volunteer's own total hours and events attended. */
export async function getMyHours(userId: string) {
  const rows = await db.attendance.findMany({
    where: { registration: { userId } },
    select: { attended: true, minutes: true },
  });
  return summarise(rows);
}
