import { describe, expect, it } from "vitest";
import {
  checkRateLimit,
  formatBadge,
  initials,
  isRepeat,
  MAX_BODY_LENGTH,
  muteUntil,
  normalizeBody,
  RATE_LIMIT,
  sendBlock,
} from "./limits";

const now = new Date("2026-01-01T12:00:00Z");
const ago = (ms: number) => new Date(now.getTime() - ms);

describe("normalizeBody", () => {
  it("trims", () => expect(normalizeBody("  hi  ")).toEqual({ ok: true, body: "hi" }));
  it("rejects empty and whitespace", () => {
    expect(normalizeBody("").ok).toBe(false);
    expect(normalizeBody("   \n ").ok).toBe(false);
  });
  it("accepts exactly the max and rejects one more", () => {
    expect(normalizeBody("a".repeat(MAX_BODY_LENGTH)).ok).toBe(true);
    expect(normalizeBody("a".repeat(MAX_BODY_LENGTH + 1)).ok).toBe(false);
  });
});

describe("checkRateLimit", () => {
  it("allows normal conversation", () => {
    expect(checkRateLimit([ago(1000), ago(5000)], now).ok).toBe(true);
  });
  it("blocks at the limit and says how long to wait", () => {
    const recent = Array.from({ length: RATE_LIMIT.max }, (_, i) => ago(1000 + i * 100));
    const r = checkRateLimit(recent, now);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.retryAfterMs).toBeGreaterThan(0);
      expect(r.retryAfterMs).toBeLessThanOrEqual(RATE_LIMIT.windowMs);
    }
  });
  it("ignores messages outside the window", () => {
    const recent = Array.from({ length: 20 }, () => ago(RATE_LIMIT.windowMs + 1));
    expect(checkRateLimit(recent, now).ok).toBe(true);
  });
  it("allows again once the oldest relevant message leaves the window", () => {
    const recent = Array.from({ length: RATE_LIMIT.max }, () => ago(RATE_LIMIT.windowMs - 500));
    const r = checkRateLimit(recent, now);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(checkRateLimit(recent, new Date(now.getTime() + r.retryAfterMs)).ok).toBe(true);
  });
});

describe("isRepeat", () => {
  it("detects identical text ignoring case and spacing", () => {
    expect(isRepeat("Hello  there", "hello there ")).toBe(true);
  });
  it("allows different or first messages", () => {
    expect(isRepeat("a", "b")).toBe(false);
    expect(isRepeat("a", null)).toBe(false);
  });
});

describe("sendBlock", () => {
  it("allows normal members", () => expect(sendBlock({ chatMutedUntil: null, chatBanned: false }, now).ok).toBe(true));
  it("blocks while muted, allows after expiry", () => {
    expect(sendBlock({ chatMutedUntil: muteUntil(now, 5), chatBanned: false }, now).ok).toBe(false);
    expect(sendBlock({ chatMutedUntil: ago(1), chatBanned: false }, now).ok).toBe(true);
  });
  it("blocks banned members even if the mute expired", () => {
    expect(sendBlock({ chatMutedUntil: ago(1), chatBanned: true }, now).ok).toBe(false);
  });
});

describe("formatBadge / initials", () => {
  it("caps at 99+", () => {
    expect([0, 1, 99, 100, 5000].map(formatBadge)).toEqual(["", "1", "99", "99+", "99+"]);
  });
  it("builds initials", () => {
    expect(initials("Ada Lovelace")).toBe("AL");
    expect(initials("ada")).toBe("A");
    expect(initials(null)).toBe("?");
  });
});
