"use client";

import { useEffect, useState } from "react";
import { offlineReady, refreshAmps, refreshApp } from "@/lib/offline/app";
import { forceOnline, useOnline } from "@/lib/offline/net";
import { syncAll } from "@/lib/offline/store";
import { useAuth } from "./AuthProvider";

/** Says when there's no connection, and catches up when there is one again. */
export default function OfflineBar() {
  const online = useOnline();
  const { user } = useAuth();
  const [ready, setReady] = useState(false);
  const id = user?.id;

  useEffect(() => {
    if (!online) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser storage, only readable after mount
      setReady(offlineReady());
      return;
    }
    void refreshApp()
      .then(refreshAmps)
      .catch((e) => console.error("Could not update the offline copies", e));
  }, [online]);

  useEffect(() => {
    if (!id || !online) return;
    const sync = () => {
      if (document.visibilityState === "visible") syncAll(id).catch((e) => console.error("Sync failed", e));
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [id, online]);

  if (online) return null;
  return (
    <div role="status" className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-sm text-amber-900">
      {navigator.onLine ? "Your connection isn’t responding, or is very slow, so you’re working offline." : "You’re offline."}{" "}
      {ready
        ? `Designs and amps you’ve made available offline still work, and design changes are saved on this device${id ? " until they can go to your account" : ""}.`
        : "Pages you haven’t opened yet won’t load until you’re back online."}
      {navigator.onLine && (
        <button onClick={forceOnline} title="Keep trying, however slow it is" className="ml-2 rounded-md border border-amber-400 bg-white px-2 py-0.5 font-semibold">
          I’m online
        </button>
      )}
    </div>
  );
}
