// OWNER: Saransh. Callers must check canViewAuditLog first (the pages below do).
import { db } from "@/lib/db";

export function getAuditLog(opts: { organisationId?: string; take?: number } = {}) {
  return db.auditLog.findMany({
    where: opts.organisationId ? { organisationId: opts.organisationId } : undefined,
    orderBy: { createdAt: "desc" },
    take: Math.min(opts.take ?? 100, 200),
    include: { actor: { select: { name: true, email: true } }, organisation: { select: { name: true } } },
  });
}
