"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { designStore, type Design } from "@/lib/designs";
import { getAmp } from "@/data/catalog";

export default function DesignsPage() {
  const [designs, setDesigns] = useState<Design[] | null>(null);
  useEffect(() => {
    designStore.list().then(setDesigns);
  }, []);
  const remove = async (d: Design) => {
    if (!confirm(`Delete "${d.name}"? This can't be undone.`)) return;
    await designStore.remove(d.id);
    setDesigns(await designStore.list());
  };
  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-3xl font-black">My designs</h1>
        <Link href="/editor" className="rounded-md bg-stone-900 px-4 py-2 text-sm font-semibold text-white">New design</Link>
      </div>
      <p className="text-sm text-stone-500">Designs are saved in this browser for now. Use Export in the editor to back one up or move it to another device.</p>
      {designs === null ? (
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
                <Link href={`/editor?id=${d.id}`} className="font-semibold hover:underline">{d.name}</Link>
                <div className="text-xs text-stone-500">
                  {d.schematic.parts.length} parts · updated {new Date(d.updatedAt).toLocaleString()}
                  {d.basedOn && <> · based on {getAmp(d.basedOn)?.name ?? d.basedOn}</>}
                </div>
              </div>
              <Link href={`/editor?id=${d.id}`} className="rounded-md border border-stone-300 px-3 py-1 text-sm">Edit</Link>
              <button onClick={() => remove(d)} className="rounded-md border border-red-200 px-3 py-1 text-sm text-red-700">Delete</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
