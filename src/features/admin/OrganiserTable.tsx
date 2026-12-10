"use client";

import { EmptyState } from "@/components/brand";
import { StatusBadge, TableWrap, tableStyles } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/ui/confirm-action";
import { AdminActionForm } from "./AdminActionForm";
import { setOrganiserStatus } from "./actions";
import type { getOrganisers } from "./queries";

type Organiser = Awaited<ReturnType<typeof getOrganisers>>[number];

export function OrganiserTable({ organisers }: { organisers: Organiser[] }) {
  if (organisers.length === 0) {
    return <EmptyState title="No organiser accounts yet" description="Organiser sign-ups will appear here for approval." />;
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
                <div className="flex flex-wrap justify-end gap-2">
                  {o.organiserStatus !== "APPROVED" && (
                    <AdminActionForm action={async () => setOrganiserStatus(o.id, "APPROVED")}>
                      {(pending) => (
                        <Button type="submit" size="sm" disabled={pending}>
                          {pending ? "Saving..." : "Approve"}
                        </Button>
                      )}
                    </AdminActionForm>
                  )}
                  {o.organiserStatus !== "REJECTED" && (
                    <AdminActionForm action={async () => setOrganiserStatus(o.id, "REJECTED")}>
                      {(pending) => (
                        <ConfirmActionButton
                          label="Reject"
                          confirmLabel="Confirm reject"
                          variant="outline"
                          disabled={pending}
                        />
                      )}
                    </AdminActionForm>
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
