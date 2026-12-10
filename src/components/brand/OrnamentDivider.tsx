import { cn } from "@/lib/utils";

/** Section divider: hairlines with a small marigold diamond. Decorative. */
export function OrnamentDivider({ className }: { className?: string }) {
  return (
    <div role="presentation" aria-hidden className={cn("divider-ornament", className)}>
      <svg width="18" height="18" viewBox="0 0 18 18"><path d="M9 1l8 8-8 8-8-8z" fill="hsl(var(--marigold))" /><circle cx="9" cy="9" r="2" fill="hsl(var(--background))" /></svg>
    </div>
  );
}
