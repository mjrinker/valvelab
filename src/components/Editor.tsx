"use client";

import { panelLabel } from "@/lib/schematic/panel";
import { toggleMod } from "@/lib/schematic/mods";
import { useCatalogEdit, type CatalogRef } from "@/lib/catalog-edit";
import { useIsAdmin } from "@/lib/reviews";
import { buildLayoutModel } from "@/lib/layout/geometry";
import { LightDrawingsToggle } from "./ThemeProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import { PALETTE, SYMBOLS } from "@/lib/schematic/symbols";
import { orthoPath, resolvePin, snap, type Pt } from "@/lib/schematic/geometry";
import { buildBom } from "@/lib/knowledge";
import { newId, type Design } from "@/lib/designs";
import { useAuth, useDesignStore } from "./AuthProvider";
import SchematicCanvas, { type Target } from "./SchematicCanvas";
import { PartInfo } from "./PartInfo";

type Tool = { t: "select" } | { t: "wire" } | { t: "place"; kind: PartKind };

const SEQ_MS = 650;
/** Keyboard shortcuts: reference-designator letters → what to place. */
export const SHORTCUTS: Record<string, PartKind | "wire"> = {
  W: "wire",
  R: "resistor",
  C: "capacitor",
  CE: "ecap",
  E: "ecap",
  VR: "pot",
  P: "pot",
  V: "triode",
  VT: "triode",
  VP: "pentode",
  VD: "rectifier",
  D: "diode",
  J: "jack",
  JS: "jacksw",
  S: "switch",
  SP: "spdt",
  F: "fuse",
  T: "ot",
  TO: "ot",
  TP: "pt",
  TX: "xfmr",
  L: "choke",
  LS: "speaker",
  PL: "lamp",
  A: "acin",
  B: "block",
  G: "ground",
  N: "netlabel",
  X: "junction",
};
type Sel = { type: "part" | "wire"; id: string } | null;

/** Short ids for parts and wires inside one schematic. */
const uid = (prefix: string) => `${prefix}${Math.random().toString(36).slice(2, 10)}`;

const blank = (): Schematic => ({ title: "Untitled", parts: [], wires: [], annotations: [] });

export default function Editor({
  initial,
  designId,
  basedOn,
  initialName,
  folder,
  catalog,
}: {
  initial?: Schematic;
  designId?: string;
  basedOn?: string;
  initialName?: string;
  /** Folder the saved design is filed under (kept on save) */
  folder?: string;
  /** Opened from a live catalog entry: maintainers can save the schematic back to it */
  catalog?: CatalogRef;
}) {
  const { store, ready } = useDesignStore();
  const { configured, user, signIn } = useAuth();
  const isAdmin = useIsAdmin(user?.id);
  const catalogEdit = useCatalogEdit(catalog);
  const [hist, setHist] = useState<{ doc: Schematic; past: Schematic[]; future: Schematic[] }>(() => ({
    doc: structuredClone(initial ?? blank()),
    past: [],
    future: [],
  }));
  const { doc, past, future } = hist;
  const [name, setName] = useState(initialName ?? initial?.title ?? "Untitled design");
  const [id, setId] = useState(designId);
  const [tool, setTool] = useState<Tool>({ t: "select" });
  const [sel, setSel] = useState<Sel>(null);
  const [pending, setPending] = useState<{ a: string; via: [number, number][] } | null>(null);
  const [hover, setHover] = useState<Pt | null>(null);
  const [panel, setPanel] = useState<"props" | "info" | "bom" | "mods">("props");
  const [status, setStatus] = useState<string>("");
  const [dirty, setDirty] = useState(false);
  const drag = useRef<{ id: string; dx: number; dy: number; started: boolean } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  /* ---------- history ---------- */
  const commit = useCallback(
    (next: Schematic | ((d: Schematic) => Schematic), record = true) => {
      setHist((s) => {
        const n = typeof next === "function" ? next(s.doc) : next;
        return record ? { doc: n, past: [...s.past.slice(-99), s.doc], future: [] } : { ...s, doc: n };
      });
      setDirty(true);
    },
    [],
  );
  const undo = useCallback(() => {
    setHist((s) => (s.past.length ? { doc: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.doc, ...s.future] } : s));
    setDirty(true);
  }, []);
  const redo = useCallback(() => {
    setHist((s) => (s.future.length ? { doc: s.future[0], past: [...s.past, s.doc], future: s.future.slice(1) } : s));
    setDirty(true);
  }, []);

  /* ---------- operations ---------- */
  const selectedPart = sel?.type === "part" ? doc.parts.find((p) => p.id === sel.id) : undefined;
  const selectedWire = sel?.type === "wire" ? doc.wires.find((w) => w.id === sel.id) : undefined;

  const updatePart = (pid: string, patch: Partial<Part>, record = true) =>
    commit((d) => ({ ...d, parts: d.parts.map((p) => (p.id === pid ? { ...p, ...patch } : p)) }), record);

  const rotateSel = useCallback(() => {
    if (sel?.type !== "part") return;
    commit((d) => ({
      ...d,
      parts: d.parts.map((p) => (p.id === sel.id ? { ...p, rot: (((p.rot + 90) % 360) as Rotation) } : p)),
    }));
  }, [sel, commit]);

  // Flip in screen space. Parts mirror left↔right in their own frame before rotating,
  // so a turned part flips the other way; a vertical flip is a mirror plus a half turn.
  // Net labels have no mirror: flipping just points them the other way.
  const flipSel = useCallback(
    (axis: "h" | "v") => {
      if (sel?.type !== "part") return;
      commit((d) => ({
        ...d,
        parts: d.parts.map((p) => {
          if (p.id !== sel.id) return p;
          const sideways = p.rot === 90 || p.rot === 270;
          const halfTurn = (axis === "v") !== sideways;
          const rot = (halfTurn ? (p.rot + 180) % 360 : p.rot) as Rotation;
          if (p.kind === "netlabel" || p.kind === "ground" || p.kind === "junction")
            return (axis === "h") !== sideways ? { ...p, rot: ((p.rot + 180) % 360) as Rotation } : p;
          return { ...p, rot, mirror: !p.mirror || undefined };
        }),
      }));
    },
    [sel, commit],
  );

  const deleteSel = useCallback(() => {
    if (!sel) return;
    if (sel.type === "part") {
      commit((d) => ({
        ...d,
        parts: d.parts.filter((p) => p.id !== sel.id),
        wires: d.wires.filter((w) => !w.a.startsWith(`${sel.id}.`) && !w.b.startsWith(`${sel.id}.`)),
      }));
    } else {
      commit((d) => ({ ...d, wires: d.wires.filter((w) => w.id !== sel.id) }));
    }
    setSel(null);
  }, [sel, commit]);

  const nextRef = (kind: PartKind) => {
    const base = SYMBOLS[kind].defaults.ref;
    if (!base) return undefined;
    const prefix = base.replace(/\d.*$/, "");
    let max = 0;
    for (const p of doc.parts) {
      const m = p.ref?.match(new RegExp(`^${prefix}(\\d+)`));
      if (m) max = Math.max(max, Number(m[1]));
    }
    return `${prefix}${max + 1}`;
  };

  const placePart = (kind: PartKind, pt: Pt) => {
    const d = SYMBOLS[kind].defaults;
    const part: Part = {
      id: uid("p"),
      kind,
      x: snap(pt.x),
      y: snap(pt.y),
      rot: 0,
      ref: nextRef(kind),
      value: d.value,
      rating: d.rating,
      label: d.label,
    };
    commit((doc) => ({ ...doc, parts: [...doc.parts, part] }));
    setSel({ type: "part", id: part.id });
    setPanel("props");
    setTool({ t: "select" });
  };

  /* ---------- canvas events ---------- */
  const onDown = (t: Target, pt: Pt) => {
    if (tool.t === "select" && t.type === "part") {
      const p = doc.parts.find((q) => q.id === t.id)!;
      drag.current = { id: p.id, dx: pt.x - p.x, dy: pt.y - p.y, started: false };
      setSel({ type: "part", id: p.id });
      return true;
    }
    return false;
  };

  const onMove = (pt: Pt) => {
    setHover(pt);
    const dr = drag.current;
    if (!dr) return;
    const nx = snap(pt.x - dr.dx);
    const ny = snap(pt.y - dr.dy);
    const p = doc.parts.find((q) => q.id === dr.id);
    if (!p || (p.x === nx && p.y === ny)) return;
    updatePart(dr.id, { x: nx, y: ny }, !dr.started);
    dr.started = true;
  };

  const onUp = () => {
    drag.current = null;
  };

  const onTap = (t: Target, pt: Pt) => {
    if (tool.t === "place") {
      if (t.type === "bg" || t.type === "wire") placePart(tool.kind, pt);
      return;
    }
    if (tool.t === "wire") {
      if (t.type === "pin") {
        if (!pending) setPending({ a: t.ref, via: [] });
        else if (t.ref !== pending.a) {
          const wire: Wire = { id: uid("w"), a: pending.a, b: t.ref, via: pending.via.length ? pending.via : undefined };
          commit((d) => ({ ...d, wires: [...d.wires, wire] }));
          setPending(null);
        }
      } else if (pending) {
        const last = pending.via.length ? { x: pending.via.at(-1)![0], y: pending.via.at(-1)![1] } : resolvePin(doc, pending.a)!;
        const corner = orthoPath([last, { x: snap(pt.x), y: snap(pt.y) }]);
        setPending({ ...pending, via: [...pending.via, ...corner.slice(1).map((c) => [c.x, c.y] as [number, number])] });
      }
      return;
    }
    // select tool
    if (t.type === "part") setSel({ type: "part", id: t.id });
    else if (t.type === "wire") setSel({ type: "wire", id: t.id });
    else setSel(null);
  };

  // The shortcuts popover opens under its button, nudged left if it would run off the window.
  const [shortcutsPos, setShortcutsPos] = useState<{ left: number; top: number }>({ left: 8, top: 120 });
  const placeShortcuts = (e: React.SyntheticEvent<HTMLDetailsElement>) => {
    const el = e.currentTarget;
    if (!el.open) return;
    const r = el.querySelector("summary")!.getBoundingClientRect();
    const w = Math.min(320, window.innerWidth - 16);
    setShortcutsPos({ left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), top: r.bottom + 4 });
  };

  /* ---------- keyboard ---------- */
  // Place parts by their reference-designator letters: R, C, VR, V, J… A second letter
  // typed within SEQ_MS refines the first (V → VR pot, C → CE electrolytic).
  const seq = useRef<{ keys: string; at: number }>({ keys: "", at: 0 });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (e.key === " ") {
        e.preventDefault();
        rotateSel();
      } else if (e.shiftKey && !e.ctrlKey && !e.metaKey && (e.key === "H" || e.key === "V")) {
        e.preventDefault();
        flipSel(e.key === "H" ? "h" : "v");
      } else if (e.key === "Delete" || e.key === "Backspace") deleteSel();
      else if (e.key === "Escape") {
        setPending(null);
        setTool({ t: "select" });
        seq.current.keys = "";
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && /^[a-z]$/i.test(e.key)) {
        const k = e.key.toUpperCase();
        const now = Date.now();
        const keys = now - seq.current.at < SEQ_MS ? seq.current.keys + k : k;
        const hit = SHORTCUTS[keys] ? keys : SHORTCUTS[k] ? k : null;
        if (!hit) return;
        seq.current = { keys: hit, at: now };
        const action = SHORTCUTS[hit];
        setPending(null);
        setTool(action === "wire" ? { t: "wire" } : { t: "place", kind: action });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, rotateSel, flipSel, deleteSel]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /* ---------- persistence ---------- */
  const save = async () => {
    if (!ready) return;
    const design: Omit<Design, "createdAt" | "updatedAt"> = {
      id: id ?? newId(),
      name,
      basedOn,
      folder,
      schematic: { ...doc, title: name },
    };
    setStatus("Saving…");
    try {
      const saved = await store.save(design);
      setDirty(false);
      setStatus(store.kind === "account" ? "Saved to your account ✓" : "Saved in this browser ✓");
      setTimeout(() => setStatus(""), 2500);
      if (saved.id !== id) {
        setId(saved.id);
        // Update the URL without remounting the editor (keeps undo history and status).
        window.history.replaceState(null, "", `/editor?id=${saved.id}`);
      }
    } catch (e) {
      console.error(e);
      setStatus("Save failed. Check your connection and try again.");
    }
  };

  /** Maintainers: replace the catalog entry's schematic with this one. */
  const saveToCatalog = async () => {
    if (!catalog) return;
    if (doc.mods?.some((m) => m.on)) {
      window.alert("Switch the mods off before saving to the catalog: the catalog holds the stock circuit.");
      return;
    }
    const { mods: _mods, ...rest } = doc; // eslint-disable-line @typescript-eslint/no-unused-vars -- mods live on the entry
    const schematic = { ...rest, title: catalog.amp.schematic.title };
    if (catalog.amp.layout) {
      const issues = buildLayoutModel(schematic, catalog.amp.layout).issues.filter((i) => i.severity === "error");
      if (issues.length && !window.confirm(`The wiring layout no longer matches this schematic (${issues.length} error${issues.length > 1 ? "s" : ""}, e.g. "${issues[0].message}"). Save anyway?`))
        return;
    }
    const summary = window.prompt("Describe the change (shown in the revision history):", "Schematic edited");
    if (summary === null) return;
    setStatus("Saving to catalog…");
    if (await catalogEdit.save({ ...catalog.amp, schematic }, summary || "Schematic edited")) {
      setDirty(false);
      setStatus(`Saved to the catalog ✓`);
    } else setStatus("");
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ ...doc, title: name }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${name.replace(/[^\w-]+/g, "_")}.valvelab.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = async (f: File) => {
    try {
      const s = JSON.parse(await f.text()) as Schematic;
      if (!Array.isArray(s.parts) || !Array.isArray(s.wires)) throw new Error("not a schematic");
      commit({ ...s, annotations: s.annotations ?? [] });
      if (s.title) setName(s.title);
      setStatus("Imported ✓");
    } catch {
      setStatus("That file isn't a valid schematic.");
    }
  };

  /* ---------- preview overlay ---------- */
  const overlay = useMemo(() => {
    if (tool.t === "wire" && pending) {
      const a = resolvePin(doc, pending.a);
      if (!a) return null;
      const pts = [a, ...pending.via.map(([x, y]) => ({ x, y }))];
      if (hover) pts.push({ x: snap(hover.x), y: snap(hover.y) });
      const path = orthoPath(pts);
      return <polyline points={path.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#2563eb" strokeWidth={2} strokeDasharray="5 4" pointerEvents="none" />;
    }
    if (tool.t === "place" && hover) {
      const sym = SYMBOLS[tool.kind];
      return (
        <g transform={`translate(${snap(hover.x)},${snap(hover.y)})`} opacity={0.45} pointerEvents="none" fill="none" stroke="#2563eb" strokeWidth={1.8}>
          {sym.draw({ id: "ghost", kind: tool.kind, x: 0, y: 0, rot: 0, ...sym.defaults }) ?? <rect x={0} y={-8} width={40} height={16} />}
        </g>
      );
    }
    return null;
  }, [tool, pending, hover, doc]);

  const bom = useMemo(() => buildBom(doc), [doc]);
  const hint =
    tool.t === "wire"
      ? pending
        ? "Click another pin to finish. Click empty space to add a bend. Esc cancels."
        : "Click a pin (blue circle) to start a wire."
      : tool.t === "place"
        ? `Click the canvas to place: ${SYMBOLS[tool.kind].name}`
        : "Drag parts to move them. Space rotates, Shift+H/V flips, Del deletes, W draws wires, Ctrl+Z undoes.";

  return (
    <div className="flex flex-col gap-3">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setDirty(true);
          }}
          className="rounded-md border border-stone-300 px-3 py-1.5 font-semibold min-w-0 w-56"
          aria-label="Design name"
        />
        <ToolBtn active={tool.t === "select"} onClick={() => { setTool({ t: "select" }); setPending(null); }}>Select</ToolBtn>
        <ToolBtn active={tool.t === "wire"} onClick={() => setTool({ t: "wire" })}>Wire</ToolBtn>
        <select
          className="rounded-md border border-stone-300 px-2 py-1.5 text-sm"
          value={tool.t === "place" ? tool.kind : ""}
          onChange={(e) => e.target.value && setTool({ t: "place", kind: e.target.value as PartKind })}
        >
          <option value="">+ Add part…</option>
          {(["Passive", "Tubes", "Magnetics", "I/O", "Power", "Wiring", "Other"] as const).map((cat) => (
            <optgroup key={cat} label={cat}>
              {PALETTE.filter((k) => SYMBOLS[k].category === cat).map((k) => (
                <option key={k} value={k}>{SYMBOLS[k].name}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <span className="mx-1 h-6 w-px bg-stone-300" />
        <ToolBtn onClick={undo} disabled={!past.length}>Undo</ToolBtn>
        <ToolBtn onClick={redo} disabled={!future.length}>Redo</ToolBtn>
        <ToolBtn onClick={rotateSel} disabled={sel?.type !== "part"} title="Rotate (Space)">Rotate</ToolBtn>
        <ToolBtn onClick={() => flipSel("h")} disabled={sel?.type !== "part"} title="Flip horizontally (Shift+H)">Flip ↔</ToolBtn>
        <ToolBtn onClick={() => flipSel("v")} disabled={sel?.type !== "part"} title="Flip vertically (Shift+V)">Flip ↕</ToolBtn>
        <ToolBtn onClick={deleteSel} disabled={!sel}>Delete</ToolBtn>
        <span className="mx-1 h-6 w-px bg-stone-300" />
        <button onClick={save} className="rounded-md bg-amber-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-amber-700">
          Save
        </button>
        {catalog && isAdmin && catalogEdit.editable && (
          <button
            onClick={saveToCatalog}
            disabled={catalogEdit.busy}
            className="rounded-md border border-amber-500 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
            title={`Maintainers: replace the schematic of ${catalog.amp.name} (catalog r${catalog.revision}) with this one`}
          >
            Save to catalog
          </button>
        )}
        {catalogEdit.error && <span className="text-sm text-red-700">{catalogEdit.error}</span>}
        {id && !dirty && (
          <Link href={`/designs/${id}`} className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-stone-50">
            View
          </Link>
        )}
        <ToolBtn onClick={exportJson}>Export</ToolBtn>
        <ToolBtn onClick={() => fileInput.current?.click()}>Import</ToolBtn>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        <span className="text-sm text-stone-500">{status || (dirty ? "Unsaved changes" : "")}</span>
        <LightDrawingsToggle className="ml-auto" />
        <details className="relative text-sm" onToggle={placeShortcuts}>
          <summary className="cursor-pointer select-none rounded-md border border-stone-300 bg-white px-2 py-1 font-medium hover:bg-stone-50">⌨ Shortcuts</summary>
          <div style={shortcutsPos} className="fixed z-30 max-h-[70vh] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border border-stone-200 bg-white p-3 text-xs shadow-lg">
            <p className="mb-2 text-stone-600">Type a part&apos;s reference letters to place it; a second letter right after refines the first (V → VR).</p>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5">
              {Object.entries(SHORTCUTS).map(([k, v]) => (
                <li key={k}>
                  <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono font-bold">{k}</kbd> {v === "wire" ? "Wire" : SYMBOLS[v].name}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-stone-600">
              <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Space</kbd> rotate ·{" "}
              <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Shift+H</kbd>/<kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Shift+V</kbd> flip ·{" "}
              <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Del</kbd> delete ·{" "}
              <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Esc</kbd> select ·{" "}
              <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Ctrl+Z</kbd> undo
            </p>
          </div>
        </details>
      </div>
      {configured && ready && !user && (
        <div className="text-xs text-stone-500">
          Designs are saved in this browser.{" "}
          <button onClick={signIn} className="underline font-medium text-stone-700">Sign in with Google</button> to keep them in your account
          {dirty ? " (save first: you'll leave this page to sign in)" : ""}.
        </div>
      )}
      <div className="text-xs text-stone-500">{hint}</div>

      <div className="flex flex-col lg:flex-row gap-4">
        <SchematicCanvas
          schematic={doc}
          className="flex-1 min-w-0 h-[60vh] lg:h-[74vh] rounded-lg border border-stone-300"
          selectedPart={selectedPart?.id}
          selectedWire={selectedWire?.id}
          showPins={tool.t === "wire"}
          showVoltages={false}
          overlay={overlay}
          onDown={onDown}
          onMove={onMove}
          onUp={onUp}
          onTap={onTap}
          cursor={tool.t === "select" ? "default" : "crosshair"}
        />

        <aside className="lg:w-96 shrink-0 rounded-lg border border-stone-200 bg-white p-4 lg:max-h-[78vh] lg:overflow-y-auto">
          <div className="mb-3 flex gap-1 text-sm">
            {(doc.mods?.length ? (["props", "info", "bom", "mods"] as const) : (["props", "info", "bom"] as const)).map((p) => (
              <button key={p} onClick={() => setPanel(p)} className={`rounded-md px-3 py-1 font-medium ${panel === p ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100"}`}>
                {p === "props" ? "Properties" : p === "info" ? "Part info" : p === "mods" ? "Mods" : `Parts list (${bom.reduce((n, l) => n + l.qty, 0)})`}
              </button>
            ))}
          </div>

          {panel === "props" &&
            (selectedPart ? (
              <PartProps part={selectedPart} onChange={(patch) => updatePart(selectedPart.id, patch)} />
            ) : selectedWire ? (
              <div className="space-y-3 text-sm">
                <p className="font-semibold">Wire</p>
                <p className="text-stone-600">{selectedWire.a} → {selectedWire.b}</p>
                <button
                  className="rounded-md border border-stone-300 px-3 py-1"
                  onClick={() =>
                    commit((d) => ({
                      ...d,
                      wires: d.wires.map((w) => (w.id === selectedWire.id ? { ...w, route: w.route === "vh" ? "hv" : "vh", via: undefined } : w)),
                    }))
                  }
                >
                  Flip bend direction
                </button>
              </div>
            ) : (
              <p className="text-sm text-stone-500">Select a part or wire to edit it. Use “Add part…” to place new components and “Wire” to connect pins.</p>
            ))}

          {panel === "mods" && (
            <div className="space-y-2 text-sm">
              <p className="text-stone-500">Mods from the catalog entry. Switching one off takes its changes back out, even after other edits.</p>
              {(doc.mods ?? []).map((m, i) => (
                <label key={m.title} className={`block cursor-pointer rounded-md border p-2 ${m.on ? "border-amber-400 bg-amber-50" : "border-stone-200"}`}>
                  <span className="flex items-center gap-2 font-semibold">
                    <input type="checkbox" checked={!!m.on} onChange={() => commit((d) => toggleMod(d, i))} className="accent-amber-600" />
                    {m.title}
                  </span>
                  <span className="mt-1 block text-xs text-stone-600">{m.body}</span>
                </label>
              ))}
            </div>
          )}

          {panel === "info" &&
            (selectedPart ? <PartInfo part={selectedPart} schematic={doc} /> : <p className="text-sm text-stone-500">Select a part to see its info.</p>)}

          {panel === "bom" && (
            <table className="w-full text-sm">
              <tbody>
                {bom.map((l) => (
                  <tr key={`${l.kind}${l.value}${l.rating}`} className="border-b border-stone-100">
                    <td className="py-1 pr-2 font-semibold">{l.qty}×</td>
                    <td className="py-1 pr-2">{l.value} <span className="text-stone-500">{l.rating}</span><div className="text-xs text-stone-500">{SYMBOLS[l.kind].name}</div></td>
                    <td className="py-1 text-xs text-stone-500">{l.refs.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </aside>
      </div>
    </div>
  );
}

function PartProps({ part, onChange }: { part: Part; onChange: (patch: Partial<Part>) => void }) {
  const sym = SYMBOLS[part.kind];
  const field = (key: "ref" | "value" | "rating" | "label" | "panel", label: string, placeholder?: string) => (
    <label className="block">
      <span className="text-xs font-bold uppercase tracking-wide text-stone-500">{label}</span>
      <input
        key={`${part.id}-${key}`}
        defaultValue={part[key] ?? ""}
        placeholder={placeholder}
        onBlur={(e) => e.target.value !== (part[key] ?? "") && onChange({ [key]: e.target.value })}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className="mt-0.5 w-full rounded-md border border-stone-300 px-2 py-1"
      />
    </label>
  );
  return (
    <div className="space-y-3 text-sm">
      <p className="font-semibold">{sym.name}</p>
      {part.kind === "netlabel" ? (
        field("label", "Net name")
      ) : ["ground", "junction"].includes(part.kind) ? (
        <p className="text-stone-500">No properties.</p>
      ) : (
        <>
          {field("ref", "Reference")}
          {field("value", "Value")}
          {field("rating", "Rating (wattage / voltage)")}
          {field(
              "panel",
              "Label (e.g. Volume, Treble, Speed, Standby)",
              part.panel === undefined && panelLabel(part) ? `${panelLabel(part)} (from the notes)` : "none",
            )}
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wide text-stone-500">Notes / role in circuit</span>
            <textarea
              key={`${part.id}-role`}
              defaultValue={part.role ?? ""}
              rows={4}
              onBlur={(e) => e.target.value !== (part.role ?? "") && onChange({ role: e.target.value })}
              className="mt-0.5 w-full rounded-md border border-stone-300 px-2 py-1"
            />
          </label>
        </>
      )}
      <p className="text-xs text-stone-500">Position {part.x}, {part.y} · rotated {part.rot}°{part.mirror ? " · mirrored" : ""}</p>
    </div>
  );
}

function ToolBtn({
  active,
  disabled,
  onClick,
  title,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`rounded-md border px-3 py-1.5 text-sm font-medium disabled:opacity-40 ${active ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white hover:bg-stone-50"}`}
    >
      {children}
    </button>
  );
}
