// OWNER: Anousha. /events/[id]: event detail (hero, details sidebar, organiser card).
import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft, Building2, CalendarDays, CalendarPlus, Clock, MapPin, Ticket, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CauseBadge, CauseTile } from "@/features/discovery/cause";
import { DonationWarning } from "@/features/discovery/DonationWarning";
import { CopyLinkButton } from "@/features/discovery/CopyLinkButton";
import { getEventDetail } from "@/features/discovery/queries";
import { getSpotsLeft } from "@/features/events/types";
import { EventsMap } from "@/features/map/EventsMap";
import { RegisterButton } from "@/features/registrations/RegisterButton";
import { DriveProgress } from "@/features/drives/DriveProgress";
import { getDriveForEvent } from "@/features/drives/queries";
import { eventDescription, eventJsonLd, safeJsonLd } from "@/features/discovery/seo";
import { SITE_NAME, siteUrl } from "@/lib/site";

// Shared between generateMetadata and the page so the event is read once per request.
const loadDetail = cache(getEventDetail);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const detail = await loadDetail(id);
  // Unknown, draft and cancelled events are never described.
  if (!detail) return { title: "Event not found", robots: { index: false, follow: false } };
  const { event } = detail;
  const description = eventDescription(event);
  const url = `/events/${event.id}`;
  return {
    title: event.title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: SITE_NAME, title: event.title, description, url },
    twitter: { card: "summary_large_image", title: event.title, description },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await loadDetail(id);
  if (!detail) notFound();

  const { event, organiserName, registrationCount } = detail;
  const spotsLeft = getSpotsLeft(event.capacity, registrationCount);
  const drive = await getDriveForEvent(event.id);
  const sameDay = event.endsAt && format(event.endsAt, "yyyy-MM-dd") === format(event.startsAt, "yyyy-MM-dd");

  return (
    <article className="space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(eventJsonLd(event, { url: `${siteUrl()}/events/${event.id}`, organiserName, spotsLeft })),
        }}
      />
      <Link href="/events" className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All events
      </Link>

      <header className="overflow-hidden rounded-3xl border bg-card shadow-soft">
        <CauseTile cause={event.cause} size="lg" className="h-40 sm:h-56" />
        <div className="space-y-4 p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <CauseBadge cause={event.cause} />
            {event.organisation && (
              <Link href={`/orgs/${event.organisation.slug}`} className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Building2 className="h-3 w-3" aria-hidden /> {event.organisation.name}
              </Link>
            )}
          </div>
          <h1 className="text-h1">{event.title}</h1>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" aria-hidden />
              {format(event.startsAt, "EEE d MMM yyyy")}, {format(event.startsAt, "h:mm a")}
            </span>
            <span className="inline-flex min-w-0 items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span className="truncate">{event.address}</span>
            </span>
          </div>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main column. On mobile it follows the sidebar so the register button is near the top. */}
        <div className="order-last space-y-8 lg:order-none lg:col-span-2">
          {drive && <DriveProgress drive={drive} />}
          <section aria-labelledby="about">
            <h2 id="about" className="mb-3 text-h3">
              About this opportunity
            </h2>
            <p className="whitespace-pre-line text-base leading-relaxed text-foreground/90">{event.description}</p>
          </section>
          <section aria-labelledby="where">
            <h2 id="where" className="mb-1 text-h3">
              Where
            </h2>
            <p className="mb-3 text-sm text-muted-foreground">{event.address}</p>
            <EventsMap events={[event]} />
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card variant="elevated">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Join in</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <ul className="space-y-3 text-sm">
                <li className="flex items-start gap-3">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>{format(event.startsAt, "EEEE d MMMM yyyy")}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>
                    {format(event.startsAt, "h:mm a")}
                    {event.endsAt && (sameDay ? ` – ${format(event.endsAt, "h:mm a")}` : ` – ${format(event.endsAt, "d MMM, h:mm a")}`)}
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>{event.address}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span className={spotsLeft !== null && spotsLeft <= 5 ? "font-semibold text-terracotta" : undefined}>
                    {spotsLeft === null
                      ? "Open to everyone"
                      : spotsLeft === 0
                        ? "No spots left"
                        : `${spotsLeft} ${spotsLeft === 1 ? "spot" : "spots"} left`}
                  </span>
                </li>
              </ul>
              <RegisterButton eventId={event.id} />
              <div className="flex flex-wrap gap-2 border-t pt-4">
                <Button asChild variant="outline" size="sm">
                  <a href={`/events/${event.id}/ics`}>
                    <CalendarPlus className="h-4 w-4" aria-hidden /> Add to calendar
                  </a>
                </Button>
                <CopyLinkButton title={event.title} />
              </div>
            </CardContent>
          </Card>

          <DonationWarning />

          <Card variant="warm">
            <CardContent className="flex items-center gap-3 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-soft">
                <User className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Organised by</p>
                <p className="truncate font-semibold">{organiserName ?? "GoodLoop organiser"}</p>
                {event.organisation && (
                  <Link href={`/orgs/${event.organisation.slug}`} className="block truncate text-xs font-medium text-primary hover:underline">
                    {event.organisation.name}
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </article>
  );
}
