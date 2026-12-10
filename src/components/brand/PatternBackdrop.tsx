import { cn } from "@/lib/utils";

/** Decorative motif layer. Place inside a `relative` parent; content stays above. Use once per page. */
export function PatternBackdrop({
  pattern = "dots", fade = true, className,
}: { pattern?: "dots" | "jaali" | "mandala"; fade?: boolean; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 -z-10", `pattern-${pattern}`, fade && "pattern-fade", className)}
    />
  );
}
