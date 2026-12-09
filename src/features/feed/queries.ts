// OWNER: Saransh. Feed of announcements and upcoming events from the user's ACTIVE organisations only.
import { db } from "@/lib/db";
import { FEED_PAGE_SIZE, pageFeed, type FeedItem } from "./logic";

export async function getFeed(userId: string, page: number) {
  const memberships = await db.organisationMember.findMany({
    where: { userId, status: "ACTIVE", organisation: { status: "VERIFIED", archivedAt: null } },
    select: { organisationId: true },
  });
  const orgIds = memberships.map((m) => m.organisationId);
  if (orgIds.length === 0) return { joined: false as const, items: [], hasMore: false, page: 1 };

  const p = Math.max(1, Math.floor(page) || 1);
  const take = p * FEED_PAGE_SIZE + 1; // enough from each source to build this page and know if there is another
  const [announcements, events] = await Promise.all([
    db.announcement.findMany({
      where: { organisationId: { in: orgIds } },
      orderBy: { createdAt: "desc" },
      take,
      include: { organisation: { select: { id: true, name: true, slug: true } } },
    }),
    db.event.findMany({
      where: { organisationId: { in: orgIds }, status: "PUBLISHED", startsAt: { gte: new Date() } },
      orderBy: { createdAt: "desc" },
      take,
      include: { organisation: { select: { id: true, name: true, slug: true } } },
    }),
  ]);

  const merged: FeedItem[] = [
    ...announcements.map((a): FeedItem => ({
      kind: "announcement",
      id: a.id,
      at: a.createdAt,
      orgId: a.organisation.id,
      orgName: a.organisation.name,
      orgSlug: a.organisation.slug,
      title: a.title,
      body: a.body,
    })),
    ...events.flatMap((e): FeedItem[] =>
      e.organisation
        ? [{
            kind: "event",
            id: e.id,
            at: e.createdAt,
            orgId: e.organisation.id,
            orgName: e.organisation.name,
            orgSlug: e.organisation.slug,
            title: e.title,
            body: e.description,
            startsAt: e.startsAt,
          }]
        : [],
    ),
  ];
  return { joined: true as const, ...pageFeed(merged, p) };
}
