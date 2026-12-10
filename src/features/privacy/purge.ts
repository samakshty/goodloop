// OWNER: Saransh. Retention purge (DB). NOT scheduled: called by scripts/purge-retention.ts. Dry run unless execute is true.
import { db } from "@/lib/db";
import { deleteAccount } from "./delete";
import { purgePlan, auditRetentionIsLawful, RETENTION_DAYS } from "./retention";

export type PurgeReport = Record<"notifications" | "messages" | "auditLogs" | "grievances" | "inactiveUsers", number>;

export async function purgeRetention(opts: { execute: boolean; now?: Date }): Promise<PurgeReport> {
  if (!auditRetentionIsLawful(RETENTION_DAYS.auditLog)) throw new Error("Audit retention is below the one-year legal minimum");
  const p = purgePlan(opts.now);
  const where = {
    notifications: { readAt: { not: null, lt: p.notifications } },
    messages: { createdAt: { lt: p.messages } },
    auditLogs: { createdAt: { lt: p.auditLogs } },
    grievances: { status: { in: ["RESOLVED", "REJECTED"] as ("RESOLVED" | "REJECTED")[] }, resolvedAt: { lt: p.grievances } },
  };
  const inactive = await db.user.findMany({
    where: {
      role: { not: "ADMIN" },
      email: { not: "deleted-user@goodloop.invalid" },
      createdAt: { lt: p.inactiveUsers },
      OR: [{ lastActiveAt: null }, { lastActiveAt: { lt: p.inactiveUsers } }],
    },
    select: { id: true },
  });

  if (!opts.execute) {
    return {
      notifications: await db.notification.count({ where: where.notifications }),
      messages: await db.message.count({ where: where.messages }),
      auditLogs: await db.auditLog.count({ where: where.auditLogs }),
      grievances: await db.grievance.count({ where: where.grievances }),
      inactiveUsers: inactive.length,
    };
  }
  const notifications = (await db.notification.deleteMany({ where: where.notifications })).count;
  const messages = (await db.message.deleteMany({ where: where.messages })).count;
  const auditLogs = (await db.auditLog.deleteMany({ where: where.auditLogs })).count;
  const grievances = (await db.grievance.deleteMany({ where: where.grievances })).count;
  let inactiveUsers = 0;
  for (const u of inactive) if ((await deleteAccount(u.id)).ok) inactiveUsers++; // skips sole owners; they stay until ownership moves
  return { notifications, messages, auditLogs, grievances, inactiveUsers };
}
