// OWNER: Saransh. DB-backed organisation permission helpers; the only place server code checks org roles.
// Mirrors lib/session.ts: redirect to /login when logged out, to / when not allowed.
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import {
  activeRole,
  canViewer,
  hasMinRole,
  type OrgAction,
  type OrgRole,
  type Viewer,
} from "@/features/organisations/permissions";

/** The ACTIVE membership of a user in an org, or null. Pending and banned members count as not members. */
export async function getOrgMembership(orgId: string, userId: string) {
  const m = await db.organisationMember.findUnique({
    where: { organisationId_userId: { organisationId: orgId, userId } },
  });
  return m && m.status === "ACTIVE" ? m : null;
}

/** Number of ACTIVE owners (for the last-owner rules). */
export const countActiveOwners = (orgId: string) =>
  db.organisationMember.count({ where: { organisationId: orgId, role: "OWNER", status: "ACTIVE" } });

/** Signed-in user must be an ACTIVE member of the org. */
export async function requireOrgMember(orgId: string) {
  return requireOrgRole(orgId, "MEMBER");
}

/** Signed-in user must be an ACTIVE member with at least `minRole`. A platform admin is NOT treated as a member. */
export async function requireOrgRole(orgId: string, minRole: OrgRole) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const membership = await getOrgMembership(orgId, user.id);
  if (!hasMinRole(activeRole(membership), minRole)) redirect("/");
  return { user, membership: membership! };
}

/** Require that the matrix allows `action` for the current user (covers platform-admin cells such as moderation). */
export async function requireOrgAction(orgId: string, action: OrgAction) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const membership = await getOrgMembership(orgId, user.id);
  const viewer: Viewer = { userId: user.id, platformRole: user.role, membership };
  if (!canViewer(action, viewer)) redirect("/");
  return { user, membership };
}

/** Resolve an org by slug and require `minRole` on it. 404s for an unknown slug (checked after login so slugs don't leak). */
export async function requireOrgBySlug(slug: string, minRole: OrgRole) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const org = await db.organisation.findUnique({ where: { slug }, select: { id: true, name: true, slug: true } });
  if (!org) notFound();
  const { membership } = await requireOrgRole(org.id, minRole);
  return { org, user, membership };
}

/** The event must belong to an organisation where the signed-in user is ADMIN or above. Never trusts a client-supplied org id. */
export async function requireEventOrgAdmin(eventId: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const event = await db.event.findUnique({
    where: { id: eventId },
    select: { id: true, title: true, startsAt: true, organisationId: true, organisation: { select: { slug: true } } },
  });
  if (!event?.organisationId || !event.organisation) redirect("/");
  await requireOrgRole(event.organisationId, "ADMIN");
  return { event: { ...event, organisationId: event.organisationId, slug: event.organisation.slug }, user };
}
