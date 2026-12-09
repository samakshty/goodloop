import Link from "next/link";
import { format } from "date-fns";
import { Card } from "@/components/ui/card";
import { getManageContext } from "@/features/organisations/manage/context";
import { listOrgEvents } from "@/features/organisations/manage/queries";

export default async function OrgEventsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { org } = await getManageContext(slug);
  const events = await listOrgEvents(org.id);

  if (events.length === 0) {
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        No events yet. Create one from the{" "}
        <Link href="/organiser/new" className="underline">
          organiser area
        </Link>{" "}
        and choose this organisation.
      </Card>
    );
  }

  return (
    <ul className="divide-y rounded-lg border bg-card">
      {events.map((e) => (
        <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="font-medium">{e.title}</p>
            <p className="text-xs text-muted-foreground">
              {format(e.startsAt, "EEE d MMM yyyy, h:mm a")} - {e.status} - {e._count.registrations} registered
            </p>
          </div>
          <div className="flex gap-3 text-sm">
            <Link href={`/organiser/${e.id}/registrations`} className="underline">
              Roster
            </Link>
            <Link href={`/organiser/${e.id}/edit`} className="underline">
              Edit
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
