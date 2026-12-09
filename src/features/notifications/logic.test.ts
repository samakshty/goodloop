import { describe, expect, it } from "vitest";
import { badgeLabel, chunk, normalizeInput, ownedWhere, retentionCutoff, uniq } from "./logic";

describe("notification logic", () => {
  it("chunks and dedupes", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 2)).toEqual([]);
    expect(uniq(["a", "b", "a"])).toEqual(["a", "b"]);
  });
  it("normalises input and rejects off-site links", () => {
    const n = normalizeInput({ type: "ANNOUNCEMENT", title: "  Hi  ", href: "https://evil.test" });
    expect(n.title).toBe("Hi");
    expect(n.href).toBeNull();
    expect(normalizeInput({ type: "ANNOUNCEMENT", title: "x", href: "//evil.test" }).href).toBeNull();
    expect(normalizeInput({ type: "ANNOUNCEMENT", title: "x", href: "/orgs/a" }).href).toBe("/orgs/a");
    expect(normalizeInput({ type: "ANNOUNCEMENT", title: "x".repeat(300) }).title).toHaveLength(140);
  });
  it("computes the 60 day retention cutoff", () => {
    const now = new Date("2026-12-09T00:00:00Z");
    expect(retentionCutoff(now).toISOString()).toBe("2026-10-10T00:00:00.000Z");
  });
  it("caps the badge", () => {
    expect(badgeLabel(3)).toBe("3");
    expect(badgeLabel(10)).toBe("9+");
  });
  it("scopes where clauses to the user", () => {
    expect(ownedWhere("u1")).toEqual({ userId: "u1" });
    expect(ownedWhere("u1", "n1")).toEqual({ userId: "u1", id: "n1" });
  });
});
