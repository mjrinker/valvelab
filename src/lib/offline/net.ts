"use client";

import { useSyncExternalStore } from "react";
import { SUPABASE_URL } from "../supabase/config";

/** The server couldn't be reached (as opposed to it answering with an error). */
export class OfflineError extends Error {
  constructor() {
    super("No connection");
    this.name = "OfflineError";
  }
}

const NETWORK = /failed to fetch|fetch failed|load failed|networkerror|network request failed|network connection/i;

export function isNetworkError(e: unknown): boolean {
  if (e instanceof OfflineError) return true;
  const x = e as { name?: string; message?: string; code?: string } | null;
  if (!x || x.code) return false;
  return x.name === "AuthRetryableFetchError" || NETWORK.test(x.message ?? "");
}

/*
 * A device can think it's connected when nothing gets through: weak signal, or Wi-Fi
 * with no internet. The first request to go unanswered marks the server as down, so
 * the next ones needn't each wait to find out. It's checked until it answers again.
 * "I'm online" (forceOnline) says to wait for a slow connection anyway.
 */
const DOWN = "valvelab.down";
const FORCED = "valvelab.forced";
let down = false;
/** Until when to be patient, and how long that is for one request */
let forcedUntil = 0;
const FORCED_FOR = 600_000;
const FORCED_WAIT = 60_000;
const forced = () => Date.now() < forcedUntil;
/** When it last went down, and how many times running: a slow connection can answer the check and little else */
let wentDown = 0;
let runs = 0;
let checking: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function setDown(on: boolean) {
  if (down === on) return;
  down = on;
  try {
    // For the next page load in this tab
    if (on) sessionStorage.setItem(DOWN, String(Date.now()));
    else sessionStorage.removeItem(DOWN);
  } catch {}
  clearTimeout(checking);
  if (on) {
    runs = Date.now() - wentDown < 90_000 ? runs + 1 : 0;
    wentDown = Date.now();
    checking = setTimeout(check, runs ? 30_000 : 1000);
  }
  listeners.forEach((l) => l());
}

async function check() {
  if (navigator.onLine)
    try {
      await fetch(SUPABASE_URL ? `${SUPABASE_URL}/auth/v1/health` : "/manifest.webmanifest", {
        method: SUPABASE_URL ? "GET" : "HEAD",
        mode: SUPABASE_URL ? "no-cors" : "same-origin",
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(4000),
      });
      return setDown(false);
    } catch {}
  if (down) checking = setTimeout(check, 8000);
}

if (typeof window !== "undefined")
  try {
    forcedUntil = Number(sessionStorage.getItem(FORCED) ?? 0);
    if (Date.now() - Number(sessionStorage.getItem(DOWN) ?? 0) < 120_000) setDown(true);
  } catch {}

/** Keep trying for a while, however slow the connection is, instead of working offline. */
export function forceOnline() {
  forcedUntil = Date.now() + FORCED_FOR;
  // The service worker does the same for pages (public/sw.js)
  navigator.serviceWorker?.controller?.postMessage({ patientUntil: forcedUntil });
  try {
    sessionStorage.setItem(FORCED, String(forcedUntil));
  } catch {}
  setDown(false);
}

/** Whether there's a connection, as far as we know. */
export const isOnline = () => navigator.onLine && !down;

/**
 * Runs a request, throwing OfflineError when the server can't be reached: at once
 * if there's known to be no connection, or after `ms` if nothing comes back.
 */
export async function online<T>(run: () => Promise<T>, ms = 12000): Promise<T> {
  if (typeof navigator !== "undefined" && !isOnline()) throw new OfflineError();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([run(), new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new OfflineError()), forced() ? Math.max(ms, FORCED_WAIT) : ms)))]);
  } catch (e) {
    if (!isNetworkError(e)) throw e;
    setDown(true);
    throw new OfflineError();
  } finally {
    clearTimeout(timer);
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  window.addEventListener("online", l);
  window.addEventListener("offline", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("online", l);
    window.removeEventListener("offline", l);
  };
};

/** isOnline(), kept up to date */
export const useOnline = () => useSyncExternalStore(subscribe, isOnline, () => true);
