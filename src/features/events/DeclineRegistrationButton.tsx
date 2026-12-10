"use client";

// OWNER: Aditya. Button to remove a registered volunteer from an event.
import { useFormStatus } from "react-dom";
import { UserX } from "lucide-react";
import { ConfirmActionButton } from "@/components/ui/confirm-action";
import { declineRegistration } from "./actions";

function DeclineInner({ volunteerName }: { volunteerName?: string | null }) {
  const { pending } = useFormStatus();
  return (
    <ConfirmActionButton
      label={
        <span className="inline-flex items-center gap-1">
          <UserX className="h-3.5 w-3.5" aria-hidden />
          Remove
        </span>
      }
      confirmLabel={`Remove ${volunteerName ?? "volunteer"}`}
      pendingLabel="Removing..."
      variant="ghost"
      confirmVariant="destructive"
      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
      disabled={pending}
    />
  );
}

export function DeclineRegistrationButton({
  eventId,
  registrationId,
  volunteerName,
}: {
  eventId: string;
  registrationId: string;
  volunteerName?: string | null;
}) {
  return (
    <form action={declineRegistration.bind(null, eventId, registrationId)}>
      <DeclineInner volunteerName={volunteerName} />
    </form>
  );
}
