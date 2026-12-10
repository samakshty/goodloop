// OWNER: Saransh. Shared plumbing for the Android app's API. Pages and actions signal "not signed in / not allowed /
// not found" by throwing Next's redirect and notFound errors; here those become HTTP status codes.
import { NextResponse } from "next/server";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The path a thrown Next redirect points to, or null. */
export function redirectPath(e: unknown): string | null {
  const digest = (e as { digest?: unknown })?.digest;
  if (typeof digest !== "string" || !digest.startsWith("NEXT_REDIRECT")) return null;
  return digest.split(";")[2] ?? "/";
}

const isNotFound = (e: unknown) => {
  const digest = (e as { digest?: unknown })?.digest;
  return typeof digest === "string" && (digest === "NEXT_NOT_FOUND" || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK;404"));
};

export function errorResponse(e: unknown) {
  if (e instanceof ApiError) return json({ error: e.message }, e.status);
  const to = redirectPath(e);
  if (to?.startsWith("/login")) return json({ error: "Please log in." }, 401);
  if (to?.includes("pending=1")) return json({ error: "Your organiser account is waiting for approval." }, 403);
  if (to !== null) return json({ error: "You don't have access to this." }, 403);
  if (isNotFound(e)) return json({ error: "Not found." }, 404);
  console.error("[mobile-api]", e);
  // Plain Errors carry messages written for people; anything else (Prisma etc.) stays private.
  const message = e instanceof Error && e.constructor === Error ? e.message : "Something went wrong. Please try again.";
  return json({ error: message }, 400);
}
