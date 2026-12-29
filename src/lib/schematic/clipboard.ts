import type { Part, Schematic, Wire } from "./types";
import { GRID, snap } from "./geometry";

/** A piece of a schematic: some parts and the wires between them. */
export interface Fragment {
  parts: Part[];
  wires: Wire[];
}

const uid = (prefix: string) => `${prefix}${Math.random().toString(36).slice(2, 10)}`;
const partOf = (ref: string) => ref.slice(0, ref.indexOf("."));
const pinOf = (ref: string) => ref.slice(ref.indexOf(".") + 1);

/** Parts that get no reference designator. */
const NO_REF = new Set<Part["kind"]>(["netlabel", "ground", "junction"]);

/** "VR12b" → { prefix: "VR", num: 12, suffix: "b" }. Refs without a number aren't renumbered. */
export function parseRef(ref: string | undefined): { prefix: string; num: number; suffix: string } | null {
  const m = ref?.match(/^([A-Za-z]+)(\d+)([A-Za-z]*)$/);
  return m ? { prefix: m[1].toUpperCase(), num: Number(m[2]), suffix: m[3] } : null;
}

/** The selected parts and every wire with both ends on them. */
export function extract(s: Schematic, ids: Iterable<string>): Fragment {
  const set = new Set(ids);
  return {
    parts: structuredClone(s.parts.filter((p) => set.has(p.id))),
    wires: structuredClone(s.wires.filter((w) => set.has(partOf(w.a)) && set.has(partOf(w.b)))),
  };
}

/** Parts inside a rectangle (by their anchor point). */
export function partsIn(s: Schematic, a: { x: number; y: number }, b: { x: number; y: number }): string[] {
  const [x0, x1] = [Math.min(a.x, b.x), Math.max(a.x, b.x)];
  const [y0, y1] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
  return s.parts.filter((p) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1).map((p) => p.id);
}

export function bounds(parts: Part[]): { x0: number; y0: number; x1: number; y1: number } | null {
  if (!parts.length) return null;
  return {
    x0: Math.min(...parts.map((p) => p.x)),
    y0: Math.min(...parts.map((p) => p.y)),
    x1: Math.max(...parts.map((p) => p.x)),
    y1: Math.max(...parts.map((p) => p.y)),
  };
}

/**
 * Add a fragment to a schematic, moved by (dx, dy). Every part and wire gets a new id;
 * reference designators that are already taken get the next free number (dual-section
 * parts such as V1a/V1b stay together). Returns the new schematic and the new part ids.
 */
export function merge(s: Schematic, frag: Fragment, dx: number, dy: number): { schematic: Schematic; ids: string[] } {
  const used = new Map<string, Set<number>>();
  for (const p of s.parts) {
    const r = parseRef(p.ref);
    if (r) (used.get(r.prefix) ?? used.set(r.prefix, new Set()).get(r.prefix)!).add(r.num);
  }
  // Renumber per original (prefix, number) group so sections keep matching numbers.
  const remap = new Map<string, number>();
  const next = (prefix: string) => {
    const u = used.get(prefix) ?? used.set(prefix, new Set()).get(prefix)!;
    let n = 1;
    while (u.has(n)) n++;
    u.add(n);
    return n;
  };
  for (const p of frag.parts) {
    const r = parseRef(p.ref);
    if (!r) continue;
    const key = `${r.prefix}${r.num}`;
    if (remap.has(key)) continue;
    const u = used.get(r.prefix);
    if (u?.has(r.num)) remap.set(key, next(r.prefix));
    else {
      remap.set(key, r.num);
      (u ?? used.set(r.prefix, new Set()).get(r.prefix)!).add(r.num);
    }
  }

  const ids = new Map<string, string>();
  // Copied together, linked symbols stay linked to each other, not to the originals
  const links = new Map<string, string>();
  const linkOf = (key: string) => links.get(key) ?? links.set(key, uid("k")).get(key)!;
  const alone = (key: string) => frag.parts.filter((p) => p.link === key).length < 2;
  const parts = frag.parts.map((p) => {
    const id = uid("p");
    ids.set(p.id, id);
    const r = parseRef(p.ref);
    const ref = r ? `${p.ref!.match(/^[A-Za-z]+/)![0]}${remap.get(`${r.prefix}${r.num}`)}${r.suffix}` : p.ref;
    const { link, ...rest } = structuredClone(p);
    return { ...rest, ...(link && !alone(link) && { link: linkOf(link) }), id, x: p.x + dx, y: p.y + dy, ...(ref !== undefined && { ref }) };
  });
  const wires = frag.wires
    .filter((w) => ids.has(partOf(w.a)) && ids.has(partOf(w.b)))
    .map((w) => ({
      ...structuredClone(w),
      id: uid("w"),
      a: `${ids.get(partOf(w.a))}.${pinOf(w.a)}`,
      b: `${ids.get(partOf(w.b))}.${pinOf(w.b)}`,
      ...(w.via && { via: w.via.map(([x, y]) => [x + dx, y + dy] as [number, number]) }),
    }));
  return { schematic: { ...s, parts: [...s.parts, ...parts], wires: [...s.wires, ...wires] }, ids: parts.map((p) => p.id) };
}

/** Where to drop a fragment so it sits clear of what's already on the sheet (to the right). */
export function offsetBeside(s: Schematic, frag: Fragment, gap = 120): { dx: number; dy: number } {
  const here = bounds(s.parts);
  const there = bounds(frag.parts);
  if (!there) return { dx: 0, dy: 0 };
  if (!here) return { dx: snap(-there.x0), dy: snap(-there.y0) };
  return { dx: snap(here.x1 + gap - there.x0), dy: snap(here.y0 - there.y0) };
}

export type RenumberOrder = "columns" | "rows";

/**
 * Renumber reference designators by position: "columns" reads left to right (top to
 * bottom within a column), "rows" top to bottom (left to right within a row). Each prefix
 * (R, C, V, VR…) counts from 1; sections sharing a number (V1a, V1b) move together.
 * Parts whose ref has no number (OT, PT, SPK) are left alone. Returns the new schematic
 * and how many refs changed.
 */
export function renumber(s: Schematic, order: RenumberOrder, only?: Set<string>): { schematic: Schematic; changed: number } {
  const band = GRID * 4;
  const key = (p: { x: number; y: number }) =>
    order === "columns" ? [Math.round(p.x / band), p.y, p.x] : [Math.round(p.y / band), p.x, p.y];
  const cmp = (a: number[], b: number[]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

  // Group by prefix + original number; a group's position is its first section's.
  const groups = new Map<string, { prefix: string; num: number; pos: number[] }>();
  for (const p of s.parts) {
    if (NO_REF.has(p.kind) || (only && !only.has(p.id))) continue;
    const r = parseRef(p.ref);
    if (!r) continue;
    const g = `${r.prefix}${r.num}`;
    const k = key(p);
    const cur = groups.get(g);
    if (!cur || cmp(k, cur.pos) < 0) groups.set(g, { prefix: r.prefix, num: r.num, pos: k });
  }
  const byPrefix = new Map<string, { g: string; pos: number[] }[]>();
  for (const [g, v] of groups) (byPrefix.get(v.prefix) ?? byPrefix.set(v.prefix, []).get(v.prefix)!).push({ g, pos: v.pos });

  // With `only`, renumber within the numbers those parts already hold.
  const newNum = new Map<string, number>();
  for (const [, list] of byPrefix) {
    list.sort((a, b) => cmp(a.pos, b.pos));
    const pool = only ? list.map((x) => groups.get(x.g)!.num).sort((a, b) => a - b) : list.map((_, i) => i + 1);
    list.forEach((x, i) => newNum.set(x.g, pool[i]));
  }

  let changed = 0;
  const parts = s.parts.map((p) => {
    const r = parseRef(p.ref);
    if (!r || NO_REF.has(p.kind)) return p;
    const n = newNum.get(`${r.prefix}${r.num}`);
    if (n === undefined || n === r.num) return p;
    changed++;
    return { ...p, ref: `${p.ref!.match(/^[A-Za-z]+/)![0]}${n}${r.suffix}` };
  });
  return { schematic: { ...s, parts }, changed };
}
