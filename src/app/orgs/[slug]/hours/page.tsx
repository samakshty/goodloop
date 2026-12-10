// /orgs/[slug]/hours: org admins mark attendance and hours per registration after an event.
import Link from "next/link";
import { format } from "date-fns";
import { Download } from "lucide-react";
import { EmptyState } from "@/components/brand";
import { PageHeader } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { AttendanceRowForm } from "@/features/hours/AttendanceRowForm";
import { getEventRoster, getOrgPastEvents } from "@/features/hours/queries";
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
      <PageHeader
        eyebrow="Attendance & seva"
        back={{ href: `/orgs/${org.slug}`, label: org.name }}
        title="Volunteer hours"
        description="Mark who attended and for how long. Enter hours as 1.5 or 1:30."
      />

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

      {events.length > 0 && !selected && (
        <EmptyState
          title="Choose an event above"
          description="Select any past or ongoing event pill to view its volunteers and log hours."
        />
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
                <AttendanceRowForm key={r.registrationId} eventId={selected.event.id} row={r} />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
