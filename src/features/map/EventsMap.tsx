"use client";
// Contract: <EventsMap events={Event[]} />
// Leaflet needs the browser, so the real map is loaded with next/dynamic (ssr: false).
import dynamic from "next/dynamic";
import type { Event } from "@/features/events/types";

const Inner = dynamic(() => import("./EventsMapInner").then((m) => m.EventsMapInner), {
  ssr: false,
  loading: () => <div className="h-72 w-full animate-pulse rounded-2xl bg-muted motion-reduce:animate-none sm:h-96" role="status" aria-busy="true" aria-label="Loading map" />,
});

export function EventsMap({ events }: { events: Event[] }) {
  if (events.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-2xl border border-dashed bg-card/60 text-sm text-muted-foreground">
        No events to show on the map.
      </div>
    );
  }
  return <Inner events={events} />;
}
