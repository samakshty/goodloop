import Link from "next/link";
import { grievanceOfficer, GRIEVANCE_RESPONSE_DAYS } from "@/config/privacy";
import { ERASURE_RETENTION_NOTES, JOIN_DISCLOSURE } from "@/features/privacy/rules";
import { NOTICE_VERSION, parseLang, SIGNUP_NOTICE, UI_TEXT } from "@/features/privacy/notice";
import { RETENTION_DAYS } from "@/features/privacy/retention";

export const metadata = { title: "Privacy Policy" };

export default async function PrivacyPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = parseLang((await searchParams).lang);
  const n = SIGNUP_NOTICE[lang];
  const officer = grievanceOfficer();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground">
          Version {NOTICE_VERSION}. GoodLoop is the Data Fiduciary for your personal data under India&apos;s Digital Personal Data Protection Act, 2023.{" "}
          <Link href={`/privacy?lang=${lang === "en" ? "hi" : "en"}`} className="underline" lang={lang === "en" ? "hi" : "en"}>{UI_TEXT[lang].switchLang}</Link>
        </p>
      </div>

      <section className="space-y-2 rounded-lg border bg-muted/40 p-4" lang={lang}>
        <h2 className="text-lg font-medium">{n.title}</h2>
        <p className="text-sm">{n.intro}</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {n.items.map((i) => <li key={i.what}>{i.what}: {i.why}</li>)}
        </ul>
        <p className="text-sm">{n.rights}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">1. Data we collect and why</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b"><th className="py-1 pr-3">Data</th><th className="py-1 pr-3">Purpose</th><th className="py-1">Basis</th></tr></thead>
            <tbody className="align-top">
              <tr className="border-b"><td className="py-1 pr-3">Name, email, hashed password</td><td className="py-1 pr-3">Create your account, log you in</td><td className="py-1">Your consent at signup</td></tr>
              <tr className="border-b"><td className="py-1 pr-3">Date of birth (checked once; kept only for under-18s)</td><td className="py-1 pr-3">Confirm you are 18 or older (s.9)</td><td className="py-1">Legal duty</td></tr>
              <tr className="border-b"><td className="py-1 pr-3">Event registrations</td><td className="py-1 pr-3">Tell the organiser who is coming</td><td className="py-1">Your consent when you register</td></tr>
              <tr className="border-b"><td className="py-1 pr-3">Memberships, chat messages, reports you file</td><td className="py-1 pr-3">Run organisations and chat, handle abuse</td><td className="py-1">Your consent when you join</td></tr>
              <tr className="border-b"><td className="py-1 pr-3">Organisation registration: name, state, district, phone number, Darpan ID, sector</td><td className="py-1 pr-3">Check an organisation before approving it</td><td className="py-1">Given by you to register it</td></tr>
              <tr className="border-b"><td className="py-1 pr-3">Last sign-in time</td><td className="py-1 pr-3">Delete accounts that stay inactive</td><td className="py-1">Account consent</td></tr>
              <tr className="border-b"><td className="py-1 pr-3">Consent history, grievances, nominee</td><td className="py-1 pr-3">Prove what you agreed, answer complaints, act on your nomination</td><td className="py-1">Legal duty and your request</td></tr>
              <tr><td className="py-1 pr-3">Moderation and security audit log</td><td className="py-1 pr-3">Keep the platform safe; legal log retention</td><td className="py-1">Legal duty, legitimate use</td></tr>
            </tbody>
          </table>
        </div>
        <p className="text-sm">We do not sell your data, show advertising, or track your behaviour for profiling. We do not store IP addresses or device identifiers with your consents. Event suggestions use only the events you registered for (and not at all for under-18s).</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">2. Who can see it</h2>
        <p className="text-sm">{JOIN_DISCLOSURE} Event organisers see the name and email of people registered for their events. Other users never see your email or phone number. Chat is visible to members of that organisation, and platform admins can read it when handling a report. An organisation&apos;s phone number and Darpan ID are for platform admins and are not shown publicly; its district and state may appear as its location.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">3. Your rights</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li><strong>Access (s.11):</strong> see a summary and download everything in <Link href="/me/privacy" className="underline">Privacy settings</Link>.</li>
          <li><strong>Correction (s.12):</strong> edit your name in <Link href="/me/profile" className="underline">Profile</Link>; for anything else use the <Link href="/grievance" className="underline">grievance form</Link>.</li>
          <li><strong>Erasure (s.12):</strong> delete your account in Privacy settings. See what we keep, below.</li>
          <li><strong>Withdraw consent (s.6):</strong> one click in Privacy settings, as easy as giving it.</li>
          <li><strong>Grievance redressal (s.13):</strong> contact our Grievance Officer. We respond within {GRIEVANCE_RESPONSE_DAYS} days. If unresolved you can complain to the Data Protection Board of India.</li>
          <li><strong>Nominate (s.14):</strong> name someone to exercise these rights if you die or cannot act, in Privacy settings.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">4. How long we keep data</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Account data: until you delete it, or after {RETENTION_DAYS.inactiveAccount / 365} years without signing in (we email you {RETENTION_DAYS.inactiveNotice} days before).</li>
          <li>Organisation registration details: kept with the organisation&apos;s record, even if the account that registered it is deleted.</li>
          <li>Read notifications: {RETENTION_DAYS.readNotification} days. Chat messages: {RETENTION_DAYS.chatMessage / 365} years.</li>
          <li>Audit log: {RETENTION_DAYS.auditLog / 365} years (never less than one year). Resolved grievances: {RETENTION_DAYS.resolvedGrievance / 365} years.</li>
        </ul>
        <p className="text-sm">When you delete your account, these are not fully erased:</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">{ERASURE_RETENTION_NOTES.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">5. Processors and transfers outside India</h2>
        <p className="text-sm">We use these service providers (Data Processors) under contract. Your data may be processed on servers outside India, which the Act permits unless the Government restricts a country:</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li><strong>Vercel:</strong> hosting the website.</li>
          <li><strong>Neon:</strong> the database that stores your data.</li>
          <li><strong>Resend:</strong> sending email, and only to people who opted in.</li>
          <li><strong>Your browser maker&apos;s push service (for example Google on Android):</strong> delivering encrypted notifications, only if you turned them on for that device.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">6. Children</h2>
        <p className="text-sm">GoodLoop accounts are for people aged 18 or older. We ask your date of birth at signup and do not create accounts for under-18s. We never track or target children.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">7. Security and breaches</h2>
        <p className="text-sm">Passwords are hashed, traffic is encrypted, login is rate limited and access is role-checked on the server. If a breach affects you we will tell you and the Data Protection Board of India.</p>
      </section>

      <section className="space-y-2" id="contact">
        <h2 className="text-lg font-medium">8. Contact and Grievance Officer</h2>
        <p className="text-sm">{officer.name}<br />Email: {officer.email}<br />{officer.address}</p>
        <p className="text-sm">Or use the <Link href="/grievance" className="underline">grievance form</Link>. See also our <Link href="/terms" className="underline">Terms</Link>.</p>
      </section>
    </div>
  );
}
