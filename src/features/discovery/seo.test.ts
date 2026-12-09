import { describe, expect, it } from "vitest";
import { eventDescription, eventJsonLd, safeJsonLd, truncate } from "./seo";

const ev = {
  id: "e1",
  title: "Blood camp",
  description: "Donate blood.\n\nEvery   unit saves lives. ".repeat(20),
  startsAt: new Date("2026-12-20T09:00:00Z"),
  endsAt: new Date("2026-12-20T13:00:00Z"),
  address: "City Hall, Pune",
  lat: 18.5,
  lng: 73.8,
  capacity: 50,
};

describe("truncate", () => {
  it("leaves short text and collapses whitespace", () => {
    expect(truncate("a  b\n c", 50)).toBe("a b c");
  });
  it("cuts long text with an ellipsis within the limit", () => {
    const t = truncate("word ".repeat(100), 30);
    expect(t.length).toBeLessThanOrEqual(30);
    expect(t.endsWith("…")).toBe(true);
  });
});

describe("eventDescription", () => {
  it("is about 155 chars and ends with date and place", () => {
    const d = eventDescription(ev);
    expect(d.length).toBeLessThanOrEqual(160);
    expect(d).toContain("City Hall, Pune");
    expect(d).toContain("2026");
  });
});

describe("safeJsonLd", () => {
  it("escapes < so a script tag cannot be closed", () => {
    const out = safeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script>");
  });
});

describe("eventJsonLd", () => {
  it("has the required Event fields and no email", () => {
    const ld = eventJsonLd(ev, { url: "https://x.org/events/e1", organiserName: "Asha", spotsLeft: 3 });
    expect(ld["@type"]).toBe("Event");
    expect(ld.startDate).toBe("2026-12-20T09:00:00.000Z");
    expect(ld.endDate).toBe("2026-12-20T13:00:00.000Z");
    expect(ld.location.geo.latitude).toBe(18.5);
    expect(ld.organizer).toEqual({ "@type": "Person", name: "Asha" });
    expect(JSON.stringify(ld)).not.toContain("@example");
  });
  it("omits optional parts", () => {
    const ld = eventJsonLd({ ...ev, endsAt: null }, { url: "u", organiserName: null, spotsLeft: null });
    expect(ld).not.toHaveProperty("endDate");
    expect(ld).not.toHaveProperty("organizer");
    expect(ld).not.toHaveProperty("offers");
  });
  it("marks full events sold out", () => {
    const ld = eventJsonLd(ev, { url: "u", organiserName: null, spotsLeft: 0 });
    expect(ld.offers?.availability).toBe("https://schema.org/SoldOut");
  });
});
