import { describe, expect, it } from "vitest";
import { attendanceRate, memberGrowth, parseRange, perEventStats, weekStart } from "./compute";

const d = (s: string) => new Date(`${s}T12:00:00.000Z`);

describe("parseRange", () => {
  const now = d("2026-12-09");
  it("defaults to the last 90 days", () => {
    const r = parseRange({}, now);
    expect(r.to).toEqual(now);
    expect(now.getTime() - r.from.getTime()).toBe(90 * 86_400_000);
  });
  it("parses valid dates inclusively", () => {
    const r = parseRange({ from: "2026-01-01", to: "2026-01-31" }, now);
    expect(r.from.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    expect(r.to.toISOString()).toBe("2026-01-31T23:59:59.999Z");
  });
  it("falls back on garbage or reversed ranges", () => {
    expect(parseRange({ from: "nope" }, now).to).toEqual(now);
    expect(parseRange({ from: "2026-02-01", to: "2026-01-01" }, now).to).toEqual(now);
    expect(parseRange({ from: "2026-02-31" }, now).to).toEqual(now);
  });
});

describe("weekStart", () => {
  it("returns the Monday", () => {
    expect(weekStart(d("2026-12-09"))).toBe("2026-12-07"); // Wednesday
    expect(weekStart(d("2026-12-07"))).toBe("2026-12-07");
    expect(weekStart(d("2026-12-13"))).toBe("2026-12-07"); // Sunday
  });
});

describe("memberGrowth", () => {
  const range = { from: d("2026-12-01"), to: d("2026-12-20") };
  it("is cumulative, starts from the baseline and ignores joins outside the range", () => {
    const series = memberGrowth([d("2026-12-02"), d("2026-12-03"), d("2026-12-15"), d("2026-11-01"), d("2027-01-01")], range, 5);
    expect(series).toEqual([
      { week: "2026-11-30", total: 7 },
      { week: "2026-12-07", total: 7 },
      { week: "2026-12-14", total: 8 },
    ]);
  });
  it("handles no joins", () => {
    expect(memberGrowth([], range, 3).every((p) => p.total === 3)).toBe(true);
  });
});

describe("attendance", () => {
  it("rate", () => {
    expect(attendanceRate(3, 4)).toBe(75);
    expect(attendanceRate(0, 0)).toBeNull();
  });
  it("perEventStats sorts and adds rates", () => {
    const out = perEventStats([
      { id: "a", title: "A", registrations: 2, recorded: 0, attended: 0 },
      { id: "b", title: "B", registrations: 10, recorded: 4, attended: 2 },
    ]);
    expect(out.map((e) => e.id)).toEqual(["b", "a"]);
    expect(out[0].rate).toBe(50);
    expect(out[1].rate).toBeNull();
  });
});
