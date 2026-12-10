// OWNER: Anousha. Card for one event in the list.
import Link from "next/link";
import { format } from "date-fns";
import { ArrowUpRight, MapPin, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { Event } from "@/features/events/types";
import { CauseBadge, CauseTile } from "./cause";

export function EventCard({ event }: { event: Event }) {
  return (
    <Link
      href={`/events/${event.id}`}
      className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <Card className="flex h-full flex-col overflow-hidden">
        <div className="relative">
          <CauseTile cause={event.cause} className="h-32" />
          <time
            dateTime={event.startsAt.toISOString()}
            className="absolute left-3 top-3 flex w-12 flex-col items-center rounded-xl bg-card px-1 py-1.5 text-center shadow-soft"
          >
            <span className="text-[0.65rem] font-semibold uppercase leading-none tracking-wider text-primary">{format(event.startsAt, "MMM")}</span>
            <span className="font-heading text-xl font-semibold leading-tight text-foreground">{format(event.startsAt, "d")}</span>
          </time>
          <span
            aria-hidden
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-card/85 text-foreground opacity-100 shadow-soft transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100"
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-3 p-5">
          <div>
            <CauseBadge cause={event.cause} />
          </div>
          <h2 className="line-clamp-2 font-heading text-lg font-semibold leading-snug tracking-tight">{event.title}</h2>
          {event.organisation && (
            <p className="text-sm text-muted-foreground">
              by <span className="font-medium text-foreground">{event.organisation.name}</span>
            </p>
          )}
          <div className="mt-auto space-y-1.5 border-t pt-3 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span className="line-clamp-1">{event.address}</span>
            </p>
            <p className="flex items-center justify-between gap-2">
              <span>{format(event.startsAt, "EEE, h:mm a")}</span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                {event.capacity === null ? "Open to all" : `${event.capacity} spots`}
              </span>
            </p>
          </div>
        </div>
      </Card>
    </Link>
  );
}
