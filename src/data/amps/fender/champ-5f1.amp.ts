/**
 * Fender Champ 5F1 — transcribed from the original Fender schematic (page 1) and
 * layout drawing (page 2) of Amps1/Fender/Champ/5F1 NPTw2.pdf.
 *
 * REFERENCE EXAMPLE for transcribers: see docs/TRANSCRIBING.md.
 * - Schematic: every part and connection on the drawing, values exactly as printed.
 *   Fender drawings have no reference designators; ours are assigned in signal order.
 * - Layout: positions measured in page inches off the layout page rendered at
 *   100 dpi (scripts/grid.py). Part positions follow the drawing; wire routes are
 *   simplified to straight runs between the same terminals.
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
  p("jacksw", "J2", 70, 220, 0, { ref: "J2", value: "Input 2", role: "Input 2 (lower gain). With nothing plugged in, its switch contact joins it to input 1's tip node." }),
  p("jacksw", "J1", 70, 320, 0, { ref: "J1", value: "Input 1", role: "Input 1 (higher gain). Its switch contact grounds the input when nothing is plugged in, keeping the amp quiet." }),
  gnd("G1", 100, 260),
  gnd("G2", 100, 360),
  gnd("G3", 115, 450),
  p("resistor", "R1", 200, 220, 0, { ref: "R1", value: "68K", rating: "1/2W", role: "Input 2 mixing/grid-stopper resistor." }),
  p("resistor", "R2", 200, 320, 0, { ref: "R2", value: "68K", rating: "1/2W", role: "Input 1 mixing/grid-stopper resistor." }),
  jn("JT1", 130, 320),
  p("resistor", "R3", 130, 380, 90, { ref: "R3", value: "1 MEG", rating: "1/2W", role: "Input grid-leak to ground." }),
  gnd("G4", 130, 430),
  jn("JG1", 260, 270),

  /* ---- V1a ---- */
  p("triode", "V1a", 330, 270, 0, {
    ref: "V1a",
    value: "12AX7",
    role: "First gain stage.",
    pinNums: { P: "1", G: "2", K: "3" },
    voltages: { P: "+150V", K: "+1.5V" },
  }),
  p("resistor", "R4", 330, 370, 90, { ref: "R4", value: "1500", rating: "1/2W", role: "V1a cathode resistor (unbypassed on the 5F1)." }),
  gnd("G5", 330, 420),
  p("resistor", "R5", 330, 160, 90, { ref: "R5", value: "100K", rating: "1/2W", role: "V1a plate load." }),
  nl("NB3a", 330, 110, 270, "B+3", "+250V"),
  p("capacitor", "C1", 400, 230, 0, { ref: "C1", value: ".02µF", rating: "600V", role: "Coupling cap from V1a to the volume control." }),
  p("pot", "VR1", 470, 280, 90, { ref: "VR1", value: "1 MEG", role: "Volume control. On the 5F1 the power switch (SW1) is mounted on the back of this pot." }),
  gnd("G6", 470, 330),

  /* ---- V1b ---- */
  p("triode", "V1b", 570, 280, 0, {
    ref: "V1b",
    value: "12AX7",
    role: "Second gain stage; receives the negative feedback at its cathode.",
    pinNums: { P: "6", G: "7", K: "8" },
    voltages: { P: "+150V", K: "+1.5V" },
  }),
  jn("JK2", 570, 340),
  p("resistor", "R6", 570, 390, 90, { ref: "R6", value: "1500", rating: "1/2W", role: "V1b cathode resistor." }),
  gnd("G7", 570, 440),
  p("resistor", "R7", 640, 340, 0, { ref: "R7", value: "22K", rating: "1/2W", role: "Negative feedback resistor from the speaker output." }),
  nl("NFB1", 690, 340, 90, "FB"),
  p("resistor", "R8", 570, 170, 90, { ref: "R8", value: "100K", rating: "1/2W", role: "V1b plate load." }),
  nl("NB3b", 570, 120, 270, "B+3", "+250V"),
  p("capacitor", "C2", 640, 240, 0, { ref: "C2", value: ".02µF", rating: "600V", role: "Coupling cap to the 6V6 grid." }),
  jn("JG2", 720, 240),
  p("resistor", "R9", 720, 300, 90, { ref: "R9", value: "220K", rating: "1/2W", role: "6V6 grid-leak resistor." }),
  gnd("G8", 720, 350),

  /* ---- Power stage ---- */
  p("pentode", "V2", 780, 240, 0, {
    ref: "V2",
    value: "6V6GT",
    role: "Single-ended class-A power tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { K: "+18V" },
  }),
  nl("NB2a", 850, 230, 0, "B+2", "+295V"),
  p("resistor", "R10", 780, 340, 90, { ref: "R10", value: "470", rating: "1W", role: "6V6 cathode (bias) resistor. Fender doesn't mark a wattage; use at least 1W." }),
  p("ecap", "C3", 820, 340, 90, { ref: "C3", value: "25µF", rating: "25V", role: "6V6 cathode bypass." }),
  gnd("G9", 780, 390),
  gnd("G10", 820, 390),
  p("ot", "OT", 900, 170, 0, { ref: "OT", value: "Champ OT", rating: "single-ended", role: "Single-ended output transformer (blue lead to the 6V6 plate, red to B+)." }),
  nl("NB1a", 830, 190, 180, "B+1", "+340V"),
  jn("JS1", 980, 150),
  jn("JS2", 980, 190),
  gnd("G11", 980, 210),
  nl("NFB2", 980, 120, 270, "FB"),
  p("speaker", "SPK", 1050, 170, 0, { ref: "SPK", value: "Speaker", role: "Original: 8\" speaker via the speaker jack. Match the OT's secondary impedance." }),

  /* ---- Mains ---- */
  p("block", "AC", 60, 640, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  p("switch", "SW1", 190, 600, 0, { ref: "SW1", value: "AC switch", role: "Power switch, mounted on the volume pot." }),
  p("fuse", "F1", 190, 680, 0, { ref: "F1", value: "2 AMP", role: "Mains fuse (2A in the original, for 117V)." }),
  jn("JDC", 260, 680),
  p("capacitor", "C7", 260, 730, 90, {
    ref: "C7",
    value: ".05µF",
    rating: "600V",
    role: "Line-to-chassis \"death cap\". It can put mains voltage on the chassis if it fails: leave it out of a modern build with a grounded cord.",
  }),
  gnd("G12", 260, 780),

  /* ---- Power transformer & rectifier ---- */
  p("xfmr", "PT", 380, 680, 0, {
    ref: "PT",
    value: "Champ PT",
    role: "Power transformer: 117V primary; HV secondary with grounded center tap; 5V rectifier winding; 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "117V" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G13", 450, 630),
  p("rectifier", "V3", 560, 550, 0, {
    ref: "V3",
    value: "5Y3GT",
    role: "Full-wave rectifier; B+ is taken from the filament.",
    pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" },
  }),
  gnd("G14", 450, 730),
  p("lamp", "PL1", 480, 800, 90, { ref: "PL1", value: "Pilot lite", role: "Pilot light on the 6.3V heater line." }),
  gnd("G15", 480, 850),

  /* ---- Filter string ---- */
  jn("JB1", 680, 590),
  p("ecap", "C4", 680, 640, 90, { ref: "C4", value: "16µF", rating: "450V", role: "First filter (reservoir) cap: B+1 for the output transformer." }),
  gnd("G16", 680, 690),
  nl("NB1b", 680, 560, 270, "B+1", "+340V"),
  p("resistor", "R11", 750, 590, 0, { ref: "R11", value: "10K", rating: "1W", role: "Dropping resistor to the screen supply (B+2)." }),
  jn("JB2", 810, 590),
  p("ecap", "C5", 810, 640, 90, { ref: "C5", value: "8µF", rating: "450V", role: "Screen supply filter cap (B+2)." }),
  gnd("G17", 810, 690),
  nl("NB2b", 810, 560, 270, "B+2", "+295V"),
  p("resistor", "R12", 880, 590, 0, { ref: "R12", value: "22K", rating: "1/2W", role: "Dropping resistor to the preamp supply (B+3)." }),
  jn("JB3", 940, 590),
  p("ecap", "C6", 940, 640, 90, { ref: "C6", value: "8µF", rating: "450V", role: "Preamp supply filter cap (B+3)." }),
  gnd("G18", 940, 690),
  nl("NB3c", 940, 560, 270, "B+3", "+250V"),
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
  w("V1a.K", "R4.1"),
  w("R4.2", "G5.g"),
  w("V1a.P", "R5.2"),
  w("R5.1", "NB3a.n"),
  w("V1a.P", "C1.1"),
  w("C1.2", "VR1.cw"),
  w("VR1.ccw", "G6.g"),
  w("VR1.w", "V1b.G"),
  // V1b
  w("V1b.K", "JK2.j"),
  w("JK2.j", "R6.1"),
  w("R6.2", "G7.g"),
  w("JK2.j", "R7.1"),
  w("R7.2", "NFB1.n"),
  w("V1b.P", "R8.2"),
  w("R8.1", "NB3b.n"),
  w("V1b.P", "C2.1"),
  w("C2.2", "JG2.j"),
  w("JG2.j", "R9.1"),
  w("R9.2", "G8.g"),
  w("JG2.j", "V2.G1"),
  // power stage
  w("V2.G2", "NB2a.n"),
  w("V2.K", "R10.1"),
  w("R10.1", "C3.+"),
  w("R10.2", "G9.g"),
  w("C3.-", "G10.g"),
  w("V2.P", "OT.P", { route: "vh" }),
  w("OT.BP", "NB1a.n"),
  w("OT.S1", "JS1.j"),
  w("JS1.j", "SPK.+"),
  w("JS1.j", "NFB2.n"),
  w("OT.S2", "JS2.j"),
  w("JS2.j", "SPK.-"),
  w("JS2.j", "G11.g"),
  // mains
  w("AC.L", "SW1.1"),
  w("AC.N", "F1.1"),
  w("SW1.2", "PT.P1"),
  w("F1.2", "JDC.j"),
  w("JDC.j", "PT.P2", { route: "vh" }),
  w("JDC.j", "C7.1"),
  w("C7.2", "G12.g"),
  // rectifier
  w("PT.HV1", "V3.P1", { via: [[480, 610], [480, 490], [540, 490]] }),
  w("PT.HV2", "V3.P2", { via: [[500, 650], [500, 480], [580, 480]] }),
  w("PT.HVCT", "G13.g"),
  w("PT.F1", "V3.F1", { via: [[520, 680], [520, 610], [550, 610]] }),
  w("PT.F2", "V3.F2", { via: [[600, 700], [600, 610], [570, 610]] }),
  w("V3.F2", "JB1.j"),
  // heaters
  w("PT.H1", "G14.g"),
  w("PT.H2", "PL1.1", { via: [[480, 750]] }),
  w("PL1.2", "G15.g"),
  // filter string
  w("JB1.j", "C4.+"),
  w("C4.-", "G16.g"),
  w("JB1.j", "NB1b.n"),
  w("JB1.j", "R11.1"),
  w("R11.2", "JB2.j"),
  w("JB2.j", "C5.+"),
  w("C5.-", "G17.g"),
  w("JB2.j", "NB2b.n"),
  w("JB2.j", "R12.1"),
  w("R12.2", "JB3.j"),
  w("JB3.j", "C6.+"),
  w("C6.-", "G18.g"),
  w("JB3.j", "NB3c.n"),
];

const schematic: Schematic = {
  title: "Fender Champ 5F1",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 560,
      y: 780,
      width: 420,
      text: "6.3V winding (PT H2) feeds all heaters and the pilot light; the other side (H1) is grounded. V1 (12AX7): pins 4+5 tied to H2, pin 9 to ground. V2 (6V6GT): pin 7 to H2, pin 2 to ground.",
    },
    { id: "a2", x: 40, y: 60, width: 560, text: "Voltages from Fender's layout drawing: read to ground with an electronic voltmeter, values ±20%." },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });

/** Main eyelet board: eyelets measured off the drawing (page inches). */
const MB = {
  // top row (y ≈ 6.0)
  tL: [6.45, 6.0], // heater pass-through
  tC4: [7.25, 6.05], // 16µF top (ground)
  tC5: [8.4, 5.95], // 8µF top (ground)
  tW: [8.75, 6.0], // volume wiper wire
  tC6: [9.45, 6.05], // 8µF top (ground)
  tR10: [10.2, 6.0], // 470 top (ground)
  tG: [10.8, 5.95], // ground node: 25µF, 220K, 1500 (V1b)
  tG2: [11.85, 5.95], // 6V6 grid node: 220K, .02
  tC1: [13.25, 5.95], // .02 to volume
  tR2: [13.65, 5.95], // 68K from input 1
  tR1: [14.05, 5.95], // 68K from input 2
  tR4: [14.95, 5.95], // 1500 (V1a) ground end
  // bottom row (y ≈ 9.1–9.3)
  bL: [6.45, 9.3], // heater pass-through
  bB1: [7.25, 9.15], // +340V
  bB2: [8.35, 9.2], // +295V
  bB3: [9.5, 9.1], // +250V
  bR10: [10.2, 9.2], // 470 bottom
  bK2: [10.85, 9.2], // +18V 6V6 cathode
  bFB: [11.35, 9.2], // 22K feedback, to speaker jack
  bC2: [11.9, 9.2], // .02 to V1b plate
  bP2: [12.45, 9.1], // V1b plate (100K)
  bP1x: [12.6, 9.1], // V1a plate (100K)
  bP1: [13.35, 9.2], // +150V V1a plate (.02)
  bG1: [14.0, 9.05], // V1a grid
  bK1: [14.95, 9.2], // +1.5V V1a cathode
} as Record<string, [number, number]>;

const layout: Layout = {
  title: "Fender 5F1 layout",
  source: { kind: "manufacturer", maker: "Fender", reference: "Fender \"Champ-Amp\" Layout, Model 5F1 (Amps1/Fender/Champ/5F1 NPTw2.pdf, page 2)" },
  notToScale: true,
  chassis: {
    x: 0.4,
    y: 1.85,
    w: 15.15,
    h: 11.35,
    // Fender draws the chassis flattened: control panel on top, the pan with the eyelet board, then the tube panel.
    folds: [{ y: 5.05 }, { y: 10.1 }],
    panels: [
      { x: 0.6, y: 2.15, label: "Control panel" },
      { x: 0.6, y: 5.4, label: "Chassis pan" },
      { x: 2.0, y: 10.42, label: "Tube panel" },
    ],
  },
  boards: [{ id: "MB", kind: "eyelet", label: "Eyelet board", rect: [6.2, 5.75, 9.25, 3.85], terminals: MB }],
  fixtures: [
    // sockets, bottom view; rotation matches the drawing (pin 1 at about 5 o'clock / 2 o'clock)
    { id: "V3", kind: "octal", label: "5Y3GT", x: 4.2, y: 11.7, rot: 127, part: "V3", pinMap: { "2": "V3.F1", "4": "V3.P1", "6": "V3.P2", "8": "V3.F2" } },
    { id: "V2", kind: "octal", label: "6V6GT", x: 8.4, y: 11.7, rot: 127, part: "V2", pinMap: { "3": "V2.P", "4": "V2.G2", "5": "V2.G1", "8": "V2.K" } },
    {
      id: "V1",
      kind: "noval",
      label: "12AX7",
      x: 13.35,
      y: 11.7,
      rot: 41,
      part: "V1a",
      pinMap: { "1": "V1a.P", "2": "V1a.G", "3": "V1a.K", "6": "V1b.P", "7": "V1b.G", "8": "V1b.K" },
    },
    // power transformer drawn as a circle with its leads radiating out
    {
      id: "PT",
      kind: "transformer",
      label: "PT",
      shape: "circle",
      x: 2.5,
      y: 6.45,
      w: 0.6,
      part: "PT",
      leads: [
        { name: "blk1", color: "black", label: "black (primary)", at: [-0.25, -0.55] },
        { name: "blk2", color: "black", label: "black (primary)", at: [0.5, -0.4] },
        { name: "grn1", color: "green", label: "green (6.3V, grounded side)", at: [-0.55, 0.15] },
        { name: "redyel", color: "redyellow", label: "red/yellow (HV center tap)", at: [-0.5, 0.35] },
        { name: "grn2", color: "green", label: "green (6.3V)", at: [0.4, -0.5] },
        { name: "red1", color: "red", label: "red (HV)", at: [0.05, 0.6] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.35, 0.5] },
        { name: "yel1", color: "yellow", label: "yellow (5V)", at: [-0.2, 0.6] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [0.55, 0.35] },
      ],
      pinMap: { blk1: "PT.P2", blk2: "PT.P1", grn1: "PT.H1", grn2: "PT.H2", redyel: "PT.HVCT", red1: "PT.HV1", red2: "PT.HV2", yel1: "PT.F1", yel2: "PT.F2" },
    },
    // output transformer leads come in through two grommets (OT is on the speaker baffle)
    { id: "OTp", kind: "generic", label: "OT primary", shape: "circle", x: 7.6, y: 9.65, w: 0.3, part: "OT", terminals: { blue: [-0.05, 0.2], red: [0.15, -0.15] }, pinMap: { blue: "OT.P", red: "OT.BP" } },
    { id: "OTs", kind: "generic", label: "OT secondary", shape: "circle", x: 10.85, y: 9.75, w: 0.3, part: "OT", terminals: { hot: [0.15, 0.15], com: [-0.15, 0.15] }, pinMap: { hot: "OT.S1", com: "OT.S2" } },
    { id: "SJ", kind: "jack", label: "Speaker jack", x: 11.1, y: 11.3, part: "SPK", pinMap: { tip: "SPK.+", sleeve: "SPK.-" } },
    // volume pot with the power switch on its back
    {
      id: "VR1",
      kind: "generic",
      label: "Volume (1 MEG) + AC switch",
      shape: "circle",
      x: 8.4,
      y: 3.5,
      w: 1.1,
      part: "VR1",
      terminals: { "1": [-0.5, -0.35], "2": [0.25, 0.45], "3": [0.55, -0.4], s1: [-0.2, 0.05], s2: [0.2, -0.1] },
      pinMap: { "1": "VR1.ccw", "2": "VR1.w", "3": "VR1.cw", s1: "SW1.2", s2: "SW1.1" },
    },
    { id: "F1", kind: "generic", label: "2 AMP fuse", shape: "circle", x: 2.6, y: 3.35, w: 0.9, part: "F1", terminals: { a: [-0.35, -0.4], b: [0.5, 0.35] }, pinMap: { a: "F1.1", b: "F1.2" } },
    { id: "PL", kind: "generic", label: "Pilot lite", shape: "circle", x: 4.55, y: 3.4, w: 0.8, part: "PL1", terminals: { a: [0.2, 0.4], b: [-0.35, 0.3] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "ACL", kind: "generic", label: "AC line", shape: "circle", x: 1.3, y: 10.6, w: 0.35, part: "AC", terminals: { a: [0.2, -0.15], b: [0.1, -0.25] }, pinMap: { a: "AC.N", b: "AC.L" }, note: "2-prong cord: either side may be either prong." },
    // input jacks (drawn at the top right); terminals face down toward the board
    { id: "J1", kind: "jacksw", label: "Input 1", x: 12.6, y: 2.8, rot: 180, part: "J1", pinMap: { tip: "J1.T", sleeve: "J1.S", sw: "J1.SW" } },
    { id: "J2", kind: "jacksw", label: "Input 2", x: 13.85, y: 2.8, rot: 180, part: "J2", pinMap: { tip: "J2.T", sleeve: "J2.S", sw: "J2.SW" } },
    // free solder joints
    { id: "jDC", kind: "joint", label: "", x: 3.05, y: 2.45, pinMap: {} },
    { id: "jK2", kind: "joint", label: "+1.5V", x: 11.35, y: 7.7, pinMap: {} },
    { id: "jP", kind: "joint", label: "", x: 12.65, y: 7.5, pinMap: {} },
    { id: "jG1", kind: "joint", label: "", x: 13.9, y: 7.75, pinMap: {} },
    // ground points
    { id: "GDC", kind: "groundlug", label: "Ground (.05 cap)", x: 1.15, y: 2.4, pinMap: {} },
    { id: "GPT", kind: "groundlug", label: "Ground (PT center tap, heater)", x: 1.2, y: 8.6, pinMap: {} },
    { id: "GPL", kind: "groundlug", label: "Ground (pilot)", x: 4.1, y: 3.95, pinMap: {} },
    { id: "GIN", kind: "groundlug", label: "Ground (inputs)", x: 11.8, y: 3.1, pinMap: {} },
    { id: "GB1", kind: "groundlug", label: "Ground (board)", x: 7.25, y: 5.4, pinMap: {} },
    { id: "GB2", kind: "groundlug", label: "Ground (board)", x: 9.45, y: 5.4, pinMap: {} },
    { id: "GB3", kind: "groundlug", label: "Ground (board)", x: 14.95, y: 5.3, pinMap: {} },
    { id: "GV2", kind: "groundlug", label: "Ground (6V6 heater)", x: 7.0, y: 12.25, pinMap: {} },
    { id: "GV1", kind: "groundlug", label: "Ground (12AX7 heater)", x: 13.3, y: 10.85, pinMap: {} },
    { id: "GSJ", kind: "groundlug", label: "Ground (speaker jack)", x: 11.75, y: 10.6, pinMap: {} },
  ],
  placements: [
    // filter caps and dropping resistors
    { part: "C4", leads: { "-": "MB.tC4", "+": "MB.bB1" } },
    { part: "C5", leads: { "-": "MB.tC5", "+": "MB.bB2" } },
    { part: "C6", leads: { "-": "MB.tC6", "+": "MB.bB3" } },
    { part: "R11", leads: { "1": "MB.bB1", "2": "MB.bB2" } },
    { part: "R12", leads: { "1": "MB.bB2", "2": "MB.bB3" } },
    // 6V6 cathode and grid
    { part: "R10", leads: { "2": "MB.tR10", "1": "MB.bR10" } },
    { part: "C3", leads: { "-": "MB.tG", "+": "MB.bK2" } },
    { part: "R9", leads: { "2": "MB.tG", "1": "MB.tG2" } },
    { part: "C2", leads: { "2": "MB.tG2", "1": "MB.bC2" } },
    // V1b cathode + feedback, stacked in one column with a joint between
    { part: "R6", leads: { "2": "MB.tG", "1": "jK2.j" } },
    { part: "R7", leads: { "1": "jK2.j", "2": "MB.bFB" } },
    // plate loads meet at a joint fed from +250V
    { part: "R8", leads: { "1": "jP.j", "2": "MB.bP2" } },
    { part: "R5", leads: { "1": "jP.j", "2": "MB.bP1x" } },
    { part: "C1", leads: { "1": "MB.bP1", "2": "MB.tC1" } },
    // input network
    { part: "R2", leads: { "1": "MB.tR2", "2": "jG1.j" } },
    { part: "R1", leads: { "1": "MB.tR1", "2": "jG1.j" } },
    { part: "R4", leads: { "2": "MB.tR4", "1": "MB.bK1" } },
    { part: "R3", leads: { "1": "J1.tip", "2": "GIN.g" } },
    { part: "C7", leads: { "1": "jDC.j", "2": "GDC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "F1.a", "black"),
    lw("F1.b", "PT.blk1", "black"),
    lw("F1.b", "jDC.j", "black"),
    lw("ACL.b", "VR1.s2", "black"),
    lw("VR1.s1", "PT.blk2", "black"),
    // heaters: PT → pilot → through the board → 6V6 pin 7 → 12AX7 pins 4+5; other sides grounded
    lw("PT.grn1", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PT.grn2", "PL.a", "green"),
    lw("PL.b", "GPL.g", "bare"),
    lw("PL.a", "MB.tL", "green"),
    lw("MB.tL", "MB.bL", "green", { note: "Heater wire runs under the board." }),
    lw("MB.bL", "V2.7", "green", { via: [[8.9, 10.7]] }),
    lw("V2.2", "GV2.g", "bare"),
    lw("V2.7", "V1.4", "green"),
    lw("V1.4", "V1.5", "bare"),
    lw("V1.9", "GV1.g", "bare"),
    // rectifier
    lw("PT.red1", "V3.4", "red"),
    lw("PT.red2", "V3.6", "red"),
    lw("PT.yel1", "V3.2", "yellow"),
    lw("PT.yel2", "V3.8", "yellow"),
    lw("V3.8", "MB.bB1", "red", { note: "B+ is taken from the 5Y3 filament (pin 8)." }),
    // board ground bus (under the board on the original)
    lw("MB.tC4", "MB.tC5", "bare"),
    lw("MB.tC5", "MB.tC6", "bare", { via: [[8.4, 5.82], [9.45, 5.82]] }),
    lw("MB.tC6", "MB.tR10", "bare"),
    lw("MB.tR10", "MB.tG", "bare"),
    lw("MB.tG", "MB.tR4", "bare", { via: [[10.8, 5.82], [14.95, 5.82]], note: "Ground bus along the top of the board." }),
    lw("MB.tC4", "GB1.g", "bare"),
    lw("MB.tC6", "GB2.g", "bare"),
    lw("MB.tR4", "GB3.g", "bare"),
    // board jumpers
    lw("MB.bR10", "MB.bK2", "bare"),
    lw("MB.bC2", "MB.bP2", "bare"),
    lw("MB.bP1x", "MB.bP1", "bare"),
    lw("MB.bB3", "jP.j", "red", { note: "+250V to the 12AX7 plate resistors (under the board on the original)." }),
    lw("jG1.j", "MB.bG1", "yellow"),
    // output stage
    lw("OTp.red", "MB.bB1", "red"),
    lw("OTp.blue", "V2.3", "blue", { via: [[7.3, 11.9]] }),
    lw("V2.4", "MB.bB2", "red"),
    lw("V2.8", "MB.bK2", "yellow"),
    lw("V2.5", "MB.tG2", "yellow"),
    lw("OTs.hot", "SJ.tip", "yellow"),
    lw("OTs.com", "SJ.sleeve", "black"),
    lw("SJ.sleeve", "GSJ.g", "bare"),
    lw("MB.bFB", "SJ.tip", "yellow", { note: "Negative feedback from the speaker jack." }),
    // 12AX7
    lw("V1.1", "MB.bP1", "yellow"),
    lw("V1.2", "MB.bG1", "yellow", { via: [[14.1, 11.9]] }),
    lw("V1.3", "MB.bK1", "yellow", { via: [[14.4, 12.2]] }),
    lw("V1.6", "MB.bP2", "yellow"),
    lw("V1.7", "MB.tW", "yellow"),
    lw("V1.8", "jK2.j", "yellow"),
    // volume pot
    lw("VR1.1", "GIN.g", "bare", { via: [[7.9, 2.75], [11.8, 2.75]] }),
    lw("VR1.2", "MB.tW", "red", { note: "Red wire from the volume wiper." }),
    lw("VR1.3", "MB.tC1", "yellow"),
    // inputs
    lw("J1.tip", "MB.tR2", "yellow"),
    lw("J2.tip", "MB.tR1", "yellow"),
    lw("J2.sw", "J1.tip", "bare", { via: [[13.85, 3.6], [12.78, 3.6]] }),
    lw("J1.sw", "GIN.g", "bare"),
    lw("J1.sleeve", "GIN.g", "bare"),
    lw("J2.sleeve", "GIN.g", "bare"),
  ],
  notes: [
    { x: 0.6, y: 12.6, w: 6, text: "Factory drawing: not to scale. Wire routes are approximate; terminals and connections follow the original." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-champ-5f1",
  name: "Champ 5F1",
  maker: "Fender",
  family: "Champ",
  code: "5F1",
  years: "1958–1964",
  era: "Narrow-panel tweed",
  summary:
    "The classic first build: two inputs, one volume knob, a 12AX7, a single cathode-biased 6V6 and a 5Y3 rectifier. About 5 watts of class-A tone that breaks up early. Few parts and nothing to adjust make it the most recommended starter amp.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's original 5F1 schematic and layout. Fender doesn't mark resistor wattages: the ratings shown are recommendations. Check every value against the source drawing before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Champ/5F1 NPTw2.pdf", pages: "1", contains: ["schematic"] },
    { file: "Amps1/Fender/Champ/5F1 NPTw2.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 5W",
    preamp: "1 × 12AX7",
    powerTubes: "1 × 6V6GT (single-ended, class A)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume (with power switch)",
    speaker: "8\" (original); match the OT secondary",
    difficulty: 1,
    buildHours: "10–20",
    approxCost: "$300–500",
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
        title: "Inputs and volume/switch pot",
        body: "The input jacks are switched: input 1's switch grounds the input with no plug inserted; input 2's switch connects it to input 1's tip node. Confirm which lug is the switch contact with a meter before wiring. The volume pot carries the power switch on its back, so mains wiring runs to it: keep that pair twisted and away from the input wiring.",
      },
    ],
    finalNotes: "The heater winding has one side grounded on the 5F1 (no center tap): wire it as shown.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 1,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 470,
    typicalCathode: "+18V",
    typicalPlate: "about +335V (B+1 is +340V)",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .05µF line-to-ground cap (C7). This is a safety upgrade, not a tone mod: do it on every build." },
    {
      title: "Power-tube grid stopper",
      body: "Add a 1.5k resistor right at 6V6 pin 5 in series with the grid lead to suppress parasitic oscillation.",
      patch: {
        removeWires: [{ a: "JG2.j", b: "V2.G1" }],
        changeParts: [{ id: "V2", set: { x: 820 } }],
        addParts: [p("resistor", "mod-gs-R", 750, 240, 0, { ref: "R13", value: "1.5K", rating: "1/2W", role: "Grid stopper (mod): solder it right at 6V6 pin 5." })],
        addWires: [
          { id: "mod-gs-w1", a: "JG2.j", b: "mod-gs-R.1" },
          { id: "mod-gs-w2", a: "mod-gs-R.2", b: "V2.G1" },
        ],
      },
    },
    {
      title: "Bypass the first stage",
      body: "Add a 25µF/25V cap across R4 (V1a cathode, as on many later Champs) for more gain and fuller bass.",
      patch: {
        addParts: [p("ecap", "mod-byp-C", 380, 370, 90, { ref: "C10", value: "25µF", rating: "25V", role: "Cathode bypass cap (mod) across R4." })],
        addWires: [
          { id: "mod-byp-w1", a: "R4.1", b: "mod-byp-C.+" },
          { id: "mod-byp-w2", a: "R4.2", b: "mod-byp-C.-" },
        ],
      },
    },
    {
      title: "Feedback switch",
      body: "Put an SPST switch in series with R7 (22K): open removes the feedback for more gain and a looser, rawer sound.",
      patch: {
        removeWires: [{ a: "JS1.j", b: "NFB2.n" }],
        changeParts: [{ id: "NFB2", set: { y: 50 } }],
        addParts: [p("switch", "mod-fb-S", 980, 90, 90, { ref: "SW2", value: "SPST", panel: "Feedback", role: "Feedback on/off (mod), at the speaker end of the feedback wire." })],
        addWires: [
          { id: "mod-fb-w1", a: "JS1.j", b: "mod-fb-S.2" },
          { id: "mod-fb-w2", a: "mod-fb-S.1", b: "NFB2.n" },
        ],
      },
    },
    { title: "Bigger speaker", body: "A 10\" speaker in a larger cab gives far more low end than the original 8\"." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 2,
    noval: 1,
    knobs: 1,
    extra: [
      { item: "Switched input jacks (2)", qty: 2 },
      { item: "1 MEG volume pot with SPST power switch", qty: 1 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
