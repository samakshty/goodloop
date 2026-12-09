// OWNER: Saransh. Drop-in announcements tab for the org profile page: <OrgAnnouncements orgId={org.id} />.
import Link from "next/link";
import { format } from "date-fns";
import { Pin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ReportButton } from "@/features/reports/ReportButton";
import { AnnouncementComposer } from "./AnnouncementComposer";
import { AnnouncementControls } from "./AnnouncementControls";
import { Linkified } from "./Linkified";
import { listAnnouncements } from "./queries";

/**
 * Props: `page` (1-based) and `basePath` (used for pagination links; defaults to the org's announcements route).
 * Visibility is enforced here: private orgs show a members-only note to non-members.
 */
export async function OrgAnnouncements({ orgId, page = 1, basePath }: { orgId: string; page?: number; basePath?: string }) {
  const data = await listAnnouncements(orgId, page);
  if (!data) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        Announcements are only visible to members of this organisation.
      </div>
    );
  }
  const { items, pages, access } = data;
  const base = basePath ?? `/orgs/${access.org.slug}/announcements`;

  return (
    <div className="space-y-6">
      {access.canManage && <AnnouncementComposer orgId={orgId} />}

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">No announcements yet.</p>
          {access.canManage && <p className="mt-1 text-sm text-muted-foreground">Post the first one above.</p>}
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((a) => (
            <li key={a.id}>
              <Card>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{a.title}</h3>
                    {a.pinned && (
                      <Badge variant="secondary"><Pin className="mr-1 h-3 w-3" /> Pinned</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {a.author.name ?? "An organiser"} · {format(a.createdAt, "d MMM yyyy, HH:mm")}
                    {a.updatedAt.getTime() - a.createdAt.getTime() > 1000 && " · edited"}
                  </p>
                  <Linkified text={a.body} />
                  {access.user && <ReportButton targetType="ANNOUNCEMENT" targetId={a.id} />}
                  {access.canManage && <AnnouncementControls id={a.id} title={a.title} body={a.body} pinned={a.pinned} />}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between">
          <Button asChild variant="outline" size="sm" disabled={data.page <= 1}>
            <Link href={`${base}?page=${Math.max(1, data.page - 1)}`} aria-disabled={data.page <= 1}>Newer</Link>
          </Button>
          <span className="text-sm text-muted-foreground">Page {data.page} of {pages}</span>
          <Button asChild variant="outline" size="sm" disabled={data.page >= pages}>
            <Link href={`${base}?page=${Math.min(pages, data.page + 1)}`} aria-disabled={data.page >= pages}>Older</Link>
          </Button>
        </nav>
      )}
    </div>
  );
}
