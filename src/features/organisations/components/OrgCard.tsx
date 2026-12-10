import Link from "next/link";
import { BadgeCheck, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CauseBadge } from "@/components/brand";
import { CAUSE_META } from "@/features/discovery/cause";
import type { Cause } from "@/features/events/types";
import { cn } from "@/lib/utils";
import { AVATAR_TINT, brandCause } from "../cause-theme";
import { OrgBanner } from "./OrgBanner";

export function OrgAvatar({
  name,
  logoUrl,
  cause,
  className,
}: {
  name: string;
  logoUrl?: string | null;
  /** First cause of the organisation; tints the initials avatar. */
  cause?: string | null;
  className?: string;
}) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  if (logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logoUrl} alt="" className={cn("relative rounded-2xl bg-card object-cover", className)} />;
  }
  return (
    // `relative` keeps the avatar above the banner it overlaps; the solid card layer stops the banner showing through the tint.
    <span aria-hidden className={cn("relative flex rounded-2xl bg-card font-heading font-semibold", className)}>
      <span className={cn("flex h-full w-full items-center justify-center rounded-[inherit]", cause ? AVATAR_TINT[brandCause(cause)] : "bg-accent text-accent-foreground")}>
        {initials}
      </span>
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

export function OrgCard({ org, verified = true }: { org: OrgCardData; verified?: boolean }) {
  const n = org._count.members;
  return (
    <Link href={`/orgs/${org.slug}`} className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
      <Card className="h-full overflow-hidden">
        <OrgBanner causes={org.causes} className="h-20" />
        <div className="space-y-3 px-5 pb-5">
          <div className="-mt-8 flex items-end justify-between gap-2">
            <OrgAvatar name={org.name} logoUrl={org.logoUrl} cause={org.causes[0]} className="h-16 w-16 shrink-0 text-xl shadow-soft ring-4 ring-card" />
            {verified && (
              <Badge variant="success" className="mb-1"><BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Verified</Badge>
            )}
          </div>
          <h2 className="line-clamp-2 break-words font-heading text-lg font-semibold leading-tight group-hover:text-primary">{org.name}</h2>
          <p className="line-clamp-2 text-sm text-muted-foreground">{org.description}</p>
          <div className="flex flex-wrap gap-1.5">
            {org.causes.slice(0, 3).map((c) => (
              <CauseBadge key={c} cause={brandCause(c)} label={CAUSE_META[c as Cause]?.label} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
            {org.address && (
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden /> {org.address}</span>
            )}
            <span className="flex items-center gap-1 font-medium text-foreground/80">
              <Users className="h-3.5 w-3.5 text-peacock" aria-hidden /> {n} {n === 1 ? "member" : "members"}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}
