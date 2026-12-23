"use client";

import { useSyncExternalStore } from "react";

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

/**
 * Runs a request, throwing OfflineError when the server can't be reached: at once
 * if the device knows it's offline, or after `ms` if nothing comes back.
 */
export async function online<T>(run: () => Promise<T>, ms = 12000): Promise<T> {
  if (typeof navigator !== "undefined" && !navigator.onLine) throw new OfflineError();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([run(), new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new OfflineError()), ms)))]);
  } catch (e) {
    throw isNetworkError(e) ? new OfflineError() : e;
  } finally {
    clearTimeout(timer);
  }
}

const subscribe = (l: () => void) => {
  window.addEventListener("online", l);
  window.addEventListener("offline", l);
  return () => {
    window.removeEventListener("online", l);
    window.removeEventListener("offline", l);
  };
};

/** Whether the device has a connection, as far as the browser knows. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
