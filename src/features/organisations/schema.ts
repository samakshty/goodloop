// Validation schemas for organisation actions and the directory filters.
import { z } from "zod";
import { CAUSES } from "@/features/events/types";

export const JOIN_POLICIES = ["OPEN", "REQUEST", "INVITE_ONLY"] as const;
export const VISIBILITIES = ["PUBLIC", "PRIVATE"] as const;
export const INVITE_ROLES = ["MEMBER", "MODERATOR"] as const; // never ADMIN or OWNER

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

export const orgIdSchema = z.object({ organisationId: z.string().min(1).max(64) });

export const createInviteSchema = z.object({
  organisationId: z.string().min(1).max(64),
  role: z.enum(INVITE_ROLES).default("MEMBER"),
  maxUses: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(1000).optional()),
  expiresInDays: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(365).optional()),
  email: z.preprocess(emptyToUndefined, z.string().trim().toLowerCase().email("Enter a valid email").max(200).optional()),
});

export const inviteTokenSchema = z.object({ token: z.string().min(10).max(100).regex(/^[A-Za-z0-9_-]+$/) });
export const revokeInviteSchema = z.object({ inviteId: z.string().min(1).max(64) });

export const PAGE_SIZE = 12;
export type DirectoryParams = { q: string; cause: (typeof CAUSES)[number] | null; location: string; page: number };

/** Turn raw URL search params into safe directory filters (never throws). */
export function parseDirectoryParams(raw: Record<string, string | string[] | undefined>): DirectoryParams {
  const one = (k: string) => {
    const v = raw[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
  };
  const cause = (CAUSES as readonly string[]).includes(one("cause")) ? (one("cause") as DirectoryParams["cause"]) : null;
  const page = Number.parseInt(one("page"), 10);
  return {
    q: one("q").slice(0, 80),
    cause,
    location: one("location").slice(0, 80),
    page: Number.isFinite(page) && page > 0 ? Math.min(page, 1000) : 1,
  };
}
