// OWNER: Saransh. Pure report rules (no DB, no Next). Used by actions.ts and tested in rules.test.ts.
import { z } from "zod";
import { canViewer, type Viewer } from "@/features/organisations/permissions";

export const REPORT_TARGETS = ["MESSAGE", "ANNOUNCEMENT", "ORGANISATION", "USER"] as const;
export type ReportTargetType = (typeof REPORT_TARGETS)[number];

export const REPORT_REASONS = ["Spam", "Harassment or abuse", "Inappropriate content", "Scam or misleading", "Other"] as const;

export const reportInputSchema = z.object({
  targetType: z.enum(REPORT_TARGETS),
  targetId: z.string().trim().min(1).max(100),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(1000).default(""),
});
export type ReportInput = z.infer<typeof reportInputSchema>;

export type Decision = { ok: true } | { ok: false; reason: string };
const ok: Decision = { ok: true };
const deny = (reason: string): Decision => ({ ok: false, reason });

/**
 * Can this viewer report this target? Any signed-in user may report an organisation they can see or a user.
 * Messages need chat access (member or platform admin); announcements need announcement access.
 * Nobody reports themselves or their own content.
 */
export function canReport(c: {
  viewer: Viewer;
  targetType: ReportTargetType;
  /** author of the message/announcement, the user id for USER, or the creator for ORGANISATION is not used */
  targetAuthorId?: string | null;
  orgVisibility?: "PUBLIC" | "PRIVATE";
}): Decision {
  const { viewer } = c;
  if (!viewer.userId) return deny("Sign in to report");
  if (c.targetAuthorId && c.targetAuthorId === viewer.userId) return deny("You can't report yourself or your own content");
  switch (c.targetType) {
    case "MESSAGE":
      return canViewer("read_chat", viewer) ? ok : deny("Only members can report chat messages");
    case "ANNOUNCEMENT":
      return canViewer("read_announcements", viewer, { visibility: c.orgVisibility }) ? ok : deny("You can't see this announcement");
    case "ORGANISATION":
      return canViewer("view_profile", viewer, { visibility: c.orgVisibility }) ? ok : deny("You can't see this organisation");
    case "USER":
      return ok;
  }
}

export const RESOLUTION_ACTIONS = ["REMOVE_CONTENT", "SUSPEND_ORG", "BAN_USER", "DISMISS"] as const;
export type ResolutionAction = (typeof RESOLUTION_ACTIONS)[number];

export const resolveInputSchema = z.object({
  reportId: z.string().min(1),
  action: z.enum(RESOLUTION_ACTIONS),
  note: z.string().trim().max(500).default(""),
});

/** Which resolution buttons make sense for a report. */
export function availableResolutions(c: { targetType: ReportTargetType; hasOrg: boolean }): ResolutionAction[] {
  const out: ResolutionAction[] = [];
  if (c.targetType === "MESSAGE" || c.targetType === "ANNOUNCEMENT") out.push("REMOVE_CONTENT");
  if (c.hasOrg) out.push("SUSPEND_ORG");
  if (c.targetType !== "ORGANISATION") out.push("BAN_USER");
  out.push("DISMISS");
  return out;
}

/** Validate a resolution before applying it. `subjectUser` is the author (message/announcement) or the reported user. */
export function planResolution(c: {
  action: ResolutionAction;
  targetType: ReportTargetType;
  hasOrg: boolean;
  status: "OPEN" | "RESOLVED" | "DISMISSED";
  actorId: string;
  subjectUser?: { id: string; role: "USER" | "ORGANISER" | "ADMIN"; bannedAt: Date | null } | null;
}): Decision {
  if (c.status !== "OPEN") return deny("This report is already handled");
  if (!availableResolutions(c).includes(c.action)) return deny("That action doesn't apply to this report");
  if (c.action === "BAN_USER") {
    const u = c.subjectUser;
    if (!u) return deny("The reported user no longer exists");
    if (u.id === c.actorId) return deny("You can't ban yourself");
    if (u.role === "ADMIN") return deny("Platform admins can't be banned here");
    if (u.bannedAt) return deny("Already banned");
  }
  return ok;
}
