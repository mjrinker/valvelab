"use client";

import { accountDesignStore as account, newId, type Design, type DesignInput, type DesignStore } from "../designs";
import { changeCopy, getCopy, listCopies, type Copy } from "./copies";
import { isNetworkError, isOnline, online, OfflineError } from "./net";
import { keepsAll, offlineReady } from "./app";

/** Key order doesn't survive the database, so compare without it. */
function stable(x: unknown): string {
  return JSON.stringify(x, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  );
}
const content = (d: Design) => stable([d.name.trim(), d.folder?.trim() || null, d.schematic]);

const shown = (c: Copy): Design => ({ ...c.design, pending: c.dirty || undefined });

/** Take the account's version of a design into the copy on this device, unless that has unsent changes. */
const refresh = (user: string, d: Design) =>
  changeCopy(user, d.id, (c) => {
    if (c ? c.dirty || (c.base === d.updatedAt && c.design.updatedAt === d.updatedAt) : !keepsAll()) return undefined;
    return { id: d.id, user, design: d, keep: c?.keep ?? true, dirty: false, base: d.updatedAt };
  });

async function send(user: string, sent: Copy): Promise<void> {
  const d = sent.design;
  const theirs = await online(() => account.get(d.id));
  let saved: Design;
  if (theirs && content(theirs) === content(d)) saved = theirs; // an earlier try did arrive
  else if (theirs && theirs.updatedAt !== sent.base) {
    // Changed somewhere else in the meantime: keep both.
    await online(() => account.save({ ...d, id: newId(), name: `${d.name.slice(0, 180)} (offline changes)` }));
    saved = theirs;
  } else saved = await online(() => account.save(d));
  await changeCopy(user, d.id, (c) => {
    if (!c) return undefined;
    // Edited again while this was being sent: that still has to go.
    if (c.design.updatedAt !== d.updatedAt) return { ...c, base: saved.updatedAt };
    return c.keep ? { ...c, design: saved, dirty: false, base: saved.updatedAt } : null;
  });
}

let running: Promise<void> | null = null;

/**
 * Sends changes made offline to the account. Quietly stops if there's still no
 * connection; a design that fails for another reason stays pending.
 */
export function syncPending(user: string): Promise<void> {
  const work = async () => {
    for (const { id } of (await listCopies(user)).filter((c) => c.dirty)) {
      const c = await getCopy(user, id);
      if (!c?.dirty) continue;
      try {
        await send(user, c);
      } catch (e) {
        if (isNetworkError(e)) return;
        console.error(`Could not send "${c.design.name}" to the account`, e);
      }
    }
  };
  // One tab at a time, or the same changes could be sent twice.
  const locked = async () => {
    if (navigator.locks) await navigator.locks.request("valvelab-sync", work);
    else await work();
  };
  return (running ??= locked().finally(() => (running = null)));
}

/** Send what's waiting, then bring the copies on this device up to date. */
export async function syncAll(user: string): Promise<void> {
  if (!isOnline()) return;
  await syncPending(user);
  const copies = await listCopies(user);
  if (copies.length || keepsAll()) await storeFor(user).list();
}

const stores = new Map<string, DesignStore>();

/** The signed-in user's designs: their account, with copies on this device to fall back on. */
export function storeFor(user: string): DesignStore {
  let s = stores.get(user);
  if (!s) stores.set(user, (s = make(user)));
  return s;
}

const copiesOf = (user: string) =>
  listCopies(user).catch((e) => {
    console.error("Offline copies can't be read", e); // e.g. private browsing
    return [] as Copy[];
  });

function make(user: string): DesignStore {
  /** The account's version of each design this tab last saw: what an offline edit starts from */
  const seen = new Map<string, string>();
  const saw = (d: Design) => void seen.set(d.id, d.updatedAt);
  /** Opened from the copy on this device, not knowing if the account has a newer version: what that copy started from */
  const unchecked = new Map<string, string | null>();
  return {
    kind: "account",
    async onDevice() {
      return (await copiesOf(user)).map(shown).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async list() {
      let theirs: Design[] | null = null;
      try {
        theirs = await online(() => account.list());
        theirs.forEach(saw);
      } catch (e) {
        if (!isNetworkError(e)) throw e;
      }
      const copies = await copiesOf(user);
      if (!theirs) {
        if (!copies.length && !offlineReady()) throw new OfflineError();
        return copies.map(shown).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      }
      const inAccount = new Set(theirs.map((d) => d.id));
      const mine = new Map(copies.map((c) => [c.id, c]));
      for (const d of theirs) if (mine.has(d.id) || keepsAll()) await refresh(user, d).catch(console.error);
      // Deleted on another device.
      for (const c of copies) if (!c.dirty && !inAccount.has(c.id)) await changeCopy(user, c.id, (now) => (now && !now.dirty ? null : undefined));
      const waiting = copies.filter((c) => c.dirty);
      const hidden = new Set(waiting.map((c) => c.id));
      return [...waiting.map(shown), ...theirs.filter((d) => !hidden.has(d.id))].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async get(id) {
      const copy = await getCopy(user, id).catch(() => undefined);
      if (copy?.dirty) return shown(copy);
      try {
        // With a copy to fall back on, there's no need to wait long.
        const d = await online(() => account.get(id), copy ? 3000 : undefined);
        unchecked.delete(id);
        if (d) saw(d);
        if (d && copy) await refresh(user, d).catch(console.error);
        return d;
      } catch (e) {
        if (copy && isNetworkError(e)) {
          unchecked.set(id, copy.base);
          return shown(copy);
        }
        throw e;
      }
    },
    async save(input: DesignInput) {
      const copy = await getCopy(user, input.id).catch(() => undefined);
      let saved: Design | null = null;
      // Changes already waiting go through the queue, which checks for edits made elsewhere.
      if (!copy?.dirty && !unchecked.has(input.id))
        try {
          saved = await online(() => account.save(input), 8000);
        } catch (e) {
          if (!isNetworkError(e)) throw e;
        }
      if (saved) {
        saw(saved);
        await refresh(user, saved).catch(console.error);
        return saved;
      }
      const now = new Date().toISOString();
      const design: Design = { ...input, name: input.name.trim() || "Untitled design", createdAt: input.createdAt ?? copy?.design.createdAt ?? now, updatedAt: now };
      delete design.pending;
      await changeCopy(user, design.id, (c) => ({
        id: design.id,
        user,
        design,
        keep: c?.keep ?? offlineReady(),
        dirty: true,
        base: c?.dirty ? c.base : unchecked.has(design.id) ? unchecked.get(design.id)! : c ? c.base : (seen.get(design.id) ?? null),
      }));
      if (isOnline()) void syncPending(user);
      return { ...design, pending: true };
    },
    async remove(id) {
      const copy = await getCopy(user, id).catch(() => undefined);
      // Never reached the account, so there's nothing to delete there.
      if (!(copy?.dirty && copy.base === null && !isOnline())) await online(() => account.remove(id));
      if (copy) await changeCopy(user, id, () => null);
    },
  };
}

/** Keep a design on this device, or stop. Unsent changes stay until they've been sent. */
export async function setKept(user: string, d: Design, keep: boolean): Promise<void> {
  await changeCopy(user, d.id, (c) => {
    if (!keep) return c ? (c.dirty ? { ...c, keep: false } : null) : undefined;
    if (c) return { ...c, keep: true };
    return { id: d.id, user, design: d, keep: true, dirty: false, base: d.updatedAt };
  });
}

/** Remove a user's copies from this device. With `unsentToo` false, unsent changes stay. */
export async function clearCopies(user: string, unsentToo: boolean): Promise<void> {
  for (const c of await listCopies(user)) await changeCopy(user, c.id, (now) => (now?.dirty && !unsentToo ? { ...now, keep: false } : null));
}
