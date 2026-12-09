// OWNER: Saransh. Pluggable email sender (#95). No SDK: Resend is called over fetch when RESEND_API_KEY is set,
// otherwise emails are only logged. Sending never throws, so a provider outage can't break the triggering action.
import type { NotifType } from "@prisma/client";
import { SITE_NAME, siteUrl } from "@/lib/site";

export type EmailMessage = { to: string; subject: string; text: string };
export type EmailSender = { name: string; send(msg: EmailMessage): Promise<void> };

/** Notification types that are also emailed. */
export const EMAILABLE: ReadonlySet<NotifType> = new Set<NotifType>(["ANNOUNCEMENT", "JOIN_APPROVED", "JOIN_REJECTED"]);
export const EMAIL_MAX_RECIPIENTS = 500; // per fan-out; keeps one post from exhausting a provider's free tier
export const EMAIL_CONCURRENCY = 5;

const mask = (email: string) => email.replace(/^(.).*(@.*)$/, "$1***$2");

export const logSender: EmailSender = {
  name: "log",
  async send(msg) {
    console.info(`[email:not-sent, no provider configured] to=${mask(msg.to)} subject="${msg.subject}"`);
  },
};

export function resendSender(apiKey: string, from: string): EmailSender {
  return {
    name: "resend",
    async send(msg) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, text: msg.text }),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`Resend responded ${res.status}`);
    },
  };
}

type Env = Record<string, string | undefined>;

/** Pick the sender from env: RESEND_API_KEY (+ EMAIL_FROM) enables Resend, anything else just logs. */
export function resolveSender(env: Env = process.env): EmailSender {
  const key = env.RESEND_API_KEY?.trim();
  if (!key) return logSender;
  return resendSender(key, env.EMAIL_FROM?.trim() || `${SITE_NAME} <onboarding@resend.dev>`);
}

export function composeEmail(
  n: { title: string; body: string; href: string | null },
  origin: string = siteUrl(),
): { subject: string; text: string } {
  const parts = [n.title];
  if (n.body) parts.push("", n.body);
  if (n.href) parts.push("", `Open: ${origin}${n.href}`);
  parts.push("", `-- ${SITE_NAME}`);
  return { subject: `${SITE_NAME}: ${n.title}`, text: parts.join("\n") };
}

/** Send to many recipients with a cap and limited concurrency. Failures are counted, never thrown. */
export async function sendEmails(
  recipients: readonly string[],
  content: { subject: string; text: string },
  sender: EmailSender = resolveSender(),
  opts: { maxRecipients?: number; concurrency?: number } = {},
): Promise<{ sent: number; failed: number; skipped: number }> {
  const max = opts.maxRecipients ?? EMAIL_MAX_RECIPIENTS;
  const concurrency = Math.max(1, opts.concurrency ?? EMAIL_CONCURRENCY);
  const unique = [...new Set(recipients)];
  const targets = unique.slice(0, max);
  const skipped = unique.length - targets.length;
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < targets.length; i += concurrency) {
    const results = await Promise.allSettled(
      targets.slice(i, i + concurrency).map((to) => sender.send({ to, ...content })),
    );
    for (const r of results) {
      if (r.status === "fulfilled") sent++;
      else failed++;
    }
  }
  if (failed) console.error(`[email] ${failed} send(s) failed via ${sender.name}`);
  return { sent, failed, skipped };
}
