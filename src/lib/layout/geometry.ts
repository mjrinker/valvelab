import type { Schematic } from "../schematic/types";
import { computeNets, describePin, splitRef } from "../schematic/geometry";
import type { Board, Fixture, FixtureKind, Layout } from "./types";

export type Pt = { x: number; y: number };

/** Drawing scale: SVG units per inch. */
export const PPI = 100;

/* ---------- Terminal positions ---------- */

const polar = (deg: number, r: number): [number, number] => {
  const t = (deg * Math.PI) / 180;
  return [r * Math.sin(t), -r * Math.cos(t)];
};

/** Terminal offsets (inches, at rotation 0) for each fixture kind. */
export function fixtureTerminals(f: Fixture): Record<string, [number, number]> {
  const k: FixtureKind = f.kind;
  switch (k) {
    case "octal": {
      // Bottom view: key at 12 o'clock, pins numbered clockwise from the key.
      const out: Record<string, [number, number]> = {};
      for (let i = 1; i <= 8; i++) out[String(i)] = polar((i - 0.5) * 45, 0.42);
      return out;
    }
    case "noval": {
      // Bottom view: gap at 12 o'clock, pins numbered clockwise from the gap.
      const out: Record<string, [number, number]> = {};
      for (let i = 1; i <= 9; i++) out[String(i)] = polar(i * 36, 0.33);
      return out;
    }
    case "mini7": {
      // Bottom view: gap at 12 o'clock, 7 pins on an 8-position circle, clockwise from the gap.
      const out: Record<string, [number, number]> = {};
      for (let i = 1; i <= 7; i++) out[String(i)] = polar(i * 45, 0.3);
      return out;
    }
    case "jacksw":
      return { tip: [-0.18, -0.45], sleeve: [0.18, -0.45], sw: [0, -0.45] };
    case "generic":
      return f.terminals ?? {};
    case "pot":
      return { "1": [-0.25, -0.62], "2": [0, -0.62], "3": [0.25, -0.62] };
    case "jack":
      return { tip: [-0.15, -0.45], sleeve: [0.15, -0.45] };
    case "fuse":
    case "switch":
    case "lamp":
      return { "1": [-0.13, -0.48], "2": [0.13, -0.48] };
    case "iec":
      return { L: [-0.25, -0.5], N: [0, -0.5], E: [0.25, -0.5] };
    case "groundlug":
      return { g: [0, 0] };
    case "joint":
      return { j: [0, 0] };
    case "transformer": {
      const leads = f.leads ?? [];
      const w = f.w ?? 2;
      const h = f.h ?? 1.5;
      const out: Record<string, [number, number]> = {};
      leads.forEach((l, i) => (out[l.name] = l.at ?? [-w / 2 + ((i + 1) * w) / (leads.length + 1), h / 2 + 0.3]));
      return out;
    }
  }
}

export function rot(dx: number, dy: number, r = 0): [number, number] {
  if (!r) return [dx, dy];
  const t = (r * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return [dx * c - dy * s, dx * s + dy * c];
}

/** Position of a board terminal by its name ("t5" on a grid board, or any explicit name). */
export function boardTerminalAt(b: Board, name: string): Pt | null {
  if (b.terminals) {
    const t = b.terminals[name];
    return t ? { x: t[0], y: t[1] } : null;
  }
  const m = name.match(/^([a-z]+)(\d+)$/);
  if (!m || !b.rows || b.x === undefined || b.y === undefined) return null;
  const r = b.rows.indexOf(m[1]);
  const col = Number(m[2]);
  if (r < 0 || col < 1 || col > (b.cols ?? 0)) return null;
  return { x: b.x + (col - 1) * (b.pitch ?? 0.5), y: b.y + r * (b.rowPitch ?? 1) };
}

export function boardTerminalNames(b: Board): string[] {
  if (b.terminals) return Object.keys(b.terminals).map((n) => `${b.id}.${n}`);
  const out: string[] = [];
  for (const r of b.rows ?? []) for (let c = 1; c <= (b.cols ?? 0); c++) out.push(`${b.id}.${r}${c}`);
  return out;
}

/** Board outline [x, y, w, h] in inches. */
export function boardRect(b: Board): [number, number, number, number] {
  if (b.rect) return b.rect;
  if (b.terminals) {
    const pts = Object.values(b.terminals);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    return [Math.min(...xs) - 0.3, Math.min(...ys) - 0.3, Math.max(...xs) - Math.min(...xs) + 0.6, Math.max(...ys) - Math.min(...ys) + 0.6];
  }
  const rows = b.rows?.length ?? 1;
  return [(b.x ?? 0) - 0.35, (b.y ?? 0) - 0.3, ((b.cols ?? 1) - 1) * (b.pitch ?? 0.5) + 0.7, (rows - 1) * (b.rowPitch ?? 1) + 0.6];
}

export interface LayoutIndex {
  boards: Map<string, Board>;
  fixtures: Map<string, Fixture>;
}

export function indexLayout(l: Layout): LayoutIndex {
  return { boards: new Map(l.boards.map((b) => [b.id, b])), fixtures: new Map(l.fixtures.map((f) => [f.id, f])) };
}

/** Position of a terminal reference, in inches, or null if it doesn't exist. */
export function terminalPos(idx: LayoutIndex, ref: string): Pt | null {
  const [id, name] = splitRef(ref);
  const b = idx.boards.get(id);
  if (b) return boardTerminalAt(b, name);
  const f = idx.fixtures.get(id);
  if (!f) return null;
  const off = fixtureTerminals(f)[name];
  if (!off) return null;
  const [dx, dy] = rot(off[0], off[1], f.rot);
  return { x: f.x + dx, y: f.y + dy };
}

export function allTerminals(l: Layout): string[] {
  return [
    ...l.boards.flatMap(boardTerminalNames),
    ...l.fixtures.flatMap((f) => Object.keys(fixtureTerminals(f)).map((t) => `${f.id}.${t}`)),
  ];
}

/** Terminals bonded to the chassis (and so all connected to each other). */
export function chassisTerminals(l: Layout): string[] {
  return [
    ...l.fixtures.filter((f) => f.kind === "groundlug").map((f) => `${f.id}.g`),
    ...l.boards.flatMap((b) => (b.groundCols ?? []).flatMap((c) => (b.rows ?? []).map((r) => `${b.id}.${r}${c}`))),
  ];
}

export function describeTerminal(idx: LayoutIndex, ref: string): string {
  const [id, name] = splitRef(ref);
  const b = idx.boards.get(id);
  if (b) {
    const what = b.kind === "turret" ? "turret" : b.kind === "tagstrip" ? "lug" : "eyelet";
    return `${b.label ?? id} ${what} ${name}`;
  }
  const f = idx.fixtures.get(id);
  if (!f) return ref;
  switch (f.kind) {
    case "octal":
    case "noval":
    case "mini7":
      return `${f.label} socket pin ${name}`;
    case "pot":
      return `${f.label} lug ${name}`;
    case "transformer":
      return `${f.label} ${f.leads?.find((l) => l.name === name)?.label ?? name} lead`;
    case "groundlug":
      return `${f.label} (chassis)`;
    case "joint":
      return f.label ? `solder joint (${f.label})` : "solder joint";
    default:
      return `${f.label} ${name}`;
  }
}

/* ---------- Connectivity ---------- */

export interface LayoutModel {
  idx: LayoutIndex;
  /** layout net id for every terminal */
  netOfTerminal: Map<string, string>;
  /** terminals in each layout net */
  netTerminals: Map<string, string[]>;
  netOfWire: Map<string, string>;
  /** schematic pin ("R3.1") → terminal */
  terminalOfPin: Map<string, string>;
  /** terminal → schematic pins landing on it */
  pinsOfTerminal: Map<string, string[]>;
  issues: LayoutIssue[];
}

export interface LayoutIssue {
  severity: "error" | "warning";
  kind: "unknown-terminal" | "unplaced" | "open" | "short";
  message: string;
  /** Schematic pins involved, for highlighting */
  pins: string[];
}

const PHYSICAL_EXCLUDE = new Set(["ground", "junction", "netlabel"]);

export function buildLayoutModel(schematic: Schematic, l: Layout): LayoutModel {
  const idx = indexLayout(l);
  const issues: LayoutIssue[] = [];
  const known = new Set(allTerminals(l));

  // Union-find over terminals
  const parent = new Map<string, string>();
  for (const t of known) parent.set(t, t);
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
  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  const checkRef = (ref: string, where: string) => {
    if (known.has(ref)) return true;
    issues.push({ severity: "error", kind: "unknown-terminal", message: `${where} refers to "${ref}", which doesn't exist in the layout.`, pins: [] });
    return false;
  };

  for (const w of l.wires) {
    const okA = checkRef(w.a, `Wire ${w.id}`);
    const okB = checkRef(w.b, `Wire ${w.id}`);
    if (okA && okB) union(w.a, w.b);
  }
  const chassis = chassisTerminals(l);
  for (let i = 1; i < chassis.length; i++) union(chassis[0], chassis[i]);

  // Schematic pin ↔ terminal
  const terminalOfPin = new Map<string, string>();
  const pinsOfTerminal = new Map<string, string[]>();
  const land = (pin: string, term: string) => {
    terminalOfPin.set(pin, term);
    pinsOfTerminal.set(term, [...(pinsOfTerminal.get(term) ?? []), pin]);
  };
  for (const p of l.placements) {
    for (const [pin, term] of Object.entries(p.leads)) if (checkRef(term, `${p.part} lead ${pin}`)) land(`${p.part}.${pin}`, term);
  }
  for (const f of l.fixtures) {
    for (const [term, pin] of Object.entries(f.pinMap)) {
      const ref = `${f.id}.${term}`;
      if (checkRef(ref, `${f.label} mapping`)) land(pin, ref);
    }
  }

  const netOfTerminal = new Map<string, string>();
  const netTerminals = new Map<string, string[]>();
  for (const t of known) {
    const r = find(t);
    netOfTerminal.set(t, r);
    netTerminals.set(r, [...(netTerminals.get(r) ?? []), t]);
  }
  const netOfWire = new Map<string, string>();
  for (const w of l.wires) if (known.has(w.a)) netOfWire.set(w.id, find(w.a));

  // ---- Compare with the schematic ----
  const physical = schematic.parts.filter((p) => !PHYSICAL_EXCLUDE.has(p.kind));
  const physicalIds = new Set(physical.map((p) => p.id));
  const { nets } = computeNets(schematic);

  const unplacedParts = new Set<string>();
  for (const net of nets) {
    for (const pin of net.pins) {
      const [pid] = splitRef(pin);
      if (physicalIds.has(pid) && !terminalOfPin.has(pin)) unplacedParts.add(pid);
    }
  }
  for (const pid of unplacedParts) {
    const part = physical.find((p) => p.id === pid);
    issues.push({
      severity: "warning",
      kind: "unplaced",
      message: `${part?.ref ?? pid} (or one of its leads) isn't placed in the layout.`,
      pins: [],
    });
  }

  // Readable node names: labelled nets keep their label; others are named by what they join.
  const nodeName = (net: { name: string; pins: string[] }) => {
    const labelled = net.name === "Ground" || schematic.parts.some((p) => p.kind === "netlabel" && p.label === net.name);
    return labelled ? net.name : `the node joining ${net.name}`;
  };

  // Opens: one schematic node split across several physical nodes
  const schematicNetOfPin = new Map<string, string>();
  for (const net of nets) {
    const pins = net.pins.filter((p) => physicalIds.has(splitRef(p)[0]) && terminalOfPin.has(p));
    pins.forEach((p) => schematicNetOfPin.set(p, nodeName(net)));
    const groups = new Map<string, string[]>();
    for (const p of pins) {
      const ln = netOfTerminal.get(terminalOfPin.get(p)!)!;
      groups.set(ln, [...(groups.get(ln) ?? []), p]);
    }
    if (groups.size > 1) {
      const parts = [...groups.values()].map((g) => g.map((p) => describePin(schematic, p)).join(" + "));
      issues.push({
        severity: "error",
        kind: "open",
        message: `${nodeName(net)}: not all connected in the layout. Separate groups: ${parts.map((p) => `[${p}]`).join(" / ")}`,
        pins,
      });
    }
  }

  // Shorts: one physical node joining different schematic nodes
  for (const [ln, terms] of netTerminals) {
    const pins = terms.flatMap((t) => pinsOfTerminal.get(t) ?? []).filter((p) => schematicNetOfPin.has(p));
    const names = new Set(pins.map((p) => schematicNetOfPin.get(p)!));
    if (names.size > 1) {
      issues.push({
        severity: "error",
        kind: "short",
        message: `Short: ${[...names].join(", ")} are joined in the layout but separate in the schematic.`,
        pins,
      });
    }
    void ln;
  }

  return { idx, netOfTerminal, netTerminals, netOfWire, terminalOfPin, pinsOfTerminal, issues };
}

export function layoutBounds(l: Layout) {
  const pad = 0.4;
  const x0 = l.chassis.x ?? 0;
  const y0 = l.chassis.y ?? 0;
  return { x: (x0 - pad) * PPI, y: (y0 - pad) * PPI - 30, w: (l.chassis.w + pad * 2) * PPI, h: (l.chassis.h + pad * 2) * PPI + 50 };
}
