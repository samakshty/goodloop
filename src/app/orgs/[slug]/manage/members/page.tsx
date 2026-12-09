import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { getManageContext } from "@/features/organisations/manage/context";
import { MemberControls } from "@/features/organisations/manage/MemberControls";
import { listMembers } from "@/features/organisations/manage/queries";
import { memberControls } from "@/features/organisations/manage/rules";
import { countActiveOwners } from "@/lib/org-session";

export default async function MembersPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { slug } = await params;
  const { q } = await searchParams;
  const { org, user, membership } = await getManageContext(slug);
  const [members, ownerCount] = await Promise.all([listMembers(org.id, q), countActiveOwners(org.id)]);

  return (
    <section className="space-y-4">
      <form className="flex gap-2" role="search">
        <Input name="q" defaultValue={q ?? ""} placeholder="Search by name or email" aria-label="Search members" />
        <Button type="submit" variant="outline">Search</Button>
      </form>

      {members.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">No members found.</Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/50 text-muted-foreground">
              <tr>
                <th className="p-3">Member</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="p-3">Joined</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {members.map((m) => {
                const name = m.user.name ?? m.user.email;
                const c = org.archivedAt
                  ? { roles: [] as const, canRemove: false, canBan: false, canUnban: false }
                  : memberControls({
                      actorId: user.id,
                      actorRole: membership.role,
                      targetId: m.userId,
                      targetRole: m.role,
                      targetStatus: m.status,
                      ownerCount,
                    });
                return (
                  <tr key={m.id}>
                    <td className="p-3">
                      <div className="font-medium">{name}</div>
                      <div className="text-xs text-muted-foreground">{m.user.email}</div>
                    </td>
                    <td className="p-3">{m.role}</td>
                    <td className="p-3">
                      <Badge variant={m.status === "BANNED" ? "destructive" : "secondary"}>{m.status}</Badge>
                    </td>
                    <td className="p-3 text-muted-foreground">{format(m.joinedAt, "dd MMM yyyy")}</td>
                    <td className="p-3">
                      <MemberControls
                        organisationId={org.id}
                        memberId={m.id}
                        name={name}
                        status={m.status}
                        role={m.role}
                        {...c}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
