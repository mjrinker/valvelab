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
  /**
   * Either a regular grid (x, y, rows, cols, pitch, rowPitch) with terminals named
   * "<row><col>" (e.g. "t5"), or explicit terminals measured off a drawing
   * (terminals + rect) with any names (e.g. "e1", "gnd3").
   */
  terminals?: Record<string, [number, number]>;
  /** Board outline [x, y, w, h] in inches (required with explicit terminals) */
  rect?: [number, number, number, number];
  /** Grid: top-left of the first terminal (row 0, column 1), in inches */
  x?: number;
  y?: number;
  /** Grid: row letters, top to bottom (a tag strip has one row) */
  rows?: string[];
  cols?: number;
  /** Grid: spacing between columns / rows, inches */
  pitch?: number;
  rowPitch?: number;
  /** Tag strips: lug columns bonded to the chassis through the mounting foot */
  groundCols?: number[];
}

export type FixtureKind =
  | "octal" // 8-pin tube socket, bottom view
  | "noval" // 9-pin tube socket, bottom view
  | "mini7" // 7-pin miniature socket (e.g. 6AV6, 6BM8 is noval), bottom view
  | "jacksw" // switched jack: tip, sleeve, sw
  | "joint" // a free solder joint where component leads/wires meet in mid-air (terminal "j")
  | "generic" // anything else: explicit terminals (cap can, reverb tank, tag strip on a bracket, bias pot…)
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
  /** Degrees clockwise, any angle. Sockets: 0 = key/gap at 12 o'clock; rotate to match the drawing. */
  rot?: number;
  /** Schematic part this fixture *is* (for selection), e.g. "V1a", "VR1", "PT" */
  part?: string;
  /** Which schematic pin each terminal is, e.g. { "1": "V1a.P" } */
  pinMap: Record<string, string>;
  /** Transformers: lead names in order along the bottom edge, with their wire colors */
  leads?: { name: string; color: WireColor; label?: string; at?: [number, number] }[];
  /** Transformers / generic: body size, inches */
  w?: number;
  h?: number;
  /** generic: terminal offsets from the center, inches (rotation 0) */
  terminals?: Record<string, [number, number]>;
  /** generic / transformer: body shape */
  shape?: "rect" | "circle";
  note?: string;
  /** Jacks: how this one is drawn. Left out: the reader's preference. */
  look?: PartLook;
}

/** A particular style of part, for drawing it (see looks.ts for which suit what). */
export type PartLook =
  | "carbon-comp"
  | "carbon-film"
  | "metal-film"
  | "metal-oxide"
  | "wirewound"
  | "orange-drop"
  | "mallory"
  | "mustard"
  | "blue-molded"
  | "ceramic"
  | "mica"
  | "blue"
  | "black"
  | "silver"
  | "switchcraft"
  | "cliff";

/** A schematic component mounted on board terminals (resistors, caps...). */
export interface Placement {
  part: string;
  /** Schematic pin name → terminal, e.g. { "1": "MB.t5", "2": "MB.b5" } */
  leads: Record<string, string>;
  /** How this one is drawn. Left out: the reader's preference. */
  look?: PartLook;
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
  /**
   * How much a wire with no bend points sags into a curve, as a fraction of its length
   * (default 0.12; negative bows the other way; 0 = straight). Bare jumpers are always straight.
   */
  curve?: number;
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
  /** Chassis outline in inches; x/y default to 0 (set them to measure straight off a drawing) */
  chassis: {
    x?: number;
    y?: number;
    w: number;
    h: number;
    frontLabel?: string;
    rearLabel?: string;
    /**
     * Bend lines where the chassis folds. Factory layouts draw the chassis flattened out,
     * with dashed lines between the faces (control panel, pan, tube/rear panel).
     * Each is a horizontal line at y or a vertical line at x, inches, spanning the chassis.
     */
    folds?: ({ y: number } | { x: number })[];
    /** Names of the chassis faces, drawn at (x, y) inches; text anchored at its start */
    panels?: { x: number; y: number; label: string }[];
  };
  /** True when coordinates were measured off a drawing that isn't to scale (most factory layouts) */
  notToScale?: boolean;
  boards: Board[];
  fixtures: Fixture[];
  placements: Placement[];
  wires: LayoutWire[];
  notes?: { x: number; y: number; text: string; w?: number }[];
}
