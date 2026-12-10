// OWNER: Aditya. Page to edit an existing event.
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { updateEvent } from "@/features/events/actions";
import { EventForm } from "@/features/events/EventForm";
import { db } from "@/lib/db";
import { requireEventManager } from "@/features/events/guard";
import { getManageableOrgs } from "@/features/events/queries";

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { user, event } = await requireEventManager(id);
  if (!event) notFound();
  const organisations = await getManageableOrgs(user.id);
  // Keep the current organisation selectable even if the user can no longer host new events there,
  // so saving does not silently detach the event.
  if (event.organisationId && !organisations.some((o) => o.id === event.organisationId)) {
    const current = await db.organisation.findUnique({
      where: { id: event.organisationId },
      select: { id: true, name: true },
    });
    if (current) organisations.push(current);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/organiser"
        className="inline-flex min-h-8 items-center gap-2 text-sm text-muted-foreground hover:text-foreground hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to Dashboard
      </Link>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle as="h1" className="text-h3">Edit Opportunity</CardTitle>
          <p className="text-sm text-muted-foreground">
            Update the details for &ldquo;{event.title}&rdquo;.
          </p>
        </CardHeader>
        <CardContent>
          <EventForm
            event={event}
            organisations={organisations}
            action={updateEvent.bind(null, event.id)}
            submitLabel="Save Changes"
          />
        </CardContent>
      </Card>
    </div>
  );
}
