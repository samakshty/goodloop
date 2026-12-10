"use server";
// OWNER: Saransh. Privacy actions for the signed-in user (#91).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { signOut } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";
import { deleteAccount } from "./delete";
import { confirmationMatches } from "./rules";
import { grantConsent, withdrawConsent } from "./consent-db";
import { OPTIONAL_PURPOSES } from "./notice";
import { nomineeSchema } from "./grievance";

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

const consentSchema = z.object({ purpose: z.enum(OPTIONAL_PURPOSES), grant: z.enum(["true", "false"]) });

/** One-click grant or withdrawal of an optional consent. Withdrawing member visibility also hides me everywhere. */
export async function setConsent(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in");
  const p = consentSchema.safeParse({ purpose: formData.get("purpose"), grant: formData.get("grant") });
  if (!p.success) throw new Error("Invalid input");
  if (p.data.grant === "true") await grantConsent(user.id, p.data.purpose);
  else {
    await withdrawConsent(user.id, p.data.purpose);
    if (p.data.purpose === "MEMBER_VISIBILITY") await db.organisationMember.updateMany({ where: { userId: user.id }, data: { hiddenFromList: true } });
  }
  revalidatePath("/me/privacy");
}

export type NomineeState = { error?: string; success?: string } | undefined;

/** s.14: store (or replace) the one person who may exercise my rights if I die or cannot act. */
export async function saveNominee(_prev: NomineeState, formData: FormData): Promise<NomineeState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Not signed in" };
  const p = nomineeSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) return { error: p.error.issues[0].message };
  await db.nominee.upsert({ where: { userId: user.id }, create: { userId: user.id, ...p.data }, update: p.data });
  revalidatePath("/me/privacy");
  return { success: "Nominee saved." };
}

export async function removeNominee() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in");
  await db.nominee.deleteMany({ where: { userId: user.id } });
  revalidatePath("/me/privacy");
}
