"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Board, BoardKind, Fixture, FixtureKind, Layout, LayoutWire, PartLook, WireColor } from "@/lib/layout/types";
import { assignFixture, assignPlacement, autoPinMap, customBody, boardMountable, partLabel, swapKind } from "@/lib/layout/edit";
import { lookClass, lookOptions } from "@/lib/layout/looks";
import { PPI, allTerminals, buildLayoutModel, describeTerminal, fixtureTerminals, terminalPos, type Pt } from "@/lib/layout/geometry";
import { pinNames } from "@/lib/schematic/geometry";
import type { Part, Schematic } from "@/lib/schematic/types";
import { useCatalogEdit, type CatalogRef } from "@/lib/catalog-edit";
import { useAuth } from "./AuthProvider";
import { Menu, Tool, ToolGroup } from "./EditorToolbar";
import { CANVAS_HEIGHT } from "./PanZoomSvg";
import { useIsAdmin } from "@/lib/reviews";
import ResistorMarksToggle from "./ResistorMarksToggle";
import LayoutCanvas, { WIRE_COLORS, type LayoutTarget } from "./LayoutCanvas";

const SNAP = 0.05; // inches
const snap = (v: number) => Math.round(v / SNAP) * SNAP;
const round = (v: number) => Math.round(v * 1000) / 1000;
const uid = () => `w${Math.random().toString(36).slice(2, 8)}`;
/** Parts that sit on board terminals rather than being a fixture */
const BOARD_KINDS = new Set(["resistor", "capacitor", "ecap", "diode"]);

type Sel = { type: "fixture" | "wire" | "part" | "board"; id: string } | { type: "via"; wire: string; i: number } | null;
type Tool = { t: "select" } | { t: "wire"; from?: string } | { t: "lead"; part: string; pin: string } | { t: "end"; wire: string; end: "a" | "b" };
type Drag =
  | { kind: "fixture"; id: string; dx: number; dy: number; started: boolean }
  | { kind: "via"; wire: string; i: number; started: boolean }
  | { kind: "end"; wire: string; end: "a" | "b"; to: string | null; started: boolean }
  | { kind: "board"; id: string; start: Pt; orig: Board; started: boolean };

/** A board moved by (dx, dy) inches, whichever way its terminals are defined. */
function shiftBoard(b: Board, dx: number, dy: number): Board {
  if (b.terminals)
    return {
      ...b,
      terminals: Object.fromEntries(Object.entries(b.terminals).map(([k, [x, y]]) => [k, [round(x + dx), round(y + dy)]])),
      ...(b.rect && { rect: [round(b.rect[0] + dx), round(b.rect[1] + dy), b.rect[2], b.rect[3]] as Board["rect"] }),
    };
  return { ...b, x: round((b.x ?? 0) + dx), y: round((b.y ?? 0) + dy) };
}

/** Wires and leads that would be left dangling if these terminal owners went away. */
function dropRefs(l: Layout, ids: Set<string>): Layout {
  const gone = (ref: string) => ids.has(ref.slice(0, ref.indexOf(".")));
  return {
    ...l,
    wires: l.wires.filter((w) => !gone(w.a) && !gone(w.b)),
    placements: l.placements
      .map((p) => ({ ...p, leads: Object.fromEntries(Object.entries(p.leads).filter(([, t]) => !gone(t))) }))
      .filter((p) => Object.keys(p.leads).length),
  };
}

const FIXTURE_KINDS: { kind: FixtureKind; label: string }[] = [
  { kind: "octal", label: "Octal socket" },
  { kind: "noval", label: "Noval (9-pin) socket" },
  { kind: "mini7", label: "7-pin miniature socket" },
  { kind: "pot", label: "Pot" },
  { kind: "jack", label: "Jack" },
  { kind: "jacksw", label: "Switched jack" },
  { kind: "switch", label: "Switch" },
  { kind: "fuse", label: "Fuse holder" },
  { kind: "lamp", label: "Pilot lamp" },
  { kind: "iec", label: "IEC inlet" },
  { kind: "groundlug", label: "Ground lug" },
  { kind: "joint", label: "Free solder joint" },
  { kind: "transformer", label: "Transformer" },
  { kind: "generic", label: "Other (two terminals)" },
];

const DEFAULT_LABEL = (kind: FixtureKind) => FIXTURE_KINDS.find((k) => k.kind === kind)?.label ?? kind;

/** A new id like "V4" or "J3" that isn't taken yet. */
function freshId(l: Layout, prefix: string): string {
  const taken = new Set([...l.fixtures.map((f) => f.id), ...l.boards.map((b) => b.id)]);
  let n = 1;
  while (taken.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}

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
  /** A wire end being dragged: where it is and the terminal it would land on */
  const [pulling, setPulling] = useState<{ wire: string; end: "a" | "b"; at: Pt; to: string | null } | null>(null);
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
  /** Moves one end of a wire to another terminal. */
  const moveEnd = (id: string, end: "a" | "b", to: string) => {
    const w = l.wires.find((x) => x.id === id);
    if (w && to !== w.a && to !== w.b) setWire(id, { [end]: to });
  };
  const nearestTerm = (pt: Pt): string | null => {
    let best: string | null = null;
    let d = 0.22; // inches
    for (const t of allTerminals(l)) {
      const at = pos(t);
      const q = at ? Math.hypot(at.x - pt.x, at.y - pt.y) : Infinity;
      if (q < d) {
        d = q;
        best = t;
      }
    }
    return best;
  };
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
    if (t.type === "board") {
      const b = l.boards.find((x) => x.id === t.id);
      if (!b) return false;
      drag.current = { kind: "board", id: b.id, start: pt, orig: b, started: false };
      setSel({ type: "board", id: b.id });
      return true;
    }
    if (t.type === "via") {
      const [wire, i] = t.id.split(":");
      if (i === "a" || i === "b") {
        drag.current = { kind: "end", wire, end: i, to: null, started: false };
        return true;
      }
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
    if (d.kind === "end") {
      const w = l.wires.find((x) => x.id === d.wire);
      const t = nearestTerm(pt);
      d.to = t && w && t !== w.a && t !== w.b ? t : null;
      setPulling({ wire: d.wire, end: d.end, at: pt, to: d.to });
    } else if (d.kind === "fixture") {
      const x = round(snap(pt.x - d.dx));
      const y = round(snap(pt.y - d.dy));
      const f = l.fixtures.find((q) => q.id === d.id);
      if (!f || (f.x === x && f.y === y)) return;
      commit((q) => ({ ...q, fixtures: q.fixtures.map((g) => (g.id === d.id ? { ...g, x, y } : g)) }), !d.started);
      if (!d.started) setSel({ type: "fixture", id: d.id });
    } else if (d.kind === "board") {
      const dx = round(snap(pt.x - d.start.x));
      const dy = round(snap(pt.y - d.start.y));
      const moved = shiftBoard(d.orig, dx, dy);
      commit((q) => ({ ...q, boards: q.boards.map((b) => (b.id === d.id ? moved : b)) }), !d.started);
    } else {
      const v: [number, number] = [round(snap(pt.x)), round(snap(pt.y))];
      commit((q) => ({ ...q, wires: q.wires.map((w) => (w.id === d.wire ? { ...w, via: (w.via ?? []).map((p, j) => (j === d.i ? v : p)) } : w)) }), !d.started);
    }
    d.started = true;
  };
  const onUp = () => {
    const d = drag.current;
    if (d?.kind === "end" && d.to) moveEnd(d.wire, d.end, d.to);
    setPulling(null);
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
    if (tool.t === "end") {
      if (t.type === "term") moveEnd(tool.wire, tool.end, t.id);
      setTool({ t: "select" });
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
    if (t.type === "fixture" || t.type === "wire" || t.type === "part" || t.type === "board") setSel({ type: t.type, id: t.id });
    else if (t.type === "via") {
      const [wire, i] = t.id.split(":");
      if (i === "a" || i === "b") return setSel({ type: "wire", id: wire });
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
      {selWire &&
        tool.t === "select" &&
        (["a", "b"] as const).map((end) => {
          const w = l.wires.find((x) => x.id === selWire);
          const at = w && pos(w[end]);
          if (!at || pulling) return null;
          return (
            <circle key={end} data-kind="via" data-id={`${selWire}:${end}`} cx={at.x * PPI} cy={at.y * PPI} r={11} fill="#ffffff" fillOpacity={0.35} stroke="#7c3aed" strokeWidth={4} style={{ cursor: "grab" }}>
              <title>Drag to another terminal</title>
            </circle>
          );
        })}
      {pulling &&
        (() => {
          const w = l.wires.find((x) => x.id === pulling.wire);
          const fixed = w && pos(w[pulling.end === "a" ? "b" : "a"]);
          const to = pulling.to ? pos(pulling.to) : null;
          const end = to ?? pulling.at;
          if (!w || !fixed) return null;
          return (
            <g pointerEvents="none">
              <line x1={fixed.x * PPI} y1={fixed.y * PPI} x2={end.x * PPI} y2={end.y * PPI} stroke={WIRE_COLORS[w.color].fill} strokeWidth={4} strokeDasharray="8 6" />
              <circle cx={end.x * PPI} cy={end.y * PPI} r={to ? 14 : 8} fill="none" stroke={to ? "#16a34a" : "#7c3aed"} strokeWidth={4} />
            </g>
          );
        })()}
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
  const board = sel?.type === "board" ? l.boards.find((b) => b.id === sel.id) : undefined;
  const allPins = useMemo(() => schematic.parts.filter((p) => !["netlabel", "junction"].includes(p.kind)).flatMap((p) => pinNames(p).map((n) => `${p.id}.${n}`)), [schematic]);
  const placedParts = new Set(l.placements.map((p) => p.part));
  const unplaced = schematic.parts.filter((p) => BOARD_KINDS.has(p.kind) && !placedParts.has(p.id) && !fixtureParts.has(p.id));
  const pickable = schematic.parts.filter((p) => !["ground", "junction", "netlabel"].includes(p.kind));
  /** Drawn on a board, but the schematic has no such part any more */
  const strays = l.placements.filter((p) => !schematic.parts.some((q) => q.id === p.part));
  const partById = (id?: string) => schematic.parts.find((p) => p.id === id);
  /** Fixtures drawn as jacks: jack fixtures (a speaker's too), and custom-drawn ones that are a jack */
  const isJack = (f: Fixture) => f.kind === "jack" || f.kind === "jacksw" || (f.kind === "generic" && ["jack", "jacksw"].includes(partById(f.part)?.kind ?? ""));
  const styled = fixture ? (isJack(fixture) ? { name: fixture.label, group: "jacks", options: lookOptions("jack") } : null) : part && placement ? { name: part.ref ?? part.id, group: lookClass(part), options: lookOptions(part.kind) } : null;
  const ownLook = fixture ? fixture.look : placement?.look;
  /** Sets the style of what's selected, or of everything in its group */
  const setLook = (look: PartLook | undefined, all: boolean) => {
    const put = <T extends { look?: PartLook }>(x: T): T => {
      const next = { ...x };
      if (look) next.look = look;
      else delete next.look;
      return next;
    };
    const inGroup = (id: string) => {
      const p = partById(id);
      return !!p && lookClass(p) === styled?.group;
    };
    commit((x) =>
      fixture
        ? { ...x, fixtures: x.fixtures.map((f) => (f.id === fixture.id || (all && isJack(f)) ? put(f) : f)) }
        : { ...x, placements: x.placements.map((p) => (p.part === part?.id || (all && inGroup(p.part)) ? put(p) : p)) },
    );
  };
  const swapPlacement = (from: string, to: string) => {
    commit((x) => assignPlacement(x, from, to, schematic));
    setSel({ type: "part", id: to });
  };
  const swapFixture = (f: Fixture, to: string) => commit((x) => assignFixture(x, f.id, to || undefined, schematic, [DEFAULT_LABEL(f.kind)]));
  const changeKind = (f: Fixture, kind: FixtureKind) => {
    const { layout, lost } = swapKind(l, f.id, kind, schematic);
    if (lost.length && !window.confirm(`A ${DEFAULT_LABEL(kind).toLowerCase()} has no place for what's on terminal${lost.length > 1 ? "s" : ""} ${lost.join(", ")}. Those wires will be removed. Go ahead?`)) return;
    commit(() => layout);
  };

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

  const errors = model.issues.filter((i) => i.severity === "error");
  const hint =
    tool.t === "wire"
      ? tool.from
        ? `From ${describeTerminal(model.idx, tool.from)}: click the terminal it goes to. Esc stops.`
        : "Click the terminal the new wire starts at."
      : tool.t === "end"
        ? "Click the terminal this end of the wire should go to. Esc cancels."
      : tool.t === "lead"
        ? `Click the terminal for ${tool.part} lead ${tool.pin}.`
        : "Drag fixtures to move them. Click a wire to recolor it, bend it or move its ends.";

  return (
    <div className="flex flex-col gap-3">
      {/* the amp, and saving */}
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
        <Link href={`/amps/${catalog.amp.slug}`} className="mr-1 rounded-md py-1.5 font-semibold hover:underline">
          ← {catalog.amp.name}
        </Link>
        <Menu name="Shortcuts">
          {() => (
            <ul className="space-y-1 p-1.5 text-xs">
              {[
                ["W", "add a wire"],
                ["Esc", "back to selecting"],
                ["Del", "delete the selected wire or bend"],
                ["Ctrl+Z", "undo"],
                ["Ctrl+Y", "redo"],
              ].map(([k, what]) => (
                <li key={k}>
                  <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono font-bold">{k}</kbd> {what}
                </li>
              ))}
              <li className="pt-1 text-stone-600">Drag a selected wire’s blue handles to bend it, or its purple rings to move an end to another terminal.</li>
            </ul>
          )}
        </Menu>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <span className={`text-sm ${edit.error ? "text-red-700" : "text-stone-500"}`} role="status">{edit.error ?? (status || (dirty ? "Unsaved changes" : ""))}</span>
          <button onClick={save} disabled={!dirty || edit.busy} className="rounded-md bg-amber-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50">
            Save to catalog
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="min-w-0 lg:flex-1">
          {/* tools, attached to the drawing they work on */}
          <div role="toolbar" aria-label="Drawing tools" className="flex flex-wrap items-center gap-x-1 gap-y-1 rounded-t-lg border border-b-0 border-stone-300 bg-white px-2 py-1.5 sm:gap-x-2">
            <ToolGroup label="Tool">
              <Tool icon="select" name="Select" keys="Esc" text active={tool.t === "select"} onClick={() => setTool({ t: "select" })} />
              <Tool icon="wire" name="Wire" keys="W" text active={tool.t === "wire"} onClick={() => setTool({ t: "wire" })} />
              <select aria-label="Color for new wires" title="Color for new wires" value={color} onChange={(e) => setColor(e.target.value as WireColor)} className="ml-1 h-8 w-32 rounded-md border border-stone-300 bg-white px-2 text-sm font-medium sm:w-44">
                {(Object.keys(WIRE_COLORS) as WireColor[]).map((c) => (
                  <option key={c} value={c}>
                    {c} ({WIRE_COLORS[c].label})
                  </option>
                ))}
              </select>
            </ToolGroup>
            <ToolGroup label="History">
              <Tool icon="undo" name="Undo" keys="Ctrl+Z" disabled={!hist.past.length} onClick={undo} />
              <Tool icon="redo" name="Redo" keys="Ctrl+Y" disabled={!hist.future.length} onClick={redo} />
            </ToolGroup>
            <ToolGroup label="Selection">
              <Tool icon="rotate" name="Rotate" disabled={!fixture} onClick={() => fixture && rotateFixture(fixture.id, 90)} />
              <Tool icon="trash" name="Delete wire or bend" keys="Del" disabled={sel?.type !== "wire" && sel?.type !== "via"} onClick={deleteSel} />
            </ToolGroup>
            <div className="ml-auto">
              <ResistorMarksToggle />
            </div>
          </div>
          <LayoutCanvas
            schematic={schematic}
            layout={l}
            model={model}
            className={`${CANVAS_HEIGHT} rounded-b-lg border border-stone-300 shadow-inner`}
            selectedPart={partId}
            selectedFixture={fixture?.id}
            boardsSelectable={tool.t === "select"}
            selectedBoard={sel?.type === "board" ? sel.id : null}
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
          <p className="mt-1.5 text-xs text-stone-500">{hint}</p>
        </div>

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
              <label className="block">
                <span className={cap}>Type</span>
                <select value={fixture.kind} onChange={(e) => changeKind(fixture, e.target.value as FixtureKind)} className={box}>
                  {FIXTURE_KINDS.map((k) => (
                    <option key={k.kind} value={k.kind}>
                      {k.kind === "generic" ? "As drawn (custom terminals)" : k.label}
                    </option>
                  ))}
                </select>
              </label>
              {!["groundlug", "joint"].includes(fixture.kind) && (
                <PartSelect
                  label="Schematic part"
                  value={fixture.part ?? ""}
                  parts={pickable}
                  used={(id) => id !== fixture.part && l.fixtures.some((f) => f.part === id)}
                  onBoard={(id) => placedParts.has(id)}
                  allowNone
                  onChange={(id) => swapFixture(fixture, id)}
                />
              )}
            </section>
          )}

          {styled && styled.options.length > 0 && (
            <section className="space-y-1">
              <label className="block">
                <span className={cap}>Style of {styled.name}</span>
                <select value={ownLook ?? ""} onChange={(e) => setLook((e.target.value || undefined) as PartLook | undefined, false)} className={box}>
                  <option value="">Reader’s preference</option>
                  {styled.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <button onClick={() => setLook(ownLook, true)} className="rounded-md border border-stone-300 px-2 py-1 text-xs">
                Use this for all {styled.group}
              </button>
            </section>
          )}

          {wire && (
            <section className="space-y-2">
              <h3 className="font-bold">Wire</h3>
              {(["a", "b"] as const).map((end) => (
                <div key={end} className="flex items-center gap-2">
                  <span className="w-10 text-xs font-bold uppercase text-stone-500">{end === "a" ? "From" : "To"}</span>
                  <span className="flex-1 text-xs">{describeTerminal(model.idx, wire[end])}</span>
                  <button onClick={() => setTool({ t: "end", wire: wire.id, end })} className="rounded-md border border-stone-300 px-2 py-0.5 text-xs" title="Then click the new terminal. Or drag the purple ring.">
                    Move
                  </button>
                </div>
              ))}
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

          {part && (placement || BOARD_KINDS.has(part.kind)) && !fixture && (
            <section className="space-y-2">
              <h3 className="font-bold">
                {part.ref ?? part.id} <span className="font-normal text-stone-500">{part.value}</span>
              </h3>
              {placement && boardMountable(part) && (
                <PartSelect
                  label="Schematic part"
                  value={part.id}
                  parts={pickable.filter((p) => p.id === part.id || (boardMountable(p) && !fixtureParts.has(p.id)))}
                  used={(id) => id !== part.id && placedParts.has(id)}
                  onChange={(id) => swapPlacement(part.id, id)}
                />
              )}
              {pinNames(part).map((pin) => (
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

          {fixture && (
            <FixtureTerminals
              fixture={fixture}
              pins={allPins}
              onChange={(pinMap) => commit((x) => ({ ...x, fixtures: x.fixtures.map((f) => (f.id === fixture.id ? { ...f, pinMap } : f)) }))}
              onRemove={() => {
                if (!window.confirm(`Remove ${fixture.label}? Wires on it are removed too, and board parts' leads on it are unplaced.`)) return;
                commit((x) => dropRefs({ ...x, fixtures: x.fixtures.filter((f) => f.id !== fixture.id) }, new Set([fixture.id])));
                setSel(null);
              }}
            />
          )}

          {board && (
            <BoardPanel
              board={board}
              onChange={(b) => commit((x) => ({ ...x, boards: x.boards.map((q) => (q.id === board.id ? b : q)) }))}
              onRemove={() => {
                if (!window.confirm(`Remove ${board.label ?? board.id}? Wires and leads on it are removed too.`)) return;
                commit((x) => dropRefs({ ...x, boards: x.boards.filter((q) => q.id !== board.id) }, new Set([board.id])));
                setSel(null);
              }}
            />
          )}

          {strays.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-bold uppercase text-stone-500">Drawn, but not in the schematic</h3>
              {strays.map((p) => (
                <PartSelect
                  key={p.part}
                  label={p.part}
                  value=""
                  parts={pickable.filter((q) => boardMountable(q) && !fixtureParts.has(q.id))}
                  used={(id) => placedParts.has(id)}
                  placeholder="Choose the part it is…"
                  onChange={(id) => id && swapPlacement(p.part, id)}
                />
              ))}
            </section>
          )}

          {!fixture && !wire && !part && !board && (
            <>
              <p className="text-stone-500">Select a fixture, wire, board or board part to edit it. Use “Add wire” to run a new wire between two terminals.</p>
              <AddThings
                layout={l}
                parts={schematic.parts}
                onAddFixture={(f) => {
                  commit((x) => ({ ...x, fixtures: [...x.fixtures, f] }));
                  setSel({ type: "fixture", id: f.id });
                }}
                onAddBoard={(b) => {
                  commit((x) => ({ ...x, boards: [...x.boards, b] }));
                  setSel({ type: "board", id: b.id });
                }}
              />
              <ChassisPanel layout={l} onChange={(chassis) => commit((x) => ({ ...x, chassis }))} />
            </>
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

/* ---------- panels ---------- */

const box = "mt-0.5 w-full rounded-md border border-stone-300 bg-white px-2 py-1";
const cap = "text-xs font-bold uppercase text-stone-500";

/** A number field that commits when you leave it (or press Enter). */
function Num({ label, value, onChange, step = 0.05 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <label className="block">
      <span className={cap}>{label}</span>
      <input
        key={value}
        type="number"
        step={step}
        defaultValue={value}
        onBlur={(e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v) && v !== value) onChange(round(v));
        }}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className={box}
      />
    </label>
  );
}

/** Which schematic part something on the diagram is. Picking one that's already drawn trades the two. */
function PartSelect({
  label,
  value,
  parts,
  used,
  onBoard,
  allowNone,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  parts: Part[];
  /** Already drawn elsewhere, so picking it is a trade */
  used: (id: string) => boolean;
  /** Drawn on a board, and leaves it if picked for a fixture */
  onBoard?: (id: string) => boolean;
  allowNone?: boolean;
  placeholder?: string;
  onChange: (id: string) => void;
}) {
  const text = (p: Part) => (p.value === p.ref ? partLabel({ ...p, value: undefined }) : partLabel(p));
  const sorted = [...parts].sort((a, b) => (a.ref ?? a.id).localeCompare(b.ref ?? b.id, undefined, { numeric: true }));
  const others = sorted.filter((p) => p.id !== value);
  const current = parts.find((p) => p.id === value);
  const free = others.filter((p) => !used(p.id) && !onBoard?.(p.id));
  const trade = others.filter((p) => used(p.id));
  const boarded = others.filter((p) => !used(p.id) && onBoard?.(p.id));
  const group = (title: string, ps: Part[]) =>
    ps.length > 0 && (
      <optgroup label={title}>
        {ps.map((p) => (
          <option key={p.id} value={p.id}>
            {text(p)}
          </option>
        ))}
      </optgroup>
    );
  return (
    <label className="block">
      <span className={cap}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={box}>
        {(allowNone || !value) && <option value="">{placeholder ?? "None"}</option>}
        {value && <option value={value}>{current ? text(current) : `${value} (not in the schematic)`}</option>}
        {group("Not drawn yet", free)}
        {group("Trade places with", trade)}
        {group("Take off the board", boarded)}
      </select>
    </label>
  );
}

function Text({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className={cap}>{label}</span>
      <input key={value} defaultValue={value} placeholder={placeholder} onBlur={(e) => e.target.value !== value && onChange(e.target.value)} className={box} />
    </label>
  );
}

/** Which schematic pin each of a fixture's terminals is; and removing the fixture. */
function FixtureTerminals({ fixture, pins, onChange, onRemove }: { fixture: Fixture; pins: string[]; onChange: (pinMap: Fixture["pinMap"]) => void; onRemove: () => void }) {
  const names = Object.keys(fixtureTerminals(fixture));
  const listId = `pins-${fixture.id}`;
  return (
    <section className="space-y-2 border-t border-stone-200 pt-3">
      <h4 className={cap}>Terminals → schematic pins</h4>
      <datalist id={listId}>
        {pins.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>
      {names.length === 0 && <p className="text-xs text-stone-500">This fixture has no terminals defined.</p>}
      <div className="grid grid-cols-2 gap-2">
        {names.map((n) => (
          <label key={n} className="block">
            <span className="text-[11px] text-stone-500">{n}</span>
            <input
              key={`${n}:${fixture.pinMap[n] ?? ""}`}
              list={listId}
              defaultValue={fixture.pinMap[n] ?? ""}
              placeholder="e.g. V1a.P"
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v === (fixture.pinMap[n] ?? "")) return;
                const next = { ...fixture.pinMap };
                if (v) next[n] = v;
                else delete next[n];
                onChange(next);
              }}
              className="w-full rounded border border-stone-300 px-1.5 py-0.5 text-xs"
            />
          </label>
        ))}
      </div>
      <button onClick={onRemove} className="rounded-md border border-red-200 px-3 py-1 text-red-700">
        Remove fixture
      </button>
    </section>
  );
}

function BoardPanel({ board: b, onChange, onRemove }: { board: Board; onChange: (b: Board) => void; onRemove: () => void }) {
  const grid = !b.terminals;
  return (
    <section className="space-y-2">
      <h3 className="font-bold">{b.label ?? b.id}</h3>
      <p className="text-xs text-stone-500">
        {b.kind} · {grid ? `${(b.rows ?? []).length} row(s) × ${b.cols ?? 0}` : `${Object.keys(b.terminals!).length} terminals measured off a drawing`}. Drag it to move it.
      </p>
      <Text label="Label" value={b.label ?? ""} onChange={(label) => onChange({ ...b, label: label || undefined })} />
      <label className="block">
        <span className={cap}>Kind</span>
        <select value={b.kind} onChange={(e) => onChange({ ...b, kind: e.target.value as BoardKind })} className={box}>
          <option value="eyelet">Eyelet board</option>
          <option value="turret">Turret board</option>
          <option value="tagstrip">Tag strip</option>
        </select>
      </label>
      {grid && (
        <div className="grid grid-cols-2 gap-2">
          <Num label="Left (x)" value={b.x ?? 0} onChange={(x) => onChange({ ...b, x })} />
          <Num label="Top (y)" value={b.y ?? 0} onChange={(y) => onChange({ ...b, y })} />
          <Num label="Columns" value={b.cols ?? 1} step={1} onChange={(cols) => onChange({ ...b, cols: Math.max(1, Math.round(cols)) })} />
          <Text label="Rows (letters)" value={(b.rows ?? []).join(",")} onChange={(v) => onChange({ ...b, rows: v.split(/[\s,]+/).filter(Boolean) })} />
          <Num label="Column pitch" value={b.pitch ?? 0.5} onChange={(pitch) => onChange({ ...b, pitch })} />
          <Num label="Row pitch" value={b.rowPitch ?? 1} onChange={(rowPitch) => onChange({ ...b, rowPitch })} />
          <Text
            label="Grounded columns"
            value={(b.groundCols ?? []).join(",")}
            placeholder="tag strips, e.g. 3"
            onChange={(v) => {
              const groundCols = v.split(/[\s,]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0);
              onChange({ ...b, groundCols: groundCols.length ? groundCols : undefined });
            }}
          />
        </div>
      )}
      <button onClick={onRemove} className="rounded-md border border-red-200 px-3 py-1 text-red-700">
        Remove board
      </button>
    </section>
  );
}

/** Add a fixture or a board, dropped in the middle of the chassis. */
function AddThings({ layout: l, parts, onAddFixture, onAddBoard }: { layout: Layout; parts: Schematic["parts"]; onAddFixture: (f: Fixture) => void; onAddBoard: (b: Board) => void }) {
  const [kind, setKind] = useState<FixtureKind>("octal");
  const [part, setPart] = useState("");
  const [bKind, setBKind] = useState<BoardKind>("eyelet");
  const cx = round(snap((l.chassis.x ?? 0) + l.chassis.w / 2));
  const cy = round(snap((l.chassis.y ?? 0) + l.chassis.h / 2));
  const linked = parts.find((p) => p.id === part);
  const addFixture = () => {
    const prefix = { octal: "V", noval: "V", mini7: "V", pot: "VR", jack: "J", jacksw: "J", switch: "SW", fuse: "F", lamp: "PL", iec: "AC", groundlug: "G", joint: "j", transformer: "T", generic: "X" }[kind];
    // A dual pot or a multi-pole switch gets lugs to match the part
    const custom = linked && ["pot", "switch", "generic"].includes(kind) ? customBody(linked, parts) : null;
    const f: Fixture = {
      id: freshId(l, prefix),
      kind,
      label: linked ? `${linked.ref ?? linked.id}${linked.value ? ` ${linked.value}` : ""}` : (FIXTURE_KINDS.find((k) => k.kind === kind)?.label ?? kind),
      x: cx,
      y: cy,
      pinMap: {},
      ...(part && { part }),
      ...(kind === "generic" && { terminals: { "1": [-0.2, 0], "2": [0.2, 0] } as Record<string, [number, number]>, w: 0.8, h: 0.5 }),
      ...(custom && { kind: "generic" as const, terminals: custom.terminals, w: custom.w, h: custom.h }),
      ...(kind === "transformer" && { w: 2, h: 1.5, leads: [{ name: "1", color: "black" as WireColor }, { name: "2", color: "black" as WireColor }] }),
    };
    // Map its terminals to the part's pins straight away where the names tell which is which
    if (linked) f.pinMap = autoPinMap(f, linked, parts);
    onAddFixture(f);
  };
  const addBoard = () =>
    onAddBoard({
      id: freshId(l, bKind === "tagstrip" ? "TS" : "B"),
      kind: bKind,
      label: bKind === "tagstrip" ? "Tag strip" : bKind === "turret" ? "Turret board" : "Eyelet board",
      x: round(cx - 2),
      y: cy,
      rows: bKind === "tagstrip" ? ["a"] : ["t", "b"],
      cols: bKind === "tagstrip" ? 5 : 10,
      pitch: bKind === "tagstrip" ? 0.4 : 0.5,
      rowPitch: 1,
    });
  return (
    <section className="space-y-2 border-t border-stone-200 pt-3">
      <h4 className={cap}>Add a fixture</h4>
      <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
        <select value={kind} onChange={(e) => setKind(e.target.value as FixtureKind)} className="min-w-0 rounded-md border border-stone-300 bg-white px-2 py-1">
          {FIXTURE_KINDS.map((k) => (
            <option key={k.kind} value={k.kind}>
              {k.label}
            </option>
          ))}
        </select>
        <select value={part} onChange={(e) => setPart(e.target.value)} className="min-w-0 rounded-md border border-stone-300 bg-white px-2 py-1" title="The schematic part this fixture is">
          <option value="">No part</option>
          {parts
            .filter((p) => !["netlabel", "junction", "ground", "resistor", "capacitor", "ecap"].includes(p.kind))
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.ref ?? p.id} {p.value ?? ""}
              </option>
            ))}
        </select>
        <button onClick={addFixture} className="rounded-md border border-stone-300 px-3 py-1">
          Add
        </button>
      </div>
      <h4 className={cap}>Add a board</h4>
      <div className="flex gap-2">
        <select value={bKind} onChange={(e) => setBKind(e.target.value as BoardKind)} className="flex-1 rounded-md border border-stone-300 bg-white px-2 py-1">
          <option value="eyelet">Eyelet board</option>
          <option value="turret">Turret board</option>
          <option value="tagstrip">Tag strip</option>
        </select>
        <button onClick={addBoard} className="rounded-md border border-stone-300 px-3 py-1">
          Add
        </button>
      </div>
      <p className="text-xs text-stone-500">New things appear in the middle of the chassis: drag them into place.</p>
    </section>
  );
}

/** The chassis outline, its fold lines and the names of its faces. */
function ChassisPanel({ layout: l, onChange }: { layout: Layout; onChange: (c: Layout["chassis"]) => void }) {
  const c = l.chassis;
  const folds = c.folds ?? [];
  const panels = c.panels ?? [];
  const set = (patch: Partial<Layout["chassis"]>) => onChange({ ...c, ...patch });
  return (
    <section className="space-y-2 border-t border-stone-200 pt-3">
      <h4 className={cap}>Chassis (inches)</h4>
      <div className="grid grid-cols-2 gap-2">
        <Num label="Left (x)" value={c.x ?? 0} onChange={(x) => set({ x })} />
        <Num label="Top (y)" value={c.y ?? 0} onChange={(y) => set({ y })} />
        <Num label="Width" value={c.w} onChange={(w) => set({ w: Math.max(1, w) })} />
        <Num label="Height" value={c.h} onChange={(h) => set({ h: Math.max(1, h) })} />
        <Text label="Front label" value={c.frontLabel ?? ""} onChange={(v) => set({ frontLabel: v || undefined })} />
        <Text label="Rear label" value={c.rearLabel ?? ""} onChange={(v) => set({ rearLabel: v || undefined })} />
      </div>

      <h4 className={cap}>Fold lines</h4>
      {folds.map((f, i) => {
        const horizontal = "y" in f;
        return (
          <div key={i} className="flex items-end gap-2">
            <span className="w-24 pb-1.5 text-xs">{horizontal ? "Horizontal at y" : "Vertical at x"}</span>
            <div className="flex-1">
              <Num
                label=""
                value={horizontal ? f.y : f.x}
                onChange={(v) => set({ folds: folds.map((g, j) => (j === i ? (horizontal ? { y: v } : { x: v }) : g)) })}
              />
            </div>
            <button onClick={() => set({ folds: folds.filter((_, j) => j !== i) })} className="mb-0.5 rounded border border-red-200 px-2 py-1 text-xs text-red-700">
              ✕
            </button>
          </div>
        );
      })}
      <div className="flex gap-2">
        <button onClick={() => set({ folds: [...folds, { y: round(snap((c.y ?? 0) + c.h / 2)) }] })} className="rounded-md border border-stone-300 px-2 py-1 text-xs">
          + Horizontal fold
        </button>
        <button onClick={() => set({ folds: [...folds, { x: round(snap((c.x ?? 0) + c.w / 2)) }] })} className="rounded-md border border-stone-300 px-2 py-1 text-xs">
          + Vertical fold
        </button>
      </div>

      <h4 className={cap}>Panel names</h4>
      {panels.map((p, i) => (
        <div key={i} className="grid grid-cols-[1fr_4rem_4rem_auto] items-end gap-1">
          <Text label="" value={p.label} onChange={(label) => set({ panels: panels.map((q, j) => (j === i ? { ...q, label } : q)) })} />
          <Num label="x" value={p.x} onChange={(x) => set({ panels: panels.map((q, j) => (j === i ? { ...q, x } : q)) })} />
          <Num label="y" value={p.y} onChange={(y) => set({ panels: panels.map((q, j) => (j === i ? { ...q, y } : q)) })} />
          <button onClick={() => set({ panels: panels.filter((_, j) => j !== i) })} className="mb-0.5 rounded border border-red-200 px-2 py-1 text-xs text-red-700">
            ✕
          </button>
        </div>
      ))}
      <button
        onClick={() => set({ panels: [...panels, { x: round((c.x ?? 0) + 0.15), y: round((c.y ?? 0) + 0.3), label: "Panel" }] })}
        className="rounded-md border border-stone-300 px-2 py-1 text-xs"
      >
        + Panel name
      </button>
    </section>
  );
}
