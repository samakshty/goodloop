import { describe, expect, it } from "vitest";
import { ORG_ROLES, type OrgRole } from "@/features/organisations/permissions";
import { canAttachEventToOrg, canManageEvent } from "./access";

const organiser = { id: "u1", role: "ORGANISER" as const, organiserStatus: "APPROVED" };
const other = { id: "u2", role: "USER" as const, organiserStatus: "NONE" };
const roles: (OrgRole | null)[] = [null, ...ORG_ROLES];

describe("canManageEvent", () => {
  it("independent events: only the approved creator", () => {
    const event = { organiserId: "u1", organisationId: null };
    expect(canManageEvent({ user: organiser, event, orgRole: null })).toBe(true);
    expect(canManageEvent({ user: other, event, orgRole: null })).toBe(false);
    expect(canManageEvent({ user: { ...organiser, id: "u3" }, event, orgRole: null })).toBe(false);
    expect(canManageEvent({ user: { ...organiser, organiserStatus: "PENDING" }, event, orgRole: null })).toBe(false);
    // a stray org role must not help on an independent event
    expect(canManageEvent({ user: other, event, orgRole: "OWNER" })).toBe(false);
  });
  it("org events: admins and owners, plus the creator", () => {
    const event = { organiserId: "u1", organisationId: "o1" };
    for (const r of roles)
      expect(canManageEvent({ user: other, event, orgRole: r })).toBe(r === "ADMIN" || r === "OWNER");
    expect(canManageEvent({ user: organiser, event, orgRole: null })).toBe(true);
  });
});

describe("canAttachEventToOrg", () => {
  it("needs admin+ and a live org", () => {
    for (const r of roles) {
      expect(canAttachEventToOrg({ orgRole: r, archivedAt: null })).toBe(r === "ADMIN" || r === "OWNER");
      expect(canAttachEventToOrg({ orgRole: r, archivedAt: new Date() })).toBe(false);
    }
  });
});
