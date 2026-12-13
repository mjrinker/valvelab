import type { Layout, LayoutWire, WireColor } from "@/lib/layout/types";

let n = 0;
const w = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({
  id: `L${++n}`,
  a,
  b,
  color,
  ...extra,
});

/**
 * Interim 5F1-style layout drawn by ValveLab. To be replaced by a transcription
 * of the original Fender 5F1 layout once it's uploaded.
 * View: looking into the upturned chassis. Front panel along the bottom edge.
 * Main board columns (x = 1.0 + 0.6·(col−1)), rows t (y=3.4) and b (y=4.4).
 */
export const layout5F1: Layout = {
  title: "5F1-style wiring layout",
  source: {
    kind: "valvelab",
    note: "Interim layout drawn by ValveLab from the schematic. Part positions differ from the original Fender 5F1 layout, which will replace this once it's transcribed.",
  },
  chassis: { w: 14, h: 8, frontLabel: "FRONT PANEL", rearLabel: "REAR (transformers & tubes on top of chassis)" },
  boards: [
    { id: "MB", kind: "eyelet", label: "Main board", x: 1.0, y: 3.4, rows: ["t", "b"], cols: 12, pitch: 0.6, rowPitch: 1.0 },
    { id: "PB", kind: "eyelet", label: "Filter board", x: 9.4, y: 3.4, rows: ["t", "b"], cols: 6, pitch: 0.6, rowPitch: 1.0 },
  ],
  fixtures: [
    {
      id: "V1",
      kind: "noval",
      label: "V1 12AX7",
      x: 2.4,
      y: 1.5,
      part: "V1a",
      pinMap: { "1": "V1a.P", "2": "V1a.G", "3": "V1a.K", "6": "V1b.P", "7": "V1b.G", "8": "V1b.K" },
      note: "Pins 4+5 tied (one heater leg), pin 9 the other leg.",
    },
    { id: "V2", kind: "octal", label: "V2 6V6GT", x: 5.4, y: 1.5, part: "V2", pinMap: { "3": "V2.P", "4": "V2.G2", "5": "V2.G1", "8": "V2.K" }, note: "Pins 2 and 7 are the heater." },
    { id: "V3", kind: "octal", label: "V3 5Y3GT", x: 8.4, y: 1.5, part: "V3", pinMap: { "2": "V3.F1", "4": "V3.P1", "6": "V3.P2", "8": "V3.F2" } },
    {
      id: "OT",
      kind: "transformer",
      label: "Output transformer",
      x: 6.9,
      y: 1.2,
      w: 1.2,
      h: 0.9,
      part: "OT",
      leads: [
        { name: "blue", color: "blue", label: "blue (plate)" },
        { name: "red", color: "red", label: "red (B+)" },
        { name: "hot", color: "yellow", label: "secondary 8Ω" },
        { name: "com", color: "black", label: "secondary common" },
      ],
      pinMap: { blue: "OT.P", red: "OT.BP", hot: "OT.S1", com: "OT.S2" },
    },
    {
      id: "PT",
      kind: "transformer",
      label: "Power transformer",
      x: 11.4,
      y: 1.2,
      w: 2.6,
      h: 1.4,
      part: "PT",
      leads: [
        { name: "black", color: "black", label: "black (primary)" },
        { name: "white", color: "white", label: "white (primary)" },
        { name: "red1", color: "red", label: "red (HV)" },
        { name: "redyel", color: "redyellow", label: "red/yellow (HV center tap)" },
        { name: "red2", color: "red", label: "red (HV)" },
        { name: "yel1", color: "yellow", label: "yellow (5V)" },
        { name: "yel2", color: "yellow", label: "yellow (5V)" },
        { name: "grn1", color: "green", label: "green (6.3V)" },
        { name: "grn2", color: "green", label: "green (6.3V)" },
      ],
      pinMap: { black: "PT.L", white: "PT.N", red1: "PT.HV1", redyel: "PT.HVCT", red2: "PT.HV2", yel1: "PT.R1", yel2: "PT.R2", grn1: "PT.H1", grn2: "PT.H2" },
      note: "Lead colors vary by manufacturer. Check your transformer's datasheet.",
    },
    { id: "J1", kind: "jack", label: "Input", x: 1.2, y: 7.3, part: "J1", pinMap: { tip: "J1.T", sleeve: "J1.S" } },
    { id: "VR1", kind: "pot", label: "Volume", x: 3.0, y: 7.3, part: "VR1", pinMap: { "1": "VR1.ccw", "2": "VR1.w", "3": "VR1.cw" } },
    { id: "SJ", kind: "jack", label: "Speaker", x: 6.6, y: 7.3, part: "SPK", pinMap: { tip: "SPK.+", sleeve: "SPK.-" } },
    { id: "F1", kind: "fuse", label: "Fuse", x: 9.8, y: 7.3, part: "F1", pinMap: { "1": "F1.1", "2": "F1.2" } },
    { id: "SW1", kind: "switch", label: "Power", x: 10.9, y: 7.3, part: "SW1", pinMap: { "1": "SW1.1", "2": "SW1.2" } },
    { id: "IEC", kind: "iec", label: "AC inlet", x: 12.6, y: 7.3, part: "AC", pinMap: { L: "AC.L", N: "AC.N", E: "AC.E" } },
    { id: "GL1", kind: "groundlug", label: "Ground lug (board bus)", x: 7.95, y: 4.95, pinMap: {} },
    { id: "GL2", kind: "groundlug", label: "Ground lug (input/volume)", x: 2.1, y: 6.3, pinMap: {} },
    { id: "GL3", kind: "groundlug", label: "Ground lug (speaker jack)", x: 7.3, y: 6.3, pinMap: {} },
    { id: "GL4", kind: "groundlug", label: "Ground lug (filter caps)", x: 13.0, y: 4.8, pinMap: {} },
    { id: "GL5", kind: "groundlug", label: "Safety earth bolt", x: 13.4, y: 6.3, pinMap: {}, note: "Mains earth only. Its own bolt, star washer and lock nut." },
    { id: "GL6", kind: "groundlug", label: "Ground lug (PT center tap)", x: 12.9, y: 2.95, pinMap: {} },
  ],
  placements: [
    { part: "R2", leads: { "1": "MB.t1", "2": "MB.b1" } },
    { part: "R1", leads: { "1": "MB.t2", "2": "MB.b2" } },
    { part: "R4", leads: { "1": "MB.t3", "2": "MB.b3" } },
    { part: "C1", leads: { "+": "MB.t4", "-": "MB.b4" } },
    { part: "R8", leads: { "1": "MB.t5", "2": "MB.b5" } },
    { part: "R3", leads: { "1": "MB.t6", "2": "MB.b6" } },
    { part: "C2", leads: { "1": "MB.b7", "2": "MB.t7" } },
    { part: "R5", leads: { "1": "MB.t8", "2": "MB.b8" } },
    { part: "C3", leads: { "1": "MB.b9", "2": "MB.t9" } },
    { part: "R6", leads: { "1": "MB.t10", "2": "MB.b10" } },
    { part: "R7", leads: { "1": "MB.t11", "2": "MB.b11" } },
    { part: "C4", leads: { "+": "MB.t12", "-": "MB.b12" } },
    { part: "C5", leads: { "+": "PB.t2", "-": "PB.b2" } },
    { part: "R9", leads: { "1": "PB.t2", "2": "PB.t4" } },
    { part: "C6", leads: { "+": "PB.t4", "-": "PB.b4" } },
    { part: "R10", leads: { "1": "PB.t4", "2": "PB.t6" } },
    { part: "C7", leads: { "+": "PB.t6", "-": "PB.b6" } },
  ],
  wires: [
    // Input
    w("J1.tip", "MB.t1", "yellow", { style: "shielded", via: [[0.7, 6.85], [0.7, 3.4]], note: "Shielded; ground the shield at the jack end only." }),
    w("MB.t1", "MB.t2", "bare"),
    w("MB.b2", "V1.2", "yellow"),
    w("J1.sleeve", "GL2.g", "black"),
    // V1 cathodes + feedback
    w("MB.t3", "MB.t4", "bare"),
    w("MB.t4", "MB.t5", "bare"),
    w("MB.t3", "V1.3", "yellow"),
    w("V1.3", "V1.8", "bare", { note: "Jumper across the socket: both cathodes." }),
    w("SJ.tip", "MB.b5", "yellow", { via: [[6.45, 5.25], [3.4, 5.25]], note: "Negative feedback from the speaker jack." }),
    // V1a plate → volume
    w("MB.b6", "MB.b7", "bare"),
    w("MB.b6", "V1.1", "yellow"),
    w("MB.t7", "VR1.3", "yellow"),
    w("VR1.2", "V1.7", "yellow", { style: "shielded" }),
    w("VR1.1", "GL2.g", "black"),
    // B+3 to the plate resistors
    w("MB.t6", "MB.t8", "red", { via: [[4.0, 3.05], [5.2, 3.05]] }),
    w("PB.t6", "MB.t6", "red", { via: [[12.4, 3.05], [4.0, 3.05]] }),
    // V1b plate → V2 grid
    w("MB.b8", "MB.b9", "bare"),
    w("MB.b8", "V1.6", "yellow", { via: [[4.9, 3.0]] }),
    w("MB.t9", "MB.t10", "bare"),
    w("MB.t10", "V2.5", "yellow"),
    // V2 cathode
    w("MB.t11", "MB.t12", "bare"),
    w("MB.t11", "V2.8", "yellow", { via: [[6.2, 1.0]] }),
    // V2 screen and plate, OT
    w("PB.t4", "V2.4", "red"),
    w("V2.3", "OT.blue", "blue"),
    w("OT.red", "PB.t2", "red"),
    w("OT.hot", "SJ.tip", "yellow", { via: [[8.3, 2.3], [8.3, 5.6], [6.45, 5.6]], style: "twisted" }),
    w("OT.com", "SJ.sleeve", "black", { via: [[8.45, 2.3], [8.45, 5.75], [6.75, 5.75]], style: "twisted" }),
    w("SJ.sleeve", "GL3.g", "black"),
    // Main board ground bus
    w("MB.b1", "MB.b3", "bare", { via: [[1.0, 4.8], [2.2, 4.8]] }),
    w("MB.b3", "MB.b4", "bare", { via: [[2.2, 4.8], [2.8, 4.8]] }),
    w("MB.b4", "MB.b10", "bare", { via: [[2.8, 4.8], [6.4, 4.8]] }),
    w("MB.b10", "MB.b11", "bare", { via: [[6.4, 4.8], [7.0, 4.8]] }),
    w("MB.b11", "MB.b12", "bare", { via: [[7.0, 4.8], [7.6, 4.8]] }),
    w("MB.b12", "GL1.g", "bare", { via: [[7.6, 4.8], [7.95, 4.8]] }),
    // Filter board ground
    w("PB.b2", "PB.b4", "bare", { via: [[10.0, 4.8], [11.2, 4.8]] }),
    w("PB.b4", "PB.b6", "bare", { via: [[11.2, 4.8], [12.4, 4.8]] }),
    w("PB.b6", "GL4.g", "bare", { via: [[12.4, 4.8]] }),
    // Rectifier and HV
    w("PT.red1", "V3.4", "red"),
    w("PT.red2", "V3.6", "red"),
    w("PT.redyel", "GL6.g", "redyellow"),
    w("PT.yel1", "V3.2", "yellow"),
    w("PT.yel2", "V3.8", "yellow"),
    w("V3.8", "PB.t2", "red", { note: "B+ is taken from the 5Y3 filament (pin 8)." }),
    // Mains: along the side wall, away from signal wiring
    w("IEC.L", "F1.1", "brown", { via: [[12.35, 6.3], [9.67, 6.3]] }),
    w("F1.2", "SW1.1", "brown"),
    w("SW1.2", "PT.black", "black", { via: [[11.03, 6.0], [13.7, 6.0], [13.7, 2.5], [10.36, 2.5]], style: "twisted" }),
    w("IEC.N", "PT.white", "white", { via: [[12.6, 6.1], [13.8, 6.1], [13.8, 2.6], [10.62, 2.6]], style: "twisted" }),
    w("IEC.E", "GL5.g", "greenyellow", { note: "Safety earth: its own bolt, nothing else on it." }),
    // Heaters: tightly twisted pair, pushed into the chassis corners
    w("PT.grn1", "V2.2", "green", { via: [[12.18, 2.75], [6.1, 2.75], [6.1, 1.339]], style: "twisted" }),
    w("PT.grn2", "V2.7", "green", { via: [[12.44, 2.85], [4.7, 2.85], [4.7, 1.339]], style: "twisted" }),
    w("V2.7", "V1.4", "green", { style: "twisted" }),
    w("V2.2", "V1.9", "green", { via: [[5.788, 0.75], [2.206, 0.75]], style: "twisted" }),
    w("V1.4", "V1.5", "bare"),
  ],
  notes: [
    { x: 0.3, y: 0.15, w: 6, text: "Sockets are drawn from the solder side (bottom view). Pins count clockwise from the key." },
    { x: 3.75, y: 6.0, w: 2.4, text: "Pot lugs: 1 = CCW end (ground), 2 = wiper, 3 = CW end." },
  ],
};
