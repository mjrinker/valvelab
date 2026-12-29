"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Schematic } from "@/lib/schematic/types";
import type { Design } from "@/lib/designs";
import { CATALOG_INDEX } from "@/data/catalog-client";
import { loadCatalogSchematic } from "@/lib/offline/catalog";
import { useDesignStore } from "./AuthProvider";

type Picked = { name: string; schematic: Schematic };

/**
 * Pick one or more schematics (your designs, catalog amps, or .json files) to add to the
 * open design. Each lands to the right of what's already there, with fresh ids and any
 * clashing reference numbers bumped.
 */
export default function InsertDialog({ onInsert, onClose }: { onInsert: (items: Picked[]) => void; onClose: () => void }) {
  const { store, ready } = useDesignStore();
  const [designs, setDesigns] = useState<Design[] | null>(null);
  const [chosenDesigns, setChosenDesigns] = useState<string[]>([]);
  const [chosenAmps, setChosenAmps] = useState<string[]>([]);
  const [files, setFiles] = useState<Picked[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!ready) return;
    let live = true;
    store
      .list()
      .then((d) => live && setDesigns(d))
      .catch(() => live && setDesigns([]));
    return () => {
      live = false;
    };
  }, [store, ready]);

  const amps = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return CATALOG_INDEX.filter((a) => words.every((w) => `${a.maker} ${a.name} ${a.family}`.toLowerCase().includes(w))).slice(0, 60);
  }, [q]);

  const toggle = (list: string[], set: (v: string[]) => void, id: string) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const readFiles = async (fl: FileList | null) => {
    const out: Picked[] = [];
    for (const f of Array.from(fl ?? [])) {
      try {
        const s = JSON.parse(await f.text()) as Schematic;
        if (!Array.isArray(s.parts) || !Array.isArray(s.wires)) throw new Error();
        out.push({ name: f.name.replace(/\.(valvelab\.)?json$/i, ""), schematic: { ...s, annotations: s.annotations ?? [] } });
      } catch {
        setError(`${f.name} isn't a valid schematic file.`);
      }
    }
    setFiles((x) => [...x, ...out]);
  };

  const count = chosenDesigns.length + chosenAmps.length + files.length;
  const insert = async () => {
    setBusy(true);
    setError(null);
    try {
      const picked: Picked[] = [];
      for (const id of chosenDesigns) {
        const d = designs?.find((x) => x.id === id);
        if (d) picked.push({ name: d.name, schematic: d.schematic });
      }
      for (const slug of chosenAmps) {
        const r = await loadCatalogSchematic(slug);
        if (r) picked.push(r);
        else throw new Error(`Couldn't load ${slug}`);
      }
      picked.push(...files);
      onInsert(picked);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't insert those schematics.");
      setBusy(false);
    }
  };

  const item = "flex cursor-pointer items-center gap-2 rounded px-2 py-1 hover:bg-stone-100";
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-black/40 p-4 md:pt-[8vh]" onClick={onClose}>
      {/* Never taller than the screen: the middle scrolls, the title and buttons stay */}
      <div className="flex max-h-full w-full max-w-3xl flex-col rounded-lg bg-white shadow-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Insert schematics">
        <div className="flex shrink-0 items-center justify-between p-4 pb-3">
          <h2 className="text-lg font-bold">Insert schematics into this design</h2>
          <button onClick={onClose} className="text-stone-500" aria-label="Close">✕</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <p className="mb-3 text-sm text-stone-600">
          Pick any number. Each is added to the right of what&apos;s on the sheet and selected, so you can drag it into place. Clashing reference numbers are bumped; net labels with the same name join up.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <section>
            <h3 className="mb-1 text-xs font-bold uppercase text-stone-500">My designs</h3>
            <div className="max-h-64 overflow-y-auto rounded border border-stone-200 text-sm">
              {designs === null ? (
                <p className="p-2 text-stone-500">Loading…</p>
              ) : designs.length === 0 ? (
                <p className="p-2 text-stone-500">No saved designs.</p>
              ) : (
                designs.map((d) => (
                  <label key={d.id} className={item}>
                    <input type="checkbox" checked={chosenDesigns.includes(d.id)} onChange={() => toggle(chosenDesigns, setChosenDesigns, d.id)} />
                    <span className="truncate">{d.folder ? <span className="text-stone-400">{d.folder} / </span> : null}{d.name}</span>
                  </label>
                ))
              )}
            </div>
            <h3 className="mb-1 mt-3 text-xs font-bold uppercase text-stone-500">Files</h3>
            <input ref={fileInput} type="file" accept=".json,application/json" multiple hidden onChange={(e) => readFiles(e.target.files)} />
            <button onClick={() => fileInput.current?.click()} className="rounded-md border border-stone-300 px-3 py-1 text-sm">Choose .json files…</button>
            {files.length > 0 && <p className="mt-1 text-xs text-stone-600">{files.map((f) => f.name).join(", ")}</p>}
          </section>
          <section>
            <h3 className="mb-1 text-xs font-bold uppercase text-stone-500">Catalog</h3>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, e.g. deluxe 5e3" className="mb-1 w-full rounded-md border border-stone-300 px-2 py-1 text-sm" />
            <div className="max-h-56 overflow-y-auto rounded border border-stone-200 text-sm">
              {amps.map((a) => (
                <label key={a.slug} className={item}>
                  <input type="checkbox" checked={chosenAmps.includes(a.slug)} onChange={() => toggle(chosenAmps, setChosenAmps, a.slug)} />
                  <span className="truncate">{a.maker} {a.name}</span>
                </label>
              ))}
            </div>
          </section>
        </div>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-stone-200 p-3">
          {error && <p className="mr-auto text-sm text-red-700">{error}</p>}
          <button onClick={onClose} className="rounded-md border border-stone-300 px-3 py-1.5 text-sm">Cancel</button>
          <button onClick={insert} disabled={!count || busy} className="rounded-md bg-stone-900 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? "Inserting…" : `Insert ${count || ""}`}
          </button>
        </div>
      </div>
    </div>
  );
}
