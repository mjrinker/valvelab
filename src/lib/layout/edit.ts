/**
 * Changes to a wiring layout that touch more than one thing at once: which schematic
 * part something on the diagram is, what type of fixture it is, and where wires end.
 * Wires always stay on their terminals; the check against the schematic then shows
 * what needs rewiring.
 */
import { asMultiSwitch, canLink, linkedParts, ownPin, pinSections, poleName, potGangs, potPins } from "../schematic/gangs";
import { pinNames, splitRef } from "../schematic/geometry";
import type { Part, Schematic } from "../schematic/types";
import { fixtureTerminals } from "./geometry";
import type { Fixture, FixtureKind, Layout, Placement } from "./types";

const SOCKETS = new Set<FixtureKind>(["octal", "noval", "mini7"]);
const TUBES = new Set<Part["kind"]>(["triode", "pentode", "rectifier"]);
const partOf = (ref: string) => splitRef(ref)[0];

/** Two-lead parts that can sit on a board. */
export function boardMountable(p: Part): boolean {
  return ["resistor", "capacitor", "ecap", "diode", "choke", "fuse", "lamp"].includes(p.kind);
}

/** "V1a" → "V1": the halves of a twin tube share a socket. */
const tubeBase = (p: Part) => (p.ref ?? p.id).replace(/(\d)[a-z]$/i, "$1");

/** The symbols that are one physical part with this one (itself included): a tube's sections, a dual pot's halves. */
export function sameEnvelope(p: Part, parts: Part[]): Part[] {
  return TUBES.has(p.kind) ? parts.filter((q) => TUBES.has(q.kind) && tubeBase(q) === tubeBase(p)) : linkedParts(p, parts);
}

const TERMINAL_OF: Partial<Record<Part["kind"], Record<string, string>>> = {
  pot: { ccw: "1", w: "2", cw: "3" },
  jack: { T: "tip", S: "sleeve" },
  jacksw: { T: "tip", S: "sleeve", SW: "sw" },
  speaker: { "+": "tip", "-": "sleeve" },
};

/**
 * A body, and which pin each of its lugs is, for a part whose lugs depend on how it's made:
 * a dual or triple pot, or a switch with several poles. Symbols linked as one part share it.
 */
export function customBody(part: Part, parts: Part[]): (Required<Pick<Fixture, "terminals" | "w" | "h">> & Pick<Fixture, "pinMap">) | null {
  const mates = linkedParts(part, parts);
  const r = (n: number) => Math.round(n * 1000) / 1000;
  const terminals: Record<string, [number, number]> = {};
  const pinMap: Record<string, string> = {};
  if (part.kind === "pot") {
    const sections = mates.flatMap((p) => Array.from({ length: potGangs(p) }, (_, i) => ({ p, pins: potPins(i) })));
    const n = sections.length;
    if (n < 2) return null;
    sections.forEach(({ p, pins }, g) =>
      [pins.ccw, pins.w, pins.cw].forEach((pin, i) => {
        const lug = `${i + 1}${g ? poleName(g).toLowerCase() : ""}`;
        terminals[lug] = [r((i - 1) * 0.3), r((g - (n - 1) / 2) * 0.35)];
        pinMap[lug] = `${p.id}.${pin}`;
      }),
    );
    return { terminals, pinMap, w: 1, h: r(n * 0.35 + 0.15) };
  }
  if (!canLink(part) || (mates.length < 2 && part.kind !== "mswitch")) return null;
  // Lugs in a grid: a column for each pole, its common at the top
  const poles = mates.flatMap((p) => {
    const g = asMultiSwitch(p);
    return pinSections(g, []).map((pins) => ({ p, pins }));
  });
  const throws = Math.max(...poles.map((x) => x.pins.length - 1));
  poles.forEach(({ p, pins }, k) =>
    pins.forEach((pin, i) => {
      const lug = `${poleName(k)}${i || ""}`;
      terminals[lug] = [r((k - (poles.length - 1) / 2) * 0.35), r((i - throws / 2) * 0.3)];
      pinMap[lug] = `${p.id}.${ownPin(p.kind, pin)}`;
    }),
  );
  return { terminals, pinMap, w: r(poles.length * 0.35 + 0.15), h: r((throws + 1) * 0.3 + 0.15) };
}

/** Which schematic pin each terminal would be if this fixture were `part`, as far as names tell. */
export function autoPinMap(f: Fixture, part: Part, parts: Part[]): Record<string, string> {
  const names = Object.keys(fixtureTerminals(f));
  const body = customBody(part, parts);
  if (body && Object.keys(body.terminals).every((t) => names.includes(t))) return body.pinMap;
  const out: Record<string, string> = {};
  for (const p of sameEnvelope(part, parts)) {
    const pins = pinNames(p);
    pins.forEach((pin, i) => {
      const want = SOCKETS.has(f.kind)
        ? p.pinNums?.[pin]
        : names.includes(pin)
          ? pin
          : names.includes(TERMINAL_OF[p.kind]?.[pin] ?? "")
            ? TERMINAL_OF[p.kind]![pin]
            : pins.length === 2 && names.length === 2 && names[0] === "1"
              ? names[i]
              : undefined;
      if (want && names.includes(want) && !out[want]) out[want] = `${p.id}.${pin}`;
    });
  }
  return out;
}

const samePins = (a: Part, b: Part) => pinNames(a).join() === pinNames(b).join();
const without = (map: Fixture["pinMap"], ids: Set<string>) => Object.fromEntries(Object.entries(map).filter(([, r]) => !ids.has(partOf(r))));
export const partLabel = (p: Part) => `${p.ref ?? p.id}${p.value ? ` ${p.value}` : ""}`;

/** The fixture's label for its new part: only the old part's name and value in it change. */
function relabel(label: string, from: Part | undefined, to: Part, defaults: string[]): string {
  if (!label || defaults.includes(label)) return partLabel(to);
  let out = label;
  if (from?.value && to.value) out = out.replace(from.value, to.value);
  if (from?.ref && to.ref) out = out.replace(from.ref, to.ref);
  return out;
}

/** The fixture becoming `part` (or no part), with its terminals mapped to the new pins. */
function becomePart(f: Fixture, part: Part | undefined, parts: Part[], defaults: string[]): Fixture {
  const old = parts.find((p) => p.id === f.part);
  // Everything the old part (both halves of a tube) accounted for goes; other mappings stay.
  const oldIds = new Set(old ? sameEnvelope(old, parts).map((p) => p.id) : f.part ? [f.part] : []);
  const rest = without(f.pinMap, oldIds);
  if (!part) {
    const next: Fixture = { ...f, pinMap: rest };
    delete next.part;
    return next;
  }
  let map = autoPinMap(f, part, parts);
  // Like for like: keep the way round this fixture's terminals are drawn. (Sockets go by pin number.)
  const mine = Object.values(f.pinMap).some((r) => partOf(r) === old?.id);
  if (old && mine && samePins(old, part) && (!SOCKETS.has(f.kind) || !Object.keys(map).length))
    map = Object.fromEntries(Object.entries(f.pinMap).filter(([, r]) => partOf(r) === old.id).map(([t, r]) => [t, `${part.id}.${splitRef(r)[1]}`]));
  const newIds = new Set(sameEnvelope(part, parts).map((p) => p.id));
  return { ...f, part: part.id, pinMap: { ...without(rest, newIds), ...map }, label: relabel(f.label, old, part, defaults) };
}

/** Says which schematic part a fixture is. If another fixture is that part, they trade. */
export function assignFixture(l: Layout, id: string, partId: string | undefined, s: Schematic, defaultLabels: string[] = []): Layout {
  const f = l.fixtures.find((x) => x.id === id);
  if (!f || f.part === partId) return l;
  const part = s.parts.find((p) => p.id === partId);
  if (partId && !part) return l;
  if (!part) return { ...l, fixtures: l.fixtures.map((x) => (x.id === id ? becomePart(x, undefined, s.parts, defaultLabels) : x)) };

  const mates = new Set(sameEnvelope(part, s.parts).map((p) => p.id));
  if (f.part && mates.has(f.part)) {
    // The other half of the same tube: the two halves trade pins.
    const a = f.part;
    const swap = (r: string) => (partOf(r) === a ? `${partId}.${splitRef(r)[1]}` : partOf(r) === partId ? `${a}.${splitRef(r)[1]}` : r);
    const pinMap = Object.fromEntries(Object.entries(f.pinMap).map(([t, r]) => [t, swap(r)]));
    return { ...l, fixtures: l.fixtures.map((x) => (x.id === id ? { ...x, part: partId, pinMap } : x)) };
  }

  // (A solder joint can carry a tube's name too, for the pin wired to it: it isn't the tube.)
  const other = l.fixtures.find((x) => x.id !== id && x.part && mates.has(x.part) && x.kind !== "joint" && x.kind !== "groundlug");
  const terms = (x: Fixture) => Object.keys(fixtureTerminals(x)).sort().join();
  const old = s.parts.find((p) => p.id === f.part);
  // Same terminals on both: what each one is changes over whole, hand-made mappings included.
  const whole = other && other.kind === f.kind && terms(other) === terms(f);
  const take = (to: Fixture, from: Fixture): Fixture => {
    const next: Fixture = { ...to, part: from.part, pinMap: from.pinMap, label: from.label, look: from.look };
    if (!next.part) delete next.part;
    if (!next.look) delete next.look;
    return next;
  };
  return {
    ...l,
    // A part is in one place only, so if it was drawn on a board it leaves there.
    placements: l.placements.filter((p) => !mates.has(p.part)),
    fixtures: l.fixtures.map((x) => {
      if (x.id === id) return whole ? take(x, other) : becomePart(x, part, s.parts, defaultLabels);
      if (x.id === other?.id) return whole ? take(x, f) : becomePart(x, old, s.parts, defaultLabels);
      return x;
    }),
  };
}

/** Puts a part where another sits on the boards. If it's already placed, the two trade places. */
export function assignPlacement(l: Layout, fromId: string, toId: string, s: Schematic): Layout {
  const from = l.placements.find((p) => p.part === fromId);
  const to = s.parts.find((p) => p.id === toId);
  if (!from || !to || fromId === toId) return l;
  const old = s.parts.find((p) => p.id === fromId);
  const pinsOf = (p: Part | undefined, pl: Placement) => (p ? pinNames(p) : Object.keys(pl.leads));
  const other = l.placements.find((p) => p.part === toId);
  /** Leads of `pl` renamed, first pin for first pin, to another part's */
  const move = (pl: Placement, a: string[], b: string[]) => Object.fromEntries(Object.entries(pl.leads).flatMap(([pin, t]) => (b[a.indexOf(pin)] ? [[b[a.indexOf(pin)], t]] : [])));
  const fromPins = pinsOf(old, from);
  const toPins = pinNames(to);
  return {
    ...l,
    placements: l.placements.flatMap((p) => {
      if (p === from) return [{ part: toId, leads: move(from, fromPins, toPins), ...(other?.look && { look: other.look }) }];
      if (p === other) return old ? [{ part: fromId, leads: move(other, toPins, fromPins), ...(from.look && { look: from.look }) }] : [];
      return [p];
    }),
  };
}

/** Moves every wire end and lead from one terminal to another; null drops what's on it. */
function moveTerminals(l: Layout, to: Map<string, string | null>): Layout {
  const at = (t: string) => (to.has(t) ? to.get(t)! : t);
  return {
    ...l,
    wires: l.wires.flatMap((w) => (at(w.a) && at(w.b) ? [{ ...w, a: at(w.a), b: at(w.b) }] : [])),
    placements: l.placements
      .map((p) => ({ ...p, leads: Object.fromEntries(Object.entries(p.leads).flatMap(([pin, t]) => (at(t) ? [[pin, at(t)]] : []))) }))
      .filter((p) => Object.keys(p.leads).length),
  };
}

/**
 * Swaps a fixture for another type (a jack for a switched jack, an octal socket for a
 * noval one). What's on each terminal follows its schematic pin to the new type, or
 * failing that the terminal of the same name. `lost` lists terminals in use that the
 * new type has no place for: wires on them are removed.
 */
export function swapKind(l: Layout, id: string, kind: FixtureKind, s: Schematic): { layout: Layout; lost: string[] } {
  const f = l.fixtures.find((x) => x.id === id);
  if (!f || f.kind === kind) return { layout: l, lost: [] };
  const old = fixtureTerminals(f);
  const next: Fixture = { ...f, kind, pinMap: {} };
  delete next.terminals;
  delete next.leads;
  delete next.shape;
  delete next.w;
  delete next.h;
  if (kind === "generic") {
    const linked = s.parts.find((p) => p.id === f.part);
    const body = linked && customBody(linked, s.parts);
    Object.assign(next, body ? { terminals: body.terminals, w: body.w, h: body.h } : { terminals: old, w: f.w ?? 0.8, h: f.h ?? 0.6 });
  } else if (kind === "transformer") {
    next.leads = Object.entries(old).map(([name, at]) => ({ name, color: "black", at }));
    next.w = f.w ?? 2;
    next.h = f.h ?? 1.5;
  }
  const names = Object.keys(fixtureTerminals(next));
  const part = s.parts.find((p) => p.id === f.part);
  const auto = part ? autoPinMap(next, part, s.parts) : {};
  const byPin = new Map(Object.entries(auto).map(([t, r]) => [r, t]));
  const to = new Map<string, string>(); // old terminal → new
  const taken = new Set<string>();
  const put = (t: string, n: string | undefined) => {
    if (!n || taken.has(n) || to.has(t)) return;
    to.set(t, n);
    taken.add(n);
  };
  for (const t of Object.keys(old)) put(t, byPin.get(f.pinMap[t]));
  for (const t of Object.keys(old)) if (names.includes(t) && !auto[t]) put(t, t);
  // Single-terminal types (a lug, a free joint)
  if (names.length === 1 && Object.keys(old).length === 1) put(Object.keys(old)[0], names[0]);
  next.pinMap = { ...auto };
  for (const [t, r] of Object.entries(f.pinMap)) if (to.has(t) && !Object.values(next.pinMap).includes(r)) next.pinMap[to.get(t)!] ??= r;

  const used = new Set([...l.wires.flatMap((w) => [w.a, w.b]), ...l.placements.flatMap((p) => Object.values(p.leads))]);
  const moves = new Map<string, string | null>(Object.keys(old).map((t) => [`${id}.${t}`, to.has(t) ? `${id}.${to.get(t)}` : null]));
  const lost = Object.keys(old).filter((t) => !to.has(t) && used.has(`${id}.${t}`));
  const moved = moveTerminals(l, moves);
  return { layout: { ...moved, fixtures: moved.fixtures.map((x) => (x.id === id ? next : x)) }, lost };
}
