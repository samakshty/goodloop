"use server";
// OWNER: Saransh. Privacy actions for the signed-in user (#91).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { signOut } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";
import { deleteAccount } from "./delete";
import { confirmationMatches } from "./rules";

export type PrivacyState = { error?: string } | undefined;

const hideSchema = z.object({ orgId: z.string().min(1), hidden: z.enum(["true", "false"]) });

/** Form action: show or hide myself in one organisation's public member list. */
export async function setHiddenFromList(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in");
  const p = hideSchema.safeParse({ orgId: formData.get("orgId"), hidden: formData.get("hidden") });
  if (!p.success) throw new Error("Invalid input");
  await db.organisationMember.updateMany({
    where: { organisationId: p.data.orgId, userId: user.id },
    data: { hiddenFromList: p.data.hidden === "true" },
  });
  revalidatePath("/me/privacy");
}

const deleteSchema = z.object({ confirm: z.string().min(1).max(320) });

/** useActionState action: delete my account after typing my email. Signs out and redirects home on success. */
export async function deleteMyAccount(_prev: PrivacyState, formData: FormData): Promise<PrivacyState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Not signed in" };
  const p = deleteSchema.safeParse({ confirm: formData.get("confirm") });
  if (!p.success || !confirmationMatches(user.email, p.data.confirm)) return { error: "Type your email address to confirm" };
  if (user.role === "ADMIN") return { error: "Platform admin accounts can't be self-deleted" };
  const res = await deleteAccount(user.id);
  if (!res.ok) return { error: res.reason };
  await signOut({ redirectTo: "/" });
}
