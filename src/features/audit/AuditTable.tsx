import { format } from "date-fns";
import { EmptyState } from "@/components/brand";
import { TableWrap, tableStyles } from "@/components/dashboard";
import type { getAuditLog } from "./queries";

type Row = Awaited<ReturnType<typeof getAuditLog>>[number];

const ACTION_LABEL: Record<string, string> = {
  "organisation.verify": "Verified organisation",
  "organisation.reject": "Rejected organisation",
  "organisation.suspend": "Suspended organisation",
  "organisation.reinstate": "Reinstated organisation",
  "organisation.archive": "Archived organisation",
  "organisation.update": "Updated settings",
  "organisation.transfer": "Transferred ownership",
  "member.role": "Changed member role",
  "member.remove": "Removed member",
  "member.ban": "Banned member",
  "member.unban": "Unbanned member",
  "invite.create": "Created invite",
  "invite.revoke": "Revoked invite",
  "report.resolve": "Resolved report",
};

function formatAction(action: string) {
  return ACTION_LABEL[action] ?? action.replace(/\./g, " · ");
}

function formatTarget(type: string | null, id: string | null) {
  if (!type) return "-";
  const nice = type.charAt(0) + type.slice(1).toLowerCase().replace(/_/g, " ");
  return id ? `${nice} (${id.slice(0, 8)}…)` : nice;
}

function formatMeta(meta: unknown) {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
    return meta ? String(meta) : "";
  }
  const entries = Object.entries(meta as Record<string, unknown>).filter(([, v]) => v !== null && v !== undefined && v !== "");
  if (entries.length === 0) return "";
  return entries.map(([k, v]) => `${k}: ${String(v)}`).join(" · ");
}

export function AuditTable({ rows, showOrg }: { rows: Row[]; showOrg?: boolean }) {
  if (rows.length === 0) {
    return <EmptyState title="No audit entries yet" description="Moderation and membership actions will be logged here." />;
  }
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
          {rows.map((r) => {
            const metaText = formatMeta(r.meta);
            return (
              <tr key={r.id} className={tableStyles.tr}>
                <td className={`${tableStyles.td} whitespace-nowrap text-muted-foreground`}>{format(r.createdAt, "d MMM yyyy HH:mm")}</td>
                <td className={tableStyles.td}>{r.actor ? (r.actor.name ?? r.actor.email) : "System / deleted user"}</td>
                <td className={tableStyles.td}>
                  <span className="font-medium">{formatAction(r.action)}</span>
                </td>
                {showOrg && <td className={tableStyles.td}>{r.organisation?.name ?? "-"}</td>}
                <td className={`${tableStyles.td} text-xs text-muted-foreground`}>{formatTarget(r.targetType, r.targetId)}</td>
                <td className={`${tableStyles.td} max-w-xs break-words text-xs text-muted-foreground`}>{metaText || "-"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </TableWrap>
  );
}
