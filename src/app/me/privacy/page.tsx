// /me/privacy: member-list visibility, data export, account deletion (#91).
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DeleteAccountForm } from "@/features/privacy/DeleteAccountForm";
import { setHiddenFromList } from "@/features/privacy/actions";
import { JOIN_DISCLOSURE } from "@/features/privacy/rules";

export default async function Page() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/me/privacy");
  const memberships = await db.organisationMember.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    select: { organisationId: true, hiddenFromList: true, organisation: { select: { name: true } } },
    orderBy: { joinedAt: "asc" },
  });

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <Link href="/me" className="text-sm text-muted-foreground hover:underline">&larr; My registrations</Link>
        <h1 className="mt-2 text-2xl font-semibold">Privacy</h1>
        <p className="text-sm text-muted-foreground">See also the <Link href="/privacy" className="underline">privacy page</Link>.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Member lists</CardTitle>
          <CardDescription>{JOIN_DISCLOSURE}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {memberships.length === 0 && <p className="text-sm text-muted-foreground">You haven&apos;t joined any organisations.</p>}
          {memberships.map((m) => (
            <form key={m.organisationId} action={setHiddenFromList} className="flex items-center justify-between gap-2 text-sm">
              <input type="hidden" name="orgId" value={m.organisationId} />
              <input type="hidden" name="hidden" value={String(!m.hiddenFromList)} />
              <span>{m.organisation.name}: {m.hiddenFromList ? "hidden from the member list" : "visible in the member list"}</span>
              <Button size="sm" variant="outline">{m.hiddenFromList ? "Show me" : "Hide me"}</Button>
            </form>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Export my data</CardTitle>
          <CardDescription>Download your account, registrations, memberships, messages and reports as JSON.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline"><a href="/api/me/export" download>Download JSON</a></Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Delete my account</CardTitle>
          <CardDescription>
            This removes your memberships, registrations and notifications, and any events you run outside an organisation.
            Your chat messages stay but show as &quot;Deleted user&quot;. If you are the only owner of an organisation, transfer ownership first. This cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
