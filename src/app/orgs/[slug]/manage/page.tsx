import { redirect } from "next/navigation";

export default async function ManageIndex({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(`/orgs/${slug}/manage/members`);
}
