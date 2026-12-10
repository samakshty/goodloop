"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { HandHeart, CalendarHeart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { PURPOSE_LABEL, SIGNUP_NOTICE, UI_TEXT, type Lang } from "@/features/privacy/notice";
import { signupAction } from "./actions";
import { signupSchema } from "./schema";
import { PasswordInput } from "./PasswordInput";
import { FieldError } from "./FieldError";
import { RegistrationFields } from "@/features/organisations/components/RegistrationFields";
import { orgSignupSchema } from "@/features/organisations/registration";

type Field = "name" | "email" | "password";
type Errors = Partial<Record<Field, string>>;
type AccountType = "USER" | "ORGANISER";

const ROLES = [
  { value: "USER", title: "Volunteer", desc: "Find events and give your time nearby.", Icon: HandHeart, tone: "text-peacock peer-checked:border-peacock peer-checked:bg-peacock/10" },
  { value: "ORGANISER", title: "Organisation", desc: "Run events and rally helpers. Needs admin approval.", Icon: CalendarHeart, tone: "text-primary peer-checked:border-primary peer-checked:bg-primary/10" },
] as const;

function RoleCards({ defaultType, onChange }: { defaultType: AccountType; onChange: (type: AccountType) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium leading-none">I want to join as</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {ROLES.map(({ value, title, desc, Icon, tone }) => (
          <label key={value} className="relative block cursor-pointer">
            <input type="radio" name="accountType" value={value} defaultChecked={defaultType === value} onChange={() => onChange(value)} className="peer sr-only" />
            <span
              className={cn(
                "flex h-full flex-col gap-1.5 rounded-xl border-2 border-border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-soft",
                "peer-focus-visible:ring-4 peer-focus-visible:ring-ring/30",
                tone,
              )}
            >
              <Icon className="h-6 w-6" aria-hidden />
              <span className="font-heading text-lg font-semibold text-foreground">{title}</span>
              <span className="text-sm text-muted-foreground">{desc}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const checkbox = "mt-1 h-4 w-4 shrink-0 rounded border-input accent-primary";

export function SignupForm({ defaultType = "USER", lang = "en" }: { defaultType?: AccountType; lang?: Lang }) {
  const notice = SIGNUP_NOTICE[lang];
  const ui = UI_TEXT[lang];
  const [state, action, pending] = useActionState(signupAction, undefined);
  const [errors, setErrors] = useState<Errors>({});
  const [orgErrors, setOrgErrors] = useState<Record<string, string>>({});
  const [type, setType] = useState<AccountType>(defaultType);

  function validate(name: Field, value: string) {
    const r = signupSchema.shape[name].safeParse(value);
    setErrors((e) => ({ ...e, [name]: r.success ? undefined : r.error.issues[0].message }));
  }
  const describe = (id: Field, extra?: string) =>
    [errors[id] ? `${id}-error` : null, extra].filter(Boolean).join(" ") || undefined;

  return (
    <form
      action={action}
      // Submitting this way keeps what was typed when the server returns an error.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        if (type === "ORGANISER") {
          const parsedOrg = orgSignupSchema.safeParse(Object.fromEntries(data));
          if (!parsedOrg.success) {
            const nextOrgErrors: Record<string, string> = {};
            for (const issue of parsedOrg.error.issues) {
              const key = String(issue.path[0] ?? "");
              if (key && !nextOrgErrors[key]) nextOrgErrors[key] = issue.message;
            }
            setOrgErrors(nextOrgErrors);
            return;
          }
          setOrgErrors({});
        }
        startTransition(() => action(data));
      }}
      className="space-y-5"
    >
      <input type="hidden" name="lang" value={lang} />
      <RoleCards defaultType={defaultType} onChange={setType} />
      {type === "ORGANISER" && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="orgName">Organisation name</Label>
            <Input
              id="orgName"
              name="orgName"
              required
              minLength={3}
              maxLength={80}
              autoComplete="organization"
              aria-invalid={!!orgErrors.orgName || undefined}
              aria-describedby={orgErrors.orgName ? "orgName-error" : undefined}
            />
            <FieldError id="orgName" message={orgErrors.orgName} />
          </div>
          <RegistrationFields errors={orgErrors} />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="name">{type === "ORGANISER" ? "Your name (contact person)" : "Name"}</Label>
        <Input
          id="name" name="name" required autoComplete="name"
          aria-invalid={!!errors.name} aria-describedby={describe("name")}
          onBlur={(e) => validate("name", e.target.value)}
        />
        <FieldError id="name" message={errors.name} />
      </div>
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
          id="password" name="password" required minLength={8} autoComplete="new-password"
          aria-invalid={!!errors.password} aria-describedby={describe("password", "password-hint")}
          onBlur={(e) => validate("password", e.target.value)}
        />
        <p id="password-hint" className="text-xs text-muted-foreground">Use at least 8 characters.</p>
        <FieldError id="password" message={errors.password} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="dateOfBirth">{ui.dobLabel}</Label>
        <Input id="dateOfBirth" name="dateOfBirth" type="date" required autoComplete="bday" max={new Date().toISOString().slice(0, 10)} />
        <p className="text-xs text-muted-foreground">{ui.dobHelp}</p>
      </div>

      <section aria-labelledby="notice-title" className="space-y-2 rounded-lg border bg-muted/40 p-3 text-sm">
        <h2 id="notice-title" className="font-medium">{notice.title}</h2>
        <p className="text-muted-foreground">{notice.intro}</p>
        <ul className="list-disc space-y-1 pl-5">
          {notice.items.map((i) => (
            <li key={i.what}>{i.what}: <span className="text-muted-foreground">{i.why}</span></li>
          ))}
        </ul>
        <p className="text-muted-foreground">{notice.rights}</p>
        <p>
          <Link href={`/privacy?lang=${lang}`} className="underline" target="_blank">{notice.link}</Link>
          {" · "}
          <Link href={`/signup?lang=${lang === "en" ? "hi" : "en"}`} className="underline" lang={lang === "en" ? "hi" : "en"}>{ui.switchLang}</Link>
        </p>
      </section>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">{ui.requiredHeading}</legend>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="acceptNotice" required className={checkbox} />
          <span>{PURPOSE_LABEL.ACCOUNT[lang]} (<Link href="/terms" className="underline" target="_blank">Terms</Link>)</span>
        </label>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">{ui.optionalHeading}</legend>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="emailNotifications" className={checkbox} />
          <span>{PURPOSE_LABEL.EMAIL_NOTIFICATIONS[lang]}</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="memberVisibility" className={checkbox} />
          <span>{PURPOSE_LABEL.MEMBER_VISIBILITY[lang]}</span>
        </label>
        <p className="text-xs text-muted-foreground">{ui.withdrawHint}</p>
      </fieldset>

      {state?.error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{state.error}</p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "Creating…" : "Create account"}</Button>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account? <Link href="/login" className="font-medium text-primary underline underline-offset-4">Log in</Link>
      </p>
    </form>
  );
}
