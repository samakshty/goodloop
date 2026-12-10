// Validation schemas for organisation actions and the directory filters.
import { z } from "zod";
import { CAUSES } from "@/features/events/types";
import { slugError, slugify } from "./slug";
import { registrationFields } from "./registration";

export const MAX_ORGS_PER_USER = 3;
export const JOIN_POLICIES = ["OPEN", "REQUEST", "INVITE_ONLY"] as const;
export const VISIBILITIES = ["PUBLIC", "PRIVATE"] as const;
export const INVITE_ROLES = ["MEMBER", "MODERATOR"] as const; // never ADMIN or OWNER

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

export const createOrgSchema = z
  .object({
    ...registrationFields,
    name: z.string().trim().min(3, "Name must be at least 3 characters").max(80, "Name cannot exceed 80 characters"),
    slug: z.preprocess(emptyToUndefined, z.string().trim().toLowerCase().optional()),
    description: z.string().trim().min(10, "Describe the organisation in at least 10 characters").max(2000, "Description cannot exceed 2000 characters"),
    causes: z.array(z.enum(CAUSES)).min(1, "Pick at least one cause").max(CAUSES.length),
    address: z.preprocess(emptyToUndefined, z.string().trim().max(200, "Location is too long").optional()),
    website: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .max(200)
        .url("Enter a full web address, e.g. https://example.org")
        .refine((u) => /^https?:\/\//i.test(u), "Web address must start with http:// or https://")
        .optional(),
    ),
    joinPolicy: z.enum(JOIN_POLICIES, { errorMap: () => ({ message: "Choose how people can join" }) }),
    visibility: z.enum(VISIBILITIES).default("PUBLIC"),
  })
  .transform((v, ctx) => {
    const slug = v.slug ?? slugify(v.name);
    const err = slugError(slug);
    if (err) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["slug"], message: err });
    return { ...v, slug };
  });
export type CreateOrgInput = z.infer<typeof createOrgSchema>;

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
