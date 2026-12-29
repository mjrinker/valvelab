import type { Part, PinRef, Rotation, Schematic, Wire } from "./types";
import { pinSections } from "./gangs";
import { symbolFor } from "./symbols";

export type Pt = { x: number; y: number };

export const GRID = 10;
export const snap = (v: number) => Math.round(v / GRID) * GRID;

export function rotate(dx: number, dy: number, rot: Rotation): [number, number] {
  switch (rot) {
    case 90:
      return [-dy, dx];
    case 180:
      return [-dx, -dy];
    case 270:
      return [dy, -dx];
    default:
      return [dx, dy];
  }
}

export function pinNames(part: Part): string[] {
  return Object.keys(symbolFor(part).pins);
}

/** Pins grouped by section: a dual pot's halves and a switch's poles aren't connected to each other. */
export const pinGroups = (part: Part) => pinSections(part, pinNames(part));

export function pinPos(part: Part, pin: string): Pt | null {
  const off = symbolFor(part).pins[pin];
  if (!off) return null;
  const [dx, dy] = rotate(part.mirror ? -off[0] : off[0], off[1], part.rot);
  return { x: part.x + dx, y: part.y + dy };
}

export function splitRef(ref: PinRef): [string, string] {
  const i = ref.indexOf(".");
  return [ref.slice(0, i), ref.slice(i + 1)];
}

export function resolvePin(s: Schematic, ref: PinRef): Pt | null {
  const [pid, pin] = splitRef(ref);
  const part = s.parts.find((p) => p.id === pid);
  return part ? pinPos(part, pin) : null;
}

/** Orthogonal polyline for a wire: a → via… → b with automatic elbows. */
export function wirePoints(s: Schematic, w: Wire): Pt[] {
  const a = resolvePin(s, w.a);
  const b = resolvePin(s, w.b);
  if (!a || !b) return [];
  return orthoPath([a, ...(w.via ?? []).map(([x, y]) => ({ x, y })), b], w.route);
}

export function orthoPath(pts: Pt[], route: "hv" | "vh" = "hv"): Pt[] {
  if (pts.length === 0) return [];
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = out[out.length - 1];
    const p = pts[i];
    if (prev.x !== p.x && prev.y !== p.y) {
      out.push(route === "vh" ? { x: prev.x, y: p.y } : { x: p.x, y: prev.y });
    }
    out.push(p);
  }
  return out;
}

/* ---------- Connectivity (nets) ---------- */

export interface Net {
  id: string;
  name: string;
  pins: PinRef[];
  wires: string[];
}

export function computeNets(s: Schematic): { nets: Net[]; netOfPin: Map<PinRef, string>; netOfWire: Map<string, string> } {
  const parent = new Map<string, string>();
  const find = (k: string): string => {
    let r = k;
    while (parent.get(r) !== r) r = parent.get(r)!;
    let c = k;
    while (parent.get(c) !== r) {
      const n = parent.get(c)!;
      parent.set(c, r);
      c = n;
    }
    return r;
  };
  const add = (k: string) => {
    if (!parent.has(k)) parent.set(k, k);
  };
  const union = (a: string, b: string) => {
    add(a);
    add(b);
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };

  for (const p of s.parts) for (const pin of pinNames(p)) add(`${p.id}.${pin}`);
  for (const w of s.wires) union(w.a, w.b);

  // What touches is connected: pins drawn at the same point, and a junction dot
  // sitting anywhere on a wire, look joined, so they are.
  const at = new Map<string, string>();
  for (const p of s.parts)
    for (const pin of pinNames(p)) {
      const q = pinPos(p, pin);
      if (!q) continue;
      const k = `${Math.round(q.x)},${Math.round(q.y)}`;
      if (at.has(k)) union(at.get(k)!, `${p.id}.${pin}`);
      else at.set(k, `${p.id}.${pin}`);
    }
  const dots = s.parts.filter((p) => p.kind === "junction");
  if (dots.length)
    for (const w of s.wires) {
      const path = wirePoints(s, w);
      for (const d of dots)
        for (let i = 0; i + 1 < path.length; i++) {
          const [a, b] = [path[i], path[i + 1]];
          const on = a.x === b.x ? d.x === a.x && d.y >= Math.min(a.y, b.y) && d.y <= Math.max(a.y, b.y) : a.y === b.y && d.y === a.y && d.x >= Math.min(a.x, b.x) && d.x <= Math.max(a.x, b.x);
          if (on) union(`${d.id}.j`, w.a);
        }
    }

  // Net labels with the same text, and all grounds, are connected.
  const byLabel = new Map<string, string>();
  for (const p of s.parts) {
    const key = p.kind === "ground" ? "__GND__" : p.kind === "netlabel" ? `L:${p.label ?? ""}` : null;
    if (!key) continue;
    const pin = `${p.id}.${pinNames(p)[0]}`;
    if (byLabel.has(key)) union(byLabel.get(key)!, pin);
    else byLabel.set(key, pin);
  }

  const groups = new Map<string, Net>();
  for (const k of parent.keys()) {
    const r = find(k);
    if (!groups.has(r)) groups.set(r, { id: r, name: "", pins: [], wires: [] });
    groups.get(r)!.pins.push(k);
  }
  const netOfPin = new Map<PinRef, string>();
  for (const n of groups.values()) for (const pin of n.pins) netOfPin.set(pin, n.id);
  const netOfWire = new Map<string, string>();
  for (const w of s.wires) {
    const r = find(w.a);
    netOfWire.set(w.id, r);
    groups.get(r)?.wires.push(w.id);
  }

  // Name nets: "Ground", a net label, or what the node connects ("R3, C2, V1a plate (pin 1)")
  const partById = new Map(s.parts.map((p) => [p.id, p]));
  let n = 1;
  for (const net of groups.values()) {
    let name = "";
    for (const pin of net.pins) {
      const part = partById.get(splitRef(pin)[0]);
      if (part?.kind === "ground") name = "Ground";
      else if (part?.kind === "netlabel" && !name) name = part.label ?? "";
    }
    if (!name) {
      const members = net.pins
        .filter((pin) => !["junction", "ground", "netlabel"].includes(partById.get(splitRef(pin)[0])?.kind ?? ""))
        .map((pin) => describePin(s, pin));
      const uniq = [...new Set(members)];
      name = uniq.length ? uniq.slice(0, 3).join(", ") + (uniq.length > 3 ? "…" : "") : `Node ${n++}`;
    }
    net.name = name;
  }
  return { nets: [...groups.values()], netOfPin, netOfWire };
}

/** Number of wires touching each pin (for junction dots). */
export function wireCounts(s: Schematic): Map<PinRef, number> {
  const m = new Map<PinRef, number>();
  for (const w of s.wires) {
    m.set(w.a, (m.get(w.a) ?? 0) + 1);
    m.set(w.b, (m.get(w.b) ?? 0) + 1);
  }
  return m;
}

export function bounds(s: Schematic): { x: number; y: number; w: number; h: number } {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  const grow = (x: number, y: number) => {
    x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y);
  };
  for (const p of s.parts) {
    const r = symbolFor(p).extent;
    grow(p.x - r, p.y - r);
    grow(p.x + r, p.y + r);
  }
  for (const w of s.wires) for (const pt of w.via ?? []) grow(pt[0], pt[1]);
  for (const a of s.annotations) {
    grow(a.x, a.y - 12);
    grow(a.x + (a.width ?? 300), a.y + 40);
  }
  if (!isFinite(x1)) return { x: 0, y: 0, w: 800, h: 600 };
  const pad = 40;
  return { x: x1 - pad, y: y1 - pad, w: x2 - x1 + pad * 2, h: y2 - y1 + pad * 2 };
}

export function describePin(s: Schematic, ref: PinRef): string {
  const [pid, pin] = splitRef(ref);
  const p = s.parts.find((q) => q.id === pid);
  if (!p) return ref;
  const sym = symbolFor(p);
  if (p.kind === "netlabel") return `label ${p.label}`;
  if (p.kind === "ground") return "ground";
  if (p.kind === "junction") return "junction";
  const pinLabel = sym.pinLabels?.[pin];
  const num = p.pinNums?.[pin];
  const numText = num ? (/^\d+$/.test(num) ? ` (pin ${num})` : ` (${num} lead)`) : "";
  return `${p.ref ?? sym.name}${pinLabel ? ` ${pinLabel}` : ""}${numText}`;
}

/**
 * Where a wire passes closest to `pt`, snapped to the grid and kept on the wire:
 * the point, and the index of the path segment it lies on.
 */
export function nearestOnWire(s: Schematic, w: Wire, pt: Pt): { at: Pt; seg: number; path: Pt[] } | null {
  const path = wirePoints(s, w);
  let best: { at: Pt; seg: number; d: number } | null = null;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, Math.min(lo, hi)), Math.max(lo, hi));
    // Segments are horizontal or vertical: slide along the axis, snapped, without leaving it.
    const at = a.x === b.x ? { x: a.x, y: clamp(snap(pt.y), a.y, b.y) } : { x: clamp(snap(pt.x), a.x, b.x), y: a.y };
    const d = Math.hypot(at.x - pt.x, at.y - pt.y);
    if (!best || d < best.d) best = { at, seg: i, d };
  }
  return best ? { at: best.at, seg: best.seg, path } : null;
}

/**
 * Splice a junction into a wire: the wire is replaced by two wires that meet at the
 * new junction, following the same path. Returns null if the point is at a wire end.
 */
export function spliceJunction(s: Schematic, wireId: string, pt: Pt, junction: Part, newId: () => string): Schematic | null {
  const w = s.wires.find((x) => x.id === wireId);
  if (!w) return null;
  const hit = nearestOnWire(s, w, pt);
  if (!hit) return null;
  const { at, seg, path } = hit;
  const same = (p: Pt) => p.x === at.x && p.y === at.y;
  if (same(path[0]) || same(path[path.length - 1])) return null;
  const j: Part = { ...junction, x: at.x, y: at.y };
  const corners = (pts: Pt[]) => pts.filter((p) => !same(p)).map((p) => [p.x, p.y] as [number, number]);
  const viaA = corners(path.slice(1, seg + 1));
  const viaB = corners(path.slice(seg + 1, path.length - 1));
  const { via: _v, ...rest } = w; // eslint-disable-line @typescript-eslint/no-unused-vars -- replaced below
  const w1: Wire = { ...rest, id: newId(), b: `${j.id}.j`, ...(viaA.length && { via: viaA }) };
  const w2: Wire = { ...rest, id: newId(), a: `${j.id}.j`, ...(viaB.length && { via: viaB }) };
  return { ...s, parts: [...s.parts, j], wires: s.wires.flatMap((x) => (x.id === wireId ? [w1, w2] : [x])) };
}
