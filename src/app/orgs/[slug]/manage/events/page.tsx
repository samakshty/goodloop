import Link from "next/link";
import { format } from "date-fns";
import { Plus } from "lucide-react";
import { EmptyState } from "@/components/brand";
import { StatusBadge } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CauseBadge } from "@/features/discovery/cause";
import { getManageContext } from "@/features/organisations/manage/context";
import { listOrgEvents } from "@/features/organisations/manage/queries";

export default async function OrgEventsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { org } = await getManageContext(slug);
  const events = await listOrgEvents(org.id);

  if (events.length === 0) {
    return (
      <EmptyState
        title="No events under this organisation yet"
        description="Create an event from the organiser area and link it to this organisation."
        action={
          <Button asChild variant="warm">
            <Link href="/organiser/new">
              <Plus aria-hidden className="h-4 w-4" /> Create event
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button asChild variant="warm" size="sm">
          <Link href="/organiser/new">
            <Plus aria-hidden className="h-4 w-4" /> Create event
          </Link>
        </Button>
      </div>
      <Card variant="elevated" className="overflow-hidden">
        <ul className="divide-y">
          {events.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <CauseBadge cause={e.cause} />
                  <StatusBadge status={e.status} />
                </div>
                <Link href={`/events/${e.id}`} className="block font-heading text-lg font-semibold hover:text-primary hover:underline">
                  {e.title}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {format(e.startsAt, "EEE d MMM yyyy, h:mm a")} · {e._count.registrations} registered
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/organiser/${e.id}/registrations`}>Roster ({e._count.registrations})</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/organiser/${e.id}/edit`}>Edit</Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
