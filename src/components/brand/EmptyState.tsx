import { cn } from "@/lib/utils";

/** Small lotus-and-dots illustration, inline SVG (no assets). */
export function EmptyIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 100" aria-hidden className={cn("h-24 w-28", className)} fill="none">
      <circle cx="60" cy="52" r="40" fill="hsl(var(--accent))" />
      <g fill="hsl(var(--primary) / .35)">
        <circle cx="14" cy="20" r="2" /><circle cx="106" cy="24" r="2" /><circle cx="20" cy="86" r="2" /><circle cx="100" cy="82" r="2" />
      </g>
      <path d="M60 30c8 8 10 20 0 34-10-14-8-26 0-34z" fill="hsl(var(--primary))" />
      <path d="M60 64C46 62 36 52 36 40c12 0 22 8 24 24zM60 64c14-2 24-12 24-24-12 0-22 8-24 24z" fill="hsl(var(--saffron))" fillOpacity=".75" />
      <path d="M40 70h40" stroke="hsl(var(--peacock))" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyState({
  title, description, hindi, action, illustration, className,
}: {
  title: string; description?: React.ReactNode; hindi?: string; action?: React.ReactNode;
  illustration?: React.ReactNode; className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-2xl border border-dashed bg-card/60 px-6 py-12 text-center", className)}>
      {illustration ?? <EmptyIllustration />}
      <h3 className="mt-4 text-h3">{title}</h3>
      {hindi && <p lang="hi" className="mt-1 text-sm text-saffron">{hindi}</p>}
      {description && <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
