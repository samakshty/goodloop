// OWNER: Saransh. Pure consent logic (no DB). Records are append-only: grant adds a row, withdraw stamps withdrawnAt.
import { NOTICE_VERSION, type ConsentPurposeKey } from "./notice";

export type ConsentRow = { purpose: string; version: string; grantedAt: Date; withdrawnAt: Date | null };

/** The most recent row for a purpose, or undefined. */
export function latestConsent<T extends ConsentRow>(rows: readonly T[], purpose: ConsentPurposeKey): T | undefined {
  return rows.filter((r) => r.purpose === purpose).sort((a, b) => b.grantedAt.getTime() - a.grantedAt.getTime())[0];
}

/** Currently granted: latest row exists and has not been withdrawn. Version is ignored here; see needsReconsent. */
export function hasConsent(rows: readonly ConsentRow[], purpose: ConsentPurposeKey): boolean {
  const r = latestConsent(rows, purpose);
  return !!r && r.withdrawnAt === null;
}

/**
 * True when the person agreed to an older notice. For optional purposes we then stop relying on the old consent
 * (treat as not granted) until they re-confirm; for ACCOUNT we ask them to re-accept on next visit.
 */
export function needsReconsent(rows: readonly ConsentRow[], purpose: ConsentPurposeKey, current = NOTICE_VERSION): boolean {
  const r = latestConsent(rows, purpose);
  return !!r && r.withdrawnAt === null && r.version !== current;
}

/** Consent we may rely on right now: granted, not withdrawn, and given for the current notice version. */
export function hasValidConsent(rows: readonly ConsentRow[], purpose: ConsentPurposeKey, current = NOTICE_VERSION): boolean {
  return hasConsent(rows, purpose) && !needsReconsent(rows, purpose, current);
}

/** Checkbox form value -> boolean. Unticked boxes are absent from FormData; nothing is ever pre-ticked. */
export const isChecked = (v: unknown): boolean => v === "on" || v === "true";

/** Consents to record at signup: ACCOUNT is mandatory, the optional ones only when ticked. */
export function signupConsents(form: { acceptNotice: boolean; emailNotifications: boolean; memberVisibility: boolean }): ConsentPurposeKey[] {
  if (!form.acceptNotice) return [];
  const out: ConsentPurposeKey[] = ["ACCOUNT"];
  if (form.emailNotifications) out.push("EMAIL_NOTIFICATIONS");
  if (form.memberVisibility) out.push("MEMBER_VISIBILITY");
  return out;
}
