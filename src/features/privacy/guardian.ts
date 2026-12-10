// OWNER: Saransh. s.9 minors: rules that apply once an under-18 account exists. Pure.
//
// STATUS: STUB behind a feature flag. GUARDIAN_CONSENT_ENABLED is off by default, so under-18 sign-up is blocked
// (see age.ts). Verifiable parental consent (Rules 2025, r.10) needs a real verification method (e.g. DigiLocker
// token) that the team and legal must choose. When the flag is on, minors get a restricted account and a GUARDIAN
// ConsentRecord must be recorded by an admin after an offline check. See docs/DPDP_COMPLIANCE.md.

export const guardianFlowEnabled = (env: Record<string, string | undefined> = process.env): boolean =>
  env.GUARDIAN_CONSENT_ENABLED?.trim().toLowerCase() === "true";

type MinorFacts = { minor: boolean; guardianConsentGranted: boolean };

/** Chat with other members: minors only with recorded guardian consent. There are no direct messages at all. */
export const canUseChat = (f: MinorFacts): boolean => !f.minor || f.guardianConsentGranted;

/** Behavioural tracking and personalised ranking are never applied to minors (s.9(3)). */
export const personalisationAllowed = (f: { minor: boolean }): boolean => !f.minor;
