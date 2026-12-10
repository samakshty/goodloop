// Shared building blocks for signed-in pages (me, organiser, admin, feed, notifications).
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Table styling tokens: wrap in TableWrap, apply to <table>/<thead>/<th>/<td>/<tr>. */
export const tableStyles = {
  table: "w-full min-w-[34rem] text-left text-sm",
  thead: "border-b bg-secondary/70 text-xs uppercase tracking-wide text-muted-foreground",
  th: "px-4 py-3 font-semibold",
  tr: "border-t align-top transition-colors hover:bg-accent/40",
  td: "px-4 py-3",
} as const;

/** Scrollable table container; focusable so keyboard users can scroll it. */
export function TableWrap({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn("overflow-x-auto rounded-2xl border bg-card shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title, description, eyebrow, back, actions, className,
}: {
  title: React.ReactNode; description?: React.ReactNode; eyebrow?: string;
  back?: { href: string; label: string }; actions?: React.ReactNode; className?: string;
}) {
  return (
    <header className={cn("space-y-3", className)}>
      {back && (
        <Link href={back.href} className="inline-flex min-h-8 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          {eyebrow && <p className="text-eyebrow">{eyebrow}</p>}
          <h1 className="text-h2 break-words">{title}</h1>
          {description && <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

const TONES = {
  default: "bg-card",
  primary: "bg-accent",
  peacock: "bg-peacock/10",
  leaf: "bg-leaf/10",
  warning: "border-warning/40 bg-warning/10",
} as const;
const ICON_TONES = {
  default: "bg-secondary text-foreground",
  primary: "bg-primary/15 text-primary",
  peacock: "bg-peacock/15 text-peacock",
  leaf: "bg-leaf/15 text-leaf",
  warning: "bg-warning/15 text-warning",
} as const;

/** Stat tile: icon chip, serif number, label and optional hint. */
export function StatTile({
  label, value, hint, icon, tone = "default", className,
}: {
  label: string; value: React.ReactNode; hint?: string; icon?: React.ReactNode;
  tone?: keyof typeof TONES; className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border p-4 shadow-soft sm:p-5", TONES[tone], className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {icon && (
          <span aria-hidden className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg [&>svg]:h-4 [&>svg]:w-4", ICON_TONES[tone])}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 font-heading text-3xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

type Variant = React.ComponentProps<typeof Badge>["variant"];
const STATUS_VARIANT: Record<string, Variant> = {
  PUBLISHED: "success", VERIFIED: "success", APPROVED: "success", ACTIVE: "success", RESOLVED: "success",
  PENDING: "warning", OPEN: "warning", DRAFT: "secondary", NONE: "secondary", USER: "secondary",
  REJECTED: "destructive", CANCELLED: "destructive", SUSPENDED: "destructive", BANNED: "destructive",
  ORGANISER: "info", ADMIN: "default",
};

/** Status badge mapped to token variants. The text label is always shown (never colour alone). */
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge variant={STATUS_VARIANT[status] ?? "secondary"}>{label ?? status}</Badge>;
}
