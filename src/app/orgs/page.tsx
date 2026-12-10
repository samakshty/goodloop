// /orgs: directory of verified, public organisations. All filters live in the URL.
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, SectionHeading, PatternBackdrop } from "@/components/brand";
import { CAUSES } from "@/features/events/types";
import { CAUSE_META } from "@/features/discovery/cause";
import { OrgCard } from "@/features/organisations/components/OrgCard";
import { getOrganisationDirectory } from "@/features/organisations/queries";
import { parseDirectoryParams } from "@/features/organisations/schema";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Organisations",
  description: "Find NGOs, clubs and community groups doing good near you, and join them.",
};

export default async function OrgsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = parseDirectoryParams(await searchParams);
  const { items, total, pageCount } = await getOrganisationDirectory(p);
  const filtered = !!(p.q || p.cause || p.location);
  // Organisations register at sign-up and wait for approval, so only visitors are offered it.
  const register = (await getCurrentUser()) ? null : (
    <Button asChild variant="warm"><Link href="/signup?as=organiser">Register your organisation</Link></Button>
  );

  const href = (page: number) => {
    const qs = new URLSearchParams();
    if (p.q) qs.set("q", p.q);
    if (p.cause) qs.set("cause", p.cause);
    if (p.location) qs.set("location", p.location);
    if (page > 1) qs.set("page", String(page));
    const s = qs.toString();
    return s ? `/orgs?${s}` : "/orgs";
  };

  return (
    <div className="space-y-8">
      <header className="relative flex flex-wrap items-end justify-between gap-4">
        <PatternBackdrop pattern="jaali" />
        <SectionHeading
          as="h1"
          eyebrow="Community"
          title="Organisations near you"
          hindi="मिलकर, बेहतर"
          description="Find NGOs, clubs and neighbourhood groups doing good, and volunteer together."
        />
        {register}
      </header>

      <form method="get" action="/orgs" role="search" className="card-elevated grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_12rem_auto]">
        <Input name="q" defaultValue={p.q} placeholder="Search by name" aria-label="Search by name" />
        <select name="cause" defaultValue={p.cause ?? ""} aria-label="Cause" className="h-11 rounded-lg border border-input bg-card px-3 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20">
          <option value="">All causes</option>
          {CAUSES.map((c) => <option key={c} value={c}>{CAUSE_META[c].label}</option>)}
        </select>
        <Input name="location" defaultValue={p.location} placeholder="Location" aria-label="Location" />
        <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
          <Button type="submit" className="h-11 flex-1">Search</Button>
          {filtered && <Button asChild variant="outline" className="h-11"><Link href="/orgs">Clear</Link></Button>}
        </div>
      </form>

      <p className="text-sm text-muted-foreground" aria-live="polite">{total} {total === 1 ? "organisation" : "organisations"}</p>

      {items.length === 0 ? (
        <EmptyState
          title={filtered ? "No organisations match your search" : "No organisations yet"}
          hindi="आपका स्वागत है"
          description={filtered ? "Try a different name, cause or location." : "Approved organisations will appear here."}
          action={register}
        />
      ) : (
        <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((o) => <OrgCard key={o.id} org={o} />)}
        </div>
      )}

      {pageCount > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
          {p.page > 1 ? (
            <Button asChild variant="outline" size="sm"><Link href={href(p.page - 1)} rel="prev"><ChevronLeft className="h-4 w-4" aria-hidden /> Previous</Link></Button>
          ) : <span />}
          <span className="text-sm text-muted-foreground">Page {p.page} of {pageCount}</span>
          {p.page < pageCount ? (
            <Button asChild variant="outline" size="sm"><Link href={href(p.page + 1)} rel="next">Next <ChevronRight className="h-4 w-4" aria-hidden /></Link></Button>
          ) : <span />}
        </nav>
      )}
    </div>
  );
}
