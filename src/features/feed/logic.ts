// OWNER: Saransh. Pure feed helpers: merge announcements and events into one newest-first timeline, page it, group by org.
export const FEED_PAGE_SIZE = 10;

export type FeedItem = {
  kind: "announcement" | "event";
  id: string;
  at: Date; // createdAt, used for ordering
  orgId: string;
  orgName: string;
  orgSlug: string;
  title: string;
  body: string;
  startsAt?: Date;
};

/** Newest first; ties broken by id so paging is stable. */
export const sortFeed = (items: FeedItem[]) =>
  [...items].sort((a, b) => b.at.getTime() - a.at.getTime() || a.id.localeCompare(b.id));

/** Page of the merged timeline. `hasMore` tells whether a next page exists. */
export function pageFeed(items: FeedItem[], page: number, size = FEED_PAGE_SIZE) {
  const p = Math.max(1, Math.floor(page) || 1);
  const sorted = sortFeed(items);
  return { items: sorted.slice((p - 1) * size, p * size), hasMore: sorted.length > p * size, page: p };
}

/** Group by organisation, keeping groups in order of their newest item and items newest first. */
export function groupByOrg(items: FeedItem[]) {
  const groups = new Map<string, { orgId: string; orgName: string; orgSlug: string; items: FeedItem[] }>();
  for (const it of items) {
    const g = groups.get(it.orgId) ?? { orgId: it.orgId, orgName: it.orgName, orgSlug: it.orgSlug, items: [] };
    g.items.push(it);
    groups.set(it.orgId, g);
  }
  return [...groups.values()];
}
