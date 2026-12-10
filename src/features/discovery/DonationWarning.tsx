// OWNER: Anousha. Safety notice shown wherever people may be asked for money.
import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export function DonationWarning({ className }: { className?: string }) {
  return (
    <p role="note" className={cn("flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground", className)}>
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>Please verify all details before making any monetary donations. GoodLoop is not responsible for any donations made.</span>
    </p>
  );
}
