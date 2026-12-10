"use client";
// OWNER: Anousha. Search, filter and sort bar bound to URL search params
// (q, cause, from, to, location, sort). Changing anything resets pagination.
// On mobile the secondary filters live in a bottom sheet; on lg+ they sit inline.
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { CAUSES } from "@/features/events/types";
import { causeLabel } from "./cause";

const FILTER_KEYS = ["q", "cause", "from", "to", "location", "sort"] as const;
type Key = (typeof FILTER_KEYS)[number];

export function FilterBar() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [location, setLocation] = useState(params.get("location") ?? "");
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQ(params.get("q") ?? "");
    setLocation(params.get("location") ?? "");
  }, [params]);

  const closeSheet = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => toggleRef.current?.focus());
  }, []);

  // Sheet: Escape closes, focus moves in and stays trapped on mobile, scroll locks while open.
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeSheet();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    if (window.matchMedia("(max-width: 1023px)").matches) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, closeSheet]);

  function update(changes: Partial<Record<Key, string>>) {
    const next = new URLSearchParams(params.toString());
    // Always preserve the latest typed q/location so onBlur and onChange never race each other.
    const merged: Partial<Record<Key, string>> = {
      q: q.trim(),
      location: location.trim(),
      ...changes,
    };
    for (const [key, value] of Object.entries(merged)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `/events?${qs}` : "/events");
  }

  const commitText = () => {
    const trimmedQ = q.trim();
    const trimmedLoc = location.trim();
    if (trimmedQ !== (params.get("q") ?? "") || trimmedLoc !== (params.get("location") ?? "")) {
      update({ q: trimmedQ, location: trimmedLoc });
    }
  };

  const hasFilters = FILTER_KEYS.some((k) => params.get(k));
  const activeCount = FILTER_KEYS.filter((k) => k !== "q" && params.get(k)).length;

  return (
    <form
      role="search"
      aria-label="Search and filter events"
      className="rounded-2xl border bg-card p-3 shadow-soft sm:p-4"
      onSubmit={(e) => {
        e.preventDefault();
        commitText();
        if (open) closeSheet();
      }}
    >
      <div className="flex items-end gap-2">
        <div className="relative min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="q" className="sr-only lg:not-sr-only">
            Search
          </Label>
          <Search className="pointer-events-none absolute bottom-3.5 left-3 h-4 w-4 text-muted-foreground" aria-hidden />
          <Input
            id="q"
            type="search"
            className="pl-9"
            placeholder="Search blood camps, clean-ups, teaching…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onBlur={commitText}
          />
        </div>
        <Button type="submit" className="hidden h-11 lg:inline-flex">
          Search
        </Button>
        <Button
          ref={toggleRef}
          type="button"
          variant="outline"
          className="h-11 lg:hidden"
          aria-expanded={open}
          aria-controls="filter-panel"
          onClick={() => setOpen(true)}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          Filters
          {activeCount > 0 && (
            <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs text-primary-foreground">
              {activeCount}
            </span>
          )}
        </Button>
      </div>

      {open && <div aria-hidden className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-[2px] lg:hidden" onClick={closeSheet} />}

      <div
        ref={panelRef}
        id="filter-panel"
        role={open ? "dialog" : undefined}
        aria-label={open ? "Filters" : undefined}
        aria-modal={open ? true : undefined}
        className={
          open
            ? "fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-3xl border-t bg-card p-5 pb-8 shadow-lift motion-safe:animate-in-up lg:static lg:z-auto lg:max-h-none lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:pb-0 lg:shadow-none"
            : "hidden lg:mt-3 lg:block"
        }
      >
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <h2 className="font-heading text-lg font-semibold">Filters</h2>
          <Button
            ref={closeRef}
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close filters"
            onClick={closeSheet}
          >
            <X className="h-5 w-5" aria-hidden />
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto] xl:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="cause">Cause</Label>
            <Select id="cause" value={params.get("cause") ?? ""} onChange={(e) => update({ cause: e.target.value })}>
              <option value="">All causes</option>
              {CAUSES.map((c) => (
                <option key={c} value={c}>
                  {causeLabel(c)}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              placeholder="e.g. Pune"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              onBlur={commitText}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="from">From</Label>
            <Input id="from" type="date" value={params.get("from") ?? ""} onChange={(e) => update({ from: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="to">To</Label>
            <Input id="to" type="date" value={params.get("to") ?? ""} onChange={(e) => update({ to: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sort">Sort by</Label>
            <Select
              id="sort"
              value={params.get("sort") ?? "soonest"}
              onChange={(e) => update({ sort: e.target.value === "soonest" ? "" : e.target.value })}
            >
              <option value="soonest">Soonest first</option>
              <option value="newest">Newest listings</option>
              <option value="recommended">Recommended</option>
            </Select>
          </div>
          <div className="flex items-end">
            <Button
              type="button"
              variant="ghost"
              className="h-11 w-full xl:w-auto"
              disabled={!hasFilters && !q && !location}
              onClick={() => {
                setQ("");
                setLocation("");
                router.push("/events");
                if (open) closeSheet();
              }}
            >
              Clear filters
            </Button>
          </div>
        </div>
        <Button type="submit" variant="warm" className="mt-5 w-full lg:hidden">
          Show results
        </Button>
      </div>
    </form>
  );
}
