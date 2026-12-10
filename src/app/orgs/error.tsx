"use client";

import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="card-elevated flex flex-col items-center p-10 text-center">
      <TriangleAlert className="mb-3 h-8 w-8 text-primary" aria-hidden />
      <p className="font-medium">Something went wrong loading organisations.</p>
      <p className="mt-1 text-sm text-muted-foreground">Please try again in a moment.</p>
      <div className="mt-4 flex gap-2">
        <Button variant="warm" onClick={reset}>Try again</Button>
        <Button asChild variant="outline"><Link href="/orgs">All organisations</Link></Button>
      </div>
    </div>
  );
}
