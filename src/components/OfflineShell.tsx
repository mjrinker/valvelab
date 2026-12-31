"use client";

import { useEffect, useState } from "react";
import type { LiveAmp } from "@/data/catalog";
import { CATALOG_INDEX, getAmpSummary } from "@/data/catalog-client";
import { summarize } from "@/data/summarize";
import type { AmpSummary } from "@/data/types";
import { getAmpCopy, useOfflineApp } from "@/lib/offline/app";
import { forceOnline } from "@/lib/offline/net";
import { copyWithMods } from "@/lib/schematic/mods";
import AmpView from "./AmpView";
import CatalogBrowser from "./CatalogBrowser";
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
  // The catalog, or an amp in it: show the amps that are here. Any other page: the designs.
  const catalog = url.pathname === "/" || !!slug;
  return (
    <div className="space-y-4">
      {(!["/", "/designs", "/offline"].includes(url.pathname) || (url.pathname === "/" && navigator.onLine)) && (
        <p className="max-w-4xl rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {url.pathname === "/" ? "The full catalog needs a connection." : slug ? "That amp isn’t kept on this device, so it needs a connection." : "That page needs a connection."} {url.pathname !== "/" && "What you’ve kept offline is here:"}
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
      {catalog ? <SavedCatalog /> : <DesignsPage />}
    </div>
  );
}

/** The catalog page, with the amps kept on this device */
function SavedCatalog() {
  const kept = useOfflineApp().amps;
  const [extra, setExtra] = useState<AmpSummary[]>([]);
  // Amps added to the site since this version of it was saved aren't in its index.
  useEffect(() => {
    const unknown = Object.keys(kept ?? {}).filter((slug) => !getAmpSummary(slug));
    void Promise.all(unknown.map((slug) => getAmpCopy(slug).catch(() => null))).then((found) => setExtra(found.flatMap((x) => (x ? [summarize(x.amp)] : []))));
  }, [kept]);
  // Nothing here to lose, so get the whole catalog as soon as there's a connection.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const back = () => {
      clearTimeout(timer);
      // Phones can say so for a moment when it isn't true, and reloading would undo a tap on a link: make sure.
      timer = setTimeout(async () => {
        const r = await fetch("/manifest.webmanifest", { method: "HEAD", cache: "no-store" }).catch(() => null);
        if (r?.ok && navigator.onLine) location.reload();
      }, 2000);
    };
    window.addEventListener("online", back);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", back);
    };
  }, []);
  return (
    <section>
      <h1 className="mb-4 text-2xl font-bold">Catalog</h1>
      <CatalogBrowser amps={[...CATALOG_INDEX, ...extra]} saved />
    </section>
  );
}
