"use client";

// OWNER: Aditya. Event creation and editing form with sectioned layout and inline error UX.
import { useActionState, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  FileText,
  Info,
  MapPin,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CAUSE_META } from "@/features/discovery/cause";
import { LocationPicker, type LatLng } from "@/features/map/LocationPicker";
import { CAUSES, type Event } from "./types";
import type { EventActionState } from "./schema";

function toDateTimeLocalString(date?: Date | null): string {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EventForm({
  event,
  action,
  submitLabel = "Save Opportunity",
  organisations = [],
}: {
  event?: Partial<Event>;
  action: (state: EventActionState, formData: FormData) => Promise<EventActionState>;
  submitLabel?: string;
  /** Organisations the user may host events under (ADMIN or above). */
  organisations?: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [location, setLocation] = useState<LatLng | null>(
    event?.lat !== undefined && event?.lng !== undefined
      ? { lat: event.lat, lng: event.lng }
      : null
  );
  const [pinWarning, setPinWarning] = useState(false);

  const errId = (field: string) => `${field}-error`;
  const a11yProps = (field: keyof NonNullable<NonNullable<EventActionState>["fieldErrors"]>) =>
    state?.fieldErrors?.[field]
      ? { "aria-invalid": true as const, "aria-describedby": errId(field) }
      : {};

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!location) {
          e.preventDefault();
          setPinWarning(true);
        } else {
          setPinWarning(false);
        }
      }}
      className="space-y-6"
    >
      {state?.error && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">{state.error}</p>
            {state.fieldErrors && Object.keys(state.fieldErrors).length > 0 && (
              <p className="mt-1 text-xs opacity-90">
                Please check the highlighted fields below.
              </p>
            )}
          </div>
        </div>
      )}

      {/* SECTION 1: Basic Information */}
      <Card variant="elevated">
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" aria-hidden />
            <CardTitle as="h2" className="text-base font-semibold">
              1. Basic Information
            </CardTitle>
          </div>
          <p className="text-xs text-muted-foreground">
            Provide a clear title and details about what volunteers will do.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title" className="flex items-center gap-1">
              Event Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              name="title"
              defaultValue={event?.title ?? ""}
              placeholder="e.g. Community Tree Planting Drive"
              required
              {...a11yProps("title")}
              className={state?.fieldErrors?.title ? "border-destructive focus-visible:ring-destructive" : ""}
            />
            {state?.fieldErrors?.title && (
              <p id={errId("title")} role="alert" className="flex items-center gap-1 text-xs text-destructive">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden />
                {state.fieldErrors.title}
              </p>
            )}
          </div>

          {organisations.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="organisationId">Organisation</Label>
              <Select id="organisationId" name="organisationId" defaultValue={event?.organisationId ?? ""}>
                <option value="">None (independent event)</option>
                {organisations.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </Select>
              <p className="text-xs text-muted-foreground">
                Organisation admins can edit and manage the roster of events listed under it.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="cause" className="flex items-center gap-1">
              Cause Category <span className="text-destructive">*</span>
            </Label>
            <Select
              id="cause"
              name="cause"
              defaultValue={event?.cause ?? "COMMUNITY"}
              {...a11yProps("cause")}
              className={state?.fieldErrors?.cause ? "border-destructive" : ""}
            >
              {CAUSES.map((c) => (
                <option key={c} value={c}>
                  {CAUSE_META[c].label}
                </option>
              ))}
            </Select>
            {state?.fieldErrors?.cause && (
              <p id={errId("cause")} role="alert" className="flex items-center gap-1 text-xs text-destructive">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden />
                {state.fieldErrors.cause}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="flex items-center gap-1">
              Description <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={event?.description ?? ""}
              rows={4}
              maxLength={5000}
              placeholder="Describe the opportunity, activities, requirements, and what volunteers should bring..."
              required
              {...a11yProps("description")}
              className={state?.fieldErrors?.description ? "border-destructive" : ""}
            />
            {state?.fieldErrors?.description && (
              <p id={errId("description")} role="alert" className="flex items-center gap-1 text-xs text-destructive">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden />
                {state.fieldErrors.description}
              </p>
            )}
            <p className="text-right text-[11px] text-muted-foreground">
              Maximum 5,000 characters
            </p>
          </div>
        </CardContent>
      </Card>

      {/* SECTION 2: Date & Location */}
      <Card variant="elevated">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" aria-hidden />
            <CardTitle as="h2" className="text-base font-semibold">
              2. Date, Time &amp; Location
            </CardTitle>
          </div>
          <p className="text-xs text-muted-foreground">
            Set the event schedule and pinpoint the exact venue on the map.
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="startsAt" className="flex items-center gap-1">
                Starts At <span className="text-destructive">*</span>
              </Label>
              <Input
                id="startsAt"
                name="startsAt"
                type="datetime-local"
                defaultValue={toDateTimeLocalString(event?.startsAt)}
                required
                {...a11yProps("startsAt")}
                className={state?.fieldErrors?.startsAt ? "border-destructive" : ""}
              />
              {state?.fieldErrors?.startsAt && (
                <p id={errId("startsAt")} role="alert" className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden />
                  {state.fieldErrors.startsAt}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="endsAt">Ends At (Optional)</Label>
              <Input
                id="endsAt"
                name="endsAt"
                type="datetime-local"
                defaultValue={toDateTimeLocalString(event?.endsAt)}
                {...a11yProps("endsAt")}
                className={state?.fieldErrors?.endsAt ? "border-destructive" : ""}
              />
              {state?.fieldErrors?.endsAt && (
                <p id={errId("endsAt")} role="alert" className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden />
                  {state.fieldErrors.endsAt}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address" className="flex items-center gap-1">
              Venue / Street Address <span className="text-destructive">*</span>
            </Label>
            <Input
              id="address"
              name="address"
              defaultValue={event?.address ?? ""}
              placeholder="e.g. Cubbon Park Gate 2, Kasturba Road, Bengaluru"
              maxLength={200}
              required
              {...a11yProps("address")}
              className={state?.fieldErrors?.address ? "border-destructive" : ""}
            />
            {state?.fieldErrors?.address && (
              <p id={errId("address")} role="alert" className="flex items-center gap-1 text-xs text-destructive">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden />
                {state.fieldErrors.address}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              <MapPin className="h-4 w-4" aria-hidden />
              Pin Exact Location <span className="text-destructive">*</span>
            </Label>
            <p className="text-xs text-muted-foreground">
              {location
                ? `Selected Coordinates: ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`
                : "Click the map or enter coordinates manually below to place a pin for your venue."}
            </p>
            <LocationPicker
              value={location ?? undefined}
              onChange={(coords) => {
                setLocation(coords);
                setPinWarning(false);
              }}
            />
            <input type="hidden" name="lat" value={location?.lat ?? ""} />
            <input type="hidden" name="lng" value={location?.lng ?? ""} />
            {(pinWarning || state?.fieldErrors?.lat || state?.fieldErrors?.lng) && (
              <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden />
                {state?.fieldErrors?.lat ?? state?.fieldErrors?.lng ?? "Please place a pin on the map (or enter coordinates) before saving."}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* SECTION 3: Capacity & Visibility */}
      <Card variant="elevated">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" aria-hidden />
            <CardTitle as="h2" className="text-base font-semibold">
              3. Capacity &amp; Visibility
            </CardTitle>
          </div>
          <p className="text-xs text-muted-foreground">
            Manage attendee capacity and publishing status.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="capacity">Volunteer Capacity (Optional)</Label>
            <Input
              id="capacity"
              name="capacity"
              type="number"
              min={1}
              max={100000}
              defaultValue={event?.capacity ?? ""}
              placeholder="e.g. 25 (leave blank for unlimited)"
              {...a11yProps("capacity")}
              className={state?.fieldErrors?.capacity ? "border-destructive" : ""}
            />
            {state?.fieldErrors?.capacity ? (
              <p id={errId("capacity")} role="alert" className="flex items-center gap-1 text-xs text-destructive">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden />
                {state.fieldErrors.capacity}
              </p>
            ) : (
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Info className="h-3.5 w-3.5" aria-hidden />
                Volunteers won&apos;t be able to register once this limit is reached.
              </p>
            )}
          </div>

          {event?.id && (
            <div className="space-y-2">
              <Label htmlFor="status">Listing Status</Label>
              <Select
                id="status"
                name="status"
                defaultValue={event.status ?? "PUBLISHED"}
                {...a11yProps("status")}
                className={state?.fieldErrors?.status ? "border-destructive" : ""}
              >
                <option value="PUBLISHED">Published (visible on discovery)</option>
                <option value="DRAFT">Draft (hidden from volunteers)</option>
                <option value="CANCELLED">Cancelled (marked as cancelled)</option>
              </Select>
              {state?.fieldErrors?.status && (
                <p id={errId("status")} role="alert" className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden />
                  {state.fieldErrors.status}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button asChild variant="outline">
          <Link href="/organiser">Cancel</Link>
        </Button>
        <Button type="submit" variant="warm" disabled={pending}>
          {pending ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
