import { format } from "date-fns";
import type { getAuditLog } from "./queries";

type Row = Awaited<ReturnType<typeof getAuditLog>>[number];

export function AuditTable({ rows, showOrg }: { rows: Row[]; showOrg?: boolean }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">No entries yet.</p>;
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th scope="col" className="p-3">When</th>
            <th scope="col" className="p-3">Who</th>
            <th scope="col" className="p-3">Action</th>
            {showOrg && <th scope="col" className="p-3">Organisation</th>}
            <th scope="col" className="p-3">Target</th>
            <th scope="col" className="p-3">Details</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t align-top">
              <td className="whitespace-nowrap p-3 text-muted-foreground">{format(r.createdAt, "d MMM yyyy HH:mm")}</td>
              <td className="p-3">{r.actor ? (r.actor.name ?? r.actor.email) : "system / deleted user"}</td>
              <td className="p-3 font-mono text-xs">{r.action}</td>
              {showOrg && <td className="p-3">{r.organisation?.name ?? "-"}</td>}
              <td className="p-3 text-xs">{r.targetType ? `${r.targetType} ${r.targetId ?? ""}` : "-"}</td>
              <td className="max-w-xs break-words p-3 text-xs text-muted-foreground">{r.meta ? JSON.stringify(r.meta) : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
