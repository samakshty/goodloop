import Link from "next/link";
import { BookOpen, Droplet, Leaf, Shirt, Soup, Stethoscope, type LucideIcon } from "lucide-react";
import { CAUSES, SectionHeading, type Cause } from "@/components/brand";
import { Reveal } from "./Reveal";

type Tile = { cause: Cause; icon: LucideIcon; href: string; blurb: string; tint: string; text: string };

// Full class names so Tailwind can see them.
const TILES: Tile[] = [
  { cause: "blood", icon: Droplet, href: "/events?q=blood", blurb: "Camps that keep local blood banks stocked.", tint: "bg-cause-blood/12", text: "text-cause-blood" },
  { cause: "food", icon: Soup, href: "/events?q=food", blurb: "Cook, pack and serve meals with neighbours.", tint: "bg-cause-food/12", text: "text-cause-food" },
  { cause: "clothes", icon: Shirt, href: "/events?q=clothes", blurb: "Sort and hand over warm, clean clothes.", tint: "bg-cause-clothes/12", text: "text-cause-clothes" },
  { cause: "education", icon: BookOpen, href: "/events?cause=EDUCATION", blurb: "Teach, tutor or read with children.", tint: "bg-cause-education/12", text: "text-cause-education" },
  { cause: "environment", icon: Leaf, href: "/events?cause=ENVIRONMENT", blurb: "Plant trees and clean up your streets.", tint: "bg-cause-environment/12", text: "text-cause-environment" },
  { cause: "health", icon: Stethoscope, href: "/events?cause=HEALTH", blurb: "Health camps and check-ups for everyone.", tint: "bg-cause-health/12", text: "text-cause-health" },
];

export function Causes() {
  return (
    <section aria-labelledby="causes-h" className="container py-16 sm:py-20">
      <Reveal>
        <SectionHeading
          eyebrow="Pick a cause"
          title={<span id="causes-h">Whatever moves you, there is a way in.</span>}
          description="Start with something close to your heart. Every listing shows the time, place and who is organising."
        />
      </Reveal>
      <ul className="mt-10 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {TILES.map((t, i) => {
          const c = CAUSES[t.cause];
          return (
            <li key={t.cause}>
              <Reveal delay={i * 60} className="h-full">
                <Link
                  href={t.href}
                  className={`group hover-lift relative flex h-full flex-col overflow-hidden rounded-2xl border border-transparent p-5 sm:p-6 ${t.tint} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`}
                >
                  <t.icon aria-hidden strokeWidth={1.6} className={`absolute -right-3 -top-3 h-24 w-24 opacity-15 transition-transform duration-500 motion-safe:group-hover:rotate-6 motion-safe:group-hover:scale-110 ${t.text}`} />
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-card shadow-soft ${t.text}`}>
                    <t.icon aria-hidden className="h-5 w-5" />
                  </span>
                  <h3 className={`mt-4 text-lg font-semibold ${t.text}`}>{c.label}</h3>
                  <p lang="hi" className={`text-sm font-medium ${t.text}`}>{c.hindi}</p>
                  <p className="mt-2 text-sm text-foreground/80">{t.blurb}</p>
                </Link>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
