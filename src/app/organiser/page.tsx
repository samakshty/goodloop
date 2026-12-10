// OWNER: Aditya. Organiser dashboard listing all events owned by current user.
import Link from "next/link";
import { format } from "date-fns";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Lightbulb,
  Mail,
  MapPin,
  Plus,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CauseBadge, causeFromText } from "@/components/brand";
import { PageHeader, StatTile, StatusBadge } from "@/components/dashboard";
import { DeleteEventButton } from "@/features/events/DeleteEventButton";
import { DuplicateEventButton } from "@/features/events/DuplicateEventButton";
import { EventStatusButton } from "@/features/events/EventStatusButton";
import { getOrganiserEvents } from "@/features/events/queries";
import { getSpotsLeft } from "@/features/events/types";
import { requireRole } from "@/lib/session";

export default async function OrganiserPage({
  searchParams,
}: {
  searchParams: Promise<{ pending?: string }>;
}) {
  const user = await requireRole("ORGANISER");
  const params = await searchParams;

  const isApproved = user.organiserStatus === "APPROVED";
  const isRejected = user.organiserStatus === "REJECTED";
  const isPending = !isApproved && !isRejected;

  const events = isApproved ? await getOrganiserEvents(user.id) : [];

  const totalEvents = events.length;
  const publishedCount = events.filter((e) => e.status === "PUBLISHED").length;
  const draftCount = events.filter((e) => e.status === "DRAFT").length;
  const totalRegistrations = events.reduce(
    (sum, e) => sum + e._count.registrations,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organiser"
        title="Organiser Dashboard"
        description="Manage your volunteering opportunities and track volunteer registrations."
        actions={
          isApproved ? (
            <Button asChild variant="warm">
              <Link href="/organiser/new"><Plus className="h-4 w-4" aria-hidden />Create Event</Link>
            </Button>
          ) : undefined
        }
      />

      {/* 1. Account Rejected Screen */}
      {isRejected && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex flex-col items-center p-8 text-center sm:p-12">
            <div className="rounded-full bg-destructive/10 p-3 text-destructive">
              <XCircle className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-foreground">
              Application Not Approved
            </h2>
            <p className="mt-2 max-w-lg text-sm text-muted-foreground">
              Thank you for your interest in leading volunteering opportunities on GoodLoop.
              At this time, your organiser application could not be approved based on our community
              verification criteria.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a href="mailto:admin@goodloop.test">
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Contact Support
                </Button>
              </a>
              <Link href="/events">
                <Button variant="ghost" size="sm" className="flex items-center gap-2">
                  <Compass className="h-4 w-4" />
                  Browse Volunteer Opportunities
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 2. Account Pending Approval Screen */}
      {isPending && (
        <Card className="border-warning/40 bg-warning/10">
          <CardContent className="flex flex-col items-center p-8 text-center sm:p-12">
            <div className="rounded-full bg-warning/15 p-3 text-warning">
              <Clock className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-foreground">
              Organiser Application Under Review
            </h2>
            <p className="mt-2 max-w-lg text-sm text-muted-foreground">
              {params.pending === "1"
                ? "You must be approved by an administrator before creating or publishing listings."
                : "Thank you for registering to organise opportunities! To ensure trust and safety for all volunteers, our community team reviews all organiser accounts. Verification typically takes 1-2 business days."}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/events">
                <Button size="sm" className="flex items-center gap-2">
                  <Compass className="h-4 w-4" />
                  Explore GoodLoop Events
                </Button>
              </Link>
              <Link href="/">
                <Button variant="outline" size="sm">
                  Return Home
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3. Dashboard Stats Cards (for approved organisers) */}
      {isApproved && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatTile label="Total Events" value={totalEvents} hint="Opportunities listed" icon={<CalendarDays />} tone="primary" />
          <StatTile label="Published" value={publishedCount} hint="Live on discovery page" icon={<CheckCircle2 />} tone="leaf" />
          <StatTile label="Registrations" value={totalRegistrations} hint="Total signups across events" icon={<Users />} tone="peacock" />
          <StatTile label="Drafts" value={draftCount} hint="Not yet visible to public" icon={<FileText />} />
        </div>
      )}

      {/* 4. Events Section */}
      {isApproved && (
        <section aria-labelledby="events-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="events-heading" className="text-h3">
              My Events ({events.length})
            </h2>
          </div>

          {events.length === 0 ? (
            /* First-event Onboarding Hint */
            <Card className="border-dashed bg-card/60 p-6 sm:p-8">
              <div className="mx-auto max-w-lg text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-primary">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-h3">Ready to list your first opportunity?</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Connect with eager volunteers across your local community in just a few minutes.
                </p>

                <div className="mt-6 grid gap-3 text-left sm:grid-cols-3">
                  <div className="rounded-xl border bg-secondary/50 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-medium text-foreground">
                      <Lightbulb className="h-3.5 w-3.5 text-saffron" />
                      1. Pick a Cause
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      Tag with Environment, Community, or Animals so volunteers find you.
                    </p>
                  </div>
                  <div className="rounded-xl border bg-secondary/50 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-medium text-foreground">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      2. Pin the Venue
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      Click the map to place an exact pin so volunteers see distance.
                    </p>
                  </div>
                  <div className="rounded-xl border bg-secondary/50 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-medium text-foreground">
                      <Users className="h-3.5 w-3.5 text-leaf" />
                      3. Set Capacity
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      Cap the team size or leave blank for drop-in sessions.
                    </p>
                  </div>
                </div>

                <div className="mt-8">
                  <Button asChild variant="warm">
                    <Link href="/organiser/new"><Plus className="h-4 w-4" aria-hidden />Create Your First Event</Link>
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4">
              {events.map((event) => {
                const spotsLeft = getSpotsLeft(
                  event.capacity,
                  event._count.registrations
                );

                return (
                  <Card
                    key={event.id}
                    variant="elevated"
                  >
                    <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                      <div className="space-y-1">
                        <CauseBadge cause={causeFromText(event.cause)} label={event.cause} />
                        <CardTitle className="break-words text-lg">
                          <Link
                            href={`/events/${event.id}`}
                            className="hover:underline"
                          >
                            {event.title}
                          </Link>
                        </CardTitle>
                      </div>

                      <StatusBadge status={event.status} />
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                        <div className="flex items-center gap-2">
                          <CalendarDays
                            className="h-4 w-4 shrink-0"
                            aria-hidden
                          />
                          {format(event.startsAt, "EEE d MMM yyyy, h:mm a")}
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                          <span className="truncate">{event.address}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 shrink-0" aria-hidden />
                          <span>
                            {event._count.registrations} registered
                            {event.capacity !== null ? (
                              spotsLeft === 0 ? (
                                <span className="ml-1 font-medium text-destructive">
                                  (Full • 0 spots left)
                                </span>
                              ) : (
                                <span className="ml-1 text-muted-foreground">
                                  / {event.capacity} capacity ({spotsLeft} spots left)
                                </span>
                              )
                            ) : (
                              " (unlimited capacity)"
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
                        <EventStatusButton
                          eventId={event.id}
                          currentStatus={event.status}
                        />
                        <Link href={`/organiser/${event.id}/registrations`}>
                          <Button variant="outline" size="sm">
                            Registrations ({event._count.registrations})
                          </Button>
                        </Link>
                        <Link href={`/organiser/${event.id}/edit`}>
                          <Button variant="outline" size="sm">
                            Edit
                          </Button>
                        </Link>
                        <DuplicateEventButton eventId={event.id} />
                        <DeleteEventButton eventId={event.id} />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
