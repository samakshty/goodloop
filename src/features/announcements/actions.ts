"use server";
// OWNER: Saransh. Announcement writes. ADMIN and above only (matrix cell manage_announcements).
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { requireOrgAction } from "@/lib/org-session";
import { notifyOrgMembers } from "@/features/notifications/data";
import { orgAccess } from "@/features/organisations/status";
import { announcementSchema, canPin, idSchema, MAX_PINNED, preview } from "./logic";

export type AnnouncementState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

const fail = (error: string): AnnouncementState => ({ error });

async function loadOrg(orgId: string) {
  return db.organisation.findUnique({
    where: { id: orgId },
    select: { id: true, slug: true, name: true, status: true, archivedAt: true },
  });
}

function refresh(slug: string) {
  revalidatePath(`/orgs/${slug}`);
  revalidatePath(`/orgs/${slug}/announcements`);
  revalidatePath("/feed");
}

export async function createAnnouncement(orgId: string, _prev: AnnouncementState, formData: FormData): Promise<AnnouncementState> {
  const id = idSchema.safeParse(orgId);
  if (!id.success) return fail("Unknown organisation.");
  const { user } = await requireOrgAction(id.data, "manage_announcements");
  const parsed = announcementSchema.safeParse({ title: formData.get("title"), body: formData.get("body") });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0] ?? "form")] ??= i.message;
    return { fieldErrors };
  }
  const org = await loadOrg(id.data);
  if (!org || org.archivedAt) return fail("This organisation is archived.");
  if (!orgAccess(org.status).writable) return fail("The organisation must be verified before it can post announcements.");

  await db.announcement.create({
    data: { organisationId: org.id, authorId: user.id, title: parsed.data.title, body: parsed.data.body },
  });
  await notifyOrgMembers(
    org.id,
    { type: "ANNOUNCEMENT", title: `${org.name}: ${parsed.data.title}`, body: preview(parsed.data.body), href: `/orgs/${org.slug}/announcements` },
    { excludeUserIds: [user.id] },
  );
  refresh(org.slug);
  return { ok: true };
}

/** Look up the announcement, then check the caller's rights in ITS organisation (never a client-supplied org). */
async function loadForWrite(rawId: string) {
  const id = idSchema.safeParse(rawId);
  if (!id.success) return null;
  const a = await db.announcement.findUnique({ where: { id: id.data }, include: { organisation: { select: { slug: true } } } });
  if (!a) return null;
  const { user } = await requireOrgAction(a.organisationId, "manage_announcements");
  return { ...a, actorId: user.id };
}

export async function updateAnnouncement(announcementId: string, _prev: AnnouncementState, formData: FormData): Promise<AnnouncementState> {
  const a = await loadForWrite(announcementId);
  if (!a) return fail("Announcement not found.");
  const parsed = announcementSchema.safeParse({ title: formData.get("title"), body: formData.get("body") });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0] ?? "form")] ??= i.message;
    return { fieldErrors };
  }
  await db.announcement.update({ where: { id: a.id }, data: parsed.data });
  refresh(a.organisation.slug);
  return { ok: true };
}

export async function setAnnouncementPinned(announcementId: string, pinned: boolean): Promise<AnnouncementState> {
  const a = await loadForWrite(announcementId);
  if (!a) return fail("Announcement not found.");
  if (pinned) {
    const count = await db.announcement.count({ where: { organisationId: a.organisationId, pinned: true, id: { not: a.id } } });
    if (!canPin(count, false)) return fail(`You can pin at most ${MAX_PINNED} announcements. Unpin one first.`);
  }
  await db.announcement.update({ where: { id: a.id }, data: { pinned } });
  refresh(a.organisation.slug);
  return { ok: true };
}

export async function deleteAnnouncement(announcementId: string): Promise<AnnouncementState> {
  const a = await loadForWrite(announcementId);
  if (!a) return fail("Announcement not found.");
  await db.$transaction(async (tx) => {
    await tx.announcement.delete({ where: { id: a.id } });
    await logAudit({ actorId: a.actorId, organisationId: a.organisationId, action: "announcement.delete", targetType: "ANNOUNCEMENT", targetId: a.id, meta: { title: a.title } }, tx);
  });
  refresh(a.organisation.slug);
  return { ok: true };
}
