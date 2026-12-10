import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const signupSchema = z.object({
  name: z.string().min(2, "Name is too short").max(80),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters"),
  accountType: z.enum(["USER", "ORGANISER"]),
  dateOfBirth: z.string().min(1, "Enter your date of birth"),
  // DPDP s.6: an unticked box is the default; consent must be an explicit tick and is never bundled with the optional ones.
  acceptNotice: z.literal("on", { errorMap: () => ({ message: "Please tick the box to accept the Privacy Notice and Terms" }) }),
  emailNotifications: z.string().optional(),
  memberVisibility: z.string().optional(),
  lang: z.string().optional(),
});
