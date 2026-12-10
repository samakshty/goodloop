// /invite/[token]: shows the organisation and a Join button. Logged-out users log in and come back.
import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { OrgBanner } from "@/features/organisations/components/OrgBanner";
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
    <div className="card-elevated mx-auto max-w-md p-10 text-center">
      <h1 className="text-h3">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      <Button asChild variant="soft" className="mt-5"><Link href="/orgs">Browse organisations</Link></Button>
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
      <Card variant="elevated" className="overflow-hidden">
        <OrgBanner causes={org.causes} className="h-28" />
        <CardContent className="space-y-4 p-6 pt-0 text-center">
          <OrgAvatar name={org.name} logoUrl={org.logoUrl} cause={org.causes[0]} className="-mt-10 mx-auto h-20 w-20 text-2xl shadow-lift ring-4 ring-card" />
          <div>
            <p className="text-eyebrow">You&apos;re invited</p>
            <h1 className="text-h2 break-words">{org.name}</h1>
          </div>
          <p className="line-clamp-4 text-sm text-muted-foreground">{org.description}</p>
          {body}
          <JoinDisclosure />
        </CardContent>
      </Card>
    </div>
  );
}
