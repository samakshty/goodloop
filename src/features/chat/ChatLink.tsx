// OWNER: Saransh. Exported for other lanes (org profile page, My organisations):
//   <UnreadBadge count={n} />                     just the pill (renders nothing for 0)
//   <ChatLink slug="x" orgId="id" userId="u" />   async server component: "Chat" link with the member's unread badge
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getUnreadCount } from "./queries";
import { formatBadge } from "./limits";

export function UnreadBadge({ count }: { count: number }) {
  const text = formatBadge(count);
  if (!text) return null;
  return (
    <Badge className="ml-1.5 px-1.5 py-0 text-[11px]" aria-label={`${text} unread messages`}>
      {text}
    </Badge>
  );
}

export async function ChatLink({ slug, orgId, userId }: { slug: string; orgId: string; userId: string }) {
  const count = await getUnreadCount(orgId, userId);
  return (
    <Link href={`/orgs/${slug}/chat`} className="inline-flex min-h-11 items-center rounded-lg text-sm font-semibold text-primary hover:underline">
      <MessageCircle className="mr-1.5 h-4 w-4" aria-hidden /> Chat
      <UnreadBadge count={count} />
    </Link>
  );
}
