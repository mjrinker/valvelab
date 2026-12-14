/**
 * Fender Princeton 5F2-A — transcribed from the original Fender schematic (page 1) and
 * layout drawing (page 2) of Amps1/Fender/Princeton/5F2A NPTw3.pdf (both marked "K-EG").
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
  p("jacksw", "J2", 70, 220, 0, { ref: "J2", value: "Input 2", role: "Input 2 (lower gain). With nothing plugged in, its switch contact joins it to input 1's tip." }),
  p("jacksw", "J1", 70, 320, 0, { ref: "J1", value: "Input 1", role: "Input 1 (higher gain). Its switch contact grounds the input when nothing is plugged in." }),
  gnd("G1", 100, 260),
  gnd("G2", 100, 360),
  gnd("G3", 115, 450),
  p("resistor", "R1", 200, 220, 0, { ref: "R1", value: "68K", rating: "1/2W", role: "Input 2 mixing/grid-stopper resistor." }),
  p("resistor", "R2", 200, 320, 0, { ref: "R2", value: "68K", rating: "1/2W", role: "Input 1 mixing/grid-stopper resistor." }),
  jn("JT1", 130, 320),
  p("resistor", "R3", 130, 380, 90, { ref: "R3", value: "1M", rating: "1/2W", role: "Input 1 grid-leak to ground." }),
  gnd("G4", 130, 430),
  jn("JG1", 260, 270),

  /* ---- V1a ---- */
  p("triode", "V1a", 330, 270, 0, { ref: "V1a", value: "12AX7", role: "First gain stage.", pinNums: { P: "1", G: "2", K: "3" } }),
  jn("JK1", 330, 330),
  p("resistor", "R4", 330, 380, 90, { ref: "R4", value: "1500", rating: "1/2W", role: "V1a cathode resistor." }),
  p("ecap", "C1", 270, 380, 90, { ref: "C1", value: "25µF", rating: "25V", role: "V1a cathode bypass (the 5F2-A bypasses the first stage, unlike the 5F2)." }),
  gnd("G5", 330, 430),
  gnd("G6", 270, 430),
  p("resistor", "R5", 330, 160, 90, { ref: "R5", value: "100K", rating: "1/2W", role: "V1a plate load." }),
  nl("NB3a", 330, 110, 270, "B+3"),
  jn("JP1", 330, 210),
  p("capacitor", "C2", 400, 210, 0, { ref: "C2", value: ".02µF", rating: "400V", role: "Coupling cap from V1a to the volume and tone controls." }),
  jn("JX", 480, 210),

  /* ---- Volume and tone ---- */
  p("pot", "VR1", 480, 300, 90, { ref: "VR1", value: "1 MEG LIN", role: "Volume control." }),
  gnd("G7", 480, 360),
  p("pot", "VR2", 580, 150, 270, { ref: "VR2", value: "1 MEG LIN", role: "Tone control: its wiper sits on the top of the volume control; one end goes to ground through the .005, the other to the V1b grid through the .0005." }),
  p("capacitor", "C3", 580, 70, 90, { ref: "C3", value: ".005µF", role: "Treble-cut cap from the tone control to ground." }),
  gnd("G8", 620, 40),
  p("capacitor", "C4", 580, 230, 90, { ref: "C4", value: ".0005µF", role: "Treble bypass from the tone control to the V1b grid (volume wiper)." }),
  jn("JG", 580, 300),

  /* ---- V1b ---- */
  p("triode", "V1b", 640, 300, 0, { ref: "V1b", value: "12AX7", role: "Second gain stage; receives the negative feedback at its cathode.", pinNums: { P: "6", G: "7", K: "8" } }),
  jn("JK2", 640, 360),
  p("resistor", "R6", 640, 410, 90, { ref: "R6", value: "1500", rating: "1/2W", role: "V1b cathode resistor (unbypassed)." }),
  gnd("G9", 640, 460),
  p("resistor", "R7", 710, 360, 0, { ref: "R7", value: "22K", rating: "1/2W", role: "Negative feedback resistor from the speaker output." }),
  nl("NFB1", 760, 360, 90, "FB"),
  p("resistor", "R8", 640, 180, 90, { ref: "R8", value: "100K", rating: "1/2W", role: "V1b plate load." }),
  nl("NB3b", 640, 130, 270, "B+3"),
  jn("JP3", 640, 230),
  p("capacitor", "C5", 720, 230, 0, { ref: "C5", value: ".02µF", rating: "400V", role: "Coupling cap to the 6V6 grid." }),
  jn("JG2", 790, 230),
  p("resistor", "R9", 790, 290, 90, { ref: "R9", value: "220K", rating: "1/2W", role: "6V6 grid-leak resistor." }),
  gnd("G10", 790, 340),

  /* ---- Power stage ---- */
  p("pentode", "V2", 850, 230, 0, { ref: "V2", value: "6V6GT", role: "Single-ended class-A power tube, cathode biased.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  nl("NB2a", 920, 220, 0, "B+2"),
  p("resistor", "R10", 850, 330, 90, { ref: "R10", value: "470", rating: "1W", role: "6V6 cathode (bias) resistor." }),
  p("ecap", "C6", 910, 330, 90, { ref: "C6", value: "25µF", rating: "25V", role: "6V6 cathode bypass." }),
  gnd("G11", 850, 380),
  gnd("G12", 910, 380),
  p("ot", "OT", 990, 160, 0, { ref: "OT", value: "OT 265", rating: "single-ended", role: "Single-ended output transformer, Fender part 265." }),
  nl("NB1a", 930, 180, 180, "B+1"),
  jn("JS1", 1070, 140),
  jn("JS2", 1070, 180),
  gnd("G13", 1070, 200),
  nl("NFB2", 1070, 110, 270, "FB"),
  p("speaker", "SPK", 1140, 160, 0, { ref: "SPK", value: "Speaker", role: "Speaker via the speaker jack. Match the OT's secondary impedance." }),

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
  p("switch", "SW1", 190, 700, 0, { ref: "SW1", value: "AC switch", role: "Power switch." }),
  p("fuse", "F1", 190, 780, 0, { ref: "F1", value: "3/4 AMP", role: "Mains fuse (3/4A in the original, for 117V)." }),
  jn("JDC", 260, 780),
  p("capacitor", "C11", 260, 830, 90, {
    ref: "C11",
    value: ".05µF",
    rating: "600V",
    role: "Line-to-chassis \"death cap\". It can put mains voltage on the chassis if it fails: leave it out of a modern build with a grounded cord.",
  }),
  gnd("G14", 260, 880),

  /* ---- Power transformer & rectifier ---- */
  p("xfmr", "PT", 380, 780, 0, {
    ref: "PT",
    value: "PT 66079",
    role: "Power transformer (Fender part 66079): 117V primary; HV secondary with grounded center tap; 5V rectifier winding; 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "117V" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G15", 450, 730),
  p("rectifier", "V3", 560, 650, 0, { ref: "V3", value: "5Y3GT", role: "Full-wave rectifier; B+ is taken from the filament.", pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  gnd("G16", 450, 830),
  p("lamp", "PL1", 480, 900, 90, { ref: "PL1", value: "Pilot light", role: "Pilot light on the 6.3V heater line." }),
  gnd("G17", 480, 950),

  /* ---- Filter string ---- */
  jn("JB1", 680, 690),
  p("ecap", "C7", 680, 740, 90, { ref: "C7", value: "16µF", rating: "450V", role: "First filter (reservoir) cap." }),
  gnd("G18", 680, 790),
  jn("JB1b", 750, 690),
  p("ecap", "C8", 750, 740, 90, { ref: "C8", value: "16µF", rating: "450V", role: "Second 16µF on the same node (B+1, output transformer)." }),
  gnd("G19", 750, 790),
  nl("NB1b", 750, 660, 270, "B+1"),
  p("resistor", "R11", 810, 690, 0, { ref: "R11", value: "10K", rating: "1W", role: "Dropping resistor to the screen supply (B+2)." }),
  jn("JB2", 870, 690),
  p("ecap", "C9", 870, 740, 90, { ref: "C9", value: "8µF", rating: "450V", role: "Screen supply filter cap (B+2)." }),
  gnd("G20", 870, 790),
  nl("NB2b", 870, 660, 270, "B+2"),
  p("resistor", "R12", 930, 690, 0, { ref: "R12", value: "22K", rating: "1/2W", role: "Dropping resistor to the preamp supply (B+3)." }),
  jn("JB3", 990, 690),
  p("ecap", "C10", 990, 740, 90, { ref: "C10", value: "8µF", rating: "450V", role: "Preamp supply filter cap (B+3)." }),
  gnd("G21", 990, 790),
  nl("NB3c", 990, 660, 270, "B+3"),
];

wn = 0;
const wires: Wire[] = [
  // inputs
  w("J2.T", "R1.1"),
  w("J2.S", "G1.g"),
  w("J2.SW", "JT1.j"),
  w("J1.T", "JT1.j"),
  w("JT1.j", "R2.1"),
  w("JT1.j", "R3.1"),
  w("R3.2", "G4.g"),
  w("J1.SW", "G3.g", { via: [[115, 300]] }),
  w("J1.S", "G2.g"),
  w("R1.2", "JG1.j"),
  w("R2.2", "JG1.j"),
  w("JG1.j", "V1a.G"),
  // V1a
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R4.1"),
  w("JK1.j", "C1.+", { route: "hv" }),
  w("R4.2", "G5.g"),
  w("C1.-", "G6.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R5.2"),
  w("R5.1", "NB3a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "JX.j"),
  // volume and tone
  w("JX.j", "VR1.cw"),
  w("VR1.ccw", "G7.g"),
  w("VR1.w", "JG.j"),
  w("VR2.w", "JX.j", { route: "hv" }),
  w("VR2.ccw", "C3.2"),
  w("C3.1", "G8.g", { route: "hv" }),
  w("VR2.cw", "C4.1"),
  w("C4.2", "JG.j"),
  w("JG.j", "V1b.G"),
  // V1b
  w("V1b.K", "JK2.j"),
  w("JK2.j", "R6.1"),
  w("R6.2", "G9.g"),
  w("JK2.j", "R7.1"),
  w("R7.2", "NFB1.n"),
  w("V1b.P", "JP3.j"),
  w("JP3.j", "R8.2"),
  w("R8.1", "NB3b.n"),
  w("JP3.j", "C5.1"),
  w("C5.2", "JG2.j"),
  w("JG2.j", "R9.1"),
  w("R9.2", "G10.g"),
  w("JG2.j", "V2.G1"),
  // power stage
  w("V2.G2", "NB2a.n"),
  w("V2.K", "R10.1"),
  w("R10.1", "C6.+"),
  w("R10.2", "G11.g"),
  w("C6.-", "G12.g"),
  w("V2.P", "OT.P", { route: "vh" }),
  w("OT.BP", "NB1a.n"),
  w("OT.S1", "JS1.j"),
  w("JS1.j", "SPK.+"),
  w("JS1.j", "NFB2.n"),
  w("OT.S2", "JS2.j"),
  w("JS2.j", "SPK.-"),
  w("JS2.j", "G13.g"),
  // mains
  w("AC.L", "SW1.1"),
  w("AC.N", "F1.1"),
  w("SW1.2", "PT.P1"),
  w("F1.2", "JDC.j"),
  w("JDC.j", "PT.P2", { route: "vh" }),
  w("JDC.j", "C11.1"),
  w("C11.2", "G14.g"),
  // rectifier
  w("PT.HV1", "V3.P1", { via: [[480, 710], [480, 590], [540, 590]] }),
  w("PT.HV2", "V3.P2", { via: [[500, 750], [500, 580], [580, 580]] }),
  w("PT.HVCT", "G15.g"),
  w("PT.F1", "V3.F1", { via: [[520, 780], [520, 710], [550, 710]] }),
  w("PT.F2", "V3.F2", { via: [[600, 800], [600, 710], [570, 710]] }),
  w("V3.F2", "JB1.j"),
  // heaters
  w("PT.H1", "G16.g"),
  w("PT.H2", "PL1.1", { via: [[480, 850]] }),
  w("PL1.2", "G17.g"),
  // filter string
  w("JB1.j", "C7.+"),
  w("C7.-", "G18.g"),
  w("JB1.j", "JB1b.j"),
  w("JB1b.j", "C8.+"),
  w("C8.-", "G19.g"),
  w("JB1b.j", "NB1b.n"),
  w("JB1b.j", "R11.1"),
  w("R11.2", "JB2.j"),
  w("JB2.j", "C9.+"),
  w("C9.-", "G20.g"),
  w("JB2.j", "NB2b.n"),
  w("JB2.j", "R12.1"),
  w("R12.2", "JB3.j"),
  w("JB3.j", "C10.+"),
  w("C10.-", "G21.g"),
  w("JB3.j", "NB3c.n"),
];

const schematic: Schematic = {
  title: "Fender Princeton 5F2-A",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 560,
      y: 880,
      width: 420,
      text: "6.3V winding (PT H2) feeds all heaters and the pilot light (\"to all 6.3 volt htrs. and pilot light\"); the other side (H1) is grounded. Per the layout: V1 (12AX7) pins 4+5 tied to H2, pin 9 to ground; V2 (6V6GT) pin 7 to H2, pin 2 to ground.",
    },
    { id: "a2", x: 40, y: 40, width: 460, text: "No voltages are given on this drawing. All resistors 1/2 watt unless otherwise noted. Power trans. 66079, output trans. 265." },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });

/** Main eyelet board: eyelets measured off the drawing (page inches). */
const MB = {
  // top row (y ≈ 5.82)
  tC7: [5.6, 5.82], // 16µF ground end
  tC8: [6.75, 5.8], // 16µF ground end, to chassis
  tC9: [7.95, 5.8], // 8µF ground end
  tC10: [9.15, 5.82], // 8µF ground end, 1500 (V1b)
  tA: [10.35, 5.82], // ground node: 25µF, 470, 220K; to chassis
  tG2: [11.5, 5.82], // 6V6 grid node
  tC2: [12.7, 5.82], // .02 from V1a, to the volume control
  tIn1: [13.1, 5.82], // 68K from input 1
  tIn2: [13.5, 5.82], // 68K from input 2
  tK1g: [13.9, 5.82], // V1a cathode parts, ground (from the input jack)
  // bottom row (y ≈ 9.0)
  bB1a: [5.6, 8.98], // B+ in from the rectifier
  bB1: [6.75, 8.98], // B+1
  bB2: [7.95, 8.98], // B+2 (screen)
  bB3: [9.15, 8.98], // B+3 (preamp)
  bFB: [9.75, 9.0], // 22K feedback, to the speaker jack
  bK2: [10.35, 9.0], // 6V6 cathode
  bP2: [11.5, 9.0], // V1b plate
  bP1: [12.7, 9.0], // V1a plate
  bK1: [13.9, 9.0], // V1a cathode
} as Record<string, [number, number]>;

const layout: Layout = {
  title: "Fender 5F2-A layout",
  source: { kind: "manufacturer", maker: "Fender", reference: "Fender \"Princeton\" Layout, Model 5F2-A, K-EG (Amps1/Fender/Princeton/5F2A NPTw3.pdf, page 2)" },
  notToScale: true,
  chassis: { x: 0.6, y: 1.65, w: 13.85, h: 11.25, rearLabel: "Controls & jacks (top of drawing)", frontLabel: "Tube sockets (bottom of drawing)", folds: [{ y: 4.85 }, { y: 9.95 }], panels: [{ x: 3.9, y: 1.95, label: "Control panel" }, { x: 0.8, y: 5.2, label: "Chassis pan" }, { x: 5.3, y: 10.25, label: "Tube panel" }] },
  boards: [{ id: "MB", kind: "eyelet", label: "Eyelet board", rect: [5.05, 5.5, 9.2, 3.8], terminals: MB }],
  fixtures: [
    { id: "V3", kind: "octal", label: "5Y3GT", x: 3.6, y: 11.7, rot: 125, part: "V3", pinMap: { "2": "V3.F1", "4": "V3.P1", "6": "V3.P2", "8": "V3.F2" } },
    { id: "V2", kind: "octal", label: "6V6GT", x: 7.95, y: 11.7, rot: 127, part: "V2", pinMap: { "3": "V2.P", "4": "V2.G2", "5": "V2.G1", "8": "V2.K" } },
    { id: "V1", kind: "noval", label: "12AX7", x: 12.7, y: 11.7, rot: 60, part: "V1a", pinMap: { "1": "V1a.P", "2": "V1a.G", "3": "V1a.K", "6": "V1b.P", "7": "V1b.G", "8": "V1b.K" } },
    {
      id: "PT",
      kind: "transformer",
      label: "PT 66079",
      shape: "circle",
      x: 2.75,
      y: 7.35,
      w: 0.5,
      part: "PT",
      leads: [
        { name: "blk1", color: "black", label: "black (primary, to fuse)", at: [-0.05, -0.3] },
        { name: "blk2", color: "black", label: "black (primary, to switch)", at: [0.1, -0.3] },
        { name: "grn2", color: "green", label: "green (6.3V)", at: [0.25, -0.2] },
        { name: "grn1", color: "green", label: "green (6.3V, grounded side; not drawn)", at: [-0.3, 0.0] },
        { name: "redyel", color: "redyellow", label: "red/yellow (HV center tap; not drawn)", at: [-0.3, 0.15] },
        { name: "yel1", color: "yellow", label: "yellow (5V)", at: [-0.2, 0.25] },
        { name: "red1", color: "red", label: "red (HV)", at: [-0.05, 0.3] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.1, 0.3] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [0.25, 0.2] },
      ],
      pinMap: { blk1: "PT.P2", blk2: "PT.P1", grn1: "PT.H1", grn2: "PT.H2", redyel: "PT.HVCT", red1: "PT.HV1", red2: "PT.HV2", yel1: "PT.F1", yel2: "PT.F2" },
    },
    { id: "OTg", kind: "generic", label: "OT primary", shape: "circle", x: 7.35, y: 9.6, w: 0.4, part: "OT", terminals: { blue: [0, 0.15], red: [0.12, -0.1] }, pinMap: { blue: "OT.P", red: "OT.BP" } },
    { id: "OTs", kind: "generic", label: "OT secondary", shape: "circle", x: 9.6, y: 9.55, w: 0.4, part: "OT", terminals: { hot: [0.08, 0.1], com: [-0.1, 0.1] }, pinMap: { hot: "OT.S1", com: "OT.S2" } },
    { id: "SJ", kind: "generic", label: "Spkr. jack", shape: "circle", x: 10.35, y: 11.85, w: 1.1, part: "SPK", terminals: { tip: [0, 0], sleeve: [0.4, 0.25] }, pinMap: { tip: "SPK.+", sleeve: "SPK.-" } },
    {
      id: "VR2",
      kind: "generic",
      label: "Tone (1 MEG LIN)",
      shape: "circle",
      x: 6.65,
      y: 3.15,
      w: 1.2,
      part: "VR2",
      terminals: { "1": [-0.4, -0.45], "2": [0.05, -0.65], "3": [0.55, -0.45] },
      pinMap: { "1": "VR2.ccw", "2": "VR2.w", "3": "VR2.cw" },
    },
    {
      id: "VR1",
      kind: "generic",
      label: "Volume (1 MEG LIN)",
      shape: "circle",
      x: 9.0,
      y: 3.1,
      w: 1.2,
      part: "VR1",
      terminals: { "1": [-0.5, -0.38], "2": [0, -0.6], "3": [0.5, -0.38] },
      pinMap: { "1": "VR1.ccw", "2": "VR1.w", "3": "VR1.cw" },
    },
    { id: "F1", kind: "generic", label: "3/4 AMP fuse", shape: "circle", x: 1.9, y: 3.3, w: 0.8, part: "F1", terminals: { top: [0.35, -0.5], bot: [-0.25, 0.2] }, pinMap: { top: "F1.2", bot: "F1.1" } },
    { id: "SW", kind: "generic", label: "AC switch", x: 3.3, y: 2.95, w: 0.5, h: 0.9, part: "SW1", terminals: { a: [-0.35, -0.45], b: [0.35, -0.45] }, pinMap: { a: "SW1.1", b: "SW1.2" } },
    { id: "PL", kind: "generic", label: "Pilot light", shape: "circle", x: 4.75, y: 3.3, w: 0.75, part: "PL1", terminals: { a: [0, 0.35], b: [0.35, 0.2] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "ACL", kind: "generic", label: "AC line", shape: "circle", x: 1.15, y: 10.5, w: 0.6, part: "AC", terminals: { a: [-0.05, -0.15], b: [0.08, -0.15] }, pinMap: { a: "AC.N", b: "AC.L" }, note: "2-prong cord: either side may be either prong." },
    // input jacks drawn as circles with three lugs
    { id: "J1", kind: "generic", label: "Input 1", shape: "circle", x: 11.3, y: 3.1, w: 1.1, part: "J1", terminals: { sleeve: [0.25, -0.4], sw: [0.5, 0.05], tip: [0.25, 0.5] }, pinMap: { tip: "J1.T", sleeve: "J1.S", sw: "J1.SW" } },
    { id: "J2", kind: "generic", label: "Input 2", shape: "circle", x: 13.15, y: 3.1, w: 1.1, part: "J2", terminals: { sleeve: [0.3, -0.4], sw: [0.55, 0.05], tip: [0.3, 0.5] }, pinMap: { tip: "J2.T", sleeve: "J2.S", sw: "J2.SW" } },
    // free solder joints
    { id: "jK2", kind: "joint", label: "", x: 9.65, y: 7.45, pinMap: {} },
    { id: "jP", kind: "joint", label: "", x: 12.15, y: 7.65, pinMap: {} },
    { id: "jG1", kind: "joint", label: "", x: 13.3, y: 7.1, pinMap: {} },
    { id: "jR10a", kind: "joint", label: "", x: 10.6, y: 6.6, pinMap: {} },
    { id: "jR10b", kind: "joint", label: "", x: 10.6, y: 8.0, pinMap: {} },
    { id: "jR4a", kind: "joint", label: "", x: 14.1, y: 6.5, pinMap: {} },
    { id: "jR4b", kind: "joint", label: "", x: 14.1, y: 8.4, pinMap: {} },
    // ground points
    { id: "GDC", kind: "groundlug", label: "Ground (.05 cap)", x: 0.75, y: 2.45, pinMap: {} },
    { id: "GPT", kind: "groundlug", label: "Ground (PT center tap, heater; not drawn)", x: 2.0, y: 7.8, pinMap: {} },
    { id: "GPL", kind: "groundlug", label: "Ground (pilot lamp bracket)", x: 5.2, y: 3.7, pinMap: {} },
    { id: "GT", kind: "groundlug", label: "Ground (.005 cap, on the pot)", x: 7.1, y: 3.4, pinMap: {} },
    { id: "GVOL", kind: "groundlug", label: "Ground (volume, on the pot)", x: 8.85, y: 3.25, pinMap: {} },
    { id: "GJ1", kind: "groundlug", label: "Ground (jack sleeve)", x: 11.9, y: 2.55, pinMap: {} },
    { id: "GJ2", kind: "groundlug", label: "Ground (jack sleeve)", x: 13.8, y: 2.55, pinMap: {} },
    { id: "GB1", kind: "groundlug", label: "Ground (board)", x: 6.75, y: 4.35, pinMap: {} },
    { id: "GB2", kind: "groundlug", label: "Ground (board)", x: 10.65, y: 4.35, pinMap: {} },
    { id: "GV2", kind: "groundlug", label: "Ground (6V6 heater)", x: 6.3, y: 12.35, pinMap: {} },
    { id: "GV1", kind: "groundlug", label: "Ground (12AX7 heater)", x: 12.9, y: 10.7, pinMap: {} },
    { id: "GSJ", kind: "groundlug", label: "Ground (speaker jack)", x: 11.05, y: 12.3, pinMap: {} },
  ],
  placements: [
    { part: "C7", leads: { "-": "MB.tC7", "+": "MB.bB1a" } },
    { part: "C8", leads: { "-": "MB.tC8", "+": "MB.bB1" } },
    { part: "C9", leads: { "-": "MB.tC9", "+": "MB.bB2" } },
    { part: "C10", leads: { "-": "MB.tC10", "+": "MB.bB3" } },
    { part: "R11", leads: { "1": "MB.bB1", "2": "MB.bB2" } },
    { part: "R12", leads: { "1": "MB.bB2", "2": "MB.bB3" } },
    { part: "R6", leads: { "2": "MB.tC10", "1": "jK2.j" } },
    { part: "R7", leads: { "1": "jK2.j", "2": "MB.bFB" } },
    { part: "C6", leads: { "-": "MB.tA", "+": "MB.bK2" } },
    { part: "R10", leads: { "2": "jR10a.j", "1": "jR10b.j" } },
    { part: "R9", leads: { "2": "MB.tA", "1": "MB.tG2" } },
    { part: "C5", leads: { "2": "MB.tG2", "1": "MB.bP2" } },
    { part: "R8", leads: { "2": "MB.bP2", "1": "jP.j" } },
    { part: "R5", leads: { "1": "jP.j", "2": "MB.bP1" } },
    { part: "C2", leads: { "1": "MB.bP1", "2": "MB.tC2" } },
    { part: "R2", leads: { "1": "MB.tIn1", "2": "jG1.j" } },
    { part: "R1", leads: { "1": "MB.tIn2", "2": "jG1.j" } },
    { part: "C1", leads: { "-": "MB.tK1g", "+": "MB.bK1" } },
    { part: "R4", leads: { "2": "jR4a.j", "1": "jR4b.j" } },
    // on the controls and jacks
    { part: "C3", leads: { "2": "VR2.1", "1": "GT.g" } },
    { part: "C4", leads: { "1": "VR2.3", "2": "VR1.2" } },
    { part: "R3", leads: { "1": "J1.tip", "2": "J1.sleeve" } },
    { part: "C11", leads: { "1": "F1.top", "2": "GDC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "F1.bot", "black"),
    lw("ACL.b", "SW.a", "black"),
    lw("F1.top", "PT.blk1", "black"),
    lw("SW.b", "PT.blk2", "black"),
    // heaters
    lw("PT.grn1", "GPT.g", "green", { note: "Not drawn on the layout; the schematic grounds one side of the 6.3V winding." }),
    lw("PT.redyel", "GPT.g", "redyellow", { note: "Not drawn on the layout; the schematic grounds the HV center tap." }),
    lw("PT.grn2", "PL.a", "green"),
    lw("PL.b", "GPL.g", "bare", { note: "Not drawn: the pilot lamp's other side is grounded through its bracket." }),
    lw("PL.a", "V2.7", "green", { via: [[5.25, 6.0], [5.25, 8.75], [6.6, 10.6]], note: "Through a hole in the board, under it, and out through the hole at the lower left." }),
    lw("V2.7", "V1.5", "green", { via: [[9.5, 11.0]] }),
    lw("V1.4", "V1.5", "bare"),
    lw("V1.9", "GV1.g", "bare"),
    lw("V2.1", "V2.2", "bare"),
    lw("V2.2", "GV2.g", "bare"),
    // rectifier
    lw("PT.yel1", "V3.2", "yellow", { via: [[2.3, 11.0], [2.9, 12.5]] }),
    lw("PT.red1", "V3.4", "red"),
    lw("PT.red2", "V3.6", "red"),
    lw("PT.yel2", "V3.8", "yellow", { via: [[4.6, 11.4]] }),
    lw("V3.8", "MB.bB1a", "yellow", { via: [[4.7, 9.4], [5.25, 8.75]], note: "B+ from the 5Y3 filament (pin 8), up through the board." }),
    // board: ground bus and jumpers (under the board on the original)
    lw("MB.tC7", "MB.tC8", "bare", { via: [[6.2, 5.95]] }),
    lw("MB.tC8", "MB.tC9", "bare", { via: [[7.35, 5.95]] }),
    lw("MB.tC8", "GB1.g", "bare"),
    lw("MB.tC10", "MB.tA", "bare", { via: [[9.75, 5.65]] }),
    lw("MB.tA", "GB2.g", "bare"),
    lw("MB.bB1a", "MB.bB1", "red", { via: [[6.2, 8.85]] }),
    lw("MB.bB3", "jP.j", "red", { via: [[10.6, 8.4]], note: "B+3 to the 12AX7 plate resistors (under the board)." }),
    lw("jR10a.j", "MB.tA", "bare"),
    lw("jR10b.j", "MB.bK2", "bare"),
    lw("jR4a.j", "MB.tK1g", "bare"),
    lw("jR4b.j", "MB.bK1", "bare"),
    // output stage
    lw("OTg.blue", "V2.3", "blue", { via: [[7.0, 10.8]] }),
    lw("OTg.red", "MB.bB1", "red", { note: "Not drawn on the layout: the OT primary's B+ lead goes to B+1 (the 16µF node) per the schematic." }),
    lw("MB.bB2", "V2.4", "red", { via: [[7.6, 10.6]] }),
    lw("V2.5", "MB.tG2", "yellow", { via: [[9.45, 8.75]], note: "Grid wire up through a hole, under the board to the grid eyelet." }),
    lw("MB.bK2", "V2.8", "yellow"),
    lw("OTs.hot", "SJ.tip", "yellow"),
    lw("MB.bFB", "SJ.tip", "yellow", { via: [[10.0, 10.5]], note: "Negative feedback from the speaker jack." }),
    lw("OTs.com", "SJ.sleeve", "black", { via: [[9.3, 10.4], [10.9, 12.4]], note: "Not drawn on the layout: the OT secondary's other lead goes to the jack sleeve (grounded)." }),
    lw("SJ.sleeve", "GSJ.g", "bare"),
    // 12AX7
    lw("V1.1", "MB.bP1", "yellow", { via: [[13.2, 10.5]] }),
    lw("V1.2", "jG1.j", "yellow", { via: [[13.5, 12.1], [13.6, 10.0], [13.3, 8.75]] }),
    lw("V1.3", "MB.bK1", "yellow", { via: [[12.9, 12.5], [14.1, 12.2], [14.0, 11.0]] }),
    lw("V1.6", "MB.bP2", "yellow"),
    lw("V1.8", "jK2.j", "yellow", { via: [[12.55, 10.5], [12.15, 8.75]] }),
    lw("VR1.2", "V1.7", "red", { via: [[9.6, 2.6], [10.15, 4.0], [9.45, 6.0], [12.15, 8.75]], note: "Red wire from the volume wiper, down through the board and out through a hole to pin 7." }),
    // controls
    lw("VR1.1", "GVOL.g", "bare"),
    lw("VR2.2", "VR1.3", "yellow", { via: [[8.6, 2.2], [9.6, 2.3]] }),
    lw("VR1.3", "MB.tC2", "yellow"),
    // inputs
    lw("J1.tip", "MB.tIn1", "yellow"),
    lw("J1.tip", "J2.sw", "bare", { via: [[13.4, 3.95], [13.85, 3.6]] }),
    lw("J2.tip", "MB.tIn2", "yellow"),
    lw("J1.sleeve", "MB.tK1g", "bare", { via: [[12.6, 3.6]], note: "Ground from the input jack to the V1a cathode eyelet." }),
    lw("J1.sw", "J1.sleeve", "bare", { note: "Not drawn: the schematic grounds input 1's switch contact." }),
    lw("J1.sleeve", "GJ1.g", "bare"),
    lw("J2.sleeve", "GJ2.g", "bare"),
  ],
  notes: [{ x: 4.6, y: 12.45, w: 2.9, text: "Factory drawing: not to scale. Wire routes simplified; terminals and connections follow the original. All resistors 1/2 watt unless otherwise noted." }],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-princeton-5f2a",
  name: "Princeton 5F2-A",
  maker: "Fender",
  family: "Princeton",
  code: "5F2-A",
  era: "Narrow-panel tweed",
  summary:
    "The last tweed Princeton: two inputs, volume and a 1 MEG tone control that bridges the volume pot, a bypassed first stage, a single cathode-biased 6V6 and a 5Y3. Resistor-fed filter string (no choke) with 16+16µF up front. About 5 watts.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's 5F2-A schematic and layout (K-EG). No voltages are given on either page. On the layout, the 8µF cap next to the 10K is marked \"8 / 450\" in a hand that could read 460: 450V (as on the schematic) is used. The layout doesn't draw the OT primary's B+ lead, the OT secondary ground, the PT center-tap and heater ground leads, the pilot lamp ground, or a ground for input 1's switch contact: these were added per the schematic. Input jack lugs were identified from their wiring (bottom lug = tip). Near the 12AX7 socket the pin 1 and pin 2 wires cross; they were connected per the schematic (plate to pin 1, grid to pin 2). Check every value against the source drawing before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Princeton/5F2A NPTw3.pdf", pages: "1", contains: ["schematic", "notes"] },
    { file: "Amps1/Fender/Princeton/5F2A NPTw3.pdf", pages: "2", contains: ["layout"] },
  ],
  specs: {
    power: "≈ 5W",
    preamp: "1 × 12AX7",
    powerTubes: "1 × 6V6GT (single-ended, class A)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume, Tone",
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
        title: "Inputs, volume and tone",
        body: "The input jacks are switched: input 1's switch grounds the input with no plug inserted; input 2's switch connects it to input 1's tip. The 1M grid leak mounts right on input 1's lugs. On the controls, the .005 tone cap goes from the tone pot to ground, the .0005 bridges from the tone pot to the volume wiper, and the tone wiper joins the top of the volume pot.",
      },
    ],
    finalNotes: "The heater winding has one side grounded (no center tap): wire it as shown.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 1,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 470,
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .05µF line-to-ground cap (C11). This is a safety upgrade, not a tone mod: do it on every build." },
    { title: "Power-tube grid stopper", body: "Add a 1.5k resistor right at 6V6 pin 5 in series with the grid lead to suppress parasitic oscillation." },
    { title: "Feedback switch", body: "Put an SPST switch in series with R7 (22K): open removes the feedback for more gain and a looser sound." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 2,
    noval: 1,
    knobs: 2,
    extra: [
      { item: "Switched input jacks (2)", qty: 2 },
      { item: "SPST power switch", qty: 1 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
