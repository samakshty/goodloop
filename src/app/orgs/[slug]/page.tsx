// /orgs/[slug]: public organisation profile. Hidden orgs 404 for anyone not allowed to see them.
import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { BadgeCheck, CalendarDays, Globe, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CauseBadge, EmptyState } from "@/components/brand";
import { CAUSE_META } from "@/features/discovery/cause";
import { brandCause } from "@/features/organisations/cause-theme";
import { OrgBanner } from "@/features/organisations/components/OrgBanner";
import type { Cause } from "@/features/events/types";
import { OrgAvatar } from "@/features/organisations/components/OrgCard";
import { JoinPanel } from "@/features/organisations/components/JoinPanel";
import { hasMinRole } from "@/features/organisations/permissions";
import { getOrganisationForViewer, getOrgMembersForList, getUpcomingOrgEvents } from "@/features/organisations/queries";
import { joinButtonState } from "@/features/organisations/rules";
import { OrgAnnouncements } from "@/features/announcements/OrgAnnouncements";
import { ChatLink } from "@/features/chat/ChatLink";
import { DonationWarning } from "@/features/discovery/DonationWarning";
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
        <div role="status" className="rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm text-foreground">
          {org.status === "PENDING" && (
            <>
              <p className="font-semibold">{sp.created ? "Organisation created!" : "Pending verification"}</p>
              <p>
                Please wait: a platform admin is checking your details. Until then only you and your admins can see this page. Once it
                is approved it appears in the directory, people can join and you can create events.
              </p>
            </>
          )}
          {org.status === "REJECTED" && <p className="font-semibold">This organisation was not approved.</p>}
          {org.status === "SUSPENDED" && <p className="font-semibold">This organisation is suspended and hidden from the public.</p>}
          {org.archivedAt && <p className="font-semibold">This organisation is archived.</p>}
        </div>
      )}

      <header className="card-elevated overflow-hidden">
        <OrgBanner causes={org.causes} className="h-32 sm:h-44" />
        <div className="grid gap-5 px-5 pb-6 sm:px-8 lg:grid-cols-[1fr_auto]">
          <div className="min-w-0 space-y-3">
            <OrgAvatar name={org.name} logoUrl={org.logoUrl} cause={org.causes[0]} className="-mt-10 h-20 w-20 text-3xl shadow-lift ring-4 ring-card sm:-mt-12 sm:h-24 sm:w-24" />
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-h2 break-words">{org.name}</h1>
              {access.listed && !org.archivedAt && (
                <Badge variant="success"><BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Verified</Badge>
              )}
              {org.visibility === "PRIVATE" && <Badge variant="secondary">Private</Badge>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {org.causes.map((c) => <CauseBadge key={c} cause={brandCause(c)} label={CAUSE_META[c as Cause]?.label} />)}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {org.address && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden /> {org.address}</span>}
              <span className="flex items-center gap-1.5 font-medium text-foreground"><Users className="h-4 w-4 text-peacock" aria-hidden /> {members} {members === 1 ? "member" : "members"}</span>
            </div>
          </div>
          <div className="flex flex-col gap-3 lg:w-72 lg:pt-5">
            <div className="rounded-2xl border bg-accent/40 p-4">
              <JoinPanel organisationId={org.id} state={state} loginHref={`/login?callbackUrl=/orgs/${org.slug}`} />
              {chatOpen && user && <div className="mt-3 border-t pt-3"><ChatLink slug={org.slug} orgId={org.id} userId={user.id} /></div>}
            </div>
            {user && <ReportButton targetType="ORGANISATION" targetId={org.id} label="Report organisation" />}
            {isAdmin && (
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="soft" size="sm"><Link href={`/orgs/${org.slug}/manage`}>Manage</Link></Button>
                <Button asChild variant="outline" size="sm"><Link href={`/orgs/${org.slug}/drives`}>Drives</Link></Button>
                <Button asChild variant="outline" size="sm"><Link href={`/orgs/${org.slug}/hours`}>Hours</Link></Button>
                <Button asChild variant="outline" size="sm"><Link href={`/orgs/${org.slug}/analytics`}>Analytics</Link></Button>
                {activeRole === "OWNER" && (
                  <Button asChild variant="outline" size="sm"><Link href={`/orgs/${org.slug}/audit`}>Audit log</Link></Button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <DonationWarning />

      <nav aria-label="Organisation sections" className="-mx-1 flex gap-1 overflow-x-auto border-b px-1">
        {TABS.map(([key, label]) => (
          <Link
            key={key}
            href={key === "about" ? `/orgs/${org.slug}` : `/orgs/${org.slug}?tab=${key}`}
            aria-current={tab === key ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 items-center whitespace-nowrap rounded-t-lg border-b-2 px-4 text-sm font-semibold transition-colors",
              tab === key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tab === "about" && (
        <section className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-4">
          <h2 className="text-h3">Our story</h2>
          <p className="whitespace-pre-line break-words text-base leading-relaxed">{org.description}</p>
          {org.website && (
            <a href={org.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary underline underline-offset-4">
              <Globe className="h-4 w-4" aria-hidden /> {org.website}
            </a>
          )}
          </div>
          <aside className="card-soft h-fit space-y-3 p-5" aria-label="Members">
            <h2 className="text-h3">Members</h2>
            {members === 0 ? (
              <p className="text-sm text-muted-foreground">No members yet. Be the first to join.</p>
            ) : (
              <ul className="flex flex-wrap gap-2 text-sm">
                {shownMembers.map((m) => (
                  <li key={m.userId} className="flex items-center gap-2 rounded-full border bg-card py-1 pl-1 pr-3">
                    <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground">
                      {(m.user.name ?? "M").trim().charAt(0).toUpperCase()}
                    </span>
                    {m.user.name ?? "Member"}
                    {m.role !== "MEMBER" && <span className="text-xs text-muted-foreground">{m.role.toLowerCase()}</span>}
                  </li>
                ))}
              </ul>
            )}
          </aside>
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
          <EmptyState title="No upcoming events yet" description="Check back soon, or join to hear first." />
        ) : (
          <ul className="grid gap-3">
            {events.map((e) => (
              <li key={e.id}>
                <Link href={`/events/${e.id}`} className="card-elevated hover-lift flex flex-col gap-1 p-4 focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between">
                  <span className="font-heading text-lg font-semibold">{e.title}</span>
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
          <div className="card-warm p-8 text-center">
            <p className="mb-2 font-heading text-lg font-semibold">The community chat is open</p>
            <ChatLink slug={org.slug} orgId={org.id} userId={user.id} />
          </div>
        ) : (
          <EmptyState
            title={activeRole ? "Chat is not available right now" : "Chat is for members"}
            description={activeRole ? undefined : "Join this organisation to chat with fellow volunteers."}
          />
        ))}
    </div>
  );
}
