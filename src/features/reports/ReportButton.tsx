"use client";
// OWNER: Saransh. Drop-in report control for organisations, messages, announcements and users:
//   <ReportButton targetType="MESSAGE" targetId={message.id} />
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { createReportForm } from "./actions";
import { REPORT_REASONS, type ReportTargetType } from "./rules";

export function ReportButton({ targetType, targetId, label = "Report" }: { targetType: ReportTargetType; targetId: string; label?: string }) {
  const [state, action, pending] = useActionState(createReportForm, undefined);
  if (state?.ok) return <span role="status" aria-live="polite" className="text-xs text-muted-foreground">Reported. Thank you.</span>;
  return (
    <details className="relative inline-block text-sm">
      <summary className="flex min-h-9 cursor-pointer items-center rounded px-2 text-xs text-muted-foreground hover:underline focus-visible:outline focus-visible:outline-2 sm:min-h-8">{label}</summary>
      <form action={action} className="absolute right-0 z-10 mt-1 w-64 max-w-[calc(100vw-2rem)] space-y-2 rounded-md border bg-background p-3 shadow">
        <input type="hidden" name="targetType" value={targetType} />
        <input type="hidden" name="targetId" value={targetId} />
        <label className="block text-xs font-medium" htmlFor={`reason-${targetId}`}>Reason</label>
        <select id={`reason-${targetId}`} name="reason" required className="h-10 w-full rounded border bg-background px-2 text-sm">
          {REPORT_REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
        <label className="block text-xs font-medium" htmlFor={`details-${targetId}`}>Details (optional)</label>
        <textarea id={`details-${targetId}`} name="details" maxLength={1000} rows={3} className="w-full rounded border bg-background p-2 text-sm" />
        {state?.error && <p role="alert" className="text-xs text-destructive">{state.error}</p>}
        <Button size="sm" type="submit" disabled={pending}>{pending ? "Sending…" : "Send report"}</Button>
      </form>
    </details>
  );
}
