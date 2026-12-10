import { PageHeader } from "@/components/dashboard";
import { ManageTabs } from "@/features/organisations/manage/ManageTabs";
import { getManageContext } from "@/features/organisations/manage/context";
import { countPendingRequests } from "@/features/organisations/manage/queries";

export default async function ManageLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { org } = await getManageContext(slug);
  const pending = await countPendingRequests(org.id);
  const base = `/orgs/${org.slug}/manage`;
  const links = [
    { href: `${base}/members`, label: "Members" },
    { href: `${base}/requests`, label: "Requests", badge: pending },
    { href: `${base}/invites`, label: "Invite links" },
    { href: `${base}/events`, label: "Events" },
    { href: `${base}/settings`, label: "Settings" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organisation console"
        back={{ href: `/orgs/${org.slug}`, label: `Back to ${org.name}` }}
        title={`Manage ${org.name}`}
      />
      {org.archivedAt && (
        <p role="status" className="rounded-2xl border bg-muted p-4 text-sm text-muted-foreground">
          This organisation is archived and read-only.
        </p>
      )}
      <ManageTabs links={links} />
      {children}
    </div>
  );
}
