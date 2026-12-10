// OWNER: Aditya. Page to edit an existing event.
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/dashboard";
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
      <PageHeader
        eyebrow="Organiser"
        back={{ href: "/organiser", label: "Back to Dashboard" }}
        title="Edit Opportunity"
        description={<>Update the details for &ldquo;{event.title}&rdquo;.</>}
      />
      <EventForm
        event={event}
        organisations={organisations}
        action={updateEvent.bind(null, event.id)}
        submitLabel="Save Changes"
      />
    </div>
  );
}
