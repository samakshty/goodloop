import { cache } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ArrowRight, CalendarDays, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CauseBadge, EmptyState, SectionHeading, type Cause as BrandCause } from "@/components/brand";
import { countEvents, getEvents } from "@/features/discovery/queries";
import { getOrganisationDirectory } from "@/features/organisations/queries";
import { parseDirectoryParams } from "@/features/organisations/schema";
import type { Cause } from "@/features/events/types";
import { CountUp } from "./CountUp";
import { Reveal } from "./Reveal";

const toBrand: Record<Cause, BrandCause> = {
  ENVIRONMENT: "environment",
  EDUCATION: "education",
  HEALTH: "health",
  COMMUNITY: "community",
  ANIMALS: "animals",
  OTHER: "community",
};

/** One fetch per request, shared by the stats and both featured lists. Any failure degrades to empty. */
const getLandingData = cache(async () => {
  const today = format(new Date(), "yyyy-MM-dd");
  try {
    const [events, eventCount, orgs] = await Promise.all([
      getEvents({ from: today, pageSize: 3 }),
      countEvents({ from: today }),
      getOrganisationDirectory(parseDirectoryParams({})),
    ]);
    return { events, eventCount, orgs: orgs.items.slice(0, 3), orgCount: orgs.total };
  } catch {
    return { events: [], eventCount: 0, orgs: [], orgCount: 0 };
  }
});

export async function ImpactStats() {
  const d = await getLandingData();
  // Real numbers only when there is something to show; the rest are facts about the platform.
  const stats = [
    ...(d.eventCount > 0 ? [{ value: d.eventCount, label: d.eventCount === 1 ? "upcoming event" : "upcoming events" }] : []),
    ...(d.orgCount > 0 ? [{ value: d.orgCount, label: d.orgCount === 1 ? "verified organisation" : "verified organisations" }] : []),
    { value: 8, label: "causes to choose from" },
    { value: 0, label: "rupees to join", prefix: "₹" },
  ];
  return (
    <section aria-label="GoodLoop at a glance" className="container relative z-10 -mt-6 sm:-mt-10">
      <ul className="card-elevated grid grid-cols-2 gap-y-8 px-4 py-8 sm:px-8 md:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
        {stats.map((s) => (
          <li key={s.label} className="text-center">
            <p className="impact-number">
              {"prefix" in s && s.prefix}
              <CountUp value={s.value} />
            </p>
            <p className="impact-label">{s.label}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function FeaturedEvents() {
  const { events } = await getLandingData();
  return (
    <section aria-labelledby="events-h" className="container py-16 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Reveal>
          <SectionHeading eyebrow="Coming up" title={<span id="events-h">Happening near you soon</span>} />
        </Reveal>
        <Button variant="soft" asChild>
          <Link href="/events">See all events <ArrowRight aria-hidden className="h-4 w-4" /></Link>
        </Button>
      </div>
      {events.length === 0 ? (
        <EmptyState
          className="mt-8"
          title="No events listed just yet"
          description="New drives are added all the time. Be the first to host one in your area."
          action={<Button asChild><Link href="/signup?as=organiser">List an event</Link></Button>}
        />
      ) : (
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {events.map((e, i) => (
            <li key={e.id}>
              <Reveal delay={i * 90} className="h-full">
                <Link href={`/events/${e.id}`} className="group card-elevated hover-lift flex h-full flex-col p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                  <CauseBadge cause={toBrand[e.cause]} showEmoji={false} className="w-fit" />
                  <h3 className="mt-3 line-clamp-2 text-h3 group-hover:text-primary">{e.title}</h3>
                  <div className="mt-auto space-y-1.5 pt-4 text-sm text-muted-foreground">
                    <p className="flex items-center gap-2"><CalendarDays aria-hidden className="h-4 w-4 shrink-0 text-primary" />{format(e.startsAt, "EEE d MMM, h:mm a")}</p>
                    <p className="flex items-center gap-2"><MapPin aria-hidden className="h-4 w-4 shrink-0 text-primary" /><span className="line-clamp-1">{e.address}</span></p>
                  </div>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export async function FeaturedOrgs() {
  const { orgs } = await getLandingData();
  return (
    <section aria-labelledby="orgs-h" className="bg-secondary/50 py-16 sm:py-20">
      <div className="container">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Reveal>
            <SectionHeading eyebrow="Join a community" title={<span id="orgs-h">Groups already doing the work</span>} />
          </Reveal>
          <Button variant="soft" asChild>
            <Link href="/orgs">Browse organisations <ArrowRight aria-hidden className="h-4 w-4" /></Link>
          </Button>
        </div>
        {orgs.length === 0 ? (
          <EmptyState
            className="mt-8"
            title="Organisations are on their way"
            description="Run a registered NGO? Sign up as an organisation, get verified and invite your members."
            action={<Button asChild><Link href="/signup?as=organiser">Register your organisation</Link></Button>}
          />
        ) : (
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {orgs.map((o, i) => (
              <li key={o.slug}>
                <Reveal delay={i * 90} className="h-full">
                  <Link href={`/orgs/${o.slug}`} className="group card-elevated hover-lift flex h-full flex-col gap-3 p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                    <div className="flex items-center gap-3">
                      <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-heading text-sm font-semibold text-primary">
                        {o.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}
                      </span>
                      <h3 className="line-clamp-2 font-heading text-lg font-semibold leading-tight group-hover:text-primary">{o.name}</h3>
                    </div>
                    <p className="line-clamp-2 text-sm text-muted-foreground">{o.description}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {o.causes.slice(0, 2).map((c) => <CauseBadge key={c} cause={toBrand[c as Cause] ?? "community"} showEmoji={false} />)}
                    </div>
                    <p className="mt-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Users aria-hidden className="h-3.5 w-3.5" />{o._count.members} {o._count.members === 1 ? "member" : "members"}
                    </p>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function SectionSkeleton() {
  return (
    <div className="container py-16" aria-hidden>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />)}
      </div>
    </div>
  );
}
