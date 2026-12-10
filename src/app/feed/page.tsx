// /feed: latest announcements and upcoming events from the signed-in user's organisations.
import Link from "next/link";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { CalendarDays, Megaphone } from "lucide-react";
import { EmptyState } from "@/components/brand";
import { PageHeader } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getFeed } from "@/features/feed/queries";
import { groupByOrg } from "@/features/feed/logic";
import { preview } from "@/features/announcements/logic";
import { getCurrentUser } from "@/lib/session";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/feed");
  const page = Math.max(1, Math.floor(Number((await searchParams).page)) || 1);
  const feed = await getFeed(user.id, page);

  return (
    <div className="space-y-6">
<PageHeader eyebrow="Your community" title="Your feed" description="News and upcoming events from the organisations you belong to." />

      {!feed.joined ? (
        <EmptyState
          title="You haven't joined any organisation yet."
          description="Join one to see its announcements and events here."
          action={<Button asChild variant="warm"><Link href="/orgs">Browse organisations</Link></Button>}
        />
      ) : feed.items.length === 0 ? (
        <EmptyState title="Nothing new yet." description="Announcements and events from your organisations will show up here." />
      ) : (
        <div className="space-y-8">
          {groupByOrg(feed.items).map((g) => (
            <section key={g.orgId} className="space-y-3">
              <h2 className="text-h3">
                <Link href={`/orgs/${g.orgSlug}`} className="inline-block py-1 hover:underline">{g.orgName}</Link>
              </h2>
              <ul className="space-y-3">
                {g.items.map((it) => (
                  <li key={`${it.kind}-${it.id}`}>
                    <Card variant="elevated">
                      <CardContent className="space-y-1 p-4">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          {it.kind === "event" ? <CalendarDays aria-hidden className="h-3.5 w-3.5" /> : <Megaphone aria-hidden className="h-3.5 w-3.5" />}
                          {it.kind === "event" && it.startsAt
                            ? `Event · ${format(it.startsAt, "d MMM yyyy, HH:mm")}`
                            : `Announcement · ${format(it.at, "d MMM yyyy")}`}
                        </div>
                        <Link
                          href={it.kind === "event" ? `/events/${it.id}` : `/orgs/${it.orgSlug}/announcements`}
                          className="inline-block break-words py-1 font-heading text-base font-semibold hover:text-primary hover:underline"
                        >
                          {it.title}
                        </Link>
                        <p className="break-words text-sm text-muted-foreground">{preview(it.body, 200)}</p>
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {(feed.page > 1 || feed.hasMore) && (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
              {feed.page > 1 ? (
                <Button asChild variant="outline" size="sm"><Link href={`/feed?page=${feed.page - 1}`} rel="prev">Newer</Link></Button>
              ) : <span />}
              <span className="text-sm text-muted-foreground">Page {feed.page}</span>
              {feed.hasMore ? (
                <Button asChild variant="outline" size="sm"><Link href={`/feed?page=${feed.page + 1}`} rel="next">Older</Link></Button>
              ) : <span />}
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
