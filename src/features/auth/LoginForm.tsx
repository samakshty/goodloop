"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction } from "./actions";
import { loginSchema } from "./schema";
import { PasswordInput } from "./PasswordInput";
import { FieldError } from "./FieldError";

type Field = "email" | "password";
type Errors = Partial<Record<Field, string>>;

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const [errors, setErrors] = useState<Errors>({});

  function validate(name: Field, value: string) {
    const r = loginSchema.shape[name].safeParse(value);
    setErrors((e) => ({ ...e, [name]: r.success ? undefined : r.error.issues[0].message }));
  }
  const describe = (id: Field) => (errors[id] ? `${id}-error` : undefined);

  return (
    <form
      action={action}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-5"
    >
      <input type="hidden" name="callbackUrl" value={callbackUrl ?? ""} />
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com"
          aria-invalid={!!errors.email} aria-describedby={describe("email")}
          onBlur={(e) => validate("email", e.target.value)}
        />
        <FieldError id="email" message={errors.email} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password" name="password" required autoComplete="current-password"
          aria-invalid={!!errors.password} aria-describedby={describe("password")}
          onBlur={(e) => validate("password", e.target.value)}
        />
        <FieldError id="password" message={errors.password} />
      </div>
      {state?.error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{state.error}</p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "Signing in…" : "Log in"}</Button>
      <p className="text-center text-sm text-muted-foreground">
        New here? <Link href="/signup" className="font-medium text-primary underline underline-offset-4">Create an account</Link>
      </p>
    </form>
  );
}
