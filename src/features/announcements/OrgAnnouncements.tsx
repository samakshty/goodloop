// OWNER: Saransh. Drop-in announcements tab for the org profile page: <OrgAnnouncements orgId={org.id} />.
import Link from "next/link";
import { format } from "date-fns";
import { Megaphone, Pin } from "lucide-react";
import { EmptyState } from "@/components/brand";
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
      <EmptyState title="Announcements are for members" description="Announcements are only visible to members of this organisation." />
    );
  }
  const { items, pages, access } = data;
  const base = basePath ?? `/orgs/${access.org.slug}/announcements`;
  const sep = base.includes("?") ? "&" : "?";
  const pageHref = (p: number) => `${base}${sep}page=${p}`;

  return (
    <div className="space-y-6">
      {access.canManage && <AnnouncementComposer orgId={orgId} />}

      {items.length === 0 ? (
        <EmptyState
          illustration={<Megaphone className="h-12 w-12 text-primary" aria-hidden />}
          title="No announcements yet"
          description={access.canManage ? "Post the first one above to keep your community in the loop." : "Updates from the organisers will show up here."}
        />
      ) : (
        <ol className="relative space-y-5 border-l-2 border-accent pl-6 sm:ml-2" aria-label="Announcements, newest first">
          {items.map((a) => (
            <li key={a.id} className="relative">
              <span
                aria-hidden
                className={`absolute -left-[1.95rem] top-5 h-3.5 w-3.5 rounded-full border-2 border-background ${a.pinned ? "bg-primary" : "bg-peacock"}`}
              />
              <Card variant={a.pinned ? "warm" : "default"}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-lg font-semibold">{a.title}</h3>
                    {a.pinned && (
                      <Badge variant="default"><Pin className="h-3 w-3" aria-hidden /> Pinned</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {a.author.name ?? "An organiser"} ·{" "}
                    <time dateTime={a.createdAt.toISOString()}>{format(a.createdAt, "d MMM yyyy, HH:mm")}</time>
                    {a.updatedAt.getTime() - a.createdAt.getTime() > 1000 && " · edited"}
                  </p>
                  <Linkified text={a.body} />
                  {access.user && <ReportButton targetType="ANNOUNCEMENT" targetId={a.id} align="left" />}
                  {access.canManage && <AnnouncementControls id={a.id} title={a.title} body={a.body} pinned={a.pinned} />}
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
          {data.page > 1 ? (
            <Button asChild variant="outline" size="sm">
              <Link href={pageHref(data.page - 1)} rel="prev">Newer</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>Newer</Button>
          )}
          <span className="text-sm text-muted-foreground">Page {data.page} of {pages}</span>
          {data.page < pages ? (
            <Button asChild variant="outline" size="sm">
              <Link href={pageHref(data.page + 1)} rel="next">Older</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>Older</Button>
          )}
        </nav>
      )}
    </div>
  );
}
