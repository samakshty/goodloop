import { HandHeart, Search, Sparkles, type LucideIcon } from "lucide-react";
import { OrnamentDivider, SectionHeading } from "@/components/brand";
import { Reveal } from "./Reveal";

const steps: { icon: LucideIcon; title: string; text: string; tone: string }[] = [
  { icon: Search, title: "Find", text: "Filter by cause, date and place to see what is happening in your area this week.", tone: "bg-peacock text-white" },
  { icon: HandHeart, title: "Say yes", text: "Register in a minute. Organisers see who is coming, so nobody is left guessing.", tone: "bg-primary text-primary-foreground" },
  { icon: Sparkles, title: "Show up", text: "Turn up, help out, and watch your hours add up alongside your neighbours'.", tone: "bg-indigo text-white" },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-h" className="bg-secondary/50 py-16 sm:py-20">
      <div className="container">
        <Reveal>
          <SectionHeading align="center" eyebrow="How it works" title={<span id="how-h">Three small steps to a good day.</span>} />
        </Reveal>
        <ol className="relative mt-12 grid gap-5 md:grid-cols-3">
          <div aria-hidden className="absolute left-[16.7%] right-[16.7%] top-9 hidden border-t-2 border-dashed border-primary/30 md:block" />
          {steps.map((s, i) => (
            <li key={s.title}>
              <Reveal delay={i * 120} className="h-full">
                <div className="card-elevated relative h-full p-6 pt-8 text-center">
                  <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl shadow-glow ${s.tone}`}>
                    <s.icon aria-hidden className="h-6 w-6" />
                  </span>
                  <p className="mt-4 text-eyebrow">Step {i + 1}</p>
                  <h3 className="mt-1 text-h3">{s.title}</h3>
                  <p className="mt-2 text-muted-foreground">{s.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
        <OrnamentDivider className="mx-auto mt-12 max-w-xs" />
        <p className="mt-6 text-center text-muted-foreground">
          Organising something? Create a free page for your event or NGO, get verified, and invite your community.
        </p>
      </div>
    </section>
  );
}
