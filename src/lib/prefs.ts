"use client";

import { useEffect, useSyncExternalStore } from "react";
import { DEFAULT_DISPLAY, type DisplayPrefs } from "./schematic/format";
import { getSupabase } from "./supabase/client";

/** Everything on the Preferences page except the theme (which has its own toggle and storage). */
export interface Prefs extends DisplayPrefs {
  /** Viewer opens with operating voltages shown */
  showVoltages: boolean;
  /** Viewer opens with tube pin numbers shown */
  showPinNumbers: boolean;
  /** Editor: "Renumber" default order */
  renumberOrder: "columns" | "rows";
  /** Order parts come up in review mode */
  reviewOrder: ReviewOrder;
}

export type ReviewOrder = "signal-then-power-back" | "signal-then-power" | "power-then-signal" | "columns" | "rows" | "alpha";

export const DEFAULT_PREFS: Prefs = { ...DEFAULT_DISPLAY, showVoltages: true, showPinNumbers: true, renumberOrder: "columns", reviewOrder: "signal-then-power-back" };

const KEY = "valvelab.prefs.v1";
const listeners = new Set<() => void>();
let cache: Prefs | null = null;

function clean(x: unknown): Partial<Prefs> {
  if (!x || typeof x !== "object") return {};
  const o = x as Record<string, unknown>;
  const pick = <K extends keyof Prefs>(k: K, ok: readonly unknown[]) => (ok.includes(o[k]) ? { [k]: o[k] } : {});
  return {
    ...pick("caps", ["engineering", "vintage", "printed"]),
    ...pick("ohms", ["K", "k", "rkm", "printed"]),
    ...pick("watts", ["fraction", "decimal"]),
    ...pick("showVoltages", [true, false]),
    ...pick("showPinNumbers", [true, false]),
    ...pick("renumberOrder", ["columns", "rows"]),
    ...pick("reviewOrder", ["signal-then-power-back", "signal-then-power", "power-then-signal", "columns", "rows", "alpha"]),
  } as Partial<Prefs>;
}

function read(): Prefs {
  if (cache) return cache;
  try {
    cache = { ...DEFAULT_PREFS, ...clean(JSON.parse(localStorage.getItem(KEY) ?? "{}")) };
  } catch {
    cache = DEFAULT_PREFS;
  }
  return cache;
}

function write(p: Prefs) {
  cache = p;
  localStorage.setItem(KEY, JSON.stringify(p));
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage); // other tabs
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

/** The reader's preferences (defaults on the server and before hydration). */
export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_PREFS);
}

/** Change some preferences: saved in this browser, and to the account when signed in. */
export async function setPrefs(patch: Partial<Prefs>, userId?: string) {
  const next = { ...read(), ...clean(patch) };
  write(next);
  const supabase = getSupabase();
  if (supabase && userId) {
    const { error } = await supabase.from("profiles").update({ preferences: next }).eq("id", userId);
    if (error) console.error("preferences: not saved to the account:", error.message);
  }
}

/** On sign-in, take the account's saved preferences (they win over this browser's). */
export function useSyncPrefs(userId: string | undefined) {
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase || !userId) return;
    let live = true;
    supabase
      .from("profiles")
      .select("preferences")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!live || error || !data?.preferences) return;
        const saved = clean(data.preferences);
        if (Object.keys(saved).length) write({ ...read(), ...saved });
      });
    return () => {
      live = false;
    };
  }, [userId]);
}
