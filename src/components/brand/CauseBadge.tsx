import { Badge } from "@/components/ui/badge";
import { CAUSES, type Cause } from "./causes";

/** Tinted pill for a cause. `showHindi` appends the Devanagari word. */
export function CauseBadge({
  cause, label, showEmoji = true, showHindi = false, className,
}: { cause: Cause; label?: string; showEmoji?: boolean; showHindi?: boolean; className?: string }) {
  const c = CAUSES[cause];
  return (
    <Badge variant={`cause-${cause}`} className={className}>
      {showEmoji && <span aria-hidden>{c.emoji}</span>}
      {label ?? c.label}
      {showHindi && <span lang="hi" className="opacity-80">· {c.hindi}</span>}
    </Badge>
  );
}
