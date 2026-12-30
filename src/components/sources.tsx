"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Schematic, SchematicMod } from "@/lib/schematic/types";
import { localDesignStore, type Design } from "@/lib/designs";
import { CATALOG_INDEX, getAmpSummary } from "@/data/catalog-client";
import { useOfflineApp } from "@/lib/offline/app";
import { isNetworkError, useOnline } from "@/lib/offline/net";
import { loadCatalogSchematic } from "@/lib/offline/catalog";
import { useDesignStore } from "./AuthProvider";

/** Choosing and loading schematics to compare: catalog amps, own designs and files. */

export type Named = {
  name: string;
  schematic: Schematic;
  /** The catalog amp it is, or is based on */
  slug?: string;
  stockTubes?: string;
  /** A catalog amp's mods (a design has its own in the schematic) */
  mods?: SchematicMod[];
};
/** "design:<id>", "amp:<slug>" or "file:<n>" (files live only in the page) */
export type SourceKey = string;
export type Loaded = { status: "none" | "loading" | "missing" | "error" | "offline" } | ({ status: "ok" } & Named);

const NONE: Loaded = { status: "none" };
const LOADING: Loaded = { status: "loading" };
const MISSING: Loaded = { status: "missing" };
const split = (key: SourceKey) => [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];

/** Loads each of these. A result stays the same object until its source changes. */
export function useSources(keys: SourceKey[], files: Named[]): Loaded[] {
  const { store, ready } = useDesignStore();
  const [got, setGot] = useState<{ key: SourceKey; store: unknown; result: Loaded }[]>([]);
  const wanted = keys.join("\n");
  // Designs are looked up again if someone signs in or out; catalog amps needn't be.
  const from = (key: SourceKey) => (key.startsWith("design:") ? store : null);
  const find = (key: SourceKey) => got.find((g) => g.key === key && g.store === from(key));

  // Whatever needed a connection is asked for again when there is one.
  const online = useOnline();
  const asked = useRef<{ key: SourceKey; store: unknown }[]>([]);
  useEffect(() => {
    for (const key of new Set(wanted.split("\n"))) {
      const [kind, id] = split(key);
      if (kind !== "amp" && (kind !== "design" || !ready)) continue;
      const by = kind === "design" ? store : null;
      if (asked.current.some((x) => x.key === key && x.store === by)) continue;
      asked.current.push({ key, store: by });
      (async (): Promise<Loaded> => {
        if (kind === "amp") {
          const r = await loadCatalogSchematic(id);
          return r ? { status: "ok", ...r, slug: id } : MISSING;
        }
        const d = (await store.get(id)) ?? (store.kind === "account" ? await localDesignStore.get(id) : undefined);
        return d ? { status: "ok", name: d.name, schematic: d.schematic, slug: d.basedOn, stockTubes: d.basedOn ? getAmpSummary(d.basedOn)?.powerTubes : undefined } : MISSING;
      })()
        .catch((e): Loaded => {
          console.error(e);
          // Try again the next time it's chosen.
          asked.current = asked.current.filter((x) => x.key !== key);
          return { status: isNetworkError(e) ? "offline" : "error" };
        })
        .then((result) => setGot((all) => [...all.filter((g) => g.key !== key), { key, store: by, result }]));
    }
  }, [wanted, store, ready, online]);

  const fileResults = useMemo(() => files.map((f): Loaded => ({ status: "ok", ...f })), [files]);
  return keys.map((key) => {
    if (!key) return NONE;
    const [kind, id] = split(key);
    if (kind === "file") return fileResults[Number(id)] ?? NONE;
    if (kind !== "amp" && kind !== "design") return MISSING;
    return find(key)?.result ?? LOADING;
  });
}

/** The designs to choose from: the account's, or this browser's when signed out. */
export function useDesignList(): Design[] {
  const [designs, setDesigns] = useState<Design[]>([]);
  const { store, ready } = useDesignStore();
  useEffect(() => {
    if (!ready) return;
    let active = true;
    let done = false;
    // What's on this device first: the account can take a while to answer
    store
      .onDevice?.()
      .then((d) => active && !done && setDesigns(d))
      .catch(console.error);
    store
      .list()
      .then((d) => {
        done = true;
        if (active) setDesigns(d);
      })
      .catch((e) => console.error(e));
    return () => {
      active = false;
    };
  }, [store, ready]);
  return designs;
}

export function SourcePicker({
  label,
  value,
  onChange,
  onFile,
  designs,
  files,
  state,
}: {
  label: string;
  value: SourceKey;
  onChange: (k: SourceKey) => void;
  onFile: (f: Named) => void;
  designs: Design[];
  files: Named[];
  state: Loaded;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [bad, setBad] = useState<string | null>(null);
  // Offline, only the catalog amps kept on this device can be chosen
  const online = useOnline();
  const kept = useOfflineApp().amps;
  const makers = useMemo(() => {
    const m = new Map<string, typeof CATALOG_INDEX>();
    for (const x of CATALOG_INDEX) m.set(x.maker, [...(m.get(x.maker) ?? []), x]);
    return [...m].sort(([x], [y]) => x.localeCompare(y));
  }, []);
  const read = async (f: File | undefined) => {
    if (!f) return;
    try {
      const s = JSON.parse(await f.text()) as Schematic;
      if (!Array.isArray(s.parts) || !Array.isArray(s.wires)) throw new Error("not a schematic");
      setBad(null);
      onFile({ name: f.name.replace(/\.(valvelab\.)?json$/i, ""), schematic: { ...s, annotations: s.annotations ?? [] } });
    } catch {
      setBad(`${f.name} isn't a valid schematic file.`);
    }
  };
  const known =
    !value ||
    (value.startsWith("amp:") && CATALOG_INDEX.some((x) => `amp:${x.slug}` === value)) ||
    designs.some((d) => `design:${d.id}` === value) ||
    (value.startsWith("file:") && !!files[Number(value.slice(5))]);
  const problem = bad ?? (state.status === "missing" ? "That schematic wasn't found." : state.status === "offline" ? "That one isn’t kept on this device, so it needs a connection. To have it next time, use “Keep offline” in the catalog while you’re online." : state.status === "error" ? "Couldn't load that schematic. Please try again." : null);
  return (
    <div className="min-w-0">
      <div className="mb-1 text-xs font-bold uppercase tracking-wide text-stone-500">{label}</div>
      <div className="flex gap-2">
        <select
          aria-label={`${label} schematic`}
          value={value.startsWith("file:") && !known ? "" : value}
          onChange={(e) => {
            setBad(null);
            onChange(e.target.value);
          }}
          className="min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm"
        >
          <option value="">Choose a schematic…</option>
          {!known && !value.startsWith("file:") && <option value={value}>{state.status === "ok" ? state.name : "…"}</option>}
          {files.length > 0 && (
            <optgroup label="Files">
              {files.map((f, i) => (
                <option key={i} value={`file:${i}`}>{f.name}</option>
              ))}
            </optgroup>
          )}
          {designs.length > 0 && (
            <optgroup label="My designs">
              {designs.map((d) => (
                <option key={d.id} value={`design:${d.id}`}>{d.folder ? `${d.folder} / ` : ""}{d.name}</option>
              ))}
            </optgroup>
          )}
          {makers.map(([maker, list]) => (
            <optgroup key={maker} label={maker}>
              {list.map((x) => (
                <option key={x.slug} value={`amp:${x.slug}`} disabled={!online && kept?.[x.slug] === undefined}>{x.name}{!online && kept?.[x.slug] !== undefined ? " ✓ offline" : ""}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          aria-label={`${label} file`}
          hidden
          onChange={(e) => {
            read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button onClick={() => input.current?.click()} className="shrink-0 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium">
          File…
        </button>
      </div>
      {problem && <p className="mt-1 text-sm text-red-700">{problem}</p>}
    </div>
  );
}
