"use client";

import { useSyncExternalStore } from "react";

/**
 * The app itself, saved on this device: the pages in PAGES and every script, style,
 * font and WebAssembly module they use (which includes the amp simulator). The
 * service worker (public/sw.js) serves them when there's no connection.
 */
const PAGE_CACHE = "valvelab-offline-pages";
const FILE_CACHE = "valvelab-offline-files";
/** "/offline" stands in for My designs, any one design, and the editor (see OfflineShell). */
const PAGES = ["/offline", "/compare", "/tools/bias", "/safety", "/settings"];
const EXTRAS = ["/amp-live-worklet.js", "/logo.png", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest"];
const BUILD = process.env.NEXT_PUBLIC_BUILD || "local";
const KEY = "valvelab.offline.v1";

interface Saved {
  /** The version of the app that's saved, once it's complete */
  build?: string;
  /** Keep every account design on this device */
  all?: boolean;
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
  while (next.length) {
    const batch = next.splice(0, 8);
    const found = await Promise.all(
      batch.map(async (f) => {
        let r = await files.match(f);
        if (!r) {
          r = await get(f);
          await files.put(f, r.clone());
        }
        return /\.(js|css)$/.test(f) ? filesIn(await r.text(), f) : [];
      }),
    );
    want(found.flat());
  }
  await Promise.all(EXTRAS.map(async (f) => files.put(f, await get(f, { cache: "no-cache" }))));
  // Everything is here: switch to this version, and drop files only older ones used.
  const cache = await caches.open(PAGE_CACHE);
  await Promise.all(pages.map(([p, r]) => cache.put(p, r)));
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
  write({ build: undefined, all: undefined, status: "off" });
  const reg = await navigator.serviceWorker.getRegistration("/");
  await reg?.unregister();
  await Promise.all([caches.delete(PAGE_CACHE), caches.delete(FILE_CACHE)]);
}
