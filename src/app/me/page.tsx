// /me: the signed-in user's registrations, with the option to cancel upcoming ones.
import Link from "next/link";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { CalendarDays, Clock, HeartHandshake, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/brand";
import { PageHeader } from "@/components/dashboard";
import { cancelRegistration } from "@/features/registrations/actions";
import { getMyHours } from "@/features/hours/queries";
import { formatMinutes } from "@/features/hours/totals";
import { getMyRegistrations } from "@/features/registrations/queries";
import { getCurrentUser } from "@/lib/session";

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = (await searchParams).tab === "past" ? "past" : "upcoming";
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/me");

  const registrations = await getMyRegistrations();
  const hours = await getMyHours(user.id);
  const now = new Date();
  const ended = (r: (typeof registrations)[number]) => (r.event.endsAt ?? r.event.startsAt) < now;
  const upcoming = registrations.filter((r) => !ended(r));
  const past = registrations.filter(ended);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Your space"
        title="My registrations"
        description="Events you have registered interest in."
        actions={<Button asChild variant="outline" size="sm"><Link href="/me/profile">Profile</Link></Button>}
      />

      {hours.events > 0 && (
        <section aria-label="Your seva" className="relative overflow-hidden rounded-2xl border bg-gradient-warm p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-center gap-4">
            <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <HeartHandshake className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-eyebrow">
                Your seva <span lang="hi" className="font-normal normal-case">(सेवा)</span>
              </p>
              <p className="mt-1 text-sm">
                <span className="font-heading text-2xl font-semibold tabular-nums">{formatMinutes(hours.minutes)}</span>{" "}
                volunteered across <span className="font-semibold">{hours.events}</span>{" "}
                {hours.events === 1 ? "event" : "events"} attended.
              </p>
            </div>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Thank you for showing up for your community.</p>
        </section>
      )}

      {registrations.length === 0 ? (
        <EmptyState
          title="You haven't registered for anything yet."
          hindi="आपका स्वागत है"
          description="Find an opportunity near you and say you're in."
          action={<Button asChild variant="warm"><Link href="/events">Browse events</Link></Button>}
        />
      ) : (
        <>
          {/* Tabs are links, so the tab is in the URL (shareable, works without JavaScript). */}
          <nav aria-label="Registrations" className="flex gap-1 border-b">
            {(
              [
                ["upcoming", "Upcoming", upcoming.length, "/me"],
                ["past", "Past", past.length, "/me?tab=past"],
              ] as const
            ).map(([key, label, count, href]) => (
              <Link
                key={key}
                href={href}
                aria-current={tab === key ? "page" : undefined}
                className={`-mb-px rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                  tab === key
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {label} ({count})
              </Link>
            ))}
          </nav>
          {tab === "upcoming" ? (
            <Section title="Upcoming" empty="No upcoming events. Browse events to find one.">
              {upcoming.map((r) => (
                <Item key={r.id} r={r} cancellable />
              ))}
            </Section>
          ) : (
            <Section title="Past" empty="No past events yet.">
              {past.map((r) => (
                <Item key={r.id} r={r} />
              ))}
            </Section>
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, empty, children }: { title: string; empty?: string; children: React.ReactNode[] }) {
  return (
    <section className="space-y-3">
      <h2 className="sr-only">{title}</h2>
      {children.length === 0 && empty ? (
        <p className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="grid gap-3">{children}</ul>
      )}
    </section>
  );
}

function Item({ r, cancellable = false }: { r: Awaited<ReturnType<typeof getMyRegistrations>>[number]; cancellable?: boolean }) {
  const e = r.event;
  return (
    <li>
      <Card variant="elevated">
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <Link href={`/events/${e.id}`} className="break-words font-heading text-lg font-semibold hover:text-primary hover:underline">{e.title}</Link>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <CalendarDays className="h-4 w-4 shrink-0 text-peacock" aria-hidden />
              {format(e.startsAt, "EEE d MMM yyyy, h:mm a")}
            </p>
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden />
              <span className="break-words">{e.address}</span>
            </p>
            {e.status === "CANCELLED" && (
              <p className="text-sm font-medium text-destructive">
                <Badge variant="destructive" className="mr-2"><Clock className="h-3 w-3" aria-hidden />Cancelled</Badge>
                This event was cancelled.
              </p>
            )}
          </div>
          {cancellable && (
            <form action={cancelRegistration.bind(null, e.id)}>
              <Button type="submit" variant="outline" size="sm">Cancel registration</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </li>
  );
}
