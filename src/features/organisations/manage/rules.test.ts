import { describe, expect, it } from "vitest";
import { ORG_ROLES, roleRank, type OrgRole } from "../permissions";
import {
  ASSIGNABLE_ROLES,
  decideArchive,
  decideBan,
  decideEditSettings,
  decideJoinRequest,
  decideRemove,
  decideRoleChange,
  decideTransfer,
  decideUnban,
  memberControls,
} from "./rules";
import { archiveSchema, roleChangeSchema, settingsSchema } from "./schema";

const actors: (OrgRole | null)[] = [null, ...ORG_ROLES];

describe("decideRoleChange: every combination", () => {
  const cases = actors.flatMap((a) =>
    ORG_ROLES.flatMap((t) => ORG_ROLES.flatMap((n) => [1, 2].map((owners) => ({ a, t, n, owners })))),
  );
  it.each(cases.map((c) => [c.a, c.t, c.n, c.owners, c] as const))(
    "actor %s target %s -> %s (owners %s)",
    (_a, _t, _n, _o, c) => {
      const res = decideRoleChange({
        actorId: "actor",
        actorRole: c.a,
        targetId: "target",
        targetRole: c.t,
        targetStatus: "ACTIVE",
        newRole: c.n,
        ownerCount: c.owners,
      });
      // Independent statement of the rules (docs/PLAN_ORGANISATIONS.md section 3).
      const isAdmin = c.a === "ADMIN" || c.a === "OWNER";
      let expected = isAdmin && c.t !== c.n && c.n !== "OWNER";
      if (c.t === "OWNER" && c.owners <= 1) expected = false;
      if (c.a !== "OWNER" && (roleRank(c.t) >= 3 || roleRank(c.n) >= 3)) expected = false;
      expect(res.ok).toBe(expected);
    },
  );

  it("nobody changes their own role", () => {
    for (const r of ORG_ROLES)
      expect(
        decideRoleChange({ actorId: "x", actorRole: r, targetId: "x", targetRole: r, targetStatus: "ACTIVE", newRole: "MEMBER", ownerCount: 3 }).ok,
      ).toBe(false);
  });

  it("only touches ACTIVE members", () => {
    for (const s of ["PENDING", "BANNED"] as const)
      expect(
        decideRoleChange({ actorId: "a", actorRole: "OWNER", targetId: "t", targetRole: "MEMBER", targetStatus: s, newRole: "ADMIN", ownerCount: 1 }).ok,
      ).toBe(false);
  });
});

describe("remove and ban", () => {
  const base = { actorId: "a", targetId: "t", ownerCount: 2 };
  it("admin can remove and ban moderators and members, not admins or owners", () => {
    for (const t of ["MODERATOR", "MEMBER"] as const) {
      expect(decideRemove({ ...base, actorRole: "ADMIN", targetRole: t, targetStatus: "ACTIVE" }).ok).toBe(true);
      expect(decideBan({ ...base, actorRole: "ADMIN", targetRole: t, targetStatus: "ACTIVE" }).ok).toBe(true);
    }
    for (const t of ["ADMIN", "OWNER"] as const) {
      expect(decideRemove({ ...base, actorRole: "ADMIN", targetRole: t, targetStatus: "ACTIVE" }).ok).toBe(false);
      expect(decideBan({ ...base, actorRole: "ADMIN", targetRole: t, targetStatus: "ACTIVE" }).ok).toBe(false);
    }
  });
  it("moderators and members cannot", () => {
    for (const a of ["MODERATOR", "MEMBER", null] as const)
      expect(decideRemove({ ...base, actorRole: a, targetRole: "MEMBER", targetStatus: "ACTIVE" }).ok).toBe(false);
  });
  it("last owner cannot be removed or banned", () => {
    expect(decideRemove({ ...base, ownerCount: 1, actorRole: "OWNER", targetRole: "OWNER", targetStatus: "ACTIVE" }).ok).toBe(false);
    expect(decideBan({ ...base, ownerCount: 1, actorRole: "OWNER", targetRole: "OWNER", targetStatus: "ACTIVE" }).ok).toBe(false);
    expect(decideRemove({ ...base, ownerCount: 2, actorRole: "OWNER", targetRole: "OWNER", targetStatus: "ACTIVE" }).ok).toBe(true);
  });
  it("cannot remove yourself", () => {
    expect(decideRemove({ ...base, targetId: "a", actorRole: "OWNER", targetRole: "OWNER", targetStatus: "ACTIVE" }).ok).toBe(false);
  });
  it("ban needs an ACTIVE target; pending goes via requests", () => {
    expect(decideBan({ ...base, actorRole: "OWNER", targetRole: "MEMBER", targetStatus: "BANNED" }).ok).toBe(false);
    expect(decideRemove({ ...base, actorRole: "OWNER", targetRole: "MEMBER", targetStatus: "PENDING" }).ok).toBe(false);
    expect(decideRemove({ ...base, actorRole: "OWNER", targetRole: "MEMBER", targetStatus: "BANNED" }).ok).toBe(true);
  });
  it("unban: admin+, banned target only", () => {
    expect(decideUnban({ actorId: "a", actorRole: "ADMIN", targetStatus: "BANNED" }).ok).toBe(true);
    expect(decideUnban({ actorId: "a", actorRole: "MODERATOR", targetStatus: "BANNED" }).ok).toBe(false);
    expect(decideUnban({ actorId: "a", actorRole: "OWNER", targetStatus: "ACTIVE" }).ok).toBe(false);
  });
});

describe("join requests", () => {
  it("admin+ may decide pending requests only", () => {
    for (const a of actors) {
      const expected = a === "ADMIN" || a === "OWNER";
      expect(decideJoinRequest({ actorId: "a", actorRole: a, targetStatus: "PENDING" }).ok).toBe(expected);
      expect(decideJoinRequest({ actorId: "a", actorRole: a, targetStatus: "ACTIVE" }).ok).toBe(false);
      expect(decideJoinRequest({ actorId: "a", actorRole: a, targetStatus: "BANNED" }).ok).toBe(false);
    }
  });
});

describe("settings, transfer, archive", () => {
  it("edit: admin+ and not archived", () => {
    for (const a of actors) {
      expect(decideEditSettings({ actorRole: a, archivedAt: null }).ok).toBe(a === "ADMIN" || a === "OWNER");
      expect(decideEditSettings({ actorRole: a, archivedAt: new Date() }).ok).toBe(false);
    }
  });
  it("archive: owner only, once", () => {
    for (const a of actors) expect(decideArchive({ actorRole: a, archivedAt: null }).ok).toBe(a === "OWNER");
    expect(decideArchive({ actorRole: "OWNER", archivedAt: new Date() }).ok).toBe(false);
  });
  it("transfer: owner to another active admin", () => {
    const base = { actorId: "a", targetId: "t", targetRole: "ADMIN" as const, targetStatus: "ACTIVE" as const };
    expect(decideTransfer({ ...base, actorRole: "OWNER" }).ok).toBe(true);
    for (const a of ["ADMIN", "MODERATOR", "MEMBER", null] as const)
      expect(decideTransfer({ ...base, actorRole: a }).ok).toBe(false);
    expect(decideTransfer({ ...base, actorRole: "OWNER", targetRole: "MEMBER" }).ok).toBe(false);
    expect(decideTransfer({ ...base, actorRole: "OWNER", targetStatus: "BANNED" }).ok).toBe(false);
    expect(decideTransfer({ ...base, actorRole: "OWNER", targetId: "a" }).ok).toBe(false);
  });
});

describe("memberControls", () => {
  const t = { actorId: "a", targetId: "t", targetStatus: "ACTIVE" as const, ownerCount: 1 };
  it("admin may only offer moderator for a member", () => {
    const c = memberControls({ ...t, actorRole: "ADMIN", targetRole: "MEMBER" });
    expect(c.roles).toEqual(["MODERATOR"]);
    expect(c.canRemove && c.canBan).toBe(true);
  });
  it("owner can assign admin or moderator to a member", () => {
    expect(memberControls({ ...t, actorRole: "OWNER", targetRole: "MEMBER" }).roles).toEqual(["ADMIN", "MODERATOR"]);
    expect(ASSIGNABLE_ROLES).not.toContain("OWNER");
  });
  it("nothing for the sole owner", () => {
    const c = memberControls({ ...t, actorId: "other", actorRole: "OWNER", targetRole: "OWNER" });
    expect(c).toEqual({ roles: [], canRemove: false, canBan: false, canUnban: false });
  });
});

describe("schemas", () => {
  it("rejects OWNER in role change", () => {
    expect(roleChangeSchema.safeParse({ organisationId: "o", memberId: "m", role: "OWNER" }).success).toBe(false);
    expect(roleChangeSchema.safeParse({ organisationId: "o", memberId: "m", role: "ADMIN" }).success).toBe(true);
  });
  it("archive needs ids", () => {
    expect(archiveSchema.safeParse({ organisationId: "", confirm: "x" }).success).toBe(false);
  });
  const ok = { organisationId: "o", name: "Green Club", description: "", website: "", address: "", causes: ["HEALTH"], joinPolicy: "OPEN", visibility: "PUBLIC" };
  it("accepts a valid settings payload and nulls empty optionals", () => {
    const r = settingsSchema.parse(ok);
    expect(r.website).toBeNull();
    expect(r.address).toBeNull();
  });
  it("rejects bad input", () => {
    expect(settingsSchema.safeParse({ ...ok, name: "x" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...ok, website: "javascript:alert(1)" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...ok, website: "ftp://x.org" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...ok, joinPolicy: "NOPE" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...ok, causes: ["BOGUS"] }).success).toBe(false);
  });
});
