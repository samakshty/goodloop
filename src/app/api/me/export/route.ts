// OWNER: Saransh. GET /api/me/export: download my data as JSON (#91).
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { buildDataExport } from "@/features/privacy/rules";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const [registrations, memberships, messages, reports, notifications] = await Promise.all([
    db.registration.findMany({ where: { userId: user.id }, select: { createdAt: true, event: { select: { id: true, title: true, startsAt: true } } } }),
    db.organisationMember.findMany({ where: { userId: user.id }, select: { role: true, status: true, hiddenFromList: true, joinedAt: true, organisation: { select: { name: true, slug: true } } } }),
    db.message.findMany({ where: { authorId: user.id }, select: { createdAt: true, body: true, deletedAt: true, organisation: { select: { name: true } } }, orderBy: { createdAt: "asc" }, take: 5000 }),
    db.report.findMany({ where: { reporterId: user.id }, select: { createdAt: true, targetType: true, reason: true, details: true, status: true } }),
    db.notification.findMany({ where: { userId: user.id }, select: { createdAt: true, title: true, body: true }, orderBy: { createdAt: "desc" }, take: 500 }),
  ]);
  const data = buildDataExport({ user, registrations, memberships, messages, reports, notifications });
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="goodloop-my-data.json"',
      "Cache-Control": "no-store",
    },
  });
}
