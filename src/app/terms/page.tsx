import Link from "next/link";
import { PageHeader } from "@/components/dashboard";
import { Card, CardContent } from "@/components/ui/card";
import { SITE_NAME } from "@/lib/site";

export const metadata = { title: "Terms of Use" };

// Plain-language starter terms. Have counsel review before launch (see docs/DPDP_COMPLIANCE.md).
export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Trust & legal"
        title="Terms of Use"
        description={`Plain-language terms for volunteering and organising on ${SITE_NAME}.`}
      />
      <Card>
        <CardContent className="space-y-6 p-5 text-sm sm:p-6">
          <section className="space-y-2">
            <h2 className="text-h3">Using {SITE_NAME}</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
              <li>You must be 18 or older and give true information.</li>
              <li>Keep your password private. You are responsible for what happens in your account.</li>
              <li>{SITE_NAME} connects volunteers and organisers. We do not run the events and are not responsible for what organisers or other members do offline.</li>
            </ul>
          </section>
          <section className="space-y-2 border-t pt-5">
            <h2 className="text-h3">Behaviour</h2>
            <p className="text-muted-foreground">No harassment, hate, spam, false listings or illegal content. Moderators and admins may remove content, mute or ban accounts, and suspend organisations. These actions are logged.</p>
          </section>
          <section className="space-y-2 border-t pt-5">
            <h2 className="text-h3">Your data</h2>
            <p className="text-muted-foreground">How we handle your personal data is described in the <Link href="/privacy" className="text-primary underline">Privacy Policy</Link>. You can download or delete it at any time in <Link href="/me/privacy" className="text-primary underline">Privacy settings</Link>.</p>
          </section>
          <section className="space-y-2 border-t pt-5">
            <h2 className="text-h3">Changes and disputes</h2>
            <p className="text-muted-foreground">We may update these terms and will tell you about material changes. These terms are governed by the laws of India. For privacy complaints use the <Link href="/grievance" className="text-primary underline">Grievance Officer</Link>.</p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
