// /orgs/[slug]: public organisation profile. Hidden orgs 404 for anyone not allowed to see them.
import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { BadgeCheck, CalendarDays, Globe, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CauseBadge } from "@/features/discovery/cause";
import type { Cause } from "@/features/events/types";
import { OrgAvatar } from "@/features/organisations/components/OrgCard";
import { JoinPanel } from "@/features/organisations/components/JoinPanel";
import { hasMinRole } from "@/features/organisations/permissions";
import { getOrganisationForViewer, getOrgMembersForList, getUpcomingOrgEvents } from "@/features/organisations/queries";
import { joinButtonState } from "@/features/organisations/rules";
import { OrgAnnouncements } from "@/features/announcements/OrgAnnouncements";
import { ChatLink } from "@/features/chat/ChatLink";
import { DriveProgress } from "@/features/drives/DriveProgress";
import { getOrgDrives } from "@/features/drives/queries";
import { orgAccess } from "@/features/organisations/status";
import { visibleMembers } from "@/features/privacy/rules";
import { ReportButton } from "@/features/reports/ReportButton";
import { parsePage } from "@/features/announcements/logic";
import { cn } from "@/lib/utils";

const load = cache(getOrganisationForViewer);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const ctx = await load((await params).slug);
  if (!ctx) return { title: "Organisation not found" };
  const { org } = ctx;
  const description = org.description.slice(0, 160);
  return {
    title: org.name,
    description,
    openGraph: { title: org.name, description, url: `/orgs/${org.slug}` },
    robots: orgAccess(org.status).listed && !org.archivedAt && org.visibility === "PUBLIC" ? undefined : { index: false },
  };
}

const TABS = [
  ["about", "About"],
  ["events", "Events"],
  ["announcements", "Announcements"],
  ["chat", "Chat"],
] as const;

export default async function OrgProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string; created?: string; page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const ctx = await load(slug);
  if (!ctx) notFound();
  const { org, user, membership, facts, isPlatformAdmin } = ctx;

  const tab = TABS.find(([k]) => k === sp.tab)?.[0] ?? "about";
  const activeRole = membership?.status === "ACTIVE" ? membership.role : null;
  const isAdmin = hasMinRole(activeRole, "ADMIN");
  const state = joinButtonState({ ...facts, joinPolicy: org.joinPolicy }, { loggedIn: !!user, membership });
  const members = org._count.members;
  const [events, drives] = tab === "events" ? await Promise.all([getUpcomingOrgEvents(org.id), getOrgDrives(org.id)]) : [[], []];
  const memberRows = tab === "about" ? await getOrgMembersForList(org.id) : [];
  const shownMembers = visibleMembers(memberRows, { viewerId: user?.id, viewerCanSeeAll: isAdmin });
  const access = orgAccess(org.status);
  const hidden = !access.listed || !!org.archivedAt;
  const chatOpen = !!activeRole && access.chatEnabled && !org.archivedAt;

  return (
    <div className="space-y-6">
      {hidden && (isAdmin || isPlatformAdmin) && (
        <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          {org.status === "PENDING" && (
            <>
              <p className="font-semibold">{sp.created ? "Organisation created!" : "Pending verification"}</p>
              <p>
                A platform admin will review it soon. Until then only you and your admins can see this page. Once it is verified it
                appears in the directory and people can join.
              </p>
            </>
          )}
          {org.status === "REJECTED" && <p className="font-semibold">This organisation was not approved.</p>}
          {org.status === "SUSPENDED" && <p className="font-semibold">This organisation is suspended and hidden from the public.</p>}
          {org.archivedAt && <p className="font-semibold">This organisation is archived.</p>}
        </div>
      )}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <OrgAvatar name={org.name} logoUrl={org.logoUrl} className="h-20 w-20 shrink-0 text-2xl" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-2xl font-semibold">{org.name}</h1>
            {access.listed && !org.archivedAt && (
              <Badge variant="success"><BadgeCheck className="mr-1 h-3.5 w-3.5" aria-hidden /> Verified</Badge>
            )}
            {org.visibility === "PRIVATE" && <Badge variant="secondary">Private</Badge>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {org.causes.map((c) => <CauseBadge key={c} cause={c as Cause} />)}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {org.address && <span className="flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden /> {org.address}</span>}
            <span className="flex items-center gap-1"><Users className="h-4 w-4" aria-hidden /> {members} {members === 1 ? "member" : "members"}</span>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <JoinPanel organisationId={org.id} state={state} loginHref={`/login?callbackUrl=/orgs/${org.slug}`} />
          {chatOpen && user && <ChatLink slug={org.slug} orgId={org.id} userId={user.id} />}
          {user && <ReportButton targetType="ORGANISATION" targetId={org.id} label="Report organisation" />}
          {isAdmin && (
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <Button asChild variant="outline" size="sm"><Link href={`/orgs/${org.slug}/manage`}>Manage</Link></Button>
              <Button asChild variant="outline" size="sm"><Link href={`/orgs/${org.slug}/drives`}>Drives</Link></Button>
              <Button asChild variant="outline" size="sm"><Link href={`/orgs/${org.slug}/hours`}>Hours</Link></Button>
              <Button asChild variant="outline" size="sm"><Link href={`/orgs/${org.slug}/analytics`}>Analytics</Link></Button>
              {activeRole === "OWNER" && (
                <Button asChild variant="outline" size="sm"><Link href={`/orgs/${org.slug}/audit`}>Audit log</Link></Button>
              )}
            </div>
          )}
        </div>
      </header>

      <nav aria-label="Organisation sections" className="flex gap-1 overflow-x-auto border-b">
        {TABS.map(([key, label]) => (
          <Link
            key={key}
            href={key === "about" ? `/orgs/${org.slug}` : `/orgs/${org.slug}?tab=${key}`}
            aria-current={tab === key ? "page" : undefined}
            className={cn(
              "-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium",
              tab === key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tab === "about" && (
        <section className="space-y-4">
          <p className="whitespace-pre-line break-words">{org.description}</p>
          {org.website && (
            <a href={org.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-sm text-primary underline">
              <Globe className="h-4 w-4" aria-hidden /> {org.website}
            </a>
          )}
          {members === 0 ? (
            <p className="text-sm text-muted-foreground">No members yet.</p>
          ) : (
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">Members</h2>
              <ul className="flex flex-wrap gap-2 text-sm">
                {shownMembers.map((m) => (
                  <li key={m.userId} className="rounded-full border px-3 py-1">
                    {m.user.name ?? "Member"}
                    {m.role !== "MEMBER" && <span className="ml-1 text-xs text-muted-foreground">{m.role.toLowerCase()}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {tab === "events" && drives.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {drives.map((d) => (
            <div key={d.event.id} className="space-y-1">
              <p className="text-xs text-muted-foreground">{d.event.title}</p>
              <DriveProgress drive={d} />
            </div>
          ))}
        </div>
      )}

      {tab === "events" &&
        (events.length === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No upcoming events from this organisation yet.
          </div>
        ) : (
          <ul className="divide-y rounded-lg border">
            {events.map((e) => (
              <li key={e.id}>
                <Link href={`/events/${e.id}`} className="flex flex-col gap-1 p-4 hover:bg-accent sm:flex-row sm:items-center sm:justify-between">
                  <span className="font-medium">{e.title}</span>
                  <span className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" aria-hidden /> {format(e.startsAt, "EEE d MMM, h:mm a")}</span>
                    <span className="flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden /> {e.address}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ))}

      {tab === "announcements" && <OrgAnnouncements orgId={org.id} page={parsePage(sp.page)} />}
      {tab === "chat" &&
        (chatOpen && user ? (
          <div className="rounded-lg border p-8 text-center">
            <ChatLink slug={org.slug} orgId={org.id} userId={user.id} />
          </div>
        ) : (
          <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            {activeRole ? "Chat is not available for this organisation right now." : "Chat is for members only. Join to take part."}
          </div>
        ))}
    </div>
  );
}
