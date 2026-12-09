// Pure slug helpers for organisations (no DB).
export const RESERVED_SLUGS = new Set([
  "new", "manage", "admin", "api", "settings", "invite", "invites", "me", "login", "signup",
  "events", "organiser", "orgs", "organisations", "search", "edit", "create", "null", "undefined",
]);

export const SLUG_MIN = 3;
export const SLUG_MAX = 40;

/** "Green Hands Club!" -> "green-hands-club". */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
}

/** Returns an error message, or null when the slug is acceptable. */
export function slugError(slug: string): string | null {
  if (slug.length < SLUG_MIN) return `Web address must be at least ${SLUG_MIN} characters`;
  if (slug.length > SLUG_MAX) return `Web address cannot exceed ${SLUG_MAX} characters`;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return "Use lowercase letters, numbers and single hyphens only";
  if (RESERVED_SLUGS.has(slug)) return "That web address is reserved, please choose another";
  return null;
}
