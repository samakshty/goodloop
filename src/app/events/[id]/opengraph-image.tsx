// OWNER: Anousha. Per-event share card (title, date, cause). Falls back to a generic card for unknown events.
import { ImageResponse } from "next/og";
import { format } from "date-fns";
import { causeLabel } from "@/features/discovery/cause";
import { getEventById } from "@/features/discovery/queries";
import { truncate } from "@/features/discovery/seo";
import { SITE_NAME } from "@/lib/site";

export const alt = "GoodLoop volunteering event";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await getEventById(id); // published only
  const title = event ? truncate(event.title, 90) : "Volunteering event";
  const line = event ? `${causeLabel(event.cause)} · ${format(event.startsAt, "EEE d MMM yyyy")}` : SITE_NAME;
  const place = event ? truncate(event.address, 80) : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          color: "white",
          background: "linear-gradient(135deg, #03130e 0%, #064e3b 55%, #0f8a5f 100%)",
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 700, color: "#a7f3d0" }}>{SITE_NAME}</div>
        <div style={{ fontSize: 76, fontWeight: 800, marginTop: 32, lineHeight: 1.1 }}>{title}</div>
        <div style={{ fontSize: 40, marginTop: 36 }}>{line}</div>
        {place && <div style={{ fontSize: 30, marginTop: 12, color: "#a7f3d0" }}>{place}</div>}
      </div>
    ),
    size,
  );
}
