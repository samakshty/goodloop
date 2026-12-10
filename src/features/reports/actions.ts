"use server";
// OWNER: Saransh. Create reports (any signed-in user) and resolve them (platform ADMIN only). #89
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { getCurrentUser, requireRole } from "@/lib/session";
import { getOrgMembership } from "@/lib/org-session";
import { applyOrgStatus } from "@/features/admin/org-status";
import { pushToUsers } from "@/features/push/send";
import { canReport, planResolution, reportInputSchema, resolveInputSchema, type ReportTargetType } from "./rules";

export type ReportState = { ok?: boolean; error?: string } | undefined;

/** Look up what a report points at: owning org, author, and the org's visibility. */
async function describeTarget(type: ReportTargetType, id: string) {
  switch (type) {
    case "MESSAGE": {
      const m = await db.message.findUnique({
        where: { id },
        select: { organisationId: true, authorId: true, deletedAt: true, organisation: { select: { visibility: true } } },
      });
      return m && !m.deletedAt ? { orgId: m.organisationId, authorId: m.authorId, visibility: m.organisation.visibility } : null;
    }
    case "ANNOUNCEMENT": {
      const a = await db.announcement.findUnique({
        where: { id },
        select: { organisationId: true, authorId: true, organisation: { select: { visibility: true } } },
      });
      return a ? { orgId: a.organisationId, authorId: a.authorId, visibility: a.organisation.visibility } : null;
    }
    case "ORGANISATION": {
      const o = await db.organisation.findUnique({ where: { id }, select: { id: true, visibility: true } });
      return o ? { orgId: o.id, authorId: null, visibility: o.visibility } : null;
    }
    case "USER": {
      const u = await db.user.findUnique({ where: { id }, select: { id: true } });
      return u ? { orgId: null, authorId: u.id, visibility: undefined } : null;
    }
  }
}

/**
 * Any signed-in user can report. Duplicate reports (same reporter + target) are blocked.
 * Usable directly or with useActionState (prevState, FormData) via createReportForm.
 */
export async function createReport(input: unknown): Promise<ReportState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to report" };
  const parsed = reportInputSchema.safeParse(input);
  if (!parsed.success) return { error: "Choose a reason (details up to 1000 characters)" };
  const { targetType, targetId, reason, details } = parsed.data;

  const target = await describeTarget(targetType, targetId);
  if (!target) return { error: "That content no longer exists" };
  const membership = target.orgId ? await getOrgMembership(target.orgId, user.id) : null;
  const decision = canReport({
    viewer: { userId: user.id, platformRole: user.role, membership },
    targetType,
    targetAuthorId: target.authorId,
    orgVisibility: target.visibility,
  });
  if (!decision.ok) return { error: decision.reason };

  const existing = await db.report.findUnique({
    where: { reporterId_targetType_targetId: { reporterId: user.id, targetType, targetId } },
    select: { id: true },
  });
  if (existing) return { error: "You already reported this" };
  try {
    await db.report.create({
      data: { organisationId: target.orgId, reporterId: user.id, targetType, targetId, reason, details },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "You already reported this" };
    throw e;
  }
  revalidatePath("/admin/reports");
  return { ok: true };
}

/** useActionState adapter; the hidden inputs carry targetType and targetId. */
export async function createReportForm(_prev: ReportState, formData: FormData): Promise<ReportState> {
  return createReport({
    targetType: formData.get("targetType"),
    targetId: formData.get("targetId"),
    reason: formData.get("reason"),
    details: formData.get("details") ?? "",
  });
}

/** Admin queue action: remove content, suspend org, ban user or dismiss. Every outcome is audited. */
export async function resolveReport(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const parsed = resolveInputSchema.safeParse({
    reportId: formData.get("reportId"),
    action: formData.get("action"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) throw new Error("Invalid input");
  const { reportId, action, note } = parsed.data;

  let suspended: Awaited<ReturnType<typeof applyOrgStatus>> | undefined;
  await db.$transaction(async (tx) => {
    const report = await tx.report.findUnique({ where: { id: reportId } });
    if (!report) throw new Error("Report not found");

    // The user responsible for the content (or the reported user).
    let authorId: string | null = null;
    if (report.targetType === "MESSAGE") authorId = (await tx.message.findUnique({ where: { id: report.targetId }, select: { authorId: true } }))?.authorId ?? null;
    else if (report.targetType === "ANNOUNCEMENT") authorId = (await tx.announcement.findUnique({ where: { id: report.targetId }, select: { authorId: true } }))?.authorId ?? null;
    else if (report.targetType === "USER") authorId = report.targetId;
    const subjectUser = authorId ? await tx.user.findUnique({ where: { id: authorId }, select: { id: true, role: true, bannedAt: true } }) : null;

    const plan = planResolution({
      action, targetType: report.targetType, hasOrg: !!report.organisationId, status: report.status, actorId: admin.id, subjectUser,
    });
    if (!plan.ok) throw new Error(plan.reason);

    const meta = { reportId, reason: report.reason, note };
    if (action === "REMOVE_CONTENT") {
      if (report.targetType === "MESSAGE") {
        await tx.message.updateMany({ where: { id: report.targetId, deletedAt: null }, data: { deletedAt: new Date(), deletedById: admin.id } });
        await logAudit({ actorId: admin.id, organisationId: report.organisationId, action: "message.delete", targetType: "MESSAGE", targetId: report.targetId, meta }, tx);
      } else {
        await tx.announcement.deleteMany({ where: { id: report.targetId } });
        await logAudit({ actorId: admin.id, organisationId: report.organisationId, action: "announcement.delete", targetType: "ANNOUNCEMENT", targetId: report.targetId, meta }, tx);
      }
    } else if (action === "SUSPEND_ORG") {
      suspended = await applyOrgStatus(tx, { orgId: report.organisationId!, to: "SUSPENDED", reason: note || `Report: ${report.reason}`, actorId: admin.id });
    } else if (action === "BAN_USER") {
      await tx.user.update({ where: { id: subjectUser!.id }, data: { bannedAt: new Date() } });
      await logAudit({ actorId: admin.id, organisationId: report.organisationId, action: "user.ban", targetType: "USER", targetId: subjectUser!.id, meta }, tx);
    }

    const dismissed = action === "DISMISS";
    await tx.report.update({
      where: { id: reportId },
      data: { status: dismissed ? "DISMISSED" : "RESOLVED", resolvedById: admin.id, resolvedAt: new Date(), resolution: dismissed ? note || "dismissed" : action },
    });
    await logAudit(
      { actorId: admin.id, organisationId: report.organisationId, action: dismissed ? "report.dismiss" : "report.resolve", targetType: "REPORT", targetId: reportId, meta: { ...meta, action } },
      tx,
    );
  });
  if (suspended) await pushToUsers(suspended.userIds, suspended.notice);
  revalidatePath("/admin/reports");
  revalidatePath("/admin");
}
