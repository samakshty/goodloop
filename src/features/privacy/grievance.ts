// OWNER: Saransh. Grievance validation and timeline. Pure.
import { z } from "zod";
import { GRIEVANCE_RESPONSE_DAYS } from "@/config/privacy";

export const GRIEVANCE_CATEGORIES = ["ACCESS", "CORRECTION", "ERASURE", "CONSENT", "NOMINATION", "BREACH", "OTHER"] as const;
export const CATEGORY_LABEL: Record<(typeof GRIEVANCE_CATEGORIES)[number], string> = {
  ACCESS: "Access my data",
  CORRECTION: "Correct my data (for example my email address)",
  ERASURE: "Erase my data",
  CONSENT: "Consent or withdrawal of consent",
  NOMINATION: "Nominee",
  BREACH: "Suspected data breach",
  OTHER: "Something else",
};

export const grievanceSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().email("Enter a valid email").max(254),
  category: z.enum(GRIEVANCE_CATEGORIES),
  message: z.string().trim().min(10, "Please describe the problem (at least 10 characters)").max(3000),
});

export const dueDate = (createdAt: Date, days = GRIEVANCE_RESPONSE_DAYS): Date => new Date(createdAt.getTime() + days * 86_400_000);
export const isOverdue = (g: { status: string; dueAt: Date }, now = new Date()): boolean =>
  (g.status === "OPEN" || g.status === "IN_PROGRESS") && g.dueAt < now;

export const nomineeSchema = z.object({
  name: z.string().trim().min(2, "Enter their name").max(80),
  email: z.string().trim().email("Enter a valid email").max(254),
  relationship: z.string().trim().min(2, "Say how you are related").max(60),
});
