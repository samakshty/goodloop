// OWNER: Saransh. Pure privacy logic (no DB, no Next). #91
export const JOIN_DISCLOSURE =
  "Organisation admins and owners will be able to see your name and email address. " +
  "Other members only see your name, and you can hide yourself from the public member list at any time in your privacy settings.";

/** How every foreign key to User is handled when an account is deleted. The test checks this against the Prisma schema. */
export type UserRefHandling = "cascade" | "reassign" | "setnull";
export const USER_REFERENCES: Record<string, UserRefHandling> = {
  "Account.user": "cascade",
  "Session.user": "cascade",
  "Event.organiser": "cascade", // independent events go with the organiser; organisation events are reassigned first
  "Registration.user": "cascade",
  "Organisation.createdBy": "reassign", // onDelete Restrict, so must be moved to the placeholder user
  "OrganisationMember.user": "cascade",
  "Invite.createdBy": "cascade",
  "Announcement.author": "reassign", // keep the org's announcements
  "Message.author": "reassign", // anonymise chat: the author becomes the placeholder user
  "ChatRead.user": "cascade",
  "Notification.user": "cascade",
  "Report.reporter": "cascade",
  "AuditLog.actor": "setnull",
  "Attendance.recordedBy": "setnull",
  "ConsentRecord.user": "cascade", // consent history goes with the account (retention exception: none; see DPDP doc)
  "Grievance.user": "setnull", // the complaint record is kept for its retention period, unlinked from the account
  "Nominee.user": "cascade",
  "PushSubscription.user": "cascade",
};

/** Shown before deletion and in the Privacy Notice (s.12 erasure, s.8(7)): what is NOT erased and why. */
export const ERASURE_RETENTION_NOTES = [
  "Chat messages you wrote stay in the organisation's chat but are shown as \"Deleted user\" and are no longer linked to you.",
  "Moderation and security audit entries are kept for at least one year, as the law requires for logs; they are unlinked from your account.",
  "A grievance you filed is kept, unlinked from your account, until three years after it is resolved.",
  "Backups held by our database provider are overwritten on their normal cycle.",
  "Anything we must keep to comply with a law or a court order.",
] as const;

export const DELETED_USER_EMAIL = "deleted-user@goodloop.invalid";
export const DELETED_USER_NAME = "Deleted user";

type Membership = { organisationId: string; role: "OWNER" | "ADMIN" | "MODERATOR" | "MEMBER"; status: "ACTIVE" | "PENDING" | "BANNED"; activeOwnerCount: number };

/** Deletion is blocked while the user is the last active owner of an organisation (transfer or archive it first). */
export function planAccountDeletion(c: { role: "USER" | "ORGANISER" | "ADMIN"; memberships: Membership[] }):
  | { ok: true }
  | { ok: false; reason: string; blockedOrgIds: string[] } {
  const blocked = c.memberships
    .filter((m) => m.status === "ACTIVE" && m.role === "OWNER" && m.activeOwnerCount <= 1)
    .map((m) => m.organisationId);
  if (blocked.length > 0)
    return { ok: false, reason: "You are the only owner of an organisation. Transfer ownership first.", blockedOrgIds: blocked };
  return { ok: true };
}

/** The user must type their own email to confirm (case-insensitive). */
export const confirmationMatches = (email: string, typed: string) => email.trim().toLowerCase() === typed.trim().toLowerCase();

type Member = { userId: string; status: "ACTIVE" | "PENDING" | "BANNED"; hiddenFromList: boolean };

/**
 * Members shown on the public member list: ACTIVE and not hidden. People always see themselves;
 * org admins and owners (`viewerCanSeeAll`) see everybody active, as the disclosure says.
 */
export function visibleMembers<T extends Member>(members: T[], v: { viewerId?: string | null; viewerCanSeeAll?: boolean }): T[] {
  return members.filter((m) => m.status === "ACTIVE" && (!m.hiddenFromList || v.viewerCanSeeAll || m.userId === v.viewerId));
}

export type ExportInput = {
  user: { id: string; name: string | null; email: string; role: string; createdAt: Date; ageConfirmedAt?: Date | null; lastActiveAt?: Date | null; [k: string]: unknown };
  consents?: { purpose: string; version: string; grantedAt: Date; withdrawnAt: Date | null }[];
  nominee?: { name: string; email: string; relationship: string } | null;
  grievances?: { id: string; createdAt: Date; category: string; message: string; status: string; dueAt: Date; resolution: string | null }[];
  registrations: { createdAt: Date; event: { id: string; title: string; startsAt: Date } }[];
  memberships: { role: string; status: string; hiddenFromList: boolean; joinedAt: Date; organisation: { name: string; slug: string } }[];
  messages: { createdAt: Date; body: string; deletedAt: Date | null; organisation: { name: string } }[];
  reports: { createdAt: Date; targetType: string; reason: string; details: string; status: string }[];
  notifications: { createdAt: Date; title: string; body: string }[];
  pushDevices?: { createdAt: Date; endpoint: string }[];
};

/** Shapes the JSON download. Picks fields explicitly so passwordHash and tokens can never leak. */
export function buildDataExport(d: ExportInput, now = new Date()) {
  const { id, name, email, role, createdAt } = d.user;
  const consents = d.consents ?? [];
  return {
    exportedAt: now.toISOString(),
    // s.11 summary of what we hold and why, so the file is useful without reading the policy.
    summary: {
      purposes: ["Run your account", "Run volunteering events, memberships and chat", "Moderation and security", "Optional: email notifications", "Optional: show your name in member lists"],
      counts: {
        registrations: d.registrations.length,
        organisations: d.memberships.length,
        chatMessages: d.messages.length,
        reportsFiled: d.reports.length,
        notifications: d.notifications.length,
        grievances: (d.grievances ?? []).length,
      },
      processors: ["Vercel (hosting)", "Neon (database)", "Resend (email, only if you opted in)", "Your browser maker's push service, such as Google (only if you turned on device notifications)"],
    },
    account: { id, name, email, role, createdAt, ageConfirmedAt: d.user.ageConfirmedAt ?? null, lastActiveAt: d.user.lastActiveAt ?? null },
    consents: consents.map((c) => ({ purpose: c.purpose, noticeVersion: c.version, grantedAt: c.grantedAt, withdrawnAt: c.withdrawnAt })),
    nominee: d.nominee ? { name: d.nominee.name, email: d.nominee.email, relationship: d.nominee.relationship } : null,
    grievances: (d.grievances ?? []).map((g) => ({ id: g.id, filedAt: g.createdAt, category: g.category, message: g.message, status: g.status, respondBy: g.dueAt, resolution: g.resolution })),
    registrations: d.registrations.map((r) => ({ event: r.event.title, eventId: r.event.id, startsAt: r.event.startsAt, registeredAt: r.createdAt })),
    organisations: d.memberships.map((m) => ({ organisation: m.organisation.name, slug: m.organisation.slug, role: m.role, status: m.status, hiddenFromList: m.hiddenFromList, joinedAt: m.joinedAt })),
    chatMessages: d.messages.map((m) => ({ organisation: m.organisation.name, body: m.deletedAt ? null : m.body, sentAt: m.createdAt, removed: !!m.deletedAt })),
    reportsFiled: d.reports.map((r) => ({ filedAt: r.createdAt, targetType: r.targetType, reason: r.reason, details: r.details, status: r.status })),
    notifications: d.notifications.map((n) => ({ at: n.createdAt, title: n.title, body: n.body })),
    // The encryption keys are left out: they are credentials for sending to the device.
    pushDevices: (d.pushDevices ?? []).map((p) => ({ addedAt: p.createdAt, pushService: new URL(p.endpoint).hostname })),
  };
}
