"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteMyAccount } from "./actions";

export function DeleteAccountForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(deleteMyAccount, undefined);
  return (
    <form action={action} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="confirm">Type {email} to confirm</Label>
        <Input
          id="confirm"
          name="confirm"
          autoComplete="off"
          required
          aria-invalid={!!state?.error || undefined}
          aria-describedby={state?.error ? "delete-confirm-error" : undefined}
        />
        {state?.error && (
          <p id="delete-confirm-error" role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}
      </div>
      <Button type="submit" variant="destructive" disabled={pending}>
        {pending ? "Deleting…" : "Delete my account"}
      </Button>
    </form>
  );
}
