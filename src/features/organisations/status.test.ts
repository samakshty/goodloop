import { describe, expect, it } from "vitest";
import { canTransitionOrgStatus, orgAccess, statusNeedsReason } from "./status";

describe("org status", () => {
  it.each([
    ["PENDING", "VERIFIED", true],
    ["PENDING", "REJECTED", true],
    ["PENDING", "SUSPENDED", false],
    ["VERIFIED", "SUSPENDED", true],
    ["VERIFIED", "REJECTED", false],
    ["VERIFIED", "VERIFIED", false],
    ["SUSPENDED", "VERIFIED", true],
    ["REJECTED", "VERIFIED", true],
    ["REJECTED", "PENDING", false],
  ] as const)("%s -> %s = %s", (f, t, e) => expect(canTransitionOrgStatus(f, t)).toBe(e));

  it("requires reasons for reject and suspend only", () => {
    expect(statusNeedsReason("REJECTED")).toBe(true);
    expect(statusNeedsReason("SUSPENDED")).toBe(true);
    expect(statusNeedsReason("VERIFIED")).toBe(false);
  });

  it("only verified orgs are listed, writable and chat-enabled", () => {
    for (const s of ["PENDING", "REJECTED", "SUSPENDED"] as const) {
      expect(orgAccess(s)).toEqual({ listed: false, writable: false, chatEnabled: false });
    }
    expect(orgAccess("VERIFIED")).toEqual({ listed: true, writable: true, chatEnabled: true });
  });
});
