// Thin adapters from manage actions to the notifications lane (#80). Never throws: a failed notification must not undo the change.
import { db } from "@/lib/db";
import { notifyJoinDecision as join, notifyRoleChanged as role } from "@/features/notifications/data";
import type { OrgRole } from "../permissions";

const orgRef = (id: string) => db.organisation.findUnique({ where: { id }, select: { id: true, name: true, slug: true } });

export async function notifyJoinDecision(c: { organisationId: string; userId: string; approved: boolean }) {
  try {
    const org = await orgRef(c.organisationId);
    if (org) await join(c.userId, org, c.approved);
  } catch (e) {
    console.error("[notify] join decision failed", e);
  }
}

export async function notifyRoleChanged(c: { organisationId: string; userId: string; role: OrgRole }) {
  try {
    const org = await orgRef(c.organisationId);
    if (org) await role(c.userId, org, c.role);
  } catch (e) {
    console.error("[notify] role change failed", e);
  }
}
