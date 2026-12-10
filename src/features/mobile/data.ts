// OWNER: Saransh. What each app screen shows. Every branch uses the same guard as the matching web page,
// and returns explicitly selected fields only.
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/session";
import { countActiveOwners, getOrgMembership, requireOrgAction, requireOrgBySlug } from "@/lib/org-session";
import { getAllEvents, getModerationCounts, getOrganisationsForAdmin, getOrganisers, getStats, getUsers } from "@/features/admin/queries";
import { parseRange } from "@/features/analytics/compute";
import { getOrgAnalytics } from "@/features/analytics/queries";
import { listAnnouncements } from "@/features/announcements/queries";
import { canViewAuditLog } from "@/features/audit/entry";
import { getAuditLog } from "@/features/audit/queries";
import { sendBlock } from "@/features/chat/limits";
import { PAGE_SIZE } from "@/features/discovery/filters";
import { getEventDetail, getEventPage, type EventSort } from "@/features/discovery/queries";
import { getDriveForEvent, getOrgDrives, getOrgEventsWithDrive } from "@/features/drives/queries";
import { requireEventManager } from "@/features/events/guard";
import { getManageableOrgs, getOrganiserEvents } from "@/features/events/queries";
import { CAUSES, type Cause } from "@/features/events/types";
import { getFeed } from "@/features/feed/queries";
import { getEventRoster, getMyHours, getOrgPastEvents } from "@/features/hours/queries";
import { getUnreadCount, listNotifications } from "@/features/notifications/data";
import { SECTORS, STATES } from "@/features/organisations/registration";
import { getManageContext } from "@/features/organisations/manage/context";
import { listMembers, listOrgEvents, listPendingRequests } from "@/features/organisations/manage/queries";
import { memberControls } from "@/features/organisations/manage/rules";
import { canViewer, hasMinRole } from "@/features/organisations/permissions";
import {
  getInviteByToken, getMyOrganisations, getOrganisationDirectory, getOrganisationForViewer, getOrgMembersForList, getUpcomingOrgEvents, listInvites,
} from "@/features/organisations/queries";
import { INVITE_PROBLEM_TEXT, inviteProblem, joinButtonState } from "@/features/organisations/rules";
import { parseDirectoryParams } from "@/features/organisations/schema";
import { orgAccess } from "@/features/organisations/status";
import { getConsentRows } from "@/features/privacy/consent-db";
import { hasValidConsent } from "@/features/privacy/consent";
import { OPTIONAL_PURPOSES, parseLang, PURPOSE_LABEL, SIGNUP_NOTICE, UI_TEXT } from "@/features/privacy/notice";
import { visibleMembers } from "@/features/privacy/rules";
import { getRegistrationsForEvent, getMyRegistrations, getRegistrationState } from "@/features/registrations/queries";
import { getReportQueue } from "@/features/reports/queries";
import { availableResolutions } from "@/features/reports/rules";
import { ApiError } from "./respond";

const day = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
const pageOf = (q: URLSearchParams) => Math.max(1, Math.floor(Number(q.get("page"))) || 1);

async function signedIn() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

async function me() {
  const user = await getCurrentUser();
  if (!user) return { user: null, unread: 0 };
  const { id, name, email, role, organiserStatus } = user;
  return { user: { id, name, email, role, organiserStatus }, unread: await getUnreadCount(id) };
}

async function events(q: URLSearchParams) {
  const cause = q.get("cause");
  const sort = q.get("sort");
  return getEventPage(
    {
      q: q.get("q")?.slice(0, 80) || undefined,
      location: q.get("location")?.slice(0, 80) || undefined,
      cause: (CAUSES as readonly string[]).includes(cause ?? "") ? (cause as Cause) : undefined,
      from: day(q.get("from")),
      to: day(q.get("to")),
      sort: (["soonest", "newest", "recommended"].includes(sort ?? "") ? sort : "soonest") as EventSort,
      page: pageOf(q),
    },
    PAGE_SIZE,
  );
}

async function eventDetail(id: string) {
  const detail = await getEventDetail(id);
  if (!detail) notFound();
  const [state, drive] = await Promise.all([getRegistrationState(id), getDriveForEvent(id)]);
  return { ...detail, state, drive };
}

async function mine() {
  const user = await signedIn();
  const [registrations, hours] = await Promise.all([getMyRegistrations(), getMyHours(user.id)]);
  return { registrations, hours };
}

async function privacy() {
  const user = await signedIn();
  const [rows, nominee, memberships] = await Promise.all([
    getConsentRows(user.id),
    db.nominee.findUnique({ where: { userId: user.id }, select: { name: true, email: true, relationship: true } }),
    db.organisationMember.findMany({
      where: { userId: user.id, status: "ACTIVE" },
      select: { organisationId: true, hiddenFromList: true, organisation: { select: { name: true } } },
    }),
  ]);
  return {
    consents: OPTIONAL_PURPOSES.map((purpose) => ({ purpose, label: PURPOSE_LABEL[purpose].en, granted: hasValidConsent(rows, purpose) })),
    nominee,
    memberships,
  };
}

async function organisation(slug: string) {
  const ctx = await getOrganisationForViewer(slug);
  if (!ctx) notFound();
  const { org, user, membership, facts, isPlatformAdmin } = ctx;
  const role = membership?.status === "ACTIVE" ? membership.role : null;
  const isAdmin = hasMinRole(role, "ADMIN");
  const [events, drives, members] = await Promise.all([getUpcomingOrgEvents(org.id), getOrgDrives(org.id), getOrgMembersForList(org.id)]);
  const { id, name, description, causes, address, website, visibility, status, joinPolicy } = org;
  return {
    org: { id, slug, name, description, causes, address, website, visibility, status, joinPolicy, archived: !!org.archivedAt, members: org._count.members },
    role,
    isAdmin,
    isPlatformAdmin,
    join: joinButtonState({ ...facts, joinPolicy }, { loggedIn: !!user, membership }),
    chatOpen: !!role && orgAccess(status).chatEnabled && !org.archivedAt,
    events,
    drives,
    members: visibleMembers(members, { viewerId: user?.id, viewerCanSeeAll: isAdmin }).map((m) => ({ userId: m.userId, name: m.user.name ?? "Member", role: m.role })),
  };
}

async function announcements(slug: string, page: number) {
  const org = await db.organisation.findUnique({ where: { slug }, select: { id: true } });
  if (!org) notFound();
  const data = await listAnnouncements(org.id, page);
  if (!data) throw new ApiError(403, "Announcements are only visible to members.");
  return {
    orgId: org.id,
    canManage: data.access.canManage,
    page: data.page,
    pages: data.pages,
    items: data.items.map((a) => ({ id: a.id, title: a.title, body: a.body, pinned: a.pinned, createdAt: a.createdAt, author: a.author.name ?? "An organiser" })),
  };
}

async function chat(slug: string) {
  const user = await signedIn();
  const org = await db.organisation.findUnique({ where: { slug }, select: { id: true, name: true, status: true, archivedAt: true } });
  if (!org) notFound();
  await requireOrgAction(org.id, "read_chat");
  const membership = await getOrgMembership(org.id, user.id);
  const viewer = { userId: user.id, platformRole: user.role, membership };
  const block = membership ? sendBlock(membership, new Date()) : { ok: false as const, error: "Platform admins can read chat but not send." };
  return {
    orgId: org.id,
    name: org.name,
    meId: user.id,
    open: orgAccess(org.status).chatEnabled && !org.archivedAt,
    canSend: block.ok && canViewer("send_chat", viewer),
    notice: block.ok ? null : block.error,
    canModerate: canViewer("moderate_chat", viewer),
  };
}

async function manage(slug: string, section: string, q: URLSearchParams) {
  const { org, user, membership } = await getManageContext(slug);
  const base = { orgId: org.id, name: org.name, archived: !!org.archivedAt, myRole: membership.role };
  switch (section) {
    case "members": {
      const [members, owners] = await Promise.all([listMembers(org.id, q.get("q") ?? undefined), countActiveOwners(org.id)]);
      return {
        ...base,
        members: members.map((m) => ({
          id: m.id, userId: m.userId, name: m.user.name ?? m.user.email, email: m.user.email, role: m.role, status: m.status,
          controls: org.archivedAt
            ? { roles: [], canRemove: false, canBan: false, canUnban: false }
            : memberControls({ actorId: user.id, actorRole: membership.role, targetId: m.userId, targetRole: m.role, targetStatus: m.status, ownerCount: owners }),
        })),
      };
    }
    case "requests": {
      const requests = await listPendingRequests(org.id);
      return { ...base, requests: requests.map((r) => ({ id: r.id, name: r.user.name ?? r.user.email, email: r.user.email, at: r.joinedAt })) };
    }
    case "events":
      return { ...base, events: await listOrgEvents(org.id) };
    case "settings": {
      const { id, name, description, website, address, causes, joinPolicy, visibility } = org;
      return { ...base, settings: { id, slug, name, description, website, address, causes, joinPolicy, visibility } };
    }
    case "invites":
      await requireOrgAction(org.id, "manage_join_requests");
      return { ...base, invites: await listInvites(org.id) };
    default:
      notFound();
  }
}

async function orgAdmin(slug: string, section: string, q: URLSearchParams) {
  if (section === "audit") {
    const user = await signedIn();
    const org = await db.organisation.findUnique({ where: { slug }, select: { id: true } });
    if (!org) notFound();
    const membership = await getOrgMembership(org.id, user.id);
    if (!canViewAuditLog({ platformRole: user.role, orgRole: membership?.role, scope: "ORG" })) redirect("/");
    return { entries: await getAuditLog({ organisationId: org.id }) };
  }
  const { org } = await requireOrgBySlug(slug, "ADMIN");
  switch (section) {
    case "drives":
      return { events: await getOrgEventsWithDrive(org.id) };
    case "hours": {
      const eventId = q.get("event");
      return eventId ? { selected: await getEventRoster(org.id, eventId) } : { events: await getOrgPastEvents(org.id) };
    }
    case "analytics":
      return getOrgAnalytics(org.id, parseRange({ from: q.get("from") ?? undefined, to: q.get("to") ?? undefined }));
    default:
      notFound();
  }
}

async function invite(token: string) {
  const inv = /^[A-Za-z0-9_-]{10,100}$/.test(token) ? await getInviteByToken(token) : null;
  if (!inv) notFound();
  const problem = inviteProblem(inv);
  return {
    organisation: { name: inv.organisation.name, slug: inv.organisation.slug, description: inv.organisation.description },
    role: inv.role,
    problem: problem ? INVITE_PROBLEM_TEXT[problem] : null,
  };
}

/** Organiser dashboard, the options for the event form, and one event with its volunteers. */
async function organiser(rest: string[]) {
  const user = await requireRole("ORGANISER");
  const [first] = rest;
  if (first === "options") return { organisations: await getManageableOrgs(user.id) };
  if (first) {
    const { event } = await requireEventManager(first);
    if (!event) notFound();
    return { event, registrations: await getRegistrationsForEvent(event.id), organisations: await getManageableOrgs(user.id) };
  }
  return { status: user.organiserStatus, events: user.organiserStatus === "APPROVED" ? await getOrganiserEvents(user.id) : [] };
}

/** Managing an event is also open to organisation admins who are not organiser accounts. */
async function managedEvent(id: string) {
  const { user, event } = await requireEventManager(id);
  if (!event) notFound();
  return { event, registrations: await getRegistrationsForEvent(event.id), organisations: await getManageableOrgs(user.id) };
}

async function admin(section: string, q: URLSearchParams) {
  await requireRole("ADMIN");
  switch (section) {
    case "overview": {
      const [stats, moderation, organisers, organisations] = await Promise.all([getStats(), getModerationCounts(), getOrganisers(), getOrganisationsForAdmin()]);
      return { stats, moderation, organisers, organisations };
    }
    case "events":
      return { events: await getAllEvents() };
    case "users":
      return { users: await getUsers(q.get("q") ?? undefined) };
    case "reports": {
      const reports = await getReportQueue();
      return {
        reports: reports.map((r) => ({
          id: r.id, targetType: r.targetType, reason: r.reason, details: r.details, status: r.status, createdAt: r.createdAt, preview: r.preview,
          resolution: r.resolution, reporter: r.reporter.name ?? r.reporter.email, organisation: r.organisation?.name ?? null,
          actions: r.status === "OPEN" ? availableResolutions({ targetType: r.targetType, hasOrg: !!r.organisationId }) : [],
        })),
      };
    }
    case "audit":
      return { entries: await getAuditLog({ take: 200 }) };
    default:
      notFound();
  }
}

export async function readData(path: string[], q: URLSearchParams): Promise<unknown> {
  const [head, a, b] = path;
  switch (head) {
    case "notice": {
      // The signup notice and consent wording (DPDP s.5), kept in one place with the website.
      const lang = parseLang(q.get("lang"));
      const label = (p: keyof typeof PURPOSE_LABEL) => PURPOSE_LABEL[p][lang];
      return {
        notice: SIGNUP_NOTICE[lang],
        switchLang: UI_TEXT[lang].switchLang,
        account: label("ACCOUNT"),
        email: label("EMAIL_NOTIFICATIONS"),
        visibility: label("MEMBER_VISIBILITY"),
        states: STATES,
        sectors: SECTORS,
      };
    }
    case "me":
      return me();
    case "events":
      return a ? eventDetail(a) : events(q);
    case "registrations":
      return mine();
    case "feed":
      return getFeed((await signedIn()).id, pageOf(q));
    case "notifications":
      return listNotifications((await signedIn()).id, pageOf(q));
    case "privacy":
      return privacy();
    case "my-organisations":
      return getMyOrganisations((await signedIn()).id);
    case "organisations": {
      if (!a) return getOrganisationDirectory(parseDirectoryParams(Object.fromEntries(q)));
      if (!b) return organisation(a);
      if (b === "announcements") return announcements(a, pageOf(q));
      if (b === "chat") return chat(a);
      if (["drives", "hours", "analytics", "audit"].includes(b)) return orgAdmin(a, b, q);
      return manage(a, b, q);
    }
    case "invites":
      return invite(a ?? "");
    case "organiser":
      return organiser(path.slice(1));
    case "managed-events":
      return managedEvent(a ?? "");
    case "admin":
      return admin(a ?? "overview", q);
    default:
      notFound();
  }
}
