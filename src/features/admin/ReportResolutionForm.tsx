"use client";

import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { AdminActionForm } from "./AdminActionForm";
import { resolveReport } from "@/features/reports/actions";
import type { ResolutionAction } from "@/features/reports/rules";

const LABEL: Record<ResolutionAction, string> = {
  REMOVE_CONTENT: "Remove content",
  SUSPEND_ORG: "Suspend org",
  BAN_USER: "Ban user",
  DISMISS: "Dismiss",
};

export function ReportResolutionForm({ reportId, actions }: { reportId: string; actions: ResolutionAction[] }) {
  return (
    <AdminActionForm action={resolveReport} className="flex flex-wrap items-center gap-2">
      {(pending) => (
        <>
          <input type="hidden" name="reportId" value={reportId} />
          <Input name="note" maxLength={500} placeholder="Note (optional)" aria-label="Resolution note" className="h-10 w-full sm:w-56" />
          {actions.map((a) =>
            a === "SUSPEND_ORG" || a === "BAN_USER" ? (
              <ConfirmActionButton
                key={a}
                name="action"
                value={a}
                label={LABEL[a]}
                confirmLabel={`Confirm ${LABEL[a].toLowerCase()}`}
                variant="destructive"
                disabled={pending}
              />
            ) : (
              <Button
                key={a}
                type="submit"
                size="sm"
                name="action"
                value={a}
                disabled={pending}
                variant={a === "DISMISS" ? "outline" : "default"}
              >
                {pending ? "Saving..." : LABEL[a]}
              </Button>
            ),
          )}
        </>
      )}
    </AdminActionForm>
  );
}
