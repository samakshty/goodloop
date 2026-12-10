import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl space-y-4" role="status" aria-busy="true" aria-label="Loading chat">
      <Skeleton className="h-8 w-56" />
      <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-soft">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className={i % 2 ? "ml-auto h-12 w-2/3 rounded-2xl" : "h-12 w-1/2 rounded-2xl"} />
        ))}
      </div>
    </div>
  );
}
