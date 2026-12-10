// OWNER: Saransh. FR5 admin panel: stats, approve/reject organisers, remove events, user list.
import { requireRole } from "@/lib/session";
import Link from "next/link";
import { getAllEvents, getModerationCounts, getOrganisationsForAdmin, getOrganisers, getStats, getUsers } from "@/features/admin/queries";
import { OrganisationTable } from "@/features/admin/OrganisationTable";
import { OrganiserTable } from "@/features/admin/OrganiserTable";
import { EventTable } from "@/features/admin/EventTable";
import { UserTable } from "@/features/admin/UserTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CalendarDays, ClipboardCheck, ScrollText, ShieldAlert, Sprout, UserCheck, Users } from "lucide-react";
import { PageHeader, StatTile } from "@/components/dashboard";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRole("ADMIN");
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.slice(0, 100);

  const [organisers, events, stats, users, orgs, mod] = await Promise.all([
    getOrganisers(),
    getAllEvents(),
    getStats(),
    getUsers(q),
    getOrganisationsForAdmin(),
    getModerationCounts(),
  ]);
  const pending = organisers.filter((o) => o.organiserStatus === "PENDING").length;

  const cards = [
    { label: "Volunteers", value: stats.users, icon: <Users />, tone: "primary" as const },
    { label: "Organisers", value: stats.organisers, icon: <UserCheck />, tone: "peacock" as const },
    { label: "Pending organisers", value: stats.pendingOrganisers, icon: <ClipboardCheck />, tone: stats.pendingOrganisers > 0 ? ("warning" as const) : ("default" as const) },
    { label: "Events", value: stats.events, icon: <CalendarDays />, tone: "leaf" as const },
    { label: "Registrations", value: stats.registrations, icon: <Sprout />, tone: "default" as const },
  ];

  return (
    <div className="space-y-10">
      <PageHeader eyebrow="Platform" title="Admin" description="Keep GoodLoop safe and welcoming." />

      <section aria-label="Platform stats" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {cards.map((c) => (
          <StatTile key={c.label} label={c.label} value={c.value} icon={c.icon} tone={c.tone} />
        ))}
      </section>

      <nav aria-label="Moderation" className="flex flex-wrap gap-3 text-sm">
        <Link href="/admin/reports" className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-card px-4 font-medium shadow-soft transition-colors hover:bg-accent">
          <ShieldAlert className="h-4 w-4 text-primary" aria-hidden />
          Reports{mod.openReports > 0 ? ` (${mod.openReports} open)` : ""}
        </Link>
        <Link href="/admin/audit" className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-card px-4 font-medium shadow-soft transition-colors hover:bg-accent">
          <ScrollText className="h-4 w-4 text-peacock" aria-hidden />
          Audit log
        </Link>
      </nav>

      <section className="space-y-3">
        <h2 className="text-h3">
          Organisations{" "}
          {mod.pendingOrgs > 0 && <span className="text-sm text-muted-foreground">({mod.pendingOrgs} pending)</span>}
        </h2>
        <OrganisationTable orgs={orgs} />
      </section>

      <section className="space-y-3">
        <h2 className="text-h3">
          Organisers {pending > 0 && <span className="text-sm text-muted-foreground">({pending} pending)</span>}
        </h2>
        <OrganiserTable organisers={organisers} />
      </section>

      <section className="space-y-3">
        <h2 className="text-h3">Events</h2>
        <EventTable events={events} />
      </section>

      <section className="space-y-3">
        <h2 className="text-h3">Users</h2>
        <form method="get" className="flex max-w-md gap-2" role="search">
          <Input name="q" defaultValue={q ?? ""} placeholder="Search by name or email" aria-label="Search users" />
          <Button type="submit" variant="outline">Search</Button>
        </form>
        <UserTable users={users} query={q} />
      </section>
    </div>
  );
}
