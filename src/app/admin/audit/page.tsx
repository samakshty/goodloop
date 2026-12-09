// OWNER: Saransh. Global audit log (#90). Platform admins only.
import Link from "next/link";
import { requireRole } from "@/lib/session";
import { getAuditLog } from "@/features/audit/queries";
import { AuditTable } from "@/features/audit/AuditTable";

export default async function AuditPage() {
  await requireRole("ADMIN");
  const rows = await getAuditLog({ take: 200 });
  return (
    <div className="space-y-4">
      <Link href="/admin" className="text-sm text-muted-foreground hover:underline">&larr; Admin</Link>
      <h1 className="text-2xl font-semibold">Audit log</h1>
      <AuditTable rows={rows} showOrg />
    </div>
  );
}
