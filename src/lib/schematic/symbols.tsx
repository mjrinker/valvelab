import type { ReactNode } from "react";
import type { PartKind, Rotation } from "./types";

type LabelPos = { x: number; y: number; anchor: "start" | "middle" | "end" };

export interface SymbolDef {
  name: string;
  category: "Passive" | "Tubes" | "Magnetics" | "I/O" | "Power" | "Wiring";
  /** Pin offsets at rotation 0 */
  pins: Record<string, [number, number]>;
  pinLabels?: Record<string, string>;
  /** Rough radius used for bounds + hit area */
  extent: number;
  /** Drawing at rotation 0 in local coords, stroke = currentColor */
  draw: () => ReactNode;
  /** Where the ref/value text goes (unrotated, relative to part origin) */
  label?: (rot: Rotation) => LabelPos | null;
  defaults: { ref?: string; value?: string; rating?: string; label?: string };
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
    draw: () => <path d="M-30,0 L-4,0 M-4,-10 L-4,10 M4,-10 L4,10 M4,0 L30,0" />,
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
    draw: () => (
      <>
        <path d={zigzag} />
        <path d="M0,-20 L0,-9 M-4,-14 L0,-8 L4,-14" />
      </>
    ),
    label: (rot) =>
      rot === 0
        ? { x: 0, y: 20, anchor: "middle" }
        : rot === 90
          ? { x: -14, y: -4, anchor: "end" }
          : rot === 180
            ? { x: 0, y: -26, anchor: "middle" }
            : { x: 14, y: -4, anchor: "start" },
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
        <path d="M-10,12 L-10,15 L10,15 M0,15 L0,40" />
      </>
    ),
    label: () => ({ x: 30, y: -6, anchor: "start" }),
    defaults: { ref: "V1a", value: "12AX7" },
  },
  pentode: {
    name: "Power pentode / beam tetrode",
    category: "Tubes",
    pins: { P: [0, -40], G1: [-40, 0], G2: [40, -10], K: [0, 40] },
    pinLabels: { P: "plate", G1: "control grid", G2: "screen grid", K: "cathode" },
    extent: 40,
    draw: () => (
      <>
        <circle r={28} />
        <path d="M0,-40 L0,-16 M-12,-16 L12,-16" />
        <path d="M40,-10 L22,-10 L22,-4" />
        <path d="M-16,-4 L22,-4" strokeDasharray="3 3" />
        <path d="M-40,0 L-22,0 L-22,6" />
        <path d="M-22,6 L16,6" strokeDasharray="3 3" />
        <path d="M-12,16 L12,16 M0,16 L0,40" />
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
    draw: () => (
      <>
        <circle r={27} />
        <path d="M-20,-40 L-20,-14 M-28,-14 L-12,-14 M20,-40 L20,-14 M12,-14 L28,-14" />
        <path d="M-10,40 L-10,14 L0,4 L10,14 L10,40" />
      </>
    ),
    label: () => ({ x: 34, y: 2, anchor: "start" }),
    defaults: { ref: "V3", value: "5Y3GT" },
  },
  ot: {
    name: "Output transformer",
    category: "Magnetics",
    pins: { P: [-40, -20], BP: [-40, 20], S1: [40, -20], S2: [40, 20] },
    pinLabels: { P: "primary (plate)", BP: "primary (B+)", S1: "secondary hot", S2: "secondary common" },
    extent: 44,
    draw: () => (
      <>
        <path d={`M-40,-20 L-10,-20 ${coil(-10, -20, 4, -1).replace("M-10,-20", "")} M-10,20 L-40,20`} />
        <path d={`M40,-20 L10,-20 ${coil(10, -20, 4, 1).replace("M10,-20", "")} M10,20 L40,20`} />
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
        <path d={`M-50,-20 L-12,-20 ${coil(-12, -20, 4, -1).replace("M-12,-20", "")} M-12,20 L-50,20`} />
        <path d={`M50,-60 L12,-60 ${coil(12, -60, 4, 1).replace("M12,-60", "")} M12,-20 L50,-20 M17,-40 L50,-40`} />
        <path d={`M50,0 L12,0 ${coil(12, 0, 2, 1).replace("M12,0", "")} M12,20 L50,20`} />
        <path d={`M50,40 L12,40 ${coil(12, 40, 2, 1).replace("M12,40", "")} M12,60 L50,60`} />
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
    label: (rot) => (rot === 0 || rot === 180 ? { x: 0, y: -18, anchor: "middle" } : { x: 16, y: -4, anchor: "start" }),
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
        <path d="M30,0 L-2,0 L-8,-6 L-14,0 M30,20 L-20,20" />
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
};

export const PALETTE: PartKind[] = [
  "resistor",
  "capacitor",
  "ecap",
  "pot",
  "diode",
  "triode",
  "pentode",
  "rectifier",
  "ot",
  "pt",
  "choke",
  "jack",
  "speaker",
  "fuse",
  "switch",
  "acin",
  "lamp",
  "ground",
  "junction",
  "netlabel",
];
