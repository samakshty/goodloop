import { describe, expect, it } from "vitest";
import { availableResolutions, canReport, planResolution, reportInputSchema } from "./rules";

const member = { userId: "u1", platformRole: "USER", membership: { role: "MEMBER", status: "ACTIVE" } } as const;
const outsider = { userId: "u2", platformRole: "USER", membership: null } as const;
const banned = { userId: "u3", platformRole: "USER", membership: { role: "MEMBER", status: "BANNED" } } as const;
const admin = { userId: "a1", platformRole: "ADMIN", membership: null } as const;

describe("reportInputSchema", () => {
  it("accepts a valid report and defaults details", () => {
    const r = reportInputSchema.parse({ targetType: "MESSAGE", targetId: "m1", reason: "Spam" });
    expect(r.details).toBe("");
  });
  it.each([
    { targetType: "NOPE", targetId: "x", reason: "Spam" },
    { targetType: "USER", targetId: "", reason: "Spam" },
    { targetType: "USER", targetId: "x", reason: "because" },
    { targetType: "USER", targetId: "x", reason: "Spam", details: "a".repeat(1001) },
  ])("rejects %j", (i) => expect(reportInputSchema.safeParse(i).success).toBe(false));
});

describe("canReport", () => {
  it("needs a signed-in user", () => {
    expect(canReport({ viewer: {}, targetType: "USER" }).ok).toBe(false);
  });
  it("any signed-in user may report a user or a public organisation", () => {
    expect(canReport({ viewer: outsider, targetType: "USER", targetAuthorId: "x" }).ok).toBe(true);
    expect(canReport({ viewer: outsider, targetType: "ORGANISATION", orgVisibility: "PUBLIC" }).ok).toBe(true);
    expect(canReport({ viewer: outsider, targetType: "ORGANISATION", orgVisibility: "PRIVATE" }).ok).toBe(false);
  });
  it("chat messages need membership (or platform admin); banned and non-members can't", () => {
    expect(canReport({ viewer: member, targetType: "MESSAGE", targetAuthorId: "x" }).ok).toBe(true);
    expect(canReport({ viewer: admin, targetType: "MESSAGE", targetAuthorId: "x" }).ok).toBe(true);
    expect(canReport({ viewer: outsider, targetType: "MESSAGE", targetAuthorId: "x" }).ok).toBe(false);
    expect(canReport({ viewer: banned, targetType: "MESSAGE", targetAuthorId: "x" }).ok).toBe(false);
  });
  it("announcements of public orgs can be reported by anyone signed in", () => {
    expect(canReport({ viewer: outsider, targetType: "ANNOUNCEMENT", orgVisibility: "PUBLIC", targetAuthorId: "x" }).ok).toBe(true);
    expect(canReport({ viewer: outsider, targetType: "ANNOUNCEMENT", orgVisibility: "PRIVATE", targetAuthorId: "x" }).ok).toBe(false);
  });
  it("blocks self reports", () => {
    expect(canReport({ viewer: member, targetType: "MESSAGE", targetAuthorId: "u1" }).ok).toBe(false);
    expect(canReport({ viewer: member, targetType: "USER", targetAuthorId: "u1" }).ok).toBe(false);
  });
});

describe("resolutions", () => {
  it("offers sensible actions per target", () => {
    expect(availableResolutions({ targetType: "MESSAGE", hasOrg: true })).toEqual(["REMOVE_CONTENT", "SUSPEND_ORG", "BAN_USER", "DISMISS"]);
    expect(availableResolutions({ targetType: "ORGANISATION", hasOrg: true })).toEqual(["SUSPEND_ORG", "DISMISS"]);
    expect(availableResolutions({ targetType: "USER", hasOrg: false })).toEqual(["BAN_USER", "DISMISS"]);
  });
  const base = { targetType: "MESSAGE", hasOrg: true, status: "OPEN", actorId: "a1" } as const;
  const user = { id: "u1", role: "USER", bannedAt: null } as const;
  it("rejects already handled reports", () => {
    expect(planResolution({ ...base, status: "RESOLVED", action: "DISMISS" }).ok).toBe(false);
  });
  it("rejects actions that don't fit the target", () => {
    expect(planResolution({ ...base, targetType: "USER", hasOrg: false, action: "REMOVE_CONTENT" }).ok).toBe(false);
    expect(planResolution({ ...base, hasOrg: false, action: "SUSPEND_ORG" }).ok).toBe(false);
  });
  it("protects admins, self and already-banned users from bans", () => {
    expect(planResolution({ ...base, action: "BAN_USER", subjectUser: user }).ok).toBe(true);
    expect(planResolution({ ...base, action: "BAN_USER", subjectUser: { ...user, role: "ADMIN" } }).ok).toBe(false);
    expect(planResolution({ ...base, action: "BAN_USER", subjectUser: { ...user, id: "a1" } }).ok).toBe(false);
    expect(planResolution({ ...base, action: "BAN_USER", subjectUser: { ...user, bannedAt: new Date() } }).ok).toBe(false);
    expect(planResolution({ ...base, action: "BAN_USER", subjectUser: null }).ok).toBe(false);
  });
});
