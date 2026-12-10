// OWNER: Anousha. /events: searchable, filterable, paginated list of opportunities.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DonationWarning } from "@/features/discovery/DonationWarning";
import { EventList } from "@/features/discovery/EventList";
import { FilterBar } from "@/features/discovery/FilterBar";
import { Pagination } from "@/features/discovery/Pagination";
import { PAGE_SIZE, parseFilters } from "@/features/discovery/filters";
import { getEventPage } from "@/features/discovery/queries";
import { EventsMap } from "@/features/map/EventsMap";
import { SectionHeading } from "@/components/brand";

// Filtered and paginated URLs all point at /events so search engines don't index near-duplicates.
export const metadata: Metadata = {
  title: "Volunteering events near you",
  description:
    "Browse and filter local volunteering opportunities by cause, date and place: blood donation camps, food and clothes drives, clean-ups, teaching and more.",
  alternates: { canonical: "/events" },
};

type SearchParams = Record<string, string | string[] | undefined>;

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const raw = await searchParams;
  const filters = parseFilters(raw);

  const { events, total, page, pageCount, needsLogin } = await getEventPage(filters, PAGE_SIZE);

  const filtered = Object.keys(filters).some((k) => k !== "page" && filters[k as keyof typeof filters]);

  return (
    <div className="space-y-8">
      <SectionHeading
        eyebrow="Volunteer near you"
        title="Find a cause to show up for"
        hindi="मिलकर"
        description="Blood camps, food and clothes drives, clean-ups, teaching and more, hosted by people and organisations in your community."
        as="h1"
      />
      <DonationWarning />
      <Suspense>
        <FilterBar />
      </Suspense>
      <p className="text-sm font-medium text-muted-foreground" aria-live="polite">
        {total} {total === 1 ? "opportunity" : "opportunities"} found
      </p>
      {needsLogin && (
        <p className="rounded-xl border border-accent bg-accent/50 px-4 py-3 text-sm text-accent-foreground">
          <Link href="/login?callbackUrl=%2Fevents%3Fsort%3Drecommended" className="font-semibold text-primary underline-offset-4 hover:underline">
            Log in
          </Link>{" "}
          to get recommendations based on your past volunteering. Showing soonest first for now.
        </p>
      )}
      <EventList events={events} filtered={filtered} />
      <Pagination page={page} pageCount={pageCount} searchParams={raw} />
      {events.length > 0 && (
        <section aria-labelledby="map-heading" className="space-y-3">
          <h2 id="map-heading" className="font-heading text-xl font-semibold">
            On the map
          </h2>
          <EventsMap events={events} />
        </section>
      )}
    </div>
  );
}
