"use client";

// OWNER: Aditya. Quick action buttons to publish, unpublish, or cancel events.
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/ui/confirm-action";
import { setEventStatus } from "./actions";
import type { EventStatus } from "./types";

function StatusSubmitButton({
  label,
  pendingLabel,
  className,
}: {
  label: string;
  pendingLabel: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button variant="outline" size="sm" type="submit" disabled={pending} className={className}>
      {pending ? pendingLabel : label}
    </Button>
  );
}

export function EventStatusButton({
  eventId,
  currentStatus,
}: {
  eventId: string;
  currentStatus: EventStatus;
}) {
  if (currentStatus === "DRAFT") {
    return (
      <form action={setEventStatus.bind(null, eventId, "PUBLISHED")}>
        <StatusSubmitButton
          label="Publish"
          pendingLabel="Publishing..."
          className="text-success hover:text-success"
        />
      </form>
    );
  }

  if (currentStatus === "PUBLISHED") {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <form action={setEventStatus.bind(null, eventId, "DRAFT")}>
          <StatusSubmitButton label="Unpublish" pendingLabel="Updating..." />
        </form>
        <form action={setEventStatus.bind(null, eventId, "CANCELLED")}>
          <ConfirmActionButton
            label="Cancel event"
            confirmLabel="Confirm cancel"
            pendingLabel="Cancelling..."
            variant="outline"
            confirmVariant="destructive"
            className="text-destructive hover:text-destructive"
          />
        </form>
      </div>
    );
  }

  // CANCELLED
  return (
    <form action={setEventStatus.bind(null, eventId, "DRAFT")}>
      <StatusSubmitButton label="Restore as Draft" pendingLabel="Restoring..." />
    </form>
  );
}
