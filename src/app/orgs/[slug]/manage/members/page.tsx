import Link from "next/link";
import { format } from "date-fns";
import { EmptyState } from "@/components/brand";
import { StatusBadge, TableWrap, tableStyles } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getManageContext } from "@/features/organisations/manage/context";
import { MemberControls } from "@/features/organisations/manage/MemberControls";
import { listMembers } from "@/features/organisations/manage/queries";
import { memberControls } from "@/features/organisations/manage/rules";
import { countActiveOwners } from "@/lib/org-session";

const ROLE_LABEL: Record<string, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  MODERATOR: "Moderator",
  MEMBER: "Member",
};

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
      <form className="flex flex-wrap gap-2" role="search">
        <Input name="q" defaultValue={q ?? ""} placeholder="Search by name or email" aria-label="Search members" className="max-w-sm flex-1" />
        <Button type="submit" variant="outline" className="h-11">Search</Button>
        {q && (
          <Button asChild variant="ghost" className="h-11">
            <Link href={`/orgs/${org.slug}/manage/members`}>Clear</Link>
          </Button>
        )}
      </form>

      {members.length === 0 ? (
        <EmptyState
          title="No members match that search"
          description={q ? "Try a different name or email, or clear the search filter." : "Members who join this organisation will appear here."}
          action={
            q ? (
              <Button asChild variant="outline" size="sm">
                <Link href={`/orgs/${org.slug}/manage/members`}>Clear search</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <TableWrap label="Organisation members">
          <table className={tableStyles.table}>
            <thead className={tableStyles.thead}>
              <tr>
                <th scope="col" className={tableStyles.th}>Member</th>
                <th scope="col" className={tableStyles.th}>Role</th>
                <th scope="col" className={tableStyles.th}>Status</th>
                <th scope="col" className={tableStyles.th}>Joined</th>
                <th scope="col" className={`${tableStyles.th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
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
                  <tr key={m.id} className={tableStyles.tr}>
                    <td className={tableStyles.td}>
                      <div className="font-medium">{name}</div>
                      <div className="text-xs text-muted-foreground">{m.user.email}</div>
                    </td>
                    <td className={tableStyles.td}>{ROLE_LABEL[m.role] ?? m.role}</td>
                    <td className={tableStyles.td}>
                      <StatusBadge status={m.status} />
                    </td>
                    <td className={`${tableStyles.td} whitespace-nowrap text-muted-foreground`}>{format(m.joinedAt, "dd MMM yyyy")}</td>
                    <td className={tableStyles.td}>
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
        </TableWrap>
      )}
    </section>
  );
}
