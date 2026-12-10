import { cn } from "@/lib/utils";

/**
 * Hero illustration: a neighbourhood at sunrise with a ring of neighbours joined hand to hand.
 * Pure inline SVG (no images, no deps). Colours come from the theme tokens so it follows dark mode.
 */
const PEOPLE = [
  { x: 92, h: 0.92, body: "fill-peacock", head: "fill-terracotta/80" },
  { x: 148, h: 1.02, body: "fill-terracotta", head: "fill-indigo/80" },
  { x: 204, h: 0.9, body: "fill-indigo", head: "fill-terracotta/80" },
  { x: 260, h: 1.08, body: "fill-leaf", head: "fill-terracotta/70" },
  { x: 316, h: 0.94, body: "fill-rose", head: "fill-indigo/80" },
  { x: 372, h: 1.0, body: "fill-saffron", head: "fill-terracotta/80" },
  { x: 428, h: 0.88, body: "fill-peacock", head: "fill-terracotta/70" },
];

export function HeroArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 520 460"
      role="img"
      aria-label="Illustration of neighbours of different ages standing together in a ring, with homes, a school and trees behind them at sunrise"
      className={cn("h-auto w-full", className)}
    >
      <defs>
        <radialGradient id="ha-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="hsl(41 96% 62%)" />
          <stop offset="1" stopColor="hsl(30 95% 52%)" />
        </radialGradient>
        <linearGradient id="ha-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="hsl(var(--leaf))" stopOpacity="0.28" />
          <stop offset="1" stopColor="hsl(var(--leaf))" stopOpacity="0.08" />
        </linearGradient>
      </defs>

      {/* sun and loop rings */}
      <circle cx="260" cy="190" r="168" className="fill-marigold/15" />
      <circle cx="260" cy="190" r="132" className="fill-marigold/20" />
      <circle cx="260" cy="190" r="96" fill="url(#ha-sun)" />
      <circle cx="260" cy="190" r="184" className="fill-none stroke-primary/40" strokeWidth="1.5" strokeDasharray="2 9" strokeLinecap="round" />
      <path d="M92 150a184 184 0 0 1 120-110" className="fill-none stroke-primary/55" strokeWidth="3" strokeLinecap="round" />
      <path d="M206 30l10 10-13 4" className="fill-none stroke-primary/55" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

      {/* skyline: flats, a house, a school with a flag, trees */}
      <g>
        <rect x="40" y="226" width="64" height="130" rx="6" className="fill-indigo/25" />
        <rect x="108" y="262" width="56" height="94" rx="6" className="fill-terracotta/30" />
        <path d="M104 262l32-26 32 26z" className="fill-terracotta/45" />
        <rect x="352" y="236" width="70" height="120" rx="6" className="fill-peacock/25" />
        <rect x="422" y="272" width="58" height="84" rx="6" className="fill-indigo/20" />
        <rect x="196" y="250" width="128" height="106" rx="8" className="fill-card" />
        <path d="M190 252l70-38 70 38z" className="fill-primary/70" />
        <rect x="257" y="188" width="2.5" height="28" className="fill-foreground/50" />
        <path d="M259.5 188l22 7-22 7z" className="fill-peacock" />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={214 + i * 36} y="270" width="22" height="26" rx="11" className="fill-marigold/55" />
        ))}
        <rect x="246" y="316" width="28" height="40" rx="14" className="fill-primary/55" />
        {[0, 1, 2, 3].flatMap((r) =>
          [0, 1].map((c) => <rect key={`a${r}${c}`} x={54 + c * 26} y={242 + r * 28} width="14" height="16" rx="3" className="fill-marigold/60" />),
        )}
        {[0, 1, 2].flatMap((r) =>
          [0, 1].map((c) => <rect key={`b${r}${c}`} x={364 + c * 28} y={252 + r * 30} width="15" height="17" rx="3" className="fill-marigold/55" />),
        )}
        <rect x="19" y="318" width="5" height="38" rx="2" className="fill-terracotta/60" />
        <circle cx="21" cy="304" r="22" className="fill-leaf/55" />
        <circle cx="34" cy="318" r="14" className="fill-leaf/40" />
        <rect x="496" y="312" width="5" height="44" rx="2" className="fill-terracotta/60" />
        <circle cx="498" cy="298" r="24" className="fill-leaf/55" />
        <circle cx="484" cy="314" r="14" className="fill-leaf/40" />
      </g>

      {/* ground */}
      <path d="M0 352c80-14 160-18 260-18s180 4 260 18v108H0z" fill="url(#ha-ground)" />
      <path d="M0 352c80-14 160-18 260-18s180 4 260 18" className="fill-none stroke-leaf/40" strokeWidth="2" />

      {/* the ring: hands joined */}
      <path d="M92 372Q260 336 428 372" className="fill-none stroke-foreground/35" strokeWidth="5" strokeLinecap="round" />
      {PEOPLE.map((p, i) => {
        const y = 372 + (Math.abs(p.x - 260) / 168) * 18;
        return (
          <g key={p.x} transform={`translate(${p.x} ${y - 8}) scale(${p.h})`}>
            <path d="M-17 0c0-30 8-46 17-46s17 16 17 46z" className={p.body} />
            <circle cx="0" cy="-62" r="14" className={p.head} />
            {i % 3 === 0 && <path d="M-14 -66c2-14 26-14 28 0-8-6-20-6-28 0z" className="fill-foreground/70" />}
            {i % 3 === 1 && <circle cx="0" cy="-77" r="5" className="fill-foreground/70" />}
            {i % 3 === 2 && <path d="M-14 -62c0-18 28-18 28 0-10-8-18-8-28 0z" className="fill-foreground/70" />}
          </g>
        );
      })}

      {[
        [150, 300, 0.9],
        [372, 290, 0.7],
        [262, 128, 0.55],
      ].map(([x, y, s], i) => (
        <path key={i} transform={`translate(${x} ${y}) scale(${s})`} d="M0 10s-12-7-12-15a6 6 0 0 1 12-4 6 6 0 0 1 12 4c0 8-12 15-12 15z" className="fill-rose/70" />
      ))}
    </svg>
  );
}
