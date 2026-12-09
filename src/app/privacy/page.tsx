import Link from "next/link";
import { JOIN_DISCLOSURE } from "@/features/privacy/rules";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Privacy</h1>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">What we store</h2>
        <p className="text-sm">Your name, email, a hashed password, the events you register for, the organisations you join, and the messages you send in organisation chats.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">Who can see it</h2>
        <p className="text-sm">{JOIN_DISCLOSURE}</p>
        <p className="text-sm">Event organisers see the name and email of people registered for their events. Chat is visible to members of that organisation, and platform admins can read it when handling a report.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">Your choices</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Hide yourself from an organisation&apos;s member list.</li>
          <li>Download all your data as JSON.</li>
          <li>Delete your account: memberships and registrations are removed and your chat messages are anonymised.</li>
        </ul>
        <p className="text-sm">Manage all of this in <Link href="/me/privacy" className="underline">your privacy settings</Link>.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">Moderation</h2>
        <p className="text-sm">Admin and moderator actions such as removals, bans and suspensions are recorded in an audit log.</p>
      </section>
    </div>
  );
}
