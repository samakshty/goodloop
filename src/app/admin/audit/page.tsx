// OWNER: Saransh. Global audit log (#90). Platform admins only.
import { PageHeader } from "@/components/dashboard";
import { requireRole } from "@/lib/session";
import { getAuditLog } from "@/features/audit/queries";
import { AuditTable } from "@/features/audit/AuditTable";

export default async function AuditPage() {
  await requireRole("ADMIN");
  const rows = await getAuditLog({ take: 200 });
  return (
    <div className="space-y-6">
      <PageHeader back={{ href: "/admin", label: "Admin" }} title="Audit log" description="A record of sensitive actions across the platform." />
      <AuditTable rows={rows} showOrg />
    </div>
  );
}
