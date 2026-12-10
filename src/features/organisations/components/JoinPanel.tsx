"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Clock, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmActionButton } from "@/components/ui/confirm-action";
import { cancelRequest, joinOrganisation, leaveOrganisation, requestToJoin, type ActionResult } from "../actions/membership";
import { JoinDisclosure } from "@/features/privacy/JoinDisclosure";
import type { JoinButtonState } from "../rules";

/** The join button for an organisation profile; renders the right state and talks to the server actions. */
export function JoinPanel({
  organisationId,
  state,
  loginHref,
  canLeave = true,
}: {
  organisationId: string;
  state: JoinButtonState;
  loginHref: string;
  /** false for the last owner's UI hint; the server enforces the real rule. */
  canLeave?: boolean;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const run = (fn: (i: { organisationId: string }) => Promise<ActionResult>) =>
    start(async () => {
      const r = await fn({ organisationId });
      setMsg(r.ok ? { ok: true, text: r.message ?? "Done" } : { ok: false, text: r.error });
    });

  let control: React.ReactNode = null;
  switch (state) {
    case "LOGIN":
      control = (
        <Button asChild variant="warm" className="w-full">
          <Link href={loginHref}>Log in to join</Link>
        </Button>
      );
      break;
    case "JOIN":
      control = <Button variant="warm" className="w-full" onClick={() => run(joinOrganisation)} disabled={pending}>{pending ? "Joining…" : "Join"}</Button>;
      break;
    case "REQUEST":
      control = <Button variant="warm" className="w-full" onClick={() => run(requestToJoin)} disabled={pending}>{pending ? "Sending…" : "Request to join"}</Button>;
      break;
    case "PENDING":
      control = (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="warning"><Clock className=" h-3.5 w-3.5" aria-hidden /> Request pending</Badge>
          <Button variant="outline" size="sm" onClick={() => run(cancelRequest)} disabled={pending}>Cancel request</Button>
        </div>
      );
      break;
    case "MEMBER":
      control = (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success" className="py-1 text-sm"><Check className="h-4 w-4" aria-hidden /> You&apos;re a member</Badge>
            {canLeave && (
              <ConfirmActionButton
                label="Leave"
                confirmLabel="Confirm leave"
                pendingLabel="Leaving…"
                variant="outline"
                disabled={pending}
                onConfirm={() => run(leaveOrganisation)}
              />
            )}
          </div>
          {!canLeave && (
            <p className="text-xs text-muted-foreground">You are the only owner. Transfer ownership in Manage before leaving.</p>
          )}
        </div>
      );
      break;
    case "INVITE_ONLY":
      control = <div className="space-y-1"><Badge variant="secondary"><Lock className="h-3.5 w-3.5" aria-hidden /> Invite only</Badge><p className="text-xs text-muted-foreground">Ask an organiser for an invite link.</p></div>;
      break;
    default:
      control = null;
  }

  if (!control) return null;
  return (
    <div className="space-y-2">
      {control}
      {(state === "JOIN" || state === "REQUEST") && <JoinDisclosure />}
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-sm text-muted-foreground" : "text-sm text-destructive"}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
