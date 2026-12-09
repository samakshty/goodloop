import { getManageContext } from "@/features/organisations/manage/context";
import { DangerZone, SettingsForm } from "@/features/organisations/manage/SettingsForms";
import { db } from "@/lib/db";

export default async function SettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { org, membership } = await getManageContext(slug);
  const admins =
    membership.role === "OWNER" && !org.archivedAt
      ? await db.organisationMember.findMany({
          where: { organisationId: org.id, role: "ADMIN", status: "ACTIVE" },
          include: { user: { select: { name: true, email: true } } },
        })
      : [];

  return (
    <div className="max-w-2xl space-y-8">
      <SettingsForm
        disabled={!!org.archivedAt}
        org={{
          id: org.id,
          slug: org.slug,
          name: org.name,
          description: org.description,
          website: org.website,
          address: org.address,
          causes: org.causes,
          joinPolicy: org.joinPolicy,
          visibility: org.visibility,
        }}
      />
      {membership.role === "OWNER" && !org.archivedAt && (
        <DangerZone
          organisationId={org.id}
          slug={org.slug}
          admins={admins.map((a) => ({ memberId: a.id, label: a.user.name ?? a.user.email }))}
        />
      )}
    </div>
  );
}
