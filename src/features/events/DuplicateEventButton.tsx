"use client";

// OWNER: Aditya. Duplicate button for event cloning.
import { useFormStatus } from "react-dom";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { duplicateEvent } from "./actions";

function DuplicateSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button
      variant="outline"
      size="sm"
      type="submit"
      disabled={pending}
      aria-label="Duplicate this event as a draft"
      className="flex items-center gap-1.5"
    >
      <Copy className="h-3.5 w-3.5" aria-hidden />
      {pending ? "Duplicating..." : "Duplicate"}
    </Button>
  );
}

export function DuplicateEventButton({ eventId }: { eventId: string }) {
  return (
    <form action={duplicateEvent.bind(null, eventId)}>
      <DuplicateSubmit />
    </form>
  );
}
