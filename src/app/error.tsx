"use client";

import { useEffect, useState } from "react";
import { isOnline } from "@/lib/offline/net";

const TRIED = "valvelab.reloaded";
/** Part of the app itself couldn't be loaded, in various browsers' words */
const CODE = /load(ing)? chunk|importing a module|dynamically imported|load failed|failed to fetch/i;

/**
 * Shown in place of a page that failed. Without a connection, or after an update to the site,
 * loading the page afresh usually puts it right (public/sw.js has the saved copy), so do that
 * first, once.
 */
export default function PageError({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : String(error);
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    console.error(error);
    let last = 0;
    try {
      last = Number(sessionStorage.getItem(TRIED) ?? 0);
      if ((!isOnline() || CODE.test(message)) && Date.now() - last > 30_000) {
        sessionStorage.setItem(TRIED, String(Date.now()));
        location.reload();
        return;
      }
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known after trying the above
    setGaveUp(true);
  }, [error, message]);
  if (!gaveUp) return <p className="text-stone-500">Loading…</p>;
  return (
    <div className="max-w-2xl space-y-3">
      <h1 className="text-2xl font-black">This page couldn’t load</h1>
      <p className="text-stone-600">Your saved designs are safe. Try loading it again, or go to another page from the menu.</p>
      <button onClick={() => location.reload()} className="rounded-md bg-stone-900 px-4 py-2 text-sm font-semibold text-white">
        Reload
      </button>
      <p className="text-xs text-stone-500">If it keeps happening, send this along: {message.slice(0, 300)}</p>
    </div>
  );
}
