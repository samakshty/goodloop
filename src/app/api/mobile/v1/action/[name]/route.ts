// OWNER: Saransh. The Android app's writes. Each name maps to the website's own Server Action, so validation and
// permission checks are exactly the same as on the web. Only listed actions can be called.
import { signOut } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";
import { setOrganisationStatus } from "@/features/admin/org-actions";
import { removeEvent, setOrganiserStatus } from "@/features/admin/actions";
import { createAnnouncement, deleteAnnouncement, setAnnouncementPinned, updateAnnouncement } from "@/features/announcements/actions";
import { loginAction, signupAction } from "@/features/auth/actions";
import { changePassword, updateProfile } from "@/features/auth/profile-actions";
import { deleteMessage, listMessages, markChatRead, muteMember, reportMessage, sendMessage, setChatBan, unmuteMember } from "@/features/chat/actions";
import { removeDrive, saveDriveGoal, updateCollected } from "@/features/drives/actions";
import { createEvent, declineRegistration, deleteEvent, duplicateEvent, setEventStatus, updateEvent } from "@/features/events/actions";
import { recordAttendance } from "@/features/hours/actions";
import { markAllNotificationsRead, markNotificationRead } from "@/features/notifications/actions";
import { createOrganisation } from "@/features/organisations/actions/create";
import { acceptInvite, createInvite, revokeInvite } from "@/features/organisations/actions/invites";
import { cancelRequest, joinOrganisation, leaveOrganisation, requestToJoin } from "@/features/organisations/actions/membership";
import {
  approveRequest, archiveOrganisation, banMember, changeMemberRole, denyRequest, removeMember, transferOwnership, unbanMember, updateOrgSettings,
} from "@/features/organisations/manage/actions";
import { submitGrievance } from "@/features/privacy/grievance-actions";
import { deleteMyAccount, removeNominee, saveNominee, setConsent, setHiddenFromList } from "@/features/privacy/actions";
import { cancelRegistration, registerInterest } from "@/features/registrations/actions";
import { createReportForm, resolveReport } from "@/features/reports/actions";
import { decodeArgs } from "@/features/mobile/args";
import { ApiError, errorResponse, json, redirectPath } from "@/features/mobile/respond";

export const dynamic = "force-dynamic";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Action = (...args: any[]) => Promise<unknown>;

/** Callable without a session. */
const PUBLIC: Record<string, Action> = {
  loginAction,
  signupAction,
  submitGrievance,
  signOut: async () => void (await signOut({ redirect: false })),
};

const SIGNED_IN: Record<string, Action> = {
  setOrganisationStatus, removeEvent, setOrganiserStatus,
  createAnnouncement, deleteAnnouncement, setAnnouncementPinned, updateAnnouncement,
  changePassword, updateProfile,
  deleteMessage, listMessages, markChatRead, muteMember, reportMessage, sendMessage, setChatBan, unmuteMember,
  removeDrive, saveDriveGoal, updateCollected,
  createEvent, declineRegistration, deleteEvent, duplicateEvent, setEventStatus, updateEvent,
  recordAttendance,
  markAllNotificationsRead, markNotificationRead,
  createOrganisation, acceptInvite, createInvite, revokeInvite,
  cancelRequest, joinOrganisation, leaveOrganisation, requestToJoin,
  approveRequest, archiveOrganisation, banMember, changeMemberRole, denyRequest, removeMember, transferOwnership, unbanMember, updateOrgSettings,
  deleteMyAccount, removeNominee, saveNominee, setConsent, setHiddenFromList,
  cancelRegistration, registerInterest,
  createReportForm, resolveReport,
};

/** These finish by redirecting when they succeed. For every other action a redirect to "/" means "not allowed". */
const REDIRECTS_ON_SUCCESS = new Set(["loginAction", "signupAction", "deleteMyAccount", "createEvent", "updateEvent", "duplicateEvent", "deleteEvent", "createOrganisation"]);

export async function POST(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  try {
    // A custom header cannot be sent cross-site without CORS approval, which we never give (CSRF protection).
    if (request.headers.get("x-goodloop-app") !== "android") throw new ApiError(403, "Not allowed.");
    const isPublic = Object.hasOwn(PUBLIC, name);
    const action = isPublic ? PUBLIC[name] : Object.hasOwn(SIGNED_IN, name) ? SIGNED_IN[name] : null;
    if (!action) throw new ApiError(404, "Unknown action.");
    if (!isPublic && !(await getCurrentUser())) throw new ApiError(401, "Please log in.");

    const body = (await request.json().catch(() => null)) as { args?: unknown } | null;
    if (!body || !Array.isArray(body.args)) throw new ApiError(400, "Invalid request.");

    try {
      return json({ result: (await action(...decodeArgs(body.args))) ?? null });
    } catch (e) {
      const to = redirectPath(e);
      if (to !== null && REDIRECTS_ON_SUCCESS.has(name) && !to.startsWith("/login") && !to.includes("pending=1")) {
        return json({ result: { redirect: to } });
      }
      throw e;
    }
  } catch (e) {
    return errorResponse(e);
  }
}
