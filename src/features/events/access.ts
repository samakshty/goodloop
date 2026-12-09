// OWNER: Aditya. Single place that decides who may manage an event (#74). Pure; no DB.
import { hasMinRole, type OrgRole } from "@/features/organisations/permissions";

export type EventAccessInput = {
  user: { id: string; role: "USER" | "ORGANISER" | "ADMIN"; organiserStatus: string };
  event: { organiserId: string; organisationId: string | null };
  /** The user's ACTIVE role in the event's organisation, or null. */
  orgRole: OrgRole | null;
};

/**
 * - the creator, if still an approved organiser (as before organisations existed)
 * - an ACTIVE ADMIN or OWNER of the event's organisation (manage_events in the permission matrix)
 */
export function canManageEvent({ user, event, orgRole }: EventAccessInput): boolean {
  if (event.organiserId === user.id && user.role === "ORGANISER" && user.organiserStatus === "APPROVED") return true;
  return !!event.organisationId && hasMinRole(orgRole, "ADMIN");
}

/** May the user put an event into an organisation (create, or move)? ADMIN+ and the org must not be archived. */
export function canAttachEventToOrg(c: { orgRole: OrgRole | null; archivedAt: Date | null }): boolean {
  return hasMinRole(c.orgRole, "ADMIN") && !c.archivedAt;
}
