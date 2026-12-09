import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  notification: { createMany: vi.fn(), updateMany: vi.fn(), count: vi.fn(), findMany: vi.fn(), deleteMany: vi.fn() },
  organisationMember: { findMany: vi.fn() },
  user: { findMany: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ db }));

import { markAllRead, markRead, notifyMany, notifyOrgMembers, purgeReadNotifications } from "./data";

beforeEach(() => {
  vi.clearAllMocks();
  db.user.findMany.mockResolvedValue([]);
});

describe("notification data helpers", () => {
  it("fans out in a single batched insert, not one query per member", async () => {
    const ids = Array.from({ length: 250 }, (_, i) => `u${i}`);
    expect(await notifyMany(ids, { type: "ANNOUNCEMENT", title: "Hi", organisationId: "o1" })).toBe(250);
    expect(db.notification.createMany).toHaveBeenCalledTimes(1);
    expect(db.notification.createMany.mock.calls[0][0].data).toHaveLength(250);
  });
  it("splits very large fan-outs into chunks", async () => {
    const ids = Array.from({ length: 2500 }, (_, i) => `u${i}`);
    await notifyMany(ids, { type: "EVENT_CREATED", title: "x" });
    expect(db.notification.createMany).toHaveBeenCalledTimes(3);
  });
  it("notifies only ACTIVE members and skips excluded users", async () => {
    db.organisationMember.findMany.mockResolvedValue([{ userId: "a" }, { userId: "b" }]);
    await notifyOrgMembers("o1", { type: "ANNOUNCEMENT", title: "t" }, { excludeUserIds: ["a"] });
    expect(db.organisationMember.findMany.mock.calls[0][0].where).toEqual({ organisationId: "o1", status: "ACTIVE" });
    expect(db.notification.createMany.mock.calls[0][0].data.map((d: { userId: string }) => d.userId)).toEqual(["b"]);
  });
  it("does not insert for an empty audience", async () => {
    expect(await notifyMany([], { type: "ANNOUNCEMENT", title: "t" })).toBe(0);
    expect(db.notification.createMany).not.toHaveBeenCalled();
  });
  it("marking read is always scoped to the signed-in user", async () => {
    await markRead("me", "n1");
    expect(db.notification.updateMany.mock.calls[0][0].where).toMatchObject({ userId: "me", id: "n1" });
    await markAllRead("me");
    expect(db.notification.updateMany.mock.calls[1][0].where).toMatchObject({ userId: "me" });
  });
  it("a failing email lookup never breaks the fan-out", async () => {
    db.user.findMany.mockRejectedValue(new Error("boom"));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(notifyMany(["a"], { type: "ANNOUNCEMENT", title: "t" })).resolves.toBe(1);
    err.mockRestore();
  });
  it("purges only read notifications past retention", async () => {
    await purgeReadNotifications({ now: new Date("2026-12-09T00:00:00Z") });
    const where = db.notification.deleteMany.mock.calls[0][0].where;
    expect(where.readAt.not).toBeNull();
    expect(where.readAt.lt.toISOString()).toBe("2026-10-10T00:00:00.000Z");
  });
});
