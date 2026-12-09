// OWNER: Saransh. Pure announcement rules (no DB, no Next): validation, pin limit, safe link detection.
import { z } from "zod";

export const TITLE_MAX = 120;
export const BODY_MAX = 4000;
export const MAX_PINNED = 3;
export const PAGE_SIZE = 10;

export const announcementSchema = z.object({
  title: z.string().trim().min(1, "Add a title").max(TITLE_MAX, `At most ${TITLE_MAX} characters`),
  body: z.string().trim().min(1, "Write something").max(BODY_MAX, `At most ${BODY_MAX} characters`),
});

export const idSchema = z.string().min(1).max(64);

/** Pinning is allowed if it's already pinned, or fewer than MAX_PINNED others are pinned. */
export const canPin = (pinnedCount: number, alreadyPinned: boolean) => alreadyPinned || pinnedCount < MAX_PINNED;

export type Token = { type: "text"; value: string } | { type: "link"; value: string; href: string };

const URL_RE = /https?:\/\/[^\s<>"']+/gi;

/**
 * Split plain text into text and link tokens. Only http(s) URLs become links; everything else stays text,
 * so the UI renders React text nodes and never raw HTML.
 */
export function linkify(text: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    const start = m.index ?? 0;
    // Trailing punctuation belongs to the sentence, not the URL.
    const url = m[0].replace(/[.,;:!?)\]]+$/, "");
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") continue;
    } catch {
      continue;
    }
    if (start > last) tokens.push({ type: "text", value: text.slice(last, start) });
    tokens.push({ type: "link", value: url, href: url });
    last = start + url.length;
  }
  if (last < text.length) tokens.push({ type: "text", value: text.slice(last) });
  return tokens;
}

/** Short preview used in notifications. */
export const preview = (body: string, max = 140) => {
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length > max ? flat.slice(0, max - 1) + "…" : flat;
};

export const parsePage = (raw: string | undefined) => Math.max(1, Math.floor(Number(raw)) || 1);
