// /notifications: the signed-in user's notifications, newest first.
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { EmptyState } from "@/components/brand";
import { PageHeader } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { markAllNotificationsRead, markNotificationRead } from "@/features/notifications/actions";
import { listNotifications, purgeReadNotifications } from "@/features/notifications/data";
import { vapidConfig } from "@/features/push/logic";
import { PushToggle } from "@/features/push/PushToggle";
import { getCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/notifications");
  const page = Math.max(1, Math.floor(Number((await searchParams).page)) || 1);

  // Retention (60 days, read only), done lazily for this user.
  await purgeReadNotifications({ userId: user.id }).catch(() => undefined);
  const { items, pages } = await listNotifications(user.id, page);
  const hasUnread = items.some((n) => !n.readAt);
  const push = vapidConfig();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        actions={
          hasUnread ? (
            <form action={markAllNotificationsRead}>
              <Button type="submit" variant="outline" size="sm">Mark all as read</Button>
            </form>
          ) : undefined
        }
      />

      {push && <PushToggle publicKey={push.publicKey} />}

      {items.length === 0 ? (
        <EmptyState title="You're all caught up." description="New activity from your organisations and events will appear here." />
      ) : (
        <ul className="space-y-3">
          {items.map((n) => (
            <li key={n.id}>
              <Card className={cn(!n.readAt && "border-primary/40 bg-accent/50 shadow-soft")}>
                <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    {n.href ? (
                      <Link href={n.href} className={cn("inline-block break-words py-1 hover:underline", !n.readAt && "font-semibold")}>
                        {!n.readAt && <span className="sr-only">Unread: </span>}{n.title}
                      </Link>
                    ) : (
                      <p className={cn("break-words", !n.readAt && "font-semibold")}>{!n.readAt && <span className="sr-only">Unread: </span>}{n.title}</p>
                    )}
                    {n.body && <p className="break-words text-sm text-muted-foreground">{n.body}</p>}
                    <p className="text-xs text-muted-foreground"><time dateTime={n.createdAt.toISOString()}>{formatDistanceToNow(n.createdAt, { addSuffix: true })}</time></p>
                  </div>
                  {!n.readAt && (
                    <form action={markNotificationRead}>
                      <input type="hidden" name="id" value={n.id} />
                      <Button type="submit" variant="ghost" size="sm">Mark read<span className="sr-only">: {n.title}</span></Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
          {page > 1 ? <Button asChild variant="outline" size="sm"><Link href={`/notifications?page=${page - 1}`} rel="prev">Newer</Link></Button> : <span />}
          <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
          {page < pages ? <Button asChild variant="outline" size="sm"><Link href={`/notifications?page=${page + 1}`} rel="next">Older</Link></Button> : <span />}
        </nav>
      )}
    </div>
  );
}
