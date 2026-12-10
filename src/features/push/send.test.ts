import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ pushSubscription: { findMany: vi.fn(), deleteMany: vi.fn() } }));
const consented = vi.hoisted(() => vi.fn());
const send = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/features/privacy/consent-db", () => ({ usersWithConsent: consented }));
vi.mock("web-push", () => ({ default: { sendNotification: send } }));

import { pushToUsers } from "./send";

const note = { title: "t", body: "b", href: "/orgs/x" };
const sub = (endpoint: string) => ({ endpoint, p256dh: "p", auth: "a" });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("VAPID_PUBLIC_KEY", "pub");
  vi.stubEnv("VAPID_PRIVATE_KEY", "priv");
});
afterEach(() => vi.unstubAllEnvs());

describe("pushToUsers", () => {
  it("only reaches people with consent", async () => {
    consented.mockResolvedValue(new Set(["a"]));
    db.pushSubscription.findMany.mockResolvedValue([sub("e1")]);
    await pushToUsers(["a", "b"], note);
    expect(db.pushSubscription.findMany.mock.calls[0][0].where).toEqual({ userId: { in: ["a"] } });
    expect(JSON.parse(send.mock.calls[0][1])).toEqual(note);
  });
  it("removes devices the push service says are gone", async () => {
    consented.mockResolvedValue(new Set(["a"]));
    db.pushSubscription.findMany.mockResolvedValue([sub("live"), sub("gone")]);
    send.mockImplementation(async (s: { endpoint: string }) => {
      if (s.endpoint === "gone") throw Object.assign(new Error("gone"), { statusCode: 410 });
    });
    await pushToUsers(["a"], note);
    expect(db.pushSubscription.deleteMany).toHaveBeenCalledWith({ where: { endpoint: { in: ["gone"] } } });
  });
  it("never throws", async () => {
    consented.mockRejectedValue(new Error("db down"));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(pushToUsers(["a"], note)).resolves.toBeUndefined();
    err.mockRestore();
  });
  it("does nothing without keys", async () => {
    vi.stubEnv("VAPID_PRIVATE_KEY", "");
    await pushToUsers(["a"], note);
    expect(consented).not.toHaveBeenCalled();
  });
});
