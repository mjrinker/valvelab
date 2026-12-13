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
  | "speaker"
  | "fuse"
  | "switch"
  | "acin"
  | "lamp"
  | "ground"
  | "junction"
  | "netlabel";

export interface Part {
  id: string;
  kind: PartKind;
  x: number;
  y: number;
  rot: Rotation;
  /** Reference designator, e.g. R1, C3, V1a */
  ref?: string;
  /** Primary value, e.g. "100k", "0.022µF", "12AX7" */
  value?: string;
  /** Secondary rating, e.g. "1/2W", "400V" */
  rating?: string;
  /** Text for net labels (B+1, HTR A ...) */
  label?: string;
  /** What this specific part does in this circuit */
  role?: string;
  /** Physical tube/socket pin numbers keyed by symbol pin name */
  pinNums?: Record<string, string>;
  /** Typical DC voltages keyed by symbol pin name (or "net" for labels) */
  voltages?: Record<string, string>;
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
}
