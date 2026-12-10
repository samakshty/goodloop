// Plain SVG/CSS charts for the org analytics page. No dependencies; each chart has a text/table alternative.
import { cn } from "@/lib/utils";

export function StatTile({
  label,
  value,
  icon,
  tone = "primary",
  hint,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "primary" | "peacock" | "leaf" | "indigo";
  hint?: string;
}) {
  const tones = {
    primary: "bg-primary/10 text-primary",
    peacock: "bg-peacock/10 text-peacock",
    leaf: "bg-leaf/10 text-leaf",
    indigo: "bg-indigo/10 text-indigo",
  } as const;
  return (
    <div className="card-elevated flex items-start gap-4 p-5">
      {icon && <span aria-hidden className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", tones[tone])}>{icon}</span>}
      <div className="min-w-0">
        <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
        <dd className="font-heading text-3xl font-semibold tabular-nums leading-tight">{value}</dd>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

/** Cumulative area chart. Gridlines at 0, half and max; first/middle/last week labelled; full data in a hidden table. */
export function GrowthChart({ data }: { data: { week: string; total: number }[] }) {
  if (data.length === 0) return <p className="text-sm text-muted-foreground">No data in this range.</p>;
  const W = 640, H = 220, L = 36, R = 12, T = 12, B = 28;
  const max = Math.max(1, ...data.map((d) => d.total));
  const x = (i: number) => (data.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (data.length - 1));
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d.total).toFixed(1)}`).join(" ");
  const area = `${line} L${x(data.length - 1).toFixed(1)} ${H - B} L${x(0).toFixed(1)} ${H - B} Z`;
  const ticks = max <= 1 ? [0, 1] : [0, Math.round(max / 2), max];
  const labelIdx = [...new Set([0, Math.floor((data.length - 1) / 2), data.length - 1])];
  const first = data[0], last = data[data.length - 1];
  const ariaLabel =
    data.length === 1
      ? `Member count: ${first.total} in ${first.week}`
      : `Member growth from ${first.total} in ${first.week} to ${last.total} in ${last.week}`;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <defs>
          <linearGradient id="growth-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="hsl(var(--primary))" stopOpacity="0.28" />
            <stop offset="1" stopColor="hsl(var(--primary))" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="hsl(var(--border))" strokeDasharray={t === 0 ? undefined : "3 4"} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="hsl(var(--muted-foreground))">{Math.round(t)}</text>
          </g>
        ))}
        <path d={area} fill="url(#growth-fill)" />
        <path d={line} fill="none" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {data.length <= 26 && data.map((d, i) => (
          <circle key={d.week} cx={x(i)} cy={y(d.total)} r="3.5" fill="hsl(var(--card))" stroke="hsl(var(--primary))" strokeWidth="2">
            <title>{`${d.week}: ${d.total} members`}</title>
          </circle>
        ))}
        {labelIdx.map((i) => (
          <text key={i} x={x(i)} y={H - 8} fontSize="11" fill="hsl(var(--muted-foreground))" textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}>{data[i].week}</text>
        ))}
      </svg>
      <figcaption className="sr-only">
        <table>
          <caption>Members per week</caption>
          <thead><tr><th>Week</th><th>Members</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.week}><td>{d.week}</td><td>{d.total}</td></tr>)}</tbody>
        </table>
      </figcaption>
    </figure>
  );
}

/** Horizontal bars: total width = registrations (relative), leaf fill = share who attended. */
export function RegistrationBars({ events }: { events: { id: string; title: string; registrations: number; rate: number | null }[] }) {
  const max = Math.max(1, ...events.map((e) => e.registrations));
  return (
    <div>
      <ul className="space-y-4">
        {events.map((e) => (
          <li key={e.id} className="space-y-1.5 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="min-w-0 truncate font-medium">{e.title}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {e.registrations} registered · {e.rate === null ? "attendance not recorded" : `${e.rate}% attended`}
              </span>
            </div>
            <div className="h-3.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full overflow-hidden rounded-full bg-primary/25" style={{ width: `${(e.registrations / max) * 100}%` }}>
                <div className="h-full rounded-full bg-leaf" style={{ width: `${e.rate ?? 0}%` }} />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground" aria-hidden>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-primary/25" /> Registered</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-leaf" /> Attended</span>
      </p>
    </div>
  );
}
