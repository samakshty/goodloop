// OWNER: Aditya. Page to create a new event.
import { PageHeader } from "@/components/dashboard";
import { createEvent } from "@/features/events/actions";
import { EventForm } from "@/features/events/EventForm";
import { getManageableOrgs } from "@/features/events/queries";
import { requireApprovedOrganiser } from "@/lib/session";

export default async function NewEventPage() {
  const user = await requireApprovedOrganiser();
  const organisations = await getManageableOrgs(user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Organiser"
        back={{ href: "/organiser", label: "Back to Dashboard" }}
        title="Create New Opportunity"
        description="Fill in the details below to list a new volunteering opportunity."
      />
      <EventForm action={createEvent} organisations={organisations} submitLabel="Create Opportunity" />
    </div>
  );
}
