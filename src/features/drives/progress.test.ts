import { describe, expect, it } from "vitest";
import { driveCollectedSchema, driveGoalSchema, isGoalReached, progressPercent } from "./progress";

describe("progressPercent", () => {
  it("computes and clamps", () => {
    expect(progressPercent(50, 200)).toBe(25);
    expect(progressPercent(199, 200)).toBe(99);
    expect(progressPercent(300, 200)).toBe(100);
    expect(progressPercent(0, 200)).toBe(0);
    expect(progressPercent(-5, 200)).toBe(0);
  });
  it("handles a missing goal", () => {
    expect(progressPercent(10, 0)).toBe(0);
    expect(isGoalReached(10, 0)).toBe(false);
  });
  it("detects reaching the goal", () => {
    expect(isGoalReached(200, 200)).toBe(true);
    expect(isGoalReached(199, 200)).toBe(false);
  });
});

describe("drive schemas", () => {
  it("accepts a valid goal and coerces form strings", () => {
    const r = driveGoalSchema.parse({ eventId: "e1", kind: "BLOOD", goalLabel: " units of blood ", goalAmount: "200" });
    expect(r.goalAmount).toBe(200);
    expect(r.goalLabel).toBe("units of blood");
  });
  it("rejects bad input", () => {
    expect(driveGoalSchema.safeParse({ eventId: "e1", kind: "GOLD", goalLabel: "x", goalAmount: 5 }).success).toBe(false);
    expect(driveGoalSchema.safeParse({ eventId: "e1", kind: "FOOD", goalLabel: "meals", goalAmount: 0 }).success).toBe(false);
    expect(driveGoalSchema.safeParse({ eventId: "e1", kind: "FOOD", goalLabel: "meals", goalAmount: 1.5 }).success).toBe(false);
    expect(driveCollectedSchema.safeParse({ eventId: "e1", collectedAmount: -1 }).success).toBe(false);
  });
});
