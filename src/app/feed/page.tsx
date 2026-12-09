// /feed: latest announcements and upcoming events from the signed-in user's organisations.
import Link from "next/link";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { CalendarDays, Megaphone } from "lucide-react";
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
      <div>
        <h1 className="text-2xl font-semibold">Your feed</h1>
        <p className="text-sm text-muted-foreground">News and upcoming events from the organisations you belong to.</p>
      </div>

      {!feed.joined ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">You haven&apos;t joined any organisation yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">Join one to see its announcements and events here.</p>
          <Button asChild className="mt-4"><Link href="/orgs">Browse organisations</Link></Button>
        </div>
      ) : feed.items.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">Nothing new yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">Announcements and events from your organisations will show up here.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {groupByOrg(feed.items).map((g) => (
            <section key={g.orgId} className="space-y-3">
              <h2 className="text-lg font-semibold">
                <Link href={`/orgs/${g.orgSlug}`} className="inline-block py-1 hover:underline">{g.orgName}</Link>
              </h2>
              <ul className="space-y-3">
                {g.items.map((it) => (
                  <li key={`${it.kind}-${it.id}`}>
                    <Card>
                      <CardContent className="space-y-1 p-4">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          {it.kind === "event" ? <CalendarDays aria-hidden className="h-3.5 w-3.5" /> : <Megaphone aria-hidden className="h-3.5 w-3.5" />}
                          {it.kind === "event" && it.startsAt
                            ? `Event · ${format(it.startsAt, "d MMM yyyy, HH:mm")}`
                            : `Announcement · ${format(it.at, "d MMM yyyy")}`}
                        </div>
                        <Link
                          href={it.kind === "event" ? `/events/${it.id}` : `/orgs/${it.orgSlug}/announcements`}
                          className="inline-block break-words py-1 font-medium hover:underline"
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
          <nav aria-label="Pagination" className="flex items-center justify-between">
            {feed.page > 1 ? (
              <Button asChild variant="outline" size="sm"><Link href={`/feed?page=${feed.page - 1}`}>Newer</Link></Button>
            ) : <span />}
            {feed.hasMore && (
              <Button asChild variant="outline" size="sm"><Link href={`/feed?page=${feed.page + 1}`}>Older</Link></Button>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
