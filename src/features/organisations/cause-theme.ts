// Maps an organisation's cause (DB enum, upper case) onto the brand cause palette (lower case tokens).
import type { Cause as BrandCause } from "@/components/brand/causes";

const MAP: Record<string, BrandCause> = {
  ENVIRONMENT: "environment",
  EDUCATION: "education",
  HEALTH: "health",
  COMMUNITY: "community",
  ANIMALS: "animals",
  OTHER: "community",
};

export function brandCause(cause: string): BrandCause {
  return MAP[cause] ?? "community";
}

/** Full class names so Tailwind can see them. Text-on-12%-tint pairs are AA-checked in the design system. */
export const AVATAR_TINT: Record<BrandCause, string> = {
  blood: "bg-cause-blood/12 text-cause-blood",
  food: "bg-cause-food/12 text-cause-food",
  clothes: "bg-cause-clothes/12 text-cause-clothes",
  education: "bg-cause-education/12 text-cause-education",
  environment: "bg-cause-environment/12 text-cause-environment",
  health: "bg-cause-health/12 text-cause-health",
  animals: "bg-cause-animals/12 text-cause-animals",
  community: "bg-cause-community/12 text-cause-community",
};

/** Decorative banner gradient built from the first two causes (falls back to saffron into terracotta). */
export function bannerGradient(causes: string[]): string {
  const [a, b] = causes.map(brandCause);
  const from = a ? `hsl(var(--cause-${a}))` : "hsl(var(--saffron))";
  const to = b && b !== a ? `hsl(var(--cause-${b}))` : a ? "hsl(var(--indigo))" : "hsl(var(--terracotta))";
  return `linear-gradient(120deg, ${from} 0%, ${to} 130%)`;
}
