/**
 * Fender Princeton 5D2 — transcribed from the original Fender schematic (page 1) and
 * layout drawing (page 2) of Amps1/Fender/Princeton/5D2 WPTw3.pdf (both marked "J-ED").
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 * Layout positions are page inches off the layout page rendered at 100 dpi. Holes and
 * grommets the wires pass through are drawn as bend points; wires the drawing shows
 * dashed (under the board) are drawn as straight runs between the same terminals.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { Layout, LayoutWire, WireColor } from "@/lib/layout/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

/* ======================= Schematic ======================= */

let wn = 0;
const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({ id, kind, x, y, rot, ...extra });
const w = (a: string, b: string, extra: Partial<Wire> = {}): Wire => ({ id: `w${++wn}`, a, b, ...extra });
const gnd = (id: string, x: number, y: number) => p("ground", id, x, y, 0);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string, voltage?: string) =>
  p("netlabel", id, x, y, rot, { label, voltages: voltage ? { net: voltage } : undefined });

const parts: Part[] = [
  /* ---- Inputs ---- */
  p("jacksw", "J1", 70, 320, 0, { ref: "J1", value: "Input 1", role: "Input jack. Its switch contact grounds the input when nothing is plugged in." }),
  p("jacksw", "J2", 70, 420, 0, { ref: "J2", value: "Input 2", role: "Input jack. Its switch contact grounds the input when nothing is plugged in." }),
  gnd("G1", 100, 360),
  gnd("G2", 100, 460),
  gnd("G1s", 130, 300),
  gnd("G2s", 130, 400),
  p("resistor", "R1", 200, 320, 0, { ref: "R1", value: "68K", rating: "1/2W", role: "Input 1 mixing resistor." }),
  p("resistor", "R2", 200, 420, 0, { ref: "R2", value: "68K", rating: "1/2W", role: "Input 2 mixing resistor." }),
  jn("JG1", 260, 370),
  p("capacitor", "C1", 310, 370, 0, { ref: "C1", value: ".02µF", rating: "600V", role: "Input coupling cap to the first grid." }),
  jn("JG", 370, 370),
  p("resistor", "R3", 370, 430, 90, { ref: "R3", value: "10 MEG", rating: "1/2W", role: "V1a grid leak: with the cathode grounded, this stage runs on grid-leak (contact) bias." }),
  gnd("G3", 370, 480),

  /* ---- V1a ---- */
  p("triode", "V1a", 450, 370, 0, {
    ref: "V1a",
    value: "12AX7",
    role: "First gain stage, cathode grounded (grid-leak bias).",
    pinNums: { P: "1", G: "2", K: "3" },
    voltages: { P: "+100V", G: "-.5V" },
  }),
  gnd("G4", 450, 430),
  p("resistor", "R4", 450, 260, 90, { ref: "R4", value: "220K", rating: "1/2W", role: "V1a plate load." }),
  nl("NB3a", 450, 210, 270, "B+3", "+250V"),
  jn("JP1", 450, 310),
  p("capacitor", "C2", 510, 310, 0, { ref: "C2", value: ".02µF", rating: "600V", role: "Coupling cap from V1a to the tone and volume network." }),
  jn("JN", 580, 310),

  /* ---- Tone and volume ---- */
  p("capacitor", "C4", 580, 90, 90, { ref: "C4", value: ".005µF", rating: "600V", role: "Treble-cut cap from the top of the tone control to ground." }),
  gnd("G5", 620, 60),
  p("pot", "VR2", 580, 170, 90, { ref: "VR2", value: "1 MEG", role: "Tone control. The AC power switch (SW1) is mounted on the back of this pot." }),
  p("capacitor", "C3", 580, 260, 90, { ref: "C3", value: "220 MMF", role: "220pF (\"MMF\" = µµF) from the coupling cap to the bottom of the tone control." }),
  p("resistor", "R5", 580, 370, 90, { ref: "R5", value: "1 MEG", rating: "1/2W", role: "Series resistor from the coupling cap to the top of the volume control." }),
  p("pot", "VR1", 580, 460, 90, { ref: "VR1", value: "1 MEG", role: "Volume control." }),
  gnd("G6", 580, 520),
  jn("JW1", 650, 170),
  jn("JWg", 650, 320),
  jn("JW2", 650, 460),

  /* ---- V1b ---- */
  p("triode", "V1b", 700, 320, 0, {
    ref: "V1b",
    value: "12AX7",
    role: "Second gain stage. Its grid is fed by both the tone and the volume wipers.",
    pinNums: { P: "6", G: "7", K: "8" },
    voltages: { P: "+150V", K: "+1.3V" },
  }),
  p("resistor", "R6", 700, 410, 90, { ref: "R6", value: "1500", rating: "1/2W", role: "V1b cathode resistor (unbypassed). There is no negative feedback on the 5D2." }),
  gnd("G7", 700, 460),
  p("resistor", "R7", 700, 210, 90, { ref: "R7", value: "100K", rating: "1/2W", role: "V1b plate load." }),
  nl("NB3b", 700, 160, 270, "B+3", "+250V"),
  jn("JP3", 700, 260),
  p("capacitor", "C5", 770, 260, 0, { ref: "C5", value: ".02µF", rating: "600V", role: "Coupling cap to the 6V6 grid." }),
  jn("JG2", 830, 260),
  p("resistor", "R8", 830, 320, 90, { ref: "R8", value: "250K", rating: "1/2W", role: "6V6 grid-leak resistor." }),
  gnd("G8", 830, 370),

  /* ---- Power stage ---- */
  p("pentode", "V2", 890, 260, 0, {
    ref: "V2",
    value: "6V6GT",
    role: "Single-ended class-A power tube, cathode biased. Its screen is fed from the preamp node (B+3) on the 5D2.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { K: "+15V" },
  }),
  nl("NB3d", 960, 250, 0, "B+3", "+250V"),
  p("resistor", "R9", 890, 350, 90, { ref: "R9", value: "470", rating: "1W", role: "6V6 cathode (bias) resistor. Fender doesn't mark a wattage; use at least 1W." }),
  p("ecap", "C6", 950, 350, 90, { ref: "C6", value: "25µF", rating: "25V", role: "6V6 cathode bypass." }),
  gnd("G9", 890, 400),
  gnd("G10", 950, 400),
  p("ot", "OT", 1030, 190, 0, { ref: "OT", value: "OT", rating: "single-ended", role: "Single-ended output transformer (blue lead to the 6V6 plate, red to B+2)." }),
  nl("NB2a", 960, 210, 180, "B+2", "+335V"),
  jn("JS1", 1090, 170),
  jn("JS2", 1090, 210),
  gnd("G11", 1090, 230),
  p("jacksw", "J3", 1110, 300, 0, { ref: "J3", value: "Spkr. jack", role: "Speaker jack. With no plug in, its switch contact shorts the OT secondary to ground." }),
  gnd("G12", 1180, 340),
  p("speaker", "SPK", 1260, 300, 0, { ref: "SPK", value: "Speaker", role: "Speaker, plugged into the speaker jack. Match the OT's secondary impedance." }),

  /* ---- Mains ---- */
  p("block", "AC", 60, 740, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  p("switch", "SW1", 190, 700, 0, { ref: "SW1", value: "AC switch", role: "Power switch, mounted on the tone pot." }),
  p("fuse", "F1", 190, 780, 0, { ref: "F1", value: "2 AMP", role: "Mains fuse (2A in the original, for 117V)." }),
  jn("JDC", 260, 780),
  p("capacitor", "C10", 260, 830, 90, {
    ref: "C10",
    value: ".05µF",
    rating: "600V",
    role: "Line-to-chassis \"death cap\". It can put mains voltage on the chassis if it fails: leave it out of a modern build with a grounded cord.",
  }),
  gnd("G13", 260, 880),

  /* ---- Power transformer & rectifier ---- */
  p("xfmr", "PT", 380, 780, 0, {
    ref: "PT",
    value: "Princeton PT",
    role: "Power transformer: 117V primary; HV secondary with grounded center tap; 5V rectifier winding; 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "117V" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G14", 450, 730),
  p("rectifier", "V3", 560, 650, 0, { ref: "V3", value: "5Y3GT", role: "Full-wave rectifier; B+ is taken from the filament.", pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  gnd("G15", 450, 830),
  p("lamp", "PL1", 480, 900, 90, { ref: "PL1", value: "Pilot lite", role: "Pilot light on the 6.3V heater line (shown on the layout)." }),
  gnd("G16", 480, 950),

  /* ---- Filter string ---- */
  jn("JB1", 680, 690),
  p("ecap", "C7", 680, 740, 90, { ref: "C7", value: "8µF", rating: "450V", role: "First filter (reservoir) cap." }),
  gnd("G17", 680, 790),
  p("resistor", "R10", 750, 690, 0, { ref: "R10", value: "470", rating: "1W", role: "Dropping resistor to the output transformer supply (B+2). Fender doesn't mark a wattage." }),
  jn("JB2", 810, 690),
  p("ecap", "C8", 810, 740, 90, { ref: "C8", value: "8µF", rating: "450V", role: "Second filter cap: B+2 for the output transformer." }),
  gnd("G18", 810, 790),
  nl("NB2b", 810, 660, 270, "B+2", "+335V"),
  p("resistor", "R11", 880, 690, 0, { ref: "R11", value: "20K", rating: "1W", role: "Dropping resistor to the screen and preamp supply (B+3). Fender doesn't mark a wattage." }),
  jn("JB3", 940, 690),
  p("ecap", "C9", 940, 740, 90, { ref: "C9", value: "8µF", rating: "450V", role: "Screen and preamp filter cap (B+3)." }),
  gnd("G19", 940, 790),
  nl("NB3c", 940, 660, 270, "B+3", "+250V"),
];

wn = 0;
const wires: Wire[] = [
  // inputs
  w("J1.T", "R1.1"),
  w("J1.S", "G1.g"),
  w("J1.SW", "G1s.g", { via: [[130, 300]] }),
  w("J2.T", "R2.1"),
  w("J2.S", "G2.g"),
  w("J2.SW", "G2s.g", { via: [[130, 400]] }),
  w("R1.2", "JG1.j"),
  w("R2.2", "JG1.j"),
  w("JG1.j", "C1.1"),
  w("C1.2", "JG.j"),
  w("JG.j", "R3.1"),
  w("R3.2", "G3.g"),
  w("JG.j", "V1a.G"),
  // V1a
  w("V1a.K", "G4.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R4.2"),
  w("R4.1", "NB3a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "JN.j"),
  // tone and volume
  w("JN.j", "C3.2"),
  w("C3.1", "VR2.ccw"),
  w("VR2.cw", "C4.2"),
  w("C4.1", "G5.g", { route: "hv" }),
  w("JN.j", "R5.1"),
  w("R5.2", "VR1.cw"),
  w("VR1.ccw", "G6.g"),
  w("VR2.w", "JW1.j"),
  w("VR1.w", "JW2.j"),
  w("JW1.j", "JWg.j"),
  w("JW2.j", "JWg.j"),
  w("JWg.j", "V1b.G"),
  // V1b
  w("V1b.K", "R6.1"),
  w("R6.2", "G7.g"),
  w("V1b.P", "JP3.j"),
  w("JP3.j", "R7.2"),
  w("R7.1", "NB3b.n"),
  w("JP3.j", "C5.1"),
  w("C5.2", "JG2.j"),
  w("JG2.j", "R8.1"),
  w("R8.2", "G8.g"),
  w("JG2.j", "V2.G1"),
  // power stage
  w("V2.G2", "NB3d.n"),
  w("V2.K", "R9.1"),
  w("R9.1", "C6.+"),
  w("R9.2", "G9.g"),
  w("C6.-", "G10.g"),
  w("V2.P", "OT.P", { route: "vh" }),
  w("OT.BP", "NB2a.n"),
  w("OT.S1", "JS1.j"),
  w("OT.S2", "JS2.j"),
  w("JS2.j", "G11.g"),
  w("JS1.j", "J3.T", { via: [[1160, 170], [1160, 300]] }),
  w("J3.SW", "G12.g", { via: [[1180, 280]] }),
  w("J3.S", "G12.g", { via: [[1180, 320]] }),
  w("J3.T", "SPK.+", { via: [[1200, 300], [1200, 280]] }),
  w("SPK.-", "G12.g", { via: [[1210, 320], [1210, 340]] }),
  // mains
  w("AC.L", "SW1.1"),
  w("AC.N", "F1.1"),
  w("SW1.2", "PT.P1"),
  w("F1.2", "JDC.j"),
  w("JDC.j", "PT.P2", { route: "vh" }),
  w("JDC.j", "C10.1"),
  w("C10.2", "G13.g"),
  // rectifier
  w("PT.HV1", "V3.P1", { via: [[480, 710], [480, 590], [540, 590]] }),
  w("PT.HV2", "V3.P2", { via: [[500, 750], [500, 580], [580, 580]] }),
  w("PT.HVCT", "G14.g"),
  w("PT.F1", "V3.F1", { via: [[520, 780], [520, 710], [550, 710]] }),
  w("PT.F2", "V3.F2", { via: [[600, 800], [600, 710], [570, 710]] }),
  w("V3.F2", "JB1.j"),
  // heaters
  w("PT.H1", "G15.g"),
  w("PT.H2", "PL1.1", { via: [[480, 850]] }),
  w("PL1.2", "G16.g"),
  // filter string
  w("JB1.j", "C7.+"),
  w("C7.-", "G17.g"),
  w("JB1.j", "R10.1"),
  w("R10.2", "JB2.j"),
  w("JB2.j", "C8.+"),
  w("C8.-", "G18.g"),
  w("JB2.j", "NB2b.n"),
  w("JB2.j", "R11.1"),
  w("R11.2", "JB3.j"),
  w("JB3.j", "C9.+"),
  w("C9.-", "G19.g"),
  w("JB3.j", "NB3c.n"),
];

const schematic: Schematic = {
  title: "Fender Princeton 5D2",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 560,
      y: 880,
      width: 420,
      text: "6.3V winding (PT H2) feeds all heaters (\"to all 6.3 volt filaments\"); the other side (H1) is grounded. The pilot lite is shown on the layout. Per the layout: V1 (12AX7) pins 4+5 tied to H2, pin 9 to ground; V2 (6V6GT) pin 7 to H2, pin 2 to ground.",
    },
    { id: "a2", x: 660, y: 600, width: 120, text: "+340V at the first filter cap." },
    { id: "a3", x: 40, y: 40, width: 560, text: "Voltages from Fender's layout drawing: read to ground with an electronic voltmeter, values ±20%." },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });

/** Main eyelet board: eyelets measured off the drawing (page inches). */
const MB = {
  // top row (y ≈ 5.77)
  tCA: [6.82, 5.77], // 8µF (+340V) ground end
  tCB: [7.87, 5.77], // 8µF (+335V) ground end
  tCC: [8.9, 5.77], // 8µF (+250V) ground end
  tA: [9.8, 5.77], // ground node: 25µF, 470, 250K
  tG2: [10.96, 5.77], // 6V6 grid node: 250K, .02
  t220: [11.98, 5.77], // 220 MMF, to the tone control
  t1M: [12.55, 5.77], // 1 MEG, to the volume control
  tG: [13.12, 5.77], // ground node: 1500 (V1b), 10 MEG
  tIn1: [13.72, 5.77], // 68K from input 1
  tIn2: [14.02, 5.77], // 68K from input 2
  // bottom row (y ≈ 9.08)
  bB1: [6.75, 9.08], // +340V
  bB2: [7.85, 9.08], // +335V
  bB3: [8.92, 9.08], // +250V
  bK2: [9.82, 9.08], // +15V 6V6 cathode
  bP2: [10.98, 9.08], // +150V V1b plate
  bP1: [12.35, 9.08], // +100V V1a plate
  bK1: [12.98, 9.08], // +1.3V V1b cathode
  bG1: [13.86, 9.08], // V1a grid
} as Record<string, [number, number]>;

const layout: Layout = {
  title: "Fender 5D2 layout",
  source: { kind: "manufacturer", maker: "Fender", reference: "Fender \"Princeton\" Layout, Model 5D2, J-ED (Amps1/Fender/Princeton/5D2 WPTw3.pdf, page 2)" },
  notToScale: true,
  chassis: { x: 0.55, y: 1.75, w: 13.95, h: 11.2, rearLabel: "Controls & jacks (top of drawing)", frontLabel: "Tube sockets (bottom of drawing)", folds: [{ y: 4.85 }, { y: 9.95 }], panels: [{ x: 0.8, y: 2.1, label: "Control panel" }, { x: 0.8, y: 5.2, label: "Chassis pan" }, { x: 7.0, y: 10.25, label: "Tube panel" }] },
  boards: [{ id: "MB", kind: "eyelet", label: "Eyelet board", rect: [6.0, 5.48, 8.4, 3.9], terminals: MB }],
  fixtures: [
    { id: "V3", kind: "octal", label: "5Y3GT", x: 4.18, y: 11.58, rot: 125, part: "V3", pinMap: { "2": "V3.F1", "4": "V3.P1", "6": "V3.P2", "8": "V3.F2" } },
    { id: "V2", kind: "octal", label: "6V6GT", x: 9.4, y: 11.58, rot: 220, part: "V2", pinMap: { "3": "V2.P", "4": "V2.G2", "5": "V2.G1", "8": "V2.K" } },
    { id: "V1", kind: "noval", label: "12AX7", x: 12.25, y: 11.58, rot: 54, part: "V1a", pinMap: { "1": "V1a.P", "2": "V1a.G", "3": "V1a.K", "6": "V1b.P", "7": "V1b.G", "8": "V1b.K" } },
    {
      id: "PT",
      kind: "transformer",
      label: "PT",
      shape: "circle",
      x: 3.63,
      y: 7.39,
      w: 0.5,
      part: "PT",
      leads: [
        { name: "grn2", color: "green", label: "green (6.3V, to pilot)", at: [-0.1, -0.3] },
        { name: "blk1", color: "black", label: "black (primary, to fuse)", at: [0.08, -0.3] },
        { name: "blk2", color: "black", label: "black (primary, to switch)", at: [0.25, -0.2] },
        { name: "grn1", color: "green", label: "green (6.3V, grounded side)", at: [-0.3, 0.08] },
        { name: "redyel", color: "redyellow", label: "red/yellow (HV center tap)", at: [-0.25, 0.2] },
        { name: "yel1", color: "yellow", label: "yellow (5V)", at: [-0.2, 0.28] },
        { name: "red1", color: "red", label: "red (HV)", at: [-0.07, 0.3] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.08, 0.3] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [0.22, 0.22] },
      ],
      pinMap: { blk1: "PT.P2", blk2: "PT.P1", grn1: "PT.H1", grn2: "PT.H2", redyel: "PT.HVCT", red1: "PT.HV1", red2: "PT.HV2", yel1: "PT.F1", yel2: "PT.F2" },
    },
    {
      id: "OTg",
      kind: "generic",
      label: "OT leads",
      shape: "circle",
      x: 6.08,
      y: 9.67,
      w: 0.35,
      part: "OT",
      terminals: { red: [-0.12, 0.08], hot: [-0.02, 0.15], blue: [0.13, 0.05], com: [0.1, -0.12] },
      pinMap: { blue: "OT.P", red: "OT.BP", hot: "OT.S1", com: "OT.S2" },
    },
    { id: "SJ", kind: "generic", label: "Spkr. jack", x: 6.0, y: 12.05, w: 0.35, h: 0.6, part: "J3", terminals: { tip: [0, -0.45], sw: [-0.15, 0.12], sleeve: [0.15, 0.3] }, pinMap: { tip: "J3.T", sw: "J3.SW", sleeve: "J3.S" } },
    { id: "SPKf", kind: "generic", label: "Speaker (plugs into the jack)", x: 7.1, y: 12.6, w: 0.6, h: 0.35, part: "SPK", terminals: { p: [-0.3, -0.1], n: [-0.3, 0.1] }, pinMap: { p: "SPK.+", n: "SPK.-" } },
    {
      id: "VR2",
      kind: "generic",
      label: "Tone (1 MEG) + AC switch",
      shape: "circle",
      x: 6.9,
      y: 3.25,
      w: 1.3,
      part: "VR2",
      terminals: { "1": [-0.1, -0.53], "2": [0.25, -0.65], "3": [0.65, -0.53], s1: [-0.15, 0.2], s2: [0.4, 0.35] },
      pinMap: { "1": "VR2.cw", "2": "VR2.w", "3": "VR2.ccw", s1: "SW1.1", s2: "SW1.2" },
    },
    {
      id: "VR1",
      kind: "generic",
      label: "Volume (1 MEG)",
      shape: "circle",
      x: 9.85,
      y: 3.25,
      w: 1.3,
      part: "VR1",
      terminals: { "1": [-0.4, -0.5], "2": [0, -0.63], "3": [0.35, -0.5] },
      pinMap: { "1": "VR1.ccw", "2": "VR1.w", "3": "VR1.cw" },
    },
    { id: "F1", kind: "generic", label: "Fuse 2 AMP", shape: "circle", x: 4.05, y: 4.1, w: 0.8, part: "F1", terminals: { l: [-0.38, 0.3], r: [0.4, 0.3] }, pinMap: { l: "F1.1", r: "F1.2" } },
    { id: "PL", kind: "generic", label: "Pilot lite", shape: "circle", x: 4.6, y: 2.4, w: 0.8, part: "PL1", terminals: { a: [0, 0.38], b: [0.38, 0.15] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "ACL", kind: "generic", label: "AC line", shape: "circle", x: 1.68, y: 8.96, w: 0.5, part: "AC", terminals: { a: [0.1, -0.2], b: [0.22, -0.1] }, pinMap: { a: "AC.N", b: "AC.L" }, note: "2-prong cord: either side may be either prong." },
    { id: "J1", kind: "jacksw", label: "Input 1", x: 11.75, y: 3.1, rot: 180, part: "J1", pinMap: { tip: "J1.T", sleeve: "J1.S", sw: "J1.SW" } },
    { id: "J2", kind: "jacksw", label: "Input 2", x: 13.12, y: 3.1, rot: 180, part: "J2", pinMap: { tip: "J2.T", sleeve: "J2.S", sw: "J2.SW" } },
    // free solder joints
    { id: "jN", kind: "joint", label: "", x: 12.37, y: 6.96, pinMap: {} },
    { id: "jP", kind: "joint", label: "", x: 11.6, y: 7.45, pinMap: {} },
    { id: "jIn", kind: "joint", label: "", x: 13.85, y: 6.96, pinMap: {} },
    { id: "jR3", kind: "joint", label: "", x: 13.4, y: 8.3, pinMap: {} },
    { id: "jR9a", kind: "joint", label: "", x: 10.3, y: 6.6, pinMap: {} },
    { id: "jR9b", kind: "joint", label: "", x: 10.3, y: 8.3, pinMap: {} },
    // ground points
    { id: "GDC", kind: "groundlug", label: "Ground (.05 cap)", x: 1.55, y: 4.35, pinMap: {} },
    { id: "GPT", kind: "groundlug", label: "Ground (PT center tap, heater)", x: 1.9, y: 10.45, pinMap: {} },
    { id: "GPL", kind: "groundlug", label: "Ground (pilot lamp bracket)", x: 5.15, y: 2.7, pinMap: {} },
    { id: "GT", kind: "groundlug", label: "Ground (.005 cap)", x: 8.41, y: 4.45, pinMap: {} },
    { id: "GVOL", kind: "groundlug", label: "Ground (volume, on the pot)", x: 9.55, y: 3.05, pinMap: {} },
    { id: "GIN1", kind: "groundlug", label: "Ground (input 1 switch)", x: 12.4, y: 3.12, pinMap: {} },
    { id: "GIN2", kind: "groundlug", label: "Ground (input 2 switch)", x: 13.7, y: 3.12, pinMap: {} },
    { id: "GB1", kind: "groundlug", label: "Ground (board)", x: 6.82, y: 5.25, pinMap: {} },
    { id: "GB2", kind: "groundlug", label: "Ground (board)", x: 9.8, y: 5.25, pinMap: {} },
    { id: "GB3", kind: "groundlug", label: "Ground (board)", x: 13.12, y: 5.25, pinMap: {} },
    { id: "GV2", kind: "groundlug", label: "Ground (6V6 heater)", x: 8.6, y: 11.43, pinMap: {} },
    { id: "GV1", kind: "groundlug", label: "Ground (12AX7 heater)", x: 12.65, y: 10.6, pinMap: {} },
    { id: "GV1k", kind: "groundlug", label: "Ground (12AX7 pin 3)", x: 12.95, y: 12.45, pinMap: {} },
    { id: "GSJ", kind: "groundlug", label: "Ground (speaker jack)", x: 5.28, y: 12.17, pinMap: {} },
  ],
  placements: [
    { part: "C7", leads: { "-": "MB.tCA", "+": "MB.bB1" } },
    { part: "C8", leads: { "-": "MB.tCB", "+": "MB.bB2" } },
    { part: "C9", leads: { "-": "MB.tCC", "+": "MB.bB3" } },
    { part: "R10", leads: { "1": "MB.bB1", "2": "MB.bB2" } },
    { part: "R11", leads: { "1": "MB.bB2", "2": "MB.bB3" } },
    { part: "C6", leads: { "-": "MB.tA", "+": "MB.bK2" } },
    { part: "R9", leads: { "2": "jR9a.j", "1": "jR9b.j" } },
    { part: "R8", leads: { "2": "MB.tA", "1": "MB.tG2" } },
    { part: "C5", leads: { "2": "MB.tG2", "1": "MB.bP2" } },
    { part: "R7", leads: { "1": "jP.j", "2": "MB.bP2" } },
    { part: "R4", leads: { "1": "jP.j", "2": "MB.bP1" } },
    { part: "C2", leads: { "1": "MB.bP1", "2": "jN.j" } },
    { part: "C3", leads: { "2": "jN.j", "1": "MB.t220" } },
    { part: "R5", leads: { "1": "jN.j", "2": "MB.t1M" } },
    { part: "R6", leads: { "2": "MB.tG", "1": "MB.bK1" } },
    { part: "R3", leads: { "2": "MB.tG", "1": "jR3.j" } },
    { part: "R1", leads: { "1": "MB.tIn1", "2": "jIn.j" } },
    { part: "R2", leads: { "1": "MB.tIn2", "2": "jIn.j" } },
    { part: "C1", leads: { "1": "jIn.j", "2": "MB.bG1" } },
    { part: "C4", leads: { "2": "VR2.1", "1": "GT.g" } },
    { part: "C10", leads: { "1": "F1.r", "2": "GDC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "F1.l", "black", { via: [[3.0, 5.5]] }),
    lw("ACL.b", "VR2.s1", "black", { via: [[2.3, 6.0], [5.5, 4.5]] }),
    lw("F1.r", "PT.blk1", "black"),
    lw("VR2.s2", "PT.blk2", "black", { via: [[5.5, 5.0]] }),
    // heaters
    lw("PT.grn1", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PT.grn2", "PL.a", "green", { via: [[2.9, 5.2]] }),
    lw("PL.b", "GPL.g", "bare", { note: "Not drawn: the pilot lamp's other side is grounded through its bracket." }),
    lw("PL.a", "V2.7", "green", { via: [[4.9, 6.5], [5.6, 10.6], [7.5, 12.7], [9.6, 12.5]] }),
    lw("V2.7", "V1.5", "green", { via: [[10.5, 12.6]] }),
    lw("V1.4", "V1.5", "bare"),
    lw("V1.9", "GV1.g", "bare"),
    lw("V2.1", "V2.2", "bare"),
    lw("V2.2", "GV2.g", "bare"),
    // rectifier
    lw("PT.yel1", "V3.2", "yellow", { via: [[3.0, 11.0]] }),
    lw("PT.red1", "V3.4", "red"),
    lw("PT.red2", "V3.6", "red"),
    lw("PT.yel2", "V3.8", "yellow", { via: [[5.2, 11.2]] }),
    lw("V3.8", "MB.bB1", "red", { via: [[5.0, 10.4], [5.5, 9.3]], note: "B+ from the 5Y3 filament (pin 8)." }),
    // board ground bus and jumpers (under the board on the original)
    lw("MB.tCA", "GB1.g", "bare"),
    lw("MB.tA", "GB2.g", "bare"),
    lw("MB.tG", "GB3.g", "bare"),
    lw("MB.tCA", "MB.tCB", "bare", { via: [[7.35, 5.9]] }),
    lw("MB.tCC", "MB.tA", "bare", { via: [[9.35, 5.9]] }),
    lw("MB.bB3", "jP.j", "red", { note: "+250V to the 12AX7 plate resistors (under the board)." }),
    lw("jR9a.j", "MB.tA", "bare"),
    lw("jR9b.j", "MB.bK2", "bare"),
    lw("jR3.j", "MB.bG1", "bare", { note: "10 MEG to the V1a grid eyelet (under the board)." }),
    // output transformer and speaker
    lw("OTg.red", "V3.7", "red", { note: "The OT's red lead is tied at the unused 5Y3 pin 7 ..." }),
    lw("V3.7", "MB.bB2", "red", { via: [[6.4, 10.0]], note: "... and from there to the +335V eyelet. Read per the schematic (B+2); the drawing's crossing lines here are hard to follow." }),
    lw("OTg.blue", "V2.3", "blue"),
    lw("MB.bB3", "V2.4", "red", { via: [[9.6, 10.4]], note: "Screen from the +250V node, as on the schematic." }),
    lw("V2.5", "MB.tG2", "yellow", { via: [[10.58, 9.08], [10.7, 6.2]], note: "Grid wire up through a hole and under the board to the grid eyelet." }),
    lw("MB.bK2", "V2.8", "yellow", { via: [[10.2, 11.0], [10.0, 12.35], [9.4, 12.3]] }),
    lw("OTg.hot", "SJ.tip", "yellow"),
    lw("OTg.com", "GSJ.g", "black", { via: [[5.6, 9.9]], note: "Not drawn on the layout: the OT secondary's other lead is grounded (schematic)." }),
    lw("SJ.sw", "GSJ.g", "bare", { note: "Shorting contact: grounds the OT secondary with no plug in." }),
    lw("SJ.sleeve", "GSJ.g", "bare"),
    lw("SPKf.p", "SJ.tip", "yellow", { note: "Speaker cable (plug)." }),
    lw("SPKf.n", "SJ.sleeve", "black", { note: "Speaker cable (plug)." }),
    // 12AX7
    lw("V1.1", "MB.bP1", "yellow", { via: [[13.0, 10.5]] }),
    lw("V1.2", "MB.bG1", "yellow", { via: [[14.13, 9.08]] }),
    lw("V1.3", "GV1k.g", "bare", { note: "V1a cathode grounded (grid-leak bias)." }),
    lw("V1.6", "MB.bP2", "yellow"),
    lw("V1.8", "MB.bK1", "yellow"),
    lw("VR1.2", "V1.7", "red", { via: [[10.8, 3.5], [10.74, 5.85], [11.3, 9.08]], note: "Volume wiper down through the board and out through a hole to pin 7." }),
    // controls
    lw("VR1.1", "GVOL.g", "bare"),
    lw("VR2.2", "VR1.2", "yellow", { via: [[8.5, 2.3]] }),
    lw("VR2.3", "MB.t220", "yellow", { via: [[10.9, 2.4], [11.5, 3.6]] }),
    lw("VR1.3", "MB.t1M", "yellow"),
    // inputs
    lw("J1.tip", "MB.tIn1", "yellow"),
    lw("J2.tip", "MB.tIn2", "yellow"),
    lw("J1.sw", "GIN1.g", "bare"),
    lw("J2.sw", "GIN2.g", "bare"),
    lw("J1.sleeve", "GIN1.g", "bare", { via: [[11.57, 3.8], [12.4, 3.8]], note: "Jack sleeves ground through the chassis (not drawn)." }),
    lw("J2.sleeve", "GIN2.g", "bare", { via: [[12.94, 3.8], [13.7, 3.8]] }),
  ],
  notes: [{ x: 0.7, y: 12.6, w: 3.2, text: "Factory drawing: not to scale. Wire routes simplified; terminals and connections follow the original." }],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-princeton-5d2",
  name: "Princeton 5D2",
  maker: "Fender",
  family: "Princeton",
  code: "5D2",
  era: "Wide-panel tweed",
  summary:
    "Wide-panel tweed Princeton: a grid-leak-biased first stage (10 MEG, cathode grounded), separate tone and volume controls whose wipers both feed the second stage, no negative feedback, and a single cathode-biased 6V6 with a 5Y3. About 4–5 watts.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's 5D2 schematic and layout (J-ED). Voltages are from the layout (the schematic has none). The \"-.5V\" printed by the 12AX7 is taken as the V1a grid voltage (the cathode, pin 3, is grounded). The 6V6 cathode reads \"15V\". On the layout the OT red lead is tied at the unused 5Y3 pin 7; it was connected on to the +335V eyelet per the schematic, and the 6V6 and 12AX7 socket wires (which cross) were matched to the schematic. The OT secondary ground, the jack sleeves and the pilot lamp ground aren't drawn on the layout. Tone pot lug order is inferred from its wiring. Fender doesn't mark resistor wattages: the ratings shown are recommendations. Check every value against the source drawing before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Princeton/5D2 WPTw3.pdf", pages: "1", contains: ["schematic"] },
    { file: "Amps1/Fender/Princeton/5D2 WPTw3.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 4–5W",
    preamp: "1 × 12AX7",
    powerTubes: "1 × 6V6GT (single-ended, class A)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume, Tone (with power switch)",
    speaker: "8\" (original); match the OT secondary",
    difficulty: 1,
    buildHours: "12–20",
    approxCost: "$300–550",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3GT",
    bias: "cathode",
    powerTube: "6V6GT",
    powerTubeCount: 1,
    board: "eyelet",
    deathCap: true,
    extraSteps: [
      {
        title: "Inputs, tone/switch pot and volume",
        body: "Both input jacks' switch contacts ground their input with no plug in. The first 12AX7 stage has its cathode wired straight to ground and a 10 MEG grid leak: don't add a cathode resistor. The tone pot carries the power switch on its back; the .005 tone cap mounts on the tone pot, and the tone and volume wipers are wired together to the V1b grid (pin 7).",
      },
      {
        title: "Speaker jack",
        body: "The speaker jack's switch contact shorts the output transformer secondary to ground when nothing is plugged in. Still never run the amp without a speaker.",
      },
    ],
    finalNotes: "The 5D2 has no negative feedback loop, so there's nothing to swap if it squeals: check lead dress instead. The heater winding has one side grounded (no center tap).",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 1,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 470,
    typicalCathode: "+15V",
    typicalPlate: "a little under +335V (B+2)",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .05µF line-to-ground cap (C10). This is a safety upgrade, not a tone mod: do it on every build." },
    { title: "Power-tube grid stopper", body: "Add a 1.5k resistor right at 6V6 pin 5 in series with the grid lead to suppress parasitic oscillation." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 2,
    noval: 1,
    knobs: 2,
    extra: [
      { item: "Switched input jacks (2)", qty: 2 },
      { item: "1 MEG tone pot with SPST power switch", qty: 1 },
      { item: "Shorting speaker jack", qty: 1 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
