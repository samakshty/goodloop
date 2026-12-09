// /me/organisations: organisations I belong to (with my role) and my pending join requests.
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { orgAccess } from "@/features/organisations/status";
import { Button } from "@/components/ui/button";
import { OrgAvatar } from "@/features/organisations/components/OrgCard";
import { getMyOrganisations } from "@/features/organisations/queries";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "My organisations" };

const ROLE_LABEL = { OWNER: "Owner", ADMIN: "Admin", MODERATOR: "Moderator", MEMBER: "Member" } as const;

export default async function MyOrganisationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/me/organisations");
  const { memberships, pending } = await getMyOrganisations(user.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">My organisations</h1>
          <p className="text-sm text-muted-foreground">Communities you belong to.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm"><Link href="/orgs">Browse directory</Link></Button>
          <Button asChild size="sm"><Link href="/orgs/new">Create organisation</Link></Button>
        </div>
      </div>

      {memberships.length === 0 && pending.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">You haven&apos;t joined any organisations yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">Find a group that cares about what you do and join in.</p>
          <Button asChild className="mt-4"><Link href="/orgs">Find an organisation</Link></Button>
        </div>
      ) : (
        <>
          {memberships.length > 0 && (
            <section aria-labelledby="mine" className="space-y-3">
              <h2 id="mine" className="text-lg font-semibold">Member of</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {memberships.map((m) => (
                  <li key={m.organisation.id}>
                    <Link href={`/orgs/${m.organisation.slug}`} className="flex items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-accent">
                      <OrgAvatar name={m.organisation.name} className="h-11 w-11 shrink-0 text-sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{m.organisation.name}</p>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Users className="h-3.5 w-3.5" aria-hidden /> {m.organisation._count.members}
                          {!orgAccess(m.organisation.status).listed && <span>, {m.organisation.status.toLowerCase()}</span>}
                        </p>
                      </div>
                      <Badge variant={m.role === "MEMBER" ? "secondary" : "default"}>{ROLE_LABEL[m.role]}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {pending.length > 0 && (
            <section aria-labelledby="pending" className="space-y-3">
              <h2 id="pending" className="text-lg font-semibold">Pending requests</h2>
              <ul className="space-y-2">
                {pending.map((m) => (
                  <li key={m.organisation.id}>
                    <Link href={`/orgs/${m.organisation.slug}`} className="flex items-center justify-between gap-3 rounded-xl border p-4 hover:bg-accent">
                      <span className="truncate font-medium">{m.organisation.name}</span>
                      <Badge variant="warning"><Clock className="mr-1 h-3.5 w-3.5" aria-hidden /> Awaiting approval</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
