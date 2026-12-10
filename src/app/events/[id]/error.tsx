"use client";
// OWNER: Anousha. Error state for /events/[id].
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/brand";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert">
      <EmptyState
        title="Something went wrong loading this opportunity."
        description="Please try again in a moment."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={reset}>Try again</Button>
            <Button asChild variant="outline">
              <Link href="/events">Back to events</Link>
            </Button>
          </div>
        }
      />
    </div>
  );
}
