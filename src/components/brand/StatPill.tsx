import { cn } from "@/lib/utils";

/** Impact stat: big gradient number + label. `pill` renders a compact inline variant. */
export function StatPill({
  value, label, icon, pill = false, className,
}: { value: React.ReactNode; label: string; icon?: React.ReactNode; pill?: boolean; className?: string }) {
  if (pill) {
    return (
      <span className={cn("inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-sm shadow-soft", className)}>
        {icon && <span aria-hidden className="text-primary">{icon}</span>}
        <strong className="font-heading text-base font-semibold tabular-nums">{value}</strong>
        <span className="text-muted-foreground">{label}</span>
      </span>
    );
  }
  return (
    <div className={cn("text-center", className)}>
      <div className="impact-number">{value}</div>
      <div className="impact-label">{label}</div>
    </div>
  );
}
