// OWNER: Anousha. Grid of EventCards with an empty state.
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/brand";
import type { Event } from "@/features/events/types";
import { EventCard } from "./EventCard";

export function EventList({ events, filtered = false }: { events: Event[]; filtered?: boolean }) {
  if (events.length === 0) {
    return (
      <EmptyState
        title={filtered ? "No opportunities match your search." : "No opportunities listed yet."}
        hindi={filtered ? undefined : "आपका स्वागत है"}
        description={filtered ? "Try a different keyword, cause, date range or location." : "Check back soon: new events are added regularly."}
        action={
          filtered ? (
            <Button asChild variant="outline">
              <Link href="/events">Clear filters</Link>
            </Button>
          ) : undefined
        }
      />
    );
  }
  return (
    <ul className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((e) => (
        <li key={e.id}>
          <EventCard event={e} />
        </li>
      ))}
    </ul>
  );
}
