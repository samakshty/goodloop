import Link from "next/link";
import { ArrowRight, BadgeCheck, IndianRupee, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PatternBackdrop } from "@/components/brand";
import { HeroArt } from "./HeroArt";

const points = [
  { icon: IndianRupee, text: "Free for volunteers" },
  { icon: BadgeCheck, text: "Verified organisations" },
  { icon: Smartphone, text: "Made for any phone" },
];

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-gradient-warm">
      <PatternBackdrop pattern="mandala" className="opacity-70 [background-size:72px]" />
      <div className="container grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-24">
        <div className="stagger">
          <p className="text-eyebrow">Volunteering across India</p>
          <h1 className="mt-4 text-display">
            Good happens{" "}
            <span lang="hi" className="text-gradient-saffron whitespace-nowrap">मिलकर</span>,
            <br className="hidden sm:block" /> one neighbourhood at a time.
          </h1>
          <p className="text-lead mt-5 max-w-xl">
            <span lang="hi">मिलकर</span> means &ldquo;together&rdquo;. GoodLoop helps you find blood camps, food drives,
            classrooms and clean-ups near you, and helps the people running them find you.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button variant="warm" size="lg" className="group" asChild>
              <Link href="/events">
                Find something near you
                <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/signup?as=organiser">I run a drive or NGO</Link>
            </Button>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon aria-hidden className="h-4 w-4 text-peacock" /> {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <HeroArt className="drop-shadow-sm" />
          {/* illustrative chips, hidden from assistive tech */}
          <div aria-hidden className="absolute left-0 top-6 hidden animate-float rounded-2xl border bg-card/95 px-3.5 py-2.5 shadow-lift sm:block [animation-duration:8s]">
            <Badge variant="cause-blood">Blood camp</Badge>
            <p className="mt-1.5 text-xs text-muted-foreground">Sat, 9:00 am · Community hall</p>
          </div>
          <div aria-hidden className="absolute bottom-24 right-0 hidden animate-float rounded-2xl border bg-card/95 px-3.5 py-2.5 shadow-lift sm:block [animation-delay:1.5s] [animation-duration:9s]">
            <Badge variant="cause-education">Teaching</Badge>
            <p className="mt-1.5 text-xs text-muted-foreground">Neighbours are signing up</p>
          </div>
        </div>
      </div>
    </section>
  );
}
