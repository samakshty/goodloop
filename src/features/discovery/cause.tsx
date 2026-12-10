// OWNER: Anousha. One colour + icon per cause, reused on cards and the detail page.
// Colours come from the design-system `--cause-*` tokens (full class names are listed so Tailwind can see them).
import { Leaf, GraduationCap, HeartPulse, Users, PawPrint, Sparkles, type LucideIcon } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { Cause } from "@/features/events/types";
import { cn } from "@/lib/utils";

type CauseMeta = {
  label: string;
  icon: LucideIcon;
  badge: NonNullable<BadgeProps["variant"]>;
  /** Tinted header background (gradient wash of the cause colour). */
  tile: string;
  /** Text colour of the cause (AA on cream and on its own 12% tint). */
  text: string;
  /** Solid colour for map pins / accents. */
  dot: string;
};

export const CAUSE_META: Record<Cause, CauseMeta> = {
  ENVIRONMENT: { label: "Environment", icon: Leaf, badge: "cause-environment", tile: "from-cause-environment/25 via-cause-environment/10 to-card", text: "text-cause-environment", dot: "hsl(var(--cause-environment))" },
  EDUCATION: { label: "Education", icon: GraduationCap, badge: "cause-education", tile: "from-cause-education/25 via-cause-education/10 to-card", text: "text-cause-education", dot: "hsl(var(--cause-education))" },
  HEALTH: { label: "Health", icon: HeartPulse, badge: "cause-health", tile: "from-cause-health/25 via-cause-health/10 to-card", text: "text-cause-health", dot: "hsl(var(--cause-health))" },
  COMMUNITY: { label: "Community", icon: Users, badge: "cause-community", tile: "from-cause-community/25 via-cause-community/10 to-card", text: "text-cause-community", dot: "hsl(var(--cause-community))" },
  ANIMALS: { label: "Animals", icon: PawPrint, badge: "cause-animals", tile: "from-cause-animals/25 via-cause-animals/10 to-card", text: "text-cause-animals", dot: "hsl(var(--cause-animals))" },
  OTHER: { label: "Other", icon: Sparkles, badge: "default", tile: "from-primary/20 via-accent/60 to-card", text: "text-primary", dot: "hsl(var(--primary))" },
};

export const causeLabel = (cause: Cause) => CAUSE_META[cause].label;

export function CauseBadge({ cause, className }: { cause: Cause; className?: string }) {
  const { label, icon: Icon, badge } = CAUSE_META[cause];
  return (
    <Badge variant={badge} className={cn("gap-1.5 px-3", className)}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {label}
    </Badge>
  );
}

/** Cause-tinted header "image": gradient wash, jaali pattern, concentric rings and a large cause icon. No assets. */
export function CauseTile({ cause, className, size = "md" }: { cause: Cause; className?: string; size?: "md" | "lg" }) {
  const { icon: Icon, tile, text } = CAUSE_META[cause];
  return (
    <div aria-hidden className={cn("relative isolate flex items-center justify-center overflow-hidden bg-gradient-to-br", tile, text, className)}>
      <div className="pattern-jaali pattern-fade absolute inset-0 -z-10 opacity-80" />
      <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-10 h-full w-full" fill="none">
        <g stroke="currentColor" strokeOpacity=".14" strokeWidth="1.2">
          <circle cx="160" cy="20" r="34" />
          <circle cx="160" cy="20" r="54" />
          <circle cx="160" cy="20" r="76" />
          <circle cx="24" cy="108" r="22" />
          <circle cx="24" cy="108" r="40" />
        </g>
        <g fill="currentColor" fillOpacity=".18">
          <circle cx="40" cy="24" r="2.5" />
          <circle cx="92" cy="14" r="1.8" />
          <circle cx="176" cy="96" r="2.5" />
          <circle cx="120" cy="106" r="1.8" />
        </g>
      </svg>
      <span
        className={cn(
          "flex items-center justify-center rounded-full bg-card/85 shadow-soft ring-4 ring-card/50",
          size === "lg" ? "h-20 w-20 sm:h-24 sm:w-24" : "h-14 w-14",
        )}
      >
        <Icon className={size === "lg" ? "h-9 w-9 sm:h-11 sm:w-11" : "h-7 w-7"} strokeWidth={1.6} />
      </span>
    </div>
  );
}
