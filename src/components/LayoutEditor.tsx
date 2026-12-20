"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Layout, LayoutWire, WireColor } from "@/lib/layout/types";
import { PPI, buildLayoutModel, describeTerminal, terminalPos, type Pt } from "@/lib/layout/geometry";
import { useCatalogEdit, type CatalogRef } from "@/lib/catalog-edit";
import { useAuth } from "./AuthProvider";
import { useIsAdmin } from "@/lib/reviews";
import LayoutCanvas, { WIRE_COLORS, type LayoutTarget } from "./LayoutCanvas";

const SNAP = 0.05; // inches
const snap = (v: number) => Math.round(v / SNAP) * SNAP;
const round = (v: number) => Math.round(v * 1000) / 1000;
const uid = () => `w${Math.random().toString(36).slice(2, 8)}`;
/** Parts that sit on board terminals rather than being a fixture */
const BOARD_KINDS = new Set(["resistor", "capacitor", "ecap", "diode"]);

type Sel = { type: "fixture" | "wire" | "part"; id: string } | { type: "via"; wire: string; i: number } | null;
type Tool = { t: "select" } | { t: "wire"; from?: string } | { t: "lead"; part: string; pin: string };
type Drag = { kind: "fixture"; id: string; dx: number; dy: number; started: boolean } | { kind: "via"; wire: string; i: number; started: boolean };

/**
 * Maintainers: edit a catalog entry's wiring layout. Move fixtures, rotate them, add and
 * recolour wires, bend them, and move board parts' leads to other terminals. The check
 * against the schematic updates as you go; saving sends only the layout.
 */
export default function LayoutEditor({ catalog }: { catalog: CatalogRef }) {
  const { user } = useAuth();
  const isAdmin = useIsAdmin(user?.id);
  const edit = useCatalogEdit(catalog);
  const router = useRouter();
  const schematic = catalog.amp.schematic;
  const [hist, setHist] = useState(() => ({ l: structuredClone(catalog.amp.layout!) as Layout, past: [] as Layout[], future: [] as Layout[] }));
  const l = hist.l;
  const [sel, setSel] = useState<Sel>(null);
  const [tool, setTool] = useState<Tool>({ t: "select" });
  const [color, setColor] = useState<WireColor>("yellow");
  const [hover, setHover] = useState<Pt | null>(null);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState("");
  const drag = useRef<Drag | null>(null);
  const model = useMemo(() => buildLayoutModel(schematic, l), [schematic, l]);
  const pos = useCallback((ref: string) => terminalPos(model.idx, ref), [model]);

  const commit = useCallback((f: (l: Layout) => Layout, record = true) => {
    setHist((h) => (record ? { l: f(h.l), past: [...h.past.slice(-99), h.l], future: [] } : { ...h, l: f(h.l) }));
    setDirty(true);
  }, []);
  const undo = useCallback(() => setHist((h) => (h.past.length ? { l: h.past.at(-1)!, past: h.past.slice(0, -1), future: [h.l, ...h.future] } : h)), []);
  const redo = useCallback(() => setHist((h) => (h.future.length ? { l: h.future[0], past: [...h.past, h.l], future: h.future.slice(1) } : h)), []);

  const setWire = (id: string, patch: Partial<LayoutWire>, record = true) =>
    commit((x) => ({ ...x, wires: x.wires.map((w) => (w.id === id ? { ...w, ...patch } : w)) }), record);
  const deleteSel = useCallback(() => {
    if (sel?.type === "wire") {
      commit((x) => ({ ...x, wires: x.wires.filter((w) => w.id !== sel.id) }));
      setSel(null);
    } else if (sel?.type === "via") {
      commit((x) => ({ ...x, wires: x.wires.map((w) => (w.id === sel.wire ? { ...w, via: w.via?.filter((_, j) => j !== sel.i) } : w)) }));
      setSel({ type: "wire", id: sel.wire });
    }
  }, [sel, commit]);
  const rotateFixture = (id: string, by: number) =>
    commit((x) => ({ ...x, fixtures: x.fixtures.map((f) => (f.id === id ? { ...f, rot: (((f.rot ?? 0) + by) % 360 + 360) % 360 } : f)) }));

  /* ---------- canvas ---------- */
  const onDown = (t: LayoutTarget, pt: Pt) => {
    if (tool.t !== "select") return false;
    // Wires often run across a socket's centre: a press near a fixture's centre grabs the
    // fixture (a click without moving still selects the wire).
    const near =
      t.type === "wire" || t.type === "bg" || t.type === "term"
        ? l.fixtures.find((f) => Math.hypot(f.x - pt.x, f.y - pt.y) < 0.3)
        : undefined;
    if (t.type === "fixture" || near) {
      const f = near ?? (t.type === "fixture" ? l.fixtures.find((x) => x.id === t.id) : undefined);
      if (!f) return false;
      drag.current = { kind: "fixture", id: f.id, dx: pt.x - f.x, dy: pt.y - f.y, started: false };
      if (!near) setSel({ type: "fixture", id: f.id });
      return true;
    }
    if (t.type === "via") {
      const [wire, i] = t.id.split(":");
      drag.current = { kind: "via", wire, i: Number(i), started: false };
      setSel({ type: "via", wire, i: Number(i) });
      return true;
    }
    return false;
  };
  const onMove = (pt: Pt) => {
    setHover(pt);
    const d = drag.current;
    if (!d) return;
    if (d.kind === "fixture") {
      const x = round(snap(pt.x - d.dx));
      const y = round(snap(pt.y - d.dy));
      const f = l.fixtures.find((q) => q.id === d.id);
      if (!f || (f.x === x && f.y === y)) return;
      commit((q) => ({ ...q, fixtures: q.fixtures.map((g) => (g.id === d.id ? { ...g, x, y } : g)) }), !d.started);
      if (!d.started) setSel({ type: "fixture", id: d.id });
    } else {
      const v: [number, number] = [round(snap(pt.x)), round(snap(pt.y))];
      commit((q) => ({ ...q, wires: q.wires.map((w) => (w.id === d.wire ? { ...w, via: (w.via ?? []).map((p, j) => (j === d.i ? v : p)) } : w)) }), !d.started);
    }
    d.started = true;
  };
  const onUp = () => {
    drag.current = null;
  };
  const onTap = (t: LayoutTarget) => {
    if (tool.t === "wire") {
      if (t.type !== "term") return setTool({ t: "wire" });
      if (!tool.from) return setTool({ t: "wire", from: t.id });
      if (tool.from === t.id) return;
      const w: LayoutWire = { id: uid(), a: tool.from, b: t.id, color };
      commit((x) => ({ ...x, wires: [...x.wires, w] }));
      setTool({ t: "wire" });
      return;
    }
    if (tool.t === "lead") {
      if (t.type !== "term") return setTool({ t: "select" });
      const { part, pin } = tool;
      commit((x) => {
        const has = x.placements.some((p) => p.part === part);
        const placements = has
          ? x.placements.map((p) => (p.part === part ? { ...p, leads: { ...p.leads, [pin]: t.id } } : p))
          : [...x.placements, { part, leads: { [pin]: t.id } }];
        return { ...x, placements };
      });
      setTool({ t: "select" });
      return;
    }
    if (t.type === "fixture" || t.type === "wire" || t.type === "part") setSel({ type: t.type, id: t.id });
    else if (t.type === "via") {
      const [wire, i] = t.id.split(":");
      setSel({ type: "via", wire, i: Number(i) });
    } else if (t.type === "bg") setSel(null);
  };

  /* ---------- keyboard ---------- */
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
      } else if (e.key === "Delete" || e.key === "Backspace") deleteSel();
      else if (e.key === "Escape") setTool({ t: "select" });
      else if (e.key.toLowerCase() === "w" && !e.ctrlKey && !e.metaKey) setTool({ t: "wire" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, deleteSel]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /* ---------- overlay: bend handles, wire preview ---------- */
  const selWire = sel?.type === "wire" ? sel.id : sel?.type === "via" ? sel.wire : null;
  const overlay = (
    <>
      {selWire &&
        (l.wires.find((w) => w.id === selWire)?.via ?? []).map(([x, y], i) => (
          <circle
            key={i}
            data-kind="via"
            data-id={`${selWire}:${i}`}
            cx={x * PPI}
            cy={y * PPI}
            r={9}
            fill={sel?.type === "via" && sel.i === i ? "#2563eb" : "#ffffff"}
            stroke="#2563eb"
            strokeWidth={3}
            style={{ cursor: "move" }}
          />
        ))}
      {tool.t === "wire" && tool.from && hover && pos(tool.from) && (
        <line
          x1={pos(tool.from)!.x * PPI}
          y1={pos(tool.from)!.y * PPI}
          x2={hover.x * PPI}
          y2={hover.y * PPI}
          stroke={WIRE_COLORS[color].fill}
          strokeWidth={4}
          strokeDasharray="8 6"
          pointerEvents="none"
        />
      )}
    </>
  );

  /* ---------- side panel ---------- */
  const fixture = sel?.type === "fixture" ? l.fixtures.find((f) => f.id === sel.id) : undefined;
  const wire = selWire ? l.wires.find((w) => w.id === selWire) : undefined;
  const partId = sel?.type === "part" ? sel.id : fixture?.part;
  const part = partId ? schematic.parts.find((p) => p.id === partId) : undefined;
  const placement = part ? l.placements.find((p) => p.part === part.id) : undefined;
  const fixtureParts = useMemo(() => new Set(l.fixtures.flatMap((f) => [f.part, ...Object.values(f.pinMap ?? {}).map((r) => r.split(".")[0])])), [l]);
  const unplaced = schematic.parts.filter((p) => BOARD_KINDS.has(p.kind) && !l.placements.some((q) => q.part === p.id) && !fixtureParts.has(p.id));

  const addBend = () => {
    if (!wire) return;
    const a = pos(wire.a);
    const b = pos(wire.b);
    if (!a || !b) return;
    const pts: Pt[] = [a, ...(wire.via ?? []).map(([x, y]) => ({ x, y })), b];
    let k = 0;
    let best = -1;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      if (d > best) {
        best = d;
        k = i;
      }
    }
    const m: [number, number] = [round(snap((pts[k].x + pts[k + 1].x) / 2)), round(snap((pts[k].y + pts[k + 1].y) / 2 + 0.3))];
    const via = [...(wire.via ?? [])];
    via.splice(k, 0, m);
    setWire(wire.id, { via });
    setSel({ type: "via", wire: wire.id, i: k });
  };

  const save = async () => {
    const summary = window.prompt("Describe the change (shown in the revision history):", "Wiring layout edited");
    if (summary === null) return;
    setStatus("Saving…");
    if (await edit.saveLayout(l, summary || "Wiring layout edited")) {
      setDirty(false);
      setStatus("Saved to the catalog ✓");
      router.push(`/amps/${catalog.amp.slug}`);
    } else setStatus("");
  };

  if (!user || !isAdmin)
    return <p className="text-stone-600">The wiring editor is for maintainers. Sign in with a maintainer account to use it.</p>;

  const btn = (on: boolean) => `rounded-md border px-3 py-1.5 text-sm font-medium ${on ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white hover:bg-stone-50"}`;
  const errors = model.issues.filter((i) => i.severity === "error");
  const hint =
    tool.t === "wire"
      ? tool.from
        ? `From ${describeTerminal(model.idx, tool.from)}: click the terminal it goes to. Esc stops.`
        : "Click the terminal the new wire starts at."
      : tool.t === "lead"
        ? `Click the terminal for ${tool.part} lead ${tool.pin}.`
        : "Drag fixtures to move them. Click a wire to recolour it or bend it (drag its blue handles). Del deletes a wire or bend; Ctrl+Z undoes.";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/amps/${catalog.amp.slug}`} className="text-sm text-stone-500 hover:underline">
          ← {catalog.amp.name}
        </Link>
        <span className="mx-1 h-6 w-px bg-stone-300" />
        <button className={btn(tool.t === "select")} onClick={() => setTool({ t: "select" })}>
          Select
        </button>
        <button className={btn(tool.t === "wire")} onClick={() => setTool({ t: "wire" })} title="Add a wire (W)">
          Add wire
        </button>
        <select value={color} onChange={(e) => setColor(e.target.value as WireColor)} className="rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm" title="Colour for new wires">
          {(Object.keys(WIRE_COLORS) as WireColor[]).map((c) => (
            <option key={c} value={c}>
              {c} ({WIRE_COLORS[c].label})
            </option>
          ))}
        </select>
        <button className={btn(false)} onClick={undo} disabled={!hist.past.length}>
          Undo
        </button>
        <button className={btn(false)} onClick={redo} disabled={!hist.future.length}>
          Redo
        </button>
        <button onClick={save} disabled={!dirty || edit.busy} className="rounded-md bg-amber-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50">
          Save to catalog
        </button>
        <span className="text-sm text-stone-500">{edit.error ?? (status || (dirty ? "Unsaved changes" : ""))}</span>
      </div>
      <div className="text-xs text-stone-500">{hint}</div>

      <div className="flex flex-col gap-3 lg:flex-row">
        <LayoutCanvas
          schematic={schematic}
          layout={l}
          model={model}
          className="h-[60vh] min-w-0 flex-1 rounded-lg border border-stone-300 lg:h-[76vh]"
          selectedPart={partId}
          highlightWires={selWire ? new Set([selWire]) : undefined}
          highlightTerms={tool.t === "wire" && tool.from ? new Set([tool.from]) : undefined}
          onDown={onDown}
          onMove={onMove}
          onUp={onUp}
          onTap={onTap}
          overlay={overlay}
          allTerms={tool.t !== "select"}
          cursor={tool.t === "select" ? "default" : "crosshair"}
        />

        <aside className="shrink-0 space-y-4 rounded-lg border border-stone-200 bg-white p-4 text-sm lg:max-h-[80vh] lg:w-96 lg:overflow-y-auto">
          {fixture && (
            <section className="space-y-2">
              <h3 className="font-bold">{fixture.label}</h3>
              <p className="text-xs text-stone-500">
                {fixture.kind} at {fixture.x.toFixed(2)}″, {fixture.y.toFixed(2)}″ · rotated {fixture.rot ?? 0}°
              </p>
              <label className="block">
                <span className="text-xs font-bold uppercase text-stone-500">Label</span>
                <input
                  key={fixture.id}
                  defaultValue={fixture.label}
                  onBlur={(e) => e.target.value !== fixture.label && commit((x) => ({ ...x, fixtures: x.fixtures.map((f) => (f.id === fixture.id ? { ...f, label: e.target.value } : f)) }))}
                  className="mt-0.5 w-full rounded-md border border-stone-300 px-2 py-1"
                />
              </label>
              <div className="flex flex-wrap gap-1">
                {[-90, -15, 15, 90].map((d) => (
                  <button key={d} onClick={() => rotateFixture(fixture.id, d)} className="rounded-md border border-stone-300 px-2 py-1">
                    {d > 0 ? `↻ ${d}°` : `↺ ${-d}°`}
                  </button>
                ))}
              </div>
            </section>
          )}

          {wire && (
            <section className="space-y-2">
              <h3 className="font-bold">Wire</h3>
              <p className="text-xs text-stone-600">
                {describeTerminal(model.idx, wire.a)} → {describeTerminal(model.idx, wire.b)}
              </p>
              <label className="block">
                <span className="text-xs font-bold uppercase text-stone-500">Colour</span>
                <select value={wire.color} onChange={(e) => setWire(wire.id, { color: e.target.value as WireColor })} className="mt-0.5 w-full rounded-md border border-stone-300 bg-white px-2 py-1">
                  {(Object.keys(WIRE_COLORS) as WireColor[]).map((c) => (
                    <option key={c} value={c}>
                      {c} ({WIRE_COLORS[c].label})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-bold uppercase text-stone-500">Kind</span>
                <select
                  value={wire.style ?? ""}
                  onChange={(e) => setWire(wire.id, { style: (e.target.value || undefined) as LayoutWire["style"] })}
                  className="mt-0.5 w-full rounded-md border border-stone-300 bg-white px-2 py-1"
                >
                  <option value="">Plain</option>
                  <option value="shielded">Shielded</option>
                  <option value="twisted">Twisted pair</option>
                </select>
              </label>
              {!wire.via?.length && (
                <label className="block">
                  <span className="text-xs font-bold uppercase text-stone-500">Curve ({(wire.curve ?? 0.12).toFixed(2)})</span>
                  <input
                    type="range"
                    min={-0.4}
                    max={0.4}
                    step={0.02}
                    value={wire.curve ?? 0.12}
                    onChange={(e) => setWire(wire.id, { curve: Number(e.target.value) }, false)}
                    onPointerUp={() => setDirty(true)}
                    className="w-full"
                  />
                </label>
              )}
              <div className="flex flex-wrap gap-2">
                <button onClick={addBend} className="rounded-md border border-stone-300 px-3 py-1">
                  Add bend
                </button>
                {sel?.type === "via" && (
                  <button onClick={deleteSel} className="rounded-md border border-stone-300 px-3 py-1">
                    Delete bend
                  </button>
                )}
                <button
                  onClick={() => {
                    commit((x) => ({ ...x, wires: x.wires.filter((w) => w.id !== wire.id) }));
                    setSel(null);
                  }}
                  className="rounded-md border border-red-200 px-3 py-1 text-red-700"
                >
                  Delete wire
                </button>
              </div>
            </section>
          )}

          {part && BOARD_KINDS.has(part.kind) && (
            <section className="space-y-2">
              <h3 className="font-bold">
                {part.ref ?? part.id} <span className="font-normal text-stone-500">{part.value}</span>
              </h3>
              {(["1", "2", "+", "-"] as const)
                .filter((pin) => (part.kind === "ecap" ? pin === "+" || pin === "-" : pin === "1" || pin === "2"))
                .map((pin) => (
                  <div key={pin} className="flex items-center gap-2">
                    <span className="w-14 text-xs font-bold uppercase text-stone-500">Lead {pin}</span>
                    <span className="flex-1 text-xs">{placement?.leads[pin] ? describeTerminal(model.idx, placement.leads[pin]) : <em>not placed</em>}</span>
                    <button onClick={() => setTool({ t: "lead", part: part.id, pin })} className="rounded-md border border-stone-300 px-2 py-0.5 text-xs">
                      {placement?.leads[pin] ? "Move" : "Place"}
                    </button>
                  </div>
                ))}
            </section>
          )}

          {!fixture && !wire && !part && (
            <p className="text-stone-500">Select a fixture, wire or board part to edit it. Use “Add wire” to run a new wire between two terminals.</p>
          )}

          {unplaced.length > 0 && (
            <section className="space-y-1">
              <h3 className="text-xs font-bold uppercase text-stone-500">Not on the board yet</h3>
              <div className="flex flex-wrap gap-1">
                {unplaced.map((p) => (
                  <button key={p.id} onClick={() => setSel({ type: "part", id: p.id })} className="rounded border border-stone-300 px-2 py-0.5 text-xs">
                    {p.ref ?? p.id}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-1">
            <h3 className="text-xs font-bold uppercase text-stone-500">Check against the schematic</h3>
            {model.issues.length === 0 ? (
              <p className="rounded-md border border-emerald-200 bg-emerald-50 p-2 text-emerald-800">✓ Every lead is wired as the schematic shows.</p>
            ) : (
              <>
                <p className={errors.length ? "text-red-700" : "text-amber-700"}>
                  {errors.length} error{errors.length === 1 ? "" : "s"}, {model.issues.length - errors.length} warning{model.issues.length - errors.length === 1 ? "" : "s"}
                </p>
                <ul className="max-h-60 space-y-1 overflow-y-auto">
                  {model.issues.map((i, n) => (
                    <li key={n} className={`rounded border p-1.5 text-xs ${i.severity === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
                      {i.message}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
