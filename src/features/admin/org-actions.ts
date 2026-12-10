"use server";
// OWNER: Saransh. Platform admin: verify, reject, suspend, reinstate organisations (#88).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { pushToUsers } from "@/features/push/send";
import { applyOrgStatus } from "./org-status";

const schema = z.object({
  orgId: z.string().min(1),
  status: z.enum(["VERIFIED", "REJECTED", "SUSPENDED"]),
  reason: z.string().trim().max(500).optional(),
});

/** Form action. Only platform ADMINs (requireRole redirects everyone else). Throws on invalid transitions. */
export async function setOrganisationStatus(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const parsed = schema.safeParse({
    orgId: formData.get("orgId"),
    status: formData.get("status"),
    reason: (formData.get("reason") as string | null) ?? undefined,
  });
  if (!parsed.success) throw new Error("Invalid input");
  const { orgId, status, reason } = parsed.data;
  const org = await db.organisation.findUnique({ where: { id: orgId }, select: { slug: true } });
  const { userIds, notice } = await db.$transaction((tx) => applyOrgStatus(tx, { orgId, to: status, reason, actorId: admin.id }));
  await pushToUsers(userIds, notice);
  revalidatePath("/admin");
  revalidatePath("/orgs");
  if (org) revalidatePath(`/orgs/${org.slug}`);
}
