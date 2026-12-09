import { describe, expect, it } from "vitest";
import { buildAuditEntry, canViewAuditLog, sanitizeMeta } from "./entry";

describe("audit entries", () => {
  it("builds a normalised entry", () => {
    expect(buildAuditEntry({ action: "org.verify", targetId: "o1" })).toMatchObject({
      actorId: null, organisationId: null, action: "org.verify", targetId: "o1", targetType: null,
    });
  });
  it("rejects unknown actions", () => {
    expect(() => buildAuditEntry({ action: "nope" as never })).toThrow();
  });
  it("strips secrets and truncates", () => {
    const m = sanitizeMeta({ reason: "x".repeat(900), passwordHash: "a", token: "b", ok: 1 })!;
    expect(Object.keys(m).sort()).toEqual(["ok", "reason"]);
    expect((m.reason as string).length).toBe(500);
  });
});

describe("canViewAuditLog", () => {
  it.each([
    [{ platformRole: "ADMIN", scope: "GLOBAL" }, true],
    [{ platformRole: "ADMIN", scope: "ORG" }, true],
    [{ platformRole: "USER", orgRole: "OWNER", scope: "ORG" }, true],
    [{ platformRole: "USER", orgRole: "OWNER", scope: "GLOBAL" }, false],
    [{ platformRole: "USER", orgRole: "ADMIN", scope: "ORG" }, false],
    [{ platformRole: "USER", orgRole: "MODERATOR", scope: "ORG" }, false],
    [{ platformRole: "USER", orgRole: null, scope: "ORG" }, false],
    [{ platformRole: null, scope: "ORG" }, false],
  ] as const)("%j -> %s", (c, e) => expect(canViewAuditLog(c as never)).toBe(e));
});

describe("manage and chat audit actions", () => {
  it.each(["member.unban", "member.chat_unmute", "member.chat_unban", "request.approve", "request.deny", "org.settings_update", "org.transfer"] as const)(
    "accepts %s",
    (action) => {
      expect(buildAuditEntry({ action }).action).toBe(action);
    },
  );
});
