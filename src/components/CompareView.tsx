"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Part, Schematic } from "@/lib/schematic/types";
import { compareSchematics, differences, type Comparison, type FieldChange, type PartChange, type PartOnly } from "@/lib/schematic/compare";
import { bounds, splitRef } from "@/lib/schematic/geometry";
import { displayRating, displayValue } from "@/lib/schematic/format";
import { symbolFor } from "@/lib/schematic/symbols";
import { localDesignStore, type Design } from "@/lib/designs";
import { usePrefs } from "@/lib/prefs";
import { CATALOG_INDEX } from "@/data/catalog-client";
import { loadCatalogSchematic } from "@/lib/offline/catalog";
import { useDesignStore } from "./AuthProvider";
import SchematicCanvas, { type Target } from "./SchematicCanvas";

type Named = { name: string; schematic: Schematic };
/** "design:<id>", "amp:<slug>" or "file:<n>" (files live only in this page) */
type SourceKey = string;
type Loaded = { status: "none" | "loading" | "missing" | "error" } | ({ status: "ok" } & Named);
type View = "both" | "a" | "b";
/** The part picked in the list or on a drawing, by its id in each schematic */
type Pick = { a?: string; b?: string; fromList?: boolean } | null;

const COLORS = { added: "#16a34a", removed: "#dc2626", changed: "#d97706" };

function useSource(key: SourceKey, files: Named[]): Loaded {
  const { store, ready } = useDesignStore();
  const [got, setGot] = useState<{ key: SourceKey; result: Loaded } | null>(null);
  const [kind, id] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
  useEffect(() => {
    if (kind !== "amp" && (kind !== "design" || !ready)) return;
    let active = true;
    (async (): Promise<Loaded> => {
      if (kind === "amp") {
        const r = await loadCatalogSchematic(id);
        return r ? { status: "ok", ...r } : { status: "missing" };
      }
      const d = (await store.get(id)) ?? (store.kind === "account" ? await localDesignStore.get(id) : undefined);
      return d ? { status: "ok", name: d.name, schematic: d.schematic } : { status: "missing" };
    })()
      .catch((e): Loaded => {
        console.error(e);
        return { status: "error" };
      })
      .then((result) => active && setGot({ key, result }));
    return () => {
      active = false;
    };
  }, [key, kind, id, store, ready]);
  const file = kind === "file" ? files[Number(id)] : undefined;
  return useMemo<Loaded>(() => {
    if (!key) return { status: "none" };
    if (kind === "file") return file ? { status: "ok", ...file } : { status: "none" };
    if (kind !== "amp" && kind !== "design") return { status: "missing" };
    return got?.key === key ? got.result : { status: "loading" };
  }, [key, kind, file, got]);
}

export default function CompareView() {
  const params = useSearchParams();
  const keyA = params.get("a") ?? "";
  const keyB = params.get("b") ?? "";
  const [files, setFiles] = useState<Named[]>([]);
  const [designs, setDesigns] = useState<Design[]>([]);
  const { store, ready } = useDesignStore();
  const prefs = usePrefs();
  const a = useSource(keyA, files);
  const b = useSource(keyB, files);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    store
      .list()
      .then((d) => active && setDesigns(d))
      .catch((e) => console.error(e));
    return () => {
      active = false;
    };
  }, [store, ready]);

  const go = (x: SourceKey, y: SourceKey) => {
    const q = [x && `a=${encodeURIComponent(x)}`, y && `b=${encodeURIComponent(y)}`].filter(Boolean).join("&");
    window.history.replaceState(null, "", q ? `?${q}` : window.location.pathname);
  };
  const addFile = (f: Named, slot: "a" | "b") => {
    setFiles((x) => [...x, f]);
    const k = `file:${files.length}`;
    go(slot === "a" ? k : keyA, slot === "b" ? k : keyB);
  };

  const result = useMemo(() => (a.status === "ok" && b.status === "ok" ? compareSchematics(a.schematic, b.schematic, prefs) : null), [a, b, prefs]);

  return (
    <div className="space-y-4">
      <div className="grid items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
        <SourcePicker label="Before" value={keyA} onChange={(k) => go(k, keyB)} onFile={(f) => addFile(f, "a")} designs={designs} files={files} state={a} />
        <button
          onClick={() => go(keyB, keyA)}
          disabled={!keyA && !keyB}
          className="justify-self-start rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium disabled:opacity-50"
          title="Swap before and after"
        >
          ⇄ Swap
        </button>
        <SourcePicker label="After" value={keyB} onChange={(k) => go(keyA, k)} onFile={(f) => addFile(f, "b")} designs={designs} files={files} state={b} />
      </div>
      {result && a.status === "ok" && b.status === "ok" ? (
        <Results key={`${keyA}|${keyB}`} a={a} b={b} c={result} />
      ) : a.status === "loading" || b.status === "loading" ? (
        <p className="text-stone-500">Loading…</p>
      ) : (
        <p className="rounded-lg border border-dashed border-stone-300 p-6 text-stone-600">
          Choose two schematics above. To see how a design has changed over time, export it from the editor now and then, and compare an old file with the
          current version.
        </p>
      )}
    </div>
  );
}

function SourcePicker({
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
  const problem = bad ?? (state.status === "missing" ? "That schematic wasn't found." : state.status === "error" ? "Couldn't load that schematic. Please try again." : null);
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
                <option key={x.slug} value={`amp:${x.slug}`}>{x.name}</option>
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

/** Colours for one drawing: what's only there, what changed, and the wires involved. */
function marks(s: Schematic, only: Set<string>, onlyColor: string, changed: Set<string>, movedPins: Set<string>) {
  const parts = new Map<string, string>();
  const wires = new Map<string, string>();
  for (const id of changed) parts.set(id, COLORS.changed);
  for (const id of only) parts.set(id, onlyColor);
  for (const w of s.wires) {
    if (only.has(splitRef(w.a)[0]) || only.has(splitRef(w.b)[0])) wires.set(w.id, onlyColor);
    else if (movedPins.has(w.a) || movedPins.has(w.b)) wires.set(w.id, COLORS.changed);
  }
  return { parts, wires };
}

function Results({ a, b, c }: { a: Named; b: Named; c: Comparison }) {
  const [view, setView] = useState<View>("both");
  const [pick, setPick] = useState<Pick>(null);
  const drawings = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const ma = useMemo(
    () =>
      marks(a.schematic, new Set(c.removed.map((x) => x.part.id)), COLORS.removed, new Set(c.changed.map((x) => x.a.id)), new Set(c.changed.flatMap((x) => x.moves.map((m) => m.a)))),
    [a, c],
  );
  const mb = useMemo(
    () => marks(b.schematic, new Set(c.added.map((x) => x.part.id)), COLORS.added, new Set(c.changed.map((x) => x.b.id)), new Set(c.changed.flatMap((x) => x.moves.map((m) => m.b)))),
    [b, c],
  );
  const back = useMemo(() => new Map([...c.pairs].map(([x, y]) => [y, x])), [c]);

  const choose = (p: NonNullable<Pick>) => {
    setPick({ ...p, fromList: true });
    // Showing one drawing: switch if the part is only on the other.
    if (view === "a" && !p.a) setView("b");
    if (view === "b" && !p.b) setView("a");
    drawings.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  const tap = (side: "a" | "b") => (t: Target) => {
    if (t.type !== "part") return setPick(null);
    const p = side === "a" ? { a: t.id, b: c.pairs.get(t.id) } : { a: back.get(t.id), b: t.id };
    setPick(p);
    list.current?.querySelector(`[data-pick="${CSS.escape(`${p.a ?? ""}|${p.b ?? ""}`)}"]`)?.scrollIntoView({ block: "nearest" });
  };

  // Wide drawings go one above the other, tall ones side by side.
  const wide = useMemo(() => [a, b].every((x) => ((r) => r.w > r.h * 1.3)(bounds(x.schematic))), [a, b]);
  const total = differences(c);
  const listed = useMemo(
    () => new Set([...c.removed.map((x) => `${x.part.id}|`), ...c.added.map((x) => `|${x.part.id}`), ...[...c.changed, ...c.noted].map((x) => `${x.a.id}|${x.b.id}`)]),
    [c],
  );
  const same = pick && !listed.has(`${pick.a ?? ""}|${pick.b ?? ""}`) ? b.schematic.parts.find((p) => p.id === pick.b && p.kind !== "junction" && p.kind !== "ground" && p.kind !== "netlabel") : undefined;

  const pane = (side: "a" | "b") => {
    const [x, m] = side === "a" ? [a, ma] : [b, mb];
    return (
      <div className="min-w-0">
        <div className="mb-1 truncate text-sm">
          <span className="font-bold">{side === "a" ? "Before" : "After"}</span> <span className="text-stone-500">{x.name}</span>
        </div>
        <SchematicCanvas
          schematic={x.schematic}
          className={`${view === "both" ? (wide ? "h-[30vh] lg:h-[36vh]" : "h-[36vh] lg:h-[68vh]") : "h-[50vh] lg:h-[68vh]"} rounded-lg border border-stone-300 shadow-inner`}
          partColors={m.parts}
          wireColors={m.wires}
          selectedPart={pick?.[side]}
          focusPart={pick?.[side]}
          focusWidth={pick?.fromList ? 700 : undefined}
          focusKey={pick}
          showPinNumbers={false}
          onTap={tap(side)}
        />
      </div>
    );
  };

  const row = (p: { a?: string; b?: string }) => {
    const on = !!pick && pick.a === p.a && pick.b === p.b;
    return {
      "data-pick": `${p.a ?? ""}|${p.b ?? ""}`,
      "aria-pressed": on,
      onClick: () => choose(p),
      className: `block w-full rounded-md border p-2 text-left ${on ? "border-blue-500 ring-1 ring-blue-500" : "border-stone-200 hover:border-stone-400"}`,
    };
  };

  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <div className="flex rounded-lg border border-stone-300 bg-white p-0.5">
            {([["both", "Both"], ["a", "Before"], ["b", "After"]] as const).map(([v, label]) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={`rounded-md px-3 py-1 font-medium ${view === v ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="flex flex-wrap gap-x-3 text-xs text-stone-600">
            <Key color={COLORS.removed}>Removed</Key>
            <Key color={COLORS.added}>Added</Key>
            <Key color={COLORS.changed}>Changed</Key>
          </span>
        </div>
        <div ref={drawings} className={`grid gap-3 ${view === "both" && !wide ? "lg:grid-cols-2" : ""}`}>
          {view !== "b" && pane("a")}
          {view !== "a" && pane("b")}
        </div>
        <p className="mt-2 text-xs text-stone-500">Tap a difference in the list to find it on the drawings, or tap a part to see what changed. Scroll or pinch to zoom, drag to pan.</p>
      </div>

      <aside ref={list} className="shrink-0 space-y-4 rounded-lg border border-stone-200 bg-white p-4 text-sm lg:max-h-[78vh] lg:w-96 lg:overflow-y-auto">
        <div>
          <h2 className="text-lg font-bold">{total === 0 ? "Same circuit" : `${total} part${total === 1 ? "" : "s"} differ${total === 1 ? "s" : ""}`}</h2>
          {total > 0 && (
            <p className="text-stone-600">
              {[c.removed.length && `${c.removed.length} removed`, c.added.length && `${c.added.length} added`, c.changed.length && `${c.changed.length} changed`].filter(Boolean).join(", ")}
            </p>
          )}
          {total === 0 && <p className="text-stone-600">Every part, value and connection matches{c.noted.length ? ", apart from labels and notes" : ""}.</p>}
          {c.redrawn > 0 && (
            <p className="mt-1 text-xs text-stone-500">
              {c.redrawn} matching part{c.redrawn === 1 ? " is" : "s are"} drawn in a different place, which doesn’t affect the circuit.
            </p>
          )}
          {c.similarity < 0.7 && (
            <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 p-2 text-amber-900">
              These are quite different circuits: only {Math.round(c.similarity * 100)}% of the parts could be matched up, so some pairings may be wrong.
            </p>
          )}
          {same && <p className="mt-2 rounded-md border border-stone-200 p-2">{partName(same)}: no difference.</p>}
        </div>

        {c.removed.length > 0 && (
          <Group title="Removed" sign="−" tone="text-red-700">
            {c.removed.map((x) => <OnlyRow key={x.part.id} x={x} {...row({ a: x.part.id })} />)}
          </Group>
        )}
        {c.added.length > 0 && (
          <Group title="Added" sign="+" tone="text-emerald-700">
            {c.added.map((x) => <OnlyRow key={x.part.id} x={x} {...row({ b: x.part.id })} />)}
          </Group>
        )}
        {c.changed.length > 0 && (
          <Group title="Changed" sign="~" tone="text-amber-700">
            {c.changed.map((x) => <ChangedRow key={x.b.id} x={x} {...row({ a: x.a.id, b: x.b.id })} />)}
          </Group>
        )}
        {c.noted.length > 0 && (
          <details>
            <summary className="cursor-pointer font-semibold text-stone-600">Labels and notes only ({c.noted.length})</summary>
            <ul className="mt-2 space-y-2">
              {c.noted.map((x) => (
                <li key={x.b.id}>
                  <button {...row({ a: x.a.id, b: x.b.id })}>
                    <Title x={x} />
                    <Fields fields={x.notes} />
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </aside>
    </div>
  );
}

function Key({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block h-2 w-5 rounded-full" style={{ background: color }} />
      {children}
    </span>
  );
}

function Group({ title, sign, tone, children }: { title: string; sign: string; tone: string; children: React.ReactNode[] }) {
  return (
    <section>
      <h3 className={`mb-1 font-bold ${tone}`}>
        <span aria-hidden>{sign} </span>
        {title} ({children.length})
      </h3>
      <ul className="space-y-2">
        {children.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </section>
  );
}

const partName = (p: Part) => p.ref ?? symbolFor(p).name;

type RowProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { "data-pick": string };

function OnlyRow({ x, ...props }: { x: PartOnly } & RowProps) {
  const prefs = usePrefs();
  const p = x.part;
  return (
    <button {...props}>
      <span className="font-semibold">{partName(p)}</span> {displayValue(p, prefs)} <span className="text-stone-500">{displayRating(p.rating, prefs)}</span>
      {x.leads.map((l) => (
        <span key={l.lead} className="block text-stone-600">
          <span className="text-stone-500">{l.lead}:</span> {l.to}
        </span>
      ))}
    </button>
  );
}

function ChangedRow({ x, ...props }: { x: PartChange } & RowProps) {
  return (
    <button {...props}>
      <Title x={x} />
      <Fields fields={x.fields} />
      {x.moves.map((m) => (
        <span key={m.b} className="block text-stone-600">
          <span className="text-stone-500">{m.lead}:</span> was on {m.from}, now on <strong className="font-semibold text-stone-900">{m.to}</strong>
        </span>
      ))}
    </button>
  );
}

function Title({ x }: { x: PartChange }) {
  const prefs = usePrefs();
  const [p, q] = [partName(x.a), partName(x.b)];
  return (
    <span className="block">
      <span className="font-semibold">{q}</span>
      {p !== q && <span className="text-stone-500"> (was {p})</span>}
      {!x.fields.some((f) => f.name === "Value") && x.b.value && <> {displayValue(x.b, prefs)}</>}
    </span>
  );
}

function Fields({ fields }: { fields: FieldChange[] }) {
  return fields.map((f) => (
    <span key={f.name} className="block text-stone-600">
      <span className="text-stone-500">{f.name}:</span> {f.from} → <strong className="font-semibold text-stone-900">{f.to}</strong>
    </span>
  ));
}
