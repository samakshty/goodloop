"use client";

// OWNER: Aditya. Client button with two-step inline delete confirmation.
import { useFormStatus } from "react-dom";
import { ConfirmActionButton } from "@/components/ui/confirm-action";
import { deleteEvent } from "./actions";

function DeleteConfirmInner() {
  const { pending } = useFormStatus();
  return (
    <ConfirmActionButton
      label="Delete"
      confirmLabel="Confirm delete"
      pendingLabel="Deleting..."
      variant="destructive"
      confirmVariant="destructive"
      disabled={pending}
    />
  );
}

export function DeleteEventButton({ eventId }: { eventId: string }) {
  return (
    <form action={deleteEvent.bind(null, eventId)}>
      <DeleteConfirmInner />
    </form>
  );
}
