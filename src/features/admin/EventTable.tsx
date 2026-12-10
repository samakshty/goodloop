"use client";

import Link from "next/link";
import { EmptyState } from "@/components/brand";
import { TableWrap, tableStyles } from "@/components/dashboard";
import { ConfirmActionButton } from "@/components/ui/confirm-action";
import { CauseBadge } from "@/features/discovery/cause";
import { AdminActionForm } from "./AdminActionForm";
import { removeEvent } from "./actions";
import type { getAllEvents } from "./queries";

type AdminEvent = Awaited<ReturnType<typeof getAllEvents>>[number];

export function EventTable({ events }: { events: AdminEvent[] }) {
  if (events.length === 0) {
    return <EmptyState title="No events have been listed yet" description="Published and draft events across GoodLoop will show up here." />;
  }
  return (
    <TableWrap label="Events">
      <table className={tableStyles.table}>
        <thead className={tableStyles.thead}>
          <tr>
            <th scope="col" className={tableStyles.th}>Title</th>
            <th scope="col" className={tableStyles.th}>Cause</th>
            <th scope="col" className={tableStyles.th}>Organiser</th>
            <th scope="col" className={`${tableStyles.th} text-right`}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e) => (
            <tr key={e.id} className={tableStyles.tr}>
              <td className={tableStyles.td}>
                <Link href={`/events/${e.id}`} className="font-medium text-primary hover:underline">{e.title}</Link>
              </td>
              <td className={tableStyles.td}>
                <CauseBadge cause={e.cause} />
              </td>
              <td className={tableStyles.td}>{e.organiser.name ?? e.organiser.email}</td>
              <td className={tableStyles.td}>
                <AdminActionForm action={async () => removeEvent(e.id)} className="flex justify-end">
                  {(pending) => (
                    <ConfirmActionButton
                      label="Remove"
                      confirmLabel="Remove event"
                      variant="destructive"
                      disabled={pending}
                    />
                  )}
                </AdminActionForm>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}
