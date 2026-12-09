// OWNER: Saransh. Server wrapper used by the navbar: renders the bell for a signed-in user.
import { getLatestNotifications, getUnreadCount } from "./data";
import { NotificationBell } from "./NotificationBell";

export async function NotificationBellForUser({ userId }: { userId: string }) {
  const [unread, latest] = await Promise.all([getUnreadCount(userId), getLatestNotifications(userId)]);
  return (
    <NotificationBell
      unread={unread}
      items={latest.map((n) => ({ id: n.id, title: n.title, href: n.href, read: !!n.readAt }))}
    />
  );
}
