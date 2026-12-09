"use server";

// OWNER: Aditya. Org admins set a drive goal on their organisation's events and update the collected amount.
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireEventOrgAdmin } from "@/lib/org-session";
import { driveCollectedSchema, driveGoalSchema } from "./progress";

function revalidateFor(eventId: string, slug: string) {
  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/orgs/${slug}`);
  revalidatePath(`/orgs/${slug}/drives`);
}

/** Create or replace the goal. Keeps the collected amount when updating. */
export async function saveDriveGoal(formData: FormData) {
  const parsed = driveGoalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { eventId, ...data } = parsed.data;
  const { event } = await requireEventOrgAdmin(eventId);
  await db.drive.upsert({ where: { eventId }, create: { eventId, ...data }, update: data });
  revalidateFor(eventId, event.slug);
}

export async function updateCollected(formData: FormData) {
  const parsed = driveCollectedSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { eventId, collectedAmount } = parsed.data;
  const { event } = await requireEventOrgAdmin(eventId);
  // updateMany: a no-op when the event has no drive yet.
  await db.drive.updateMany({ where: { eventId }, data: { collectedAmount } });
  revalidateFor(eventId, event.slug);
}

export async function removeDrive(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  if (!eventId || eventId.length > 64) return;
  const { event } = await requireEventOrgAdmin(eventId);
  await db.drive.deleteMany({ where: { eventId } });
  revalidateFor(eventId, event.slug);
}
