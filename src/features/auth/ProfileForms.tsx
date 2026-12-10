"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "./PasswordInput";
import { changePassword, updateProfile } from "./profile-actions";
import type { ProfileState } from "./profile-schema";

function Feedback({ state }: { state: ProfileState }) {
  if (state?.error) return <p role="alert" className="text-sm text-destructive">{state.error}</p>;
  if (state?.success) return <p role="status" className="text-sm text-primary">{state.success}</p>;
  return null;
}

function Field({
  id, label, error, ...props
}: { id: string; label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <p id={`${id}-error`} className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export function NameForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field id="name" label="Name" defaultValue={name} required error={state?.fieldErrors?.name} autoComplete="name" />
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={email} disabled readOnly />
        <p className="text-xs text-muted-foreground">Your email can&apos;t be changed.</p>
      </div>
      <Feedback state={state} />
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  const pwErr = (id: "currentPassword" | "newPassword" | "confirmPassword", label: string, autoComplete: string) => {
    const error = state?.fieldErrors?.[id];
    return (
      <div className="space-y-2">
        <Label htmlFor={id}>{label}</Label>
        <PasswordInput
          id={id}
          name={id}
          required
          autoComplete={autoComplete}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {error && <p id={`${id}-error`} role="alert" className="text-xs text-destructive">{error}</p>}
      </div>
    );
  };

  return (
    <form action={action} className="space-y-4" key={state?.success ? "done" : "form"}>
      {pwErr("currentPassword", "Current password", "current-password")}
      {pwErr("newPassword", "New password", "new-password")}
      {pwErr("confirmPassword", "Confirm new password", "new-password")}
      <Feedback state={state} />
      <Button type="submit" disabled={pending}>{pending ? "Updating…" : "Change password"}</Button>
    </form>
  );
}
