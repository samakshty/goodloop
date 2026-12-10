import { format } from "date-fns";
import { StatusBadge, TableWrap, tableStyles } from "@/components/dashboard";
import type { getUsers } from "./queries";

type User = Awaited<ReturnType<typeof getUsers>>[number];

export function UserTable({ users, query }: { users: User[]; query?: string }) {
  if (users.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">
        {query ? `No users match "${query}".` : "No users yet."}
      </p>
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
          {users.map((u) => (
            <tr key={u.id} className={tableStyles.tr}>
              <td className={tableStyles.td}>{u.name ?? "-"}</td>
              <td className={tableStyles.td}>{u.email}</td>
              <td className={tableStyles.td}>
                <StatusBadge status={u.role} />
                {u.role === "ORGANISER" && (
                  <span className="ml-2 text-xs text-muted-foreground">{u.organiserStatus.toLowerCase()}</span>
                )}
              </td>
              <td className={`${tableStyles.td} text-muted-foreground`}>{format(u.createdAt, "d MMM yyyy")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}
