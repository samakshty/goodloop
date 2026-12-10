"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type Tab = { href: string; label: string; badge?: number };

/** Section links for the manage area. Plain links (not ARIA tabs) with aria-current on the open page. */
export function ManageTabs({ links }: { links: Tab[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Manage organisation" className="-mx-1 flex gap-1 overflow-x-auto border-b px-1 pb-2 text-sm" >
      {links.map((l) => {
        const active = pathname === l.href || pathname.startsWith(l.href + "/");
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center rounded-full px-4 py-1.5 font-semibold transition-colors",
              active ? "bg-primary text-primary-foreground shadow-soft" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {l.label}
            {l.badge ? (
              <span className="ml-1.5 rounded-full bg-destructive px-1.5 py-0.5 text-xs text-destructive-foreground">
                {l.badge}
                <span className="sr-only"> pending</span>
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
