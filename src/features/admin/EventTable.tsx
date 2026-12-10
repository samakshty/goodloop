import Link from "next/link";
import { TableWrap, tableStyles } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { removeEvent } from "./actions";
import type { getAllEvents } from "./queries";

type AdminEvent = Awaited<ReturnType<typeof getAllEvents>>[number];

export function EventTable({ events }: { events: AdminEvent[] }) {
  if (events.length === 0) {
    return <p className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">No events have been listed yet.</p>;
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
              <td className={tableStyles.td}>{e.cause}</td>
              <td className={tableStyles.td}>{e.organiser.name ?? e.organiser.email}</td>
              <td className={tableStyles.td}>
                <form action={removeEvent.bind(null, e.id)} className="flex justify-end">
                  <Button size="sm" variant="destructive">Remove</Button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}
