"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { badgeLabel } from "./logic";

export type BellItem = { id: string; title: string; href: string | null; read: boolean };

export function NotificationBell({ unread, items }: { unread: number; items: BellItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen((o) => {
        if (o) btnRef.current?.focus(); // give focus back to the trigger
        return false;
      });
    };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    // On phones the panel is anchored to the header (not the 40px button) so it can never run off-screen.
    <div className="sm:relative" ref={ref}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? "notification-panel" : undefined}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative flex h-11 w-11 items-center justify-center rounded-xl border bg-card/80 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Bell aria-hidden className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold tabular-nums text-primary-foreground">
            {badgeLabel(unread)}
          </span>
        )}
      </button>
      {open && (
        <div
          id="notification-panel"
          role="region"
          aria-label="Recent notifications"
          className="absolute inset-x-4 top-full z-50 mt-2 rounded-2xl border bg-card p-2 shadow-lift animate-in-up sm:inset-x-auto sm:right-0 sm:w-80"
        >
          {items.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">No notifications yet.</p>
          ) : (
            <ul>
              {items.map((n) => (
                <li key={n.id}>
                  <Link
                    href={n.href ?? "/notifications"}
                    className={cn("block rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-accent", !n.read && "font-medium")}
                  >
                    {!n.read && <span className="sr-only">Unread: </span>}
                    {!n.read && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-primary align-middle" aria-hidden />}
                    {n.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-1 border-t pt-1">
            <Link href="/notifications" className="block rounded-xl px-3 py-2.5 text-center text-sm font-medium text-primary hover:bg-accent">
              View all
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
