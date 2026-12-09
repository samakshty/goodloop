// OWNER: Aditya. Pure analytics maths (no DB, no Next). Dates are bucketed in UTC.
import { z } from "zod";

export const rangeSchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type Range = { from: Date; to: Date };

/** Default window is the last 90 days. Invalid or reversed input falls back to the default. */
export function parseRange(raw: { from?: string; to?: string }, now = new Date()): Range {
  const fallback = { from: new Date(now.getTime() - 90 * 86_400_000), to: now };
  const p = rangeSchema.safeParse(raw);
  if (!p.success) return fallback;
  const from = p.data.from ? new Date(`${p.data.from}T00:00:00.000Z`) : fallback.from;
  const to = p.data.to ? new Date(`${p.data.to}T23:59:59.999Z`) : fallback.to;
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) return fallback;
  return { from, to };
}

/** Monday (UTC) of the week containing `d`, as yyyy-mm-dd. */
export function weekStart(d: Date): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.toISOString().slice(0, 10);
}

/**
 * Cumulative active members per week across the range. `baseline` is how many joined before the
 * range, so the series ends at the real total.
 */
export function memberGrowth(joinedAt: Date[], range: Range, baseline = 0): { week: string; total: number }[] {
  const perWeek = new Map<string, number>();
  for (const d of joinedAt) if (d >= range.from && d <= range.to) perWeek.set(weekStart(d), (perWeek.get(weekStart(d)) ?? 0) + 1);
  const out: { week: string; total: number }[] = [];
  let total = baseline;
  const cursor = new Date(`${weekStart(range.from)}T00:00:00.000Z`);
  const last = weekStart(range.to);
  for (let i = 0; i < 600; i++) {
    const key = cursor.toISOString().slice(0, 10);
    total += perWeek.get(key) ?? 0;
    out.push({ week: key, total });
    if (key >= last) break;
    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }
  return out;
}

/** Attended / recorded, as a whole percent; null when nothing has been recorded. */
export function attendanceRate(attended: number, recorded: number): number | null {
  if (recorded <= 0) return null;
  return Math.round((attended / recorded) * 100);
}

export type EventStat = { id: string; title: string; registrations: number; recorded: number; attended: number };

/** Largest registration counts first; each row gets its own attendance rate. */
export function perEventStats(events: EventStat[]) {
  return [...events]
    .sort((a, b) => b.registrations - a.registrations || a.title.localeCompare(b.title))
    .map((e) => ({ ...e, rate: attendanceRate(e.attended, e.recorded) }));
}
