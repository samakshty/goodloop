"use client";

import Link from "next/link";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OrganiserError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center" role="alert">
      <h1 className="text-h2">Could not load organiser page</h1>
      <p className="mt-2 text-sm text-muted-foreground">Something went wrong on our end. Try again or return to the dashboard.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={reset}>
          <RotateCw aria-hidden className="h-4 w-4" /> Try again
        </Button>
        <Button variant="outline" asChild>
          <Link href="/organiser">Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
