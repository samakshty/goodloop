// /orgs/[slug]/chat: members-only chat (platform admins may read for moderation).
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EmptyState } from "@/components/brand";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getOrgMembership, requireOrgAction } from "@/lib/org-session";
import { canViewer } from "@/features/organisations/permissions";
import { orgAccess } from "@/features/organisations/status";
import { ChatView } from "@/features/chat/ChatView";
import {
  deleteMessage,
  listMessages,
  markChatRead,
  muteMember,
  reportMessage,
  sendMessage,
  setChatBan,
} from "@/features/chat/actions";
import { sendBlock } from "@/features/chat/limits";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=/orgs/${slug}/chat`);
  const org = await db.organisation.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true, status: true, archivedAt: true },
  });
  if (!org) notFound();
  await requireOrgAction(org.id, "read_chat"); // redirects non-members

  const membership = await getOrgMembership(org.id, user.id);
  const viewer = { userId: user.id, platformRole: user.role, membership };
  const block = membership ? sendBlock(membership, new Date()) : { ok: false as const, error: "Platform admins can read chat but not send." };
  const open = orgAccess(org.status).chatEnabled && !org.archivedAt;
  const first = open ? await listMessages({ orgId: org.id }) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="space-y-1">
        <Link href={`/orgs/${org.slug}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to {org.name}
        </Link>
        <h1 className="text-h2 break-words">{org.name} chat</h1>
        <p className="text-sm text-muted-foreground">A members-only space to plan, share and cheer each other on. Be kind; moderators can remove messages.</p>
        <p className="text-xs text-muted-foreground" data-testid="chat-disclosure">
          What you write here is stored with your name, visible to this organisation&apos;s members, and readable by platform admins if reported. Messages are deleted after two years. <Link href="/privacy" className="underline">Privacy</Link>
        </p>
      </div>
      {first && !first.ok ? (
        <p role="alert" className="rounded-xl border p-8 text-center text-sm text-muted-foreground">{first.error}</p>
      ) : first?.ok ? (
        <ChatView
          orgId={org.id}
          meId={user.id}
          initial={first.messages}
          initialHasMore={first.hasMore}
          canSend={block.ok && canViewer("send_chat", viewer)}
          sendNotice={block.ok ? undefined : block.error}
          canModerate={canViewer("moderate_chat", viewer)}
          listMessages={listMessages}
          sendMessage={sendMessage}
          deleteMessage={deleteMessage}
          reportMessage={reportMessage}
          muteMember={muteMember}
          setChatBan={setChatBan}
          markChatRead={markChatRead}
        />
      ) : (
        <EmptyState title="Chat is not available right now" description="Chat is not available for this organisation right now." />
      )}
    </div>
  );
}
