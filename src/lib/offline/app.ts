"use client";

import { useSyncExternalStore } from "react";
import { newerAmps } from "@/app/actions/schematics";
import type { LiveAmp } from "@/data/catalog";
import { CATALOG_INDEX } from "@/data/catalog-client";

/**
 * The app itself, saved on this device: the pages in PAGES and every script, style,
 * font and WebAssembly module they use (which includes the amp simulator). The
 * service worker (public/sw.js) serves them when there's no connection.
 */
const PAGE_CACHE = "valvelab-offline-pages";
const FILE_CACHE = "valvelab-offline-files";
/** Catalog amps kept on this device, as JSON under their page's address */
const AMP_CACHE = "valvelab-offline-amps";
/** "/offline" stands in for My designs, any one design, and the editor (see OfflineShell). */
const PAGES = ["/offline", "/compare", "/compare/sound", "/tools/bias", "/safety", "/settings"];
/**
 * Pages that "/offline" stands in for. They aren't saved themselves, but their code is: when the
 * connection drops with the app open, a link can go to one the app has already looked up.
 */
const STOOD_FOR = ["/", "/designs", "/designs/any", "/editor", `/amps/${CATALOG_INDEX[0].slug}`];
const EXTRAS = ["/amp-live-worklet.js", "/logo.png", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest"];
const BUILD = process.env.NEXT_PUBLIC_BUILD || "local";
const KEY = "valvelab.offline.v1";

interface Saved {
  /** The version of the app that's saved, once it's complete */
  build?: string;
  /** Keep every account design on this device */
  all?: boolean;
  /** Catalog amps kept on this device: slug → revision */
  amps?: Record<string, number>;
  /** When those were last checked for corrections */
  ampsChecked?: number;
}
export type AppStatus = "off" | "saving" | "ready" | "failed";
interface State extends Saved {
  status: AppStatus;
}

let state: State | null = null;
const OFF: State = { status: "off" };
const listeners = new Set<() => void>();

function read(): State {
  if (state) return state;
  let s: Saved = {};
  try {
    s = JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {}
  return (state = { ...s, status: s.build ? "ready" : "off" });
}
function write(patch: Partial<State>) {
  const { status, ...saved } = (state = { ...read(), ...patch });
  void status;
  localStorage.setItem(KEY, JSON.stringify(saved));
  listeners.forEach((l) => l());
}

export const offlineReady = () => typeof window !== "undefined" && !!read().build;
export const keepsAll = () => typeof window !== "undefined" && !!read().all;
export const setKeepsAll = (all: boolean) => write({ all });

export const useOfflineApp = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      const other = (e: StorageEvent) => {
        if (e.key !== KEY) return;
        state = null;
        l();
      };
      window.addEventListener("storage", other);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", other);
      };
    },
    read,
    () => OFF,
  );

export const offlineSupported = () => typeof navigator !== "undefined" && "serviceWorker" in navigator && "caches" in window && process.env.NODE_ENV === "production";

/** Files a page, script or stylesheet refers to: "/_next/static/…", "static/chunks/…", or relative in CSS. */
function filesIn(text: string, from: string): string[] {
  const out = [...text.matchAll(/static\/(?:chunks|media|css)\/[\w./~-]+\.\w+/g)].map((m) => `/_next/${m[0]}`);
  if (from.endsWith(".css")) for (const m of text.matchAll(/url\(["']?(?!data:)([^"')?#]+)/g)) out.push(new URL(m[1], new URL(from, location.origin)).pathname);
  return out;
}

/** Safari finds nothing saved from a response with a Vary header unless told to ignore it */
const ANY = { ignoreVary: true };

/** A response as we keep it: its contents and type, without headers that only matter to a server */
const plain = async (r: Response) => new Response(await r.blob(), { headers: { "Content-Type": r.headers.get("Content-Type") ?? "application/octet-stream" } });

async function download() {
  const get = async (path: string, init?: RequestInit) => {
    const r = await fetch(path, init);
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r;
  };
  const files = await caches.open(FILE_CACHE);
  const pages = await Promise.all(PAGES.map(async (p) => [p, await get(p, { cache: "no-cache" })] as const));
  const wanted = new Set<string>();
  const next: string[] = [];
  const want = (list: string[]) => {
    for (const f of list)
      if (!wanted.has(f)) {
        wanted.add(f);
        next.push(f);
      }
  };
  for (const [p, r] of pages) want(filesIn(await r.clone().text(), p));
  await Promise.all(STOOD_FOR.map(async (p) => want(filesIn(await (await get(p, { cache: "no-cache" })).text(), p))));
  while (next.length) {
    const batch = next.splice(0, 8);
    const found = await Promise.all(
      batch.map(async (f) => {
        let r = await files.match(f, ANY);
        if (!r) {
          r = await get(f);
          await files.put(f, await plain(r.clone()));
        }
        return /\.(js|css)$/.test(f) ? filesIn(await r.text(), f) : [];
      }),
    );
    want(found.flat());
  }
  await Promise.all(EXTRAS.map(async (f) => files.put(f, await plain(await get(f, { cache: "no-cache" })))));
  // Everything is here: switch to this version, and drop files only older ones used.
  const cache = await caches.open(PAGE_CACHE);
  await Promise.all(pages.map(async ([p, r]) => cache.put(p, await plain(r))));
  // Make sure it can be read back: a browser that saves but can't find it again is no use offline.
  for (const [c, list] of [[cache, PAGES], [files, [...wanted, ...EXTRAS]]] as const)
    for (const f of list) if (!(await c.match(f, ANY))) throw new Error(`${f} was saved but can't be read back`);
  const keep = new Set([...wanted, ...EXTRAS]);
  for (const r of await files.keys()) if (!keep.has(new URL(r.url).pathname)) await files.delete(r);
}

let busy: Promise<boolean> | null = null;

/** Save the app on this device (or bring it up to date). Resolves to whether it worked. */
export function saveApp(): Promise<boolean> {
  busy ??= (async () => {
    const had = read().build;
    write({ status: "saving" });
    try {
      await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
      await download();
      // Ask the browser not to clear this when space runs low.
      await navigator.storage?.persist?.().catch(() => false);
      write({ status: "ready", build: BUILD });
      return true;
    } catch (e) {
      console.error("Could not save the app for offline use", e);
      write({ status: had ? "ready" : "failed" });
      return false;
    }
  })().finally(() => (busy = null));
  return busy;
}

/** After an update to the site, save the new version too. */
export async function refreshApp() {
  const { build } = read();
  if (build && navigator.onLine && offlineSupported() && (build !== BUILD || !(await caches.has(PAGE_CACHE)))) await saveApp();
}

export async function removeApp() {
  write({ build: undefined, all: undefined, amps: undefined, ampsChecked: undefined, status: "off" });
  const reg = await navigator.serviceWorker.getRegistration("/");
  await reg?.unregister();
  await Promise.all([caches.delete(PAGE_CACHE), caches.delete(FILE_CACHE), caches.delete(AMP_CACHE)]);
}

/* ---------- catalog amps ---------- */

export async function putAmp(live: LiveAmp) {
  const cache = await caches.open(AMP_CACHE);
  await cache.put(`/amps/${live.amp.slug}`, new Response(JSON.stringify(live), { headers: { "Content-Type": "application/json" } }));
  write({ amps: { ...read().amps, [live.amp.slug]: live.revision } });
}

export async function dropAmp(slug: string) {
  const { [slug]: gone, ...amps } = read().amps ?? {};
  void gone;
  write({ amps });
  await (await caches.open(AMP_CACHE)).delete(`/amps/${slug}`);
}

/** The copy of a catalog amp on this device, if it was kept. */
export async function getAmpCopy(slug: string): Promise<LiveAmp | null> {
  if (!("caches" in window)) return null;
  const r = await caches.match(`/amps/${encodeURIComponent(slug)}`, { cacheName: AMP_CACHE, ...ANY });
  return r ? ((await r.json()) as LiveAmp) : null;
}

/** Once a day, pick up corrections made to the amps kept here. */
export async function refreshAmps() {
  const { amps = {}, ampsChecked = 0 } = read();
  if (!Object.keys(amps).length || !navigator.onLine || Date.now() - ampsChecked < 86_400_000) return;
  const newer: LiveAmp[] = [];
  // The server looks up to 200 at a time
  const all = Object.entries(amps);
  for (let i = 0; i < all.length; i += 100) newer.push(...(await newerAmps(Object.fromEntries(all.slice(i, i + 100)))));
  for (const live of newer) if (read().amps?.[live.amp.slug] !== undefined) await putAmp(live);
  write({ ampsChecked: Date.now() });
}
