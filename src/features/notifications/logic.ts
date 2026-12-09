// OWNER: Saransh. Pure notification helpers (no DB, no Next) so they can be unit tested.
import type { NotifType } from "@prisma/client";

export const FANOUT_CHUNK = 1000; // rows per createMany
export const RETENTION_DAYS = 60;
export const PAGE_SIZE = 20;
export const BELL_LATEST = 5;

export type NotificationInput = {
  type: NotifType;
  title: string;
  body?: string;
  /** In-app link (a path such as /orgs/x/announcements). */
  href?: string | null;
  organisationId?: string | null;
};

export function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export const uniq = <T>(items: readonly T[]): T[] => [...new Set(items)];

const truncate = (s: string, max: number) => (s.length > max ? s.slice(0, max - 1) + "…" : s);

/** Trim, cap lengths and only allow same-site paths as links. */
export function normalizeInput(input: NotificationInput) {
  const href = input.href && input.href.startsWith("/") && !input.href.startsWith("//") ? input.href : null;
  return {
    type: input.type,
    organisationId: input.organisationId ?? null,
    title: truncate(input.title.trim(), 140),
    body: truncate((input.body ?? "").trim(), 500),
    href,
  };
}

/** Delete read notifications older than this date. */
export function retentionCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
}

export const badgeLabel = (unread: number): string => (unread > 9 ? "9+" : String(unread));

/** Where clause that only ever matches the given user's own notification(s). */
export const ownedWhere = (userId: string, id?: string) => ({ userId, ...(id ? { id } : {}) });
