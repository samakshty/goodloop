// CSV export of attendance for one event. ADMIN+ of the organisation only; cells are formula-injection safe.
import { getEventRoster } from "@/features/hours/queries";
import { hoursCsv } from "@/features/hours/totals";
import { requireOrgBySlug } from "@/lib/org-session";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { org } = await requireOrgBySlug(slug, "ADMIN");
  const eventId = new URL(req.url).searchParams.get("event") ?? "";
  const data = eventId ? await getEventRoster(org.id, eventId) : null;
  if (!data) return new Response("Not found", { status: 404 });

  const safeTitle = data.event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "event";
  return new Response(hoursCsv(data.roster), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeTitle}-hours.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
