// /orgs/[slug]/hours: org admins mark attendance and hours per registration after an event.
import Link from "next/link";
import { format } from "date-fns";
import { Download } from "lucide-react";
import { EmptyState } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { recordAttendance } from "@/features/hours/actions";
import { getEventRoster, getOrgPastEvents } from "@/features/hours/queries";
import { formatMinutes } from "@/features/hours/totals";
import { requireOrgBySlug } from "@/lib/org-session";

export const metadata = { title: "Volunteer hours" };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ event?: string }>;
}) {
  const { slug } = await params;
  const { event: eventId } = await searchParams;
  const { org } = await requireOrgBySlug(slug, "ADMIN");

  const events = await getOrgPastEvents(org.id);
  const selected = eventId ? await getEventRoster(org.id, eventId) : null;

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/orgs/${org.slug}`} className="inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground hover:text-foreground">
          &larr; {org.name}
        </Link>
        <h1 className="text-h2">Volunteer hours</h1>
        <p className="text-sm text-muted-foreground">Mark who attended and for how long. Enter hours as 1.5 or 1:30.</p>
      </div>

      {events.length === 0 ? (
        <EmptyState title="No events have started yet" description="Attendance can be recorded once an event begins." />
      ) : (
        <nav aria-label="Events" className="flex flex-wrap gap-2">
          {events.map((e) => (
            <Link
              key={e.id}
              href={`/orgs/${org.slug}/hours?event=${e.id}`}
              aria-current={selected?.event.id === e.id ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors ${selected?.event.id === e.id ? "border-primary bg-primary/10 text-primary" : "bg-card hover:bg-muted"}`}
            >
              {e.title} · {format(e.startsAt, "d MMM")}
            </Link>
          ))}
        </nav>
      )}

      {selected && (
        <section className="space-y-3" aria-label={`Attendance for ${selected.event.title}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-h3">{selected.event.title}</h2>
            <Button asChild variant="outline" size="sm">
              <a href={`/orgs/${org.slug}/hours/export?event=${selected.event.id}`}>
                <Download className="h-4 w-4" aria-hidden /> Export CSV
              </a>
            </Button>
          </div>
          {selected.roster.length === 0 ? (
            <EmptyState title="Nobody registered for this event" />
          ) : (
            <ul className="card-elevated divide-y overflow-hidden">
              {selected.roster.map((r) => (
                <li key={r.registrationId} className="p-4">
                  <form action={recordAttendance} className="flex flex-wrap items-center gap-3">
                    <input type="hidden" name="eventId" value={selected.event.id} />
                    <input type="hidden" name="registrationId" value={r.registrationId} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{r.name ?? "Anonymous"}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {r.recorded ? (r.attended ? `Attended, ${formatMinutes(r.minutes)}` : "Marked absent") : "Not recorded"}
                      </p>
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="attended" defaultChecked={r.recorded ? r.attended : true} className="h-5 w-5 accent-[hsl(var(--primary))]" />
                      Attended
                    </label>
                    <Input
                      name="hours"
                      aria-label={`Hours for ${r.name ?? "volunteer"}`}
                      defaultValue={r.minutes ? (r.minutes / 60).toString() : ""}
                      placeholder="hours"
                      inputMode="decimal"
                      className="w-24"
                    />
                    <Button type="submit" size="sm">
                      Save
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
