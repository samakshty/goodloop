// OWNER: Aditya. View volunteers registered for an event with CSV export and decline management.
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  Mail,
  MapPin,
  Share2,
  User,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CauseBadge } from "@/features/discovery/cause";
import { EmptyState } from "@/components/brand";
import { TableWrap, tableStyles } from "@/components/dashboard";
import { DeclineRegistrationButton } from "@/features/events/DeclineRegistrationButton";
import { ExportCsvButton } from "@/features/events/ExportCsvButton";
import { requireEventManager } from "@/features/events/guard";
import { getSpotsLeft } from "@/features/events/types";
import { getRegistrationsForEvent } from "@/features/registrations/queries";

export default async function EventRegistrationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { event } = await requireEventManager(id);
  if (!event) notFound();

  const registrations = await getRegistrationsForEvent(event.id);
  const spotsLeft = getSpotsLeft(event.capacity, registrations.length);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          <Link
            href="/organiser"
            className="inline-flex min-h-8 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to Dashboard
          </Link>
          <div className="pt-1">
            <CauseBadge cause={event.cause} />
          </div>
          <h1 className="text-h2 break-words">{event.title}</h1>
          <p className="text-sm text-muted-foreground">
            Volunteer roster and registration management
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportCsvButton
            eventTitle={event.title}
            registrations={registrations}
          />
          <Button asChild variant="outline" size="sm">
            <Link href={`/events/${event.id}`} target="_blank">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              Public View
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/organiser/${event.id}/edit`}>Edit Event</Link>
          </Button>
        </div>
      </div>

      {/* Event Details Summary */}
      <Card>
        <CardContent className="grid gap-3 pt-6 text-sm text-muted-foreground sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
            <span>{format(event.startsAt, "EEE d MMM yyyy, h:mm a")}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{event.address}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0" aria-hidden />
            <span>
              {registrations.length} registered
              {event.capacity !== null ? (
                spotsLeft === 0 ? (
                  <span className="ml-1 font-semibold text-destructive">
                    (Full • 0 spots left)
                  </span>
                ) : (
                  <span className="ml-1 text-muted-foreground">
                    / {event.capacity} capacity ({spotsLeft} spots left)
                  </span>
                )
              ) : (
                " (unlimited capacity)"
              )}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Registrations List */}
      <section aria-labelledby="registrations-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="registrations-heading" className="text-h3">
            Registered Volunteers ({registrations.length})
          </h2>
        </div>

        {registrations.length === 0 ? (
          <EmptyState
            title="No volunteers registered yet"
            description="Volunteers who sign up for this opportunity will appear here in your roster."
            action={
              <Button asChild size="sm" variant="outline">
                <Link href={`/events/${event.id}`} target="_blank"><Share2 className="h-3.5 w-3.5" aria-hidden />View Public Listing</Link>
              </Button>
            }
          />
        ) : (
          <>
            <ul className="space-y-3 md:hidden">
              {registrations.map((reg) => (
                <li key={reg.id} className="space-y-2 rounded-2xl border bg-card p-4 shadow-soft">
                  <p className="flex items-center gap-2 font-medium">
                    <User className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="break-words">{reg.userName ?? "Anonymous"}</span>
                  </p>
                  <p className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <span className="break-all">{reg.userEmail}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">Registered {format(reg.createdAt, "dd MMM yyyy, HH:mm")}</p>
                  <div className="flex justify-end border-t pt-2">
                    <DeclineRegistrationButton eventId={event.id} registrationId={reg.id} volunteerName={reg.userName} />
                  </div>
                </li>
              ))}
            </ul>
            <TableWrap label="Registered volunteers" className="hidden md:block">
              <table className={tableStyles.table}>
                <thead className={tableStyles.thead}>
                  <tr>
                    <th scope="col" className={tableStyles.th}>Volunteer</th>
                    <th scope="col" className={tableStyles.th}>Email Address</th>
                    <th scope="col" className={tableStyles.th}>Registered On</th>
                    <th scope="col" className={`${tableStyles.th} text-right`}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((reg) => (
                    <tr key={reg.id} className={tableStyles.tr}>
                      <td className={`${tableStyles.td} font-medium`}>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" aria-hidden />
                          <span>{reg.userName ?? "Anonymous"}</span>
                        </div>
                      </td>
                      <td className={`${tableStyles.td} text-muted-foreground`}>
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4" aria-hidden />
                          <span>{reg.userEmail}</span>
                        </div>
                      </td>
                      <td className={`${tableStyles.td} text-muted-foreground`}>{format(reg.createdAt, "dd MMM yyyy, HH:mm")}</td>
                      <td className={`${tableStyles.td} text-right`}>
                        <DeclineRegistrationButton eventId={event.id} registrationId={reg.id} volunteerName={reg.userName} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          </>
        )}
      </section>
    </div>
  );
}
