// OWNER: Aditya. Public reads for drives: progress is shown to everyone, but only for published events.
import { db } from "@/lib/db";

const publicSelect = { kind: true, goalLabel: true, goalAmount: true, collectedAmount: true } as const;

export const getDriveForEvent = (eventId: string) =>
  db.drive.findFirst({ where: { eventId, event: { status: "PUBLISHED" } }, select: publicSelect });

/** Drives of an organisation's published events, soonest event first (for the org profile). */
export const getOrgDrives = (organisationId: string) =>
  db.drive.findMany({
    where: { event: { organisationId, status: "PUBLISHED" } },
    orderBy: { event: { startsAt: "asc" } },
    select: { ...publicSelect, event: { select: { id: true, title: true, startsAt: true } } },
  });

/** All events of an org with their drive, for the admin page (every status). */
export const getOrgEventsWithDrive = (organisationId: string) =>
  db.event.findMany({
    where: { organisationId },
    orderBy: { startsAt: "desc" },
    select: { id: true, title: true, startsAt: true, status: true, drive: { select: publicSelect } },
  });
