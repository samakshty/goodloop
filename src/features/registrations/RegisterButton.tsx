// Contract: <RegisterButton eventId={string} />. A server component: it reads the user's
// state and renders the right control (login link, register, cancel, full, ended).
import Link from "next/link";
import { Check, HeartHandshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PURPOSE_LABEL } from "@/features/privacy/notice";
import { cancelRegistration, registerInterest } from "./actions";
import { getRegistrationState } from "./queries";

export async function RegisterButton({ eventId }: { eventId: string }) {
  const s = await getRegistrationState(eventId);
  if (!s) return null;

  const spots =
    s.capacity !== null ? (
      <div className="space-y-1.5">
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={s.capacity}
          aria-valuenow={Math.min(s.taken, s.capacity)}
          aria-label="Spots taken"
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-peacock"
            style={{ width: `${s.capacity > 0 ? Math.min(100, Math.round((s.taken / s.capacity) * 100)) : 0}%` }}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {s.taken} of {s.capacity} spots taken
        </p>
      </div>
    ) : null;

  if (s.isOrganiser) {
    return (
      <p className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium text-secondary-foreground">You are organising this event.</p>
    );
  }

  if (s.registered) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/12 px-3 py-1.5 text-sm font-semibold text-success">
            <Check className="h-4 w-4" aria-hidden /> You&apos;re registered
          </span>
          <form action={cancelRegistration.bind(null, eventId)}>
            <Button type="submit" variant="outline" size="sm">Cancel registration</Button>
          </form>
        </div>
        {spots}
      </div>
    );
  }

  if (s.ended) return <p className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">This event has ended.</p>;

  if (!s.signedIn) {
    return (
      <div className="space-y-3">
        <Button asChild variant="warm" size="lg" className="w-full">
          <Link href={`/login?callbackUrl=${encodeURIComponent(`/events/${eventId}`)}`}>
            <HeartHandshake className="h-5 w-5" aria-hidden /> Log in to register interest
          </Link>
        </Button>
        {spots}
      </div>
    );
  }

  if (s.full) {
    return (
      <div className="space-y-3">
        <Button disabled size="lg" className="w-full">Event full</Button>
        {spots}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <form action={registerInterest.bind(null, eventId)}>
        <Button type="submit" variant="warm" size="lg" className="w-full">
          <HeartHandshake className="h-5 w-5" aria-hidden /> Register interest
        </Button>
      </form>
      <p className="text-xs text-muted-foreground" data-testid="registration-disclosure">
        {PURPOSE_LABEL.EVENT_REGISTRATION_SHARING.en} <Link href="/privacy" className="underline">Privacy</Link>
      </p>
      {spots}
    </div>
  );
}
