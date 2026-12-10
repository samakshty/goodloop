// Action tests with db, session and org-session mocked: no real DB access.
import { beforeEach, describe, expect, it, vi } from "vitest";

const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (u: string) => redirect(u) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const db = vi.hoisted(() => ({
  organisation: { count: vi.fn(), create: vi.fn(), findUnique: vi.fn() },
  organisationMember: { create: vi.fn(), findUnique: vi.fn(), deleteMany: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ db }));
const getCurrentUser = vi.fn();
vi.mock("@/lib/session", () => ({ getCurrentUser: () => getCurrentUser() }));
const requireOrgAction = vi.fn();
const requireOrgRole = vi.fn();
vi.mock("@/lib/org-session", () => ({
  requireOrgAction: (...a: unknown[]) => requireOrgAction(...a),
  requireOrgRole: (...a: unknown[]) => requireOrgRole(...a),
  countActiveOwners: vi.fn(async () => 1),
}));

vi.mock("@/features/privacy/consent-db", () => ({ hiddenByDefault: vi.fn(async () => true), grantConsent: vi.fn(async () => {}) }));

import { createOrganisation } from "./create";
import { joinOrganisation, leaveOrganisation, requestToJoin } from "./membership";

const form = (o: Record<string, string | string[]>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(o)) for (const x of Array.isArray(v) ? v : [v]) fd.append(k, x);
  return fd;
};
const valid = { state: "Delhi", district: "North West", phone: "9876543210", darpanId: "DL/2017/0123456", sector: "Children", name: "Green Hands", description: "We clean up parks.", causes: ["ENVIRONMENT"], joinPolicy: "OPEN" };

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "u1", role: "USER", email: "a@b.c" });
});

describe("createOrganisation", () => {
  it("redirects logged-out users to log in", async () => {
    getCurrentUser.mockResolvedValue(null);
    await expect(createOrganisation(undefined, form(valid))).rejects.toThrow("REDIRECT:/login");
    expect(db.organisation.create).not.toHaveBeenCalled();
  });
  it("returns field errors for invalid input without touching the DB", async () => {
    const r = await createOrganisation(undefined, form({ ...valid, name: "x" }));
    expect(r?.fieldErrors?.name).toBeTruthy();
    expect(db.organisation.count).not.toHaveBeenCalled();
  });
  it("enforces the limit of 3 organisations", async () => {
    db.organisation.count.mockResolvedValue(3);
    const r = await createOrganisation(undefined, form(valid));
    expect(r?.error).toMatch(/up to 3/);
    expect(db.organisation.create).not.toHaveBeenCalled();
  });
  it("creates a PENDING org with the creator as OWNER", async () => {
    db.organisation.count.mockResolvedValue(0);
    db.organisation.create.mockResolvedValue({});
    await expect(createOrganisation(undefined, form(valid))).rejects.toThrow("REDIRECT:/orgs/green-hands");
    const data = db.organisation.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ status: "PENDING", createdById: "u1", slug: "green-hands" });
    expect(data.members.create).toEqual({ userId: "u1", role: "OWNER", status: "ACTIVE" });
  });
  it("shows an inline error for a duplicate slug", async () => {
    db.organisation.count.mockResolvedValue(0);
    db.organisation.create.mockRejectedValue({ code: "P2002" });
    const r = await createOrganisation(undefined, form(valid));
    expect(r?.fieldErrors?.slug).toMatch(/taken/);
  });
});

describe("join actions", () => {
  const base = { id: "o1", slug: "o", status: "VERIFIED", visibility: "PUBLIC", joinPolicy: "OPEN", archivedAt: null };
  it("rejects malformed input", async () => {
    expect(await joinOrganisation({})).toEqual({ ok: false, error: "Organisation not found" });
  });
  it("joins an OPEN org as ACTIVE MEMBER", async () => {
    db.organisation.findUnique.mockResolvedValue(base);
    db.organisationMember.findUnique.mockResolvedValue(null);
    expect((await joinOrganisation({ organisationId: "o1" })).ok).toBe(true);
    expect(requireOrgAction).toHaveBeenCalledWith("o1", "join");
    expect(db.organisationMember.create.mock.calls[0][0].data).toMatchObject({ role: "MEMBER", status: "ACTIVE" });
  });
  it("requests on a REQUEST org as PENDING and rejects INVITE_ONLY", async () => {
    db.organisation.findUnique.mockResolvedValue({ ...base, joinPolicy: "REQUEST" });
    db.organisationMember.findUnique.mockResolvedValue(null);
    await requestToJoin({ organisationId: "o1" });
    expect(db.organisationMember.create.mock.calls[0][0].data.status).toBe("PENDING");
    db.organisationMember.create.mockClear();
    db.organisation.findUnique.mockResolvedValue({ ...base, joinPolicy: "INVITE_ONLY" });
    expect((await requestToJoin({ organisationId: "o1" })).ok).toBe(false);
    expect(db.organisationMember.create).not.toHaveBeenCalled();
  });
  it("blocks banned users and treats a duplicate click as success", async () => {
    db.organisation.findUnique.mockResolvedValue(base);
    db.organisationMember.findUnique.mockResolvedValue({ role: "MEMBER", status: "BANNED" });
    expect((await joinOrganisation({ organisationId: "o1" })).ok).toBe(false);
    db.organisationMember.findUnique.mockResolvedValue(null);
    db.organisationMember.create.mockRejectedValue({ code: "P2002" });
    expect((await joinOrganisation({ organisationId: "o1" })).ok).toBe(true);
  });
  it("redirects logged-out users", async () => {
    getCurrentUser.mockResolvedValue(null);
    await expect(joinOrganisation({ organisationId: "o1" })).rejects.toThrow("REDIRECT:/login");
  });
});

describe("leaveOrganisation", () => {
  it("stops the last owner leaving, lets a member leave", async () => {
    requireOrgRole.mockResolvedValue({ user: { id: "u1" }, membership: { role: "OWNER" } });
    expect((await leaveOrganisation({ organisationId: "o1" })).ok).toBe(false);
    expect(db.organisationMember.deleteMany).not.toHaveBeenCalled();
    requireOrgRole.mockResolvedValue({ user: { id: "u1" }, membership: { role: "MEMBER" } });
    db.organisation.findUnique.mockResolvedValue({ slug: "o" });
    expect((await leaveOrganisation({ organisationId: "o1" })).ok).toBe(true);
    expect(db.organisationMember.deleteMany).toHaveBeenCalled();
  });
});
