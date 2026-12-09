import { cache } from "react";
import { notFound } from "next/navigation";
import { requireOrgRole } from "@/lib/org-session";
import { getOrgBySlug } from "./queries";

/** Org + the signed-in ADMIN+ member for a manage page. 404 for unknown slug; redirect for non-admins. */
export const getManageContext = cache(async (slug: string) => {
  const org = await getOrgBySlug(slug);
  if (!org) notFound();
  const { user, membership } = await requireOrgRole(org.id, "ADMIN");
  return { org, user, membership };
});
