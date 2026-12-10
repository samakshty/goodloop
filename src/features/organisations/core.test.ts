// Unit tests for slugs, schemas and join/invite rules. Pure logic, no DB.
import { describe, expect, it } from "vitest";
import { slugError, slugify } from "./slug";
import { createInviteSchema, createOrgSchema, parseDirectoryParams } from "./schema";
import { canSeeOrg, decideInvite, decideJoin, inviteProblem, joinButtonState, type InviteFacts } from "./rules";

const org = { status: "VERIFIED", visibility: "PUBLIC", archived: false, joinPolicy: "OPEN" } as const;
const NOW = new Date("2026-01-01T00:00:00Z");

describe("slug", () => {
  it("slugifies names", () => {
    expect(slugify("  Green Hands Club! ")).toBe("green-hands-club");
    expect(slugify("Café  Près")).toBe("cafe-pres");
  });
  it("rejects reserved, short and malformed slugs", () => {
    expect(slugError("new")).toMatch(/reserved/);
    expect(slugError("manage")).toMatch(/reserved/);
    expect(slugError("ab")).toMatch(/at least/);
    expect(slugError("Bad_Slug")).toMatch(/lowercase/);
    expect(slugError("good-slug-1")).toBeNull();
  });
});

describe("createOrgSchema", () => {
  const registration = { state: "Delhi", district: "North West", phone: "98765 43210", darpanId: "dl/2017/0123456", sector: "Children" };
  const valid = { ...registration, name: "Green Hands", description: "We clean up parks.", causes: ["ENVIRONMENT"], joinPolicy: "REQUEST" };
  it("accepts valid input and derives the slug", () => {
    const r = createOrgSchema.safeParse(valid);
    expect(r.success && r.data.slug).toBe("green-hands");
    expect(r.success && r.data.visibility).toBe("PUBLIC");
  });
  it("requires registration details and normalises them", () => {
    const r = createOrgSchema.safeParse(valid);
    expect(r.success && [r.data.phone, r.data.darpanId]).toEqual(["9876543210", "DL/2017/0123456"]);
    for (const key of Object.keys(registration)) expect(createOrgSchema.safeParse({ ...valid, [key]: "" }).success).toBe(false);
  });
  it("flags a reserved slug on the slug field", () => {
    const r = createOrgSchema.safeParse({ ...valid, slug: "admin" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path).toEqual(["slug"]);
  });
  it("rejects a name that slugifies to a reserved word", () => {
    expect(createOrgSchema.safeParse({ ...valid, name: "Manage" }).success).toBe(false);
  });
  it("requires a cause and a valid policy and http(s) website", () => {
    expect(createOrgSchema.safeParse({ ...valid, causes: [] }).success).toBe(false);
    expect(createOrgSchema.safeParse({ ...valid, joinPolicy: "ANY" }).success).toBe(false);
    expect(createOrgSchema.safeParse({ ...valid, website: "javascript:alert(1)" }).success).toBe(false);
    expect(createOrgSchema.safeParse({ ...valid, website: "", address: "" }).success).toBe(true);
  });
});

describe("createInviteSchema", () => {
  it("never allows ADMIN or OWNER invites", () => {
    expect(createInviteSchema.safeParse({ organisationId: "o", role: "ADMIN" }).success).toBe(false);
    expect(createInviteSchema.safeParse({ organisationId: "o", role: "OWNER" }).success).toBe(false);
    expect(createInviteSchema.safeParse({ organisationId: "o", role: "MODERATOR", maxUses: "" }).success).toBe(true);
  });
});

describe("parseDirectoryParams", () => {
  it("sanitises params", () => {
    expect(parseDirectoryParams({ q: " tree ", cause: "HEALTH", page: "3" })).toEqual({ q: "tree", cause: "HEALTH", location: "", page: 3 });
    expect(parseDirectoryParams({ cause: "NOPE", page: "-2" })).toMatchObject({ cause: null, page: 1 });
    expect(parseDirectoryParams({ page: ["abc"] }).page).toBe(1);
  });
});

describe("canSeeOrg", () => {
  it("shows public verified orgs to everyone", () => {
    expect(canSeeOrg(org, {})).toBe(true);
  });
  it("hides pending, suspended, archived and private orgs from outsiders", () => {
    for (const o of [{ ...org, status: "PENDING" }, { ...org, status: "SUSPENDED" }, { ...org, archived: true }, { ...org, visibility: "PRIVATE" }] as const)
      expect(canSeeOrg(o, { membership: { role: "MEMBER", status: "PENDING" } })).toBe(false);
  });
  it("lets org admins and platform admins see hidden orgs, members see private ones", () => {
    const pending = { ...org, status: "PENDING" } as const;
    expect(canSeeOrg(pending, { membership: { role: "ADMIN", status: "ACTIVE" } })).toBe(true);
    expect(canSeeOrg(pending, { membership: { role: "MEMBER", status: "ACTIVE" } })).toBe(false);
    expect(canSeeOrg(pending, { platformRole: "ADMIN" })).toBe(true);
    expect(canSeeOrg({ ...org, visibility: "PRIVATE" }, { membership: { role: "MEMBER", status: "ACTIVE" } })).toBe(true);
    expect(canSeeOrg({ ...org, status: "PENDING" }, { membership: { role: "OWNER", status: "BANNED" } })).toBe(false);
  });
});

describe("decideJoin", () => {
  it("OPEN: joins directly; cannot use request", () => {
    expect(decideJoin(org, null, "join").kind).toBe("join");
    expect(decideJoin(org, null, "request").kind).toBe("deny");
  });
  it("REQUEST: creates a pending request; cannot join directly", () => {
    const o = { ...org, joinPolicy: "REQUEST" } as const;
    expect(decideJoin(o, null, "request").kind).toBe("request");
    expect(decideJoin(o, null, "join").kind).toBe("deny");
    expect(decideJoin(o, { role: "MEMBER", status: "PENDING" }, "request").kind).toBe("noop");
  });
  it("INVITE_ONLY rejects direct joins", () => {
    const o = { ...org, joinPolicy: "INVITE_ONLY" } as const;
    expect(decideJoin(o, null, "join").kind).toBe("deny");
    expect(decideJoin(o, null, "request").kind).toBe("deny");
  });
  it("banned users are denied; duplicates are no-ops", () => {
    expect(decideJoin(org, { role: "MEMBER", status: "BANNED" }, "join").kind).toBe("deny");
    expect(decideJoin(org, { role: "MEMBER", status: "ACTIVE" }, "join").kind).toBe("noop");
  });
  it("is denied for unverified, archived and private orgs", () => {
    expect(decideJoin({ ...org, status: "PENDING" }, null, "join").kind).toBe("deny");
    expect(decideJoin({ ...org, archived: true }, null, "join").kind).toBe("deny");
    expect(decideJoin({ ...org, visibility: "PRIVATE" }, null, "join").kind).toBe("deny");
  });
});

describe("joinButtonState", () => {
  it("maps each situation", () => {
    expect(joinButtonState(org, { loggedIn: false })).toBe("LOGIN");
    expect(joinButtonState(org, { loggedIn: true })).toBe("JOIN");
    expect(joinButtonState({ ...org, joinPolicy: "REQUEST" }, { loggedIn: true })).toBe("REQUEST");
    expect(joinButtonState({ ...org, joinPolicy: "REQUEST" }, { loggedIn: true, membership: { role: "MEMBER", status: "PENDING" } })).toBe("PENDING");
    expect(joinButtonState(org, { loggedIn: true, membership: { role: "OWNER", status: "ACTIVE" } })).toBe("MEMBER");
    expect(joinButtonState({ ...org, joinPolicy: "INVITE_ONLY" }, { loggedIn: true })).toBe("INVITE_ONLY");
    expect(joinButtonState(org, { loggedIn: true, membership: { role: "MEMBER", status: "BANNED" } })).toBe("UNAVAILABLE");
  });
});

describe("invites", () => {
  const invite: InviteFacts = { role: "MEMBER", email: null, maxUses: 2, uses: 0, expiresAt: null, revokedAt: null };
  it("detects revoked, expired and used-up links", () => {
    expect(inviteProblem({ ...invite, revokedAt: NOW }, NOW)).toBe("REVOKED");
    expect(inviteProblem({ ...invite, expiresAt: new Date("2025-12-31") }, NOW)).toBe("EXPIRED");
    expect(inviteProblem({ ...invite, uses: 2 }, NOW)).toBe("USED_UP");
    expect(inviteProblem(invite, NOW)).toBeNull();
  });
  it("accepts for every join policy, including invite only", () => {
    for (const p of ["OPEN", "REQUEST", "INVITE_ONLY"] as const)
      expect(decideInvite({ ...org, joinPolicy: p } as typeof org, invite, "a@b.c", null, NOW)).toEqual({ kind: "accept", role: "MEMBER" });
  });
  it("lets a pending requester redeem, but never a banned user", () => {
    expect(decideInvite(org, invite, "a@b.c", { role: "MEMBER", status: "PENDING" }, NOW).kind).toBe("accept");
    expect(decideInvite(org, invite, "a@b.c", { role: "MEMBER", status: "BANNED" }, NOW).kind).toBe("deny");
    expect(decideInvite(org, invite, "a@b.c", { role: "MEMBER", status: "ACTIVE" }, NOW).kind).toBe("noop");
  });
  it("denies bad links, wrong email, hidden orgs and elevated roles", () => {
    expect(decideInvite(org, { ...invite, uses: 2 }, "a@b.c", null, NOW).kind).toBe("deny");
    expect(decideInvite(org, { ...invite, email: "x@y.z" }, "a@b.c", null, NOW).kind).toBe("deny");
    expect(decideInvite(org, { ...invite, email: "A@B.C" }, "a@b.c", null, NOW).kind).toBe("accept");
    expect(decideInvite({ ...org, status: "SUSPENDED" }, invite, "a@b.c", null, NOW).kind).toBe("deny");
    expect(decideInvite(org, { ...invite, role: "ADMIN" }, "a@b.c", null, NOW).kind).toBe("deny");
  });
});
