// OWNER: Aditya. Pure drive logic (no DB, no Next).
import { z } from "zod";

export const DRIVE_KINDS = ["BLOOD", "FOOD", "CLOTHES", "OTHER"] as const;
export type DriveKind = (typeof DRIVE_KINDS)[number];

export const DRIVE_KIND_LABEL: Record<DriveKind, string> = {
  BLOOD: "Blood donation",
  FOOD: "Food",
  CLOTHES: "Clothes",
  OTHER: "Other",
};

/** Percent of the goal reached, rounded down and clamped to 0..100. A missing goal is 0. */
export function progressPercent(collected: number, goal: number): number {
  if (!(goal > 0) || !(collected > 0)) return 0;
  return Math.min(100, Math.floor((collected / goal) * 100));
}

export const isGoalReached = (collected: number, goal: number) => goal > 0 && collected >= goal;

export const driveGoalSchema = z.object({
  eventId: z.string().min(1).max(64),
  kind: z.enum(DRIVE_KINDS),
  goalLabel: z.string().trim().min(1, "Describe the goal").max(60),
  goalAmount: z.coerce.number().int().min(1).max(1_000_000),
});

export const driveCollectedSchema = z.object({
  eventId: z.string().min(1).max(64),
  collectedAmount: z.coerce.number().int().min(0).max(10_000_000),
});
