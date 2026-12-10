"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { createOrgSchema, MAX_ORGS_PER_USER } from "../schema";

export type CreateOrgState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

/** Any signed-in user may create an organisation (max 3). It starts PENDING and the creator becomes OWNER. */
export async function createOrganisation(_prev: CreateOrgState, formData: FormData): Promise<CreateOrgState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/orgs/new");

  const parsed = createOrgSchema.safeParse({
    ...Object.fromEntries(formData),
    causes: formData.getAll("causes"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0] ?? "form")] ??= i.message;
    return { error: "Please correct the highlighted fields.", fieldErrors };
  }
  const d = parsed.data;

  const owned = await db.organisation.count({ where: { createdById: user.id, archivedAt: null } });
  if (owned >= MAX_ORGS_PER_USER)
    return { error: `You can create up to ${MAX_ORGS_PER_USER} organisations.` };

  try {
    await db.organisation.create({
      data: {
        name: d.name,
        slug: d.slug,
        description: d.description,
        causes: d.causes,
        address: d.address ?? `${d.district}, ${d.state}`,
        state: d.state,
        district: d.district,
        phone: d.phone,
        darpanId: d.darpanId,
        sector: d.sector,
        website: d.website ?? null,
        joinPolicy: d.joinPolicy,
        visibility: d.visibility,
        status: "PENDING",
        createdById: user.id,
        members: { create: { userId: user.id, role: "OWNER", status: "ACTIVE" } },
      },
    });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002")
      return { error: "Please correct the highlighted fields.", fieldErrors: { slug: "That web address is already taken" } };
    console.error("createOrganisation failed", e);
    return { error: "Could not create the organisation. Please try again." };
  }

  revalidatePath("/me/organisations");
  redirect(`/orgs/${d.slug}?created=1`);
}
