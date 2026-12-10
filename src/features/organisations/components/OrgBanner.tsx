import { cn } from "@/lib/utils";
import { bannerGradient } from "../cause-theme";

const JAALI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' fill='none' stroke='%23ffffff' stroke-opacity='.22' stroke-width='1'%3E%3Cpath d='M20 0l20 20-20 20L0 20z'/%3E%3Cpath d='M20 10l10 10-10 10-10-10z'/%3E%3C/svg%3E\")";

/** Decorative cause-coloured banner with a jaali lattice. Carries no text, so contrast is not a concern. */
export function OrgBanner({ causes, className }: { causes: string[]; className?: string }) {
  return (
    <div aria-hidden className={cn("relative overflow-hidden", className)} style={{ backgroundImage: bannerGradient(causes) }}>
      <div className="absolute inset-0" style={{ backgroundImage: JAALI, backgroundSize: "40px 40px" }} />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/15 to-transparent" />
    </div>
  );
}
