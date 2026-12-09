// OWNER: Saransh. Pure organisation status rules (verify / reject / suspend). Used by admin actions and other lanes.
export type OrgStatus = "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";

export const ORG_STATUS_TRANSITIONS: Record<OrgStatus, readonly OrgStatus[]> = {
  PENDING: ["VERIFIED", "REJECTED"],
  VERIFIED: ["SUSPENDED"],
  SUSPENDED: ["VERIFIED"], // reinstate
  REJECTED: ["VERIFIED"], // re-review
};

export const canTransitionOrgStatus = (from: OrgStatus, to: OrgStatus) => ORG_STATUS_TRANSITIONS[from].includes(to);

/** Rejecting and suspending must be explained to the owner. */
export const statusNeedsReason = (to: OrgStatus) => to === "REJECTED" || to === "SUSPENDED";

/**
 * What an organisation's status allows. Other lanes (directory, profile, chat, announcements, events)
 * must use this instead of comparing status strings.
 */
export function orgAccess(status: OrgStatus) {
  return {
    /** appears in the directory and has a public profile */
    listed: status === "VERIFIED",
    /** members/admins may create or change content (announcements, events, settings, join) */
    writable: status === "VERIFIED",
    chatEnabled: status === "VERIFIED",
  };
}
