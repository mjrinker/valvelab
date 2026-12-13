"use client";
import type { Schematic } from "./schematic/types";

export interface Design {
  id: string;
  name: string;
  /** Catalog slug this design was forked from, if any */
  basedOn?: string;
  schematic: Schematic;
  createdAt: string;
  updatedAt: string;
}

/**
 * Storage interface for user designs. The browser implementation below keeps
 * everything in localStorage. Swap in a server-backed implementation
 * (e.g. Supabase with row-level security per user) to add real accounts
 * without touching any UI code.
 */
export interface DesignStore {
  list(): Promise<Design[]>;
  get(id: string): Promise<Design | undefined>;
  save(d: Omit<Design, "createdAt" | "updatedAt"> & { createdAt?: string }): Promise<Design>;
  remove(id: string): Promise<void>;
}

const KEY = "ampbench.designs.v1";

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

export const designStore: DesignStore = localDesignStore;

export const newId = (prefix = "d") => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
