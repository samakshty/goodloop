import { format } from "date-fns";
import { EmptyState } from "@/components/brand";
import { TableWrap, tableStyles } from "@/components/dashboard";
import { Badge } from "@/components/ui/badge";
import type { getUsers } from "./queries";

type User = Awaited<ReturnType<typeof getUsers>>[number];

const ROLE_META: Record<User["role"], { label: string; variant: "secondary" | "info" | "default" }> = {
  USER: { label: "Volunteer", variant: "secondary" },
  ORGANISER: { label: "Organiser", variant: "info" },
  ADMIN: { label: "Admin", variant: "default" },
};

const STATUS_LABEL: Record<string, string> = {
  APPROVED: "approved",
  PENDING: "pending",
  REJECTED: "rejected",
  NONE: "",
};

export function UserTable({ users, query }: { users: User[]; query?: string }) {
  if (users.length === 0) {
    return (
      <EmptyState
        title={query ? `No users match "${query}"` : "No users yet"}
        description={query ? "Check the spelling or clear the search." : undefined}
      />
    );
  }
  return (
    <TableWrap label="Users">
      <table className={tableStyles.table}>
        <thead className={tableStyles.thead}>
          <tr>
            <th scope="col" className={tableStyles.th}>Name</th>
            <th scope="col" className={tableStyles.th}>Email</th>
            <th scope="col" className={tableStyles.th}>Role</th>
            <th scope="col" className={tableStyles.th}>Joined</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const role = ROLE_META[u.role];
            const sub = u.role === "ORGANISER" ? STATUS_LABEL[u.organiserStatus] : "";
            return (
              <tr key={u.id} className={tableStyles.tr}>
                <td className={tableStyles.td}>{u.name ?? "-"}</td>
                <td className={tableStyles.td}>{u.email}</td>
                <td className={tableStyles.td}>
                  <Badge variant={role.variant}>{role.label}</Badge>
                  {sub && <span className="ml-2 text-xs text-muted-foreground">{sub}</span>}
                </td>
                <td className={`${tableStyles.td} whitespace-nowrap text-muted-foreground`}>{format(u.createdAt, "d MMM yyyy")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </TableWrap>
  );
}
