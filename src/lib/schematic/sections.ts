import type { Part, Schematic } from "./types";
import { computeNets, pinGroups, pinNames } from "./geometry";

/** Parts that are always the power supply. */
const SEEDS = new Set<Part["kind"]>(["acin", "pt", "rectifier", "fuse", "choke", "lamp"]);
/** In-line parts that carry the supply from one node to the next. */
const SERIES = new Set<Part["kind"]>(["resistor", "choke", "switch", "spdt", "mswitch", "fuse", "diode", "lamp"]);
/** Parts that make a node part of the circuit proper (a tube electrode, a control, an output). */
const CIRCUIT = new Set<Part["kind"]>(["triode", "pentode", "ot", "speaker", "jack", "jacksw", "pot"]);
/** Never counted as power supply, whatever they touch. */
const NEVER = new Set<Part["kind"]>(["triode", "pentode", "ot", "speaker", "jack", "jacksw", "ground", "junction"]);

/** Power-supply parts drawn with a generic symbol, recognised by what they're called. */
function isSupplyPart(p: Part): boolean {
  if (SEEDS.has(p.kind)) return true;
  const text = `${p.ref ?? ""} ${p.value ?? ""} ${p.label ?? ""} ${p.role ?? ""}`;
  if (p.kind === "xfmr") return /^PT|power transformer|\b125P/i.test(text);
  if (p.kind === "block") return /\bAC\b|plug|receptacle|outlet|heater|filament|^HT/i.test(text);
  if (p.kind === "switch" || p.kind === "spdt" || p.kind === "mswitch") return /standby|power|\bAC\b|mains/i.test(text);
  return false;
}

export interface SupplySections {
  /** Every power-supply part */
  power: Set<string>;
  /** The B+ rail: filter caps, dropping resistors, chokes and labels on the filtered B+ nodes */
  rail: Set<string>;
}

/**
 * The power supply of a schematic, worked out from the wiring: the AC inlet, fuse,
 * switches, power transformer, rectifier, chokes and pilot lamp, plus every node the
 * supply reaches through in-line parts (dropping resistors, diodes, switches) that is a
 * filtered supply node or just a link between in-line parts, and the parts sitting only
 * on those nodes (filter caps, dropping resistors, the bias supply, B+ labels). Plate
 * loads and anything else that feeds a tube or a control stay in the signal path.
 */
export function supplySections(s: Schematic): SupplySections {
  const { netOfPin } = computeNets(s);
  const pinNet = (p: Part, pin: string) => netOfPin.get(`${p.id}.${pin}`);
  const nets = (p: Part) => pinNames(p).map((pin) => pinNet(p, pin)!).filter(Boolean);
  const ground = new Set(s.parts.filter((p) => p.kind === "ground").flatMap(nets));
  const live = (p: Part) => nets(p).filter((n) => !ground.has(n));

  // What touches each net
  const kindsOn = new Map<string, Set<Part["kind"]>>();
  for (const p of s.parts) for (const n of nets(p)) (kindsOn.get(n) ?? kindsOn.set(n, new Set()).get(n)!).add(p.kind);

  // Filtered nodes: an electrolytic to ground. B+ rail nodes have its + side on them
  // (bias supplies are negative: + to ground).
  const filtered = new Set<string>();
  const rail = new Set<string>();
  for (const p of s.parts)
    if (p.kind === "ecap") {
      const plus = pinNet(p, "+");
      const minus = pinNet(p, "-");
      if (plus && minus && ground.has(minus) && !ground.has(plus)) {
        filtered.add(plus);
        rail.add(plus);
      }
      if (plus && minus && ground.has(plus) && !ground.has(minus)) filtered.add(minus);
    }
  // A link between in-line parts (e.g. between a bias diode and its resistor)
  const isLink = (n: string) => [...(kindsOn.get(n) ?? [])].every((k) => SERIES.has(k) || k === "capacitor" || k === "ecap" || k === "junction" || k === "netlabel");

  const supply = new Set(s.parts.filter(isSupplyPart).flatMap(live));
  const seedNets = new Set(supply);
  for (let grew = true; grew; ) {
    grew = false;
    for (const p of s.parts) {
      if (!SERIES.has(p.kind)) continue;
      for (const group of pinGroups(p)) {
        const ns = group.map((pin) => pinNet(p, pin)!).filter((n) => n && !ground.has(n));
        if (!ns.some((n) => supply.has(n))) continue;
        for (const n of ns)
          if (!supply.has(n) && (filtered.has(n) || seedNets.has(n) || (isLink(n) && ![...(kindsOn.get(n) ?? [])].some((k) => CIRCUIT.has(k))))) {
            supply.add(n);
            grew = true;
          }
      }
    }
  }

  const power = new Set<string>();
  const railParts = new Set<string>();
  for (const p of s.parts) {
    if (NEVER.has(p.kind)) continue;
    const ns = live(p);
    if (isSupplyPart(p) || (ns.length && ns.every((n) => supply.has(n)))) {
      power.add(p.id);
      if (!isSupplyPart(p) || p.kind === "choke") if (ns.length && ns.every((n) => rail.has(n) && supply.has(n))) railParts.add(p.id);
    }
  }
  return { power, rail: railParts };
}

/** Just the power-supply part ids. */
export const powerSupplyParts = (s: Schematic) => supplySections(s).power;
