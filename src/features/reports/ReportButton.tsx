"use client";
// OWNER: Saransh. Drop-in report control for organisations, messages, announcements and users:
//   <ReportButton targetType="MESSAGE" targetId={message.id} />
import { useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { createReportForm } from "./actions";
import { REPORT_REASONS, type ReportTargetType } from "./rules";

export function ReportButton({
  targetType,
  targetId,
  label = "Report",
  align = "right",
}: {
  targetType: ReportTargetType;
  targetId: string;
  label?: string;
  align?: "left" | "right";
}) {
  const [state, action, pending] = useActionState(createReportForm, undefined);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  if (state?.ok) {
    return (
      <span role="status" aria-live="polite" className="text-xs text-muted-foreground">
        Reported. Thank you.
      </span>
    );
  }

  return (
    <div ref={rootRef} className="relative inline-block text-sm">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-9 cursor-pointer items-center rounded-md px-2 text-xs text-muted-foreground hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
      >
        {label}
      </button>
      {open && (
        <form
          action={action}
          className={cn(
            "absolute z-20 mt-1.5 w-72 max-w-[calc(100vw-2rem)] space-y-3 rounded-2xl border bg-card p-4 text-left shadow-lift",
            align === "left" ? "left-0" : "right-0",
          )}
        >
          <input type="hidden" name="targetType" value={targetType} />
          <input type="hidden" name="targetId" value={targetId} />
          <div className="space-y-1">
            <Label className="text-xs" htmlFor={`reason-${targetId}`}>Reason</Label>
            <Select id={`reason-${targetId}`} name="reason" required className="h-10">
              {REPORT_REASONS.map((r) => <option key={r}>{r}</option>)}
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs" htmlFor={`details-${targetId}`}>Details (optional)</Label>
            <Textarea id={`details-${targetId}`} name="details" maxLength={1000} rows={3} className="min-h-[80px] p-2.5 text-sm" />
          </div>
          {state?.error && <p role="alert" className="text-xs text-destructive">{state.error}</p>}
          <div className="flex items-center justify-end gap-2">
            <Button size="sm" type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" type="submit" disabled={pending}>
              {pending ? "Sending…" : "Send report"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
