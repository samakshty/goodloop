import { describe, expect, it, vi } from "vitest";
import { composeEmail, logSender, resolveSender, sendEmails, type EmailSender } from "./email";

describe("email", () => {
  it("logs when no provider env is set, uses Resend when it is", () => {
    expect(resolveSender({}).name).toBe("log");
    expect(resolveSender({ RESEND_API_KEY: "  " }).name).toBe("log");
    expect(resolveSender({ RESEND_API_KEY: "k" }).name).toBe("resend");
  });
  it("log sender does not throw or leak the address", async () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => {});
    await logSender.send({ to: "alice@x.test", subject: "s", text: "t" });
    expect(spy.mock.calls[0][0]).not.toContain("alice@");
    spy.mockRestore();
  });
  it("composes an email with an absolute link", () => {
    const e = composeEmail({ title: "Hello", body: "", href: "/orgs/a" }, "https://goodloop.test");
    expect(e.subject).toBe("GoodLoop: Hello");
    expect(e.text).toContain("https://goodloop.test/orgs/a");
  });
  it("never throws when sends fail, dedupes and caps recipients", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const send = vi.fn(async (m: { to: string }) => {
      if (m.to === "bad@x.test") throw new Error("down");
    });
    const sender: EmailSender = { name: "fake", send };
    const content = { subject: "s", text: "t" };
    const r = await sendEmails(["a@x.test", "a@x.test", "bad@x.test", "c@x.test"], content, sender, {
      maxRecipients: 3,
      concurrency: 2,
    });
    expect(r).toEqual({ sent: 2, failed: 1, skipped: 0 });
    const r2 = await sendEmails(["a@x.test", "b@x.test", "c@x.test"], content, sender, { maxRecipients: 2 });
    expect(r2.skipped).toBe(1);
    err.mockRestore();
  });
});
