// Pure join/invite rules (no DB, no Next). Used by the server actions and the UI.
import type { MemberStatus, OrgRole, OrgVisibility, PlatformRole } from "./permissions";
import { hasMinRole } from "./permissions";
import { orgAccess } from "./status";

export type JoinPolicy = "OPEN" | "REQUEST" | "INVITE_ONLY";
export type OrgStatus = "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";
export type Membership = { role: OrgRole; status: MemberStatus } | null | undefined;

type OrgFacts = { status: OrgStatus; visibility: OrgVisibility; archived: boolean };

/** Orgs people can currently join: verified and not archived. */
export const isJoinable = (o: OrgFacts) => orgAccess(o.status).writable && !o.archived;

/** Who may see an organisation page at all (others get a 404). */
export function canSeeOrg(
  org: OrgFacts,
  viewer: { platformRole?: PlatformRole | null; membership?: Membership },
): boolean {
  if (viewer.platformRole === "ADMIN") return true;
  const m = viewer.membership;
  const activeRole = m && m.status === "ACTIVE" ? m.role : null;
  if (hasMinRole(activeRole, "ADMIN")) return true;
  if (!isJoinable(org)) return false;
  if (org.visibility === "PUBLIC") return true;
  return !!activeRole;
}

export type JoinDecision =
  | { kind: "join" } // create an ACTIVE membership
  | { kind: "request" } // create a PENDING membership
  | { kind: "noop"; message: string } // already done, safe to repeat
  | { kind: "deny"; message: string };

/** What happens when the user presses Join (`mode` "join") or Request to join (`mode` "request"). */
export function decideJoin(
  org: OrgFacts & { joinPolicy: JoinPolicy },
  membership: Membership,
  mode: "join" | "request",
): JoinDecision {
  if (membership?.status === "BANNED") return { kind: "deny", message: "You can't join this organisation" };
  if (membership?.status === "ACTIVE") return { kind: "noop", message: "You are already a member" };
  if (!isJoinable(org) || org.visibility === "PRIVATE")
    return { kind: "deny", message: "This organisation isn't accepting members" };
  if (org.joinPolicy === "INVITE_ONLY") return { kind: "deny", message: "This organisation is invite only" };
  if (org.joinPolicy === "OPEN") {
    if (mode === "request") return { kind: "deny", message: "This organisation is open, just join it" };
    return { kind: "join" };
  }
  if (mode === "join") return { kind: "deny", message: "This organisation needs approval, request to join instead" };
  if (membership?.status === "PENDING") return { kind: "noop", message: "Your request is already pending" };
  return { kind: "request" };
}

export type JoinButtonState = "LOGIN" | "JOIN" | "REQUEST" | "PENDING" | "MEMBER" | "INVITE_ONLY" | "UNAVAILABLE";

export function joinButtonState(
  org: OrgFacts & { joinPolicy: JoinPolicy },
  viewer: { loggedIn: boolean; membership?: Membership },
): JoinButtonState {
  const s = viewer.membership?.status;
  if (s === "ACTIVE") return "MEMBER";
  if (s === "BANNED") return "UNAVAILABLE";
  if (!isJoinable(org) || org.visibility === "PRIVATE") return "UNAVAILABLE";
  if (s === "PENDING") return "PENDING";
  if (org.joinPolicy === "INVITE_ONLY") return "INVITE_ONLY";
  if (!viewer.loggedIn) return "LOGIN";
  return org.joinPolicy === "OPEN" ? "JOIN" : "REQUEST";
}

export type InviteFacts = {
  role: OrgRole;
  email: string | null;
  maxUses: number | null;
  uses: number;
  expiresAt: Date | null;
  revokedAt: Date | null;
};

export type InviteProblem = "REVOKED" | "EXPIRED" | "USED_UP";

export const inviteProblem = (i: InviteFacts, now = new Date()): InviteProblem | null => {
  if (i.revokedAt) return "REVOKED";
  if (i.expiresAt && i.expiresAt <= now) return "EXPIRED";
  if (i.maxUses !== null && i.uses >= i.maxUses) return "USED_UP";
  return null;
};

export const INVITE_PROBLEM_TEXT: Record<InviteProblem, string> = {
  REVOKED: "This invite link was cancelled by the organisation.",
  EXPIRED: "This invite link has expired.",
  USED_UP: "This invite link has already been used the maximum number of times.",
};

export type InviteDecision =
  | { kind: "accept"; role: OrgRole }
  | { kind: "noop"; message: string }
  | { kind: "deny"; message: string };

/** Redeeming an invite grants membership directly, whatever the join policy (but never ADMIN/OWNER). */
export function decideInvite(
  org: OrgFacts,
  invite: InviteFacts,
  userEmail: string,
  membership: Membership,
  now = new Date(),
): InviteDecision {
  if (membership?.status === "BANNED") return { kind: "deny", message: "You can't join this organisation" };
  if (membership?.status === "ACTIVE") return { kind: "noop", message: "You are already a member" };
  if (!isJoinable(org)) return { kind: "deny", message: "This organisation isn't accepting members" };
  const problem = inviteProblem(invite, now);
  if (problem) return { kind: "deny", message: INVITE_PROBLEM_TEXT[problem] };
  if (invite.email && invite.email.toLowerCase() !== userEmail.toLowerCase())
    return { kind: "deny", message: "This invite was sent to a different email address" };
  if (invite.role !== "MEMBER" && invite.role !== "MODERATOR") return { kind: "deny", message: "This invite is not valid" };
  return { kind: "accept", role: invite.role };
}
