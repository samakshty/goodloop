import { describe, expect, it } from "vitest";
import { isPushEndpoint, subscriptionSchema, toPayload, vapidConfig } from "./logic";

describe("push endpoint allowlist", () => {
  it.each([
    "https://fcm.googleapis.com/fcm/send/abc",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://web.push.apple.com/abc",
  ])("accepts %s", (url) => expect(isPushEndpoint(url)).toBe(true));

  it.each([
    "http://fcm.googleapis.com/x",
    "https://localhost/x",
    "https://169.254.169.254/latest",
    "https://evilfcm.googleapis.com.attacker.test/x",
    "https://fcm.googleapis.com:8443/x",
    "https://user@fcm.googleapis.com/x",
    "not a url",
  ])("rejects %s", (url) => expect(isPushEndpoint(url)).toBe(false));

  it("needs the device keys", () => {
    expect(subscriptionSchema.safeParse({ endpoint: "https://fcm.googleapis.com/x" }).success).toBe(false);
  });
});

describe("payload and config", () => {
  it("falls back to the notifications page", () => expect(toPayload({ title: "t", body: "", href: null }).href).toBe("/notifications"));
  it("is off unless both VAPID keys are set", () => {
    expect(vapidConfig({ VAPID_PUBLIC_KEY: "a" })).toBeNull();
    expect(vapidConfig({ VAPID_PUBLIC_KEY: "a", VAPID_PRIVATE_KEY: "b" })).toMatchObject({ publicKey: "a" });
  });
});
