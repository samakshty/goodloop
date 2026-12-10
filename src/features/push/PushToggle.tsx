"use client";
// OWNER: Saransh. "Notifications on this device" switch. Permission is only requested after the person presses it.
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { isMyPushSubscription, removePushSubscription, savePushSubscription } from "./actions";

type State = "loading" | "unsupported" | "blocked" | "off" | "on";

function keyBytes(base64url: string) {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function PushToggle({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState("unsupported");
      if (Notification.permission === "denied") return setState("blocked");
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      setState(sub && (await isMyPushSubscription(sub.endpoint)) ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (state === "on") {
        if (existing) {
          await removePushSubscription(existing.endpoint);
          await existing.unsubscribe();
        }
        setState("off");
      } else {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") return setState(permission === "denied" ? "blocked" : "off");
        const sub = existing ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
        const { ok } = await savePushSubscription(sub.toJSON());
        if (!ok) throw new Error("not saved");
        setState("on");
      }
    } catch {
      setError("Could not change notifications. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading" || state === "unsupported") return null;
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0 space-y-1">
          <p className="font-semibold">Notifications on this device</p>
          <p className="text-sm text-muted-foreground">
            {state === "blocked"
              ? "Blocked. Allow notifications for GoodLoop in your phone or browser settings, then reload."
              : "Get announcements and updates as they happen. They are delivered through your browser maker's push service, and you can turn this off at any time."}
          </p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        {state !== "blocked" && (
          <Button type="button" size="sm" variant={state === "on" ? "outline" : "default"} onClick={toggle} disabled={busy}>
            {state === "on" ? "Turn off" : "Turn on"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
