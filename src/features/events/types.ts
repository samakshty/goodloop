// OWNER: Aditya. Shared contract: everyone imports Event and CAUSES from here.
export const CAUSES = ["ENVIRONMENT", "EDUCATION", "HEALTH", "COMMUNITY", "ANIMALS", "OTHER"] as const;
export type Cause = (typeof CAUSES)[number];

export const EVENT_STATUSES = ["DRAFT", "PUBLISHED", "CANCELLED"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export type Event = {
  id: string;
  title: string;
  description: string;
  cause: Cause;
  startsAt: Date;
  endsAt: Date | null;
  address: string;
  lat: number;
  lng: number;
  capacity: number | null;
  organiserId: string;
  organisationId?: string | null;
  status?: EventStatus;
  createdAt?: Date;
  /** Public badge info; only set for verified, non-archived organisations. */
  organisation?: { name: string; slug: string } | null;
  organiser?: {
    id?: string;
    name: string | null;
    email: string;
  };
};

/** Compute spots remaining from capacity and registrations. Returns null if unlimited. */
export function getSpotsLeft(capacity: number | null, registrationCount: number): number | null {
  if (capacity === null) return null;
  return Math.max(0, capacity - registrationCount);
}

