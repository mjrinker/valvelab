/**
 * Turns a ValveLab schematic into a SPICE circuit the simulator can run.
 *
 * What it changes on the way:
 * - The mains side (cord, fuse, power switch, power transformer, rectifier) is
 *   replaced by DC supplies at the rectifier outputs, each with a series resistance
 *   so B+ still sags under load. Their voltages are set so that, at idle, the
 *   rectifier output sits at the voltage printed on the schematic.
 * - Heaters, pilot lamps and blocks such as reverb tanks and vibrato optos are left
 *   out: the reverb is dry and opto vibrato doesn't modulate (bias tremolo does).
 * - The chosen input jack is driven by the guitar signal; the others are unplugged.
 * - Pots sit at their knob settings; switches use their settings (closed by default).
 */
import { asMultiSwitch, linkedParts, ownPin, potGangs, potPins, potValues, switchPositions, switchShape } from "../schematic/gangs";
import { computeNets, pinGroups, pinNames, splitRef } from "../schematic/geometry";
import { capAt, capRange, parseFarads, parseOhms } from "../schematic/format";
import { panelLabel } from "../schematic/panel";
import { tapOhms } from "./taps";
import type { Part, Schematic } from "../schematic/types";
import { DEFAULT_CAB, groups, speakerLoad, type Cab } from "./speakers";
import { defaultPrimaryImpedance, tubeModel, tubeSubckt, type Model, type PentodeModel } from "./tubes";

export interface SimSettings {
  /** Pot id → knob position 0–10 */
  knobs?: Record<string, number>;
  /** Switch id → closed (switch) or which throw is made (spdt: true = A) */
  /** On/off, or for a switch with several positions which one (from 0) */
  switches?: Record<string, boolean | number>;
  /** Input jack id */
  input?: string;
  /**
   * The power tubes the amp was built with, e.g. "2 × 6V6GT (push-pull)". Its output
   * transformer and supply suit those, whatever is plugged in now. Left out: the
   * tubes in the schematic.
   */
  stockTubes?: string;
  /** Fit an output transformer made for the tubes now in the schematic instead */
  matchedTransformer?: boolean;
  /** The speakers it plays through. Their impedances are taken to suit the amp, unless the schematic gives one. */
  cab?: Cab;
}

export interface SimControl {
  id: string;
  kind: "pot" | "switch" | "spdt" | "select";
  label: string;
  /** Default: knob 0–10, switch state, or position (from 0) */
  value: number | boolean;
  /** kind "select": its positions */
  options?: string[];
  /** A variable capacitor: its range in farads */
  farads?: [number, number];
}

/** A circuit element between named nodes ("0" is ground). */
export type Element =
  | { t: "R"; name: string; a: string; b: string; v: number }
  | { t: "C"; name: string; a: string; b: string; v: number }
  | { t: "L"; name: string; a: string; b: string; v: number }
  /** Coupling between two inductors (by name) */
  | { t: "K"; name: string; l1: string; l2: string; k: number }
  | { t: "D"; name: string; a: string; b: string }
  | { t: "triode"; name: string; p: string; g: string; k: string; tube: string; model: Model }
  | { t: "pentode"; name: string; p: string; g: string; s: string; k: string; tube: string; model: Model };

export interface SupplyDef {
  name: string;
  node: string;
  /** Series (sag) resistance */
  rs: number;
  /** Voltage wanted at `node` at idle, if known */
  target?: number;
  /** A bias supply nothing says the voltage of: set so that these tubes idle normally */
  idle?: { grid: string; plate: string; screen: string; tube: string; model: PentodeModel }[];
  /** Open-circuit source voltage */
  volts: number;
}

export interface SimCircuit {
  elements: Element[];
  supplies: SupplyDef[];
  /** Nodes driven by the input signal */
  input: { id: string; node: string; ref: string; label: string };
  inputs: { id: string; label: string }[];
  output: { plus: string; minus: string; ref: string };
  controls: SimControl[];
  /**
   * Output transformer: the primary impedance used, the amp's own, and one matched to
   * the tubes in it. `typed`: its own is written on the schematic, not assumed.
   */
  transformer: { used: number; own: number; matched: number; typed: boolean; ownTube: string; tube: string } | null;
  /** Things in the drawing that probably aren't meant, e.g. a grid with nothing on it */
  problems: string[];
  /** Feedback is taken from the output transformer's secondary */
  feedback: boolean;
  warnings: string[];
}

const MAINS_BLOCK = /plug|\bAC\b|outlet|receptacle|cord|mains|line/i;
/**
 * The impedances written on an output transformer: "8k : 8Ω", "6.6K/4Ω", "8,000 ohms".
 * Bare numbers are usually part numbers ("45249"), so the primary needs a K, an Ω or a ratio.
 */
export function writtenImpedance(text: string): { primary?: number; secondary?: number } {
  const t = text.replace(/(\d),(\d{3})\b/g, "$1$2");
  const num = String.raw`(?<![\w.\-])(\d+(?:\.\d+)?)\s*`;
  const unit = String.raw`(k(?:\s*(?:Ω|\u2126|ohms?))?|Ω|\u2126|ohms?)(?![a-z0-9])`;
  const second = String.raw`\s*(?:ct|c\.t\.|p-?p|a-?a)?\s*(?::|/|to|→|-)\s*(\d+(?:\.\d+)?)\s*(?:Ω|\u2126|ohms?)?(?![\w.])`;
  const pair = new RegExp(`${num}(?:${unit})?${second}`, "i").exec(t);
  const one = new RegExp(num + unit, "i").exec(t);
  const ohms = (n: string, u?: string) => Number(n) * (/^k/i.test(u ?? "") ? 1000 : 1);
  const ok = (z: number) => z >= 500 && z <= 50e3;
  if (pair) {
    const [z, s] = [ohms(pair[1], pair[2]), Number(pair[3])];
    if (ok(z) && s >= 1 && s <= 32) return { primary: z, secondary: s };
  }
  if (one && ok(ohms(one[1], one[2]))) return { primary: ohms(one[1], one[2]) };
  return {};
}

const NOT_INPUT = /pedal|foot|speaker|spkr|ext|send|return|accessory|outlet|tremolo|vibrato jack|output/i;
const HEATER = /^\s*(?:2\.5|5|6|6\.\d|12\.6|12)\s*V\b|heat|fil/i;

function volts(v: string | undefined): number | null {
  if (!v) return null;
  const m = /([+-]?\s*\d+\.?\d*|[+-]?\.\d+)/.exec(v.replace(/\s/g, ""));
  return m ? parseFloat(m[1]) : null;
}

/** A high-voltage winding's rating: "325-0-325V", "320V-CT-320V" (not a part number like "PT 66079") */
function highVolts(text: string | undefined): number | null {
  const m = /(?<!\d)(\d{3})(?:\s*V\b|\s*-\s*(?:0|CT|\d{3})\b)/i.exec(text ?? "");
  const v = m ? Number(m[1]) : 0;
  return v >= 130 && v <= 700 ? v : null;
}

/** What to call a switch: its panel label, then what it's described as, then its number */
function switchLabel(p: Part): string {
  const value = (p.value ?? "").trim();
  const plain = !value || /^(?:(?:on[\s/-]*off|toggle|slide|rocker|[sd1-4]p[sd1-9]t)\b\s*)*(?:switch)?$/i.test(value);
  return panelLabel(p) || p.label?.trim() || (plain ? "" : value) || p.ref || p.id;
}

/** Trim pots, which are linear */
const BIAS_POT = /\bbias\b|\bpreset\b|\btrim|\bhum\b|\bbalance\b/i;

/** A pot with an extra connection part-way along its track, drawn as a block: "250K, 70K tap", "50K-LT" */
function tappedPot(p: Part): { total: number; tap: number; linear: boolean; top: string; bottom: string; wiper: string; tapPin: string } | null {
  const v = p.value ?? "";
  const pins = p.blockPins ?? [];
  if (p.kind !== "block" || pins.length !== 4 || !(/\btap|-LT\b/i.test(v) || /\bpot\b|\btap|balance/i.test(p.role ?? ""))) return null;
  const find = (re: RegExp) => pins.find((q) => re.test(q.name) || re.test(q.label ?? ""))?.name;
  const tapPin = find(/^tap$|\btap$/i);
  const wiper = find(/^w$|^wiper$/i);
  const bottom = find(/^bot(tom)?$|^ccw$|^b$/i);
  const top = pins.find((q) => ![tapPin, wiper, bottom].includes(q.name))?.name;
  const total = parseOhms(v.split(",")[0].replace(/-LT.*/i, ""))?.ohms;
  if (!tapPin || !wiper || !bottom || !top || !total) return null;
  const at = parseOhms(/([\d.]+\s*K)\s*tap/i.exec(v)?.[1] ?? "")?.ohms;
  return { total, tap: at && at < total ? at : total / 2, linear: /-LT?\b|linear/i.test(`${v} ${p.role}`) || BIAS_POT.test(`${p.panel} ${p.role}`), top, bottom, wiper, tapPin };
}

/** "2 × 6V6GT (push-pull…)" → its model and how many, or null if it doesn't say */
export function stockPowerTubes(text: string | undefined): { tube: string; count: number } | null {
  const m = /(?:(\d+)\s*[×x]\s*)?([0-9A-Z]{3,}\b.*)/i.exec(text ?? "");
  if (!m) return null;
  const { name, known } = tubeModel("pentode", m[2]);
  return known ? { tube: name, count: Number(m[1] ?? 1) } : null;
}

/** Knob 0–10 → fraction of the track between ccw and the wiper. */
function taper(pos: number, kind: "A" | "L" | "RA"): number {
  const x = Math.min(1, Math.max(0, pos / 10));
  if (kind === "RA") return 1 - taper(10 - x * 10, "A");
  return kind === "L" ? x : (Math.pow(81, x) - 1) / 80;
}

/**
 * `flipOutput` reverses the output transformer's secondary. A schematic doesn't say
 * which way the windings are phased, so with negative feedback from the speaker the
 * renderer tries both and keeps the one where the feedback is negative.
 */
export function buildCircuit(s: Schematic, settings: SimSettings = {}, flipOutput = false): SimCircuit {
  const warnings: string[] = [];
  const { netOfPin } = computeNets(s);
  const parts = s.parts;
  const byId = new Map(parts.map((p) => [p.id, p]));
  const netOf = (p: Part, pin: string) => netOfPin.get(`${p.id}.${pin}`) ?? `${p.id}.${pin}`;
  const pinsOfNet = new Map<string, { part: Part; pin: string }[]>();
  for (const [ref, net] of netOfPin) {
    const [id, pin] = splitRef(ref);
    const part = byId.get(id);
    if (!part) continue;
    if (!pinsOfNet.has(net)) pinsOfNet.set(net, []);
    pinsOfNet.get(net)!.push({ part, pin });
  }
  const groundNet = parts.find((p) => p.kind === "ground") ? netOf(parts.find((p) => p.kind === "ground")!, "g") : null;
  const isGround = (net: string) => net === groundNet;

  /* ---------- Node names ---------- */
  const nodeOfNet = new Map<string, string>();
  let nn = 0;
  const node = (net: string) => {
    if (isGround(net)) return "0";
    if (!nodeOfNet.has(net)) nodeOfNet.set(net, `n${++nn}`);
    return nodeOfNet.get(net)!;
  };
  let xn = 0;
  const internal = () => `x${++xn}`;

  /* ---------- Printed voltages ---------- */
  const netVolts = new Map<string, number>();
  const allVolts: number[] = [];
  for (const p of parts) {
    for (const [pin, v] of Object.entries(p.voltages ?? {})) {
      const n = volts(v);
      if (n === null) continue;
      allVolts.push(n);
      const net = pin === "net" ? netOf(p, pinNames(p)[0]) : netOf(p, pin);
      if (!netVolts.has(net)) netVolts.set(net, n);
    }
  }

  /* ---------- Transformers ---------- */
  const plateNets = new Set<string>();
  // Not ground: an unused half with its plate grounded would make a transformer's grounded tap look driven.
  for (const p of parts) if ((p.kind === "triode" || p.kind === "pentode") && !isGround(netOf(p, "P"))) plateNets.add(netOf(p, "P"));
  const powerPlates = new Set(parts.filter((p) => p.kind === "pentode").map((p) => netOf(p, "P")));
  // Some amps have a small resistor between each plate and the transformer
  const behindResistor = new Map<string, string>();
  for (const p of parts) {
    if (p.kind !== "resistor" || (parseOhms(p.value ?? "")?.ohms ?? Infinity) > 1000) continue;
    for (const [a, b] of [["1", "2"], ["2", "1"]].map((x) => x.map((pin) => netOf(p, pin))))
      if (powerPlates.has(a) && !plateNets.has(b) && !isGround(b) && (pinsOfNet.get(b) ?? []).some((x) => x.part.kind === "ot" || x.part.kind === "xfmr")) behindResistor.set(b, a);
  }
  for (const net of behindResistor.keys()) powerPlates.add(net);
  const outputGrids = new Set(parts.filter((p) => p.kind === "pentode").map((p) => netOf(p, "G1")));
  const screenNets = new Set(parts.filter((p) => p.kind === "pentode").map((p) => netOf(p, "G2")));
  const gridNets = new Set(parts.flatMap((p) => (p.kind === "triode" ? [netOf(p, "G")] : p.kind === "pentode" ? [netOf(p, "G1")] : [])));
  // Through their stopper resistors too
  for (const p of parts)
    if (p.kind === "resistor" && (parseOhms(p.value ?? "")?.ohms ?? Infinity) <= 10e3)
      for (const [a, b] of [["1", "2"], ["2", "1"]].map((x) => x.map((pin) => netOf(p, pin)))) if (outputGrids.has(a) && !isGround(b)) gridNets.add(b);
  // A driver transformer can also reach them through coupling capacitors
  const coupledGrids = new Set(gridNets);
  for (const p of parts) if (p.kind === "capacitor") for (const [a, b] of [["1", "2"], ["2", "1"]].map((x) => x.map((pin) => netOf(p, pin)))) if (gridNets.has(a) && !isGround(b)) coupledGrids.add(b);
  const speakerNets = new Set<string>();
  for (const p of parts) if (p.kind === "speaker") for (const pin of pinNames(p)) speakerNets.add(netOf(p, pin));
  const jackTipNets = new Set<string>();
  for (const p of parts) if (p.kind === "jack" || p.kind === "jacksw") jackTipNets.add(netOf(p, "T"));

  type Wdg = { pins: string[]; label?: string };
  const windingsOf = (p: Part): Wdg[] => {
    if (p.kind === "ot") return [{ pins: ["P", "BP"], label: "Primary" }, { pins: ["S1", "S2"], label: "Secondary" }];
    if (p.kind === "pt")
      return [
        { pins: ["L", "N"], label: "Primary" },
        { pins: ["HV1", "HVCT", "HV2"], label: p.value },
        { pins: ["R1", "R2"], label: "5V" },
        { pins: ["H1", "H2"], label: "6.3V" },
      ];
    if (p.kind === "xfmr") return (p.windings?.length ? p.windings : [{ side: "L" as const, pins: ["1", "2"] }, { side: "R" as const, pins: ["3", "4"] }]).map((w) => ({ pins: w.pins, label: w.label }));
    return [];
  };
  /* Where a speaker plugs in: its symbol, a jack or a connector marked for it */
  const speakerSide = new Set(speakerNets);
  for (const p of parts) {
    if ((p.kind === "jack" || p.kind === "jacksw") && /speaker|spkr|output/i.test(`${p.value} ${p.role}`)) speakerSide.add(netOf(p, "T"));
    if (p.kind === "block" && /speaker|spkr/i.test(p.value ?? "")) for (const pin of pinNames(p)) speakerSide.add(netOf(p, pin));
  }
  if (groundNet) speakerSide.delete(groundNet);
  /**
   * What chooses between a winding's taps, or offers them: a selector switch, a selector drawn
   * as a block, or a connector with a terminal for each. `out` is the net it feeds, if it does.
   */
  const selectorsOf = (p: Part, w: Wdg) => {
    const taps = new Set(w.pins.map((pin) => netOf(p, pin)).filter((n) => !isGround(n)));
    return parts.flatMap((q) => {
      if (q.id === p.id || !["block", "spdt", "mswitch"].includes(q.kind)) return [];
      return (q.kind === "spdt" ? [["C", "A", "B"]] : q.kind === "block" ? [pinNames(q)] : pinGroups(q)).flatMap((group) => {
        const on = group.filter((pin) => taps.has(netOf(q, pin)));
        if (new Set(on.map((pin) => netOf(q, pin))).size < 2) return [];
        const out = q.kind === "block" ? group.find((pin) => !on.includes(pin) && speakerSide.has(netOf(q, pin))) : group[0];
        if (q.kind === "block" ? !out && !/speaker|spkr|imped|o\/p|\u03a9|output/i.test(`${q.value}`) : on.includes(group[0]) || !speakerSide.has(netOf(q, group[0]))) return [];
        return [{ part: q, taps: on, out }];
      });
    });
  };
  const describe = (p: Part) => `${p.ref ?? ""} ${p.value ?? ""} ${p.role ?? ""}`;
  /** Drives the reverb springs, which often plug in at a jack like a speaker's, or the output tubes */
  const isDriver = (p: Part) => /driver trans|phase.splitting|reverb|springs?\b|\btank\b/i.test(describe(p)) && !/output trans/i.test(describe(p));
  const touches = (w: Wdg, p: Part, set: Set<string>) => w.pins.some((pin) => set.has(netOf(p, pin)));

  const ots: { part: Part; primary: Wdg; secondaries: Wdg[] }[] = [];
  const pts: { part: Part; primary: Wdg; rest: Wdg[] }[] = [];
  /** Others with a tube driving them: reverb drivers, and transformers into the next stage's grids */
  const auxXf: { part: Part; primary: Wdg; grids: Wdg[] }[] = [];
  for (const p of parts) {
    if (p.kind !== "ot" && p.kind !== "pt" && p.kind !== "xfmr") continue;
    const ws = windingsOf(p);
    if (p.kind === "pt") {
      pts.push({ part: p, primary: ws[0], rest: ws.slice(1) });
      continue;
    }
    // A power tube's plate if there is one, else any tube's
    const pri = ws.find((w) => touches(w, p, powerPlates)) ?? ws.find((w) => touches(w, p, plateNets));
    const live = (w: Wdg, set: Set<string>) => w.pins.some((pin) => set.has(netOf(p, pin)) && !isGround(netOf(p, pin)));
    if (p.kind === "ot" || pri) {
      const primary = pri ?? ws[0];
      const others = ws.filter((w) => w !== primary);
      const drivesSpeaker = () =>
        others.some((w) => live(w, speakerNets) || live(w, jackTipNets)) || (touches(primary, p, powerPlates) && !others.some((w) => live(w, gridNets)) && (/output/i.test(describe(p)) || others.some((w) => selectorsOf(p, w).length > 0)));
      if (p.kind === "ot" || (!isDriver(p) && drivesSpeaker())) ots.push({ part: p, primary, secondaries: others });
      else auxXf.push({ part: p, primary, grids: others.filter((w) => live(w, /driver.{0,30}trans|phase.splitting/i.test(describe(p)) && !/reverb|springs?\b/i.test(describe(p)) ? coupledGrids : gridNets)) });
    } else {
      const primary = ws.find((w) => /primary|\b1[0-2]\dV|\b2[0-4]\dV/i.test(w.label ?? "")) ?? ws[0];
      pts.push({ part: p, primary, rest: ws.filter((w) => w !== primary) });
    }
  }

  /** A power transformer of which the drawing only gives the leads */
  const isTransformerBlock = (p: Part) => p.kind === "block" && /(mains|power) trans/i.test(p.value ?? "");

  const tubesOnPlates = (nets: string[]) => parts.filter((t) => t.kind === "pentode" && nets.some((n) => n === netOf(t, "P") || behindResistor.get(n) === netOf(t, "P")));
  const tubeOf = (t: Part) => ({ model: tubeModel("pentode", t.value).model as PentodeModel });

  /* ---------- Mains side ---------- */
  const mains = new Set<string>();
  for (const t of pts) for (const pin of t.primary.pins) mains.add(netOf(t.part, pin));
  for (const p of parts) {
    if (p.kind === "acin" || (p.kind === "block" && !isTransformerBlock(p) && MAINS_BLOCK.test(`${p.value ?? ""} ${p.ref ?? ""}`)))
      for (const pin of pinNames(p)) mains.add(netOf(p, pin));
  }
  if (groundNet) mains.delete(groundNet);
  for (let changed = true; changed; ) {
    changed = false;
    for (const p of parts) {
      if (!["fuse", "switch", "spdt", "mswitch", "lamp"].includes(p.kind)) continue;
      for (const group of pinGroups(p)) {
        const nets = group.map((pin) => netOf(p, pin));
        if (!nets.some((n) => mains.has(n))) continue;
        for (const n of nets)
          if (!mains.has(n) && !isGround(n)) {
            mains.add(n);
            changed = true;
          }
      }
    }
  }
  const removed = new Set<string>();
  // One pole of a switch can be the power switch while another does something else
  const onMains = (p: Part, pins: string[]) => pins.some((pin) => mains.has(netOf(p, pin)));
  for (const p of parts) if (pinGroups(p).every((g) => onMains(p, g))) removed.add(p.id);

  /* ---------- Supplies ---------- */
  const heaterNets = new Set<string>();
  const secNets = new Set<string>();
  let hvRms: number | null = null;
  /** The AC voltage marked for each winding, by net */
  const rmsOf = new Map<string, number>();
  for (const t of pts) {
    removed.add(t.part.id);
    for (const w of t.rest) {
      const nets = w.pins.map((pin) => netOf(t.part, pin)).filter((n) => !isGround(n));
      if (HEATER.test(w.label ?? "")) nets.forEach((n) => heaterNets.add(n));
      else {
        nets.forEach((n) => secNets.add(n));
        const v = highVolts(w.label) ?? highVolts(t.part.value);
        if (v) hvRms = Math.max(hvRms ?? 0, v);
        const own = volts(/^\s*(\d+(?:\.\d+)?)\s*V\b/i.exec(w.label ?? "")?.[1]);
        if (own) nets.forEach((n) => rmsOf.set(n, own));
      }
    }
  }
  for (const p of parts) {
    if (!isTransformerBlock(p)) continue;
    removed.add(p.id);
    for (const pin of pinNames(p)) {
      const v = volts(p.blockPins?.find((b) => b.name === pin)?.label);
      if (!v || v < 15 || isGround(netOf(p, pin))) continue;
      secNets.add(netOf(p, pin));
      rmsOf.set(netOf(p, pin), v);
      if (v >= 130) hvRms = Math.max(hvRms ?? 0, v);
    }
  }
  // A standby switch or fuse can come before the rectifier. (One on the center tap picks half voltage: not that.)
  const centers = new Set(pts.flatMap((t) => t.rest.flatMap((w) => (w.pins.length % 2 ? [netOf(t.part, w.pins[(w.pins.length - 1) / 2])] : []))));
  const beforeRectifier = (n: string) => secNets.has(n) && !centers.has(n);
  for (let changed = true; changed; ) {
    changed = false;
    for (const p of parts) {
      if (!["fuse", "switch", "spdt", "mswitch"].includes(p.kind) || removed.has(p.id)) continue;
      const poles = pinGroups(p).map((g) => g.map((pin) => netOf(p, pin)));
      for (const nets of poles)
        if (nets.some(beforeRectifier))
          for (const n of nets)
            if (!secNets.has(n) && !isGround(n)) {
              secNets.add(n);
              changed = true;
            }
      if (poles.every((nets) => nets.some(beforeRectifier))) removed.add(p.id);
    }
  }
  const windingNets = new Set(secNets);
  // The rectifier's output: what hangs on it is the B+ supply, even if it's all resistors and capacitors
  const rectified = (net: string) => parts.some((d) => d.kind === "diode" && netOf(d, "k") === net && secNets.has(netOf(d, "a")));
  // Filter caps stacked in series, with the winding on the middle: half the B+, which often feeds the screens or the preamp
  const middles = new Set([...secNets].filter((n) => ["+", "-"].every((pin) => (pinsOfNet.get(n) ?? []).some((x) => x.part.kind === "ecap" && x.pin === pin))));
  // Bias supplies often feed their rectifier through a resistor or capacitor from the
  // winding: count those nets as part of the winding's AC side too.
  const passive = (p: Part) => p.kind === "resistor" || p.kind === "capacitor" || p.kind === "ecap";
  const onlyPassive = (net: string) => (pinsOfNet.get(net) ?? []).every((x) => passive(x.part) || x.part.kind === "diode" || x.part.kind === "junction" || x.part.kind === "netlabel");
  // Or it comes off the winding through capacitors, with a diode holding the far end below ground
  const clamped = new Set<string>();
  for (const d of parts) {
    if (d.kind !== "diode" || !isGround(netOf(d, "k")) || secNets.has(netOf(d, "a"))) continue;
    const seen = new Set([netOf(d, "a")]);
    for (const n of seen)
      for (const { part: q } of pinsOfNet.get(n) ?? []) if (q.kind === "capacitor" || q.kind === "ecap") for (const pin of pinNames(q)) if (!isGround(netOf(q, pin))) seen.add(netOf(q, pin));
    if ([...seen].some((n) => windingNets.has(n))) {
      clamped.add(netOf(d, "a"));
      removed.add(d.id);
    }
  }
  for (let changed = true; changed; ) {
    changed = false;
    for (const p of parts) {
      if (!passive(p)) continue;
      const nets = pinNames(p).map((pin) => netOf(p, pin));
      const [a, b] = nets;
      for (const [x, y] of [[a, b], [b, a]] as const)
        if (secNets.has(x) && !middles.has(x) && !secNets.has(y) && !isGround(y) && !clamped.has(x) && !clamped.has(y) && !rectified(y) && onlyPassive(y)) {
          secNets.add(y);
          removed.add(p.id);
          changed = true;
        }
    }
  }
  const supplies: SupplyDef[] = [];
  /* Output tubes with fixed bias, and the usual B+ for them */
  const outputTubes = ots.flatMap((o) => tubesOnPlates(o.primary.pins.map((pin) => netOf(o.part, pin))));
  const lowToGround = (net: string) =>
    isGround(net) || (pinsOfNet.get(net) ?? []).some((x) => x.part.kind === "resistor" && (parseOhms(x.part.value ?? "")?.ohms ?? Infinity) <= 15 && isGround(netOf(x.part, x.pin === "1" ? "2" : "1")));
  const fixedBias = outputTubes.filter((t) => lowToGround(netOf(t, "K")));
  const usualVolts = fixedBias[0] ? ({ EL34: 460, "6L6": 440, "6550": 550, "6V6": 400 }[tubeModel("pentode", fixedBias[0].value).name] ?? 350) : 350;
  const maxV = allVolts.length ? Math.max(...allVolts) : null;
  const minV = allVolts.length ? Math.min(...allVolts) : null;
  const addSupply = (net: string, sign: 1 | -1, rs: number, drop: number, feed = 0, rms = hvRms, unknown = false) => {
    if (isGround(net) || supplies.some((x) => x.node === node(net))) return;
    const printed = netVolts.get(net);
    let target: number | undefined;
    let v: number;
    if (sign > 0) {
      // Printed voltages far below what the winding gives are from the preamp
      target = printed && printed > 0 ? printed : maxV && maxV > 50 && maxV > 0.4 * (hvRms ?? 0) ? maxV * 1.03 : undefined;
      v = target ?? (hvRms ? hvRms * 1.41 - drop : usualVolts);
      if (!target) warnings.push(`No B+ voltage printed at the rectifier output; using ${Math.round(v)}V.`);
    } else {
      target = printed && printed < 0 ? printed : undefined;
      if (!target && !(minV && minV < -5) && rms && feed >= 1000) {
        // Half-wave rectified through a resistor into a filter cap. While the bias is small
        // next to the winding's peak, that behaves like 2·Vpeak/π behind twice the resistor.
        supplies.push({ name: `VS${supplies.length + 1}`, node: node(net), rs: 2 * feed, volts: (-2 * rms * Math.SQRT2) / Math.PI });
        return;
      }
      v = target ?? (minV && minV < -5 ? minV * 1.2 : -50);
      if (!target && (unknown || !(minV && minV < -5)) && fixedBias.length) {
        const idle = fixedBias.map((t) => ({ grid: node(netOf(t, "G1")), plate: node(netOf(t, "P")), screen: node(netOf(t, "G2")), tube: t.value ?? "", ...tubeOf(t) }));
        supplies.push({ name: `VS${supplies.length + 1}`, node: node(net), rs, volts: v, idle });
        warnings.push("No bias voltage printed: set for a normal idle current.");
        return;
      }
      if (!printed) warnings.push(`No bias voltage printed at the bias supply; using ${Math.round(v)}V.`);
    }
    supplies.push({ name: `VS${supplies.length + 1}`, node: node(net), rs, target: sign > 0 ? target : undefined, volts: v });
  };
  for (const p of parts) {
    const v = p.value ?? "";
    const [rs, drop] = /5Y3|(?<!EZ)80\b/i.test(v) ? [300, 50] : /5U4|5R4/i.test(v) ? [220, 45] : /GZ34|5AR4|83\b|5V4/i.test(v) ? [160, 20] : [250, 40];
    if (p.kind === "block" && pinNames(p).filter((pin) => secNets.has(netOf(p, pin))).length >= 2) {
      // A rectifier drawn as a block: a tube, its silicon replacement or a bridge
      const tube = /^\s*(EZ[89][01]|6CA4|6X4|6X5|6V4|GZ3\d|5AR4|5Y3|5U4|5V4|5R4|WCA?\d)/i.test(v);
      const out = pinNames(p).find((pin) => /^(K|P|\+|POS)$/i.test(pin) && !secNets.has(netOf(p, pin)) && !heaterNets.has(netOf(p, pin)));
      if (out && (tube || /bridge|rectif|^\s*(DB|BR|KBPC|W0|10DB)/i.test(`${v} ${p.role}`))) {
        removed.add(p.id);
        addSupply(netOf(p, out), 1, tube ? rs : 120, tube ? drop : 2);
      }
    } else if (p.kind === "rectifier") {
      removed.add(p.id);
      // B+ comes off one filament pin; both also go to the 5V winding.
      const others = (net: string) => (pinsOfNet.get(net) ?? []).filter((x) => x.part.id !== p.id && !pts.some((t) => t.part.id === x.part.id)).length;
      const out = p.cathode ? netOf(p, "K") : ["F1", "F2"].map((pin) => netOf(p, pin)).sort((a, b) => others(b) - others(a))[0];
      addSupply(out, 1, rs, drop);
    } else if (p.kind === "diode") {
      const a = netOf(p, "a");
      const k = netOf(p, "k");
      if (heaterNets.has(a) || heaterNets.has(k)) removed.add(p.id);
      else if (secNets.has(a) && !secNets.has(k)) {
        removed.add(p.id);
        addSupply(k, 1, 120, 2);
      } else if (secNets.has(k) && !secNets.has(a)) {
        removed.add(p.id);
        // A resistor between the winding and the diode sets how much bias there is
        const feed = parts.find((q) => q.kind === "resistor" && [["1", "2"], ["2", "1"]].some(([x, y]) => netOf(q, x) === k && netOf(q, y) !== k && windingNets.has(netOf(q, y))));
        const from = feed && ["1", "2"].map((x) => netOf(feed, x)).find((n) => n !== k);
        addSupply(a, -1, 1000, 0, feed ? (parseOhms(feed.value ?? "")?.ohms ?? 0) : 0, rmsOf.get(from ?? k) ?? hvRms);
      }
      else if (secNets.has(a) && secNets.has(k)) removed.add(p.id);
    }
  }
  for (const n of clamped) addSupply(n, -1, 5000, 0, 0, null, true);
  for (const n of middles) {
    const stack = (pinsOfNet.get(n) ?? []).filter((x) => x.part.kind === "ecap");
    const top = stack.filter((x) => x.pin === "-").map((x) => node(netOf(x.part, "+")));
    const main = supplies.find((x) => x.volts > 0 && top.includes(x.node));
    const feeds = (pinsOfNet.get(n) ?? []).some(({ part: q, pin }) => {
      if (removed.has(q.id) || ["ecap", "diode", "xfmr", "pt", "junction", "netlabel"].includes(q.kind)) return false;
      if (q.kind !== "resistor") return true;
      const other = netOf(q, pin === "1" ? "2" : "1"); // not the resistors that share the voltage between the caps
      return !isGround(other) && !top.includes(node(other));
    });
    if (!main || !feeds) continue;
    const printed = netVolts.get(n);
    const v = printed && printed > 0 ? printed : (main.target ?? main.volts) / 2;
    supplies.push({ name: `VS${supplies.length + 1}`, node: node(n), rs: 60, target: v, volts: v });
  }
  if (!supplies.some((x) => x.volts > 0)) warnings.push("Couldn't find the rectifier: the circuit has no B+ supply.");

  /* ---------- Output ---------- */
  const otSecNets = new Set<string>();
  for (const o of ots) for (const w of o.secondaries) for (const pin of w.pins) otSecNets.add(netOf(o.part, pin));
  const isOutputJack = (p: Part) => (p.kind === "jack" || p.kind === "jacksw") && (otSecNets.has(netOf(p, "T")) || speakerNets.has(netOf(p, "T")) || /speaker|spkr/i.test(`${p.value} ${p.role}`));

  /* ---------- Input ---------- */
  const inputJacks = parts.filter((p) => (p.kind === "jack" || p.kind === "jacksw") && !removed.has(p.id) && !isOutputJack(p) && !NOT_INPUT.test(`${p.value ?? ""} ${panelLabel(p) ?? ""}`));
  const plainJackLabel = (p: Part) => panelLabel(p) || p.value || p.ref || p.id;
  const jackLabel = (p: Part) => {
    const l = plainJackLabel(p);
    return p.ref && p.ref !== l && inputJacks.filter((q) => plainJackLabel(q) === l).length > 1 ? `${l} (${p.ref})` : l;
  };
  const inputs = inputJacks.map((p) => ({ id: p.id, label: jackLabel(p) }));
  const preferred = inputJacks.find((p) => p.id === settings.input) ?? inputJacks.find((p) => /\b(1|i|hi|high)\b/i.test(plainJackLabel(p))) ?? inputJacks[0];
  if (!preferred) throw new Error("This schematic has no input jack to plug into.");

  /* ---------- Elements ---------- */
  const elements: Element[] = [];
  const controls: SimControl[] = [];
  const used = new Map<string, string>();
  let en = 0;
  const name = (prefix: string, p: Part) => {
    const base = `${prefix}${(p.ref || p.id).replace(/[^A-Za-z0-9_]/g, "_")}`;
    const n = used.has(base) ? `${base}_${++en}` : base;
    used.set(n, p.id);
    return n;
  };
  const R = (n: string, a: string, b: string, v: number) => elements.push({ t: "R", name: n, a, b, v });
  const C = (n: string, a: string, b: string, v: number) => elements.push({ t: "C", name: n, a, b, v });
  const L = (n: string, a: string, b: string, v: number) => elements.push({ t: "L", name: n, a, b, v });
  const pn = (p: Part, pin: string) => node(netOf(p, pin));
  let output: SimCircuit["output"] | null = null;
  let transformer: SimCircuit["transformer"] = null;


  /* Speakers. What's drawn says where they connect; `cab` says what they are. */
  const cab = settings.cab ?? DEFAULT_CAB;
  const drawnSpeakers = parts.filter((p) => p.kind === "speaker" && !removed.has(p.id));
  const drawnOhms = (p: Part) => {
    const m = /(\d+(?:\.\d+)?)\s*(?:\u03a9|\u2126|ohms?)/i.exec(`${p.value ?? ""} ${p.role ?? ""}`) ?? /^\s*(\d+(?:\.\d+)?)\s*$/.exec(p.value ?? "");
    return m && Number(m[1]) >= 1 && Number(m[1]) <= 64 ? Number(m[1]) : undefined;
  };
  // Usually they all sit across the same two nets, and make one load
  const together = new Set(drawnSpeakers.map((p) => [netOf(p, "+"), netOf(p, "-")].sort().join("|"))).size <= 1;
  const drawnLoad = together && drawnSpeakers.length && drawnSpeakers.every(drawnOhms) ? 1 / drawnSpeakers.reduce((sum, p) => sum + 1 / drawnOhms(p)!, 0) : undefined;
  const secondary = (o: (typeof ots)[number]) => {
    const written = [o.part.value, o.part.rating, o.primary.label].map((x) => writtenImpedance(x ?? "")).find((x) => x.primary) ?? {};
    const label = volts(/(\d+\.?\d*)\s*(\u03a9|\u2126|ohm)/i.exec(o.secondaries.map((w) => w.label ?? "").join(" "))?.[0]);
    return { written, label, ohms: (o.secondaries.length === 1 ? written.secondary : undefined) ?? label ?? drawnLoad ?? 8 };
  };

  /* The winding the speaker is on, what its taps are for, and the one in use */
  const tapsOf = (o: (typeof ots)[number]) => {
    const p = o.part;
    const reaches = (w: Wdg) => w.pins.some((pin) => !isGround(netOf(p, pin)) && speakerSide.has(netOf(p, pin)));
    const w = o.secondaries.find(reaches) ?? o.secondaries.find((x) => selectorsOf(p, x).length) ?? o.secondaries[0];
    if (!w) return null;
    const selectors = selectorsOf(p, w);
    const powerTubes = tubesOnPlates(o.primary.pins.map((pin) => netOf(p, pin)));
    const ohms = tapOhms(p, w, {
      isGround: (pin) => isGround(netOf(p, pin)),
      names: (pin) => selectors.flatMap((x) => x.taps.filter((t) => netOf(x.part, t) === netOf(p, pin)).flatMap((t) => [t, x.part.blockPins?.find((b) => b.name === t)?.label])),
      tubes: powerTubes.map((t) => t.value ?? ""),
      watts: 25 * Math.max(1, powerTubes.length),
    });
    if (!ohms) return { w, ohms, selectors, tap: w.pins[0], com: w.pins[w.pins.length - 1], load: undefined };
    const live = w.pins.filter((_, i) => ohms[i] > 0);
    const wired = live.filter((pin) => speakerNets.has(netOf(p, pin)));
    const jacked = live.filter((pin) => speakerSide.has(netOf(p, pin)) || jackTipNets.has(netOf(p, pin)));
    const chosen = live.filter((pin) => selectors.some((x) => x.taps.some((t) => netOf(x.part, t) === netOf(p, pin))));
    // With a choice, the one for an 8Ω cabinet, or nearest to it
    const off = (pin: string) => Math.abs(Math.log(ohms[w.pins.indexOf(pin)] / 8));
    const tap = [...[wired, jacked, chosen, live].find((x) => x.length)!].sort((a, b) => off(a) - off(b))[0];
    return { w, ohms, selectors, tap, com: w.pins[ohms.indexOf(0)], load: ohms[w.pins.indexOf(tap)] };
  };
  const speakerTaps = new Map(ots.map((o) => [o.part.id, tapsOf(o)]));
  const loadOhms = drawnLoad ?? (ots[0] ? (speakerTaps.get(ots[0].part.id)?.load ?? secondary(ots[0]).ohms) : 8);
  /* An impedance selector goes with the cabinet plugged in, so it isn't a control: it's left on the tap in use */
  const selectorIds = new Set<string>();
  for (const o of ots) {
    const x = speakerTaps.get(o.part.id);
    if (!x?.ohms) continue;
    for (const sel of x.selectors) {
      const pin = sel.taps.find((t) => netOf(sel.part, t) === netOf(o.part, x.tap));
      if (sel.part.kind !== "block" && pinGroups(sel.part).length > 1) continue; // other poles do other things
      selectorIds.add(sel.part.id);
      if (sel.out && pin) R(name("RSEL", sel.part), pn(sel.part, sel.out), pn(sel.part, pin), 0.01);
    }
  }
  /** Speakers across a and b, making a nominal load of `ohms` between them */
  const speakers = (tag: string, a: string, b: string, ohms: number, c: Cab) =>
    groups(c).forEach((g, i) => {
      const z = speakerLoad(g, ohms / g.share);
      const t = `${tag}${i ? `_${i + 1}` : ""}`;
      const [m1, m2, m3] = [internal(), internal(), internal()];
      R(`R${t}`, a, m1, z.re);
      L(`L${t}`, m1, m2, z.le1);
      L(`L${t}e`, m2, m3, z.le2);
      R(`R${t}e`, m2, m3, z.r2);
      R(`R${t}m`, m3, b, z.res);
      L(`L${t}m`, m3, b, z.les);
      C(`C${t}m`, m3, b, z.ces);
      if (z.port) {
        const [p1, p2] = [internal(), internal()];
        L(`L${t}p`, m3, p1, z.port.l);
        R(`R${t}p`, p1, p2, z.port.r);
        C(`C${t}p`, p2, b, z.port.c);
      }
    });

  /* Symbols linked as one part have one control: the first that can be set stands for them all. */
  /** A relay contact that shorts a channel's signal to ground at rest, which is the channel being off */
  const mutingRelay = (p: Part) => (p.kind === "spdt" ? isGround(netOf(p, "C")) : p.kind === "mswitch" && switchShape(p).poles === 1 && switchShape(p).throws === 2 && isGround(netOf(p, "A"))) && /relay/i.test(`${p.value} ${p.role}`) && /channel/i.test(p.role ?? "");
  /** Switches that silence the amp start the other way */
  const startsOff = (p: Part) => mutingRelay(p) || ((p.kind === "switch" || oneWay(p)) && /\bmute\b/i.test(`${p.value} ${p.panel ?? ""}`));
  const settable = (p: Part) =>
    mutingRelay(p) ||
    // With several positions, even a standby switch has to be: nothing says which one plays
    (p.kind === "mswitch" && switchPositions(p)[0].to !== null) || !/power|standby|ground|polarity/i.test(`${p.value} ${p.role} ${p.panel ?? ""}`);
  const faceOf = (p: Part): Part => {
    const mates = linkedParts(p, parts).filter((q) => q.id === p.id || !removed.has(q.id));
    return mates.find((q) => q.kind === "pot" || settable(q)) ?? mates[0];
  };
  /** The panel name of any of them */
  const linkedLabel = (p: Part) => linkedParts(p, parts).map((q) => panelLabel(q)).find(Boolean);

  /**
   * An extra contact on a jack, drawn as a switch ("J1b", "J2 contact"): it follows the plug, so
   * it isn't a control. True when closed; null for any other switch.
   */
  const oneWay = (p: Part) => p.kind === "mswitch" && switchShape(p).poles === 1 && switchShape(p).throws === 1;
  const jackContact = (p: Part): boolean | null => {
    const jack = /^(J[A-Z]*\d+)\s*(?:[a-z]|contact)$/.exec(p.ref ?? "")?.[1];
    const j = (p.kind === "switch" || oneWay(p)) && jack ? parts.find((q) => q.ref === jack && q.id !== p.id) : undefined;
    if (!j || !/contact|plug/i.test(`${p.ref} ${p.value} ${p.role}`)) return null;
    const plugged = j.id === preferred.id || isOutputJack(j);
    return /closes w/i.test(`${p.value} ${p.role}`) ? plugged : !plugged;
  };
  /** A rotary or standby switch drawn as a block, with a common and its positions */
  const blockSwitch = (p: Part) => {
    if (p.kind !== "block" || !/switch|\bpositions?\b|\bpole\b/i.test(`${p.value} ${p.role}`) || /foot|jack|contact|relay/i.test(p.value ?? "") || /foot|\bjack\b|relay/i.test(p.role ?? "")) return null;
    const pins = pinNames(p);
    const common = pins.find((pin) => /^(C|COM|OUT)$/i.test(pin));
    const wired = pins.filter((pin) => pin !== common && (pinsOfNet.get(netOf(p, pin)) ?? []).length > 1);
    if (!common || wired.length < 2) return null;
    if (/standby/i.test(`${p.value}`)) {
      // The one that feeds the amp, not the one that drains the caps
      const busiest = [...wired].sort((a, b) => (pinsOfNet.get(netOf(p, b)) ?? []).length - (pinsOfNet.get(netOf(p, a)) ?? []).length)[0];
      return { common, wired: [busiest] };
    }
    return { common, wired: wired.every((pin) => /\d+$/.test(pin)) ? wired.sort((a, b) => Number(/\d+$/.exec(a)![0]) - Number(/\d+$/.exec(b)![0])) : wired };
  };

  for (const p of parts) {
    if (removed.has(p.id) || selectorIds.has(p.id)) continue;
    const contact = jackContact(p);
    if (contact !== null) {
      if (contact) R(name("RS", p), pn(p, ownPin(p.kind, "A")), pn(p, ownPin(p.kind, "A1")), 0.01);
      continue;
    }
    // A stereo or effects jack drawn as a block, at rest: its contact touches the tip, or the ring if that's what it says
    if (p.kind === "block" && /nothing plugged in/i.test(p.role ?? "") && ["T", "SW"].every((pin) => pinNames(p).includes(pin))) {
      const tied = (pin: string) => pinNames(p).includes(pin) && netOf(p, pin) === netOf(p, "SW");
      const rests = tied("R") ? "T" : tied("T") ? "R" : pinNames(p).includes("R") && /contact (joins|grounds|connects) the ring/i.test(p.role ?? "") ? "R" : "T";
      R(name("RJ", p), pn(p, rests), pn(p, "SW"), 0.01);
      continue;
    }
    // An optocoupler's cell in line with a channel: lit, so the channel is on. (Ones to ground mute it, and stay dark.)
    if (p.kind === "block" && pinNames(p).length === 2 && /light-dependent|\bLDR\b/i.test(p.role ?? "") && /in series with/i.test(p.role ?? "")) {
      const [a, b] = pinNames(p);
      R(name("RLDR", p), pn(p, a), pn(p, b), 1000);
      continue;
    }
    const rotary = blockSwitch(p);
    if (rotary) {
      const { common, wired } = rotary;
      const label = (pin: string) => p.blockPins?.find((b) => b.name === pin)?.label || pin;
      if (wired.length > 1) controls.push({ id: p.id, kind: "select", label: panelLabel(p) || p.value || p.ref || "Switch", value: 0, options: wired.map(label) });
      const set = settings.switches?.[p.id];
      const at = typeof set === "number" ? Math.min(wired.length - 1, Math.max(0, Math.round(set))) : 0;
      R(name("RS", p), pn(p, common), pn(p, wired[at]), 0.01);
      continue;
    }
    const label = panelLabel(p) || p.ref || p.id;
    switch (p.kind) {
      case "resistor": {
        // An inrush limiter has only a few ohms once it's warm
        if (/thermistor|inrush|\bNTC\b|\bWTH/i.test(`${p.ref} ${p.value} ${p.role}`)) {
          R(name("R", p), pn(p, "1"), pn(p, "2"), 5);
          break;
        }
        const r = parseOhms(p.value ?? "");
        // Without a value, go by where it is: a stopper on an output tube's screen or grid, else a typical 100K
        const at = [netOf(p, "1"), netOf(p, "2")];
        const usual = at.some((n) => screenNets.has(n)) ? 1000 : at.some((n) => outputGrids.has(n)) && !at.some(isGround) ? 5600 : 100e3;
        if (!r) warnings.push(`${p.ref ?? p.id}: couldn't read "${p.value ?? ""}", using ${usual >= 1000 ? `${usual / 1000}K` : usual}.`);
        R(name("R", p), pn(p, "1"), pn(p, "2"), r?.ohms ?? usual);
        break;
      }
      case "capacitor":
      case "ecap": {
        const [a, b] = p.kind === "ecap" ? ["+", "-"] : ["1", "2"];
        const range = capRange(p);
        if (range) controls.push({ id: p.id, kind: "pot", label, value: 5, farads: range });
        const f = range ? capAt(range, settings.knobs?.[p.id] ?? 5) : parseFarads(p.value ?? "", p.kind === "ecap");
        if (!f) warnings.push(`${p.ref ?? p.id}: couldn't read "${p.value ?? ""}", using ${p.kind === "ecap" ? "10µF" : ".01µF"}.`);
        C(name("C", p), pn(p, a), pn(p, b), f ?? (p.kind === "ecap" ? 10e-6 : 1e-8));
        break;
      }
      case "pot": {
        // A dual or triple pot's sections can each have their own value
        const track = potValues(p).map((v) => {
          const r = parseOhms(v ?? "");
          return { total: r?.ohms ?? 1e6, taper: (/-?\bRA\b|\d[KM]RA\b|\breverse (audio|log)/i.test(v ?? "") ? "RA" : r?.taper ?? (/\blin(ear)?\b|-L\b/i.test(`${v} ${p.role}`) || BIAS_POT.test(`${p.panel ?? ""} ${p.role ?? ""}`) ? "L" : "A")) as "A" | "L" | "RA" };
        });
        const face = faceOf(p);
        const pos = settings.knobs?.[face.id] ?? 5;
        if (face.id === p.id) controls.push({ id: p.id, kind: "pot", label: linkedLabel(p) ?? label, value: 5 });
        const n = name("RP", p);
        for (let i = 0; i < potGangs(p); i++) {
          const { cw, ccw, w } = potPins(i);
          const { total } = track[i];
          const t = taper(pos, track[i].taper);
          const tag = i ? `_${i + 1}` : "";
          R(`${n}a${tag}`, pn(p, ccw), pn(p, w), Math.max(1, total * t));
          R(`${n}b${tag}`, pn(p, w), pn(p, cw), Math.max(1, total * (1 - t)));
        }
        break;
      }
      case "diode":
        elements.push({ t: "D", name: name("D", p), a: pn(p, "a"), b: pn(p, "k") });
        break;
      case "triode": {
        const { model, name: tn, known } = tubeModel("triode", p.value);
        if (!known) warnings.push(`${p.ref ?? p.id}: no model for "${p.value ?? ""}", simulated as a ${tn}.`);
        elements.push({ t: "triode", name: name("X", p), p: pn(p, "P"), g: pn(p, "G"), k: pn(p, "K"), tube: tn, model });
        break;
      }
      case "pentode": {
        const { model, name: tn, known } = tubeModel("pentode", p.value);
        if (!known) warnings.push(`${p.ref ?? p.id}: no model for "${p.value ?? ""}", simulated as a ${tn}.`);
        elements.push({ t: "pentode", name: name("X", p), p: pn(p, "P"), g: pn(p, "G1"), s: pn(p, "G2"), k: pn(p, "K"), tube: tn, model });
        break;
      }
      case "choke": {
        const h = parseFloat(/(\d+\.?\d*)\s*h/i.exec(p.value ?? "")?.[1] ?? "") || 5;
        const mid = internal();
        L(name("L", p), pn(p, "1"), mid, h);
        R(name("RL", p), mid, pn(p, "2"), 100);
        break;
      }
      case "speaker": {
        const i = drawnSpeakers.indexOf(p);
        const [a, b] = [pn(p, "+"), pn(p, "-")];
        if (!together) speakers(name("SPK", p), a, b, drawnOhms(p) ?? 8, { ...cab, speakers: [cab.speakers[i % cab.speakers.length]] });
        else if (i === 0) speakers(name("SPK", p), a, b, loadOhms, cab);
        if (!output) output = { plus: a, minus: b, ref: p.ref ?? p.id };
        break;
      }
      case "jack":
      case "jacksw": {
        // A speaker fed through a switched jack's contact: nothing is plugged in to interrupt it
        const through = (a: string, b: string) => p.kind === "jacksw" && !isGround(netOf(p, a)) && otSecNets.has(netOf(p, a)) && !otSecNets.has(netOf(p, b)) && speakerNets.has(netOf(p, b)) && !isGround(netOf(p, b));
        if ((p.kind === "jacksw" && p.id !== preferred.id && !isOutputJack(p)) || through("SW", "T") || through("T", "SW")) R(name("RJ", p), pn(p, "T"), pn(p, "SW"), 0.01);
        break;
      }
      case "fuse":
        R(name("RF", p), pn(p, "1"), pn(p, "2"), 0.01);
        break;
      case "switch":
      case "spdt":
      case "mswitch": {
        const face = faceOf(p);
        const positions = switchPositions(asMultiSwitch(face));
        const plain = positions[0].to === null; // on/off, starting on
        const rest = plain ? 1 : 0; // as drawn
        const start = startsOff(face) ? 1 - rest : rest;
        if (face.id === p.id && settable(p))
          controls.push(
            p.kind === "mswitch"
              ? { id: p.id, kind: "select", label: mutingRelay(p) ? `${p.ref ?? "Relay"}: channel off` : (linkedLabel(p) ?? switchLabel(p)), value: start, options: positions.map((q) => q.label) }
              : { id: p.id, kind: p.kind, label: mutingRelay(p) ? `${p.ref ?? "Relay"}: channel off` : (linkedLabel(p) ?? switchLabel(p)), value: !startsOff(p) },
          );
        const set = settings.switches?.[face.id] ?? (startsOff(face) ? false : undefined);
        // How far it is from where it starts: 0, or for a two-position switch 1 for the other way
        const at = face.kind === "mswitch" ? (typeof set === "number" ? Math.min(positions.length - 1, Math.max(0, Math.round(set))) : start) : set === false ? 1 - rest : rest;
        const moved = plain ? 1 - at : at;
        const mine = switchPositions(asMultiSwitch(p));
        const to = mine[0].to === null ? (moved === 0 ? 0 : null) : mine[Math.min(mine.length - 1, moved)].to;
        if (to === null) break;
        const poles = p.kind === "mswitch" ? pinGroups(p) : [["A", "A1", "A2"]];
        for (const [i, group] of poles.entries())
          if (p.kind !== "mswitch" || !onMains(p, group)) R(`${name("RS", p)}${i ? `_${i + 1}` : ""}`, pn(p, ownPin(p.kind, group[0])), pn(p, ownPin(p.kind, group[to + 1])), 0.01);
        break;
      }
      case "block": {
        const t = tappedPot(p);
        if (!t) break;
        controls.push({ id: p.id, kind: "pot", label: panelLabel({ ...p, kind: "pot" }) || label, value: 5 });
        const at = t.total * taper(settings.knobs?.[p.id] ?? 5, t.linear ? "L" : "A");
        const n = name("RP", p);
        const [bot, tap, top, w] = [t.bottom, t.tapPin, t.top, t.wiper].map((pin) => pn(p, pin));
        const seg = (k: string, a: string, b: string, ohms: number) => R(`${n}${k}`, a, b, Math.max(1, ohms));
        if (at < t.tap) {
          seg("a", bot, w, at);
          seg("b", w, tap, t.tap - at);
          seg("c", tap, top, t.total - t.tap);
        } else {
          seg("a", bot, tap, t.tap);
          seg("b", tap, w, at - t.tap);
          seg("c", w, top, t.total - at);
        }
        break;
      }
      case "lamp":
        if (!heaterNets.has(netOf(p, "1")) && !heaterNets.has(netOf(p, "2"))) R(name("RLAMP", p), pn(p, "1"), pn(p, "2"), 30);
        break;
      case "ot":
      case "xfmr": {
        const o = ots.find((x) => x.part.id === p.id);
        if (o) {
          const priNets = o.primary.pins.map((pin) => netOf(p, pin));
          const tubes = tubesOnPlates(priNets);
          const pushPull = o.primary.pins.length >= 3 && new Set(tubes.map((t) => netOf(t, "P"))).size >= 2;
          const tm = tubes[0] ? tubeModel("pentode", tubes[0].value).name : "6V6";
          const perSide = pushPull ? Math.max(1, Math.round(tubes.length / 2)) : Math.max(1, tubes.length);
          const stock = stockPowerTubes(settings.stockTubes);
          const matched = defaultPrimaryImpedance(tm, pushPull, perSide);
          const { written, label: zsLabel, ohms: marked } = secondary(o);
          const taps = speakerTaps.get(p.id);
          const zs = taps?.ohms ? Math.max(...taps.ohms) : marked;
          const own = written.primary ? written.primary : stock ? defaultPrimaryImpedance(stock.tube, pushPull, pushPull ? Math.max(1, Math.round(stock.count / 2)) : stock.count) : matched;
          const zp = settings.matchedTransformer ? matched : own;
          transformer ??= { used: zp, own, matched, typed: !!written.primary, ownTube: stock?.tube ?? tm, tube: tm };
          if (!taps?.ohms && zsLabel && zs !== zsLabel) warnings.push(`${p.ref ?? p.id}: its value says ${zs}Ω but its winding is labelled ${zsLabel}Ω; using ${zs}Ω.`);
          const lp = pushPull ? 30 : 6;
          const n = name("OT", p);
          const coils: { name: string; turns: number }[] = [];
          /** `along`: where each lead is on the winding, from 0 to 1; evenly spaced if not given */
          const segs = (w: Wdg, turns: number, dcr: number, tag: string, along?: number[]) => {
            const k = w.pins.length - 1;
            for (let i = 0; i < k; i++) {
              const cn = `L${n}${tag}${i}`;
              const mid = internal();
              const [a, b] = [pn(p, w.pins[i]), pn(p, w.pins[i + 1])];
              const part = along ? Math.abs(along[i] - along[i + 1]) : 1 / k;
              L(cn, a, mid, lp * Math.pow(turns * part, 2));
              R(`R${n}${tag}${i}`, mid, b, dcr * part);
              // Core loss, scaled with the winding's impedance.
              const zk = Math.pow(turns * part, 2);
              R(`R${n}${tag}${i}c`, a, b, 100e3 * zk);
              // A snubber across each primary section damps the ringing of the leakage inductance.
              if (tag === "p") {
                const z = internal();
                R(`R${n}${tag}${i}z`, a, z, 4000 * zk);
                C(`C${n}${tag}${i}z`, z, b, 1.2e-9 / zk);
              }
              coils.push({ name: cn, turns: turns * part });
            }
          };
          segs(o.primary, 1, pushPull ? 200 : 250, "p");
          const ratio = Math.sqrt(zs / zp);
          o.secondaries.forEach((w, i) => {
            const along = taps?.ohms && taps.w === w ? taps.ohms.map((z) => Math.sqrt(z / zs)) : undefined;
            segs(flipOutput ? { ...w, pins: [...w.pins].reverse() } : w, ratio, 0.3, `s${i}`, flipOutput ? along && [...along].reverse() : along);
          });
          for (let i = 0; i < coils.length; i++)
            for (let j = i + 1; j < coils.length; j++) elements.push({ t: "K", name: `K${n}_${i}_${j}`, l1: coils[i].name, l2: coils[j].name, k: 0.9995 });
          continue;
        }
        const aux = auxXf.find((x) => x.part.id === p.id);
        if (aux) {
          const w = aux.primary.pins;
          const mid = internal();
          if (aux.grids.length) {
            // Couples one stage into the next: each side of the secondary at the primary's full voltage
            const n = name("LX", p);
            const h = 150;
            L(n, pn(p, w[0]), mid, h);
            R(name("RX", p), mid, pn(p, w[w.length - 1]), 2000);
            const coils = [n];
            const stepDown = touches(aux.primary, p, powerPlates);
            const sides = aux.grids.flatMap(({ pins: g }) => g.slice(1).map((pin, i) => [g[i], pin]));
            sides.forEach(([from, to], i) => {
              const m2 = internal();
              const cn = `${n}s${i}`;
              // A power tube as the driver works through a step-down, for low-impedance grids
              L(cn, pn(p, from), m2, stepDown ? h / 4 : h);
              R(`R${n}s${i}`, m2, pn(p, to), stepDown ? 200 : 2000);
              coils.push(cn);
            });
            for (let i = 0; i < coils.length; i++) for (let j = i + 1; j < coils.length; j++) elements.push({ t: "K", name: `K${n}_${i}_${j}`, l1: coils[i], l2: coils[j], k: 0.998 });
            warnings.push(`${p.ref ?? p.id}: turns ratio not given, simulated as ${stepDown ? "2:1" : "1:1"} to each grid.`);
            break;
          }
          L(name("LX", p), pn(p, w[0]), mid, 20);
          // The reverb tank isn't simulated, but its driver still works into about 25K
          R(name("RXL", p), pn(p, w[0]), pn(p, w[w.length - 1]), 25e3);
          R(name("RX", p), mid, pn(p, w[w.length - 1]), 500);
        }
        break;
      }
      default:
        break;
    }
  }

  if (!output) {
    const o = ots[0];
    const x = o && speakerTaps.get(o.part.id);
    if (x) {
      const [a, b] = [pn(o.part, x.tap), pn(o.part, x.com)];
      speakers("SPK", a, b, loadOhms, cab);
      output = { plus: a, minus: b, ref: "speaker" };
      warnings.push(`No speaker in the schematic: the cabinet is connected to the output transformer, as ${loadOhms}Ω.`);
    } else if (parts.some((p) => (p.kind === "ot" || p.kind === "xfmr") && /output trans/i.test(describe(p)))) throw new Error("Couldn't find the output transformer or speaker.");
    else throw new Error("It has no output transformer or speaker, so there's no power amp to hear. Effects such as reverb units can't be played here.");
  }

  /* ---------- Input source ---------- */
  const input = { id: preferred.id, node: pn(preferred, "T"), ref: pn(preferred, "S"), label: jackLabel(preferred) };

  const blocks = parts.filter((p) => p.kind === "block" && !removed.has(p.id) && !tappedPot(p));
  if (blocks.length) warnings.push(`Not simulated: ${blocks.map((b) => b.value || b.ref || b.id).join(", ")}.`);
  // Two controls with one name (a Volume on each channel): add their numbers
  for (const c of controls.map((q) => ({ q, same: controls.filter((o) => o.label === q.label).length > 1 })).filter((x) => x.same).map((x) => x.q)) {
    const ref = byId.get(c.id)?.ref;
    if (ref && ref !== c.label) c.label = `${c.label} (${ref})`;
  }

  /* ---------- Likely mistakes ---------- */
  const problems: string[] = [];
  const called = (p: Part) => p.ref ?? p.id;
  const alone = (p: Part, pin: string) => (pinsOfNet.get(netOf(p, pin)) ?? []).filter((x) => x.part.kind !== "junction" && x.part.kind !== "netlabel").length < 2;
  for (const p of parts) {
    if (p.kind !== "triode" && p.kind !== "pentode") continue;
    for (const [pin, what] of p.kind === "triode" ? [["G", "grid"], ["P", "plate"], ["K", "cathode"]] : [["G1", "control grid"], ["G2", "screen"], ["P", "plate"], ["K", "cathode"]])
      if (alone(p, pin)) problems.push(`${called(p)}: its ${what} isn’t connected to anything.`);
  }
  const labelUses = new Map<string, number>();
  for (const p of parts) if (p.kind === "netlabel" && p.label) labelUses.set(p.label, (labelUses.get(p.label) ?? 0) + 1);
  for (const [label, n] of labelUses) if (n === 1) problems.push(`Label “${label}” is used only once, so it doesn’t connect to anything else.`);
  // Power tubes with a grounded cathode need a negative supply for their grids
  const nearGround = (n: string) => n === "0" || elements.some((e) => e.t === "R" && e.v <= 10 && ((e.a === n && e.b === "0") || (e.b === n && e.a === "0")));
  const otPlates = new Set(ots.flatMap((o) => o.primary.pins.map((pin) => pn(o.part, pin))));
  const fixed = elements.flatMap((e) => (e.t === "pentode" && nearGround(e.k) && otPlates.has(e.p) ? [e.name.slice(1)] : []));
  if (fixed.length && !supplies.some((q) => q.volts < 0)) problems.push(`${fixed.join(" and ")}: cathode at ground, but no negative bias supply was found, so ${fixed.length > 1 ? "they" : "it"} would run far too hot.`);

  // High voltage reaching a jack: a plate or B+ joined to its tip through resistors alone
  const plateOf = new Map(elements.flatMap((e) => (e.t === "triode" || e.t === "pentode" ? [[e.p, e.name.slice(1)] as const] : [])));
  const railOf = new Map(parts.flatMap((p) => (p.kind === "netlabel" && /^B\s*\+/i.test(p.label ?? "") ? [[pn(p, "n"), p.label!] as const] : [])));
  const live = new Set<string>([...supplies.filter((q) => q.volts > 0).map((q) => q.node), ...railOf.keys(), ...plateOf.keys()]);
  /** How it gets there: the last resistor, and the node before it */
  const via = new Map<string, { r: string; from: string }>();
  for (let grew = true; grew; ) {
    grew = false;
    for (const e of elements) {
      if (e.t !== "R" || e.a === "0" || e.b === "0" || live.has(e.a) === live.has(e.b)) continue;
      const [from, to] = live.has(e.a) ? [e.a, e.b] : [e.b, e.a];
      via.set(to, { r: e.name.slice(1), from });
      live.add(to);
      grew = true;
    }
  }
  for (const p of parts)
    if ((p.kind === "jack" || p.kind === "jacksw") && live.has(pn(p, "T")))
{
      const refs = new Set(parts.filter((q) => q.kind === "resistor").map((q) => q.ref));
      const path: string[] = [];
      let n = pn(p, "T");
      for (let q = via.get(n); q; q = via.get(n)) {
        if (refs.has(q.r)) path.unshift(q.r);
        n = q.from;
      }
      const source = plateOf.has(n) ? `from ${plateOf.get(n)}’s plate` : `from ${railOf.get(n) ?? "B+"}`;
      problems.push(`${called(p)}${p.value ? ` (${p.value})` : ""}: high voltage reaches this jack ${source}${path.length ? `, through ${path.join(" and ")}` : ""}. A coupling capacitor has to come after the resistor that feeds the plate, so it blocks that path.`);
    }

  // Feedback: a resistor or capacitor from the secondary to anything but the speaker side.
  const secNodes = new Set([...otSecNets].map(node));
  const loadNodes = new Set([...secNodes, ...[...speakerNets].map(node), "0"]);
  const feedback = elements.some((e) => (e.t === "R" || e.t === "C") && ((secNodes.has(e.a) && !loadNodes.has(e.b)) || (secNodes.has(e.b) && !loadNodes.has(e.a))));

  return { elements, supplies, input, inputs, output, controls, transformer, problems, feedback, warnings };
}

function g(n: number): string {
  return Number(n.toPrecision(6)).toString();
}

/**
 * The circuit as a SPICE netlist, for running in ngspice or LTspice: the input is a
 * 1V 440Hz sine (or `source`), and the analysis a 50ms transient (or `analysis`).
 */
export function toSpice(c: SimCircuit, opts: { title?: string; source?: string; analysis?: string } = {}): string {
  const lines: string[] = [`* ${opts.title ?? "ValveLab amp"}`, "* Exported from ValveLab. Tube models: Koren equations (approximate)."];
  const subckts = new Map<string, string>();
  for (const e of c.elements) {
    switch (e.t) {
      case "R":
      case "C":
      case "L":
        lines.push(`${e.name} ${e.a} ${e.b} ${g(e.v)}`);
        break;
      case "K":
        lines.push(`${e.name} ${e.l1} ${e.l2} ${e.k}`);
        break;
      case "D":
        lines.push(`${e.name} ${e.a} ${e.b} DSIL`);
        subckts.set("DSIL", ".model DSIL D(IS=2.5e-9 RS=0.05 N=1.75 BV=1000)");
        break;
      case "triode":
        lines.push(`${e.name} ${e.p} ${e.g} ${e.k} T_${e.tube}`);
        subckts.set(`T_${e.tube}`, tubeSubckt(e.tube, e.model));
        break;
      case "pentode":
        lines.push(`${e.name} ${e.p} ${e.g} ${e.s} ${e.k} P_${e.tube}`);
        subckts.set(`P_${e.tube}`, tubeSubckt(e.tube, e.model));
        break;
    }
  }
  for (const sp of c.supplies) lines.push(`${sp.name} ${sp.name}_o 0 DC ${g(sp.volts)}`, `R${sp.name} ${sp.name}_o ${sp.node} ${sp.rs}`);
  lines.push(opts.source ?? `VIN vin_s ${c.input.ref} SIN(0 1 440)`, `RIN vin_s ${c.input.node} 1k`);
  return [
    ...lines.slice(0, 2),
    ...subckts.values(),
    ...lines.slice(2),
    `* Output: V(${c.output.plus}${c.output.minus === "0" ? "" : `,${c.output.minus}`}) across ${c.output.ref}`,
    ".option rshunt=1e9",
    opts.analysis ?? ".tran 10u 50m",
    ".end",
  ].join("\n");
}
