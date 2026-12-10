// OWNER: Saransh. FR5 admin panel: stats, approve/reject organisers, remove events, user list.
import Link from "next/link";
import { CalendarDays, ClipboardCheck, ScrollText, ShieldAlert, Sprout, UserCheck, Users } from "lucide-react";
import { PageHeader, StatTile } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TabsNav } from "@/components/ui/tabs-nav";
import { EventTable } from "@/features/admin/EventTable";
import { OrganisationTable } from "@/features/admin/OrganisationTable";
import { OrganiserTable } from "@/features/admin/OrganiserTable";
import { getAllEvents, getModerationCounts, getOrganisationsForAdmin, getOrganisers, getStats, getUsers } from "@/features/admin/queries";
import { UserTable } from "@/features/admin/UserTable";
import { requireRole } from "@/lib/session";

const SECTIONS = ["orgs", "organisers", "events", "users"] as const;
type Section = (typeof SECTIONS)[number];

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const rawQ = sp.q;
  const q = (Array.isArray(rawQ) ? rawQ[0] : rawQ)?.slice(0, 100);
  const rawSection = Array.isArray(sp.section) ? sp.section[0] : sp.section;
  const section: Section = q ? "users" : SECTIONS.includes(rawSection as Section) ? (rawSection as Section) : "orgs";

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

  const tabs = [
    { href: "/admin?section=orgs", label: "Organisations", badge: mod.pendingOrgs, active: section === "orgs" },
    { href: "/admin?section=organisers", label: "Organisers", badge: pending, active: section === "organisers" },
    { href: "/admin?section=events", label: `Events (${events.length})`, active: section === "events" },
    { href: "/admin?section=users", label: `Users (${users.length})`, active: section === "users" },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Platform"
        title="Admin console"
        description="Verify organisations and organisers, moderate reports, and keep GoodLoop safe."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/reports">
                <ShieldAlert className="h-4 w-4 text-primary" aria-hidden />
                Reports{mod.openReports > 0 ? ` (${mod.openReports})` : ""}
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/audit">
                <ScrollText className="h-4 w-4 text-peacock" aria-hidden />
                Audit log
              </Link>
            </Button>
          </div>
        }
      />

      <section aria-label="Platform stats" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {cards.map((c) => (
          <StatTile key={c.label} label={c.label} value={c.value} icon={c.icon} tone={c.tone} />
        ))}
      </section>

      <TabsNav label="Admin sections" items={tabs} />

      {section === "orgs" && (
        <section aria-label="Organisations" className="space-y-3">
          <OrganisationTable orgs={orgs} />
        </section>
      )}

      {section === "organisers" && (
        <section aria-label="Organisers" className="space-y-3">
          <OrganiserTable organisers={organisers} />
        </section>
      )}

      {section === "events" && (
        <section aria-label="Events" className="space-y-3">
          <EventTable events={events} />
        </section>
      )}

      {section === "users" && (
        <section aria-label="Users" className="space-y-4">
          <form method="get" className="flex flex-wrap gap-2" role="search">
            <input type="hidden" name="section" value="users" />
            <Input name="q" defaultValue={q ?? ""} placeholder="Search by name or email" aria-label="Search users" className="max-w-md flex-1" />
            <Button type="submit" variant="outline" className="h-11">Search</Button>
            {q && (
              <Button asChild variant="ghost" className="h-11">
                <Link href="/admin?section=users">Clear</Link>
              </Button>
            )}
          </form>
          <UserTable users={users} query={q} />
        </section>
      )}
    </div>
  );
}
