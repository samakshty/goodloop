import { LogoMark } from "@/components/Logo";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-8" role="status" aria-busy="true">
      <span className="sr-only">Loading</span>
      <div className="flex items-center gap-3" aria-hidden>
        <LogoMark className="h-9 w-9 motion-safe:animate-pulse" />
        <Skeleton className="h-8 w-56" />
      </div>
      <Skeleton className="h-4 w-80 max-w-full" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-44 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
