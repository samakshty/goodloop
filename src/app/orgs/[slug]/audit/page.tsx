// OWNER: Saransh. Organisation audit log (#90): the org's OWNERs and platform admins only.
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/dashboard";
import { AuditTable } from "@/features/audit/AuditTable";
import { canViewAuditLog } from "@/features/audit/entry";
import { getAuditLog } from "@/features/audit/queries";
import { db } from "@/lib/db";
import { getOrgMembership } from "@/lib/org-session";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Audit log" };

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
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        back={{ href: `/orgs/${slug}`, label: org.name }}
        title="Audit log"
        description="Recent moderation, membership, and configuration actions."
      />
      <AuditTable rows={rows} />
    </div>
  );
}
