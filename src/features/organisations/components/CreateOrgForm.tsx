"use client";

import { startTransition, useActionState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CAUSES } from "@/features/events/types";
import { CAUSE_META } from "@/features/discovery/cause";
import { createOrganisation } from "../actions/create";
import { RegistrationFields } from "./RegistrationFields";

const selectClass = "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm";

export function CreateOrgForm() {
  const [state, action, pending] = useActionState(createOrganisation, undefined);
  const fe = state?.fieldErrors ?? {};
  const err = (k: string) => fe[k] && <p role="alert" className="text-sm text-destructive">{fe[k]}</p>;

  return (
    <form
      action={action}
      // Submitting this way keeps what was typed when the server returns an error.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-5"
    >
      {state?.error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {state.error}
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="name">Organisation name</Label>
        <Input id="name" name="name" required minLength={3} maxLength={80} aria-invalid={!!fe.name} />
        {err("name")}
      </div>
      <div className="space-y-2">
        <Label htmlFor="slug">Web address (optional)</Label>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="shrink-0">/orgs/</span>
          <Input id="slug" name="slug" placeholder="made from the name if empty" maxLength={40} aria-invalid={!!fe.slug} />
        </div>
        {err("slug")}
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" required rows={5} minLength={10} maxLength={2000} aria-invalid={!!fe.description} />
        {err("description")}
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Causes</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CAUSES.map((c) => (
            <label key={c} className="flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm">
              <input type="checkbox" name="causes" value={c} className="h-4 w-4" />
              {CAUSE_META[c].label}
            </label>
          ))}
        </div>
        {err("causes")}
      </fieldset>
      <RegistrationFields errors={fe} />
      <div className="space-y-2">
        <Label htmlFor="website">Website (optional)</Label>
        <Input id="website" name="website" type="url" placeholder="https://" maxLength={200} />
        {err("website")}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="joinPolicy">How can people join?</Label>
          <select id="joinPolicy" name="joinPolicy" defaultValue="REQUEST" className={selectClass}>
            <option value="OPEN">Open: anyone can join</option>
            <option value="REQUEST">Request: admins approve</option>
            <option value="INVITE_ONLY">Invite only</option>
          </select>
          {err("joinPolicy")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="visibility">Visibility</Label>
          <select id="visibility" name="visibility" defaultValue="PUBLIC" className={selectClass}>
            <option value="PUBLIC">Public: listed in the directory</option>
            <option value="PRIVATE">Private: members only</option>
          </select>
        </div>
      </div>
      <Button type="submit" className="w-full sm:w-auto" disabled={pending}>
        {pending ? "Creating…" : "Create organisation"}
      </Button>
    </form>
  );
}
