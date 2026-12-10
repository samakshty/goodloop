// OWNER: Saransh. Moderation queue (#89). Platform admins only.
import { format } from "date-fns";
import { EmptyState } from "@/components/brand";
import { PageHeader } from "@/components/dashboard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ReportResolutionForm } from "@/features/admin/ReportResolutionForm";
import { getReportQueue } from "@/features/reports/queries";
import { availableResolutions } from "@/features/reports/rules";
import { requireRole } from "@/lib/session";

const TARGET_LABEL: Record<string, string> = {
  MESSAGE: "Chat message",
  ANNOUNCEMENT: "Announcement",
  ORGANISATION: "Organisation",
  USER: "User",
};

const RESOLUTION_LABEL: Record<string, string> = {
  REMOVE_CONTENT: "Content removed",
  SUSPEND_ORG: "Organisation suspended",
  BAN_USER: "User banned",
  DISMISS: "Dismissed",
};

export default async function ReportsPage() {
  await requireRole("ADMIN");
  const reports = await getReportQueue();
  const open = reports.filter((r) => r.status === "OPEN");
  const handled = reports.filter((r) => r.status !== "OPEN");

  return (
    <div className="space-y-8">
      <PageHeader back={{ href: "/admin", label: "Admin console" }} title="Reports" description="Review what the community has flagged." />
      <section className="space-y-3" aria-label="Open reports">
        <h2 className="text-h3">Open ({open.length})</h2>
        {open.length === 0 && <EmptyState title="Nothing to review" description="The community is behaving. New reports will show up here." />}
        {open.map((r) => (
          <Card key={r.id} variant="elevated">
            <CardContent className="space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <p className="min-w-0 break-words font-medium">
                  <Badge variant="warning" className="mr-2">{TARGET_LABEL[r.targetType] ?? r.targetType}</Badge>
                  {r.reason}
                </p>
                <p className="text-xs text-muted-foreground">
                  {format(r.createdAt, "d MMM yyyy HH:mm")} · by {r.reporter.name ?? r.reporter.email}
                  {r.organisation && <> in {r.organisation.name}</>}
                </p>
              </div>
              <blockquote className="break-words rounded-r-lg border-l-2 border-primary/40 bg-secondary/40 py-2 pl-3 pr-2 text-sm">{r.preview}</blockquote>
              {r.details && <p className="text-sm text-muted-foreground">{r.details}</p>}
              <ReportResolutionForm
                reportId={r.id}
                actions={availableResolutions({ targetType: r.targetType, hasOrg: !!r.organisationId })}
              />
            </CardContent>
          </Card>
        ))}
      </section>
      {handled.length > 0 && (
        <section className="space-y-3" aria-label="Recently handled">
          <h2 className="text-h3">Recently handled</h2>
          <Card>
            <ul className="divide-y text-sm">
              {handled.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <span className="text-muted-foreground">
                    <strong className="font-medium text-foreground">{TARGET_LABEL[r.targetType] ?? r.targetType}</strong> ({r.reason})
                  </span>
                  <Badge variant={r.resolution === "DISMISS" ? "secondary" : "destructive"}>
                    {r.resolution ? (RESOLUTION_LABEL[r.resolution] ?? r.resolution) : r.status}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </div>
  );
}
