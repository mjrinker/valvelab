"use client";
import type { Schematic } from "./schematic/types";
import { getSupabase } from "./supabase/client";

export interface Design {
  id: string;
  name: string;
  /** Catalog slug this design was forked from, if any */
  basedOn?: string;
  /** Folder the owner filed it under, if any */
  folder?: string;
  schematic: Schematic;
  createdAt: string;
  updatedAt: string;
  /** Saved on this device, but not in the account yet */
  pending?: boolean;
}

export type DesignInput = Omit<Design, "createdAt" | "updatedAt"> & { createdAt?: string };

/**
 * Storage for user designs. The UI only talks to this interface:
 * signed-out users get browser storage, signed-in users get their account
 * (Supabase, protected by Row Level Security).
 */
export interface DesignStore {
  kind: "browser" | "account";
  list(): Promise<Design[]>;
  /** Those kept on this device, at once: something to show while `list` waits for the account */
  onDevice?(): Promise<Design[]>;
  get(id: string): Promise<Design | undefined>;
  save(d: DesignInput): Promise<Design>;
  remove(id: string): Promise<void>;
}

export const newId = () => crypto.randomUUID();

/* ---------- Browser (localStorage) ---------- */

const KEY = "valvelab.designs.v1";

function readAll(): Design[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
function writeAll(ds: Design[]) {
  localStorage.setItem(KEY, JSON.stringify(ds));
}

export const localDesignStore: DesignStore = {
  kind: "browser",
  async list() {
    return readAll().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  async get(id) {
    return readAll().find((d) => d.id === id);
  },
  async save(d) {
    const all = readAll();
    const now = new Date().toISOString();
    const existing = all.find((x) => x.id === d.id);
    const saved: Design = { ...d, createdAt: existing?.createdAt ?? d.createdAt ?? now, updatedAt: now };
    writeAll(existing ? all.map((x) => (x.id === d.id ? saved : x)) : [...all, saved]);
    return saved;
  },
  async remove(id) {
    writeAll(readAll().filter((d) => d.id !== id));
  },
};

/* ---------- Account (Supabase) ---------- */

interface DesignRow {
  id: string;
  name: string;
  based_on: string | null;
  folder: string | null;
  schematic: Schematic;
  created_at: string;
  updated_at: string;
}

const COLUMNS = "id, name, based_on, folder, schematic, created_at, updated_at";

const fromRow = (r: DesignRow): Design => ({
  id: r.id,
  name: r.name,
  basedOn: r.based_on ?? undefined,
  folder: r.folder ?? undefined,
  schematic: r.schematic,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

function db() {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}

export const accountDesignStore: DesignStore = {
  kind: "account",
  async list() {
    const { data, error } = await db().from("designs").select(COLUMNS).order("updated_at", { ascending: false });
    if (error) throw error;
    return (data as DesignRow[]).map(fromRow);
  },
  async get(id) {
    if (!isUuid(id)) return undefined;
    const { data, error } = await db().from("designs").select(COLUMNS).eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? fromRow(data as DesignRow) : undefined;
  },
  async save(d) {
    const { data, error } = await db()
      .from("designs")
      .upsert({ id: isUuid(d.id) ? d.id : newId(), name: d.name.trim() || "Untitled design", based_on: d.basedOn ?? null, folder: d.folder?.trim() || null, schematic: d.schematic })
      .select(COLUMNS)
      .single();
    if (error) throw error;
    return fromRow(data as DesignRow);
  },
  async remove(id) {
    const { error } = await db().from("designs").delete().eq("id", id);
    if (error) throw error;
  },
};

/**
 * After sign-in, move any designs saved in this browser into the account,
 * then clear them locally. Returns how many were moved.
 */
export async function migrateLocalDesigns(): Promise<number> {
  const local = readAll();
  if (!local.length) return 0;
  let moved = 0;
  for (const d of local) {
    // Keep the same id when possible so open editor links keep working.
    await accountDesignStore.save({ ...d, id: isUuid(d.id) ? d.id : newId() });
    writeAll(readAll().filter((x) => x.id !== d.id));
    moved++;
  }
  return moved;
}
