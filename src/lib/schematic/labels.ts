import { displayRating, displayValue, type DisplayPrefs } from "./format";
import { pinNames, pinPos, rotate, wirePoints } from "./geometry";
import { panelLabel } from "./panel";
import { symbolFor } from "./symbols";
import type { Part, Schematic } from "./types";

/**
 * Where each part's text goes. Every symbol has a usual place for it, which is kept unless it
 * would cover another part or its text. Then the label moves to a side that's free, and if there
 * is none, only the reference stays by the part and its value goes into a key below the drawing.
 */
export interface PlacedLabel {
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
  /** The value and rating are in the key */
  short: boolean;
}
export interface Labels {
  at: Map<string, PlacedLabel>;
  key: { id: string; ref: string; text: string }[];
}

type Box = [x1: number, y1: number, x2: number, y2: number];
type Spot = Omit<PlacedLabel, "short">;

/* ---------- sizes ---------- */

/** About how wide text is drawn, in the app's font */
function width(text: string, size: number, bold = false): number {
  let w = 0;
  for (const c of text) w += /[ilj.,'|:;()/ ]/.test(c) ? 0.32 : /[MWmwµΩ]/.test(c) ? 0.84 : /[A-Z]/.test(c) ? 0.67 : /\d/.test(c) ? 0.64 : 0.58;
  return w * size * (bold ? 1.06 : 1);
}

export interface LabelText {
  ref: string;
  value: string;
  rating: string;
  panel: string;
}
export const labelText = (p: Part, prefs: DisplayPrefs): LabelText => ({
  ref: p.ref ?? "",
  value: displayValue(p, prefs) ?? "",
  rating: displayRating(p.rating, prefs) ?? "",
  panel: panelLabel(p)?.toUpperCase() ?? "",
});

/** The boxes a label's lines take up. The lines are 12 apart, with `y` the first one's baseline. */
function lines(t: LabelText, s: Spot, short: boolean): Box[] {
  const rows: [number, number, number][] = [[s.y, width(t.ref, 11, true), 8.5]];
  let y = s.y + 12;
  if (!short) {
    if (t.value || t.rating) rows.push([y, width(t.value, 11) + (t.rating ? width(` ${t.rating}`, 9) : 0), 8.5]);
    y += 12;
  }
  if (t.panel) rows.push([y, width(t.panel, 9.5, true) + t.panel.length * 0.5, 7.5]);
  return rows.filter((r) => r[1] > 0).map(([base, w, h]) => {
    const x = s.anchor === "start" ? s.x : s.anchor === "end" ? s.x - w : s.x - w / 2;
    return [x, base - h, x + w, base + 1.5];
  });
}

/** The drawn part of a symbol without its leads: x, y, width, height at rotation 0 */
function body(p: Part): [number, number, number, number] {
  const sym = symbolFor(p);
  const e = sym.extent;
  switch (p.kind) {
    case "resistor":
      return [-20, -7, 40, 14];
    case "capacitor":
      return p.low ? [-15, -16, 30, 32] : [-6, -12, 12, 24];
    case "ecap":
      return [-9, -13, 18, 26];
    case "diode":
      return [-10, -9, 20, 18];
    case "pot":
      return sym.box ? [-20, -20, 40, sym.box[3] - 15] : [-20, -20, 40, 27];
    case "xfmr":
    case "block": {
      const at = Object.values(sym.pins);
      const [xs, ys] = [at.map((q) => q[0]), at.map((q) => q[1])];
      const [x1, y1, x2, y2] = [Math.min(...xs, -20), Math.min(...ys, -10), Math.max(...xs, 20), Math.max(...ys, 10)];
      return [x1, y1 - 10, x2 - x1, y2 - y1 + 20];
    }
    case "triode":
    case "pentode":
    case "rectifier":
      return [-27, -27, 54, 54];
    case "junction":
      return [-2, -2, 4, 4];
    case "ground":
      return [-10, 0, 20, 14];
    default:
      return sym.box ?? [-e * 0.7, -e * 0.55, e * 1.4, e * 1.1];
  }
}

function bodyBox(p: Part): Box {
  const [x, y, w, h] = body(p);
  const [a, b] = [rotate(p.mirror ? -x : x, y, p.rot), rotate(p.mirror ? -(x + w) : x + w, y + h, p.rot)];
  return [p.x + Math.min(a[0], b[0]), p.y + Math.min(a[1], b[1]), p.x + Math.max(a[0], b[0]), p.y + Math.max(a[1], b[1])];
}

/** The leads, from the drawn part out to each pin */
function leads(p: Part): Box[] {
  if (["junction", "ground", "netlabel"].includes(p.kind)) return [];
  const b = bodyBox(p);
  return pinNames(p).flatMap((pin): Box[] => {
    const at = pinPos(p, pin);
    if (!at) return [];
    const [x, y] = [Math.max(b[0], Math.min(b[2], at.x)), Math.max(b[1], Math.min(b[3], at.y))];
    return x === at.x && y === at.y ? [] : [[Math.min(x, at.x) - 1.5, Math.min(y, at.y) - 1.5, Math.max(x, at.x) + 1.5, Math.max(y, at.y) + 1.5]];
  });
}

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/* ---------- a grid, so each label is only checked against what's near it ---------- */

const CELL = 80;
class Near {
  private cells = new Map<string, { id: string; box: Box }[]>();
  private *keys(b: Box) {
    for (let i = Math.floor(b[0] / CELL); i <= Math.floor(b[2] / CELL); i++) for (let j = Math.floor(b[1] / CELL); j <= Math.floor(b[3] / CELL); j++) yield `${i},${j}`;
  }
  add(id: string, box: Box) {
    const item = { id, box };
    for (const k of this.keys(box)) (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(item);
  }
  remove(id: string, boxes: Box[]) {
    for (const b of boxes) for (const k of this.keys(b)) this.cells.set(k, (this.cells.get(k) ?? []).filter((x) => x.id !== id));
  }
  /** Area of `b` covered by things other than `id`'s own */
  covered(b: Box, id: string): number {
    const seen = new Set<Box>();
    let sum = 0;
    for (const k of this.keys(b))
      for (const x of this.cells.get(k) ?? [])
        if (x.id !== id && !seen.has(x.box)) {
          seen.add(x.box);
          sum += overlap(b, x.box);
        }
    return sum;
  }
}

/* ---------- placement ---------- */

/** Covering this much (square units) of another part or its text is too small to notice */
const TOUCH = 14;

/** Other places for a label, nearest the usual one first */
function spots(p: Part, t: LabelText, short: boolean): Spot[] {
  const [x1, y1, x2, y2] = bodyBox(p);
  const [cx, cy] = [(x1 + x2) / 2, (y1 + y2) / 2];
  const rows = (short ? 1 : 2) + (t.panel ? 1 : 0);
  const tall = rows * 12;
  const gap = 5;
  const mid = cy - tall / 2 + 9.5;
  const [above, below] = [y1 - gap - tall + 11, y2 + gap + 8];
  const side = (y: number): Spot[] => [
    { x: x2 + gap, y, anchor: "start" },
    { x: x1 - gap, y, anchor: "end" },
  ];
  const row = (y: number): Spot[] => [
    { x: cx, y, anchor: "middle" },
    { x: cx + 5, y, anchor: "start" },
    { x: cx - 5, y, anchor: "end" },
  ];
  return [...side(mid), ...row(above), ...row(below), ...side(mid - 12), ...side(mid + 12), ...side(mid - 22), ...side(mid + 22)];
}

export function placeLabels(s: Schematic, prefs: DisplayPrefs, shown: { voltages?: boolean; pinNumbers?: boolean } = {}): Labels {
  const solid = new Near(); // parts and other fixed text
  const lead = new Near(); // wires: text can cross one, but better not
  const text = new Near(); // the labels, as placed so far
  for (const p of s.parts) {
    if (p.kind === "netlabel") {
      const w = (p.label ?? "").length * 6.2 + 12;
      const x = p.rot === 0 ? p.x + 4 : p.rot === 180 ? p.x - 4 - w : p.x - w / 2;
      const y = p.rot === 90 ? p.y + 4 : p.rot === 270 ? p.y - 20 : p.y - 8;
      solid.add(p.id, [x, y, x + w, y + 16]);
      continue;
    }
    if (p.kind !== "junction") for (const b of [bodyBox(p), ...leads(p)]) solid.add(p.id, b);
    for (const pin of pinNames(p)) {
      const at = pinPos(p, pin);
      if (!at) continue;
      const num = shown.pinNumbers && p.pinNums?.[pin];
      if (num) solid.add(`${p.id}#`, [at.x + 3, at.y - 10, at.x + 3 + width(num, 8.5), at.y - 3]);
      const v = shown.voltages && p.voltages?.[pin];
      if (v) solid.add(`${p.id}#`, [at.x + 5, at.y + 4, at.x + 5 + width(v, 9, true), at.y + 11]);
    }
  }
  for (const w of s.wires) {
    const pts = wirePoints(s, w);
    for (let i = 1; i < pts.length; i++) lead.add(w.id, [Math.min(pts[i - 1].x, pts[i].x) - 1, Math.min(pts[i - 1].y, pts[i].y) - 1, Math.max(pts[i - 1].x, pts[i].x) + 1, Math.max(pts[i - 1].y, pts[i].y) + 1]);
  }

  const at = new Map<string, PlacedLabel>();
  const items = s.parts.flatMap((p) => {
    if (p.kind === "netlabel" || !(p.ref || p.value)) return [];
    const usual = symbolFor(p).label?.(p.rot, p);
    if (!usual) return [];
    const t = labelText(p, prefs);
    const home: Spot = { x: p.x + usual.x, y: p.y + usual.y, anchor: usual.anchor };
    at.set(p.id, { ...home, short: false });
    for (const b of lines(t, home, false)) text.add(p.id, b);
    return [{ p, t, home }];
  });
  type Item = (typeof items)[number];

  const hides = (it: Item, spot: Spot, short: boolean) => lines(it.t, spot, short).reduce((sum, b) => sum + solid.covered(b, it.p.id) + text.covered(b, it.p.id), 0);
  const own = (it: Item, spot: Spot, short: boolean) => lines(it.t, spot, short).reduce((sum, b) => sum + overlap(b, bodyBox(it.p)), 0);
  const crosses = (it: Item, spot: Spot, short: boolean) => lines(it.t, spot, short).reduce((sum, b) => sum + lead.covered(b, ""), 0);
  const move = (it: Item, to: PlacedLabel) => {
    const was = at.get(it.p.id)!;
    text.remove(it.p.id, lines(it.t, was, was.short));
    at.set(it.p.id, to);
    for (const b of lines(it.t, to, to.short)) text.add(it.p.id, b);
  };
  /** The best place, preferring the usual one, then those that cross fewer wires */
  const best = (it: Item, short: boolean): { spot: Spot; bad: number } => {
    let win: { spot: Spot; bad: number; cost: number } | null = null;
    [it.home, ...spots(it.p, it.t, short)].forEach((spot, i) => {
      const bad = hides(it, spot, short) + (i ? own(it, spot, short) : 0);
      const cost = (bad > TOUCH ? 1000 + bad * 10 : 0) + crosses(it, spot, short) + i * 1.5;
      if (!win || cost < win.cost) win = { spot, bad, cost };
    });
    return win!;
  };

  for (let pass = 0; pass < 3; pass++) {
    const crammed = items.map((it) => ({ it, bad: hides(it, at.get(it.p.id)!, false) })).filter((x) => x.bad > TOUCH);
    if (!crammed.length) break;
    // Small parts first: their text has the most places to go
    crammed.sort((a, b) => symbolFor(a.it.p).extent - symbolFor(b.it.p).extent || b.bad - a.bad);
    for (const { it } of crammed) {
      const now = hides(it, at.get(it.p.id)!, false);
      if (now <= TOUCH) continue; // whatever it clashed with has moved
      const to = best(it, false);
      if (to.bad < now) move(it, { ...to.spot, short: false });
    }
  }

  const key: Labels["key"] = [];
  const left = items.filter((it) => (it.t.value || it.t.rating) && it.t.ref).map((it) => ({ it, bad: hides(it, at.get(it.p.id)!, false) })).filter((x) => x.bad > TOUCH * 2);
  left.sort((a, b) => b.bad - a.bad);
  for (const { it } of left) {
    const now = hides(it, at.get(it.p.id)!, false);
    if (now <= TOUCH * 2) continue;
    const to = best(it, true);
    if (to.bad >= now) continue;
    move(it, { ...to.spot, short: true });
    key.push({ id: it.p.id, ref: it.t.ref, text: [it.t.value, it.t.rating].filter(Boolean).join(" ") });
  }
  key.sort((a, b) => a.ref.localeCompare(b.ref, undefined, { numeric: true }));
  return { at, key };
}

/** For checks: how much each label covers of other parts and text */
export function labelClashes(s: Schematic, prefs: DisplayPrefs, labels: Labels, shown: { voltages?: boolean; pinNumbers?: boolean } = {}): { id: string; bad: number }[] {
  const boxes: { id: string; box: Box; label: boolean }[] = [];
  for (const p of s.parts) {
    if (p.kind === "netlabel" || p.kind === "junction") continue;
    for (const box of [bodyBox(p), ...leads(p)]) boxes.push({ id: p.id, box, label: false });
    const l = labels.at.get(p.id);
    if (l) for (const box of lines(labelText(p, prefs), l, l.short)) boxes.push({ id: p.id, box, label: true });
    if (shown.voltages) for (const [pin, v] of Object.entries(p.voltages ?? {})) {
      const at = pinPos(p, pin);
      if (at) boxes.push({ id: `${p.id}#`, box: [at.x + 5, at.y + 4, at.x + 5 + width(v, 9, true), at.y + 11], label: false });
    }
  }
  const out = new Map<string, number>();
  for (const a of boxes) if (a.label) for (const b of boxes) if (b.id !== a.id) out.set(a.id, (out.get(a.id) ?? 0) + overlap(a.box, b.box));
  return [...out].filter(([, bad]) => bad > 14).map(([id, bad]) => ({ id, bad }));
}
