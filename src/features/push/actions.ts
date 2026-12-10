"use server";
// OWNER: Saransh. Turn push on or off for the signed-in user's current device.
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { grantConsent, withdrawConsent } from "@/features/privacy/consent-db";
import { MAX_DEVICES_PER_USER, subscriptionSchema } from "./logic";

export async function savePushSubscription(input: unknown): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  const parsed = subscriptionSchema.safeParse(input);
  if (!user || !parsed.success) return { ok: false };
  const { endpoint, keys } = parsed.data;
  const data = { userId: user.id, p256dh: keys.p256dh, auth: keys.auth };
  // A device belongs to whoever turned push on last.
  await db.pushSubscription.upsert({ where: { endpoint }, update: data, create: { endpoint, ...data } });
  const extra = await db.pushSubscription.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    skip: MAX_DEVICES_PER_USER,
    select: { id: true },
  });
  if (extra.length) await db.pushSubscription.deleteMany({ where: { id: { in: extra.map((s) => s.id) } } });
  await grantConsent(user.id, "PUSH_NOTIFICATIONS");
  return { ok: true };
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user || typeof endpoint !== "string") return;
  await db.pushSubscription.deleteMany({ where: { userId: user.id, endpoint } });
  if ((await db.pushSubscription.count({ where: { userId: user.id } })) === 0) await withdrawConsent(user.id, "PUSH_NOTIFICATIONS");
}

export async function isMyPushSubscription(endpoint: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || typeof endpoint !== "string") return false;
  return (await db.pushSubscription.count({ where: { userId: user.id, endpoint } })) > 0;
}
