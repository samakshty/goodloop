// OWNER: Anousha. Pure SEO helpers for event pages (no DB, no Next). Never include the organiser's email.
import { format } from "date-fns";

type SeoEvent = {
  id: string;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date | null;
  address: string;
  lat: number;
  lng: number;
  capacity: number | null;
};

/** Collapse whitespace and cut at a word boundary with an ellipsis. */
export function truncate(text: string, max: number): string {
  const s = text.replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** First ~155 characters of the description, plus the date and place. */
export function eventDescription(e: Pick<SeoEvent, "description" | "startsAt" | "address">): string {
  const tail = ` ${format(e.startsAt, "d MMM yyyy")}, ${e.address}`;
  return truncate(e.description, Math.max(60, 155 - tail.length)) + tail;
}

/** JSON for a <script type="application/ld+json">; "<" is escaped so event text can't close the tag. */
export const safeJsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");

export function eventJsonLd(e: SeoEvent, ctx: { url: string; organiserName: string | null; spotsLeft: number | null }) {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.title,
    description: truncate(e.description, 500),
    startDate: e.startsAt.toISOString(),
    ...(e.endsAt ? { endDate: e.endsAt.toISOString() } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: e.address,
      address: e.address,
      geo: { "@type": "GeoCoordinates", latitude: e.lat, longitude: e.lng },
    },
    ...(ctx.organiserName ? { organizer: { "@type": "Person", name: ctx.organiserName } } : {}),
    isAccessibleForFree: true,
    url: ctx.url,
    ...(ctx.spotsLeft !== null
      ? {
          offers: {
            "@type": "Offer",
            price: 0,
            priceCurrency: "INR",
            url: ctx.url,
            availability: ctx.spotsLeft > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
          },
        }
      : {}),
  };
}
