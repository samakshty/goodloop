"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { recordAttendance } from "./actions";
import { formatMinutes, parseHours } from "./totals";

type RosterRow = {
  registrationId: string;
  name: string | null;
  recorded: boolean;
  attended: boolean;
  minutes: number;
};

export function AttendanceRowForm({ eventId, row }: { eventId: string; row: RosterRow }) {
  const [attended, setAttended] = useState(row.recorded ? row.attended : true);
  const [hours, setHours] = useState(row.minutes ? (row.minutes / 60).toString() : "");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <li className="p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const parsedMinutes = attended ? parseHours(hours || "0") : 0;
          if (parsedMinutes === null) {
            setMsg({ ok: false, text: "Enter hours as e.g. 1.5 or 1:30" });
            return;
          }
          const fd = new FormData(e.currentTarget);
          setMsg(null);
          start(async () => {
            try {
              await recordAttendance(fd);
              setMsg({ ok: true, text: "Saved" });
            } catch {
              setMsg({ ok: false, text: "Could not save attendance." });
            }
          });
        }}
        className="space-y-2"
      >
        <div className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="eventId" value={eventId} />
          <input type="hidden" name="registrationId" value={row.registrationId} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{row.name ?? "Anonymous"}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.recorded ? (row.attended ? `Attended, ${formatMinutes(row.minutes)}` : "Marked absent") : "Not recorded"}
            </p>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 px-1 text-sm">
            <input
              type="checkbox"
              name="attended"
              checked={attended}
              onChange={(e) => setAttended(e.target.checked)}
              className="h-5 w-5 accent-[hsl(var(--primary))]"
            />
            Attended
          </label>
          <Input
            name="hours"
            aria-label={`Hours for ${row.name ?? "volunteer"}`}
            value={attended ? hours : ""}
            onChange={(e) => setHours(e.target.value)}
            disabled={!attended}
            placeholder={attended ? "hours" : "absent"}
            inputMode="decimal"
            className="w-24"
          />
          <Button type="submit" size="sm" className="h-11" disabled={pending}>
            {pending ? "Saving..." : "Save"}
          </Button>
        </div>
        {msg && (
          <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-xs text-primary" : "text-xs text-destructive"}>
            {msg.text}
          </p>
        )}
      </form>
    </li>
  );
}
