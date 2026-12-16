import type { Part, Schematic } from "./types";
import { computeNets, pinNames } from "./geometry";

/** Parts that are always the power supply. */
const SEEDS = new Set<Part["kind"]>(["acin", "pt", "rectifier", "fuse", "choke", "lamp"]);

/** Power-supply parts drawn with a generic symbol, recognised by what they're called. */
function isSupplyPart(p: Part): boolean {
  if (SEEDS.has(p.kind)) return true;
  const text = `${p.ref ?? ""} ${p.value ?? ""} ${p.label ?? ""} ${p.role ?? ""}`;
  if (p.kind === "xfmr") return /^PT|power transformer|\b125P/i.test(text);
  if (p.kind === "block") return /\bAC\b|plug|receptacle|outlet|heater|filament|^HT/i.test(text);
  if (p.kind === "switch" || p.kind === "spdt") return /standby|power|\bAC\b|mains/i.test(text);
  return false;
}
/** In-line parts that carry the supply from one node to the next. */
const SERIES = new Set<Part["kind"]>(["resistor", "choke", "switch", "spdt", "fuse", "diode", "lamp"]);
/** Never counted as power supply, whatever they touch. */
const NEVER = new Set<Part["kind"]>(["triode", "pentode", "ot", "speaker", "jack", "jacksw", "netlabel", "ground", "junction"]);

/**
 * The power-supply parts of a schematic, worked out from the wiring: the AC inlet, fuse,
 * power transformer, rectifier and chokes, plus every node the supply reaches through
 * in-line parts (dropping resistors, standby and power switches) that is a filtered
 * supply node (it has an electrolytic to ground), and the parts sitting only on those
 * nodes (filter caps, dropping resistors, pilot lamp). Plate loads and other parts that
 * feed a tube from the supply stay in the signal path.
 */
export function powerSupplyParts(s: Schematic): Set<string> {
  const { netOfPin } = computeNets(s);
  const nets = (p: Part) => pinNames(p).map((pin) => netOfPin.get(`${p.id}.${pin}`)!).filter(Boolean);
  const ground = new Set(s.parts.filter((p) => p.kind === "ground").flatMap(nets));
  const live = (p: Part) => nets(p).filter((n) => !ground.has(n));

  // Nodes with an electrolytic to ground: supply filter nodes (or cathode bypasses,
  // which the supply never reaches through an in-line part).
  const filtered = new Set<string>();
  for (const p of s.parts)
    if (p.kind === "ecap") {
      const ns = nets(p);
      if (ns.some((n) => ground.has(n))) ns.filter((n) => !ground.has(n)).forEach((n) => filtered.add(n));
    }

  const supply = new Set(s.parts.filter(isSupplyPart).flatMap(live));
  const seedNets = new Set(supply);
  for (let grew = true; grew; ) {
    grew = false;
    for (const p of s.parts) {
      if (!SERIES.has(p.kind)) continue;
      const ns = live(p);
      if (!ns.some((n) => supply.has(n))) continue;
      for (const n of ns)
        if (!supply.has(n) && (filtered.has(n) || seedNets.has(n))) {
          supply.add(n);
          grew = true;
        }
    }
  }

  const out = new Set<string>();
  for (const p of s.parts) {
    if (NEVER.has(p.kind)) continue;
    const ns = live(p);
    if (isSupplyPart(p) || (ns.length && ns.every((n) => supply.has(n)))) out.add(p.id);
  }
  return out;
}
