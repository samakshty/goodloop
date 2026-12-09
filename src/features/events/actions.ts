"use server";

// OWNER: Aditya. Server actions for event lifecycle.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireApprovedOrganiser } from "@/lib/session";
import { notifyOrgMembers } from "@/features/notifications/data";
import { canAttachEventToOrg } from "./access";
import { requireEventManager } from "./guard";
import { eventSchema, type EventActionState } from "./schema";
import { EVENT_STATUSES, type EventStatus } from "./types";

function extractErrors(parsedError: import("zod").ZodError): {
  error: string;
  fieldErrors: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};
  let generalError = "Please correct the errors in the form.";

  for (const issue of parsedError.issues) {
    if (issue.path.length > 0) {
      const key = String(issue.path[0]);
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    } else {
      generalError = issue.message;
    }
  }

  return { error: generalError, fieldErrors };
}

/**
 * Resolve the organisation an event should belong to.
 * undefined = leave unchanged; null = independent; string = verified org id (user must be ADMIN+ there).
 */
async function resolveOrganisation(
  userId: string,
  requested: string | undefined,
  current: string | null,
): Promise<{ error: string } | { organisationId: string | null | undefined }> {
  if (requested === undefined) return { organisationId: current === null ? null : undefined };
  if (requested === "") return { organisationId: null };
  if (requested === current) return { organisationId: undefined };
  const org = await db.organisation.findUnique({
    where: { id: requested },
    select: {
      archivedAt: true,
      members: { where: { userId, status: "ACTIVE" }, select: { role: true } },
    },
  });
  const orgRole = org?.members[0]?.role ?? null;
  if (!org || !canAttachEventToOrg({ orgRole, archivedAt: org.archivedAt })) {
    return { error: "You can only add events to organisations where you are an admin." };
  }
  return { organisationId: requested };
}

export async function createEvent(
  _prevState: EventActionState,
  formData: FormData
): Promise<EventActionState> {
  const user = await requireApprovedOrganiser();

  const raw = Object.fromEntries(formData);
  const parsed = eventSchema.safeParse(raw);

  if (!parsed.success) {
    return extractErrors(parsed.error);
  }

  const org = await resolveOrganisation(user.id, parsed.data.organisationId, null);
  if ("error" in org) return { error: org.error, fieldErrors: { organisationId: org.error } };

  let created: { id: string; title: string } | null = null;
  try {
    created = await db.event.create({
      select: { id: true, title: true },
      data: {
        organisationId: org.organisationId ?? null,
        title: parsed.data.title,
        description: parsed.data.description,
        cause: parsed.data.cause,
        startsAt: parsed.data.startsAt,
        endsAt: parsed.data.endsAt ?? null,
        address: parsed.data.address,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
        capacity: parsed.data.capacity ?? null,
        status: parsed.data.status,
        organiserId: user.id,
      },
    });
  } catch (err) {
    console.error("Failed to create event:", err);
    return { error: "Failed to create event. Please try again." };
  }

  if (created && org.organisationId && parsed.data.status === "PUBLISHED") {
    try {
      const o = await db.organisation.findUnique({ where: { id: org.organisationId }, select: { name: true } });
      await notifyOrgMembers(
        org.organisationId,
        { type: "EVENT_CREATED", title: `${o?.name ?? "An organisation"} posted a new event: ${created.title}`, href: `/events/${created.id}` },
        { excludeUserIds: [user.id] },
      );
    } catch (err) {
      console.error("Failed to notify members:", err);
    }
  }

  revalidatePath("/organiser");
  revalidatePath("/events");
  redirect("/organiser");
}

export async function updateEvent(
  eventId: string,
  _prevState: EventActionState,
  formData: FormData
): Promise<EventActionState> {
  const { user, event: existing } = await requireEventManager(eventId);
  if (!existing) {
    return { error: "Event not found or you are not authorized to update it." };
  }

  const raw = Object.fromEntries(formData);
  const parsed = eventSchema.safeParse(raw);

  if (!parsed.success) {
    return extractErrors(parsed.error);
  }

  // If status was explicitly provided in the form, use it; otherwise preserve existing status
  const targetStatus = raw.status ? parsed.data.status : existing.status;

  const org = await resolveOrganisation(user.id, parsed.data.organisationId, existing.organisationId);
  if ("error" in org) return { error: org.error, fieldErrors: { organisationId: org.error } };

  try {
    await db.event.update({
      where: { id: eventId },
      data: {
        organisationId: org.organisationId,
        title: parsed.data.title,
        description: parsed.data.description,
        cause: parsed.data.cause,
        startsAt: parsed.data.startsAt,
        endsAt: parsed.data.endsAt ?? null,
        address: parsed.data.address,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
        capacity: parsed.data.capacity ?? null,
        status: targetStatus,
      },
    });
  } catch (err) {
    console.error("Failed to update event:", err);
    return { error: "Failed to update event. Please try again." };
  }

  revalidatePath("/organiser");
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/events");
  redirect("/organiser");
}

export async function setEventStatus(eventId: string, status: EventStatus) {
  if (!EVENT_STATUSES.includes(status)) {
    throw new Error("Invalid event status.");
  }

  const { event: existing } = await requireEventManager(eventId);
  if (!existing) {
    throw new Error("Unauthorized: you can only update events you manage.");
  }

  await db.event.update({
    where: { id: eventId },
    data: { status },
  });

  revalidatePath("/organiser");
  revalidatePath("/events");
  revalidatePath(`/events/${eventId}`);
}

export async function duplicateEvent(eventId: string) {
  const { user, event: existing } = await requireEventManager(eventId);
  if (!existing) {
    throw new Error("Unauthorized: you can only duplicate events you manage.");
  }

  await db.event.create({
    data: {
      title: `${existing.title} (Copy)`,
      description: existing.description,
      cause: existing.cause,
      startsAt: existing.startsAt,
      endsAt: existing.endsAt,
      address: existing.address,
      lat: existing.lat,
      lng: existing.lng,
      capacity: existing.capacity,
      status: "DRAFT",
      organiserId: user.id,
      organisationId: existing.organisationId,
    },
  });

  revalidatePath("/organiser");
  redirect("/organiser");
}

export async function declineRegistration(eventId: string, registrationId: string) {
  const { event } = await requireEventManager(eventId);
  if (!event) {
    throw new Error("Unauthorized: you can only manage registrations for events you manage.");
  }

  const result = await db.registration.deleteMany({
    where: { id: registrationId, eventId },
  });
  if (result.count === 0) {
    throw new Error("Registration not found for this event.");
  }

  revalidatePath(`/organiser/${eventId}/registrations`);
  revalidatePath("/organiser");
  revalidatePath(`/events/${eventId}`);
}

export async function deleteEvent(eventId: string) {
  const { event: existing } = await requireEventManager(eventId);
  if (!existing) {
    throw new Error("Unauthorized: you can only delete events you manage.");
  }

  await db.event.delete({ where: { id: eventId } });

  revalidatePath("/organiser");
  revalidatePath("/events");
  redirect("/organiser");
}
