import Link from "next/link";
import { MapPin, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CauseBadge } from "@/features/discovery/cause";
import type { Cause } from "@/features/events/types";
import { cn } from "@/lib/utils";

export function OrgAvatar({ name, logoUrl, className }: { name: string; logoUrl?: string | null; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  if (logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logoUrl} alt="" className={cn("rounded-xl object-cover", className)} />;
  }
  return (
    <span
      aria-hidden
      className={cn("flex items-center justify-center rounded-xl bg-primary/10 font-semibold text-primary", className)}
    >
      {initials}
    </span>
  );
}

export type OrgCardData = {
  name: string;
  slug: string;
  description: string;
  causes: string[];
  address: string | null;
  logoUrl: string | null;
  _count: { members: number };
};

export function OrgCard({ org }: { org: OrgCardData }) {
  const n = org._count.members;
  return (
    <Link href={`/orgs/${org.slug}`} className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <Card className="h-full">
        <CardContent className="space-y-3 p-5">
          <div className="flex items-center gap-3">
            <OrgAvatar name={org.name} logoUrl={org.logoUrl} className="h-12 w-12 shrink-0 text-sm" />
            <h2 className="line-clamp-2 text-lg font-semibold leading-tight">{org.name}</h2>
          </div>
          <p className="line-clamp-2 text-sm text-muted-foreground">{org.description}</p>
          <div className="flex flex-wrap gap-1.5">
            {org.causes.slice(0, 3).map((c) => (
              <CauseBadge key={c} cause={c as Cause} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {org.address && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden /> {org.address}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" aria-hidden /> {n} {n === 1 ? "member" : "members"}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
