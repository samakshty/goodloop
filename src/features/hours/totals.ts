// OWNER: Aditya. Pure volunteer-hours logic: parsing, totals and CSV (no DB, no Next).
import { z } from "zod";
import { sanitizeForCsv } from "@/features/events/csv";

export const MAX_MINUTES = 24 * 60;

/** "1.5", "2", "1:30" -> whole minutes; null when invalid or outside 0..24h. */
export function parseHours(input: string): number | null {
  const s = input.trim();
  let minutes: number;
  const hm = /^(\d{1,2}):([0-5]\d)$/.exec(s);
  if (hm) minutes = Number(hm[1]) * 60 + Number(hm[2]);
  else if (/^\d+(\.\d+)?$/.test(s)) minutes = Math.round(Number(s) * 60);
  else return null;
  return minutes >= 0 && minutes <= MAX_MINUTES ? minutes : null;
}

/** 90 -> "1h 30m", 120 -> "2h", 45 -> "45m", 0 -> "0h". */
export function formatMinutes(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0 && r === 0) return "0h";
  return [h ? `${h}h` : "", r ? `${r}m` : ""].filter(Boolean).join(" ");
}

export type AttendanceLike = { attended: boolean; minutes: number };

/** Only attended records count; an absent person's minutes are ignored. */
export function summarise(records: AttendanceLike[]) {
  const attended = records.filter((r) => r.attended);
  return { events: attended.length, minutes: attended.reduce((n, r) => n + r.minutes, 0) };
}

export const attendanceSchema = z.object({
  eventId: z.string().min(1).max(64),
  registrationId: z.string().min(1).max(64),
  attended: z.enum(["on", "off"]).transform((v) => v === "on"),
  hours: z.string().max(10),
});

const csvCell = (v: string) => `"${sanitizeForCsv(v).replace(/"/g, '""')}"`;

export type HoursRow = { name: string | null; email: string; attended: boolean; minutes: number };

/** CSV with every text cell neutralised against spreadsheet formula injection. */
export function hoursCsv(rows: HoursRow[]): string {
  const header = ["Volunteer", "Email", "Attended", "Hours"].join(",");
  const lines = rows.map((r) =>
    [csvCell(r.name ?? "Anonymous"), csvCell(r.email), r.attended ? "Yes" : "No", (r.minutes / 60).toFixed(2)].join(","),
  );
  return [header, ...lines].join("\n");
}
