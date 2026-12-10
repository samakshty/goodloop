// OWNER: Saransh. Moderation queue (#89). Platform admins only.
import { format } from "date-fns";
import { requireRole } from "@/lib/session";
import { EmptyState } from "@/components/brand";
import { PageHeader } from "@/components/dashboard";
import { Badge } from "@/components/ui/badge";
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
<PageHeader back={{ href: "/admin", label: "Admin" }} title="Reports" description="Review what the community has flagged." />
      <section className="space-y-3" aria-label="Open reports">
        <h2 className="text-h3">Open ({open.length})</h2>
        {open.length === 0 && <EmptyState title="Nothing to review." description="The community is behaving. New reports will show up here." />}
        {open.map((r) => (
          <article key={r.id} className="space-y-3 rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <p className="min-w-0 break-words"><Badge variant="warning" className="mr-2">{r.targetType}</Badge>{r.reason}</p>
              <p className="text-xs text-muted-foreground">
                {format(r.createdAt, "d MMM yyyy HH:mm")} by {r.reporter.name ?? r.reporter.email}
                {r.organisation && <> in {r.organisation.name}</>}
              </p>
            </div>
            <blockquote className="break-words border-l-2 border-primary/40 bg-secondary/40 py-1 pl-3 text-sm">{r.preview}</blockquote>
            {r.details && <p className="text-sm text-muted-foreground">{r.details}</p>}
            <form action={resolveReport} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="reportId" value={r.id} />
              <Input name="note" maxLength={500} placeholder="Note (optional)" aria-label="Resolution note" className="h-11 w-full sm:w-56" />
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
          <h2 className="text-h3">Recently handled</h2>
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
