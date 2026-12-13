/**
 * Wiring layout ("layout diagram"): the physical view of an amp, linked to its
 * schematic. Coordinates are in inches (drawn at 100 units per inch), so a
 * layout can later be printed at 1:1.
 *
 * Terminals are anything a wire or lead can be soldered to:
 *   boards:   "<boardId>.<row><col>"  e.g. "MB.t5" (row t, column 5)
 *   fixtures: "<fixtureId>.<terminal>" e.g. "V2.5" (socket pin 5), "VR1.3" (pot lug 3), "PT.red1"
 */

export type BoardKind = "eyelet" | "turret" | "tagstrip";

export interface Board {
  id: string;
  kind: BoardKind;
  label?: string;
  /** Top-left of the first terminal (row 0, column 1), in inches */
  x: number;
  y: number;
  /** Row letters, top to bottom (a tag strip has one row) */
  rows: string[];
  cols: number;
  /** Spacing between columns / rows, inches */
  pitch: number;
  rowPitch: number;
  /** Tag strips: lug columns bonded to the chassis through the mounting foot */
  groundCols?: number[];
}

export type FixtureKind =
  | "octal" // 8-pin tube socket, bottom view
  | "noval" // 9-pin tube socket, bottom view
  | "pot"
  | "jack"
  | "fuse"
  | "switch"
  | "iec"
  | "groundlug"
  | "transformer"
  | "lamp";

export interface Fixture {
  id: string;
  kind: FixtureKind;
  label: string;
  x: number;
  y: number;
  /** Degrees; sockets are usually 0 (key at top) */
  rot?: 0 | 90 | 180 | 270;
  /** Schematic part this fixture *is* (for selection), e.g. "V1a", "VR1", "PT" */
  part?: string;
  /** Which schematic pin each terminal is, e.g. { "1": "V1a.P" } */
  pinMap: Record<string, string>;
  /** Transformers: lead names in order along the bottom edge, with their wire colors */
  leads?: { name: string; color: WireColor; label?: string }[];
  /** Transformers: body size, inches */
  w?: number;
  h?: number;
  note?: string;
}

/** A schematic component mounted on board terminals (resistors, caps...). */
export interface Placement {
  part: string;
  /** Schematic pin name → terminal, e.g. { "1": "MB.t5", "2": "MB.b5" } */
  leads: Record<string, string>;
}

export type WireColor =
  | "red" // B+ / high voltage
  | "black" // ground
  | "yellow" // signal
  | "green" // heaters
  | "blue"
  | "white"
  | "brown" // mains line
  | "lightblue" // mains neutral
  | "greenyellow" // mains earth
  | "redyellow"
  | "orange"
  | "bare"; // tinned jumper / ground bus

export interface LayoutWire {
  id: string;
  a: string;
  b: string;
  color: WireColor;
  /** Bend points, inches */
  via?: [number, number][];
  style?: "shielded" | "twisted";
  note?: string;
}

/**
 * Where a layout comes from. Policy: follow the manufacturer's original layout
 * (Fender, Marshall, Vox, Gibson...) whenever one has been provided; a ValveLab
 * layout is an interim stand-in until then, or the layout for an original design.
 */
export type LayoutSource =
  | { kind: "manufacturer"; maker: string; reference: string }
  | { kind: "valvelab"; note?: string };

export interface Layout {
  title: string;
  source: LayoutSource;
  /** Chassis interior, inches */
  chassis: { w: number; h: number; frontLabel?: string; rearLabel?: string };
  boards: Board[];
  fixtures: Fixture[];
  placements: Placement[];
  wires: LayoutWire[];
  notes?: { x: number; y: number; text: string; w?: number }[];
}
