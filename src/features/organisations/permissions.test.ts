import { describe, expect, it } from "vitest";
import {
  can,
  canChangeMemberRole,
  canLeave,
  canModerateMember,
  canRemoveMember,
  canTransferOwnership,
  canViewer,
  hasMinRole,
  ORG_ACTIONS,
  roleRank,
  SUBJECTS,
  subjectsFor,
  type OrgAction,
  type Subject,
} from "./permissions";

// Columns: VISITOR, NON_MEMBER, MEMBER, MODERATOR, ADMIN, OWNER, PLATFORM_ADMIN (docs/PLAN_ORGANISATIONS.md section 3).
// "public" = allowed only when the org is PUBLIC.
const Y = true, N = false, P = "public" as const;
const MATRIX: Record<OrgAction, [Subject, boolean | "public"][]> = {
  view_profile: [["VISITOR", P], ["NON_MEMBER", P], ["MEMBER", Y], ["MODERATOR", Y], ["ADMIN", Y], ["OWNER", Y], ["PLATFORM_ADMIN", Y]],
  join: [["VISITOR", N], ["NON_MEMBER", Y], ["MEMBER", N], ["MODERATOR", N], ["ADMIN", N], ["OWNER", N], ["PLATFORM_ADMIN", N]],
  read_announcements: [["VISITOR", P], ["NON_MEMBER", P], ["MEMBER", Y], ["MODERATOR", Y], ["ADMIN", Y], ["OWNER", Y], ["PLATFORM_ADMIN", Y]],
  read_chat: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", Y], ["MODERATOR", Y], ["ADMIN", Y], ["OWNER", Y], ["PLATFORM_ADMIN", Y]],
  send_chat: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", Y], ["MODERATOR", Y], ["ADMIN", Y], ["OWNER", Y], ["PLATFORM_ADMIN", N]],
  report_content: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", Y], ["MODERATOR", Y], ["ADMIN", Y], ["OWNER", Y], ["PLATFORM_ADMIN", Y]],
  moderate_chat: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", N], ["MODERATOR", Y], ["ADMIN", Y], ["OWNER", Y], ["PLATFORM_ADMIN", Y]],
  manage_announcements: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", N], ["MODERATOR", N], ["ADMIN", Y], ["OWNER", Y], ["PLATFORM_ADMIN", N]],
  manage_events: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", N], ["MODERATOR", N], ["ADMIN", Y], ["OWNER", Y], ["PLATFORM_ADMIN", N]],
  manage_join_requests: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", N], ["MODERATOR", N], ["ADMIN", Y], ["OWNER", Y], ["PLATFORM_ADMIN", N]],
  change_member_roles: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", N], ["MODERATOR", N], ["ADMIN", Y], ["OWNER", Y], ["PLATFORM_ADMIN", N]],
  create_org_admins: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", N], ["MODERATOR", N], ["ADMIN", N], ["OWNER", Y], ["PLATFORM_ADMIN", N]],
  edit_settings: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", N], ["MODERATOR", N], ["ADMIN", Y], ["OWNER", Y], ["PLATFORM_ADMIN", N]],
  transfer_or_archive: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", N], ["MODERATOR", N], ["ADMIN", N], ["OWNER", Y], ["PLATFORM_ADMIN", N]],
  verify_org: [["VISITOR", N], ["NON_MEMBER", N], ["MEMBER", N], ["MODERATOR", N], ["ADMIN", N], ["OWNER", N], ["PLATFORM_ADMIN", Y]],
};

describe("permission matrix", () => {
  it("covers every action and subject", () => {
    expect(Object.keys(MATRIX).sort()).toEqual([...ORG_ACTIONS].sort());
    for (const a of ORG_ACTIONS) expect(MATRIX[a].map(([s]) => s)).toEqual([...SUBJECTS]);
  });

  const cells = ORG_ACTIONS.flatMap((a) => MATRIX[a].map(([s, e]) => [a, s, e] as const));
  it.each(cells)("%s as %s -> %s", (action, subject, expected) => {
    if (expected === "public") {
      expect(can(action, subject, { visibility: "PUBLIC" })).toBe(true);
      expect(can(action, subject, { visibility: "PRIVATE" })).toBe(false);
      expect(can(action, subject)).toBe(false);
    } else {
      expect(can(action, subject, { visibility: "PUBLIC" })).toBe(expected);
      expect(can(action, subject, { visibility: "PRIVATE" })).toBe(expected);
    }
  });
});

describe("roles and viewers", () => {
  it("ranks OWNER > ADMIN > MODERATOR > MEMBER", () => {
    expect(roleRank("OWNER")).toBeGreaterThan(roleRank("ADMIN"));
    expect(roleRank("ADMIN")).toBeGreaterThan(roleRank("MODERATOR"));
    expect(roleRank("MODERATOR")).toBeGreaterThan(roleRank("MEMBER"));
    expect(hasMinRole("ADMIN", "MODERATOR")).toBe(true);
    expect(hasMinRole("MEMBER", "MODERATOR")).toBe(false);
    expect(hasMinRole(null, "MEMBER")).toBe(false);
  });

  it("treats logged-out users as visitors", () => {
    expect(subjectsFor({})).toEqual(["VISITOR"]);
    expect(canViewer("read_chat", { userId: null })).toBe(false);
  });

  it.each(["PENDING", "BANNED"] as const)("%s members are not members", (status) => {
    const v = { userId: "u", membership: { role: "OWNER" as const, status } };
    expect(subjectsFor(v)).toEqual(["NON_MEMBER"]);
    expect(canViewer("read_chat", v)).toBe(false);
    expect(canViewer("manage_events", v)).toBe(false);
    expect(canViewer("read_announcements", v, { visibility: "PRIVATE" })).toBe(false);
    expect(canViewer("join", v)).toBe(true);
  });

  it("a platform admin is not an org member but may moderate", () => {
    const v = { userId: "a", platformRole: "ADMIN" as const, membership: null };
    expect(subjectsFor(v)).toEqual(["NON_MEMBER", "PLATFORM_ADMIN"]);
    expect(canViewer("verify_org", v)).toBe(true);
    expect(canViewer("moderate_chat", v)).toBe(true);
    expect(canViewer("read_chat", v)).toBe(true);
    expect(canViewer("send_chat", v)).toBe(false);
    expect(canViewer("manage_announcements", v)).toBe(false);
  });

  it("a platform admin who is also an active member keeps member rights", () => {
    const v = { userId: "a", platformRole: "ADMIN" as const, membership: { role: "MEMBER" as const, status: "ACTIVE" as const } };
    expect(canViewer("send_chat", v)).toBe(true);
    expect(canViewer("verify_org", v)).toBe(true);
  });

  it("non-admin platform roles grant nothing", () => {
    expect(canViewer("verify_org", { userId: "o", platformRole: "ORGANISER" })).toBe(false);
  });
});

describe("canChangeMemberRole", () => {
  const base = { actorId: "a", actorRole: "OWNER" as const, targetId: "t", targetRole: "MEMBER" as const, newRole: "MODERATOR" as const, ownerCount: 2 };
  it("allows owner and admin to promote up to moderator", () => {
    expect(canChangeMemberRole(base).ok).toBe(true);
    expect(canChangeMemberRole({ ...base, actorRole: "ADMIN" }).ok).toBe(true);
  });
  it("denies self changes", () => expect(canChangeMemberRole({ ...base, targetId: "a" }).ok).toBe(false));
  it("denies moderators, members and non-members", () => {
    for (const actorRole of ["MODERATOR", "MEMBER", null] as const)
      expect(canChangeMemberRole({ ...base, actorRole }).ok).toBe(false);
  });
  it("only an owner creates admins", () => {
    expect(canChangeMemberRole({ ...base, actorRole: "ADMIN", newRole: "ADMIN" }).ok).toBe(false);
    expect(canChangeMemberRole({ ...base, actorRole: "OWNER", newRole: "ADMIN" }).ok).toBe(true);
  });
  it("an admin can't demote another admin or an owner", () => {
    expect(canChangeMemberRole({ ...base, actorRole: "ADMIN", targetRole: "ADMIN", newRole: "MEMBER" }).ok).toBe(false);
    expect(canChangeMemberRole({ ...base, actorRole: "ADMIN", targetRole: "OWNER", newRole: "MEMBER" }).ok).toBe(false);
    expect(canChangeMemberRole({ ...base, actorRole: "OWNER", targetRole: "ADMIN", newRole: "MEMBER" }).ok).toBe(true);
  });
  it("protects the last owner", () => {
    const last = { ...base, targetRole: "OWNER" as const, newRole: "ADMIN" as const };
    expect(canChangeMemberRole({ ...last, ownerCount: 1 }).ok).toBe(false);
    expect(canChangeMemberRole({ ...last, ownerCount: 2 }).ok).toBe(true);
  });
  it("rejects no-op changes", () => expect(canChangeMemberRole({ ...base, newRole: "MEMBER" }).ok).toBe(false));
});

describe("canRemoveMember", () => {
  const base = { actorId: "a", actorRole: "ADMIN" as const, targetId: "t", targetRole: "MEMBER" as const, ownerCount: 1 };
  it("lets admins remove members and moderators", () => {
    expect(canRemoveMember(base).ok).toBe(true);
    expect(canRemoveMember({ ...base, targetRole: "MODERATOR" }).ok).toBe(true);
  });
  it("denies moderators and members", () => {
    expect(canRemoveMember({ ...base, actorRole: "MODERATOR" }).ok).toBe(false);
    expect(canRemoveMember({ ...base, actorRole: null }).ok).toBe(false);
  });
  it("denies removing yourself", () => expect(canRemoveMember({ ...base, targetId: "a" }).ok).toBe(false));
  it("admins can't remove admins or owners; owners can remove admins", () => {
    expect(canRemoveMember({ ...base, targetRole: "ADMIN" }).ok).toBe(false);
    expect(canRemoveMember({ ...base, targetRole: "OWNER", ownerCount: 2 }).ok).toBe(false);
    expect(canRemoveMember({ ...base, actorRole: "OWNER", targetRole: "ADMIN" }).ok).toBe(true);
  });
  it("protects the last owner", () => {
    expect(canRemoveMember({ ...base, actorRole: "OWNER", targetRole: "OWNER", ownerCount: 1 }).ok).toBe(false);
    expect(canRemoveMember({ ...base, actorRole: "OWNER", targetRole: "OWNER", ownerCount: 2 }).ok).toBe(true);
  });
});

describe("canLeave", () => {
  it("blocks only the last owner", () => {
    expect(canLeave({ role: "OWNER", ownerCount: 1 }).ok).toBe(false);
    expect(canLeave({ role: "OWNER", ownerCount: 2 }).ok).toBe(true);
    expect(canLeave({ role: "ADMIN", ownerCount: 1 }).ok).toBe(true);
    expect(canLeave({ role: "MEMBER", ownerCount: 1 }).ok).toBe(true);
  });
});

describe("canModerateMember", () => {
  const base = { actorId: "a", actorRole: "MODERATOR" as const, targetId: "t", targetRole: "MEMBER" as const };
  it("moderators act on members and moderators", () => {
    expect(canModerateMember(base).ok).toBe(true);
    expect(canModerateMember({ ...base, targetRole: "MODERATOR" }).ok).toBe(true);
  });
  it("a moderator can't act on an admin or owner", () => {
    expect(canModerateMember({ ...base, targetRole: "ADMIN" }).ok).toBe(false);
    expect(canModerateMember({ ...base, targetRole: "OWNER" }).ok).toBe(false);
  });
  it("an admin can't act on an owner or admin, but an owner can act on an admin", () => {
    expect(canModerateMember({ ...base, actorRole: "ADMIN", targetRole: "OWNER" }).ok).toBe(false);
    expect(canModerateMember({ ...base, actorRole: "ADMIN", targetRole: "ADMIN" }).ok).toBe(false);
    expect(canModerateMember({ ...base, actorRole: "OWNER", targetRole: "ADMIN" }).ok).toBe(true);
  });
  it("denies members, non-members and self", () => {
    expect(canModerateMember({ ...base, actorRole: "MEMBER" }).ok).toBe(false);
    expect(canModerateMember({ ...base, actorRole: null }).ok).toBe(false);
    expect(canModerateMember({ ...base, targetId: "a" }).ok).toBe(false);
  });
  it("platform admins may moderate anyone but themselves", () => {
    expect(canModerateMember({ ...base, actorRole: null, actorIsPlatformAdmin: true, targetRole: "OWNER" }).ok).toBe(true);
    expect(canModerateMember({ ...base, actorRole: null, actorIsPlatformAdmin: true, targetId: "a" }).ok).toBe(false);
  });
});

describe("canTransferOwnership", () => {
  const base = { actorId: "a", actorRole: "OWNER" as const, targetId: "t", targetStatus: "ACTIVE" as const };
  it("owner to an active member", () => expect(canTransferOwnership(base).ok).toBe(true));
  it("denies non-owners, self, pending and banned targets", () => {
    expect(canTransferOwnership({ ...base, actorRole: "ADMIN" }).ok).toBe(false);
    expect(canTransferOwnership({ ...base, targetId: "a" }).ok).toBe(false);
    expect(canTransferOwnership({ ...base, targetStatus: "PENDING" }).ok).toBe(false);
    expect(canTransferOwnership({ ...base, targetStatus: "BANNED" }).ok).toBe(false);
    expect(canTransferOwnership({ ...base, targetStatus: null }).ok).toBe(false);
  });
});
