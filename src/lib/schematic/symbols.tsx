import type { ReactNode } from "react";
import { poleName, potGangs, potPins, switchShape, switchType } from "./gangs";
import type { Part, PartKind, Rotation } from "./types";

type LabelPos = { x: number; y: number; anchor: "start" | "middle" | "end" };

export interface SymbolDef {
  name: string;
  category: "Passive" | "Tubes" | "Magnetics" | "I/O" | "Power" | "Wiring" | "Other";
  /** Pin offsets at rotation 0 */
  pins: Record<string, [number, number]>;
  pinLabels?: Record<string, string>;
  /** Rough radius used for bounds + hit area */
  extent: number;
  /** Drawing at rotation 0 in local coords, stroke = currentColor */
  draw: (p: Part) => ReactNode;
  /** Generic kinds compute their pins (and size) from the part's own data. */
  resolve?: (p: Part) => Resolved;
  /** Where the ref/value text goes (unrotated, relative to part origin) */
  label?: (rot: Rotation, p: Part) => LabelPos | null;
  /** The area to click, when it isn't centered on the origin: x, y, width, height at rotation 0 */
  box?: [number, number, number, number];
  defaults: { ref?: string; value?: string; rating?: string; label?: string };
}

/**
 * Pentodes with a real suppressor grid, as opposed to beam tetrodes. Matches the type
 * with its suffixes dropped (6SJ7GT → 6SJ7, 6BQ5/EL84).
 */
const TRUE_PENTODES = new Set([
  "6SJ7", "6SH7", "6SK7", "6J7", "6C6", "6D6", "6AU6", "6BA6", "6CB6", "6AK5", "6AM6", "EF86", "6267", "5879", "EF91", "EF184",
  "EF40", "EF37", "6BQ5", "EL84", "7189", "EL34", "6CA7", "6F6", "6K6", "42", "41", "6AG7", "6BR8", "6GW8", "6BM8", "ECL86", "ECL82",
]);
export function isTruePentode(type: string | undefined): boolean {
  if (!type) return false;
  return type
    .toUpperCase()
    .split(/[\s/,]+/)
    .some((t) => TRUE_PENTODES.has(t.replace(/(GTA|GTB|GT|GA|GC|G|A|B)$/, "")) || TRUE_PENTODES.has(t));
}

const twoTermLabel = (rot: Rotation): LabelPos =>
  rot === 0 || rot === 180 ? { x: 0, y: -26, anchor: "middle" } : { x: 14, y: -4, anchor: "start" };

/** Coil of n bumps, running vertically from y1 downward at x, bulging toward dir (+1 right / -1 left). */
function coil(x: number, y1: number, bumps: number, dir: 1 | -1) {
  let d = `M${x},${y1}`;
  for (let i = 0; i < bumps; i++) d += ` a5,5 0 0 ${dir === 1 ? 1 : 0} 0,10`;
  return d;
}

const zigzag = "M-30,0 L-20,0 L-16.7,-6 L-10,6 L-3.3,-6 L3.3,6 L10,-6 L16.7,6 L20,0 L30,0";

export const SYMBOLS: Record<PartKind, SymbolDef> = {
  resistor: {
    name: "Resistor",
    category: "Passive",
    pins: { "1": [-30, 0], "2": [30, 0] },
    extent: 30,
    draw: () => <path d={zigzag} />,
    label: twoTermLabel,
    defaults: { ref: "R", value: "100k", rating: "1/2W" },
  },
  capacitor: {
    name: "Capacitor (film)",
    category: "Passive",
    pins: { "1": [-30, 0], "2": [30, 0] },
    extent: 30,
    resolve: (p) => ({ ...(p.low && { name: "Variable capacitor" }), pins: SYMBOLS.capacitor.pins, pinLabels: {}, extent: 30 }),
    draw: (p) => (
      <>
        <path d="M-30,0 L-4,0 M-4,-10 L-4,10 M4,-10 L4,10 M4,0 L30,0" />
        {p.low && <path d="M-12,13 L11,-11 M4.5,-10.5 L11,-11 L10.5,-4.5" strokeWidth={1.4} />}
      </>
    ),
    label: twoTermLabel,
    defaults: { ref: "C", value: "0.022µF", rating: "400V" },
  },
  ecap: {
    name: "Electrolytic capacitor",
    category: "Passive",
    pins: { "+": [-30, 0], "-": [30, 0] },
    pinLabels: { "+": "positive (+)", "-": "negative (−)" },
    extent: 30,
    draw: () => (
      <>
        <path d="M-30,0 L-4,0 M-4,-10 L-4,10 M7,-10 Q2,0 7,10 M3,0 L30,0" />
        <path d="M-16,-10 L-10,-10 M-13,-13 L-13,-7" strokeWidth={1.4} />
      </>
    ),
    label: twoTermLabel,
    defaults: { ref: "C", value: "22µF", rating: "450V" },
  },
  pot: {
    name: "Potentiometer",
    category: "Passive",
    pins: { cw: [-30, 0], ccw: [30, 0], w: [0, -20] },
    pinLabels: { cw: "lug 3 (CW)", ccw: "lug 1 (CCW)", w: "wiper (lug 2)" },
    extent: 30,
    resolve: potGeometry,
    draw: drawPot,
    // Past the last section, on the side away from the wipers
    label: (rot, p) => {
      const h = (potGangs(p) - 1) * potPitch(p);
      return rot === 0
        ? { x: 0, y: h + 20, anchor: "middle" }
        : rot === 90
          ? { x: -h - 14, y: -4, anchor: "end" }
          : rot === 180
            ? { x: 0, y: -h - 38, anchor: "middle" }
            : { x: h + 14, y: -4, anchor: "start" };
    },
    defaults: { ref: "VR", value: "1M audio" },
  },
  diode: {
    name: "Diode",
    category: "Passive",
    pins: { a: [-30, 0], k: [30, 0] },
    pinLabels: { a: "anode", k: "cathode (band)" },
    extent: 30,
    draw: () => <path d="M-30,0 L-8,0 M-8,-8 L-8,8 L8,0 Z M8,-8 L8,8 M8,0 L30,0" />,
    label: twoTermLabel,
    defaults: { ref: "D", value: "1N4007" },
  },
  triode: {
    name: "Triode (½ dual triode)",
    category: "Tubes",
    pins: { P: [0, -40], G: [-40, 0], K: [0, 40] },
    pinLabels: { P: "plate", G: "grid", K: "cathode" },
    extent: 40,
    draw: () => (
      <>
        <circle r={24} />
        <path d="M0,-40 L0,-12 M-10,-12 L10,-12" />
        <path d="M-40,0 L-14,0" />
        <path d="M-14,0 L14,0" strokeDasharray="3 3" />
        <path d="M-10,19 L-10,15 L10,15 M0,15 L0,40" />
      </>
    ),
    label: () => ({ x: 30, y: -6, anchor: "start" }),
    defaults: { ref: "V1a", value: "12AX7" },
  },
  pentode: {
    name: "Pentode / beam tetrode",
    category: "Tubes",
    pins: { P: [0, -40], G1: [-40, 0], G2: [40, -10], K: [0, 40] },
    pinLabels: { P: "plate", G1: "control grid", G2: "screen grid", K: "cathode" },
    extent: 40,
    // True pentodes (6SJ7, EF86, EL84, EL34…) get the suppressor grid, tied to the
    // cathode; beam tetrodes (6V6, 6L6, 5881…) have only two grids.
    draw: (p) => (
      <>
        <circle r={28} />
        <path d="M0,-40 L0,-16 M-12,-16 L12,-16" />
        {isTruePentode(p.value) && (
          <>
            <path d="M-18,-10 L14,-10" strokeDasharray="3 3" />
            <path d="M-18,-10 L-18,16 L-12,16" strokeWidth={1.2} />
          </>
        )}
        <path d="M40,-10 L22,-10 L22,-4" />
        <path d="M-13,-4 L22,-4" strokeDasharray="3 3" />
        <path d="M-40,0 L-24,0 L-24,6" />
        <path d="M-24,6 L16,6" strokeDasharray="3 3" />
        <path d="M-12,20 L-12,16 L12,16 M0,16 L0,40" />
      </>
    ),
    label: () => ({ x: 32, y: 22, anchor: "start" }),
    defaults: { ref: "V2", value: "6V6GT" },
  },
  rectifier: {
    name: "Rectifier tube",
    category: "Tubes",
    pins: { P1: [-20, -40], P2: [20, -40], F1: [-10, 40], F2: [10, 40] },
    pinLabels: { P1: "plate 1", P2: "plate 2", F1: "filament", F2: "filament / B+ out" },
    extent: 40,
    // With a separate cathode, the filament is only a heater under it
    resolve: (p) => {
      const { pins, pinLabels, extent } = SYMBOLS.rectifier;
      return p.cathode
        ? { name: "Rectifier tube (separate cathode)", pins: { ...pins, K: [-40, 0] }, pinLabels: { P1: "plate 1", P2: "plate 2", K: "cathode / B+ out", F1: "heater", F2: "heater" }, extent }
        : { pins, pinLabels: pinLabels!, extent };
    },
    draw: (p) => (
      <>
        <circle r={27} />
        <path d="M-20,-40 L-20,-14 M-28,-14 L-12,-14 M20,-40 L20,-14 M12,-14 L28,-14" />
        {p.cathode && <path d="M-40,0 L14,0 L14,5" />}
        <path d={p.cathode ? "M-10,40 L-10,17 L0,8 L10,17 L10,40" : "M-10,40 L-10,14 L0,4 L10,14 L10,40"} />
      </>
    ),
    label: () => ({ x: 34, y: 2, anchor: "start" }),
    defaults: { ref: "V3", value: "5Y3GT" },
  },
  ot: {
    name: "Output transformer (single-ended)",
    category: "Magnetics",
    pins: { P: [-40, -20], BP: [-40, 20], S1: [40, -20], S2: [40, 20] },
    pinLabels: { P: "primary (plate)", BP: "primary (B+)", S1: "secondary hot", S2: "secondary common" },
    extent: 44,
    draw: () => (
      <>
        <path d={`M-40,-20 L-10,-20 ${coil(-10, -20, 4, 1).replace("M-10,-20", "")} M-10,20 L-40,20`} />
        <path d={`M40,-20 L10,-20 ${coil(10, -20, 4, -1).replace("M10,-20", "")} M10,20 L40,20`} />
        <path d="M-3,-26 L-3,26 M3,-26 L3,26" />
      </>
    ),
    label: () => ({ x: 0, y: -40, anchor: "middle" }),
    defaults: { ref: "OT", value: "5k : 8Ω", rating: "SE, 5W" },
  },
  pt: {
    name: "Power transformer",
    category: "Magnetics",
    pins: {
      L: [-50, -20],
      N: [-50, 20],
      HV1: [50, -60],
      HVCT: [50, -40],
      HV2: [50, -20],
      R1: [50, 0],
      R2: [50, 20],
      H1: [50, 40],
      H2: [50, 60],
    },
    pinLabels: {
      L: "primary (hot)",
      N: "primary (neutral)",
      HV1: "high-voltage secondary",
      HVCT: "HV center tap",
      HV2: "high-voltage secondary",
      R1: "5V rectifier winding",
      R2: "5V rectifier winding",
      H1: "6.3V heater winding",
      H2: "6.3V heater winding",
    },
    extent: 70,
    draw: () => (
      <>
        <path d={`M-50,-20 L-12,-20 ${coil(-12, -20, 4, 1).replace("M-12,-20", "")} M-12,20 L-50,20`} />
        <path d={`M50,-60 L12,-60 ${coil(12, -60, 4, -1).replace("M12,-60", "")} M12,-20 L50,-20 M17,-40 L50,-40`} />
        <path d={`M50,0 L12,0 ${coil(12, 0, 2, -1).replace("M12,0", "")} M12,20 L50,20`} />
        <path d={`M50,40 L12,40 ${coil(12, 40, 2, -1).replace("M12,40", "")} M12,60 L50,60`} />
        <path d="M-3,-66 L-3,66 M3,-66 L3,66" />
        <text x={30} y={-64} fontSize={8} stroke="none" fill="currentColor" textAnchor="middle">HV</text>
        <text x={30} y={-4} fontSize={8} stroke="none" fill="currentColor" textAnchor="middle">5V</text>
        <text x={30} y={36} fontSize={8} stroke="none" fill="currentColor" textAnchor="middle">6.3V</text>
      </>
    ),
    label: () => ({ x: 0, y: -84, anchor: "middle" }),
    defaults: { ref: "PT", value: "325-0-325V" },
  },
  choke: {
    name: "Filter choke",
    category: "Magnetics",
    pins: { "1": [-30, 0], "2": [30, 0] },
    extent: 30,
    draw: () => {
      let d = "M-30,0 L-20,0";
      for (let i = 0; i < 4; i++) d += " a5,5 0 0 1 10,0";
      return (
        <>
          <path d={`${d} L30,0`} />
          <path d="M-20,-9 L20,-9 M-20,-12 L20,-12" />
        </>
      );
    },
    label: (rot) => (rot === 0 || rot === 180 ? { x: 0, y: -28, anchor: "middle" } : { x: 16, y: -4, anchor: "start" }),
    defaults: { ref: "L", value: "4H", rating: "100mA" },
  },
  jack: {
    name: "¼\" jack",
    category: "I/O",
    pins: { T: [30, 0], S: [30, 20] },
    pinLabels: { T: "tip", S: "sleeve" },
    extent: 34,
    draw: () => (
      <>
        <rect x={-34} y={-10} width={14} height={36} rx={2} />
        <path d="M30,0 L-2,0 L-8,6 L-14,0 M30,20 L-20,20" />
      </>
    ),
    label: () => ({ x: -14, y: -30, anchor: "middle" }),
    defaults: { ref: "J", value: "Input" },
  },
  speaker: {
    name: "Speaker",
    category: "I/O",
    pins: { "+": [-30, -20], "-": [-30, 20] },
    pinLabels: { "+": "positive", "-": "negative" },
    extent: 34,
    draw: () => (
      <>
        <path d="M-30,-20 L-14,-20 L-14,-8 L-6,-8 M-30,20 L-14,20 L-14,8 L-6,8" />
        <rect x={-6} y={-12} width={8} height={24} />
        <path d="M2,-12 L18,-26 L18,26 L2,12" />
      </>
    ),
    label: () => ({ x: 24, y: 0, anchor: "start" }),
    defaults: { ref: "SPK", value: "8Ω" },
  },
  fuse: {
    name: "Fuse",
    category: "Power",
    pins: { "1": [-30, 0], "2": [30, 0] },
    extent: 30,
    draw: () => (
      <>
        <rect x={-14} y={-5} width={28} height={10} />
        <path d="M-30,0 L30,0" />
      </>
    ),
    label: twoTermLabel,
    defaults: { ref: "F", value: "1A", rating: "slow-blow" },
  },
  switch: {
    name: "Switch (SPST)",
    category: "Power",
    pins: { "1": [-30, 0], "2": [30, 0] },
    extent: 30,
    draw: () => (
      <>
        <path d="M-30,0 L-14,0 M14,0 L30,0 M-12,0 L10,-12" />
        <circle cx={-12} cy={0} r={2.5} />
        <circle cx={12} cy={0} r={2.5} />
      </>
    ),
    label: twoTermLabel,
    defaults: { ref: "SW", value: "Power" },
  },
  acin: {
    name: "AC mains inlet",
    category: "Power",
    pins: { L: [30, -10], N: [30, 10], E: [-10, 30] },
    pinLabels: { L: "line / hot", N: "neutral", E: "earth" },
    extent: 34,
    draw: () => (
      <>
        <rect x={-24} y={-20} width={28} height={40} rx={4} />
        <path d="M30,-10 L4,-10 M30,10 L4,10 M-10,20 L-10,30" />
        <path d="M-18,0 q4,-6 8,0 t8,0" />
      </>
    ),
    label: () => ({ x: -10, y: -42, anchor: "middle" }),
    defaults: { ref: "AC", value: "IEC inlet" },
  },
  lamp: {
    name: "Pilot lamp",
    category: "Power",
    pins: { "1": [-30, 0], "2": [30, 0] },
    extent: 30,
    draw: () => (
      <>
        <circle r={10} />
        <path d="M-30,0 L-10,0 M10,0 L30,0 M-7,-7 L7,7 M-7,7 L7,-7" />
      </>
    ),
    label: twoTermLabel,
    defaults: { ref: "PL", value: "#47" },
  },
  ground: {
    name: "Ground",
    category: "Wiring",
    pins: { g: [0, 0] },
    extent: 14,
    draw: () => <path d="M0,0 L0,6 M-10,6 L10,6 M-6,10 L6,10 M-2,14 L2,14" />,
    label: () => null,
    defaults: {},
  },
  junction: {
    name: "Junction",
    category: "Wiring",
    pins: { j: [0, 0] },
    extent: 6,
    draw: () => <circle r={3.5} fill="currentColor" />,
    label: () => null,
    defaults: {},
  },
  netlabel: {
    name: "Net label",
    category: "Wiring",
    pins: { n: [0, 0] },
    extent: 20,
    draw: () => null, // drawn specially (text stays upright)
    label: () => null,
    defaults: { label: "B+1" },
  },
  jacksw: {
    name: "¼\" jack (switched)",
    category: "I/O",
    pins: { T: [30, 0], S: [30, 20], SW: [30, -20] },
    pinLabels: { T: "tip", S: "sleeve", SW: "switch contact (touches tip with no plug)" },
    extent: 34,
    draw: () => (
      <>
        <rect x={-34} y={-10} width={14} height={36} rx={2} />
        <path d="M30,0 L-2,0 L-8,6 L-14,0 M30,20 L-20,20 M30,-20 L4,-20 L4,-4" />
        <path d="M1,-8 L4,-3 L7,-8" />
      </>
    ),
    label: () => ({ x: -14, y: -30, anchor: "middle" }),
    defaults: { ref: "J", value: "Input" },
  },
  spdt: {
    name: "Switch (SPDT)",
    category: "Power",
    pins: { C: [-30, 0], A: [30, -10], B: [30, 10] },
    pinLabels: { C: "common", A: "throw A", B: "throw B" },
    extent: 30,
    draw: () => (
      <>
        <path d="M-30,0 L-12,0 M-12,0 L10,-9 M12,-10 L30,-10 M12,10 L30,10" />
        <circle cx={-12} cy={0} r={2.5} />
        <circle cx={12} cy={-10} r={2.5} />
        <circle cx={12} cy={10} r={2.5} />
      </>
    ),
    label: () => ({ x: 0, y: -26, anchor: "middle" }),
    defaults: { ref: "SW", value: "Selector" },
  },
  mswitch: {
    name: "Switch (any poles and throws)",
    category: "Power",
    pins: {},
    extent: 30,
    resolve: switchGeometry,
    draw: drawSwitch,
    // Beside the first pole, on the side away from the others
    label: (rot, p) => {
      const half = (switchShape(p).throws - 1) * 10;
      return rot === 0
        ? { x: 0, y: -half - (p.panel ? 40 : 28), anchor: "middle" }
        : rot === 90
          ? { x: half + 14, y: -4, anchor: "start" }
          : rot === 180
            ? { x: 0, y: half + 24, anchor: "middle" }
            : { x: -half - 14, y: -4, anchor: "end" };
    },
    defaults: { ref: "SW", value: "Switch" },
  },
  xfmr: {
    name: "Transformer (any windings)",
    category: "Magnetics",
    pins: {},
    extent: 60,
    resolve: (p) => xfmrGeometry(p).resolved,
    draw: (p) => xfmrGeometry(p).draw,
    label: () => null,
    defaults: { ref: "T", value: "Transformer" },
  },
  block: {
    name: "Block (any pins)",
    category: "Other",
    pins: {},
    extent: 40,
    resolve: (p) => blockGeometry(p).resolved,
    draw: (p) => blockGeometry(p).draw,
    label: () => null,
    defaults: { ref: "U", value: "Block" },
  },
};


/* ---------- Generic transformer and block geometry ---------- */

type Resolved = {
  name?: string;
  pins: Record<string, [number, number]>;
  pinLabels?: Record<string, string>;
  extent: number;
  box?: [number, number, number, number];
};

const sectionSpread = (p: Part) => (Number.isFinite(p.spread) ? Math.min(400, Math.max(0, Math.round(p.spread! / 10) * 10)) : 0);
const smallText = (key: string, x: number, y: number, text: string, anchor: "start" | "middle" | "end" = "start") => (
  <text key={key} x={x} y={y} fontSize={7} stroke="none" fill="currentColor" textAnchor={anchor}>
    {text}
  </text>
);
/** The dashed line that shows sections move together */
const link = (x: number, y1: number, y2: number) => <path key="link" d={`M${x},${y1} L${x},${y2}`} strokeWidth={1.2} strokeDasharray="4 3" />;

/** A pot's sections, the first on the origin and the others below it. */
const potPitch = (p: Part) => 60 + sectionSpread(p);
function potGeometry(p: Part): Resolved {
  const n = potGangs(p);
  const pins: Resolved["pins"] = {};
  const pinLabels: Record<string, string> = {};
  for (let i = 0; i < n; i++) {
    const y = i * potPitch(p);
    const { cw, ccw, w } = potPins(i);
    Object.assign(pins, { [cw]: [-30, y], [ccw]: [30, y], [w]: [0, y - 20] });
    const of = n > 1 ? `section ${poleName(i).toLowerCase()} ` : "";
    Object.assign(pinLabels, { [cw]: `${of}lug 3 (CW)`, [ccw]: `${of}lug 1 (CCW)`, [w]: `${of}wiper (lug 2)` });
  }
  if (n === 1) return { pins, pinLabels, extent: 30 };
  const h = (n - 1) * potPitch(p);
  return { name: `Potentiometer (${n === 2 ? "dual" : "triple"})`, pins, pinLabels, extent: h + 30, box: [-30, -21, 60, h + 42] };
}
function drawPot(p: Part): ReactNode {
  const n = potGangs(p);
  const pitch = potPitch(p);
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <g key={i} transform={i ? `translate(0,${i * pitch})` : undefined}>
          <path d={zigzag} />
          <path d="M0,-20 L0,-9 M-4,-14 L0,-8 L4,-14" />
          {n > 1 && smallText("s", -28, -4, poleName(i).toLowerCase())}
          {n > 1 && <path d="M4,-14 L12,-14" strokeWidth={1.2} strokeDasharray="4 3" />}
        </g>
      ))}
      {n > 1 && link(12, -14, (n - 1) * pitch - 14)}
    </>
  );
}

/** A switch's poles, the first one's common on the left of the origin and the others below it. Throws are 20 apart. */
const throwY = (i: number, throws: number) => i * 20 - (throws - 1) * 10;
const polePitch = (p: Part) => Math.max(40, switchShape(p).throws * 20 + 10) + sectionSpread(p);
function switchGeometry(p: Part): Resolved {
  const { poles, throws } = switchShape(p);
  const pins: Resolved["pins"] = {};
  const pinLabels: Record<string, string> = {};
  for (let k = 0; k < poles; k++) {
    const y = k * polePitch(p);
    const of = poles > 1 ? `pole ${poleName(k)} ` : "";
    pins[poleName(k)] = [-30, y];
    pinLabels[poleName(k)] = `${of}common`;
    for (let i = 0; i < throws; i++) {
      const pin = `${poleName(k)}${i + 1}`;
      pins[pin] = [30, y + throwY(i, throws)];
      pinLabels[pin] = throws === 1 ? `${of}contact` : `${of}throw ${i + 1}${p.throwNames?.[i]?.trim() ? ` (${p.throwNames[i].trim()})` : ""}`;
    }
  }
  const half = (throws - 1) * 10;
  const h = (poles - 1) * polePitch(p);
  return { name: `Switch (${switchType(p)})`, pins, pinLabels, extent: Math.max(30, h + half + 10), box: [-30, -half - 12, 60, h + 2 * half + 24] };
}
function drawSwitch(p: Part): ReactNode {
  const { poles, throws } = switchShape(p);
  const pitch = polePitch(p);
  // The arm rests on the first throw (or stands open, for a plain on/off switch)
  const tip = throws === 1 ? -12 : throwY(0, throws) + 1;
  return (
    <>
      {Array.from({ length: poles }, (_, k) => (
        <g key={k} transform={k ? `translate(0,${k * pitch})` : undefined}>
          <path d={`M-30,0 L-14,0 M-12,0 L10,${tip}`} />
          <circle cx={-12} cy={0} r={2.5} />
          {poles > 1 && smallText("p", -29, -4, poleName(k))}
          {Array.from({ length: throws }, (_, i) => {
            const y = throwY(i, throws);
            const name = p.throwNames?.[i]?.trim() || (throws > 2 ? String(i + 1) : "");
            return (
              <g key={i}>
                <path d={`M14,${y} L30,${y}`} />
                <circle cx={12} cy={y} r={2.5} />
                {name && smallText("t", 17, y - 3, name)}
              </g>
            );
          })}
        </g>
      ))}
      {poles > 1 && link(-1, tip / 2, (poles - 1) * pitch + tip / 2)}
    </>
  );
}

/** Windings stack top-to-bottom on each side, pins 20 apart, 30 between windings, centered on the origin. */
export function xfmrGeometry(p: Part): { resolved: Resolved; draw: ReactNode } {
  const windings = p.windings?.length ? p.windings : [{ side: "L" as const, pins: ["1", "2"] }, { side: "R" as const, pins: ["3", "4"] }];
  const pins: Record<string, [number, number]> = {};
  const pinLabels: Record<string, string> = {};
  const parts: ReactNode[] = [];
  let maxH = 0;
  for (const side of ["L", "R"] as const) {
    const ws = windings.filter((w) => w.side === side);
    const height = ws.reduce((h, w) => h + Math.max(1, w.pins.length - 1) * 20, 0) + Math.max(0, ws.length - 1) * 30;
    maxH = Math.max(maxH, height);
    let y = -Math.round(height / 2 / 10) * 10;
    const px = side === "L" ? -50 : 50;
    const cx = side === "L" ? -12 : 12;
    const dir = side === "L" ? -1 : 1;
    for (const [wi, w] of ws.entries()) {
      const n = Math.max(2, w.pins.length);
      const y0 = y;
      const y1 = y + (n - 1) * 20;
      w.pins.forEach((name, i) => {
        const py = w.pins.length === 1 ? y0 : y0 + i * 20;
        pins[name] = [px, py];
        const tap = i === 0 || i === w.pins.length - 1 ? "" : " (tap)";
        pinLabels[name] = `${w.label ?? (side === "L" ? "primary" : "secondary")}${tap}`;
        parts.push(<path key={`${side}${wi}l${i}`} d={`M${px},${py} L${cx},${py}`} />);
      });
      let d = `M${cx},${y0}`;
      for (let b = 0; b < (y1 - y0) / 10; b++) d += ` a5,5 0 0 ${dir === 1 ? 0 : 1} 0,10`;
      parts.push(<path key={`${side}${wi}c`} d={d} />);
      if (w.label)
        parts.push(
          <text key={`${side}${wi}t`} x={side === "L" ? px + 4 : px - 4} y={y0 - 4} fontSize={8} stroke="none" fill="currentColor" textAnchor={side === "L" ? "start" : "end"}>
            {w.label}
          </text>,
        );
      y = y1 + 30;
    }
  }
  const half = Math.max(30, Math.round(maxH / 2) + 6);
  parts.push(<path key="core" d={`M-3,${-half} L-3,${half} M3,${-half} L3,${half}`} />);
  parts.push(
    <text key="ref" x={0} y={-half - 18} fontSize={11} fontWeight={700} stroke="none" fill="currentColor" textAnchor="middle">
      {p.ref}
    </text>,
    <text key="val" x={0} y={-half - 6} fontSize={9} stroke="none" fill="currentColor" textAnchor="middle">
      {p.value}
    </text>,
  );
  return { resolved: { pins, pinLabels, extent: Math.max(55, half + 30) }, draw: <>{parts}</> };
}

/** Rectangle with named pins on its sides, 20 apart; pin stubs 20 long. */
export function blockGeometry(p: Part): { resolved: Resolved; draw: ReactNode } {
  const bp = p.blockPins?.length ? p.blockPins : [{ name: "1", side: "L" as const }, { name: "2", side: "R" as const }];
  const count = (s: string) => bp.filter((b) => b.side === s).length;
  // wide enough for the value text plus pin labels on both sides
  const maxLabel = (side: string) => Math.max(0, ...bp.filter((b) => b.side === side).map((b) => (b.label ?? b.name).length));
  const textW = (p.value ?? "").length * 5 + (maxLabel("L") + maxLabel("R")) * 4.2 + 16;
  const w = Math.max(60, (Math.max(count("T"), count("B")) + 1) * 20, Math.ceil(textW / 20) * 20);
  const h = Math.max(40, (Math.max(count("L"), count("R")) + 1) * 20);
  const pins: Record<string, [number, number]> = {};
  const pinLabels: Record<string, string> = {};
  const parts: ReactNode[] = [<rect key="box" x={-w / 2} y={-h / 2} width={w} height={h} rx={3} />];
  const idx: Record<string, number> = { L: 0, R: 0, T: 0, B: 0 };
  for (const b of bp) {
    const i = ++idx[b.side];
    let pos: [number, number];
    let inner: [number, number];
    if (b.side === "L") { pos = [-w / 2 - 20, -h / 2 + i * 20]; inner = [-w / 2, pos[1]]; }
    else if (b.side === "R") { pos = [w / 2 + 20, -h / 2 + i * 20]; inner = [w / 2, pos[1]]; }
    else if (b.side === "T") { pos = [-w / 2 + i * 20, -h / 2 - 20]; inner = [pos[0], -h / 2]; }
    else { pos = [-w / 2 + i * 20, h / 2 + 20]; inner = [pos[0], h / 2]; }
    pins[b.name] = pos;
    pinLabels[b.name] = b.label ?? b.name;
    parts.push(<path key={`s${b.name}`} d={`M${pos[0]},${pos[1]} L${inner[0]},${inner[1]}`} />);
    const tx = b.side === "L" ? inner[0] + 3 : b.side === "R" ? inner[0] - 3 : inner[0];
    const ty = b.side === "T" ? inner[1] + 9 : b.side === "B" ? inner[1] - 3 : inner[1] + 3;
    parts.push(
      <text key={`t${b.name}`} x={tx} y={ty} fontSize={7} stroke="none" fill="currentColor" textAnchor={b.side === "L" ? "start" : b.side === "R" ? "end" : "middle"}>
        {b.label ?? b.name}
      </text>,
    );
  }
  parts.push(
    <text key="ref" x={0} y={-2} fontSize={10} fontWeight={700} stroke="none" fill="currentColor" textAnchor="middle">
      {p.ref}
    </text>,
    <text key="val" x={0} y={10} fontSize={8} stroke="none" fill="currentColor" textAnchor="middle">
      {p.value}
    </text>,
  );
  return { resolved: { pins, pinLabels, extent: Math.max(w, h) / 2 + 20 }, draw: <>{parts}</> };
}

/** Symbol definition with pins resolved for this specific part (generic kinds compute their own). */
export function symbolFor(p: Part): SymbolDef {
  const def = SYMBOLS[p.kind];
  if (!def.resolve) return def;
  const r = def.resolve(p);
  return { ...def, ...r, name: r.name ?? def.name };
}

/**
 * Something the editor can place: a kind of part, or a ready-made version of a general
 * one. The center-tapped transformers are each a "Transformer (any windings)" with the
 * windings filled in, the same as the catalog's amps use.
 */
export type Placeable = PartKind | "ot-ct" | "pt-hct" | "pot-2" | "pot-3" | "varcap" | "ef86" | "el84" | "rectifier-k";

const READY_MADE: Record<Exclude<Placeable, PartKind>, { kind: PartKind; name: string; defaults: Partial<Part> }> = {
  varcap: { kind: "capacitor", name: "Variable capacitor", defaults: { ref: "C", value: "0.01µF", low: "100pF" } },
  ef86: { kind: "pentode", name: "Pentode, small-signal (EF86)", defaults: { ref: "V1", value: "EF86" } },
  el84: { kind: "pentode", name: "Pentode, power (EL84)", defaults: { ref: "V2", value: "EL84" } },
  "rectifier-k": { kind: "rectifier", name: "Rectifier tube with cathode (EZ81)", defaults: { ref: "V3", value: "EZ81", cathode: true } },
  "pot-2": { kind: "pot", name: "Potentiometer (dual)", defaults: { ref: "VR", value: "1M audio", gangs: 2 } },
  "pot-3": { kind: "pot", name: "Potentiometer (triple)", defaults: { ref: "VR", value: "1M audio", gangs: 3 } },
  "ot-ct": {
    kind: "xfmr",
    name: "Output transformer (push-pull, center tap)",
    defaults: {
      ref: "OT",
      value: "8k : 8Ω",
      rating: "PP, 15W",
      windings: [
        { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
        { side: "R", pins: ["S1", "S2"], label: "8Ω" },
      ],
    },
  },
  "pt-hct": {
    kind: "xfmr",
    name: "Power transformer (filament center tap)",
    defaults: {
      ref: "PT",
      value: "325-0-325V",
      windings: [
        { side: "L", pins: ["P1", "P2"], label: "117V" },
        { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
        { side: "R", pins: ["F1", "F2"], label: "5V" },
        { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      ],
    },
  },
};

export function placeable(k: Placeable): { kind: PartKind; name: string; defaults: Partial<Part> } {
  if (k === "mswitch") return { kind: k, name: SYMBOLS[k].name, defaults: { ...SYMBOLS[k].defaults, poles: 2, throws: 2 } };
  return k in READY_MADE ? READY_MADE[k as keyof typeof READY_MADE] : { kind: k as PartKind, name: SYMBOLS[k as PartKind].name, defaults: SYMBOLS[k as PartKind].defaults };
}

export const PALETTE: Placeable[] = [
  "resistor",
  "capacitor",
  "varcap",
  "ecap",
  "pot",
  "pot-2",
  "pot-3",
  "diode",
  "triode",
  "pentode",
  "ef86",
  "el84",
  "rectifier",
  "rectifier-k",
  "ot",
  "ot-ct",
  "pt",
  "pt-hct",
  "choke",
  "jack",
  "jacksw",
  "speaker",
  "fuse",
  "switch",
  "spdt",
  "mswitch",
  "acin",
  "lamp",
  "ground",
  "junction",
  "netlabel",
  "xfmr",
  "block",
];
