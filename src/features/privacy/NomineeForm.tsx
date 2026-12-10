"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { removeNominee, saveNominee } from "./actions";

export function NomineeForm({ nominee }: { nominee: { name: string; email: string; relationship: string } | null }) {
  const [state, action, pending] = useActionState(saveNominee, undefined);
  return (
    <div className="space-y-3">
      <form action={action} className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="n-name">Their name</Label>
          <Input id="n-name" name="name" defaultValue={nominee?.name} required maxLength={80} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="n-email">Their email</Label>
          <Input id="n-email" name="email" type="email" defaultValue={nominee?.email} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="n-rel">Relationship</Label>
          <Input id="n-rel" name="relationship" defaultValue={nominee?.relationship} required maxLength={60} />
        </div>
        {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
        {state?.success && <p role="status" className="text-sm text-primary">{state.success}</p>}
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : nominee ? "Update nominee" : "Save nominee"}
        </Button>
      </form>
      {nominee && (
        <form action={removeNominee}>
          <ConfirmActionButton label="Remove nominee" confirmLabel="Confirm remove" variant="outline" size="sm" />
        </form>
      )}
    </div>
  );
}
