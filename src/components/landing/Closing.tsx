import Link from "next/link";
import { ArrowRight, GraduationCap, Home, LockKeyhole, ShieldCheck, Trash2, HeartHandshake, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/brand";
import { Reveal } from "./Reveal";

// Who it is for. Descriptions of needs, not testimonials: no invented people or quotes.
const audience: { icon: LucideIcon; who: string; text: string; tone: string }[] = [
  { icon: GraduationCap, who: "Students and first-timers", text: "Want to help but don't know where to start. Browse by cause and weekend, and go with friends.", tone: "bg-cause-education/12 text-cause-education" },
  { icon: Home, who: "Resident groups and clubs", text: "Run drives every season. Share one link, see who is coming, and stop chasing replies in chat groups.", tone: "bg-cause-environment/12 text-cause-environment" },
  { icon: HeartHandshake, who: "NGOs and trusts", text: "Need reliable hands on the day. Get a verified page and a clear list of volunteers for each event.", tone: "bg-cause-community/12 text-cause-community" },
];

export function Audience() {
  return (
    <section aria-labelledby="who-h" className="container py-16 sm:py-20">
      <Reveal>
        <SectionHeading align="center" eyebrow="Who it's for" title={<span id="who-h">Built for the people who show up.</span>} />
      </Reveal>
      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {audience.map((a, i) => (
          <li key={a.who}>
            <Reveal delay={i * 90} className="h-full">
              <div className="card-warm h-full p-6">
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${a.tone}`}><a.icon aria-hidden className="h-5 w-5" /></span>
                <h3 className="mt-4 text-h3">{a.who}</h3>
                <p className="mt-2 text-muted-foreground">{a.text}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

const trust: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: ShieldCheck, title: "Organisers are vetted", text: "Every organiser account is reviewed and approved by an admin before they can post." },
  { icon: Trash2, title: "Listings are moderated", text: "Admins can remove anything inappropriate, so the board stays useful and safe." },
  { icon: LockKeyhole, title: "Your data stays yours", text: "We collect only what is needed, and you can see or delete it any time from your privacy page." },
];

export function Trust() {
  return (
    <section aria-labelledby="trust-h" className="bg-gradient-dusk py-16 text-white sm:py-20">
      <div className="container">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/85">Built on trust</p>
          <h2 id="trust-h" className="mt-3 text-h1">Good intentions, protected.</h2>
        </Reveal>
        <ul className="mt-10 grid gap-4 md:grid-cols-3">
          {trust.map((t, i) => (
            <li key={t.title}>
              <Reveal delay={i * 100} className="h-full">
                <div className="h-full rounded-2xl border border-white/20 bg-white/10 p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15"><t.icon aria-hidden className="h-5 w-5" /></span>
                  <h3 className="mt-4 text-h3">{t.title}</h3>
                  <p className="mt-2 text-white/90">{t.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function CtaBand() {
  return (
    <section aria-labelledby="cta-h" className="container py-16 sm:py-20">
      <div className="card-warm relative overflow-hidden px-6 py-12 text-center sm:px-12 sm:py-16">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-marigold/25 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-peacock/10 blur-2xl" />
        <h2 id="cta-h" className="relative text-h1">Your neighbourhood is waiting.</h2>
        <p className="text-lead relative mx-auto mt-4 max-w-xl">
          Find your first opportunity today, or list an event and bring in the help you need. It takes about a minute.
        </p>
        <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button variant="warm" size="lg" className="group" asChild>
            <Link href="/signup">Create a free account <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
          </Button>
          <Button variant="outline" size="lg" asChild><Link href="/events">Browse events</Link></Button>
        </div>
      </div>
    </section>
  );
}
