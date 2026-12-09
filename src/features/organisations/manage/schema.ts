// Zod schemas for org admin actions (#70, #71, #73).
import { z } from "zod";
import { CAUSES } from "@/features/events/types";
import { ASSIGNABLE_ROLES } from "./rules";

const id = z.string().trim().min(1).max(64);

export const memberRefSchema = z.object({ organisationId: id, memberId: id });
export const roleChangeSchema = memberRefSchema.extend({ role: z.enum(ASSIGNABLE_ROLES) });
export const transferSchema = memberRefSchema.extend({ confirm: z.string().trim() });
export const archiveSchema = z.object({ organisationId: id, confirm: z.string().trim() });

const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

export const settingsSchema = z.object({
  organisationId: id,
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long"),
  description: z.string().trim().max(2000, "Description is too long").default(""),
  website: z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .max(200)
      .url("Enter a full URL such as https://example.org")
      .refine((u) => /^https?:\/\//i.test(u), "Website must start with http:// or https://")
      .nullable(),
  ),
  address: z.preprocess(emptyToNull, z.string().trim().max(200).nullable()),
  causes: z.array(z.enum(CAUSES)).max(CAUSES.length),
  joinPolicy: z.enum(["OPEN", "REQUEST", "INVITE_ONLY"]),
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
});
export type SettingsInput = z.infer<typeof settingsSchema>;

export type ManageResult = { ok: true } | { ok: false; error: string };
