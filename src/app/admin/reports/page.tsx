// OWNER: Saransh. Moderation queue (#89). Platform admins only.
import Link from "next/link";
import { format } from "date-fns";
import { requireRole } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getReportQueue } from "@/features/reports/queries";
import { resolveReport } from "@/features/reports/actions";
import { availableResolutions } from "@/features/reports/rules";

const LABEL = { REMOVE_CONTENT: "Remove content", SUSPEND_ORG: "Suspend org", BAN_USER: "Ban user", DISMISS: "Dismiss" } as const;

export default async function ReportsPage() {
  await requireRole("ADMIN");
  const reports = await getReportQueue();
  const open = reports.filter((r) => r.status === "OPEN");
  const handled = reports.filter((r) => r.status !== "OPEN");

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin" className="text-sm text-muted-foreground hover:underline">&larr; Admin</Link>
        <h1 className="mt-2 text-2xl font-semibold">Reports</h1>
      </div>
      <section className="space-y-3" aria-label="Open reports">
        <h2 className="text-lg font-medium">Open ({open.length})</h2>
        {open.length === 0 && <p className="text-sm text-muted-foreground">Nothing to review.</p>}
        {open.map((r) => (
          <article key={r.id} className="space-y-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <p><span className="font-medium">{r.targetType}</span>: {r.reason}</p>
              <p className="text-xs text-muted-foreground">
                {format(r.createdAt, "d MMM yyyy HH:mm")} by {r.reporter.name ?? r.reporter.email}
                {r.organisation && <> in {r.organisation.name}</>}
              </p>
            </div>
            <blockquote className="border-l-2 pl-3 text-sm">{r.preview}</blockquote>
            {r.details && <p className="text-sm text-muted-foreground">{r.details}</p>}
            <form action={resolveReport} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="reportId" value={r.id} />
              <Input name="note" maxLength={500} placeholder="Note (optional)" aria-label="Resolution note" className="h-10 w-full sm:w-56" />
              {availableResolutions({ targetType: r.targetType, hasOrg: !!r.organisationId }).map((a) => (
                <Button key={a} size="sm" name="action" value={a} variant={a === "DISMISS" ? "outline" : a === "REMOVE_CONTENT" ? "default" : "destructive"}>
                  {LABEL[a]}
                </Button>
              ))}
            </form>
          </article>
        ))}
      </section>
      {handled.length > 0 && (
        <section className="space-y-2" aria-label="Recently handled">
          <h2 className="text-lg font-medium">Recently handled</h2>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {handled.map((r) => (
              <li key={r.id}>{r.status}: {r.targetType} ({r.reason}) - {r.resolution}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
