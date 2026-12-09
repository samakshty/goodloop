import { describe, expect, it } from "vitest";
import { formatMinutes, hoursCsv, parseHours, summarise } from "./totals";

describe("parseHours", () => {
  it("parses decimals and h:mm", () => {
    expect(parseHours("2")).toBe(120);
    expect(parseHours("1.5")).toBe(90);
    expect(parseHours("1:30")).toBe(90);
    expect(parseHours(" 0 ")).toBe(0);
  });
  it("rejects invalid", () => {
    for (const s of ["", "-1", "abc", "25", "1:75", "24.5", "1e3"]) expect(parseHours(s)).toBeNull();
  });
});

describe("formatMinutes", () => {
  it("formats", () => {
    expect(formatMinutes(0)).toBe("0h");
    expect(formatMinutes(45)).toBe("45m");
    expect(formatMinutes(120)).toBe("2h");
    expect(formatMinutes(150)).toBe("2h 30m");
  });
});

describe("summarise", () => {
  it("counts only attended records", () => {
    expect(
      summarise([
        { attended: true, minutes: 60 },
        { attended: true, minutes: 30 },
        { attended: false, minutes: 500 },
      ]),
    ).toEqual({ events: 2, minutes: 90 });
    expect(summarise([])).toEqual({ events: 0, minutes: 0 });
  });
});

describe("hoursCsv", () => {
  it("neutralises formulas and escapes quotes", () => {
    const csv = hoursCsv([
      { name: '=HYPERLINK("x")', email: "+a@b.c", attended: true, minutes: 90 },
      { name: null, email: "j@x.org", attended: false, minutes: 0 },
    ]);
    const lines = csv.split("\n");
    expect(lines[0]).toBe("Volunteer,Email,Attended,Hours");
    expect(lines[1]).toBe(`"'=HYPERLINK(""x"")","'+a@b.c",Yes,1.50`);
    expect(lines[2]).toBe(`"Anonymous","j@x.org",No,0.00`);
  });
});
