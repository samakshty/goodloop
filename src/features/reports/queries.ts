// OWNER: Saransh. Admin-only: call only from a page that did requireRole("ADMIN").
import { db } from "@/lib/db";

/** Reports with a preview of what they point at. Open first, then recent handled ones. */
export async function getReportQueue() {
  const [open, handled] = await Promise.all([
    db.report.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "asc" },
      take: 100,
      include: { reporter: { select: { name: true, email: true } }, organisation: { select: { name: true, slug: true } } },
    }),
    db.report.findMany({
      where: { status: { not: "OPEN" } },
      orderBy: { resolvedAt: "desc" },
      take: 20,
      include: { reporter: { select: { name: true, email: true } }, organisation: { select: { name: true, slug: true } } },
    }),
  ]);
  const reports = [...open, ...handled];
  const ids = (t: string) => reports.filter((r) => r.targetType === t).map((r) => r.targetId);
  const [messages, announcements, users] = await Promise.all([
    db.message.findMany({ where: { id: { in: ids("MESSAGE") } }, select: { id: true, body: true, deletedAt: true } }),
    db.announcement.findMany({ where: { id: { in: ids("ANNOUNCEMENT") } }, select: { id: true, title: true } }),
    db.user.findMany({ where: { id: { in: ids("USER") } }, select: { id: true, name: true, email: true } }),
  ]);
  const preview = (r: (typeof reports)[number]) => {
    switch (r.targetType) {
      case "MESSAGE": {
        const m = messages.find((x) => x.id === r.targetId);
        return m ? (m.deletedAt ? "[removed message]" : m.body) : "[message gone]";
      }
      case "ANNOUNCEMENT":
        return announcements.find((x) => x.id === r.targetId)?.title ?? "[announcement gone]";
      case "ORGANISATION":
        return r.organisation?.name ?? "[organisation gone]";
      case "USER": {
        const u = users.find((x) => x.id === r.targetId);
        return u ? (u.name ?? u.email) : "[user gone]";
      }
    }
  };
  return reports.map((r) => ({ ...r, preview: preview(r) }));
}
