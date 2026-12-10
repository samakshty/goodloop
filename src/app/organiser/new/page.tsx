// OWNER: Aditya. Page to create a new event.
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createEvent } from "@/features/events/actions";
import { EventForm } from "@/features/events/EventForm";
import { getManageableOrgs } from "@/features/events/queries";
import { requireApprovedOrganiser } from "@/lib/session";

export default async function NewEventPage() {
  const user = await requireApprovedOrganiser();
  const organisations = await getManageableOrgs(user.id);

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
          <CardTitle as="h1" className="text-h3">Create New Opportunity</CardTitle>
          <p className="text-sm text-muted-foreground">
            Fill in the details below to list a new volunteering opportunity.
          </p>
        </CardHeader>
        <CardContent>
          <EventForm action={createEvent} organisations={organisations} submitLabel="Create Opportunity" />
        </CardContent>
      </Card>
    </div>
  );
}
