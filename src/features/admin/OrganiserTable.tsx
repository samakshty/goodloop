import { StatusBadge, TableWrap, tableStyles } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { setOrganiserStatus } from "./actions";
import type { getOrganisers } from "./queries";

type Organiser = Awaited<ReturnType<typeof getOrganisers>>[number];

export function OrganiserTable({ organisers }: { organisers: Organiser[] }) {
  if (organisers.length === 0) {
    return <p className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">No organiser accounts yet.</p>;
  }
  return (
    <TableWrap label="Organisers">
      <table className={tableStyles.table}>
        <thead className={tableStyles.thead}>
          <tr>
            <th scope="col" className={tableStyles.th}>Name</th>
            <th scope="col" className={tableStyles.th}>Email</th>
            <th scope="col" className={tableStyles.th}>Status</th>
            <th scope="col" className={`${tableStyles.th} text-right`}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {organisers.map((o) => (
            <tr key={o.id} className={tableStyles.tr}>
              <td className={tableStyles.td}>{o.name ?? "-"}</td>
              <td className={tableStyles.td}>{o.email}</td>
              <td className={tableStyles.td}>
                <StatusBadge status={o.organiserStatus} />
              </td>
              <td className={tableStyles.td}>
                <div className="flex justify-end gap-2">
                  {o.organiserStatus !== "APPROVED" && (
                    <form action={setOrganiserStatus.bind(null, o.id, "APPROVED")}>
                      <Button size="sm">Approve</Button>
                    </form>
                  )}
                  {o.organiserStatus !== "REJECTED" && (
                    <form action={setOrganiserStatus.bind(null, o.id, "REJECTED")}>
                      <Button size="sm" variant="outline">Reject</Button>
                    </form>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}
