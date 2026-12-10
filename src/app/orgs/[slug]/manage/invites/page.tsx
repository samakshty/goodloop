import { InviteLinksPanel } from "@/features/organisations/components/InviteLinksPanel";
import { getManageContext } from "@/features/organisations/manage/context";
import { listInvites } from "@/features/organisations/queries";
import { siteUrl } from "@/lib/site";

export const metadata = { title: "Invite links" };

export default async function ManageInvitesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { org } = await getManageContext(slug);
  const invites = await listInvites(org.id);

  return (
    <section className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Create single-use or multi-use invite links for new members and moderators.
      </p>
      {org.archivedAt ? (
        <p className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">
          Invite links cannot be created while this organisation is archived.
        </p>
      ) : (
        <InviteLinksPanel organisationId={org.id} invites={invites} origin={siteUrl()} />
      )}
    </section>
  );
}
