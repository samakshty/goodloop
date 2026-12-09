// OWNER: Saransh. Announcement reads with visibility enforced on the server.
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getOrgMembership } from "@/lib/org-session";
import { canViewer, type Viewer } from "@/features/organisations/permissions";
import { orgAccess } from "@/features/organisations/status";
import { PAGE_SIZE } from "./logic";

/** The org plus what the current viewer may do with its announcements. */
export async function getAnnouncementAccess(orgId: string) {
  const [org, user] = await Promise.all([
    db.organisation.findUnique({
      where: { id: orgId },
      select: { id: true, slug: true, name: true, visibility: true, status: true, archivedAt: true },
    }),
    getCurrentUser(),
  ]);
  if (!org) return null;
  const membership = user ? await getOrgMembership(orgId, user.id) : null;
  const viewer: Viewer = { userId: user?.id, platformRole: user?.role, membership };
  // Unverified orgs are hidden from everyone except their own members and platform admins.
  const visible = orgAccess(org.status).listed || !!membership || user?.role === "ADMIN";
  return {
    org,
    user,
    canRead: visible && canViewer("read_announcements", viewer, { visibility: org.visibility }),
    canManage: canViewer("manage_announcements", viewer) && !org.archivedAt,
  };
}

/** One page of announcements, pinned first then newest. Returns null when the viewer may not read them. */
export async function listAnnouncements(orgId: string, page = 1) {
  const access = await getAnnouncementAccess(orgId);
  if (!access || !access.canRead) return null;
  const p = Math.max(1, Math.floor(page) || 1);
  const [items, total] = await Promise.all([
    db.announcement.findMany({
      where: { organisationId: orgId },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      skip: (p - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { author: { select: { name: true } } },
    }),
    db.announcement.count({ where: { organisationId: orgId } }),
  ]);
  return { items, total, page: p, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), access };
}
