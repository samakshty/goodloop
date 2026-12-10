"use client";

import { useActionState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { submitGrievance } from "./grievance-actions";
import { CATEGORY_LABEL, GRIEVANCE_CATEGORIES } from "./grievance";

export function GrievanceForm({ name = "", email = "" }: { name?: string; email?: string }) {
  const [state, action, pending] = useActionState(submitGrievance, undefined);
  if (state?.success) {
    return (
      <Card variant="warm">
        <CardContent className="space-y-1 p-5 text-sm" role="status">
          <p className="font-semibold">Your grievance has been recorded.</p>
          <p>
            Reference: <code className="rounded bg-card px-1.5 py-0.5">{state.success.id}</code>. We will respond by{" "}
            {format(new Date(state.success.dueAt), "d MMMM yyyy")} at the latest.
          </p>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card variant="elevated">
      <CardContent className="p-5 sm:p-6">
        <form action={action} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="g-name">Name</Label>
            <Input id="g-name" name="name" defaultValue={name} required maxLength={80} autoComplete="name" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="g-email">Email (we reply here)</Label>
            <Input id="g-email" name="email" type="email" defaultValue={email} required autoComplete="email" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="g-category">About</Label>
            <Select id="g-category" name="category" defaultValue="OTHER">
              {GRIEVANCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="g-message">Describe the problem</Label>
            <Textarea id="g-message" name="message" required minLength={10} maxLength={3000} rows={6} />
          </div>
          {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
          <Button type="submit" variant="warm" disabled={pending}>
            {pending ? "Sending…" : "Submit grievance"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
