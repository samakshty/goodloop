import { format } from "date-fns";
import { EmptyState } from "@/components/brand";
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
      <EmptyState
        title="No pending join requests"
        description={
          org.joinPolicy !== "REQUEST"
            ? "This organisation does not currently use request-to-join. You can change that in Settings."
            : "New requests from volunteers wanting to join will appear here."
        }
      />
    );
  }

  return (
    <Card variant="elevated" className="overflow-hidden">
      <ul className="divide-y">
        {requests.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <div className="min-w-0">
              <p className="font-medium">{r.user.name ?? r.user.email}</p>
              <p className="text-xs text-muted-foreground">
                {r.user.email} · requested {format(r.joinedAt, "dd MMM yyyy, HH:mm")}
              </p>
            </div>
            {!org.archivedAt && (
              <RequestControls organisationId={org.id} memberId={r.id} name={r.user.name ?? r.user.email} />
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
