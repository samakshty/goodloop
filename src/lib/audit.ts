// OWNER: Saransh. The only writer of AuditLog rows. Pages and actions call logAudit; they never db.auditLog.create.
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { buildAuditEntry, type AuditInput } from "@/features/audit/entry";

export type { AuditAction, AuditInput } from "@/features/audit/entry";

/**
 * Record who did what. Pass `tx` to write inside the same transaction as the change itself:
 *   await db.$transaction(async (tx) => { await tx.x.update(...); await logAudit({...}, tx); });
 */
export async function logAudit(input: AuditInput, tx: Prisma.TransactionClient | typeof db = db) {
  const e = buildAuditEntry(input);
  await tx.auditLog.create({
    data: { ...e, meta: (e.meta ?? undefined) as Prisma.InputJsonValue | undefined },
  });
}
