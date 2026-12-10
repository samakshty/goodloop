import Link from "next/link";
import { PageHeader, TableWrap, tableStyles } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { grievanceOfficer, GRIEVANCE_RESPONSE_DAYS } from "@/config/privacy";
import { NOTICE_VERSION, parseLang, SIGNUP_NOTICE, UI_TEXT } from "@/features/privacy/notice";
import { RETENTION_DAYS } from "@/features/privacy/retention";
import { ERASURE_RETENTION_NOTES, JOIN_DISCLOSURE } from "@/features/privacy/rules";

export const metadata = { title: "Privacy Policy" };

export default async function PrivacyPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = parseLang((await searchParams).lang);
  const n = SIGNUP_NOTICE[lang];
  const officer = grievanceOfficer();
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        eyebrow={`DPDP Act 2023 · Version ${NOTICE_VERSION}`}
        title="Privacy Policy"
        description="GoodLoop is the Data Fiduciary for your personal data under India's Digital Personal Data Protection Act, 2023."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={`/privacy?lang=${lang === "en" ? "hi" : "en"}`} lang={lang === "en" ? "hi" : "en"}>
              {UI_TEXT[lang].switchLang}
            </Link>
          </Button>
        }
      />

      <Card variant="warm" lang={lang}>
        <CardHeader className="pb-2">
          <CardTitle as="h2" className="text-lg">{n.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>{n.intro}</p>
          <ul className="list-disc space-y-1 pl-5">
            {n.items.map((i) => <li key={i.what}><strong>{i.what}:</strong> {i.why}</li>)}
          </ul>
          <p>{n.rights}</p>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-h3">1. Data we collect and why</h2>
        <TableWrap label="Personal data collected and legal basis">
          <table className={tableStyles.table}>
            <thead className={tableStyles.thead}>
              <tr>
                <th scope="col" className={tableStyles.th}>Data</th>
                <th scope="col" className={tableStyles.th}>Purpose</th>
                <th scope="col" className={tableStyles.th}>Basis</th>
              </tr>
            </thead>
            <tbody>
              <tr className={tableStyles.tr}><td className={tableStyles.td}>Name, email, hashed password</td><td className={tableStyles.td}>Create your account, log you in</td><td className={tableStyles.td}>Your consent at signup</td></tr>
              <tr className={tableStyles.tr}><td className={tableStyles.td}>Date of birth (checked once; kept only for under-18s)</td><td className={tableStyles.td}>Confirm you are 18 or older (s.9)</td><td className={tableStyles.td}>Legal duty</td></tr>
              <tr className={tableStyles.tr}><td className={tableStyles.td}>Event registrations</td><td className={tableStyles.td}>Tell the organiser who is coming</td><td className={tableStyles.td}>Your consent when you register</td></tr>
              <tr className={tableStyles.tr}><td className={tableStyles.td}>Memberships, chat messages, reports you file</td><td className={tableStyles.td}>Run organisations and chat, handle abuse</td><td className={tableStyles.td}>Your consent when you join</td></tr>
              <tr className={tableStyles.tr}><td className={tableStyles.td}>Organisation registration: name, state, district, phone number, Darpan ID, sector</td><td className={tableStyles.td}>Check an organisation before approving it</td><td className={tableStyles.td}>Given by you to register it</td></tr>
              <tr className={tableStyles.tr}><td className={tableStyles.td}>Last sign-in time</td><td className={tableStyles.td}>Delete accounts that stay inactive</td><td className={tableStyles.td}>Account consent</td></tr>
              <tr className={tableStyles.tr}><td className={tableStyles.td}>Consent history, grievances, nominee</td><td className={tableStyles.td}>Prove what you agreed, answer complaints, act on your nomination</td><td className={tableStyles.td}>Legal duty and your request</td></tr>
              <tr className={tableStyles.tr}><td className={tableStyles.td}>Moderation and security audit log</td><td className={tableStyles.td}>Keep the platform safe; legal log retention</td><td className={tableStyles.td}>Legal duty, legitimate use</td></tr>
            </tbody>
          </table>
        </TableWrap>
        <p className="text-sm text-muted-foreground">We do not sell your data, show advertising, or track your behaviour for profiling. We do not store IP addresses or device identifiers with your consents. Event suggestions use only the events you registered for (and not at all for under-18s).</p>
      </section>

      <Card>
        <CardContent className="space-y-6 p-5 text-sm sm:p-6">
          <section className="space-y-2">
            <h2 className="text-h3">2. Who can see it</h2>
            <p className="text-muted-foreground">{JOIN_DISCLOSURE} Event organisers see the name and email of people registered for their events. Other users never see your email or phone number. Chat is visible to members of that organisation, and platform admins can read it when handling a report. An organisation&apos;s phone number and Darpan ID are for platform admins and are not shown publicly; its district and state may appear as its location.</p>
          </section>

          <section className="space-y-2 border-t pt-5">
            <h2 className="text-h3">3. Your rights</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
              <li><strong className="text-foreground">Access (s.11):</strong> see a summary and download everything in <Link href="/me/privacy" className="text-primary underline">Privacy settings</Link>.</li>
              <li><strong className="text-foreground">Correction (s.12):</strong> edit your name in <Link href="/me/profile" className="text-primary underline">Profile</Link>; for anything else use the <Link href="/grievance" className="text-primary underline">grievance form</Link>.</li>
              <li><strong className="text-foreground">Erasure (s.12):</strong> delete your account in Privacy settings. See what we keep, below.</li>
              <li><strong className="text-foreground">Withdraw consent (s.6):</strong> one click in Privacy settings, as easy as giving it.</li>
              <li><strong className="text-foreground">Grievance redressal (s.13):</strong> contact our Grievance Officer. We respond within {GRIEVANCE_RESPONSE_DAYS} days. If unresolved you can complain to the Data Protection Board of India.</li>
              <li><strong className="text-foreground">Nominate (s.14):</strong> name someone to exercise these rights if you die or cannot act, in Privacy settings.</li>
            </ul>
          </section>

          <section className="space-y-2 border-t pt-5">
            <h2 className="text-h3">4. How long we keep data</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
              <li>Account data: until you delete it, or after {RETENTION_DAYS.inactiveAccount / 365} years without signing in (we email you {RETENTION_DAYS.inactiveNotice} days before).</li>
              <li>Organisation registration details: kept with the organisation&apos;s record, even if the account that registered it is deleted.</li>
              <li>Read notifications: {RETENTION_DAYS.readNotification} days. Chat messages: {RETENTION_DAYS.chatMessage / 365} years.</li>
              <li>Audit log: {RETENTION_DAYS.auditLog / 365} years (never less than one year). Resolved grievances: {RETENTION_DAYS.resolvedGrievance / 365} years.</li>
            </ul>
            <p className="pt-1 font-medium">When you delete your account, these are not fully erased:</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">{ERASURE_RETENTION_NOTES.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>

          <section className="space-y-2 border-t pt-5">
            <h2 className="text-h3">5. Processors and transfers outside India</h2>
            <p className="text-muted-foreground">We use these service providers (Data Processors) under contract. Your data may be processed on servers outside India, which the Act permits unless the Government restricts a country:</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li><strong className="text-foreground">Vercel:</strong> hosting the website.</li>
              <li><strong className="text-foreground">Neon:</strong> the database that stores your data.</li>
              <li><strong className="text-foreground">Resend:</strong> sending email, and only to people who opted in.</li>
              <li><strong className="text-foreground">Your browser maker&apos;s push service (for example Google on Android):</strong> delivering encrypted notifications, only if you turned them on for that device.</li>
            </ul>
          </section>

          <section className="space-y-2 border-t pt-5">
            <h2 className="text-h3">6. Children</h2>
            <p className="text-muted-foreground">GoodLoop accounts are for people aged 18 or older. We ask your date of birth at signup and do not create accounts for under-18s. We never track or target children.</p>
          </section>

          <section className="space-y-2 border-t pt-5">
            <h2 className="text-h3">7. Security and breaches</h2>
            <p className="text-muted-foreground">Passwords are hashed, traffic is encrypted, login is rate limited and access is role-checked on the server. If a breach affects you we will tell you and the Data Protection Board of India.</p>
          </section>

          <section className="space-y-2 border-t pt-5" id="contact">
            <h2 className="text-h3">8. Contact and Grievance Officer</h2>
            <p className="text-muted-foreground">{officer.name}<br />Email: {officer.email}<br />{officer.address}</p>
            <p>
              Or use the <Link href="/grievance" className="text-primary underline">grievance form</Link>. See also our <Link href="/terms" className="text-primary underline">Terms</Link>.
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
