"use client";

import { useEffect, useState } from "react";
import type { LiveAmp } from "@/data/catalog";
import { getAmpCopy } from "@/lib/offline/app";
import { forceOnline } from "@/lib/offline/net";
import { copyWithMods } from "@/lib/schematic/mods";
import AmpView from "./AmpView";
import DesignsPage from "@/app/designs/page";
import DesignViewer from "./DesignViewer";
import EditorLoader from "./EditorLoader";
import FreshEditor from "./FreshEditor";

/**
 * Shows the page the address asks for, when that can be done without the server.
 * The address is read once: the editor changes it after a first save, and must stay
 * as it is.
 */
export default function OfflineShell() {
  const [url, setUrl] = useState<URL | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- this page is prerendered without knowing the address
  useEffect(() => setUrl(new URL(window.location.href)), []);
  // The catalog amp the address is about: null if it isn't on this device.
  const [amp, setAmp] = useState<LiveAmp | null | undefined>(undefined);
  const slug = url && (/^\/amps\/([^/]+)\/?$/.exec(url.pathname)?.[1] ?? (url.pathname === "/editor" ? url.searchParams.get("from") : null));
  useEffect(() => {
    if (!slug) return;
    getAmpCopy(slug)
      .catch((e) => (console.error(e), null))
      .then(setAmp);
  }, [slug]);
  if (!url || (slug && amp === undefined)) return <p className="text-stone-500">Loading…</p>;

  if (amp && url.pathname === "/editor") {
    const mods = (url.searchParams.get("mods") ?? "").split(",").filter(Boolean).map(Number).filter((n) => Number.isInteger(n) && n >= 0);
    return <FreshEditor initial={copyWithMods(amp.amp.schematic, amp.amp.mods, mods)} basedOn={amp.amp.slug} initialName={`My ${amp.amp.name}`} />;
  }
  if (amp) return <AmpView live={amp} />;

  const design = /^\/designs\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  if (design) return <DesignViewer id={decodeURIComponent(design)} />;
  if (url.pathname === "/editor" && !url.searchParams.has("from")) {
    const id = url.searchParams.get("id");
    return id ? <EditorLoader id={id} /> : <FreshEditor initialName="Untitled design" />;
  }
  return (
    <div className="space-y-4">
      {!["/designs", "/offline"].includes(url.pathname) && (
        <p className="max-w-4xl rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {url.pathname === "/" ? "The full catalog needs a connection." : slug ? "That amp isn’t kept on this device, so it needs a connection." : "That page needs a connection."} What you’ve kept offline is here:
          {navigator.onLine && (
            <button
              onClick={() => {
                forceOnline();
                location.reload();
              }}
              className="ml-2 rounded-md border border-amber-400 bg-white px-2 py-0.5 font-semibold"
            >
              I’m online: load the page
            </button>
          )}
        </p>
      )}
      <DesignsPage />
    </div>
  );
}
