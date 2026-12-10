import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export const metadata = { title: "Terms of Use" };

// Plain-language starter terms. Have counsel review before launch (see docs/DPDP_COMPLIANCE.md).
export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Terms of Use</h1>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">Using {SITE_NAME}</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>You must be 18 or older and give true information.</li>
          <li>Keep your password private. You are responsible for what happens in your account.</li>
          <li>{SITE_NAME} connects volunteers and organisers. We do not run the events and are not responsible for what organisers or other members do offline.</li>
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">Behaviour</h2>
        <p className="text-sm">No harassment, hate, spam, false listings or illegal content. Moderators and admins may remove content, mute or ban accounts, and suspend organisations. These actions are logged.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">Your data</h2>
        <p className="text-sm">How we handle your personal data is described in the <Link href="/privacy" className="underline">Privacy Policy</Link>. You can download or delete it at any time in <Link href="/me/privacy" className="underline">Privacy settings</Link>.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">Changes and disputes</h2>
        <p className="text-sm">We may update these terms and will tell you about material changes. These terms are governed by the laws of India. For privacy complaints use the <Link href="/grievance" className="underline">Grievance Officer</Link>.</p>
      </section>
    </div>
  );
}
