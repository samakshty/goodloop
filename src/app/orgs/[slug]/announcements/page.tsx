// Announcements tab for an organisation. The org profile page (/orgs/[slug]) can embed <OrgAnnouncements /> instead.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/dashboard";
import { OrgAnnouncements } from "@/features/announcements/OrgAnnouncements";
import { parsePage } from "@/features/announcements/logic";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Announcements" };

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
      <PageHeader
        eyebrow="Organisation updates"
        back={{ href: `/orgs/${slug}`, label: org.name }}
        title="Announcements"
      />
      <OrgAnnouncements orgId={org.id} page={parsePage(page)} />
    </div>
  );
}
