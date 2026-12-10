// OWNER: Saransh. DPDP s.9 age gate. Pure. A "child" is anyone under 18.
export const ADULT_AGE = 18;

/** Whole years between dob and now (UTC date parts, so time zones can't shift a birthday). */
export function ageOn(dob: Date, now: Date = new Date()): number {
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const beforeBirthday = now.getUTCMonth() < dob.getUTCMonth() || (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate());
  if (beforeBirthday) age--;
  return age;
}

export const isMinor = (dob: Date | null | undefined, now: Date = new Date()): boolean => !!dob && ageOn(dob, now) < ADULT_AGE;

/** Parses a yyyy-mm-dd form value. Rejects bad, impossible, future and implausible (>120 years) dates. */
export function parseDob(raw: unknown, now: Date = new Date()): Date | null {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const d = new Date(`${raw}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== raw) return null;
  if (d.getTime() > now.getTime()) return null;
  if (ageOn(d, now) > 120) return null;
  return d;
}

export type AgeGate =
  | { kind: "adult" } // store only ageConfirmedAt
  | { kind: "blocked" } // under 18 and guardian flow disabled: no account
  | { kind: "minor_guardian"; dateOfBirth: Date }; // under 18, flag on: account is restricted until GUARDIAN consent is recorded

/** The signup decision. `guardianFlowEnabled` comes from GUARDIAN_CONSENT_ENABLED (see guardian.ts). */
export function evaluateAgeGate(dob: Date, guardianFlowEnabled: boolean, now: Date = new Date()): AgeGate {
  if (!isMinor(dob, now)) return { kind: "adult" };
  return guardianFlowEnabled ? { kind: "minor_guardian", dateOfBirth: dob } : { kind: "blocked" };
}
