import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Skeleton className="h-8 w-56" />
      <div className="space-y-3 rounded-xl border p-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className={i % 2 ? "ml-auto h-10 w-2/3" : "h-10 w-1/2"} />
        ))}
      </div>
    </div>
  );
}
