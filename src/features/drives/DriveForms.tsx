"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { removeDrive, saveDriveGoal, updateCollected } from "./actions";
import { DRIVE_KINDS, DRIVE_KIND_LABEL, driveCollectedSchema, driveGoalSchema } from "./progress";

type ExistingDrive = {
  kind: string;
  goalLabel: string;
  goalAmount: number;
  collectedAmount: number;
} | null;

export function DriveGoalForm({ eventId, drive }: { eventId: string; drive: ExistingDrive }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const parsed = driveGoalSchema.safeParse(Object.fromEntries(fd));
        if (!parsed.success) {
          setMsg({ ok: false, text: parsed.error.issues[0].message });
          return;
        }
        setMsg(null);
        start(async () => {
          try {
            await saveDriveGoal(fd);
            setMsg({ ok: true, text: drive ? "Goal updated" : "Goal saved" });
          } catch {
            setMsg({ ok: false, text: "Could not save goal. Please try again." });
          }
        });
      }}
      className="space-y-2"
    >
      <div className="grid gap-3 sm:grid-cols-4 sm:items-end">
        <input type="hidden" name="eventId" value={eventId} />
        <div className="space-y-1">
          <Label htmlFor={`kind-${eventId}`}>Type</Label>
          <Select id={`kind-${eventId}`} name="kind" defaultValue={drive?.kind ?? "BLOOD"}>
            {DRIVE_KINDS.map((k) => (
              <option key={k} value={k}>
                {DRIVE_KIND_LABEL[k]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor={`label-${eventId}`}>Goal label</Label>
          <Input id={`label-${eventId}`} name="goalLabel" maxLength={60} required placeholder="units of blood" defaultValue={drive?.goalLabel} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`goal-${eventId}`}>Goal amount</Label>
          <Input id={`goal-${eventId}`} name="goalAmount" type="number" min={1} max={1000000} required defaultValue={drive?.goalAmount} />
        </div>
        <Button type="submit" className="h-11" disabled={pending}>
          {pending ? "Saving..." : drive ? "Update goal" : "Set goal"}
        </Button>
      </div>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-xs text-primary" : "text-xs text-destructive"}>
          {msg.text}
        </p>
      )}
    </form>
  );
}

export function DriveCollectedControls({ eventId, collectedAmount }: { eventId: string; collectedAmount: number }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <div className="space-y-2 border-t pt-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const parsed = driveCollectedSchema.safeParse(Object.fromEntries(fd));
            if (!parsed.success) {
              setMsg({ ok: false, text: parsed.error.issues[0].message });
              return;
            }
            setMsg(null);
            start(async () => {
              try {
                await updateCollected(fd);
                setMsg({ ok: true, text: "Collected amount updated" });
              } catch {
                setMsg({ ok: false, text: "Could not update collected amount." });
              }
            });
          }}
          className="flex flex-wrap items-end gap-3"
        >
          <input type="hidden" name="eventId" value={eventId} />
          <div className="space-y-1">
            <Label htmlFor={`col-${eventId}`}>Collected so far</Label>
            <Input id={`col-${eventId}`} name="collectedAmount" type="number" min={0} required defaultValue={collectedAmount} className="w-36" />
          </div>
          <Button type="submit" variant="outline" className="h-11" disabled={pending}>
            {pending ? "Saving..." : "Save"}
          </Button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setMsg(null);
            start(async () => {
              try {
                await removeDrive(fd);
              } catch {
                setMsg({ ok: false, text: "Could not remove goal." });
              }
            });
          }}
        >
          <input type="hidden" name="eventId" value={eventId} />
          <ConfirmActionButton
            label="Remove goal"
            confirmLabel="Confirm remove"
            pendingLabel="Removing..."
            variant="ghost"
            confirmVariant="destructive"
            disabled={pending}
          />
        </form>
      </div>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-xs text-primary" : "text-xs text-destructive"}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
