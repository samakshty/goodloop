// Announcements tab for an organisation. The org profile page (/orgs/[slug]) can embed <OrgAnnouncements /> instead.
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { OrgAnnouncements } from "@/features/announcements/OrgAnnouncements";
import { parsePage } from "@/features/announcements/logic";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page } = await searchParams;
  const org = await db.organisation.findUnique({ where: { slug }, select: { id: true, name: true } });
  if (!org) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/orgs/${slug}`} className="text-sm text-muted-foreground hover:underline">&larr; {org.name}</Link>
        <h1 className="text-2xl font-semibold">Announcements</h1>
      </div>
      <OrgAnnouncements orgId={org.id} page={parsePage(page)} />
    </div>
  );
}
