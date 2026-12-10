"use client";

import { useActionState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitGrievance } from "./grievance-actions";
import { CATEGORY_LABEL, GRIEVANCE_CATEGORIES } from "./grievance";

export function GrievanceForm({ name = "", email = "" }: { name?: string; email?: string }) {
  const [state, action, pending] = useActionState(submitGrievance, undefined);
  if (state?.success) {
    return (
      <div role="status" className="space-y-1 rounded-lg border bg-muted/40 p-4 text-sm">
        <p className="font-medium">Your grievance has been recorded.</p>
        <p>Reference: <code>{state.success.id}</code>. We will respond by {format(new Date(state.success.dueAt), "d MMMM yyyy")} at the latest.</p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2"><Label htmlFor="g-name">Name</Label><Input id="g-name" name="name" defaultValue={name} required maxLength={80} autoComplete="name" /></div>
      <div className="space-y-2"><Label htmlFor="g-email">Email (we reply here)</Label><Input id="g-email" name="email" type="email" defaultValue={email} required autoComplete="email" /></div>
      <div className="space-y-2">
        <Label htmlFor="g-category">About</Label>
        <select id="g-category" name="category" defaultValue="OTHER" className="flex h-11 w-full rounded-lg border border-input bg-background px-3 text-sm">
          {GRIEVANCE_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </select>
      </div>
      <div className="space-y-2"><Label htmlFor="g-message">Describe the problem</Label><Textarea id="g-message" name="message" required minLength={10} maxLength={3000} rows={6} /></div>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Submit grievance"}</Button>
    </form>
  );
}
