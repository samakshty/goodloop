import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Compass, LockKeyhole, Users } from "lucide-react";
import { OrnamentDivider, PatternBackdrop, SectionHeading } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About GoodLoop",
  description: "How GoodLoop connects local volunteers, community groups, and verified NGOs across India.",
  alternates: { canonical: "/about" },
};

const pillars = [
  {
    icon: Compass,
    title: "Local and practical",
    text: "Every listing states the exact time, street address, cause, and remaining spots so you can decide in seconds.",
  },
  {
    icon: BadgeCheck,
    title: "Verified organisers",
    text: "Platform admins review organiser accounts and organisations before their listings appear in public discovery.",
  },
  {
    icon: Users,
    title: "Built for groups too",
    text: "NGOs, college clubs, and resident groups can manage members, run collection drives, record volunteer hours, and coordinate in chat.",
  },
  {
    icon: LockKeyhole,
    title: "Respects your data",
    text: "Designed around India's Digital Personal Data Protection Act, 2023—export or delete your account data anytime.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-12">
      <header className="relative overflow-hidden rounded-3xl border bg-gradient-warm px-6 py-10 shadow-soft sm:px-10 sm:py-14">
        <PatternBackdrop pattern="jaali" />
        <SectionHeading
          as="h1"
          eyebrow="About GoodLoop"
          title="Volunteering, made simple for neighbourhoods."
          hindi="सेवा · मिलकर"
          description="GoodLoop helps volunteers find trustworthy local drives—blood camps, food distribution, teaching, clean-ups, and animal care—without noisy feeds or guesswork."
        />
        <div className="mt-8 flex flex-wrap gap-3">
          <Button variant="warm" asChild>
            <Link href="/events">
              Browse events <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/orgs">Explore organisations</Link>
          </Button>
        </div>
      </header>

      <section aria-labelledby="pillars-heading" className="space-y-6">
        <h2 id="pillars-heading" className="text-h2">
          How we think about community work
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {pillars.map(({ icon: Icon, title, text }) => (
            <Card key={title} variant="elevated">
              <CardHeader className="pb-2">
                <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon aria-hidden className="h-5 w-5" />
                </span>
                <CardTitle as="h3" className="text-lg">
                  {title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <OrnamentDivider className="mx-auto max-w-xs" />

      <section aria-labelledby="trust-links" className="card-warm flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-1">
          <h2 id="trust-links" className="text-h3">
            Privacy, terms &amp; grievance redressal
          </h2>
          <p className="text-sm text-muted-foreground">
            Read how your data is handled or reach our Grievance Officer without needing an account.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/privacy">Privacy policy</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/terms">Terms</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/grievance">Grievance officer</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
