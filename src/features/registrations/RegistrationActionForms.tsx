"use client";

import { useState, useTransition } from "react";
import { HeartHandshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/ui/confirm-action";

export function RegisterSubmitForm({ action }: { action: () => Promise<void> }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          start(async () => {
            try {
              await action();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not register right now. Please try again.");
            }
          });
        }}
      >
        <Button type="submit" variant="warm" size="lg" className="w-full" disabled={pending}>
          <HeartHandshake className="h-5 w-5" aria-hidden />
          {pending ? "Registering..." : "Register interest"}
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function CancelRegistrationForm({ action }: { action: () => Promise<void> }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-1.5">
      <ConfirmActionButton
        label="Cancel registration"
        confirmLabel="Confirm cancel"
        pendingLabel="Cancelling..."
        variant="outline"
        confirmVariant="destructive"
        size="sm"
        disabled={pending}
        onConfirm={() => {
          setError(null);
          start(async () => {
            try {
              await action();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not cancel registration.");
            }
          });
        }}
      />
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
