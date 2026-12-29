import type { Part, Schematic } from "../schematic/types";
import { linkedParts } from "../schematic/gangs";
import { computeNets, pinGroups } from "../schematic/geometry";
import type { SimCircuit, SimControl } from "./netlist";

/** A control, and what it corresponds to on other amps. */
export interface ControlRole {
  control: SimControl;
  /** Its name without the part number added to tell two apart */
  label: string;
  /**
   * The same on two amps when the controls do the same job: "volume" is the volume of the
   * channel the guitar is plugged into, "volume#2" the next channel's.
   */
  key: string;
  /** False for controls that mean nothing on another amp (bias and hum adjustments, unnamed ones) */
  shared: boolean;
  /** On a channel the guitar isn't plugged into */
  otherChannel: boolean;
}

/** In the order they're listed, so the same knobs line up between amps */
const ROLES: [RegExp, string][] = [
  [/^(?!master).*(vol|^gain$|loudness)/, "volume"],
  [/treb/, "treble"],
  [/^mid/, "middle"],
  [/bass/, "bass"],
  [/^tone/, "tone"],
  [/presence/, "presence"],
  [/master/, "master"],
  [/reverb/, "reverb"],
  [/speed|rate/, "speed"],
  [/intensity|depth/, "intensity"],
];
const SWITCH_ROLES: [RegExp, string][] = [
  [/bright/, "bright"],
  [/reverb/, "reverb switch"],
  // One pedal by three names: it switches the vibrato or tremolo.
  [/(vibrato|tremolo).*(pedal|switch)|^pedal switch/, "vibrato switch"],
];

/**
 * How far each net is from the input along the signal path. The signal goes into a tube
 * at the grid and out at the plate or cathode, never backwards, so a channel's own
 * controls are nearer to its input than the other channel's are.
 */
function distances(s: Schematic, input: string): Map<string, number> {
  const { netOfPin } = computeNets(s);
  const grounds = new Set(s.parts.filter((p) => p.kind === "ground").map((p) => netOfPin.get(`${p.id}.g`)));
  const steps = new Map<string, Set<string>>();
  const link = (from: string | undefined, to: string | undefined) => {
    if (!from || !to || from === to || grounds.has(from) || grounds.has(to)) return;
    if (!steps.has(from)) steps.set(from, new Set());
    steps.get(from)!.add(to);
  };
  const pins = new Map<string, Record<string, string>>();
  for (const [ref, net] of netOfPin) {
    const dot = ref.indexOf(".");
    pins.set(ref.slice(0, dot), { ...pins.get(ref.slice(0, dot)), [ref.slice(dot + 1)]: net });
  }
  const passes = (p: Part) => ["resistor", "capacitor", "ecap", "pot", "switch", "spdt", "mswitch", "xfmr"].includes(p.kind) || (p.kind === "block" && /tap|-LT\b/i.test(p.value ?? ""));
  for (const p of s.parts) {
    const n = pins.get(p.id) ?? {};
    if (p.kind === "triode") ["P", "K"].forEach((out) => link(n.G, n[out]));
    else if (p.kind === "pentode") ["P", "K"].forEach((out) => link(n.G1, n[out]));
    else if (passes(p)) for (const group of pinGroups(p)) for (const a of group) for (const b of group) link(n[a], n[b]);
  }
  const start = netOfPin.get(`${input}.T`);
  const dist = new Map<string, number>(start ? [[start, 0]] : []);
  const queue = [...dist.keys()];
  for (const net of queue)
    for (const to of steps.get(net) ?? [])
      if (!dist.has(to)) {
        dist.set(to, dist.get(net)! + 1);
        queue.push(to);
      }
  // By part: where the signal first reaches it.
  return new Map(s.parts.map((p) => [p.id, Math.min(...Object.values(pins.get(p.id) ?? {}).map((x) => dist.get(x) ?? Infinity), Infinity)]));
}

const place = (r: ControlRole) => {
  const i = ROLES.findIndex(([, role]) => role === r.key.split("#")[0]);
  return i < 0 ? ROLES.length : i;
};

/** What each of an amp's controls does, seen from the input in use. */
export function controlRoles(s: Schematic, circuit: SimCircuit, input: string): ControlRole[] {
  const refs = new Map(s.parts.map((p) => [p.id, p.ref ?? p.id]));
  const dist = distances(s, input);
  const seen = new Map<string, number>();
  const order = new Map(circuit.controls.map((c, i) => [c, i]));
  const byId = new Map(s.parts.map((p) => [p.id, p]));
  const at = (c: SimControl) => Math.min(...(byId.has(c.id) ? linkedParts(byId.get(c.id)!, s.parts) : []).map((p) => dist.get(p.id) ?? Infinity), Infinity);
  return [...circuit.controls]
    .sort((a, b) => (at(a) === at(b) ? 0 : at(a) - at(b)) || order.get(a)! - order.get(b)!)
    .map((control) => {
      const ref = refs.get(control.id) ?? control.id;
      const label = control.label.replace(` (${ref})`, "");
      const text = label.toLowerCase().trim();
      const shared = control.label !== ref && !/bias|hum|balance/.test(text);
      const role = shared ? ((control.kind === "pot" ? ROLES : control.kind === "select" ? [] : SWITCH_ROLES).find(([re]) => re.test(text))?.[1] ??
            // Switches with several positions only match ones with the same positions
            `${control.kind}:${text}${control.options ? `:${control.options.join("/").toLowerCase()}` : ""}`) : `own:${control.id}`;
      const n = (seen.get(role) ?? 0) + 1;
      seen.set(role, n);
      return { control, label, key: n > 1 ? `${role}#${n}` : role, shared, otherChannel: n > 1 };
    })
    .sort((a, b) => Number(a.otherChannel) - Number(b.otherChannel) || place(a) - place(b) || order.get(a.control)! - order.get(b.control)!);
}
