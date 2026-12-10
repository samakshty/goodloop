// OWNER: Saransh. Tiny in-memory fixed-window rate limiter (s.8(5) safeguards). Pure apart from its own Map.
// LIMITATION: state is per server instance, so on Vercel it slows brute force but is not a hard global limit.
// For a hard limit put Upstash/Redis or Vercel's firewall rate limiting in front (see docs/DPDP_COMPLIANCE.md).
// Keys are held in memory only and never logged or stored. Callers pass e.g. `login:${ip}` or `login:${email}`.
export type Limiter = { check(key: string, now?: number): { ok: true } | { ok: false; retryAfterSec: number } };

export function createLimiter(max: number, windowMs: number, maxKeys = 5000): Limiter {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return {
    check(key, now = Date.now()) {
      const e = hits.get(key);
      if (!e || e.resetAt <= now) {
        if (hits.size >= maxKeys) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
        if (hits.size >= maxKeys) hits.clear(); // memory guard under attack: fail open for a window rather than grow
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return { ok: true };
      }
      e.count++;
      if (e.count > max) return { ok: false, retryAfterSec: Math.max(1, Math.ceil((e.resetAt - now) / 1000)) };
      return { ok: true };
    },
  };
}

/** First hop of x-forwarded-for; used transiently as a rate-limit key only. */
export function clientKey(headers: { get(name: string): string | null }): string {
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || headers.get("x-real-ip") || "unknown";
}

export const limiters = {
  login: createLimiter(8, 10 * 60_000),
  signup: createLimiter(5, 60 * 60_000),
  grievance: createLimiter(3, 60 * 60_000),
};
