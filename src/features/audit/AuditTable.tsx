import { format } from "date-fns";
import { TableWrap, tableStyles } from "@/components/dashboard";
import type { getAuditLog } from "./queries";

type Row = Awaited<ReturnType<typeof getAuditLog>>[number];

export function AuditTable({ rows, showOrg }: { rows: Row[]; showOrg?: boolean }) {
  if (rows.length === 0) return <p className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">No entries yet.</p>;
  return (
    <TableWrap label="Audit log">
      <table className={tableStyles.table}>
        <thead className={tableStyles.thead}>
          <tr>
            <th scope="col" className={tableStyles.th}>When</th>
            <th scope="col" className={tableStyles.th}>Who</th>
            <th scope="col" className={tableStyles.th}>Action</th>
            {showOrg && <th scope="col" className={tableStyles.th}>Organisation</th>}
            <th scope="col" className={tableStyles.th}>Target</th>
            <th scope="col" className={tableStyles.th}>Details</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={tableStyles.tr}>
              <td className={`${tableStyles.td} whitespace-nowrap  text-muted-foreground`}>{format(r.createdAt, "d MMM yyyy HH:mm")}</td>
              <td className={tableStyles.td}>{r.actor ? (r.actor.name ?? r.actor.email) : "system / deleted user"}</td>
              <td className={`${tableStyles.td} font-mono text-xs`}>{r.action}</td>
              {showOrg && <td className={tableStyles.td}>{r.organisation?.name ?? "-"}</td>}
              <td className={`${tableStyles.td} text-xs`}>{r.targetType ? `${r.targetType} ${r.targetId ?? ""}` : "-"}</td>
              <td className={`${tableStyles.td} max-w-xs break-words  text-xs text-muted-foreground`}>{r.meta ? JSON.stringify(r.meta) : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}
