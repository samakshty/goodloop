"use client";

// The actual Leaflet map. Only ever loaded in the browser (see EventsMap.tsx).
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { format } from "date-fns";
import { CAUSE_META, CauseBadge } from "@/features/discovery/cause";
import type { Event } from "@/features/events/types";

// A plain CSS teardrop pin, so we don't depend on Leaflet's default marker images (which break with bundlers).
export function makePin(color: string) {
  return L.divIcon({
    className: "",
    html: `<span style="display:block;width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:3px solid #fff;box-shadow:0 2px 8px rgba(40,20,0,.4);position:relative"><span style="position:absolute;inset:6px;border-radius:9999px;background:#fff"></span></span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 26],
    popupAnchor: [0, -26],
  });
}
export const pinIcon = makePin("hsl(24 85% 40%)");
const pinCache = new Map<string, L.DivIcon>();
const pinFor = (cause: Event["cause"]) => {
  const dot = CAUSE_META[cause].dot;
  let icon = pinCache.get(dot);
  if (!icon) pinCache.set(dot, (icon = makePin(dot)));
  return icon;
};

export const DEFAULT_CENTER: [number, number] = [28.6139, 77.209];

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 14);
    else if (points.length > 1) map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
  }, [map, points]);
  return null;
}

export function EventsMapInner({ events }: { events: Event[] }) {
  const points = useMemo(() => events.map((e) => [e.lat, e.lng] as [number, number]), [events]);

  return (
    <MapContainer
      center={points[0] ?? DEFAULT_CENTER}
      zoom={12}
      scrollWheelZoom={false}
      dragging={!L.Browser.mobile} // one-finger drags scroll the page on phones instead of getting trapped
      aria-label="Map of event locations"
      className="z-0 h-72 w-full rounded-2xl border shadow-soft sm:h-96 [&_.leaflet-popup-content-wrapper]:rounded-xl [&_.leaflet-popup-content-wrapper]:shadow-lift [&_.leaflet-popup-content]:m-3 [&_.leaflet-container]:font-sans"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={points} />
      {events.map((e) => (
        <Marker key={e.id} position={[e.lat, e.lng]} icon={pinFor(e.cause)}>
          <Popup>
            <div className="min-w-40 space-y-1.5">
              <CauseBadge cause={e.cause} />
              <br />
              <a href={`/events/${e.id}`} className="font-heading text-base font-semibold text-primary hover:underline">
                {e.title}
              </a>
              <p className="text-xs text-muted-foreground">{format(e.startsAt, "EEE d MMM, h:mm a")}</p>
              <p className="text-xs text-muted-foreground">{e.address}</p>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
