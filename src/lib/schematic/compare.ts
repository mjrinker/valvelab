import { computeNets, describePin, pinNames, splitRef, type Net } from "./geometry";
import { DEFAULT_DISPLAY, displayRating, displayValue, parseFarads, parseOhms, type DisplayPrefs } from "./format";
import { panelLabel } from "./panel";
import { generalPin, linkedParts, potValues } from "./gangs";
import { symbolFor } from "./symbols";
import type { Part, PartKind, PinRef, Schematic } from "./types";

/**
 * Compares two schematics as circuits, not drawings: parts are paired up, then every
 * lead is checked for what it connects to. Moving or redrawing something is not a
 * difference; moving a connection is.
 */

export interface FieldChange {
  name: string;
  from: string;
  to: string;
}

/** A lead that connects somewhere else in the second schematic. */
export interface LeadMove {
  a: PinRef;
  b: PinRef;
  lead: string;
  from: string;
  to: string;
}

export interface PartChange {
  a: Part;
  b: Part;
  /** Value, rating, kind of part, transformer windings */
  fields: FieldChange[];
  moves: LeadMove[];
  /** Reference number, panel name, notes, printed voltages… */
  notes: FieldChange[];
}

export interface PartOnly {
  part: Part;
  /** What each lead connects to */
  leads: { lead: string; to: string }[];
}

export interface Comparison {
  /** Only in the second schematic */
  added: PartOnly[];
  /** Only in the first schematic */
  removed: PartOnly[];
  /** Same part, with a different value or connections */
  changed: PartChange[];
  /** Same part, with only labels or notes different */
  noted: PartChange[];
  /** Parts drawn somewhere else, with no electrical effect */
  redrawn: number;
  /** Share of the parts (0–1) that could be paired up */
  similarity: number;
  /** Matching parts: id in the first schematic → id in the second */
  pairs: Map<string, string>;
}

const DRAWING_ONLY = new Set<PartKind>(["junction", "ground", "netlabel"]);
const isPart = (p: Part) => !DRAWING_ONLY.has(p.kind);
/** Leads that can be swapped end for end without changing the circuit */
const REVERSIBLE = new Set<PartKind>(["resistor", "capacitor", "fuse", "choke", "lamp", "switch"]);
/** Kinds that can stand in for each other */
const FAMILY: Partial<Record<PartKind, string>> = { capacitor: "cap", ecap: "cap", jack: "jack", jacksw: "jack", ot: "xfmr", pt: "xfmr", xfmr: "xfmr", switch: "switch", spdt: "switch", mswitch: "switch" };
const CONTROLS = new Set<PartKind>(["jack", "jacksw", "switch", "spdt", "mswitch"]);
const TUBES = new Set<PartKind>(["triode", "pentode"]);
const family = (p: Part) => FAMILY[p.kind] ?? p.kind;

type Pairing = Map<string, { b: string; pins: Map<string, string> }>;

interface Side {
  s: Schematic;
  parts: Part[];
  byId: Map<string, Part>;
  pins: Map<string, string[]>;
  nets: Map<string, Net>;
  netOfPin: Map<PinRef, string>;
  /** Net → its named rail or ground, if any */
  rail: Map<string, string>;
}

function side(s: Schematic): Side {
  const { nets, netOfPin } = computeNets(s);
  const byId = new Map(s.parts.map((p) => [p.id, p]));
  const rail = new Map<string, string>();
  for (const p of s.parts) {
    if (p.kind !== "ground" && p.kind !== "netlabel") continue;
    const n = netOfPin.get(`${p.id}.${pinNames(p)[0]}`)!;
    if (p.kind === "ground") rail.set(n, "Ground");
    else if (p.label && rail.get(n) !== "Ground" && !rail.has(n)) rail.set(n, p.label);
  }
  const parts = s.parts.filter(isPart);
  return { s, parts, byId, pins: new Map(parts.map((p) => [p.id, pinNames(p)])), nets: new Map(nets.map((n) => [n.id, n])), netOfPin, rail };
}

/* ---------- values ---------- */

const plain = (v?: string) => (v ?? "").toLowerCase().replace(/[\s,]+/g, "").replace(/μ/g, "µ").replace(/ohms?|Ω|ω/g, "Ω");
const close = (x: number, y: number) => Math.abs(x - y) <= 1e-6 * Math.max(x, y);

/** "1500" and "1.5K" are the same value, and so are ".02" and "0.02µF". */
export function sameValue(a: Part, b: Part): boolean {
  if (a.kind === "pot" && b.kind === "pot" && (a.values?.length || b.values?.length)) {
    const [x, y] = [potValues(a), potValues(b)];
    const one = (value: string | undefined): Part => ({ ...a, value, values: undefined });
    return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => sameValue(one(x[i] ?? x[0]), one(y[i] ?? y[0]))).every(Boolean);
  }
  if (a.kind === "capacitor" && b.kind === "capacitor" && (a.low || b.low))
    return !!a.low && !!b.low && sameValue({ ...a, low: undefined }, { ...b, low: undefined }) && sameValue({ ...a, value: a.low, low: undefined }, { ...b, value: b.low, low: undefined });
  if (plain(a.value) === plain(b.value)) return true;
  if (!a.value || !b.value) return false;
  if (a.kind === "resistor" || a.kind === "pot") {
    const [x, y] = [parseOhms(a.value), parseOhms(b.value)];
    if (!x || !y || !close(x.ohms, y.ohms)) return false;
    return a.kind === "resistor" || plain(displayValue(a)) === plain(displayValue(b)) || taper(a.value) === taper(b.value);
  }
  if (family(a) === "cap") {
    const [x, y] = [parseFarads(a.value, a.kind === "ecap"), parseFarads(b.value, b.kind === "ecap")];
    return x !== null && y !== null && close(x, y);
  }
  return false;
}
const taper = (v: string) => (/-?\bra\b|reverse/i.test(v) ? "RA" : /lin|-l\b|\dl\b/i.test(v) ? "L" : /aud|-a\b|\da\b|log/i.test(v) ? "A" : "");

/** How far apart two values are: 0 (the same, or unknown) to 1 (ten times or more). */
function apart(a: Part, b: Part): number {
  const n = (p: Part) => (!p.value ? null : p.kind === "resistor" || p.kind === "pot" ? parseOhms(p.value)?.ohms : family(p) === "cap" ? parseFarads(p.value, p.kind === "ecap") : null);
  const [x, y] = [n(a), n(b)];
  return x && y ? Math.min(1, Math.abs(Math.log10(x / y))) : 0;
}

/* ---------- pairing parts ---------- */

/** Pairs of pins to line up, for one way round of a two-lead part. */
function pinMap(a: Part, b: Part, A: Side, B: Side, flip: boolean): Map<string, string> {
  const pa = A.pins.get(a.id)!;
  const pb = B.pins.get(b.id)!;
  if (pa.length === 2 && pb.length === 2) return new Map([[pa[0], pb[flip ? 1 : 0]], [pa[1], pb[flip ? 0 : 1]]]);
  if (a.kind !== b.kind && family(a) === "switch") {
    const mate = new Map(pb.map((p) => [generalPin(b.kind, p), p]));
    return new Map(pa.flatMap((p) => (mate.has(generalPin(a.kind, p)) ? [[p, mate.get(generalPin(a.kind, p))!] as [string, string]] : [])));
  }
  return new Map(pa.filter((p) => pb.includes(p)).map((p) => [p, p]));
}
const reversible = (a: Part, b: Part) => REVERSIBLE.has(a.kind) && REVERSIBLE.has(b.kind);

/** Which net in B corresponds to each net in A, judged by the paired leads they share. */
function pairNets(A: Side, B: Side, pairs: Pairing): Map<string, string> {
  const votes = new Map<string, { a: string; b: string; n: number }>();
  const vote = (a: string | undefined, b: string | undefined, n: number) => {
    if (!a || !b) return;
    const k = `${a}\u0000${b}`;
    const v = votes.get(k);
    if (v) v.n += n;
    else votes.set(k, { a, b, n });
  };
  for (const [ida, { b: idb, pins }] of pairs) {
    const w = TUBES.has(A.byId.get(ida)!.kind) ? 1.6 : 1;
    for (const [pa, pb] of pins) vote(A.netOfPin.get(`${ida}.${pa}`), B.netOfPin.get(`${idb}.${pb}`), w);
  }
  const byName = new Map([...B.rail].map(([n, name]) => [name, n]));
  for (const [n, name] of A.rail) if (byName.has(name)) vote(n, byName.get(name), name === "Ground" ? 1e6 : /^B\+/i.test(name) ? 1.5 : 0.7);
  const out = new Map<string, string>();
  const used = new Set<string>();
  for (const v of [...votes.values()].sort((x, y) => y.n - x.n))
    if (!out.has(v.a) && !used.has(v.b)) {
      out.set(v.a, v.b);
      used.add(v.b);
    }
  return out;
}

/** Turn two-lead parts round where that agrees better with everything else. */
function settle(A: Side, B: Side, pairs: Pairing): Map<string, string> {
  let nets = pairNets(A, B, pairs);
  for (let round = 0; round < 4; round++) {
    let turned = false;
    for (const [ida, m] of pairs) {
      const [a, b] = [A.byId.get(ida)!, B.byId.get(m.b)!];
      if (!reversible(a, b)) continue;
      const agree = (pins: Map<string, string>) => [...pins].filter(([x, y]) => nets.get(A.netOfPin.get(`${ida}.${x}`)!) === B.netOfPin.get(`${m.b}.${y}`)).length;
      const other = pinMap(a, b, A, B, m.pins.get(A.pins.get(ida)![0]) === B.pins.get(m.b)![0]);
      if (agree(other) > agree(m.pins)) {
        m.pins = other;
        turned = true;
      }
    }
    nets = pairNets(A, B, pairs);
    if (!turned) break;
  }
  return nets;
}

function pairParts(A: Side, B: Side): Pairing {
  const pairs: Pairing = new Map();
  const usedB = new Set<string>();
  const pair = (a: Part, b: Part, flip = false) => {
    pairs.set(a.id, { b: b.id, pins: pinMap(a, b, A, B, flip) });
    usedB.add(b.id);
  };

  // Versions of one design share part ids. Ids made by the editor are unique, so they settle
  // it; catalog ids ("R1") only count when the part is also still in the same place.
  const sameId = A.parts.filter((p) => {
    const q = B.byId.get(p.id);
    return q && isPart(q) && family(q) === family(p);
  });
  const generated = (id: string) => /^p[a-z0-9]{8}$/.test(id);
  const inPlace = sameId.filter((p) => {
    const q = B.byId.get(p.id)!;
    return p.kind === q.kind && p.x === q.x && p.y === q.y;
  });
  const related = inPlace.length >= 0.6 * Math.min(A.parts.length, B.parts.length);
  const kept = new Set(inPlace);
  for (const p of sameId) if (generated(p.id) || (related && kept.has(p))) pair(p, B.byId.get(p.id)!);

  // The rest are matched by what they are and what they connect to, best first,
  // each round leaning on the pairs found so far.
  const alone = (S: Side, p: Part) => S.parts.filter((q) => family(q) === family(p)).length === 1;
  const spot = (S: Side) => {
    const xs = S.parts.map((p) => p.x);
    const ys = S.parts.map((p) => p.y);
    const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
    const [w, h] = [Math.max(...xs) - x0 || 1, Math.max(...ys) - y0 || 1];
    return new Map(S.parts.map((p) => [p.id, [(p.x - x0) / w, (p.y - y0) / h]]));
  };
  const [sa, sb] = [spot(A), spot(B)];
  for (let round = 0; round < 80; round++) {
    const nets = pairNets(A, B, pairs);
    const back = new Map([...nets].map(([x, y]) => [y, x]));
    const found: { a: Part; b: Part; flip: boolean; score: number }[] = [];
    for (const a of A.parts) {
      if (pairs.has(a.id)) continue;
      for (const b of B.parts) {
        if (usedB.has(b.id) || family(a) !== family(b)) continue;
        const wired = (flip: boolean) => {
          let s = 0;
          for (const [x, y] of pinMap(a, b, A, B, flip)) {
            const [na, nb] = [A.netOfPin.get(`${a.id}.${x}`)!, B.netOfPin.get(`${b.id}.${y}`)!];
            if (nets.get(na) === nb) s += A.rail.get(na) === "Ground" ? 1 : A.rail.has(na) ? 1.5 : 3;
            else if (nets.has(na) && back.has(nb)) s -= 1;
          }
          return s;
        };
        const straight = wired(false);
        const turned = reversible(a, b) ? wired(true) : -Infinity;
        const w = Math.max(straight, turned);
        const [pa, pb] = [panelLabel(a), panelLabel(b)];
        const panel = pa && pb ? (pa.toLowerCase() === pb.toLowerCase() ? 3 : -2) : 0;
        // Weak evidence: designers renumber.
        const ref = a.ref && a.ref === b.ref ? 0.6 : 0;
        const named = (TUBES.has(a.kind) && ref ? 3 : 0) + panel + (alone(A, a) && alone(B, b) ? 3 : 0) + (CONTROLS.has(a.kind) && a.value && plain(a.value) === plain(b.value) ? 2 : 0);
        const value = a.value && sameValue(a, b) ? 1.5 : -1.5 * apart(a, b);
        const twin = value > 0 && ref > 0;
        // Every lead lands in the same place: the same part, whatever its value.
        const whole = [...pinMap(a, b, A, B, turned > straight)].every(([x, y]) => nets.get(A.netOfPin.get(`${a.id}.${x}`)!) === B.netOfPin.get(`${b.id}.${y}`));
        if (w + named < (twin ? 1 : 2) || (!whole && !twin && w + named + value + ref < 3)) continue;
        const [qa, qb] = [sa.get(a.id)!, sb.get(b.id)!];
        const near = 0.8 * (1 - Math.min(1, Math.hypot(qa[0] - qb[0], qa[1] - qb[1])));
        found.push({ a, b, flip: turned > straight, score: w + named + value + ref + near });
      }
    }
    if (!found.length) break;
    found.sort((x, y) => y.score - x.score);
    const bar = found[0].score - 0.8;
    for (const f of found) {
      if (f.score < bar) break;
      if (!pairs.has(f.a.id) && !usedB.has(f.b.id)) pair(f.a, f.b, f.flip);
    }
  }
  // Left over, but plainly the same part moved somewhere else entirely.
  for (const a of A.parts) {
    if (pairs.has(a.id) || !a.ref) continue;
    const b = B.parts.find((q) => !usedB.has(q.id) && q.ref === a.ref && family(q) === family(a) && a.value && sameValue(a, q));
    if (b && related) pair(a, b);
  }
  return pairs;
}

/* ---------- describing ---------- */

/** What a lead is joined to, in words: "Ground", "B+3", "V1b plate, R6" */
function joined(S: Side, ref: PinRef, always = false): string {
  const net = S.nets.get(S.netOfPin.get(ref) ?? "");
  const name = net && S.rail.get(net.id);
  if (name && !always) return name;
  const id = splitRef(ref)[0];
  const others = (net?.pins ?? []).filter((r) => {
    const p = S.byId.get(splitRef(r)[0]);
    return p && isPart(p) && r !== ref;
  });
  const rank = (r: PinRef) => (TUBES.has(S.byId.get(splitRef(r)[0])!.kind) ? 0 : 1);
  const names = [...new Set(others.sort((x, y) => rank(x) - rank(y)).map((r) => (splitRef(r)[0] === id ? `its own ${leadOf(S, r)}` : describePin(S.s, r).replace(/ \(touches.*?\)/, ""))))];
  if (name) return `${name} (${names.length ? names.slice(0, 3).join(", ") : "nothing else on it"})`;
  if (!names.length) return "nothing";
  return names.slice(0, 3).join(", ") + (names.length > 3 ? ` +${names.length - 3} more` : "");
}

function leadOf(S: Side, ref: PinRef): string {
  const [id, pin] = splitRef(ref);
  const p = S.byId.get(id)!;
  return symbolFor(p).pinLabels?.[pin]?.replace(/ \(touches.*?\)/, "") ?? (/^\d$/.test(pin) ? `lead ${pin}` : pin);
}

const only = (S: Side, part: Part): PartOnly => ({
  part,
  leads: S.pins.get(part.id)!.map((pin) => ({ lead: leadOf(S, `${part.id}.${pin}`), to: joined(S, `${part.id}.${pin}`) })),
});

const kindName = (p: Part) => symbolFor(p).name;
const windings = (p: Part) => (p.windings ?? []).map((w) => `${w.label ? `${w.label}: ` : ""}${w.pins.join("/")}`);
const pairsText = (r?: Record<string, string>) => Object.entries(r ?? {}).sort(([x], [y]) => x.localeCompare(y)).map(([k, v]) => `${k} ${v}`).join(", ");

function fieldsOf(a: Part, b: Part, prefs: DisplayPrefs): { fields: FieldChange[]; notes: FieldChange[] } {
  const fields: FieldChange[] = [];
  const notes: FieldChange[] = [];
  const add = (to: FieldChange[], name: string, x?: string, y?: string) => {
    if ((x ?? "").trim() !== (y ?? "").trim()) to.push({ name, from: x?.trim() || "none", to: y?.trim() || "none" });
  };
  if (a.kind !== b.kind || kindName(a) !== kindName(b)) add(fields, "Type", kindName(a), kindName(b));
  if (!sameValue(a, b)) add(a.value && b.value ? fields : notes, "Value", displayValue(a, prefs), displayValue(b, prefs));
  if (plain(displayRating(a.rating)) !== plain(displayRating(b.rating))) add(a.rating && b.rating ? fields : notes, "Rating", displayRating(a.rating, prefs), displayRating(b.rating, prefs));
  if (a.windings && b.windings) {
    const [wa, wb] = [windings(a), windings(b)];
    add(fields, "Windings", wa.filter((w) => !wb.includes(w)).join("; "), wb.filter((w) => !wa.includes(w)).join("; "));
  }
  add(notes, "Reference", a.ref, b.ref);
  add(notes, "Panel label", panelLabel(a), panelLabel(b));
  add(notes, "Tube pins", pairsText(a.pinNums), pairsText(b.pinNums));
  add(notes, "Voltages", pairsText(a.voltages), pairsText(b.voltages));
  if (a.role !== b.role && (a.role || b.role)) add(notes, "Notes", a.role, b.role);
  return { fields, notes };
}

const order = (p: Part) => p.ref ?? "~";
const byRef = (x: Part, y: Part) => order(x).localeCompare(order(y), undefined, { numeric: true });

export function compareSchematics(before: Schematic, after: Schematic, prefs: DisplayPrefs = DEFAULT_DISPLAY): Comparison {
  const A = side(before);
  const B = side(after);
  const pairs = pairParts(A, B);
  const nets = settle(A, B, pairs);
  const mates = new Set(nets.values());

  const changed: PartChange[] = [];
  const noted: PartChange[] = [];
  let redrawn = 0;
  for (const [ida, { b: idb, pins }] of pairs) {
    const [a, b] = [A.byId.get(ida)!, B.byId.get(idb)!];
    const moves: LeadMove[] = [];
    for (const [x, y] of pins) {
      const [ra, rb] = [`${ida}.${x}`, `${idb}.${y}`];
      const [na, nb] = [A.netOfPin.get(ra)!, B.netOfPin.get(rb)!];
      if (nets.get(na) === nb) continue;
      let [from, to] = [joined(A, ra), joined(B, rb)];
      if (from === to && A.rail.has(na)) [from, to] = [joined(A, ra, true), joined(B, rb, true)];
      // Neither end has a counterpart, and both are loose: nothing to report.
      if (!nets.has(na) && !mates.has(nb) && from === to) continue;
      moves.push({ a: ra, b: rb, lead: leadOf(B, rb), from, to });
    }
    const { fields, notes } = fieldsOf(a, b, prefs);
    // Which other symbols it's one part with
    const [ma, mb] = [linkedParts(a, A.parts), linkedParts(b, B.parts)].map((m, i) => m.filter((p) => p !== [a, b][i]));
    if (ma.map((p) => pairs.get(p.id)?.b).sort().join() !== mb.map((p) => p.id).sort().join()) {
      const names = (m: Part[]) => m.map((p) => p.ref ?? kindName(p)).join(", ") || "none";
      fields.push({ name: "Linked with", from: names(ma), to: names(mb) });
    }
    const change = { a, b, fields, moves, notes };
    if (fields.length || moves.length) changed.push(change);
    else if (notes.length) noted.push(change);
    if (a.x !== b.x || a.y !== b.y || a.rot !== b.rot || !!a.mirror !== !!b.mirror) redrawn++;
  }
  const pairedB = new Set([...pairs.values()].map((m) => m.b));
  return {
    added: B.parts.filter((p) => !pairedB.has(p.id)).sort(byRef).map((p) => only(B, p)),
    removed: A.parts.filter((p) => !pairs.has(p.id)).sort(byRef).map((p) => only(A, p)),
    changed: changed.sort((x, y) => byRef(x.b, y.b)),
    noted: noted.sort((x, y) => byRef(x.b, y.b)),
    redrawn,
    similarity: A.parts.length + B.parts.length ? (2 * pairs.size) / (A.parts.length + B.parts.length) : 1,
    pairs: new Map([...pairs].map(([a, m]) => [a, m.b])),
  };
}

export const differences = (c: Comparison) => c.added.length + c.removed.length + c.changed.length;
