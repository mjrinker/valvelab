"use client";

import { panelLabel } from "@/lib/schematic/panel";
import { usePrefs } from "@/lib/prefs";
import { applyPatch, copyWithMods, diffSchematics, isEmptyPatch, toggleMod } from "@/lib/schematic/mods";
import type { SchematicMod } from "@/lib/schematic/types";
import { extract, merge, offsetBeside, partsIn, renumber, type Fragment, type RenumberOrder } from "@/lib/schematic/clipboard";
import type { PointerMods } from "./PanZoomSvg";
import { CANVAS_HEIGHT } from "./PanZoomSvg";
import InsertDialog from "./InsertDialog";

const CLIP_KEY = "valvelab.clipboard.v1";
import { useCatalogEdit, type CatalogRef } from "@/lib/catalog-edit";
import { useIsAdmin } from "@/lib/reviews";
import { buildLayoutModel } from "@/lib/layout/geometry";
import { LightDrawingsToggle } from "./ThemeProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Part, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import { MAX_POLES, MAX_THROWS, asMultiSwitch, canLink, generalPin, linkParts, linkedName, linkedParts, linksWith, matchPositions, potGangs, potValues, switchShape, unlinkPart } from "@/lib/schematic/gangs";
import { PALETTE, SYMBOLS, placeable, symbolFor, type Placeable } from "@/lib/schematic/symbols";
import { orthoPath, pinNames, resolvePin, snap, spliceJunction, splitRef, type Pt } from "@/lib/schematic/geometry";
import { capAt, capRange, formatFarads, parseFarads } from "@/lib/schematic/format";
import { otherPins, retube, tubePins } from "@/lib/schematic/tube-pins";
import { buildBom } from "@/lib/knowledge";
import { newId, type Design } from "@/lib/designs";
import { useAuth, useDesignStore } from "./AuthProvider";
import SchematicCanvas, { type Target } from "./SchematicCanvas";
import { PartInfo } from "./PartInfo";
import { Menu, MenuItem, MenuTitle, Tool, ToolGroup } from "./EditorToolbar";
import RatingFields from "./RatingFields";
import { cleanRatings, newPartRating, ratingFor } from "@/lib/schematic/ratings";

/** "several": drag a box from anywhere, tap parts to add or remove them. Made for touch screens, which have no Shift key. */
type Tool = { t: "select" } | { t: "several" } | { t: "hand" } | { t: "wire" } | { t: "place"; kind: Placeable };

const SEQ_MS = 650;
/** How long to hold a finger on a part to start selecting several */
const HOLD_MS = 450;
/** Keyboard shortcuts: reference-designator letters → what to place. */
export const SHORTCUTS: Record<string, Placeable | "wire"> = {
  W: "wire",
  R: "resistor",
  C: "capacitor",
  CV: "varcap",
  CE: "ecap",
  E: "ecap",
  VR: "pot",
  P: "pot",
  PD: "pot-2",
  PT: "pot-3",
  V: "triode",
  VT: "triode",
  VP: "pentode",
  VF: "ef86",
  VE: "el84",
  VD: "rectifier",
  VK: "rectifier-k",
  D: "diode",
  J: "jack",
  JS: "jacksw",
  S: "switch",
  SP: "spdt",
  SM: "mswitch",
  F: "fuse",
  T: "ot",
  TO: "ot",
  TC: "ot-ct",
  TP: "pt",
  TF: "pt-hct",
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
  const prefs = usePrefs();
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
  // Several parts selected (marquee, shift-click, paste). `sel` then is null.
  const [group, setGroup] = useState<string[]>([]);
  const groupSet = useMemo(() => new Set(group), [group]);
  const [box, setBox] = useState<{ a: Pt; b: Pt; add: boolean } | null>(null);
  const drag = useRef<{
    ids: string[];
    start: Pt;
    orig: Map<string, { x: number; y: number }>;
    /** Bends of wires inside a moved group, which travel with it */
    vias: Map<string, [number, number][]>;
    started: boolean;
  } | null>(null);
  const [inserting, setInserting] = useState(false);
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

  /**
   * Changes a part's poles, throws or sections (and the positions of any switch it's linked
   * with, to suit). Wires stay on their pins; ones whose pin is gone are removed.
   */
  const reshapePart = (pid: string, make: (p: Part) => Part) => {
    const old = doc.parts.find((p) => p.id === pid);
    if (!old) return;
    const next = make(old);
    const now = new Map(linkedParts(old, doc.parts).map((p) => [p.id, { was: p, is: p.id === pid ? next : matchPositions(p, next) }]));
    const pins = new Map([...now].map(([id, { is }]) => [id, new Set(pinNames(is))]));
    const end = (ref: string) => {
      const [id, pin] = splitRef(ref);
      const change = now.get(id);
      if (!change) return ref;
      const name = change.is.kind === change.was.kind ? pin : generalPin(change.was.kind, pin);
      return pins.get(id)!.has(name) ? `${id}.${name}` : null;
    };
    const wires = doc.wires.flatMap((w) => {
      const [a, b] = [end(w.a), end(w.b)];
      return a && b ? [{ ...w, a, b }] : [];
    });
    commit((d) => ({ ...d, parts: d.parts.map((p) => now.get(p.id)?.is ?? p), wires }));
    const lost = doc.wires.length - wires.length;
    if (lost) setStatus(`Removed ${lost} wire${lost > 1 ? "s" : ""} from connections that are gone (Ctrl+Z undoes)`);
  };
  const linkTo = (pid: string, other: string) => {
    commit((d) => ({ ...d, parts: linkParts(d.parts, pid, other, uid("k")) }));
    setStatus("Linked: they're one part now, and move together");
  };
  const unlink = (pid: string) => {
    const p = doc.parts.find((q) => q.id === pid);
    if (!p) return;
    commit((d) => ({ ...d, parts: unlinkPart(d.parts, pid, nextRef(p.kind)) }));
  };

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
    if (group.length) {
      const ids = new Set(group);
      const pid = (r: string) => r.slice(0, r.indexOf("."));
      commit((d) => ({ ...d, parts: d.parts.filter((p) => !ids.has(p.id)), wires: d.wires.filter((w) => !ids.has(pid(w.a)) && !ids.has(pid(w.b))) }));
      setGroup([]);
      return;
    }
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
  }, [sel, group, commit]);

  /* ---------- clipboard ---------- */
  const selectedIds = useCallback(() => (group.length ? group : sel?.type === "part" ? [sel.id] : []), [group, sel]);
  const selectIds = (ids: string[]) => {
    if (ids.length === 1) {
      setGroup([]);
      setSel({ type: "part", id: ids[0] });
    } else {
      setSel(null);
      setGroup(ids);
    }
  };
  const copySel = useCallback(() => {
    const ids = selectedIds();
    if (!ids.length) return false;
    localStorage.setItem(CLIP_KEY, JSON.stringify(extract(doc, ids)));
    setStatus(`Copied ${ids.length} part${ids.length > 1 ? "s" : ""}`);
    return true;
  }, [doc, selectedIds]);
  const cutSel = useCallback(() => {
    if (copySel()) deleteSel();
  }, [copySel, deleteSel]);
  const pasteClip = useCallback(() => {
    let frag: Fragment;
    try {
      frag = JSON.parse(localStorage.getItem(CLIP_KEY) ?? "null");
    } catch {
      return;
    }
    if (!frag?.parts?.length) return;
    // Drop it at the pointer if it's over the canvas, else just down and right of the original.
    const x0 = Math.min(...frag.parts.map((p) => p.x));
    const y0 = Math.min(...frag.parts.map((p) => p.y));
    const dx = hover ? snap(hover.x) - snap(x0) : 40;
    const dy = hover ? snap(hover.y) - snap(y0) : 40;
    const { schematic, ids } = merge(doc, frag, dx, dy);
    commit(schematic);
    selectIds(ids);
    setStatus(`Pasted ${ids.length} part${ids.length > 1 ? "s" : ""}`);
  }, [doc, hover, commit]);
  const selectAll = useCallback(() => selectIds(doc.parts.map((p) => p.id)), [doc]);

  const insertFragments = (frags: { name: string; schematic: Schematic }[]) => {
    let s = doc;
    const all: string[] = [];
    for (const f of frags) {
      const frag = { parts: f.schematic.parts, wires: f.schematic.wires };
      const { dx, dy } = offsetBeside(s, frag);
      const out = merge(s, frag, dx, dy);
      s = out.schematic;
      all.push(...out.ids);
    }
    commit(s);
    selectIds(all);
    setStatus(`Inserted ${frags.map((f) => f.name).join(", ")}`);
  };

  const renumberParts = (order: RenumberOrder) => {
    const only = group.length ? new Set(group) : undefined;
    const { schematic, changed } = renumber(doc, order, only);
    if (changed) commit(schematic);
    setStatus(changed ? `Renumbered ${changed} part${changed > 1 ? "s" : ""}${only ? " in the selection" : ""} (Ctrl+Z undoes)` : "Already in order");
  };

  const nextRef = (kind: Placeable) => {
    const base = placeable(kind).defaults.ref;
    if (!base) return undefined;
    const prefix = base.replace(/\d.*$/, "");
    let max = 0;
    for (const p of doc.parts) {
      const m = p.ref?.match(new RegExp(`^${prefix}(\\d+)`));
      if (m) max = Math.max(max, Number(m[1]));
    }
    return `${prefix}${max + 1}`;
  };

  const placePart = (what: Placeable, pt: Pt) => {
    const { kind, defaults: d } = placeable(what);
    const part: Part = {
      id: uid("p"),
      kind,
      x: snap(pt.x),
      y: snap(pt.y),
      rot: 0,
      ref: nextRef(what),
      value: d.value,
      rating: newPartRating({ kind }, doc.ratings, prefs.ratings, d.rating),
      label: d.label,
      ...(d.windings && { windings: structuredClone(d.windings) }),
      ...(tubePins({ kind, value: d.value }) && { pinNums: { ...tubePins({ kind, value: d.value }) } }),
      ...(d.low && { low: d.low }),
      ...(d.cathode && { cathode: true }),
      ...(d.gangs && { gangs: d.gangs }),
      ...(d.poles && { poles: d.poles, throws: d.throws }),
    };
    commit((doc) => ({ ...doc, parts: [...doc.parts, part] }));
    setSel({ type: "part", id: part.id });
    setPanel("props");
    setTool({ t: "select" });
  };

  /* ---------- canvas events ---------- */
  const holding = useRef<number | undefined>(undefined);
  const held = useRef(false); // the press became a hold, so letting go isn't a tap
  const tapped = useRef(false); // the press was a tap, so its box means nothing
  useEffect(() => () => clearTimeout(holding.current), []);
  const onDown = (t: Target, pt: Pt, mods: PointerMods) => {
    held.current = false;
    tapped.current = false;
    if (tool.t === "several" && !(t.type === "part" && selectedIds().includes(t.id))) {
      if (mods.panKey) return false;
      setBox({ a: pt, b: pt, add: true });
      return true;
    }
    if (tool.t !== "select" && tool.t !== "several") return false;
    if (t.type === "part") {
      if (mods.shift) return true; // shift-click toggles in onTap; no drag
      const ids = groupSet.has(t.id) ? group : [t.id];
      if (!groupSet.has(t.id)) {
        setGroup([]);
        setSel({ type: "part", id: t.id });
      }
      const orig = new Map(doc.parts.filter((p) => ids.includes(p.id)).map((p) => [p.id, { x: p.x, y: p.y }]));
      const inside = new Set(ids);
      const pid = (r: string) => r.slice(0, r.indexOf("."));
      const vias = new Map(
        ids.length > 1 ? doc.wires.filter((w) => w.via && inside.has(pid(w.a)) && inside.has(pid(w.b))).map((w) => [w.id, w.via!]) : [],
      );
      drag.current = { ids, start: pt, orig, vias, started: false };
      if (mods.pointer === "touch" && tool.t === "select") {
        clearTimeout(holding.current);
        holding.current = window.setTimeout(() => {
          if (!drag.current || drag.current.started) return;
          drag.current = null;
          held.current = true;
          setTool({ t: "several" });
          selectIds(ids);
        }, HOLD_MS);
      }
      return true;
    }
    // Drag on empty canvas with a mouse draws a selection box (touch still pans).
    if (t.type === "bg" && mods.pointer !== "touch" && !mods.panKey) {
      setBox({ a: pt, b: pt, add: mods.shift });
      return true;
    }
    return false;
  };

  const onMove = (pt: Pt) => {
    setHover(pt);
    if (box) {
      setBox({ ...box, b: pt });
      return;
    }
    const dr = drag.current;
    if (!dr) return;
    const dx = snap(pt.x - dr.start.x);
    const dy = snap(pt.y - dr.start.y);
    const first = dr.orig.values().next().value;
    const cur = doc.parts.find((p) => p.id === dr.ids[0]);
    if (!first || !cur || (cur.x === first.x + dx && cur.y === first.y + dy)) return;
    commit(
      (d) => ({
        ...d,
        parts: d.parts.map((p) => {
          const o = dr.orig.get(p.id);
          return o ? { ...p, x: o.x + dx, y: o.y + dy } : p;
        }),
        wires: dr.vias.size
          ? d.wires.map((w) => {
              const v = dr.vias.get(w.id);
              return v ? { ...w, via: v.map(([x, y]) => [x + dx, y + dy] as [number, number]) } : w;
            })
          : d.wires,
      }),
      !dr.started,
    );
    dr.started = true;
  };

  /** A second finger came down, so it's a pinch: drop the box or drag the first one began */
  const onCancel = () => {
    clearTimeout(holding.current);
    drag.current = null;
    setBox(null);
  };

  const onUp = () => {
    clearTimeout(holding.current);
    drag.current = null;
    if (box) {
      const moved = !tapped.current && Math.abs(box.a.x - box.b.x) + Math.abs(box.a.y - box.b.y) > 4;
      if (moved) {
        const hit = partsIn(doc, box.a, box.b);
        const base = box.add ? selectedIds() : [];
        const ids = [...new Set([...base, ...hit])];
        if (ids.length) selectIds(ids);
        else if (!box.add) {
          setGroup([]);
          setSel(null);
        }
      }
      setBox(null);
    }
  };

  const onTap = (t: Target, pt: Pt, mods: PointerMods) => {
    if (tool.t === "hand") return; // the hand only pans
    tapped.current = true;
    if (held.current) return;
    if (tool.t === "place") {
      // A junction dropped on a wire splits it there, so the junction is really connected.
      if (tool.kind === "junction" && t.type === "wire") {
        const j: Part = { id: uid("p"), kind: "junction", x: 0, y: 0, rot: 0 };
        const out = spliceJunction(doc, t.id, pt, j, () => uid("w"));
        if (out) {
          commit(out);
          setSel({ type: "part", id: j.id });
          setTool({ t: "select" });
          return;
        }
      }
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
    if (tool.t === "several" && t.type !== "part") return; // an empty tap keeps the selection
    // select tools
    if (t.type === "part" && (mods.shift || tool.t === "several")) {
      const cur = selectedIds();
      selectIds(cur.includes(t.id) ? cur.filter((x) => x !== t.id) : [...cur, t.id]);
      return;
    }
    if (box && mods.shift) return; // shift-click on empty space keeps the selection
    setGroup([]);
    if (t.type === "part") setSel({ type: "part", id: t.id });
    else if (t.type === "wire") setSel({ type: "wire", id: t.id });
    else setSel(null);
  };

  /* ---------- keyboard ---------- */
  // Place parts by their reference-designator letters: R, C, VR, V, J… A second letter
  // typed within SEQ_MS refines the first (V → VR pot, C → CE electrolytic).
  const seq = useRef<{ keys: string; at: number }>({ keys: "", at: 0 });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      // Counts, tick boxes and menus change the drawing at once and have no typing to undo
      const instant = tag === "SELECT" || (tag === "INPUT" && ["number", "checkbox"].includes((e.target as HTMLInputElement).type));
      const undoing = (e.ctrlKey || e.metaKey) && ["z", "y"].includes(e.key.toLowerCase());
      if ((tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") && !(instant && undoing)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && ["c", "x", "v", "a"].includes(e.key.toLowerCase())) {
        if (window.getSelection()?.toString()) return; // let the browser copy page text
        e.preventDefault();
        const k = e.key.toLowerCase();
        if (k === "c") copySel();
        else if (k === "x") cutSel();
        else if (k === "v") pasteClip();
        else selectAll();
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
        setGroup([]);
        seq.current.keys = "";
      } else if (e.key === "h" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // H toggles the hand (pan) tool
        setPending(null);
        seq.current.keys = "";
        setTool((t) => (t.t === "hand" ? { t: "select" } : { t: "hand" }));
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && /^[a-z]$/i.test(e.key)) {
        const k = e.key.toUpperCase();
        const now = Date.now();
        const keys = now - seq.current.at < SEQ_MS ? seq.current.keys + k : k;
        const hit = SHORTCUTS[keys] ? keys : SHORTCUTS[k] ? k : null;
        if (!hit && k === "M") {
          setPending(null);
          setTool((t) => (t.t === "several" ? { t: "select" } : { t: "several" }));
        }
        if (!hit) return;
        seq.current = { keys: hit, at: now };
        const action = SHORTCUTS[hit];
        setPending(null);
        setTool(action === "wire" ? { t: "wire" } : { t: "place", kind: action });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, rotateSel, flipSel, deleteSel, copySel, cutSel, pasteClip, selectAll]);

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
    if (modDraft?.recording) {
      window.alert("You're recording a mod: press Save mod (or Cancel) in the Mods panel first.");
      return;
    }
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
      setStatus(saved.pending ? "Saved on this device ✓ It goes to your account when you’re back online." : store.kind === "account" ? "Saved to your account ✓" : "Saved in this browser ✓");
      setTimeout(() => setStatus(""), saved.pending ? 6000 : 2500);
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
    if (modDraft?.recording) {
      window.alert("Finish or cancel the mod you're recording first.");
      return;
    }
    if (doc.mods?.some((m) => m.on)) {
      window.alert("Switch the mods off before saving to the catalog: the catalog holds the stock circuit.");
      return;
    }
    const { mods: _mods, ratings: _ratings, ...rest } = doc; // eslint-disable-line @typescript-eslint/no-unused-vars -- mods live on the entry; ratings are for designs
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

  /* ---------- maintainers: write the entry's mods ---------- */
  // A draft mod. While `recording`, the canvas holds the stock circuit (plus the mod's
  // existing change, if any) and whatever is drawn becomes the mod's patch.
  const [modDraft, setModDraft] = useState<{ index: number | null; title: string; body: string; recording: boolean; keepPatch: boolean } | null>(null);
  const beforeRecording = useRef<typeof hist | null>(null);
  const canWriteMods = !!catalog && isAdmin && catalogEdit.editable;
  const catalogMods = catalog?.amp.mods ?? [];

  const editMod = (index: number | null) => {
    const m = index === null ? undefined : catalogMods[index];
    setModDraft({ index, title: m?.title ?? "", body: m?.body ?? "", recording: false, keepPatch: !!m?.patch });
  };
  const startRecording = () => {
    if (!catalog || !modDraft) return;
    if (dirty && !window.confirm("Recording starts from the stock circuit. Your unsaved changes on the canvas will be set aside until you finish. Continue?")) return;
    const m = modDraft.index === null ? undefined : catalogMods[modDraft.index];
    const stock = structuredClone(catalog.amp.schematic);
    beforeRecording.current = hist;
    setHist({ doc: m?.patch ? applyPatch(stock, m.patch).schematic : stock, past: [], future: [] });
    setModDraft({ ...modDraft, recording: true });
    setSel(null);
  };
  const stopRecording = () => {
    if (beforeRecording.current) setHist(beforeRecording.current);
    beforeRecording.current = null;
  };
  const cancelMod = () => {
    if (modDraft?.recording) stopRecording();
    setModDraft(null);
  };
  const writeMods = async (mods: SchematicMod[], summary: string) => {
    if (!catalog) return false;
    setStatus("Saving to catalog…");
    const ok = await catalogEdit.save({ ...catalog.amp, mods }, summary);
    setStatus(ok ? "Mods saved to the catalog ✓" : "");
    if (ok) {
      // Fresh copy of the stock circuit carrying the updated mods, all switched off.
      setHist({ doc: copyWithMods(catalog.amp.schematic, mods, []), past: [], future: [] });
      beforeRecording.current = null;
      setDirty(false);
    }
    return ok;
  };
  const saveMod = async () => {
    if (!catalog || !modDraft) return;
    const title = modDraft.title.trim();
    if (!title) return window.alert("Give the mod a title.");
    if (catalogMods.some((m, i) => m.title === title && i !== modDraft.index)) return window.alert("Another mod already has that title.");
    const old = modDraft.index === null ? undefined : catalogMods[modDraft.index];
    let patch = modDraft.keepPatch ? old?.patch : undefined;
    if (modDraft.recording) {
      const { mods: _m, ...drawn } = doc; // eslint-disable-line @typescript-eslint/no-unused-vars -- not part of the circuit
      const p = diffSchematics(catalog.amp.schematic, drawn);
      patch = isEmptyPatch(p) ? undefined : p;
    }
    const mod: SchematicMod = { title, body: modDraft.body.trim(), ...(patch && { patch }) };
    const mods = modDraft.index === null ? [...catalogMods, mod] : catalogMods.map((m, i) => (i === modDraft.index ? mod : m));
    if (await writeMods(mods, `${modDraft.index === null ? "Added" : "Edited"} mod "${title}"`)) setModDraft(null);
  };
  const deleteMod = async (index: number) => {
    const m = catalogMods[index];
    if (!m || !window.confirm(`Delete the mod "${m.title}" from ${catalog?.amp.name}?`)) return;
    await writeMods(catalogMods.filter((_, i) => i !== index), `Removed mod "${m.title}"`);
  };
  const moveMod = async (index: number, by: -1 | 1) => {
    const j = index + by;
    if (j < 0 || j >= catalogMods.length) return;
    const mods = [...catalogMods];
    [mods[index], mods[j]] = [mods[j], mods[index]];
    await writeMods(mods, "Reordered mods");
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
      const { ratings, ...rest } = s;
      const own = cleanRatings(ratings);
      commit({ ...rest, annotations: s.annotations ?? [], ...(Object.keys(own).length && { ratings: own }) });
      if (s.title) setName(s.title);
      setStatus("Imported ✓");
    } catch {
      setStatus("That file isn't a valid schematic.");
    }
  };

  /* ---------- preview overlay ---------- */
  const overlay = useMemo(() => {
    if (box) {
      const x = Math.min(box.a.x, box.b.x);
      const y = Math.min(box.a.y, box.b.y);
      return (
        <rect x={x} y={y} width={Math.abs(box.a.x - box.b.x)} height={Math.abs(box.a.y - box.b.y)} fill="#2563eb" fillOpacity={0.08} stroke="#2563eb" strokeDasharray="4 3" pointerEvents="none" />
      );
    }
    if (tool.t === "wire" && pending) {
      const a = resolvePin(doc, pending.a);
      if (!a) return null;
      const pts = [a, ...pending.via.map(([x, y]) => ({ x, y }))];
      if (hover) pts.push({ x: snap(hover.x), y: snap(hover.y) });
      const path = orthoPath(pts);
      return <polyline points={path.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#2563eb" strokeWidth={2} strokeDasharray="5 4" pointerEvents="none" />;
    }
    if (tool.t === "place" && hover) {
      const { kind, defaults } = placeable(tool.kind);
      const ghost: Part = { id: "ghost", kind, x: 0, y: 0, rot: 0, ...defaults };
      const sym = symbolFor(ghost);
      return (
        <g transform={`translate(${snap(hover.x)},${snap(hover.y)})`} opacity={0.45} pointerEvents="none" fill="none" stroke="#2563eb" strokeWidth={1.8}>
          {sym.draw(ghost) ?? <rect x={0} y={-8} width={40} height={16} />}
        </g>
      );
    }
    return null;
  }, [tool, pending, hover, doc, box]);

  const bom = useMemo(() => buildBom(doc, prefs), [doc, prefs]);
  const hint =
    tool.t === "wire"
      ? pending
        ? "Click another pin to finish. Click empty space to add a bend. Esc cancels."
        : "Click a pin (blue circle) to start a wire."
      : tool.t === "place"
        ? `Click the canvas to place: ${placeable(tool.kind).name}`
        : tool.t === "hand"
          ? "Hand: drag to move around the drawing. Press H again (or Esc) to go back to selecting."
          : tool.t === "several"
            ? "Drag a box around parts, or tap them one at a time. Drag a selected part to move them all. Use two fingers to move around the drawing."
            : "Drag parts to move them, or drag on empty space to select several (on a touch screen, touch and hold a part). Every key is listed under Shortcuts.";

  return (
    <div className="flex flex-col gap-3">
      {/* the design: its name, what to do with it, and saving */}
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setDirty(true);
          }}
          className="mr-1 w-56 min-w-0 rounded-md border border-stone-300 px-3 py-1.5 font-semibold"
          aria-label="Design name"
        />
        <Menu name="File">
          {(close) => {
            const then = (f: () => void) => () => {
              close();
              f();
            };
            return (
              <>
                <MenuItem onClick={then(() => setInserting(true))} note="Add other schematics to this one">Insert…</MenuItem>
                <MenuItem onClick={then(() => fileInput.current?.click())} note="Replace this design with a .json file">Import…</MenuItem>
                <MenuItem onClick={then(exportJson)} note="Download this design as a .json file">Export</MenuItem>
              </>
            );
          }}
        </Menu>
        <Menu name="Design" wide>
          {(close) => (
            <>
              <MenuTitle>Renumber {group.length ? `the ${group.length} selected parts` : "every part"}</MenuTitle>
              {(
                [
                  ["columns", "Left to right (signal flow)"],
                  ["rows", "Top to bottom, then left to right"],
                ] as const
              ).map(([o, label]) => (
                <MenuItem
                  key={o}
                  onClick={() => {
                    renumberParts(o);
                    close();
                  }}
                >
                  {label}
                </MenuItem>
              ))}
              <MenuTitle>Ratings for new parts</MenuTitle>
              <div className="space-y-2 px-2.5 pb-2 pt-1">
                <p className="text-xs text-stone-600">
                  What each part added to this design starts with. Parts already here keep theirs. For every design, use <Link href="/settings" className="underline">Preferences</Link>.
                </p>
                <RatingFields
                  value={doc.ratings ?? {}}
                  inherited={(kind) => ratingFor(kind, undefined, prefs.ratings)}
                  onChange={(ratings) =>
                    commit((d) => {
                      const { ratings: _old, ...rest } = d; // eslint-disable-line @typescript-eslint/no-unused-vars -- replaced
                      return Object.keys(ratings).length ? { ...rest, ratings } : rest;
                    })
                  }
                />
              </div>
            </>
          )}
        </Menu>
        <Menu name="Shortcuts" wide>
          {() => (
            <div className="p-1.5 text-xs">
              <p className="mb-2 text-stone-600">Type a part&apos;s reference letters to place it; a second letter right after refines the first (V → VR).</p>
              <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5">
              {Object.entries(SHORTCUTS).map(([k, v]) => (
                  <li key={k}>
                    <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono font-bold">{k}</kbd> {v === "wire" ? "Wire" : placeable(v).name}
                  </li>
              ))}
              </ul>
              <p className="mt-2 text-stone-600">
                <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Space</kbd> rotate ·{" "}
                <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Shift+H</kbd>/<kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Shift+V</kbd> flip ·{" "}
                <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Del</kbd> delete ·{" "}
                <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Esc</kbd> select ·{" "}
                <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Ctrl+Z</kbd> undo ·{" "}
                <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Ctrl+C</kbd>/<kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">X</kbd>/<kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">V</kbd> copy, cut, paste ·{" "}
                <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">Ctrl+A</kbd> select all ·{" "}
                <kbd className="rounded border border-stone-300 bg-stone-50 px-1 font-mono">M</kbd> select several
              </p>
              <p className="mt-1 text-stone-600">
              Drag on empty space to select a group; Shift adds to it. To pan, use the Hand tool (H), middle-drag, or hold Alt/Ctrl while dragging; the scroll wheel zooms.
              </p>
            </div>
          )}
        </Menu>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {catalogEdit.error && <span className="text-sm text-red-700">{catalogEdit.error}</span>}
          <span className="text-sm text-stone-500" role="status">{status || (dirty ? "Unsaved changes" : "")}</span>
          <LightDrawingsToggle />
          {id && !dirty && (
            <Link href={`/designs/${id}`} className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-stone-50">
              View
            </Link>
          )}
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
          <button onClick={save} className="rounded-md bg-amber-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-amber-700">
            Save
          </button>
        </div>
      </div>
      {configured && ready && !user && (
        <div className="text-xs text-stone-500">
          Designs are saved in this browser.{" "}
          <button onClick={signIn} className="underline font-medium text-stone-700">Sign in with Google</button> to keep them in your account
          {dirty ? " (save first: you'll leave this page to sign in)" : ""}.
        </div>
      )}
      {modDraft?.recording && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <span className="font-semibold">● Recording mod “{modDraft.title || "untitled"}”</span>
          <span className="text-amber-800">Change the stock circuit as the mod would; whatever differs when you save becomes the mod.</span>
          <button onClick={saveMod} disabled={catalogEdit.busy} className="ml-auto rounded-md bg-stone-900 px-3 py-1 font-semibold text-white disabled:opacity-50">
            {catalogEdit.busy ? "Saving…" : "Save mod"}
          </button>
          <button onClick={cancelMod} className="rounded-md border border-stone-300 bg-white px-3 py-1">Cancel</button>
        </div>
      )}
      {inserting && <InsertDialog onInsert={insertFragments} onClose={() => setInserting(false)} />}

      <div className="flex flex-col lg:flex-row gap-4">
        <div className="min-w-0 lg:flex-1">
          {/* tools, attached to the drawing they work on */}
          <div role="toolbar" aria-label="Drawing tools" className="flex flex-wrap items-center gap-x-1 gap-y-1 rounded-t-lg border border-b-0 sm:gap-x-2 border-stone-300 bg-white px-2 py-1.5">
            <ToolGroup label="Tool">
              <Tool icon="select" name="Select" keys="Esc" text active={tool.t === "select"} onClick={() => { setTool({ t: "select" }); setPending(null); }} />
              <Tool icon="several" name="Select several" keys="M" active={tool.t === "several"} onClick={() => { setTool(tool.t === "several" ? { t: "select" } : { t: "several" }); setPending(null); }} />
              <Tool icon="hand" name="Hand" keys="H" text active={tool.t === "hand"} onClick={() => { setTool(tool.t === "hand" ? { t: "select" } : { t: "hand" }); setPending(null); }} />
              <Tool icon="wire" name="Wire" keys="W" text active={tool.t === "wire"} onClick={() => setTool({ t: "wire" })} />
              <select
                aria-label="Add part"
                className="ml-1 h-8 w-28 rounded-md sm:w-36 border border-stone-300 px-2 text-sm font-medium"
                value={tool.t === "place" ? tool.kind : ""}
                onChange={(e) => e.target.value && setTool({ t: "place", kind: e.target.value as Placeable })}
              >
                <option value="">+ Add part…</option>
          {(["Passive", "Tubes", "Magnetics", "I/O", "Power", "Wiring", "Other"] as const).map((cat) => (
            <optgroup key={cat} label={cat}>
              {PALETTE.filter((k) => SYMBOLS[placeable(k).kind].category === cat).map((k) => (
                <option key={k} value={k}>{placeable(k).name}</option>
              ))}
            </optgroup>
          ))}
              </select>
            </ToolGroup>
            <ToolGroup label="History">
              <Tool icon="undo" name="Undo" keys="Ctrl+Z" disabled={!past.length} onClick={undo} />
              <Tool icon="redo" name="Redo" keys="Ctrl+Y" disabled={!future.length} onClick={redo} />
            </ToolGroup>
            <ToolGroup label="Turn">
              <Tool icon="rotate" name="Rotate" keys="Space" disabled={sel?.type !== "part"} onClick={rotateSel} />
              <Tool icon="flipH" name="Flip left to right" keys="Shift+H" disabled={sel?.type !== "part"} onClick={() => flipSel("h")} />
              <Tool icon="flipV" name="Flip top to bottom" keys="Shift+V" disabled={sel?.type !== "part"} onClick={() => flipSel("v")} />
            </ToolGroup>
            <ToolGroup label="Clipboard">
              <Tool icon="cut" name="Cut" keys="Ctrl+X" disabled={sel?.type !== "part" && !group.length} onClick={cutSel} />
              <Tool icon="copy" name="Copy" keys="Ctrl+C" disabled={sel?.type !== "part" && !group.length} onClick={copySel} />
              <Tool icon="paste" name="Paste" keys="Ctrl+V" onClick={pasteClip} />
              <Tool icon="trash" name="Delete" keys="Del" disabled={!sel && !group.length} onClick={deleteSel} />
            </ToolGroup>
          </div>
          <div className="relative">
            {(tool.t === "several" || group.length > 1) && (
              <span className="absolute left-2 top-2 z-10 flex items-center gap-1 rounded-md border border-stone-300 bg-white/90 px-2 text-sm shadow-sm">
                <span className="whitespace-nowrap text-stone-600">{selectedIds().length} selected</span>
                <button onClick={selectAll} className="rounded-md px-1.5 py-1 font-medium underline hover:bg-stone-100">
                  All
                </button>
                <button onClick={() => selectIds([])} disabled={!selectedIds().length} className="rounded-md px-1.5 py-1 font-medium underline hover:bg-stone-100 disabled:opacity-30">
                  None
                </button>
              </span>
            )}
          <SchematicCanvas
            schematic={doc}
            className={`${CANVAS_HEIGHT} rounded-b-lg border border-stone-300 shadow-inner`}
            selectedPart={selectedPart?.id}
            selectedWire={selectedWire?.id}
            highlightParts={groupSet}
            showPins={tool.t === "wire"}
            showVoltages={prefs.showVoltages}
            overlay={overlay}
            onDown={onDown}
            onMove={onMove}
            onUp={onUp}
            onCancel={onCancel}
            onTap={onTap}
            cursor={tool.t === "select" ? "default" : tool.t === "hand" ? "grab" : "crosshair"}
          />
          </div>
          <p className="mt-1.5 text-xs text-stone-500">{hint}</p>
        </div>

        <aside className="lg:w-96 shrink-0 rounded-lg border border-stone-200 bg-white p-4 lg:max-h-[78vh] lg:overflow-y-auto">
          <div className="mb-3 flex gap-1 text-sm">
            {(doc.mods?.length || canWriteMods ? (["props", "info", "bom", "mods"] as const) : (["props", "info", "bom"] as const)).map((p) => (
              <button key={p} onClick={() => setPanel(p)} className={`rounded-md px-3 py-1 font-medium ${panel === p ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100"}`}>
                {p === "props" ? "Properties" : p === "info" ? "Part info" : p === "mods" ? "Mods" : `Parts list (${bom.reduce((n, l) => n + l.qty, 0)})`}
              </button>
            ))}
          </div>

          {panel === "props" &&
            (group.length > 1 ? (
              <div className="space-y-3 text-sm">
                <p className="font-semibold">{group.length} parts selected</p>
                <p className="text-stone-600">Drag any of them to move the group. Shift-click adds or removes a part.</p>
                <div className="flex flex-wrap gap-2">
                  <button onClick={copySel} className="rounded-md border border-stone-300 px-3 py-1">Copy</button>
                  <button onClick={cutSel} className="rounded-md border border-stone-300 px-3 py-1">Cut</button>
                  <button onClick={deleteSel} className="rounded-md border border-red-200 px-3 py-1 text-red-700">Delete</button>
                  <button onClick={() => renumberParts(prefs.renumberOrder)} className="rounded-md border border-stone-300 px-3 py-1">Renumber them</button>
                </div>
              </div>
            ) : selectedPart ? (
              <PartProps part={selectedPart} onChange={(patch) => updatePart(selectedPart.id, patch)} onReshape={(make) => reshapePart(selectedPart.id, make)}>
                <Linked part={selectedPart} parts={doc.parts} onLink={(id) => linkTo(selectedPart.id, id)} onUnlink={() => unlink(selectedPart.id)} onSelect={(id) => setSel({ type: "part", id })} />
              </PartProps>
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
              {!!doc.mods?.length && !modDraft?.recording && (
                <>
                  <p className="text-stone-500">Mods from the catalog entry. Switching one off takes its changes back out, even after other edits.</p>
                  {doc.mods.map((m, i) => (
                    <label key={m.title} className={`block cursor-pointer rounded-md border p-2 ${m.on ? "border-amber-400 bg-amber-50" : "border-stone-200"}`}>
                      <span className="flex items-center gap-2 font-semibold">
                        <input type="checkbox" checked={!!m.on} onChange={() => commit((d) => toggleMod(d, i))} className="accent-amber-600" />
                        {m.title}
                      </span>
                      <span className="mt-1 block text-xs text-stone-600">{m.body}</span>
                    </label>
                  ))}
                </>
              )}
              {canWriteMods && (
                <ModManager
                  mods={catalogMods}
                  draft={modDraft}
                  busy={catalogEdit.busy}
                  onEdit={editMod}
                  onChange={(patch) => setModDraft((d) => (d ? { ...d, ...patch } : d))}
                  onRecord={startRecording}
                  onSave={saveMod}
                  onCancel={cancelMod}
                  onDelete={deleteMod}
                  onMove={moveMod}
                />
              )}
            </div>
          )}

          {panel === "info" &&
            (selectedPart ? <PartInfo part={selectedPart} schematic={doc} /> : <p className="text-sm text-stone-500">Select a part to see its info.</p>)}

          {panel === "bom" && (
            <table className="w-full text-sm">
              <tbody>
                {bom.map((l) => (
                  <tr key={`${l.name}${l.value}${l.rating}`} className="border-b border-stone-100">
                    <td className="py-1 pr-2 font-semibold">{l.qty}×</td>
                    <td className="py-1 pr-2">{l.value} <span className="text-stone-500">{l.rating}</span><div className="text-xs text-stone-500">{l.name}</div></td>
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

const cap = "text-xs font-bold uppercase tracking-wide text-stone-500";

function Count({ label, value, min = 1, max, step = 1, onChange }: { label: string; value: number; min?: number; max: number; step?: number; onChange: (n: number) => void }) {
  return (
    <label className="block">
      <span className={cap}>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const n = Math.round(Number(e.target.value));
          if (e.target.value && n >= min && n <= max && n !== value) onChange(n);
        }}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className="mt-0.5 w-full rounded-md border border-stone-300 px-2 py-1"
      />
    </label>
  );
}

/** How many sections a pot has, or poles and throws a switch has. */
function Sections({ part, onChange, onReshape }: { part: Part; onChange: (patch: Partial<Part>) => void; onReshape: (make: (p: Part) => Part) => void }) {
  const spread = <Count label="Extra space between them" value={part.spread ?? 0} min={0} max={400} step={20} onChange={(n) => onChange({ spread: n || undefined })} />;
  if (part.kind === "pot") {
    const gangs = potGangs(part);
    return (
      <div className="space-y-2">
        <label className="block">
          <span className={cap}>Sections</span>
          <select value={gangs} onChange={(e) => onReshape((p) => ({ ...p, gangs: Number(e.target.value) > 1 ? Number(e.target.value) : undefined, values: Number(e.target.value) > 1 ? p.values?.slice(0, Number(e.target.value) - 1) : undefined }))} className="mt-0.5 w-full rounded-md border border-stone-300 bg-white px-2 py-1">
            <option value={1}>Single</option>
            <option value={2}>Dual (two on one shaft)</option>
            <option value={3}>Triple (three on one shaft)</option>
          </select>
        </label>
        {gangs > 1 && spread}
      </div>
    );
  }
  const general = asMultiSwitch(part);
  const { poles, throws, centerOff } = switchShape(general);
  const shape = (patch: Partial<Part>) => onReshape((p) => ({ ...asMultiSwitch(p), ...patch }));
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Count label="Poles" value={poles} max={MAX_POLES} onChange={(n) => shape({ poles: n })} />
        <Count label="Throws" value={throws} max={MAX_THROWS} onChange={(n) => shape({ throws: n })} />
      </div>
      {part.kind === "mswitch" && throws === 2 && (
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={centerOff} onChange={(e) => shape({ centerOff: e.target.checked || undefined })} className="accent-amber-600" />
          Has a center-off position
        </label>
      )}
      {part.kind === "mswitch" && throws > 1 && (
        <label className="block">
          <span className={cap}>Names of the throws</span>
          <input
            key={`${part.id}-throws-${(part.throwNames ?? []).join()}`}
            defaultValue={(part.throwNames ?? []).join(", ")}
            placeholder="e.g. Bright, Normal, Dark"
            onBlur={(e) => {
              const names = e.target.value.split(",").map((x) => x.trim());
              const next = names.some(Boolean) ? names : undefined;
              if ((next ?? []).join() !== (part.throwNames ?? []).join()) onChange({ throwNames: next });
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="mt-0.5 w-full rounded-md border border-stone-300 px-2 py-1"
          />
        </label>
      )}
      {part.kind === "mswitch" && poles > 1 && spread}
    </div>
  );
}

/** Which other symbols are sections of the same pot or switch, for drawing them apart. */
function Linked({ part, parts, onLink, onUnlink, onSelect }: { part: Part; parts: Part[]; onLink: (id: string) => void; onUnlink: () => void; onSelect: (id: string) => void }) {
  if (!canLink(part)) return null;
  const mates = linkedParts(part, parts);
  const others = parts.filter((p) => !mates.includes(p) && linksWith(part, p)).sort((a, b) => (a.ref ?? "").localeCompare(b.ref ?? "", undefined, { numeric: true }));
  if (mates.length < 2 && !others.length) return null;
  return (
    <div className="space-y-1">
      <span className={cap}>Linked with</span>
      {mates.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {mates.filter((p) => p.id !== part.id).map((p) => (
            <button key={p.id} onClick={() => onSelect(p.id)} title="Select it" className="rounded-full border border-stone-300 bg-white px-2 py-0.5 font-medium">
              {p.ref ?? "?"}
            </button>
          ))}
          <span className="text-xs text-stone-500">= {linkedName(mates)}</span>
          <button onClick={onUnlink} className="ml-auto rounded-md border border-stone-300 px-2 py-0.5 text-xs">
            Unlink
          </button>
        </div>
      )}
      {others.length > 0 && (
        <select value="" onChange={(e) => e.target.value && onLink(e.target.value)} aria-label="Link with" className="w-full rounded-md border border-stone-300 bg-white px-2 py-1">
          <option value="">{mates.length > 1 ? "Link another…" : `Nothing. Link with another ${part.kind === "pot" ? "pot" : "switch"}…`}</option>
          {others.map((p) => (
            <option key={p.id} value={p.id}>
              {[p.ref, p.value, panelLabel(p)].filter(Boolean).join(" · ")}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

/** Makes a capacitor variable, ten times either way of its value, or fixed again at the middle of its range */
function varyCap(p: Part, on: boolean): Part {
  const write = (f: number) => formatFarads(f, "vintage");
  if (on) {
    const f = parseFarads(p.value ?? "", false) ?? 1e-9;
    return { ...p, low: write(f / 10), value: write(f * 10) };
  }
  const range = capRange(p);
  return { ...p, low: undefined, ...(range && { value: write(capAt(range, 5)) }) };
}

/** Pin numbers and typical voltages, pin by pin */
function PinTable({ part, onChange }: { part: Part; onChange: (patch: Partial<Part>) => void }) {
  const tube = ["triode", "pentode", "rectifier"].includes(part.kind);
  const label = part.kind === "netlabel";
  const pins = label ? ["net"] : pinNames(part);
  const sym = symbolFor(part);
  const set = (key: "pinNums" | "voltages", pin: string, text: string) => {
    if (text.trim() === (part[key]?.[pin] ?? "")) return;
    const next = { ...part[key], [pin]: text.trim() };
    if (!next[pin]) delete next[pin];
    onChange({ [key]: Object.keys(next).length ? next : undefined });
  };
  const box = (key: "pinNums" | "voltages", pin: string, what: string) => (
    <input
      key={`${part.id}-${key}-${pin}-${part[key]?.[pin] ?? ""}`}
      defaultValue={part[key]?.[pin] ?? ""}
      aria-label={`${what}, ${sym.pinLabels?.[pin] ?? pin}`}
      onBlur={(e) => set(key, pin, e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="w-full rounded-md border border-stone-300 px-2 py-0.5"
    />
  );
  const any = Object.keys(part.voltages ?? {}).length > 0;
  const usual = otherPins(part);
  return (
    <details key={part.id} open={tube || any || undefined}>
      <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-stone-500">{tube ? "Pins and voltages" : "Voltages"}</summary>
      <table className="mt-1 w-full text-left">
        {!label && (
          <thead className="text-xs text-stone-500">
            <tr>
              <th className="font-normal">Connection</th>
              {tube && <th className="w-16 font-normal">Pin no.</th>}
              <th className="w-24 font-normal">Voltage</th>
            </tr>
          </thead>
        )}
        <tbody>
          {pins.map((pin) => (
            <tr key={pin}>
              <td className="pr-2">{label ? "Voltage here" : (sym.pinLabels?.[pin] ?? pin)}</td>
              {tube && <td className="py-0.5 pr-1.5">{box("pinNums", pin, "Pin number")}</td>}
              <td className="py-0.5">{box("voltages", pin, "Voltage")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {usual && (
          <button onClick={() => onChange({ pinNums: { ...usual } })} className="rounded-md border border-stone-300 px-2 py-0.5 text-xs">
            Use the {part.value}’s pin numbers
          </button>
        )}
        {any && (
          <button onClick={() => onChange({ voltages: undefined })} className="rounded-md border border-stone-300 px-2 py-0.5 text-xs">
            Clear voltages
          </button>
        )}
      </div>
    </details>
  );
}

function PartProps({ part, onChange, onReshape, children }: { part: Part; onChange: (patch: Partial<Part>) => void; onReshape: (make: (p: Part) => Part) => void; children?: React.ReactNode }) {
  const sym = symbolFor(part);
  const field = (key: "ref" | "low" | "value" | "rating" | "label" | "panel", label: string, placeholder?: string) => (
    <label className="block">
      <span className="text-xs font-bold uppercase tracking-wide text-stone-500">{label}</span>
      <input
        key={`${part.id}-${key}-${part[key] ?? ""}`}
        defaultValue={part[key] ?? ""}
        placeholder={placeholder}
        onBlur={(e) => e.target.value !== (part[key] ?? "") && onChange(key === "value" ? retube(part, e.target.value) : { [key]: e.target.value })}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className="mt-0.5 w-full rounded-md border border-stone-300 px-2 py-1"
      />
    </label>
  );
  return (
    <div className="space-y-3 text-sm">
      <p className="font-semibold">{sym.name}</p>
      {part.kind === "netlabel" ? (
        <>
          {field("label", "Net name")}
          <PinTable part={part} onChange={onChange} />
        </>
      ) : ["ground", "junction"].includes(part.kind) ? (
        <p className="text-stone-500">No properties.</p>
      ) : (
        <>
          {field("ref", "Reference")}
          {part.low !== undefined && field("low", "Lowest value")}
          {field("value", part.low !== undefined ? "Highest value" : "Value")}
          {part.kind === "capacitor" && (
            <>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={part.low !== undefined} onChange={(e) => onReshape((p) => varyCap(p, e.target.checked))} />
                Variable: gives it a knob in the sound simulator
              </label>
              {part.low !== undefined && !capRange(part) && <p className="text-xs text-red-700">Give both values, such as 100pF and 0.01µF.</p>}
            </>
          )}
          {field("rating", "Rating (wattage / voltage)")}
          {["pot", "switch", "spdt", "mswitch"].includes(part.kind) && <Sections part={part} onChange={onChange} onReshape={onReshape} />}
          {part.kind === "pot" && potGangs(part) > 1 && (
            <div className="space-y-1">
              {potValues(part).slice(1).map((_, i) => (
                <label key={i} className="flex items-center gap-2">
                  <span className="w-24 shrink-0 text-xs text-stone-600">{i ? "3rd" : "2nd"} section</span>
                  <input
                    key={`${part.id}-values-${i}-${part.values?.[i] ?? ""}`}
                    defaultValue={part.values?.[i] ?? ""}
                    placeholder={part.value ? `${part.value} (the same)` : "the same"}
                    aria-label={`Value of the ${i ? "3rd" : "2nd"} section`}
                    onBlur={(e) => {
                      const next = [part.values?.[0] ?? "", part.values?.[1] ?? ""].slice(0, potGangs(part) - 1);
                      next[i] = e.target.value.trim();
                      if (next[i] !== (part.values?.[i] ?? "")) onChange({ values: next.some(Boolean) ? next : undefined });
                    }}
                    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                    className="min-w-0 flex-1 rounded-md border border-stone-300 px-2 py-1"
                  />
                </label>
              ))}
            </div>
          )}
          {part.kind === "rectifier" && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={!!part.cathode} onChange={(e) => onReshape((p) => ({ ...p, cathode: e.target.checked || undefined }))} />
              Separate cathode (EZ80, EZ81, 6X4…)
            </label>
          )}
          <PinTable part={part} onChange={onChange} />
          {children}
          {field(
              "panel",
              "Label (e.g. Volume, Treble, Speed, Standby)",
              part.panel === undefined && panelLabel(part) ? `${panelLabel(part)} (from the notes)` : "none",
            )}
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wide text-stone-500">Notes / role in circuit</span>
            <textarea
              key={`${part.id}-role-${part.role ?? ""}`}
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

type ModDraft = { index: number | null; title: string; body: string; recording: boolean; keepPatch: boolean };

/** Maintainers: add, edit, reorder and delete the catalog entry's mods. */
function ModManager({
  mods,
  draft,
  busy,
  onEdit,
  onChange,
  onRecord,
  onSave,
  onCancel,
  onDelete,
  onMove,
}: {
  mods: SchematicMod[];
  draft: ModDraft | null;
  busy: boolean;
  onEdit: (index: number | null) => void;
  onChange: (patch: Partial<ModDraft>) => void;
  onRecord: () => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: (index: number) => void;
  onMove: (index: number, by: -1 | 1) => void;
}) {
  const box = "mt-0.5 w-full rounded-md border border-stone-300 bg-white px-2 py-1";
  if (draft) {
    const had = draft.index !== null && !!mods[draft.index]?.patch;
    return (
      <div className="space-y-2 rounded-md border border-amber-400 bg-amber-50/60 p-3">
        <p className="font-semibold">{draft.index === null ? "New mod" : "Edit mod"}</p>
        <label className="block">
          <span className="text-xs font-bold uppercase text-stone-500">Title</span>
          <input value={draft.title} onChange={(e) => onChange({ title: e.target.value })} className={box} />
        </label>
        <label className="block">
          <span className="text-xs font-bold uppercase text-stone-500">Description</span>
          <textarea value={draft.body} onChange={(e) => onChange({ body: e.target.value })} rows={3} className={box} />
        </label>
        <div className="text-xs text-stone-600">
          {draft.recording ? (
            <p className="font-semibold text-amber-900">● Recording: edit the circuit on the canvas. Whatever differs from the stock circuit when you save becomes the mod.</p>
          ) : (
            <>
              <p>
                Circuit change: {had && draft.keepPatch ? "yes (switch it on in the viewer to see it)" : "none, text only"}
              </p>
              <div className="mt-1 flex flex-wrap gap-2">
                <button onClick={onRecord} className="rounded-md border border-stone-300 bg-white px-2 py-1 font-medium">
                  {had && draft.keepPatch ? "Redraw on the schematic" : "Draw it on the schematic"}
                </button>
                {had && draft.keepPatch && (
                  <button onClick={() => onChange({ keepPatch: false })} className="rounded-md border border-stone-300 bg-white px-2 py-1">
                    Make it text only
                  </button>
                )}
              </div>
            </>
          )}
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={onSave} disabled={busy} className="rounded-md bg-stone-900 px-3 py-1 font-semibold text-white disabled:opacity-50">
            {busy ? "Saving…" : "Save mod"}
          </button>
          <button onClick={onCancel} className="rounded-md border border-stone-300 bg-white px-3 py-1">Cancel</button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2 border-t border-stone-200 pt-3">
      <p className="text-xs font-bold uppercase tracking-wide text-stone-500">Catalog mods (maintainers)</p>
      {mods.map((m, i) => (
        <div key={m.title} className="flex items-center gap-1 rounded-md border border-stone-200 p-2">
          <span className="min-w-0 flex-1 truncate" title={m.body}>
            {m.title} {m.patch ? <span className="text-xs text-amber-700">· circuit</span> : <span className="text-xs text-stone-400">· text</span>}
          </span>
          <button onClick={() => onMove(i, -1)} disabled={busy || i === 0} className="px-1 text-stone-500 disabled:opacity-30" title="Move up">↑</button>
          <button onClick={() => onMove(i, 1)} disabled={busy || i === mods.length - 1} className="px-1 text-stone-500 disabled:opacity-30" title="Move down">↓</button>
          <button onClick={() => onEdit(i)} className="rounded border border-stone-300 px-2 text-xs">Edit</button>
          <button onClick={() => onDelete(i)} disabled={busy} className="rounded border border-red-200 px-2 text-xs text-red-700">Delete</button>
        </div>
      ))}
      <button onClick={() => onEdit(null)} className="rounded-md border border-amber-500 bg-amber-50 px-3 py-1 font-semibold text-amber-900">+ New mod</button>
    </div>
  );
}
