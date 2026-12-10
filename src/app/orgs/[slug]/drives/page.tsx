// /orgs/[slug]/drives: org admins set goals and update collected amounts for the organisation's events.
import Link from "next/link";
import { format } from "date-fns";
import { EmptyState } from "@/components/brand";
import { PageHeader, StatusBadge } from "@/components/dashboard";
import { Card, CardContent } from "@/components/ui/card";
import { DriveCollectedControls, DriveGoalForm } from "@/features/drives/DriveForms";
import { DriveProgress } from "@/features/drives/DriveProgress";
import { getOrgEventsWithDrive } from "@/features/drives/queries";
import { requireOrgBySlug } from "@/lib/org-session";

export const metadata = { title: "Drives" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { org } = await requireOrgBySlug(slug, "ADMIN");
  const events = await getOrgEventsWithDrive(org.id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Resource drives"
        back={{ href: `/orgs/${org.slug}`, label: org.name }}
        title="Drives and goals"
        description="Set a goal such as 200 units of blood or 500 meals, then update the collected amount. Progress is public."
      />

      {events.length === 0 ? (
        <EmptyState title="No events yet" description="Create an event under the organisation first, then set a goal for it here." />
      ) : (
        <ul className="grid gap-4">
          {events.map((e) => (
            <li key={e.id}>
              <Card variant="elevated">
                <CardContent className="space-y-4 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link href={`/events/${e.id}`} className="font-heading text-lg font-semibold hover:text-primary hover:underline">
                        {e.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {format(e.startsAt, "d MMM yyyy")}
                      </p>
                    </div>
                    <StatusBadge status={e.status} />
                  </div>
                  {e.drive && <DriveProgress drive={e.drive} />}
                  <DriveGoalForm eventId={e.id} drive={e.drive} />
                  {e.drive && <DriveCollectedControls eventId={e.id} collectedAmount={e.drive.collectedAmount} />}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
