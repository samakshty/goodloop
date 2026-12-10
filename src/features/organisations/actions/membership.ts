"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { countActiveOwners, requireOrgAction, requireOrgRole } from "@/lib/org-session";
import { notifyMany } from "@/features/notifications/data";
import { grantConsent, hiddenByDefault } from "@/features/privacy/consent-db";
import { canLeave } from "../permissions";
import { decideJoin } from "../rules";
import { orgIdSchema } from "../schema";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };
const fail = (error: string): ActionResult => ({ ok: false, error });

async function load(input: unknown) {
  const parsed = orgIdSchema.safeParse(input);
  if (!parsed.success) return null;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const org = await db.organisation.findUnique({
    where: { id: parsed.data.organisationId },
    select: { id: true, slug: true, status: true, visibility: true, joinPolicy: true, archivedAt: true },
  });
  if (!org) return null;
  const membership = await db.organisationMember.findUnique({
    where: { organisationId_userId: { organisationId: org.id, userId: user.id } },
    select: { role: true, status: true },
  });
  return { user, org, membership };
}

async function joinOrRequest(input: unknown, mode: "join" | "request"): Promise<ActionResult> {
  const ctx = await load(input);
  if (!ctx) return fail("Organisation not found");
  const { user, org, membership } = ctx;

  const decision = decideJoin({ ...org, archived: !!org.archivedAt }, membership, mode);
  if (decision.kind === "deny") return fail(decision.message);
  if (decision.kind === "noop") return { ok: true, message: decision.message };

  await requireOrgAction(org.id, "join"); // matrix gate: signed-in non-member
  let created = false;
  try {
    await db.organisationMember.create({
      data: {
        organisationId: org.id,
        userId: user.id,
        role: "MEMBER",
        status: decision.kind === "join" ? "ACTIVE" : "PENDING",
        hiddenFromList: await hiddenByDefault(user.id), // member-list visibility is opt-in (DPDP s.6)
      },
    });
    created = true;
    await grantConsent(user.id, "ORG_JOIN_SHARING"); // the disclosure beside the button; admins then see name and email
  } catch (e) {
    if ((e as { code?: string }).code !== "P2002") throw e; // duplicate click: already done
  }
  if (created && decision.kind === "request") {
    try {
      const admins = await db.organisationMember.findMany({
        where: { organisationId: org.id, status: "ACTIVE", role: { in: ["OWNER", "ADMIN"] } },
        select: { userId: true },
      });
      await notifyMany(admins.map((a) => a.userId), {
        type: "JOIN_REQUEST",
        organisationId: org.id,
        title: `${user.name ?? "Someone"} asked to join`,
        href: `/orgs/${org.slug}/manage/requests`,
      });
    } catch (e) {
      console.error("[notify] join request failed", e);
    }
  }
  revalidatePath(`/orgs/${org.slug}`);
  revalidatePath("/me/organisations");
  return { ok: true, message: decision.kind === "join" ? "Welcome aboard!" : "Request sent" };
}

/** Policy OPEN: become an ACTIVE member. */
export const joinOrganisation = async (input: unknown) => joinOrRequest(input, "join");

/** Policy REQUEST: create a PENDING membership for admins to approve. */
export const requestToJoin = async (input: unknown) => joinOrRequest(input, "request");

/** Withdraw my own pending request. Never touches ACTIVE or BANNED rows. */
export async function cancelRequest(input: unknown): Promise<ActionResult> {
  const ctx = await load(input);
  if (!ctx) return fail("Organisation not found");
  await db.organisationMember.deleteMany({
    where: { organisationId: ctx.org.id, userId: ctx.user.id, status: "PENDING" },
  });
  revalidatePath(`/orgs/${ctx.org.slug}`);
  revalidatePath("/me/organisations");
  return { ok: true, message: "Request cancelled" };
}

/** Leave an organisation. The last owner must transfer ownership first. */
export async function leaveOrganisation(input: unknown): Promise<ActionResult> {
  const parsed = orgIdSchema.safeParse(input);
  if (!parsed.success) return fail("Organisation not found");
  const { user, membership } = await requireOrgRole(parsed.data.organisationId, "MEMBER");

  const decision = canLeave({ role: membership.role, ownerCount: await countActiveOwners(parsed.data.organisationId) });
  if (!decision.ok) return fail(decision.reason);

  const org = await db.organisation.findUnique({ where: { id: parsed.data.organisationId }, select: { slug: true } });
  await db.organisationMember.deleteMany({
    where: { organisationId: parsed.data.organisationId, userId: user.id, status: "ACTIVE" },
  });
  if (org) revalidatePath(`/orgs/${org.slug}`);
  revalidatePath("/me/organisations");
  return { ok: true, message: "You left the organisation" };
}
