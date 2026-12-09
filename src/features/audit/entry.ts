// OWNER: Saransh. Pure audit-entry logic (no DB). The DB writer is src/lib/audit.ts.
export const AUDIT_ACTIONS = [
  "org.verify",
  "org.reject",
  "org.suspend",
  "org.reinstate",
  "org.archive",
  "member.role_change",
  "member.remove",
  "member.ban",
  "member.chat_mute",
  "member.chat_ban",
  "message.delete",
  "announcement.delete",
  "report.dismiss",
  "report.resolve",
  "user.ban",
  "user.delete",
  "invite.revoke",
  "member.unban",
  "member.chat_unmute",
  "member.chat_unban",
  "request.approve",
  "request.deny",
  "org.settings_update",
  "org.transfer",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export type AuditInput = {
  actorId?: string | null;
  organisationId?: string | null;
  action: AuditAction;
  targetType?: string | null;
  targetId?: string | null;
  meta?: Record<string, unknown>;
};

const MAX_META_STRING = 500;
const SECRET_KEY = /pass(word)?|token|secret|hash/i;

/** Drops secret-looking keys and truncates long strings so the log can't leak or bloat. */
export function sanitizeMeta(meta: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (SECRET_KEY.test(k) || v === undefined) continue;
    out[k] = typeof v === "string" && v.length > MAX_META_STRING ? v.slice(0, MAX_META_STRING) : v;
  }
  return out;
}

export function buildAuditEntry(i: AuditInput) {
  if (!(AUDIT_ACTIONS as readonly string[]).includes(i.action)) throw new Error(`Unknown audit action: ${i.action}`);
  return {
    actorId: i.actorId ?? null,
    organisationId: i.organisationId ?? null,
    action: i.action,
    targetType: i.targetType ?? null,
    targetId: i.targetId ?? null,
    meta: sanitizeMeta(i.meta),
  };
}

/** Who may read which part of the log: platform admins everything, org owners only their org. */
export function canViewAuditLog(c: {
  platformRole?: "USER" | "ORGANISER" | "ADMIN" | null;
  orgRole?: "OWNER" | "ADMIN" | "MODERATOR" | "MEMBER" | null;
  scope: "GLOBAL" | "ORG";
}): boolean {
  if (c.platformRole === "ADMIN") return true;
  return c.scope === "ORG" && c.orgRole === "OWNER";
}
