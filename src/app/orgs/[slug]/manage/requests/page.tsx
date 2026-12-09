import { format } from "date-fns";
import { Card } from "@/components/ui/card";
import { getManageContext } from "@/features/organisations/manage/context";
import { RequestControls } from "@/features/organisations/manage/MemberControls";
import { listPendingRequests } from "@/features/organisations/manage/queries";

export default async function RequestsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { org } = await getManageContext(slug);
  const requests = await listPendingRequests(org.id);

  if (requests.length === 0) {
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        No pending join requests.
        {org.joinPolicy !== "REQUEST" && " This organisation does not currently use request-to-join."}
      </Card>
    );
  }

  return (
    <ul className="divide-y rounded-lg border bg-card">
      {requests.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="font-medium">{r.user.name ?? r.user.email}</p>
            <p className="text-xs text-muted-foreground">
              {r.user.email} - requested {format(r.joinedAt, "dd MMM yyyy, HH:mm")}
            </p>
          </div>
          {!org.archivedAt && (
            <RequestControls organisationId={org.id} memberId={r.id} name={r.user.name ?? r.user.email} />
          )}
        </li>
      ))}
    </ul>
  );
}
