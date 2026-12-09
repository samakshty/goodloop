// OWNER: Saransh. Pure chat limits and safety rules (no DB, no Next). Tested in limits.test.ts.

export const MAX_BODY_LENGTH = 1000;
export const RATE_LIMIT = { max: 10, windowMs: 10_000 } as const;
export const MUTE_MINUTES = [5, 60, 1440, 10080] as const;
export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 50;

export type Check<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Trim, and enforce 1 to MAX_BODY_LENGTH characters. */
export function normalizeBody(raw: string): Check<{ body: string }> {
  const body = raw.trim();
  if (body.length === 0) return { ok: false, error: "Write a message first." };
  if (body.length > MAX_BODY_LENGTH)
    return { ok: false, error: `Messages can be at most ${MAX_BODY_LENGTH} characters.` };
  return { ok: true, body };
}

/**
 * Sliding window: `recent` are the send times of this user's latest messages.
 * Blocks when RATE_LIMIT.max of them fall inside the window; reports how long to wait.
 */
export function checkRateLimit(
  recent: Date[],
  now: Date,
): { ok: true } | { ok: false; error: string; retryAfterMs: number } {
  const inWindow = recent
    .map((d) => d.getTime())
    .filter((t) => now.getTime() - t < RATE_LIMIT.windowMs)
    .sort((a, b) => a - b);
  if (inWindow.length < RATE_LIMIT.max) return { ok: true };
  const oldestThatMatters = inWindow[inWindow.length - RATE_LIMIT.max];
  const retryAfterMs = oldestThatMatters + RATE_LIMIT.windowMs - now.getTime();
  const secs = Math.max(1, Math.ceil(retryAfterMs / 1000));
  return { ok: false, retryAfterMs, error: `You're sending messages too fast. Try again in ${secs}s.` };
}

/** Same text as the user's previous message (case and spacing insensitive). */
export function isRepeat(body: string, previousBody: string | null | undefined): boolean {
  if (!previousBody) return false;
  const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  return norm(body) === norm(previousBody);
}

/** Can this member send right now? Chat ban wins over mute. */
export function sendBlock(m: { chatMutedUntil: Date | null; chatBanned: boolean }, now: Date): Check {
  if (m.chatBanned) return { ok: false, error: "You have been banned from chat in this organisation." };
  if (m.chatMutedUntil && m.chatMutedUntil.getTime() > now.getTime())
    return { ok: false, error: `You are muted until ${m.chatMutedUntil.toLocaleString("en-GB")}.` };
  return { ok: true };
}

export const muteUntil = (now: Date, minutes: number) => new Date(now.getTime() + minutes * 60_000);

/** "5", "99+" for the unread badge; empty string for zero. */
export function formatBadge(count: number): string {
  if (count <= 0) return "";
  return count > 99 ? "99+" : String(count);
}

export function initials(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
