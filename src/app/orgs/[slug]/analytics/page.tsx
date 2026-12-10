// /orgs/[slug]/analytics: member growth, registrations per event and attendance rate. ADMIN and above only.
import Link from "next/link";
import { CalendarCheck, ClipboardList, UserPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { attendanceRate, parseRange } from "@/features/analytics/compute";
import { getOrgAnalytics } from "@/features/analytics/queries";
import { GrowthChart, RegistrationBars, StatTile } from "@/features/organisations/components/charts";
import { requireOrgBySlug } from "@/lib/org-session";

export const metadata = { title: "Analytics" };

const day = (d: Date) => d.toISOString().slice(0, 10);

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { slug } = await params;
  const raw = await searchParams;
  const { org } = await requireOrgBySlug(slug, "ADMIN");
  const range = parseRange(raw);
  const a = await getOrgAnalytics(org.id, range);
  const rate = attendanceRate(a.attended, a.recorded);

  const hasCustomRange = Boolean(raw.from || raw.to);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Insights"
        back={{ href: `/orgs/${org.slug}`, label: org.name }}
        title="Analytics"
        description="How your community is growing and showing up."
      />

      <form className="card-soft flex flex-wrap items-end gap-3 p-4" method="get">
        <div className="space-y-1">
          <Label htmlFor="from">From</Label>
          <Input id="from" name="from" type="date" defaultValue={day(range.from)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to">To</Label>
          <Input id="to" name="to" type="date" defaultValue={day(range.to)} />
        </div>
        <Button type="submit" className="h-11">Apply</Button>
        {hasCustomRange && (
          <Button asChild variant="ghost" className="h-11">
            <Link href={`/orgs/${org.slug}/analytics`}>Reset</Link>
          </Button>
        )}
      </form>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Active members" value={a.activeMembers} icon={<Users className="h-5 w-5" />} tone="peacock" />
        <StatTile label="New members in range" value={a.newMembers} icon={<UserPlus className="h-5 w-5" />} tone="primary" />
        <StatTile label="Registrations in range" value={a.totalRegistrations} icon={<ClipboardList className="h-5 w-5" />} tone="indigo" />
        <StatTile label="Attendance rate" value={rate === null ? "No data" : `${rate}%`} icon={<CalendarCheck className="h-5 w-5" />} tone="leaf" />
      </dl>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Member growth (weekly, cumulative)</CardTitle>
        </CardHeader>
        <CardContent>
          <GrowthChart data={a.growth} />
        </CardContent>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Registrations per event</CardTitle>
        </CardHeader>
        <CardContent>
          {a.events.length === 0 ? (
            <p className="text-sm text-muted-foreground">No events in this range.</p>
          ) : (
            <RegistrationBars events={a.events} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
