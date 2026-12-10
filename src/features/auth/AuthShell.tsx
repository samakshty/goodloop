import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { PatternBackdrop } from "@/components/brand";

/**
 * Split auth layout: warm illustrated panel (desktop only) + form column.
 * Impact lines are aspirations, not statistics.
 */
const ASPIRATIONS = [
  { big: "Every hour", small: "of kindness adds up in your neighbourhood" },
  { big: "One event", small: "can bring a whole street together" },
  { big: "Your first step", small: "might be someone's best day" },
];

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border bg-card shadow-lift lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-warm p-10 lg:flex">
        <PatternBackdrop pattern="jaali" fade={false} className="opacity-60" />
        <svg aria-hidden viewBox="0 0 400 220" className="pointer-events-none absolute -bottom-6 -right-10 w-[110%] opacity-90" fill="none">
          <circle cx="320" cy="70" r="46" className="fill-marigold/70" />
          <path d="M0 180c60-50 120-50 180-10s120 40 220-30v80H0z" className="fill-peacock/20" />
          <path d="M0 200c80-40 150-30 220 0s120 20 180-20v50H0z" className="fill-leaf/25" />
          <path d="M60 170c0-30 14-52 14-52s14 22 14 52z" className="fill-terracotta/40" />
          <path d="M110 176c0-24 10-42 10-42s10 18 10 42z" className="fill-indigo/30" />
        </svg>
        <Link href="/" className="relative w-fit rounded-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/30">
          <Logo />
        </Link>
        <div className="relative my-10">
          <p className="text-eyebrow font-semibold uppercase tracking-widest text-peacock">
            <span lang="hi">सेवा</span> · Seva
          </p>
          <h2 className="mt-3 font-heading text-h1 font-semibold leading-tight text-foreground">
            Small acts, done <span lang="hi" className="text-primary">मिलकर</span>, change a place for good.
          </h2>
          <p className="mt-3 max-w-sm text-muted-foreground">Together, we can make every neighbourhood a little kinder.</p>
        </div>
        <ul className="relative grid gap-4">
          {ASPIRATIONS.map((a) => (
            <li key={a.big} className="card-glass flex items-baseline gap-3 px-4 py-3">
              <span className="font-heading text-xl font-semibold text-primary">{a.big}</span>
              <span className="text-sm text-muted-foreground">{a.small}</span>
            </li>
          ))}
        </ul>
        <div className="h-24" aria-hidden />
      </aside>

      <div className="p-6 sm:p-10 lg:p-12">
        <Link href="/" className="mb-6 inline-block rounded-md lg:hidden"><Logo /></Link>
        <h1 className="font-heading text-h2 font-semibold">{title}</h1>
        <p className="mb-7 mt-1.5 text-muted-foreground">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
