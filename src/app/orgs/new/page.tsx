import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreateOrgForm } from "@/features/organisations/components/CreateOrgForm";
import { MAX_ORGS_PER_USER } from "@/features/organisations/schema";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Create an organisation" };

export default async function NewOrgPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/orgs/new");

  const owned = await db.organisation.count({ where: { createdById: user.id, archivedAt: null } });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-eyebrow">Start something good</p>
        <h1 className="text-h2">Create an organisation</h1>
        <p className="text-sm text-muted-foreground">
          New organisations are reviewed by a platform admin before they appear publicly. You become the owner straight away.
        </p>
      </div>
      {owned >= MAX_ORGS_PER_USER ? (
        <div className="rounded-2xl border border-dashed bg-card/60 p-8 text-center">
          <p className="font-medium">You have reached the limit of {MAX_ORGS_PER_USER} organisations.</p>
          <Button asChild className="mt-4"><Link href="/me/organisations">My organisations</Link></Button>
        </div>
      ) : (
        <Card variant="elevated"><CardContent className="p-6"><CreateOrgForm /></CardContent></Card>
      )}
    </div>
  );
}
