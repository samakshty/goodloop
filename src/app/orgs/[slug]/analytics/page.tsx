// /orgs/[slug]/analytics: member growth, registrations per event and attendance rate. ADMIN and above only.
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { attendanceRate, parseRange } from "@/features/analytics/compute";
import { getOrgAnalytics } from "@/features/analytics/queries";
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
  const maxGrowth = Math.max(1, ...a.growth.map((g) => g.total));
  const maxReg = Math.max(1, ...a.events.map((e) => e.registrations));

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/orgs/${org.slug}`} className="text-sm text-muted-foreground hover:underline">
          &larr; {org.name}
        </Link>
        <h1 className="font-heading text-2xl font-semibold">Analytics</h1>
      </div>

      <form className="flex flex-wrap items-end gap-3" method="get">
        <div className="space-y-1">
          <Label htmlFor="from">From</Label>
          <Input id="from" name="from" type="date" defaultValue={day(range.from)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to">To</Label>
          <Input id="to" name="to" type="date" defaultValue={day(range.to)} />
        </div>
        <Button type="submit">Apply</Button>
      </form>

      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          ["Active members", a.activeMembers],
          ["New members in range", a.newMembers],
          ["Registrations in range", a.totalRegistrations],
          ["Attendance rate", rate === null ? "No data" : `${rate}%`],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardContent className="pt-6">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-semibold">{value}</dd>
            </CardContent>
          </Card>
        ))}
      </dl>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Member growth (weekly, cumulative)</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1" aria-label="Members per week">
            {a.growth.map((g) => (
              <li key={g.week} className="flex items-center gap-3 text-sm">
                <span className="w-24 shrink-0 text-muted-foreground">{g.week}</span>
                <div className="h-3 flex-1 overflow-hidden rounded bg-muted">
                  <div className="h-full bg-primary" style={{ width: `${(g.total / maxGrowth) * 100}%` }} />
                </div>
                <span className="w-10 text-right tabular-nums">{g.total}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Registrations per event</CardTitle>
        </CardHeader>
        <CardContent>
          {a.events.length === 0 ? (
            <p className="text-sm text-muted-foreground">No events in this range.</p>
          ) : (
            <ul className="space-y-2">
              {a.events.map((e) => (
                <li key={e.id} className="space-y-1 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="truncate font-medium">{e.title}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {e.registrations} registered · {e.rate === null ? "attendance not recorded" : `${e.rate}% attended`}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded bg-muted">
                    <div className="h-full bg-primary" style={{ width: `${(e.registrations / maxReg) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
