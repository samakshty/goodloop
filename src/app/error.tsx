"use client";

import Link from "next/link";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center sm:py-24" role="alert">
      <svg viewBox="0 0 96 96" aria-hidden className="h-24 w-24">
        <circle cx="48" cy="48" r="44" className="fill-destructive/10" />
        <path d="M48 24v30" className="stroke-destructive" strokeWidth="6" strokeLinecap="round" />
        <circle cx="48" cy="68" r="4.5" className="fill-destructive" />
      </svg>
      <h1 className="mt-6 text-h1">Something went wrong</h1>
      <p className="mt-3 text-muted-foreground">That was on us, not you. Please try again, or head back home.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button onClick={reset}><RotateCw aria-hidden className="h-4 w-4" /> Try again</Button>
        <Button variant="outline" asChild><Link href="/">Go home</Link></Button>
      </div>
    </div>
  );
}
