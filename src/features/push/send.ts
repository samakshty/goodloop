// OWNER: Saransh. Deliver a notification to people's devices. Never throws: push must not break the triggering action.
import webpush from "web-push";
import { db } from "@/lib/db";
import { usersWithConsent } from "@/features/privacy/consent-db";
import { PUSH_CONCURRENCY, PUSH_MAX_RECIPIENTS, toPayload, vapidConfig } from "./logic";

export async function pushToUsers(userIds: readonly string[], n: { title: string; body: string; href: string | null }): Promise<void> {
  const config = vapidConfig();
  if (!config || userIds.length === 0) return;
  try {
    const consented = await usersWithConsent(userIds, "PUSH_NOTIFICATIONS");
    if (consented.size === 0) return;
    const subs = await db.pushSubscription.findMany({
      where: { userId: { in: [...consented] } },
      select: { endpoint: true, p256dh: true, auth: true },
      take: PUSH_MAX_RECIPIENTS,
    });
    const payload = JSON.stringify(toPayload(n));
    const gone: string[] = [];
    let failed = 0;
    for (let i = 0; i < subs.length; i += PUSH_CONCURRENCY) {
      await Promise.all(
        subs.slice(i, i + PUSH_CONCURRENCY).map(async (s) => {
          try {
            await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
              vapidDetails: config,
              TTL: 24 * 60 * 60,
              urgency: "high",
              timeout: 5000,
            });
          } catch (e) {
            const status = (e as { statusCode?: number }).statusCode;
            if (status === 404 || status === 410) gone.push(s.endpoint); // uninstalled or unsubscribed
            else failed++;
          }
        }),
      );
    }
    if (gone.length) await db.pushSubscription.deleteMany({ where: { endpoint: { in: gone } } });
    if (failed) console.error(`[push] ${failed} send(s) failed`);
  } catch (e) {
    console.error("[push] fan-out failed", e);
  }
}
