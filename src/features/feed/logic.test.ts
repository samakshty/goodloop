import { describe, expect, it } from "vitest";
import { groupByOrg, pageFeed, sortFeed, type FeedItem } from "./logic";

const item = (id: string, day: number, orgId = "o1"): FeedItem => ({
  kind: "announcement",
  id,
  at: new Date(2026, 0, day),
  orgId,
  orgName: orgId.toUpperCase(),
  orgSlug: orgId,
  title: id,
  body: "",
});

describe("feed logic", () => {
  it("sorts newest first with stable ties", () => {
    expect(sortFeed([item("a", 1), item("c", 3), item("b", 3)]).map((i) => i.id)).toEqual(["b", "c", "a"]);
  });
  it("pages the merged timeline", () => {
    const items = Array.from({ length: 5 }, (_, i) => item(`i${i}`, i + 1));
    const p1 = pageFeed(items, 1, 2);
    expect(p1.items.map((i) => i.id)).toEqual(["i4", "i3"]);
    expect(p1.hasMore).toBe(true);
    const p3 = pageFeed(items, 3, 2);
    expect(p3.items.map((i) => i.id)).toEqual(["i0"]);
    expect(p3.hasMore).toBe(false);
    expect(pageFeed(items, -4, 2).page).toBe(1);
  });
  it("groups by org in order of newest item", () => {
    const g = groupByOrg(sortFeed([item("a", 1, "o1"), item("b", 5, "o2"), item("c", 3, "o1")]));
    expect(g.map((x) => x.orgId)).toEqual(["o2", "o1"]);
    expect(g[1].items.map((i) => i.id)).toEqual(["c", "a"]);
  });
});
