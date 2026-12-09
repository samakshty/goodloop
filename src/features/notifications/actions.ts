"use server";
// OWNER: Saransh. Marking read only ever touches the signed-in user's own notifications.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { markAllRead, markRead } from "./data";

const idSchema = z.string().min(1).max(64);

export async function markNotificationRead(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return;
  await markRead(user.id, id.data);
  revalidatePath("/", "layout"); // the bell count lives in the navbar
}

export async function markAllNotificationsRead(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await markAllRead(user.id);
  revalidatePath("/", "layout");
}
