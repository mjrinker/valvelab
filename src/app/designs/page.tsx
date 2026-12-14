"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Design } from "@/lib/designs";
import { getAmpSummary } from "@/data/catalog-client";
import { useAuth, useDesignStore } from "@/components/AuthProvider";

export default function DesignsPage() {
  const { store, ready } = useDesignStore();
  const { configured, user, signIn, migrated } = useAuth();
  const [designs, setDesigns] = useState<Design[] | null>(null);
  const [error, setError] = useState(false);
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read a one-off URL flag after mount
    setAuthError(new URLSearchParams(window.location.search).has("auth_error"));
  }, []);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    store
      .list()
      .then((d) => active && (setDesigns(d), setError(false)))
      .catch((e) => {
        console.error(e);
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [store, ready, migrated]);

  const remove = async (d: Design) => {
    if (!confirm(`Delete "${d.name}"? This can't be undone.`)) return;
    try {
      await store.remove(d.id);
      setDesigns(await store.list());
    } catch (e) {
      console.error(e);
      alert("Couldn't delete that design. Please try again.");
    }
  };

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

      {error ? (
        <p className="text-red-700">Couldn’t load your designs. Check your connection and refresh.</p>
      ) : designs === null ? (
        <p className="text-stone-500">Loading…</p>
      ) : designs.length === 0 ? (
        <p className="rounded-lg border border-dashed border-stone-300 p-6 text-stone-600">
          No designs yet. Open any amp from the <Link href="/" className="underline">catalog</Link> and choose “Open a copy in the editor”, or start a blank design.
        </p>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {designs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="flex-1 min-w-0">
                <Link href={`/designs/${d.id}`} className="font-semibold hover:underline">{d.name}</Link>
                <div className="text-xs text-stone-500">
                  {d.schematic.parts.length} parts · updated {new Date(d.updatedAt).toLocaleString()}
                  {d.basedOn && <> · based on {getAmpSummary(d.basedOn)?.name ?? d.basedOn}</>}
                </div>
              </div>
              <Link href={`/designs/${d.id}`} className="rounded-md border border-stone-300 px-3 py-1 text-sm">View</Link>
              <Link href={`/editor?id=${d.id}`} className="rounded-md border border-stone-300 px-3 py-1 text-sm">Edit</Link>
              <button onClick={() => remove(d)} className="rounded-md border border-red-200 px-3 py-1 text-sm text-red-700">Delete</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
