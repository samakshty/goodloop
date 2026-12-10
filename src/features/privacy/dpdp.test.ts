import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { ageOn, evaluateAgeGate, isMinor, parseDob } from "./age";
import { hasConsent, hasValidConsent, isChecked, latestConsent, needsReconsent, signupConsents } from "./consent";
import { canUseChat, guardianFlowEnabled, personalisationAllowed } from "./guardian";
import { dueDate, grievanceSchema, isOverdue, nomineeSchema } from "./grievance";
import { CONSENT_PURPOSES, LANGS, NOTICE_VERSION, OPTIONAL_PURPOSES, PURPOSE_LABEL, REQUIRED_PURPOSES, SIGNUP_NOTICE, UI_TEXT } from "./notice";
import { auditRetentionIsLawful, cutoff, isInactiveAccount, MIN_LOG_RETENTION_DAYS, purgePlan, RETENTION_DAYS } from "./retention";
import { buildDataExport, ERASURE_RETENTION_NOTES } from "./rules";
import { clientKey, createLimiter } from "@/lib/rate-limit";
import { GRIEVANCE_RESPONSE_DAYS } from "@/config/privacy";

const d = (s: string) => new Date(s);

describe("notice text", () => {
  it("has English and Hindi for every purpose and screen", () => {
    for (const p of CONSENT_PURPOSES) for (const l of LANGS) expect(PURPOSE_LABEL[p][l].length).toBeGreaterThan(10);
    for (const l of LANGS) {
      expect(SIGNUP_NOTICE[l].items.length).toBe(SIGNUP_NOTICE.en.items.length);
      expect(UI_TEXT[l].dobHelp).toBeTruthy();
    }
  });
  it("keeps required and optional purposes separate", () => {
    for (const o of OPTIONAL_PURPOSES) expect(REQUIRED_PURPOSES).not.toContain(o);
    expect(REQUIRED_PURPOSES).toEqual(["ACCOUNT"]);
  });
  it("is versioned by date", () => expect(NOTICE_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/));
});

describe("consent versioning", () => {
  const row = (purpose: string, version: string, grantedAt: string, withdrawnAt: string | null = null) => ({ purpose, version, grantedAt: d(grantedAt), withdrawnAt: withdrawnAt ? d(withdrawnAt) : null });
  it("uses the latest row per purpose", () => {
    const rows = [row("EMAIL_NOTIFICATIONS", "v1", "2026-01-01", "2026-02-01"), row("EMAIL_NOTIFICATIONS", "v1", "2026-03-01")];
    expect(latestConsent(rows, "EMAIL_NOTIFICATIONS")?.grantedAt).toEqual(d("2026-03-01"));
    expect(hasConsent(rows, "EMAIL_NOTIFICATIONS")).toBe(true);
  });
  it("withdrawn or missing means no consent", () => {
    expect(hasConsent([row("EMAIL_NOTIFICATIONS", "v1", "2026-01-01", "2026-02-01")], "EMAIL_NOTIFICATIONS")).toBe(false);
    expect(hasConsent([], "ACCOUNT")).toBe(false);
  });
  it("consent given to an older notice version needs re-confirming", () => {
    const rows = [row("MEMBER_VISIBILITY", "2020-01-01", "2026-01-01")];
    expect(needsReconsent(rows, "MEMBER_VISIBILITY")).toBe(true);
    expect(hasValidConsent(rows, "MEMBER_VISIBILITY")).toBe(false);
    expect(hasValidConsent([row("MEMBER_VISIBILITY", NOTICE_VERSION, "2026-01-01")], "MEMBER_VISIBILITY")).toBe(true);
  });
  it("unticked checkboxes are false and nothing optional is recorded by default", () => {
    expect(isChecked(undefined)).toBe(false);
    expect(isChecked("on")).toBe(true);
    expect(signupConsents({ acceptNotice: true, emailNotifications: false, memberVisibility: false })).toEqual(["ACCOUNT"]);
    expect(signupConsents({ acceptNotice: true, emailNotifications: true, memberVisibility: true })).toEqual(["ACCOUNT", "EMAIL_NOTIFICATIONS", "MEMBER_VISIBILITY"]);
  });
  it("no required consent means nothing at all is recorded (optional is never a substitute)", () => {
    expect(signupConsents({ acceptNotice: false, emailNotifications: true, memberVisibility: true })).toEqual([]);
  });
});

describe("age gate", () => {
  const now = d("2026-12-11T10:00:00Z");
  it("computes age around the birthday", () => {
    expect(ageOn(d("2008-12-11"), now)).toBe(18);
    expect(ageOn(d("2008-12-12"), now)).toBe(17);
    expect(isMinor(d("2008-12-12"), now)).toBe(true);
    expect(isMinor(null, now)).toBe(false);
  });
  it("parses only valid, past, plausible dates", () => {
    expect(parseDob("2000-02-29", now)).toBeTruthy();
    expect(parseDob("2001-02-29", now)).toBeNull();
    expect(parseDob("2030-01-01", now)).toBeNull();
    expect(parseDob("1800-01-01", now)).toBeNull();
    expect(parseDob("11/12/2000", now)).toBeNull();
    expect(parseDob(undefined, now)).toBeNull();
  });
  it("adults pass, minors are blocked unless the guardian flag is on", () => {
    expect(evaluateAgeGate(d("1990-05-05"), false, now)).toEqual({ kind: "adult" });
    expect(evaluateAgeGate(d("2012-05-05"), false, now)).toEqual({ kind: "blocked" });
    expect(evaluateAgeGate(d("2012-05-05"), true, now).kind).toBe("minor_guardian");
  });
  it("guardian flag is off unless explicitly true", () => {
    expect(guardianFlowEnabled({})).toBe(false);
    expect(guardianFlowEnabled({ GUARDIAN_CONSENT_ENABLED: "1" })).toBe(false);
    expect(guardianFlowEnabled({ GUARDIAN_CONSENT_ENABLED: "true" })).toBe(true);
  });
  it("minors: no personalisation, chat only with guardian consent", () => {
    expect(personalisationAllowed({ minor: true })).toBe(false);
    expect(canUseChat({ minor: true, guardianConsentGranted: false })).toBe(false);
    expect(canUseChat({ minor: true, guardianConsentGranted: true })).toBe(true);
    expect(canUseChat({ minor: false, guardianConsentGranted: false })).toBe(true);
  });
});

describe("retention", () => {
  const now = d("2026-12-11T00:00:00Z");
  it("computes cutoffs", () => {
    expect(cutoff(10, now)).toEqual(d("2026-12-01T00:00:00Z"));
    const p = purgePlan(now);
    expect(p.messages.getTime()).toBeLessThan(p.notifications.getTime());
  });
  it("never lets audit logs go below the one-year minimum", () => {
    expect(auditRetentionIsLawful(RETENTION_DAYS.auditLog)).toBe(true);
    expect(auditRetentionIsLawful(MIN_LOG_RETENTION_DAYS - 1)).toBe(false);
  });
  it("flags only long-inactive non-admin accounts", () => {
    const old = d("2020-01-01");
    expect(isInactiveAccount({ role: "USER", createdAt: old, lastActiveAt: null }, now)).toBe(true);
    expect(isInactiveAccount({ role: "USER", createdAt: old, lastActiveAt: d("2026-10-01") }, now)).toBe(false);
    expect(isInactiveAccount({ role: "ADMIN", createdAt: old, lastActiveAt: null }, now)).toBe(false);
    expect(isInactiveAccount({ role: "USER", createdAt: d("2026-06-01"), lastActiveAt: null }, now)).toBe(false);
  });
});

describe("grievance", () => {
  it("states the 90-day statutory response period", () => expect(GRIEVANCE_RESPONSE_DAYS).toBe(90));
  it("computes the due date and overdue state", () => {
    const created = d("2026-01-01T00:00:00Z");
    expect(dueDate(created)).toEqual(d("2026-04-01T00:00:00Z"));
    expect(isOverdue({ status: "OPEN", dueAt: d("2026-04-01") }, d("2026-04-02"))).toBe(true);
    expect(isOverdue({ status: "RESOLVED", dueAt: d("2026-04-01") }, d("2026-04-02"))).toBe(false);
  });
  it("validates input", () => {
    expect(grievanceSchema.safeParse({ name: "A B", email: "a@b.co", category: "ERASURE", message: "Please delete my data" }).success).toBe(true);
    expect(grievanceSchema.safeParse({ name: "A B", email: "nope", category: "ERASURE", message: "Please delete my data" }).success).toBe(false);
    expect(grievanceSchema.safeParse({ name: "A B", email: "a@b.co", category: "X", message: "Please delete my data" }).success).toBe(false);
    expect(nomineeSchema.safeParse({ name: "Mum", email: "m@b.co", relationship: "Mother" }).success).toBe(true);
  });
});

describe("rate limiter", () => {
  it("blocks after max within the window and resets after it", () => {
    const l = createLimiter(2, 1000);
    expect(l.check("k", 0).ok).toBe(true);
    expect(l.check("k", 1).ok).toBe(true);
    const r = l.check("k", 2);
    expect(r.ok).toBe(false);
    expect(l.check("other", 2).ok).toBe(true);
    expect(l.check("k", 1001).ok).toBe(true);
  });
  it("takes the first forwarded address", () => {
    expect(clientKey({ get: (n: string) => (n === "x-forwarded-for" ? "1.2.3.4, 5.6.7.8" : null) })).toBe("1.2.3.4");
    expect(clientKey({ get: () => null })).toBe("unknown");
  });
});

describe("export shape (s.11)", () => {
  const out = buildDataExport({
    user: { id: "u", name: "N", email: "e@x.com", role: "USER", createdAt: d("2026-01-01"), passwordHash: "SECRET", dateOfBirth: d("2000-01-01") },
    registrations: [], memberships: [], messages: [], reports: [], notifications: [],
    consents: [{ purpose: "ACCOUNT", version: "v", grantedAt: d("2026-01-01"), withdrawnAt: null }],
    nominee: { name: "M", email: "m@x.com", relationship: "Mother" },
    grievances: [{ id: "g", createdAt: d("2026-02-01"), category: "OTHER", message: "m", status: "OPEN", dueAt: d("2026-05-02"), resolution: null }],
  });
  it("includes summary, consents, nominee and grievances", () => {
    expect(Object.keys(out)).toEqual(expect.arrayContaining(["summary", "account", "consents", "nominee", "grievances", "registrations", "organisations", "chatMessages"]));
    expect(out.summary.counts.grievances).toBe(1);
    expect(out.consents[0]).toMatchObject({ purpose: "ACCOUNT", noticeVersion: "v" });
    expect(out.nominee?.relationship).toBe("Mother");
  });
  it("never leaks secrets or a stored date of birth", () => {
    expect(JSON.stringify(out)).not.toMatch(/SECRET|passwordHash|dateOfBirth/);
  });
  it("still works without the optional DPDP inputs", () => {
    const min = buildDataExport({ user: { id: "u", name: null, email: "e@x.com", role: "USER", createdAt: d("2026-01-01") }, registrations: [], memberships: [], messages: [], reports: [], notifications: [] });
    expect(min.consents).toEqual([]);
    expect(min.nominee).toBeNull();
  });
  it("documents what erasure does not remove", () => expect(ERASURE_RETENTION_NOTES.length).toBeGreaterThan(2));
});

describe("DPDP models exist in the schema", () => {
  it("has ConsentRecord, Grievance, Nominee and no IP column on consent", () => {
    const models = Object.fromEntries(Prisma.dmmf.datamodel.models.map((m) => [m.name, m.fields.map((f) => f.name)]));
    expect(models.ConsentRecord).toEqual(expect.arrayContaining(["userId", "purpose", "version", "grantedAt", "withdrawnAt"]));
    expect(models.ConsentRecord.join()).not.toMatch(/ip|agent/i);
    expect(models.Grievance).toEqual(expect.arrayContaining(["dueAt", "status"]));
    expect(models.Nominee).toContain("relationship");
  });
});
