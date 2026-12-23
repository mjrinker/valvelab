"use client";

import type { Design } from "../designs";

/** An account design kept on this device. */
export interface Copy {
  id: string;
  /** The account it belongs to */
  user: string;
  design: Design;
  /** Wanted offline (otherwise it's only here until its changes reach the account) */
  keep: boolean;
  /** Has changes the account doesn't have yet */
  dirty: boolean;
  /** The account's `updatedAt` this copy started from; null if the account has never had it */
  base: string | null;
}

const STORE = "designs";
let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open("valvelab-offline", 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }).catch((e) => {
    opening = null;
    throw e;
  });
  return opening;
}

const listeners = new Set<() => void>();
const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("valvelab-offline");
if (channel) channel.onmessage = () => listeners.forEach((l) => l());

/** Called whenever a copy changes, in this tab or another. */
export function onCopiesChange(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
export function copiesChanged() {
  listeners.forEach((l) => l());
  channel?.postMessage(1);
}

function run<T>(mode: IDBTransactionMode, go: (s: IDBObjectStore, done: (v: T) => void) => void): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        let out: T;
        go(tx.objectStore(STORE), (v) => (out = v));
        tx.oncomplete = () => resolve(out);
        tx.onerror = tx.onabort = () => reject(tx.error);
      }),
  );
}

export async function getCopy(user: string, id: string): Promise<Copy | undefined> {
  const c = await run<Copy | undefined>("readonly", (s, done) => {
    const r = s.get(id);
    r.onsuccess = () => done(r.result);
  });
  return c?.user === user ? c : undefined;
}

export async function listCopies(user: string): Promise<Copy[]> {
  const all = await run<Copy[]>("readonly", (s, done) => {
    const r = s.getAll();
    r.onsuccess = () => done(r.result);
  });
  return all.filter((c) => c.user === user);
}

/** Changes one copy in a single step. Return null to delete it, undefined to leave it. */
export async function changeCopy(user: string, id: string, f: (c: Copy | undefined) => Copy | null | undefined): Promise<void> {
  let changed = false;
  await run<void>("readwrite", (s) => {
    const r = s.get(id);
    r.onsuccess = () => {
      const now = r.result as Copy | undefined;
      const next = f(now?.user === user ? now : undefined);
      if (next === undefined) return;
      changed = true;
      if (next) s.put(next);
      else s.delete(id);
    };
  });
  if (changed) copiesChanged();
}
