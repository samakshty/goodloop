// OWNER: Saransh. Storage limitation (s.8(7)): retention periods and cutoff helpers. Pure.
// Documented in docs/DPDP_COMPLIANCE.md. Nothing here is scheduled: run scripts/purge-retention.ts by hand or from a cron you add.
const DAY = 24 * 60 * 60 * 1000;

export const RETENTION_DAYS = {
  /** Account with no sign-in for this long is deleted (after the notice period). */
  inactiveAccount: 365 * 3,
  /** Warn this long before deleting an inactive account (Rules 2025 r.8 uses 48 hours for the classes it covers; we give more). */
  inactiveNotice: 30,
  /** Read notifications. */
  readNotification: 60,
  /** Chat messages. */
  chatMessage: 365 * 2,
  /** Audit rows. Never below 365: Rules 2025 require logs kept for at least one year. Audit meta must not hold PII. */
  auditLog: 365 * 2,
  /** Resolved grievances (after resolution). */
  resolvedGrievance: 365 * 3,
} as const;

export const MIN_LOG_RETENTION_DAYS = 365;

export const cutoff = (days: number, now: Date = new Date()): Date => new Date(now.getTime() - days * DAY);

/** A user is inactive when the later of lastActiveAt and createdAt is before the cutoff. Admins are never purged. */
export function isInactiveAccount(u: { role: string; createdAt: Date; lastActiveAt: Date | null }, now: Date = new Date()): boolean {
  if (u.role === "ADMIN") return false;
  const last = u.lastActiveAt && u.lastActiveAt > u.createdAt ? u.lastActiveAt : u.createdAt;
  return last < cutoff(RETENTION_DAYS.inactiveAccount, now);
}

/** Guard: refuse a retention config that would delete logs earlier than the legal minimum. */
export const auditRetentionIsLawful = (days: number): boolean => days >= MIN_LOG_RETENTION_DAYS;

export type PurgePlan = { notifications: Date; messages: Date; auditLogs: Date; grievances: Date; inactiveUsers: Date };

export function purgePlan(now: Date = new Date()): PurgePlan {
  return {
    notifications: cutoff(RETENTION_DAYS.readNotification, now),
    messages: cutoff(RETENTION_DAYS.chatMessage, now),
    auditLogs: cutoff(RETENTION_DAYS.auditLog, now),
    grievances: cutoff(RETENTION_DAYS.resolvedGrievance, now),
    inactiveUsers: cutoff(RETENTION_DAYS.inactiveAccount, now),
  };
}
