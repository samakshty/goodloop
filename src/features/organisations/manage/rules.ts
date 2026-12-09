// Pure rules for org admin screens (#70, #71, #73). No DB, no Next. Builds on ../permissions.ts.
import {
  canChangeMemberRole,
  canRemoveMember,
  canTransferOwnership,
  hasMinRole,
  type Decision,
  type MemberStatus,
  type OrgRole,
} from "../permissions";

/** Roles an admin screen may assign. OWNER is only reachable through ownership transfer. */
export const ASSIGNABLE_ROLES = ["ADMIN", "MODERATOR", "MEMBER"] as const satisfies readonly OrgRole[];
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

const deny = (reason: string): Decision => ({ ok: false, reason });
const ok: Decision = { ok: true };

type Actor = { actorId: string; actorRole: OrgRole | null };
type Target = { targetId: string; targetRole: OrgRole; targetStatus: MemberStatus };

/** Change the role of an ACTIVE member. */
export function decideRoleChange(c: Actor & Target & { newRole: OrgRole; ownerCount: number }): Decision {
  if (c.targetStatus !== "ACTIVE") return deny("Only active members can have their role changed");
  if (c.newRole === "OWNER") return deny("Use ownership transfer to make someone an owner");
  return canChangeMemberRole(c);
}

/** Remove a member (any non-pending status) from the organisation. */
export function decideRemove(c: Actor & Target & { ownerCount: number }): Decision {
  if (c.targetStatus === "PENDING") return deny("Use the requests inbox for pending people");
  return canRemoveMember(c);
}

/** Ban an ACTIVE member. */
export function decideBan(c: Actor & Target & { ownerCount: number }): Decision {
  if (c.targetStatus !== "ACTIVE") return deny("Only active members can be banned");
  return canRemoveMember(c);
}

/** Lift a ban. Admin or above. */
export function decideUnban(c: Actor & { targetStatus: MemberStatus }): Decision {
  if (!hasMinRole(c.actorRole, "ADMIN")) return deny("Only admins and owners can unban");
  if (c.targetStatus !== "BANNED") return deny("That person is not banned");
  return ok;
}

/** Approve or deny a join request. Admin or above; target must be PENDING. */
export function decideJoinRequest(c: Actor & { targetStatus: MemberStatus }): Decision {
  if (!hasMinRole(c.actorRole, "ADMIN")) return deny("Only admins and owners can handle join requests");
  if (c.targetStatus !== "PENDING") return deny("That request has already been handled");
  return ok;
}

/** Transfer ownership: owner only, to another ACTIVE ADMIN (issue #73). */
export function decideTransfer(c: Actor & Target): Decision {
  const base = canTransferOwnership(c);
  if (!base.ok) return base;
  if (c.targetRole !== "ADMIN") return deny("Ownership can only be transferred to an admin");
  return ok;
}

export function decideArchive(c: { actorRole: OrgRole | null; archivedAt: Date | null }): Decision {
  if (c.actorRole !== "OWNER") return deny("Only an owner can archive the organisation");
  if (c.archivedAt) return deny("Already archived");
  return ok;
}

export function decideEditSettings(c: { actorRole: OrgRole | null; archivedAt: Date | null }): Decision {
  if (!hasMinRole(c.actorRole, "ADMIN")) return deny("Only admins and owners can edit settings");
  if (c.archivedAt) return deny("This organisation is archived and read-only");
  return ok;
}

/** Which controls to show for a member row (UI hint only; the server re-checks every action). */
export function memberControls(c: Actor & Target & { ownerCount: number }) {
  const roles = ASSIGNABLE_ROLES.filter((r) => decideRoleChange({ ...c, newRole: r }).ok);
  return {
    roles,
    canRemove: decideRemove(c).ok,
    canBan: decideBan(c).ok,
    canUnban: decideUnban(c).ok,
  };
}

/**
 * Re-verification decision (#73): editing name or description of a VERIFIED org does NOT reset it to PENDING.
 * Every settings change is written to the audit log with the old name, and platform admins can still suspend.
 */
export const SETTINGS_REQUIRE_REVERIFICATION = false;
