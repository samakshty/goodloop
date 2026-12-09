import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  user: null as null | { id: string; role: string },
  membership: null as null | { role: string; status: string },
  upsert: vi.fn(),
  updateMany: vi.fn(),
  deleteMany: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => m.user }));
vi.mock("@/lib/db", () => ({
  db: {
    event: {
      findUnique: async () => ({ id: "e1", title: "T", startsAt: new Date(), organisationId: "o1", organisation: { slug: "org" } }),
    },
    organisationMember: { findUnique: async () => m.membership },
    drive: { upsert: m.upsert, updateMany: m.updateMany, deleteMany: m.deleteMany },
  },
}));

import { removeDrive, saveDriveGoal, updateCollected } from "./actions";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const goal = { eventId: "e1", kind: "BLOOD", goalLabel: "units", goalAmount: "200" };

beforeEach(() => {
  vi.clearAllMocks();
  m.user = { id: "u1", role: "USER" };
  m.membership = { role: "ADMIN", status: "ACTIVE" };
});

describe("drive actions", () => {
  it("org ADMIN can set goal, update collected and remove", async () => {
    await saveDriveGoal(form(goal));
    await updateCollected(form({ eventId: "e1", collectedAmount: "50" }));
    await removeDrive(form({ eventId: "e1" }));
    expect(m.upsert).toHaveBeenCalledOnce();
    expect(m.updateMany).toHaveBeenCalledWith({ where: { eventId: "e1" }, data: { collectedAmount: 50 } });
    expect(m.deleteMany).toHaveBeenCalledOnce();
  });

  it.each([["MODERATOR"], ["MEMBER"]])("denies org %s on every action", async (role) => {
    m.membership = { role, status: "ACTIVE" };
    await expect(saveDriveGoal(form(goal))).rejects.toThrow("REDIRECT:/");
    await expect(updateCollected(form({ eventId: "e1", collectedAmount: "5" }))).rejects.toThrow("REDIRECT:/");
    await expect(removeDrive(form({ eventId: "e1" }))).rejects.toThrow("REDIRECT:/");
    expect(m.upsert).not.toHaveBeenCalled();
    expect(m.updateMany).not.toHaveBeenCalled();
    expect(m.deleteMany).not.toHaveBeenCalled();
  });

  it("denies non-members and logged-out users", async () => {
    m.membership = null;
    await expect(saveDriveGoal(form(goal))).rejects.toThrow("REDIRECT:/");
    m.user = null;
    await expect(saveDriveGoal(form(goal))).rejects.toThrow("REDIRECT:/login");
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("ignores invalid input before any permission or DB work", async () => {
    await saveDriveGoal(form({ ...goal, goalAmount: "-3" }));
    await updateCollected(form({ eventId: "e1", collectedAmount: "x" }));
    expect(m.upsert).not.toHaveBeenCalled();
    expect(m.updateMany).not.toHaveBeenCalled();
  });
});
