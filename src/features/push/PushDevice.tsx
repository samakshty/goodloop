"use client";
// OWNER: Saransh. Registers the service worker. When nobody is signed in, drops this device's push subscription
// so the next person using a shared phone never receives the previous person's notifications.
import { useEffect } from "react";

export function PushDevice({ signedIn }: { signedIn: boolean }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then(async (reg) => {
        if (!signedIn) await (await reg.pushManager?.getSubscription())?.unsubscribe();
      })
      .catch(() => undefined);
  }, [signedIn]);
  return null;
}
