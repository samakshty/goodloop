// /me/privacy: member-list visibility, data export, account deletion (#91).
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { PageHeader } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DeleteAccountForm } from "@/features/privacy/DeleteAccountForm";
import { setConsent, setHiddenFromList } from "@/features/privacy/actions";
import { getConsentRows } from "@/features/privacy/consent-db";
import { hasValidConsent, needsReconsent } from "@/features/privacy/consent";
import { NomineeForm } from "@/features/privacy/NomineeForm";
import { OPTIONAL_PURPOSES, PURPOSE_LABEL } from "@/features/privacy/notice";
import { vapidConfig } from "@/features/push/logic";
import { PushToggle } from "@/features/push/PushToggle";
import { ERASURE_RETENTION_NOTES, JOIN_DISCLOSURE } from "@/features/privacy/rules";

export default async function Page() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/me/privacy");
  const push = vapidConfig();
  const memberships = await db.organisationMember.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    select: { organisationId: true, hiddenFromList: true, organisation: { select: { name: true } } },
    orderBy: { joinedAt: "asc" },
  });

  const [consents, nominee, counts] = await Promise.all([
    getConsentRows(user.id),
    db.nominee.findUnique({ where: { userId: user.id }, select: { name: true, email: true, relationship: true } }),
    Promise.all([
      db.registration.count({ where: { userId: user.id } }),
      db.message.count({ where: { authorId: user.id } }),
      db.notification.count({ where: { userId: user.id } }),
    ]),
  ]);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        back={{ href: "/me", label: "My registrations" }}
        title="Privacy"
        description={<>See also the <Link href="/privacy" className="text-primary underline underline-offset-2">privacy page</Link>.</>}
      />

      <Card variant="elevated">
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Your consents</CardTitle>
          <CardDescription>Withdraw any of these in one click. Withdrawing does not affect anything done before, and your account keeps working.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {OPTIONAL_PURPOSES.map((purpose) => {
            const on = hasValidConsent(consents, purpose);
            return (
              <form key={purpose} action={setConsent} className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <input type="hidden" name="purpose" value={purpose} />
                <input type="hidden" name="grant" value={String(!on)} />
                <span className="min-w-0">
                  {PURPOSE_LABEL[purpose].en}
                  {needsReconsent(consents, purpose) && <span className="block text-xs text-muted-foreground">Our notice changed: please confirm again.</span>}
                </span>
                <Button size="sm" className="self-start sm:self-auto" variant={on ? "outline" : "default"}>{on ? "Withdraw" : "Allow"}</Button>
              </form>
            );
          })}
          <p className="text-xs text-muted-foreground">Joining an organisation or registering for an event shares your name and email with its admins or organiser; you can leave or cancel at any time.</p>
        </CardContent>
      </Card>

      {push && <PushToggle publicKey={push.publicKey} />}

      <Card>
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Member lists</CardTitle>
          <CardDescription>{JOIN_DISCLOSURE}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {memberships.length === 0 && <p className="text-sm text-muted-foreground">You haven&apos;t joined any organisations.</p>}
          {memberships.map((m) => (
            <form key={m.organisationId} action={setHiddenFromList} className="flex flex-col gap-2 rounded-xl border bg-background/60 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <input type="hidden" name="orgId" value={m.organisationId} />
              <input type="hidden" name="hidden" value={String(!m.hiddenFromList)} />
              <span>{m.organisation.name}: {m.hiddenFromList ? "hidden from the member list" : "visible in the member list"}</span>
              <Button size="sm" variant="outline">{m.hiddenFromList ? "Show me" : "Hide me"}</Button>
            </form>
          ))}
        </CardContent>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Export my data</CardTitle>
          <CardDescription>Download your account, consents, registrations, memberships, messages, reports and grievances as JSON.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm">We hold: {counts[0]} registrations, {counts[1]} chat messages, {counts[2]} notifications, and your name, email and account details. To correct your name use <Link href="/me/profile" className="underline">Profile</Link>; for anything else use the <Link href="/grievance" className="underline">grievance form</Link>.</p>
          <Button asChild variant="outline"><a href="/api/me/export" download>Download JSON</a></Button>
        </CardContent>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Nominee</CardTitle>
          <CardDescription>Choose someone who may exercise your data rights if you die or cannot act for yourself. We store these details only for that purpose; the Grievance Officer verifies the nominee before acting.</CardDescription>
        </CardHeader>
        <CardContent><NomineeForm nominee={nominee} /></CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Complaints</CardTitle>
          <CardDescription>Unhappy with how your data is handled? <Link href="/grievance" className="underline">Contact the Grievance Officer</Link>. We reply within 90 days.</CardDescription>
        </CardHeader>
      </Card>

      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Delete my account</CardTitle>
          <CardDescription>
            This removes your memberships, registrations and notifications, and any events you run outside an organisation.
            If you are the only owner of an organisation, transfer ownership first. This cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-sm">
            <p className="font-medium">What we keep after deletion</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">{ERASURE_RETENTION_NOTES.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
          {user.role === "ADMIN" ? (
            <p className="text-sm text-muted-foreground">Platform admin accounts can&apos;t be deleted here.</p>
          ) : (
            <DeleteAccountForm email={user.email} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
