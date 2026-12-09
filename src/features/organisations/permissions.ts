// OWNER: Saransh. Pure organisation permission logic (no DB, no Next). Spec: docs/PLAN_ORGANISATIONS.md section 3.
// DB-backed helpers (requireOrgRole etc.) live in src/lib/org-session.ts and call into this file.

export type OrgRole = "OWNER" | "ADMIN" | "MODERATOR" | "MEMBER";
export type MemberStatus = "ACTIVE" | "PENDING" | "BANNED";
export type PlatformRole = "USER" | "ORGANISER" | "ADMIN";
export type OrgVisibility = "PUBLIC" | "PRIVATE";

/** Highest first, so the order of this array is the rank order. */
export const ORG_ROLES: readonly OrgRole[] = ["OWNER", "ADMIN", "MODERATOR", "MEMBER"];

const RANK: Record<OrgRole, number> = { OWNER: 4, ADMIN: 3, MODERATOR: 2, MEMBER: 1 };

export const roleRank = (role: OrgRole): number => RANK[role];

/** True when `role` is at least `min` (OWNER > ADMIN > MODERATOR > MEMBER). */
export const hasMinRole = (role: OrgRole | null | undefined, min: OrgRole): boolean =>
  !!role && RANK[role] >= RANK[min];

/** Who is looking: a column of the permission matrix (plus NON_MEMBER = signed in, not an active member). */
export type Subject = "VISITOR" | "NON_MEMBER" | OrgRole | "PLATFORM_ADMIN";

export const SUBJECTS: readonly Subject[] = [
  "VISITOR",
  "NON_MEMBER",
  "MEMBER",
  "MODERATOR",
  "ADMIN",
  "OWNER",
  "PLATFORM_ADMIN",
];

export type OrgAction =
  | "view_profile"
  | "join"
  | "read_announcements"
  | "read_chat"
  | "send_chat"
  | "report_content"
  | "moderate_chat" // delete any message, mute, ban from chat
  | "manage_announcements" // post, edit, pin
  | "manage_events"
  | "manage_join_requests" // approve requests, manage invites
  | "change_member_roles" // up to Moderator
  | "create_org_admins"
  | "edit_settings"
  | "transfer_or_archive"
  | "verify_org"; // verify, reject, suspend

export const ORG_ACTIONS: readonly OrgAction[] = [
  "view_profile",
  "join",
  "read_announcements",
  "read_chat",
  "send_chat",
  "report_content",
  "moderate_chat",
  "manage_announcements",
  "manage_events",
  "manage_join_requests",
  "change_member_roles",
  "create_org_admins",
  "edit_settings",
  "transfer_or_archive",
  "verify_org",
];

/** Minimum org role per action; the platform admin is listed separately because they are not an org member. */
const RULES: Record<OrgAction, { minRole?: OrgRole; platformAdmin: boolean }> = {
  view_profile: { minRole: "MEMBER", platformAdmin: true },
  join: { platformAdmin: false },
  read_announcements: { minRole: "MEMBER", platformAdmin: true },
  read_chat: { minRole: "MEMBER", platformAdmin: true }, // platform admin: read only, for moderation
  send_chat: { minRole: "MEMBER", platformAdmin: false },
  report_content: { minRole: "MEMBER", platformAdmin: true },
  moderate_chat: { minRole: "MODERATOR", platformAdmin: true },
  manage_announcements: { minRole: "ADMIN", platformAdmin: false },
  manage_events: { minRole: "ADMIN", platformAdmin: false },
  manage_join_requests: { minRole: "ADMIN", platformAdmin: false },
  change_member_roles: { minRole: "ADMIN", platformAdmin: false },
  create_org_admins: { minRole: "OWNER", platformAdmin: false },
  edit_settings: { minRole: "ADMIN", platformAdmin: false },
  transfer_or_archive: { minRole: "OWNER", platformAdmin: false },
  verify_org: { platformAdmin: true },
};

/**
 * Matrix lookup. `visibility` only matters for public-only cells (profile and announcements for
 * visitors and non-members). Deny by default when it is missing for those cells.
 */
export function can(
  action: OrgAction,
  subject: Subject,
  ctx: { visibility?: OrgVisibility } = {},
): boolean {
  const rule = RULES[action];
  if (subject === "PLATFORM_ADMIN") return rule.platformAdmin;
  if (subject === "VISITOR" || subject === "NON_MEMBER") {
    if (action === "view_profile" || action === "read_announcements") return ctx.visibility === "PUBLIC";
    // Joining needs a signed-in non-member; visitors must log in first.
    return action === "join" && subject === "NON_MEMBER";
  }
  return hasMinRole(subject, rule.minRole ?? "OWNER") && rule.minRole !== undefined;
}

export type Viewer = {
  /** null/undefined = logged out */
  userId?: string | null;
  platformRole?: PlatformRole | null;
  membership?: { role: OrgRole; status: MemberStatus } | null;
};

/** Banned and pending people never count as members. */
export const activeRole = (m: Viewer["membership"]): OrgRole | null =>
  m && m.status === "ACTIVE" ? m.role : null;

/** All matrix columns that apply to a viewer (a platform admin who is also an active member gets both). */
export function subjectsFor(v: Viewer): Subject[] {
  if (!v.userId) return ["VISITOR"];
  const subjects: Subject[] = [];
  const role = activeRole(v.membership);
  subjects.push(role ?? "NON_MEMBER");
  if (v.platformRole === "ADMIN") subjects.push("PLATFORM_ADMIN");
  return subjects;
}

export function canViewer(action: OrgAction, v: Viewer, ctx: { visibility?: OrgVisibility } = {}): boolean {
  return subjectsFor(v).some((s) => can(action, s, ctx));
}

// ---- Rules about acting on another member ----

export type Decision = { ok: true } | { ok: false; reason: string };
const ok: Decision = { ok: true };
const deny = (reason: string): Decision => ({ ok: false, reason });

type RoleChange = {
  actorId: string;
  actorRole: OrgRole | null; // null when not an active member
  targetId: string;
  targetRole: OrgRole;
  newRole: OrgRole;
  /** Number of ACTIVE owners in the organisation right now. */
  ownerCount: number;
};

/**
 * Change someone's role.
 * - nobody changes their own role
 * - the last Owner can't be demoted
 * - Admins manage up to Moderator and can't touch Admins or Owners; making an Admin or Owner needs an Owner
 */
export function canChangeMemberRole(c: RoleChange): Decision {
  if (c.actorId === c.targetId) return deny("You can't change your own role");
  if (!hasMinRole(c.actorRole, "ADMIN")) return deny("Only admins and owners can change roles");
  if (c.targetRole === c.newRole) return deny("That is already their role");
  if (c.targetRole === "OWNER" && c.ownerCount <= 1) return deny("The last owner can't be demoted");
  const actorIsOwner = c.actorRole === "OWNER";
  if (!actorIsOwner && roleRank(c.targetRole) >= roleRank("ADMIN"))
    return deny("Only an owner can change an admin or owner");
  if (!actorIsOwner && roleRank(c.newRole) >= roleRank("ADMIN")) return deny("Only an owner can create admins");
  return ok;
}

type Removal = {
  actorId: string;
  actorRole: OrgRole | null;
  targetId: string;
  targetRole: OrgRole;
  ownerCount: number;
};

/** Remove or ban a member from the organisation. Same hierarchy as role changes; last owner is protected. */
export function canRemoveMember(c: Removal): Decision {
  if (c.actorId === c.targetId) return deny("Use leave instead of removing yourself");
  if (!hasMinRole(c.actorRole, "ADMIN")) return deny("Only admins and owners can remove members");
  if (c.targetRole === "OWNER" && c.ownerCount <= 1) return deny("The last owner can't be removed");
  if (c.actorRole !== "OWNER" && roleRank(c.targetRole) >= roleRank("ADMIN"))
    return deny("Only an owner can remove an admin or owner");
  return ok;
}

/** Leaving is always allowed except for the last owner (transfer ownership first). */
export function canLeave(c: { role: OrgRole; ownerCount: number }): Decision {
  if (c.role === "OWNER" && c.ownerCount <= 1) return deny("The last owner can't leave; transfer ownership first");
  return ok;
}

/**
 * Chat moderation of a specific person (delete their message, mute, chat-ban).
 * Needs Moderator+; a moderator can't act on an admin or owner; an admin can't act on an owner
 * or another admin; nobody moderates themselves. Platform admins may moderate anyone.
 */
export function canModerateMember(c: {
  actorId: string;
  actorRole: OrgRole | null;
  actorIsPlatformAdmin?: boolean;
  targetId: string;
  targetRole: OrgRole | null; // null = not a member any more
}): Decision {
  if (c.actorId === c.targetId) return deny("You can't moderate yourself");
  if (c.actorIsPlatformAdmin) return ok;
  if (!hasMinRole(c.actorRole, "MODERATOR")) return deny("Only moderators and above can moderate");
  const target = c.targetRole;
  if (!target) return ok;
  if (roleRank(target) >= roleRank("ADMIN") && roleRank(c.actorRole!) <= roleRank(target))
    return deny("You can't act on someone with an equal or higher role");
  return ok;
}

/** Ownership transfer: owner only, to another ACTIVE member. */
export function canTransferOwnership(c: {
  actorId: string;
  actorRole: OrgRole | null;
  targetId: string;
  targetStatus: MemberStatus | null;
}): Decision {
  if (c.actorRole !== "OWNER") return deny("Only an owner can transfer ownership");
  if (c.actorId === c.targetId) return deny("Pick someone else");
  if (c.targetStatus !== "ACTIVE") return deny("The new owner must be an active member");
  return ok;
}
