import type { Ratings } from "./ratings";

/**
 * Core schematic data model. Every view in the app (interactive viewer,
 * editor, bill of materials, net highlighting) is derived from this data,
 * so a schematic is authored once and everything else follows.
 */

export type Rotation = 0 | 90 | 180 | 270;

export type PartKind =
  | "resistor"
  | "capacitor"
  | "ecap"
  | "pot"
  | "diode"
  | "triode"
  | "pentode"
  | "rectifier"
  | "ot"
  | "pt"
  | "choke"
  | "jack"
  | "jacksw"
  | "speaker"
  | "fuse"
  | "switch"
  | "spdt"
  | "mswitch"
  | "acin"
  | "lamp"
  | "ground"
  | "junction"
  | "netlabel"
  | "xfmr"
  | "block";

/** One winding of a generic transformer ("xfmr"): its pins top to bottom (taps in between). */
export interface Winding {
  side: "L" | "R";
  pins: string[];
  /** e.g. "Primary", "HV", "6.3V", "8Ω" */
  label?: string;
}

/** A named pin on a generic "block" (reverb tank, vibrato opto, transistor…). */
export interface BlockPin {
  name: string;
  side: "L" | "R" | "T" | "B";
  /** What it is, e.g. "input", "neon +" */
  label?: string;
}

export interface Part {
  id: string;
  kind: PartKind;
  x: number;
  y: number;
  rot: Rotation;
  /** Mirrored left↔right before rotating. A vertical flip is mirror + 180°. */
  mirror?: boolean;
  /** Reference designator, e.g. R1, C3, V1a */
  ref?: string;
  /** Primary value, e.g. "100k", "0.022µF", "12AX7" */
  value?: string;
  /** Secondary rating, e.g. "1/2W", "400V" */
  rating?: string;
  /** Text for net labels (B+1, HTR A ...) */
  label?: string;
  /**
   * What the control is called on the amp's panel ("Volume", "Treble", "Speed"...).
   * For pots it defaults to a name derived from `role` (see panelLabel); "" hides it.
   */
  panel?: string;
  /** What this specific part does in this circuit */
  role?: string;
  /** Physical tube/socket pin numbers keyed by symbol pin name */
  pinNums?: Record<string, string>;
  /** Typical DC voltages keyed by symbol pin name (or "net" for labels) */
  voltages?: Record<string, string>;
  /** kind "capacitor": it's variable, from this value up to `value`, and turns with a knob in the simulator */
  low?: string;
  /** kind "rectifier": it has a cathode (pin "K") apart from its heater, as an EZ81 does. F1 and F2 are then only the heater */
  cathode?: boolean;
  /** kind "xfmr": windings, primaries usually on the left */
  windings?: Winding[];
  /** kind "block": its pins */
  blockPins?: BlockPin[];
  /** kind "pot": sections on one shaft, 1 (default) to 3. Their pins are cw/ccw/w, cw2/ccw2/w2, cw3/ccw3/w3 */
  gangs?: number;
  /** kind "pot" with several sections: the values of the 2nd and 3rd where they aren't the same as `value` ("" or missing: the same) */
  values?: string[];
  /** kind "mswitch": poles, and throws on each. Pins: "A" (common), "A1", "A2"…; then "B", "B1"… */
  poles?: number;
  throws?: number;
  /** kind "mswitch" with two throws: it also has a middle position that connects nothing */
  centerOff?: boolean;
  /** kind "mswitch": what each throw is called, e.g. ["Bright", "Normal"] */
  throwNames?: string[];
  /**
   * Kinds "pot", "switch", "spdt" and "mswitch": symbols with the same key are sections of one
   * part, drawn apart (VR1a and VR1b of a dual pot). They turn or switch together.
   */
  link?: string;
  /** Sections drawn this much further apart than usual (kinds "pot" and "mswitch") */
  spread?: number;
}

/** "partId.pinName" */
export type PinRef = string;

export interface Wire {
  id: string;
  a: PinRef;
  b: PinRef;
  /** Optional intermediate bend points */
  via?: [number, number][];
  /** Which way to bend when two points are not aligned */
  route?: "hv" | "vh";
}

export interface Annotation {
  id: string;
  x: number;
  y: number;
  text: string;
  width?: number;
}

export interface Schematic {
  title: string;
  parts: Part[];
  wires: Wire[];
  annotations: Annotation[];
  /** Mods carried into a design copied from the catalog, with which are switched on */
  mods?: AppliedMod[];
  /** Designs: the ratings new parts get here, by kind, where they differ from the person's own */
  ratings?: Ratings;
}

/**
 * A change to a schematic, applied in this order: removeWires, removeParts (and any
 * wire on them), changeParts, addParts, addWires. Ids added by a mod should be
 * distinctive (e.g. "mod-fb-S1") so they can't collide with the stock circuit.
 */
export interface SchematicPatch {
  /** By id, or by its two ends (either way round) */
  removeWires?: (string | { a: PinRef; b: PinRef })[];
  removeParts?: string[];
  /** A key set to null is removed from the part */
  changeParts?: { id: string; set: { [K in keyof Omit<Part, "id" | "kind">]?: Part[K] | null } }[];
  addParts?: Part[];
  addWires?: Wire[];
}

/** A catalog mod: text, plus optionally the schematic change so it can be toggled on. */
export interface SchematicMod {
  title: string;
  body: string;
  patch?: SchematicPatch;
}

export interface AppliedMod extends SchematicMod {
  on?: boolean;
  /** How to take it back out of the design it was applied to */
  undo?: SchematicPatch;
}
