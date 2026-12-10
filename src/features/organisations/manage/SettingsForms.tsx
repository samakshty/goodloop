"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CAUSE_META } from "@/features/discovery/cause";
import { CAUSES, type Cause } from "@/features/events/types";
import { archiveOrganisation, transferOwnership, updateOrgSettings } from "./actions";

type Org = {
  id: string;
  slug: string;
  name: string;
  description: string;
  website: string | null;
  address: string | null;
  causes: string[];
  joinPolicy: "OPEN" | "REQUEST" | "INVITE_ONLY";
  visibility: "PUBLIC" | "PRIVATE";
};

export function SettingsForm({ org, disabled }: { org: Org; disabled: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(fd: FormData) {
    start(async () => {
      const r = await updateOrgSettings({
        organisationId: org.id,
        name: fd.get("name"),
        description: fd.get("description") ?? "",
        website: fd.get("website") ?? "",
        address: fd.get("address") ?? "",
        causes: fd.getAll("causes"),
        joinPolicy: fd.get("joinPolicy"),
        visibility: fd.get("visibility"),
      });
      if (r.ok) {
        setErrors({});
        setMsg({ ok: true, text: "Saved" });
      } else {
        setErrors("fieldErrors" in r ? r.fieldErrors : {});
        setMsg({ ok: false, text: r.error });
      }
    });
  }

  const err = (k: string) => errors[k] && <p id={`${k}-error`} className="text-xs text-destructive">{errors[k]}</p>;
  const a11y = (k: string) => ({ "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `${k}-error` : undefined });

  return (
    <form action={submit} className="space-y-4">
      <fieldset disabled={disabled || pending} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" defaultValue={org.name} required {...a11y("name")} />
          {err("name")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" defaultValue={org.description} rows={5} {...a11y("description")} />
          {err("description")}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="website">Website</Label>
            <Input id="website" name="website" defaultValue={org.website ?? ""} placeholder="https://" {...a11y("website")} />
            {err("website")}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="address">Location</Label>
            <Input id="address" name="address" defaultValue={org.address ?? ""} {...a11y("address")} />
            {err("address")}
          </div>
        </div>
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium leading-none">Causes</legend>
          <div className="flex flex-wrap gap-2 text-sm">
            {CAUSES.map((c) => (
              <label key={c} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 transition-colors hover:border-primary/40">
                <input type="checkbox" name="causes" value={c} className="h-4 w-4 accent-[hsl(var(--primary))]" defaultChecked={org.causes.includes(c)} />
                <span>{CAUSE_META[c as Cause]?.label ?? c}</span>
              </label>
            ))}
          </div>
          {err("causes")}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="joinPolicy">Who can join</Label>
            <Select id="joinPolicy" name="joinPolicy" defaultValue={org.joinPolicy}>
              <option value="OPEN">Open: anyone can join</option>
              <option value="REQUEST">Request to join</option>
              <option value="INVITE_ONLY">Invite only</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="visibility">Visibility</Label>
            <Select id="visibility" name="visibility" defaultValue={org.visibility}>
              <option value="PUBLIC">Public</option>
              <option value="PRIVATE">Private</option>
            </Select>
          </div>
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={disabled || pending}>
          {pending ? "Saving..." : "Save changes"}
        </Button>
        <p role={msg && !msg.ok ? "alert" : "status"} className={msg?.ok === false ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {msg?.text}
        </p>
      </div>
    </form>
  );
}

export function DangerZone({
  organisationId,
  slug,
  admins,
}: {
  organisationId: string;
  slug: string;
  admins: { memberId: string; label: string }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [target, setTarget] = useState(admins[0]?.memberId ?? "");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Something went wrong");
      else router.refresh();
    });
  };

  return (
    <Card className="border-destructive/40">
      <CardHeader className="pb-3">
        <CardTitle as="h2" className="text-lg text-destructive">Owner actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="confirm">
            Type <code>{slug}</code> to unlock either action below
          </Label>
          <Input id="confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
        </div>
        <div className="space-y-2 border-t pt-4">
          <h3 className="text-sm font-semibold">Transfer ownership</h3>
          {admins.length === 0 ? (
            <p className="text-sm text-muted-foreground">Promote a member to admin first; ownership can only go to an admin.</p>
          ) : (
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[14rem] flex-1 space-y-1.5">
                <Label htmlFor="new-owner">New owner</Label>
                <Select
                  id="new-owner"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                >
                  {admins.map((a) => (
                    <option key={a.memberId} value={a.memberId}>
                      {a.label}
                    </option>
                  ))}
                </Select>
              </div>
              <Button
                variant="outline"
                className="h-11"
                disabled={pending || confirmText !== slug}
                onClick={() => run(() => transferOwnership({ organisationId, memberId: target, confirm: confirmText }))}
              >
                {pending ? "Transferring..." : "Transfer ownership"}
              </Button>
            </div>
          )}
        </div>
        <div className="space-y-2 border-t pt-4">
          <h3 className="text-sm font-semibold">Archive organisation</h3>
          <p className="text-sm text-muted-foreground">Hides the organisation and makes it read-only. Data is preserved.</p>
          <Button
            variant="destructive"
            disabled={pending || confirmText !== slug}
            onClick={() => run(() => archiveOrganisation({ organisationId, confirm: confirmText }))}
          >
            {pending ? "Archiving..." : "Archive organisation"}
          </Button>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
