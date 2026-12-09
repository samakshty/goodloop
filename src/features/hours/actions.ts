"use server";

// OWNER: Aditya. Org admins of the event's organisation record attendance and hours per registration.
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireEventOrgAdmin } from "@/lib/org-session";
import { attendanceSchema, parseHours } from "./totals";

export async function recordAttendance(formData: FormData) {
  const parsed = attendanceSchema.safeParse({
    eventId: formData.get("eventId"),
    registrationId: formData.get("registrationId"),
    attended: formData.get("attended") === "on" ? "on" : "off",
    hours: String(formData.get("hours") ?? "0"),
  });
  if (!parsed.success) return;
  const minutes = parseHours(parsed.data.hours || "0");
  if (minutes === null) return;

  const { event, user } = await requireEventOrgAdmin(parsed.data.eventId);
  if (event.startsAt > new Date()) return; // not before the event has started

  // The registration must belong to THIS event, so an admin can't touch another org's records.
  const reg = await db.registration.findFirst({
    where: { id: parsed.data.registrationId, eventId: event.id },
    select: { id: true },
  });
  if (!reg) return;

  const data = { attended: parsed.data.attended, minutes: parsed.data.attended ? minutes : 0, recordedById: user.id, recordedAt: new Date() };
  await db.attendance.upsert({ where: { registrationId: reg.id }, create: { registrationId: reg.id, ...data }, update: data });
  revalidatePath(`/orgs/${event.slug}/hours`);
  revalidatePath("/me");
}
