"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Design } from "@/lib/designs";
import { getAmpSummary } from "@/data/catalog-client";
import { useAuth, useDesignStore } from "@/components/AuthProvider";
import OfflinePanel, { KeepOffline } from "@/components/OfflinePanel";
import { onCopiesChange } from "@/lib/offline/copies";
import { isOnline, useOnline } from "@/lib/offline/net";

const NEW_FOLDER = "\u0000new";

export default function DesignsPage() {
  const { store, ready } = useDesignStore();
  const { configured, user, signIn, migrated } = useAuth();
  const [designs, setDesigns] = useState<Design[] | null>(null);
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);
  const online = useOnline();
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read a one-off URL flag after mount
    setAuthError(new URLSearchParams(window.location.search).has("auth_error"));
  }, []);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    let done = false;
    // The account can take a while to answer, or never do: show what's on this device meanwhile.
    store
      .onDevice?.()
      .then((d) => {
        if (!active || done || !d.length) return;
        setDesigns((now) => now ?? d);
        setChecking(true);
      })
      .catch(console.error);
    store
      .list()
      // With no connection the list is only what's on this device: don't take away one that's already complete.
      .then((d) => active && (setDesigns((now) => (now && !isOnline() ? now : d)), setError(false)))
      .catch((e) => {
        console.error(e);
        if (active) setError(true);
      })
      .finally(() => {
        done = true;
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [store, ready, migrated, online]);

  // Changes made offline have been sent, or another tab changed something.
  useEffect(() => {
    if (!ready) return;
    return onCopiesChange(() => void store.list().then(setDesigns).catch(console.error));
  }, [store, ready]);

  const remove = async (d: Design) => {
    if (!confirm(`Delete "${d.name}"? This can't be undone.`)) return;
    try {
      await store.remove(d.id);
      setDesigns(await store.list());
    } catch (e) {
      console.error(e);
      alert(isOnline() ? "Couldn't delete that design. Please try again." : "You're offline. Connect to the internet to delete a design from your account.");
    }
  };

  const refresh = async () => setDesigns(await store.list());

  const move = async (d: Design, choice: string) => {
    let folder: string | undefined = choice || undefined;
    if (choice === NEW_FOLDER) {
      const name = prompt("New folder name")?.trim();
      if (!name) return;
      folder = name.slice(0, 100);
    }
    if ((folder ?? "") === (d.folder ?? "")) return;
    try {
      await store.save({ ...d, folder });
      await refresh();
    } catch (e) {
      console.error(e);
      alert("Couldn't move that design. Please try again.");
    }
  };

  const renameFolder = async (from: string) => {
    const to = prompt(`Rename folder "${from}" to`, from)?.trim().slice(0, 100);
    if (!to || to === from || !designs) return;
    try {
      for (const d of designs.filter((x) => x.folder === from)) await store.save({ ...d, folder: to });
      await refresh();
    } catch (e) {
      console.error(e);
      alert("Couldn't rename that folder. Please try again.");
    }
  };

  const folders = [...new Set((designs ?? []).map((d) => d.folder).filter((f): f is string => !!f))].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base", numeric: true }),
  );
  const groups: { folder?: string; items: Design[] }[] = [
    ...folders.map((f) => ({ folder: f, items: (designs ?? []).filter((d) => d.folder === f) })),
    { folder: undefined, items: (designs ?? []).filter((d) => !d.folder) },
  ].filter((g) => g.items.length);

  const row = (d: Design) => (
    <li key={d.id} className="flex flex-wrap items-center gap-3 p-4">
      <div className="min-w-0 grow basis-full sm:basis-0">
        <Link href={`/designs/${d.id}`} className="font-semibold hover:underline">{d.name}</Link>
        <div className="text-xs text-stone-500">
          {d.schematic.parts.length} parts · updated {new Date(d.updatedAt).toLocaleString()}
          {d.basedOn && <> · based on {getAmpSummary(d.basedOn)?.name ?? d.basedOn}</>}
          {d.pending && <span className="font-medium text-amber-700"> · on this device only, waiting to sync</span>}
        </div>
      </div>
      <select
        aria-label={`Folder for ${d.name}`}
        value={d.folder ?? ""}
        onChange={(e) => move(d, e.target.value)}
        className="rounded-md border border-stone-300 bg-white px-2 py-1 text-sm"
      >
        <option value="">No folder</option>
        {folders.map((f) => (
          <option key={f} value={f}>📁 {f}</option>
        ))}
        <option value={NEW_FOLDER}>+ New folder…</option>
      </select>
      <Link href={`/designs/${d.id}`} className="rounded-md border border-stone-300 px-3 py-1 text-sm">View</Link>
      <Link href={`/editor?id=${d.id}`} className="rounded-md border border-stone-300 px-3 py-1 text-sm">Edit</Link>
      <Link href={`/compare?${d.basedOn ? `a=amp:${d.basedOn}&` : ""}b=design:${d.id}`} className="rounded-md border border-stone-300 px-3 py-1 text-sm">Compare</Link>
      <KeepOffline design={d} />
      <button onClick={() => remove(d)} className="rounded-md border border-red-200 px-3 py-1 text-sm text-red-700">Delete</button>
    </li>
  );

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-3xl font-black">My designs</h1>
        <Link href="/editor" className="rounded-md bg-stone-900 px-4 py-2 text-sm font-semibold text-white">New design</Link>
      </div>

      {authError && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">Sign-in didn’t complete. Please try again.</div>
      )}
      {migrated > 0 && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          Moved {migrated} design{migrated === 1 ? "" : "s"} from this browser into your account.
        </div>
      )}

      <p className="text-sm text-stone-500">
        {user ? (
          <>Saved to your account ({user.email}). They’re available on any device you sign in on.</>
        ) : configured ? (
          <>
            Saved in this browser only.{" "}
            <button onClick={signIn} className="underline font-medium text-stone-700">Sign in with Google</button> to keep them in your
            account. Anything saved here moves over automatically.
          </>
        ) : (
          <>Saved in this browser. Use Export in the editor to back one up or move it to another device.</>
        )}
      </p>

      <OfflinePanel />
      {checking && designs && <p className="text-sm text-stone-500">Showing the designs on this device while your account loads…</p>}

      {error ? (
        <p className="text-red-700">Couldn’t load your designs. Check your connection and refresh.</p>
      ) : designs === null ? (
        <p className="text-stone-500">Loading…</p>
      ) : designs.length === 0 ? (
        <p className="rounded-lg border border-dashed border-stone-300 p-6 text-stone-600">
          No designs yet. Open any amp from the <Link href="/" className="underline">catalog</Link> and choose “Open a copy in the editor”, or start a blank design.
        </p>
      ) : (
        <div className="space-y-3">
          {groups.map((g) =>
            g.folder === undefined && !folders.length ? (
              <ul key="" className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">{g.items.map(row)}</ul>
            ) : (
              <details key={g.folder ?? ""} open className="rounded-lg border border-stone-200 bg-white">
                <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-2 font-semibold">
                  <span>{g.folder ? `📁 ${g.folder}` : "Not in a folder"}</span>
                  <span className="text-xs font-normal text-stone-500">{g.items.length}</span>
                  {g.folder && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        renameFolder(g.folder!);
                      }}
                      className="ml-auto rounded-md border border-stone-300 px-2 py-0.5 text-xs font-normal"
                    >
                      Rename
                    </button>
                  )}
                </summary>
                <ul className="divide-y divide-stone-200 border-t border-stone-200">{g.items.map(row)}</ul>
              </details>
            ),
          )}
        </div>
      )}
    </div>
  );
}
