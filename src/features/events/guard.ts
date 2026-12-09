// OWNER: Aditya. Server guard for managing an existing event (#74). Used by every action and organiser page.
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { getManageableEvent } from "./queries";

/** Signed-in user who may manage the event (creator, or org admin/owner), else null event. */
export async function requireEventManager(eventId: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const event = await getManageableEvent(eventId, user);
  return { user, event };
}
