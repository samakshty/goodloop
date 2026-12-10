"use client";
// Contract: <LocationPicker value onChange />. Click the map to drop the pin, or type coordinates.
// Leaflet needs the browser, so the real map is loaded with next/dynamic (ssr: false).

import { useState } from "react";
import dynamic from "next/dynamic";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type LatLng = { lat: number; lng: number };

const Inner = dynamic(() => import("./LocationPickerInner").then((m) => m.LocationPickerInner), {
  ssr: false,
  loading: () => <div className="h-64 w-full animate-pulse rounded-2xl bg-muted sm:h-80" aria-busy="true" />,
});

/** The number typed, or null while the box is empty or out of range. */
function parseCoord(raw: string, max: number): number | null {
  const n = Number(raw);
  return raw.trim() !== "" && Number.isFinite(n) && Math.abs(n) <= max ? n : null;
}

export function LocationPicker({ value, onChange }: { value?: LatLng; onChange: (v: LatLng) => void }) {
  const [manual, setManual] = useState(false);
  // What has been typed, so a half-filled or emptied box is not turned into a made-up coordinate.
  const [draft, setDraft] = useState<{ lat?: string; lng?: string }>({});

  const shown = (axis: "lat" | "lng") => draft[axis] ?? String(value?.[axis] ?? "");

  const updateCoord = (axis: "lat" | "lng", raw: string) => {
    const next = { ...draft, [axis]: raw };
    setDraft(next);
    const lat = parseCoord(next.lat ?? String(value?.lat ?? ""), 90);
    const lng = parseCoord(next.lng ?? String(value?.lng ?? ""), 180);
    if (lat !== null && lng !== null) onChange({ lat, lng });
  };

  const pickOnMap = (v: LatLng) => {
    setDraft({});
    onChange(v);
  };

  return (
    <div className="space-y-2">
      <Inner value={value} onChange={pickOnMap} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={() => setManual((m) => !m)}
          className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {manual ? "Hide manual coordinates" : "Enter coordinates manually (keyboard option)"}
        </button>
      </div>
      {manual && (
        <div className="grid gap-3 rounded-xl border bg-secondary/40 p-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="manual-lat" className="text-xs">Latitude (-90 to 90)</Label>
            <Input
              id="manual-lat"
              type="number"
              step="any"
              min={-90}
              max={90}
              value={shown("lat")}
              placeholder="e.g. 12.9716"
              onChange={(e) => updateCoord("lat", e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="manual-lng" className="text-xs">Longitude (-180 to 180)</Label>
            <Input
              id="manual-lng"
              type="number"
              step="any"
              min={-180}
              max={180}
              value={shown("lng")}
              placeholder="e.g. 77.5946"
              onChange={(e) => updateCoord("lng", e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
