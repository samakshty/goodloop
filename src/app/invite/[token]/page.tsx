// /invite/[token]: shows the organisation and a Join button. Logged-out users log in and come back.
import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { OrgAvatar } from "@/features/organisations/components/OrgCard";
import { AcceptInviteButton } from "@/features/organisations/components/AcceptInviteButton";
import { getInviteByToken } from "@/features/organisations/queries";
import { decideInvite, INVITE_PROBLEM_TEXT, inviteProblem } from "@/features/organisations/rules";
import { orgAccess } from "@/features/organisations/status";
import { JoinDisclosure } from "@/features/privacy/JoinDisclosure";
import { inviteTokenSchema } from "@/features/organisations/schema";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

// The token is a secret: keep the page out of search engines and referrers.
export const metadata: Metadata = { title: "Organisation invite", robots: { index: false, follow: false }, referrer: "no-referrer" };

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-md rounded-lg border p-10 text-center">
      <h1 className="font-medium">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      <Button asChild className="mt-4"><Link href="/orgs">Browse organisations</Link></Button>
    </div>
  );
}

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const parsed = inviteTokenSchema.safeParse({ token });
  const invite = parsed.success ? await getInviteByToken(token) : null;
  if (!invite) return <Message title="Invite not found" text="This invite link is not valid. Ask the organisation for a new one." />;

  const org = invite.organisation;
  const facts = { status: org.status, visibility: org.visibility, archived: !!org.archivedAt };
  if (!orgAccess(org.status).writable || org.archivedAt)
    return <Message title="Invite unavailable" text="This organisation isn't accepting members right now." />;
  const problem = inviteProblem(invite);
  if (problem) return <Message title="Invite unavailable" text={INVITE_PROBLEM_TEXT[problem]} />;

  const user = await getCurrentUser();
  const callback = encodeURIComponent(`/invite/${token}`);
  let body: React.ReactNode;
  if (!user) {
    body = (
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild className="flex-1"><Link href={`/login?callbackUrl=${callback}`}>Log in to join</Link></Button>
        <Button asChild variant="outline" className="flex-1"><Link href="/signup">Create account</Link></Button>
      </div>
    );
  } else {
    const membership = await db.organisationMember.findUnique({
      where: { organisationId_userId: { organisationId: org.id, userId: user.id } },
      select: { role: true, status: true },
    });
    const decision = decideInvite(facts, invite, user.email, membership);
    body =
      decision.kind === "accept" ? (
        <AcceptInviteButton token={token} slug={org.slug} />
      ) : (
        <div className="space-y-3">
          <p role={decision.kind === "deny" ? "alert" : "status"} className="text-sm text-muted-foreground">{decision.message}</p>
          {decision.kind === "noop" && <Button asChild><Link href={`/orgs/${org.slug}`}>Go to {org.name}</Link></Button>}
        </div>
      );
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <Card>
        <CardContent className="space-y-4 p-6 text-center">
          <OrgAvatar name={org.name} className="mx-auto h-16 w-16 text-xl" />
          <div>
            <p className="text-sm text-muted-foreground">You have been invited to join</p>
            <h1 className="text-2xl font-semibold">{org.name}</h1>
          </div>
          <p className="line-clamp-4 text-sm text-muted-foreground">{org.description}</p>
          {body}
          <JoinDisclosure />
        </CardContent>
      </Card>
    </div>
  );
}
