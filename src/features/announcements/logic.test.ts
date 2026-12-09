import { describe, expect, it } from "vitest";
import { announcementSchema, BODY_MAX, canPin, linkify, MAX_PINNED, parsePage, preview, TITLE_MAX } from "./logic";

describe("announcement validation", () => {
  it("accepts and trims valid input", () => {
    expect(announcementSchema.parse({ title: "  Hi ", body: " there " })).toEqual({ title: "Hi", body: "there" });
  });
  it("enforces length limits and non-empty", () => {
    expect(announcementSchema.safeParse({ title: "", body: "x" }).success).toBe(false);
    expect(announcementSchema.safeParse({ title: "x", body: "   " }).success).toBe(false);
    expect(announcementSchema.safeParse({ title: "x".repeat(TITLE_MAX + 1), body: "x" }).success).toBe(false);
    expect(announcementSchema.safeParse({ title: "x", body: "x".repeat(BODY_MAX + 1) }).success).toBe(false);
    expect(announcementSchema.safeParse({ title: "x".repeat(TITLE_MAX), body: "x".repeat(BODY_MAX) }).success).toBe(true);
  });
});

describe("pin limit", () => {
  it("allows up to 3 pinned", () => {
    expect(MAX_PINNED).toBe(3);
    expect(canPin(2, false)).toBe(true);
    expect(canPin(3, false)).toBe(false);
    expect(canPin(3, true)).toBe(true); // re-saving an already pinned one
  });
});

describe("linkify", () => {
  it("detects http(s) links and trims trailing punctuation", () => {
    expect(linkify("See https://a.test/x, now")).toEqual([
      { type: "text", value: "See " },
      { type: "link", value: "https://a.test/x", href: "https://a.test/x" },
      { type: "text", value: ", now" },
    ]);
  });
  it("never links other schemes or raw html", () => {
    const t = linkify('<a href="javascript:alert(1)">x</a> javascript:alert(1)');
    expect(t.every((x) => x.type === "text")).toBe(true);
    expect(linkify("plain")).toEqual([{ type: "text", value: "plain" }]);
    expect(linkify("")).toEqual([]);
  });
});

describe("helpers", () => {
  it("previews and parses pages", () => {
    expect(preview("a\n\n b", 10)).toBe("a b");
    expect(preview("x".repeat(200), 20)).toHaveLength(20);
    expect(parsePage("3")).toBe(3);
    expect(parsePage("-1")).toBe(1);
    expect(parsePage(undefined)).toBe(1);
  });
});
