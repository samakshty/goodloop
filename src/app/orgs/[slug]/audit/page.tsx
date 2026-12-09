// OWNER: Saransh. Organisation audit log (#90): the org's OWNERs and platform admins only.
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getOrgMembership } from "@/lib/org-session";
import { canViewAuditLog } from "@/features/audit/entry";
import { getAuditLog } from "@/features/audit/queries";
import { AuditTable } from "@/features/audit/AuditTable";

export default async function OrgAuditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=/orgs/${slug}/audit`);
  const org = await db.organisation.findUnique({ where: { slug }, select: { id: true, name: true } });
  if (!org) notFound();
  const membership = await getOrgMembership(org.id, user.id);
  if (!canViewAuditLog({ platformRole: user.role, orgRole: membership?.role, scope: "ORG" })) redirect("/");
  const rows = await getAuditLog({ organisationId: org.id });
  return (
    <div className="space-y-4">
      <Link href={`/orgs/${slug}`} className="text-sm text-muted-foreground hover:underline">&larr; {org.name}</Link>
      <h1 className="text-2xl font-semibold">Audit log</h1>
      <AuditTable rows={rows} />
    </div>
  );
}
