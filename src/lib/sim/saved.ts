"use client";

import { useSyncExternalStore } from "react";
import { getSupabase } from "../supabase/client";
import type { ControlRole } from "./controls";
import type { Cab } from "./speakers";

/** An amp's settings, in terms any other amp can use. */
export interface Preset {
  /** "amp:<slug>" or "design:<id>": some settings only make sense on the same one */
  source?: string;
  /** What it was called */
  amp: string;
  /** By what each control does (see `portable`) */
  controls: Record<string, { label: string; value: number | boolean }>;
  cab: Cab;
  input?: string;
  matched?: boolean;
}

export interface SavedPreset {
  id: string;
  name: string;
  savedAt: string;
  data: Preset;
  /** Not in the account yet */
  pending?: "put" | "delete";
}

/**
 * A control's name for loading elsewhere. Those that aren't mirrored (such as a bias
 * adjustment) go by their label; one without a label only means something on its own amp.
 */
const portable = (r: ControlRole) =>
  r.shared ? r.key : /^[A-Z]{1,4}\d+[a-z]?$/i.test(r.label) || r.label === r.control.id ? `part:${r.control.id}` : `${r.control.kind}:${r.label.toLowerCase().trim()}${r.key.includes("#") ? r.key.slice(r.key.indexOf("#")) : ""}`;

export function makePreset(roles: ControlRole[], value: (r: ControlRole) => number | boolean, rest: Omit<Preset, "controls">): Preset {
  return { ...rest, controls: Object.fromEntries(roles.map((r) => [portable(r), { label: r.label, value: value(r) }])) };
}

/** Which of an amp's controls the settings have a position for, and what doesn't carry over. */
export function fitPreset(p: Preset, roles: ControlRole[], source: string | undefined) {
  const same = !!source && p.source === source;
  const set: { role: ControlRole; value: number | boolean }[] = [];
  const kept: string[] = [];
  const used = new Set<string>();
  for (const role of roles) {
    const k = portable(role);
    const c = k.startsWith("part:") && !same ? undefined : p.controls[k];
    const pot = role.control.kind === "pot";
    const top = pot ? 10 : (role.control.options?.length ?? 0) - 1;
    const numeric = pot || role.control.kind === "select";
    if (c && typeof c.value === (numeric ? "number" : "boolean")) {
      used.add(k);
      set.push({ role, value: numeric ? Math.min(top, Math.max(0, Number(c.value))) : c.value });
    } else if (!role.otherChannel) kept.push(role.label);
  }
  const missing = Object.entries(p.controls).flatMap(([k, c]) => (used.has(k) || k.includes("#") ? [] : [c.label]));
  return { same, set, kept, missing };
}

/** "Loaded “Clean”. Not on this amp: Presence. Left as it was: Reverb." */
export function describeFit(name: string, fit: ReturnType<typeof fitPreset>): string {
  return [
    `Loaded “${name}”.`,
    fit.missing.length && `Not on this amp: ${fit.missing.join(", ")}.`,
    fit.kept.length && `Left as ${fit.kept.length === 1 ? "it was" : "they were"}: ${fit.kept.join(", ")}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

/* ---------- Where they're kept ---------- */

// This browser holds the list, so it works signed out and offline. When signed in, it's a
// copy of the account's, with changes that haven't got there yet marked `pending`.
type Kept = { user: string | null; items: SavedPreset[] };
const KEY = "valvelab.settings.v1";
const NONE: SavedPreset[] = [];
const listeners = new Set<() => void>();
let cache: Kept | null = null;
let shown: { from: SavedPreset[]; list: SavedPreset[] } = { from: NONE, list: NONE };

function read(): Kept {
  if (cache) return cache;
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? "null");
    cache = Array.isArray(x?.items) ? x : null;
  } catch {}
  return (cache ??= { user: null, items: NONE });
}
function write(k: Kept) {
  localStorage.setItem(KEY, JSON.stringify(k)); // may throw when full: then nothing has changed
  cache = k;
  listeners.forEach((l) => l());
}
const list = () => {
  const { items } = read();
  if (shown.from !== items) shown = { from: items, list: items.filter((x) => x.pending !== "delete").sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })) };
  return shown.list;
};
const subscribe = (l: () => void) => {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    cache = null;
    l();
  };
  listeners.add(l);
  window.addEventListener("storage", onStorage); // other tabs
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

export const useSavedPresets = () => useSyncExternalStore(subscribe, list, () => NONE);

/** Save under a name, replacing any settings already called that. */
export function savePreset(name: string, data: Preset, userId: string | undefined) {
  const k = read();
  const old = list().find((x) => x.name === name);
  const item: SavedPreset = { id: old?.id ?? crypto.randomUUID(), name, savedAt: new Date().toISOString(), data, pending: "put" };
  write({ ...k, items: [...k.items.filter((x) => x.id !== item.id), item] });
  if (userId) void syncPresets(userId);
}

export function deletePreset(id: string, userId: string | undefined) {
  const k = read();
  write({ ...k, items: k.user || userId ? k.items.map((x) => (x.id === id ? { ...x, pending: "delete" as const } : x)) : k.items.filter((x) => x.id !== id) });
  if (userId) void syncPresets(userId);
}

async function sync(userId: string) {
  const supabase = getSupabase();
  if (!supabase || !navigator.onLine) return;
  const start = read();
  if (start.user !== userId) {
    // Settings saved before signing in move to the account; another account's don't.
    write({ user: userId, items: start.user ? [] : start.items.map((x) => ({ ...x, pending: x.pending ?? "put" })) });
  }
  const table = supabase.from("listen_settings");
  const done = new Map<string, string>();
  for (const x of read().items.filter((i) => i.pending)) {
    const { error } = x.pending === "delete" ? await table.delete().eq("id", x.id) : await table.upsert({ id: x.id, name: x.name, data: x.data, saved_at: x.savedAt });
    if (error) throw error;
    done.set(x.id, `${x.pending} ${x.savedAt}`);
  }
  const { data, error } = await table.select("id, name, data, saved_at");
  if (error) throw error;
  // Someone may have signed out, or saved something more, in the meantime.
  const now = read();
  if (now.user !== userId) return;
  const waiting = now.items.filter((x) => x.pending && done.get(x.id) !== `${x.pending} ${x.savedAt}`);
  const held = new Set(waiting.map((x) => x.id));
  const rows = (data as { id: string; name: string; data: Preset; saved_at: string }[]).filter((r) => !held.has(r.id));
  write({ user: userId, items: [...rows.map((r) => ({ id: r.id, name: r.name, data: r.data, savedAt: r.saved_at })), ...waiting] });
  if (waiting.length) again = true;
}

let running: Promise<void> | null = null;
let again = false;
/** Send waiting changes to the account and fetch what other devices have saved. */
export function syncPresets(userId: string): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      await sync(userId);
    } while (again);
  })()
    .catch((e) => console.error("Saved settings: not in step with the account yet:", e?.message ?? e))
    .finally(() => (running = null));
  return running;
}

/** Names of settings with changes that haven't reached the account. */
export const waitingPresets = () => read().items.filter((x) => x.pending).map((x) => x.name);

/** On signing out: whoever uses this device next shouldn't find them. */
export function forgetPresets() {
  if (read().user) write({ user: null, items: [] });
}
