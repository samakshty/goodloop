// OWNER: Saransh. Pure Web Push helpers (no DB, no Next) so they can be unit tested.
import { z } from "zod";

export const MAX_DEVICES_PER_USER = 10;
export const PUSH_MAX_RECIPIENTS = 2000; // devices per fan-out
export const PUSH_CONCURRENCY = 20;

// The server POSTs to the endpoint a client gives us, so only known browser push services are accepted (no SSRF).
const PUSH_HOSTS = ["fcm.googleapis.com", "push.services.mozilla.com", "notify.windows.com", "push.apple.com"];

export function isPushEndpoint(value: string): boolean {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.port || u.username || u.password) return false;
    return PUSH_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export const subscriptionSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint, "Unsupported push service"),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

export type PushPayload = { title: string; body: string; href: string };

export const toPayload = (n: { title: string; body: string; href: string | null }): PushPayload => ({
  title: n.title,
  body: n.body,
  href: n.href ?? "/notifications",
});

type Env = Record<string, string | undefined>;

/** VAPID keys from env, or null when push is not configured (the feature is then hidden and nothing is sent). */
export function vapidConfig(env: Env = process.env) {
  const publicKey = env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject: env.VAPID_SUBJECT?.trim() || "https://goodloop-pi.vercel.app" };
}
