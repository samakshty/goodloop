import Link from "next/link";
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
    { href: `${base}/events`, label: "Events" },
    { href: `${base}/settings`, label: "Settings" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/orgs/${org.slug}`} className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:underline">
          Back to {org.name}
        </Link>
        <h1 className="break-words text-2xl font-bold tracking-tight">Manage {org.name}</h1>
        {org.archivedAt && (
          <p role="status" className="mt-2 rounded-md border bg-muted p-3 text-sm">This organisation is archived and read-only.</p>
        )}
      </div>
      <ManageTabs links={links} />
      {children}
    </div>
  );
}
