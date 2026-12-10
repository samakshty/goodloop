import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center sm:py-24">
      <div className="relative">
        <svg viewBox="0 0 200 120" aria-hidden className="h-32 w-52">
          <path d="M10 100c40-60 70 20 110-30s60-30 70-10" className="fill-none stroke-primary/50" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
          <circle cx="190" cy="60" r="7" className="fill-primary/60" />
          <circle cx="10" cy="100" r="6" className="fill-peacock" />
        </svg>
        <LogoMark className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 shadow-glow motion-safe:animate-float" />
      </div>
      <p className="text-eyebrow mt-6">Error 404</p>
      <h1 className="mt-2 text-h1">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-muted-foreground">The link may be old or mistyped. Let&apos;s get you back to something good.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button variant="warm" asChild><Link href="/events">Browse events</Link></Button>
        <Button variant="outline" asChild><Link href="/orgs">Organisations</Link></Button>
        <Button variant="ghost" asChild><Link href="/">Go home</Link></Button>
      </div>
    </div>
  );
}
