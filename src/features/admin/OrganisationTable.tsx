import { StatusBadge, TableWrap, tableStyles } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setOrganisationStatus } from "./org-actions";
import type { getOrganisationsForAdmin } from "./queries";

type Org = Awaited<ReturnType<typeof getOrganisationsForAdmin>>[number];

function StatusForm({ org, status, label, needsReason, variant }: {
  org: Org; status: string; label: string; needsReason?: boolean; variant?: "outline" | "destructive";
}) {
  return (
    <form action={setOrganisationStatus} className="flex flex-wrap items-center justify-end gap-2">
      <input type="hidden" name="orgId" value={org.id} />
      <input type="hidden" name="status" value={status} />
      {needsReason && (
        <Input name="reason" required minLength={3} maxLength={500} placeholder="Reason" aria-label={`Reason to ${label.toLowerCase()} ${org.name}`} className="h-10 w-40 max-w-full" />
      )}
      <Button size="sm" variant={variant}>{label}</Button>
    </form>
  );
}

export function OrganisationTable({ orgs }: { orgs: Org[] }) {
  if (orgs.length === 0) return <p className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">No organisations yet.</p>;
  return (
    <TableWrap label="Organisations">
      <table className={tableStyles.table}>
        <thead className={tableStyles.thead}>
          <tr>
            <th scope="col" className={tableStyles.th}>Organisation</th>
            <th scope="col" className={tableStyles.th}>Created by</th>
            <th scope="col" className={tableStyles.th}>Status</th>
            <th scope="col" className={`${tableStyles.th} text-right`}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {orgs.map((o) => (
            <tr key={o.id} className={tableStyles.tr}>
              <td className={tableStyles.td}>
                <a href={`/orgs/${o.slug}`} className="font-medium hover:underline">{o.name}</a>
                <p className="text-xs text-muted-foreground">{o._count.members} member(s)</p>
                {o.darpanId ? (
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-2 text-xs">
                    <dt className="text-muted-foreground">Darpan ID</dt><dd>{o.darpanId}</dd>
                    <dt className="text-muted-foreground">Sector</dt><dd>{o.sector}</dd>
                    <dt className="text-muted-foreground">Location</dt><dd>{o.district}, {o.state}</dd>
                    <dt className="text-muted-foreground">Phone</dt><dd>{o.phone}</dd>
                  </dl>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">No registration details</p>
                )}
              </td>
              <td className={tableStyles.td}>{o.createdBy.name ?? o.createdBy.email}</td>
              <td className={tableStyles.td}>
                <StatusBadge status={o.status} />
                {o.statusReason && <p className="mt-1 text-xs text-muted-foreground">{o.statusReason}</p>}
              </td>
              <td className={tableStyles.td}>
                <div className="flex flex-wrap justify-end gap-2">
                  {o.status === "PENDING" && (
                    <>
                      <StatusForm org={o} status="VERIFIED" label="Verify" />
                      <StatusForm org={o} status="REJECTED" label="Reject" needsReason variant="outline" />
                    </>
                  )}
                  {o.status === "VERIFIED" && <StatusForm org={o} status="SUSPENDED" label="Suspend" needsReason variant="destructive" />}
                  {o.status === "SUSPENDED" && <StatusForm org={o} status="VERIFIED" label="Reinstate" />}
                  {o.status === "REJECTED" && <StatusForm org={o} status="VERIFIED" label="Verify" />}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}
