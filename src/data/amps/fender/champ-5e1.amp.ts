/**
 * Fender Champ 5E1 — transcribed from the original Fender schematic (page 1) and
 * layout drawing (page 2) of Amps1/Fender/Champ/5E1 NPTw1.pdf.
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 * Layout positions are page inches off page 2 rendered at 100 dpi. Wire routes are
 * simplified; wires the drawing shows dashed (running under the board) are noted.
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
  p("jacksw", "J1", 70, 320, 0, { ref: "J1", value: "Input 1", role: "Input 1 (higher gain). Its switch contact grounds the input when nothing is plugged in." }),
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
    voltages: { P: "+180V", K: "+1.5V" },
  }),
  jn("JK1", 330, 330),
  p("resistor", "R4", 330, 380, 90, { ref: "R4", value: "1500", rating: "1/2W", role: "V1a cathode resistor." }),
  p("ecap", "C1", 260, 380, 90, { ref: "C1", value: "25µF", rating: "25V", role: "V1a cathode bypass cap (the 5F1 dropped it)." }),
  gnd("G5", 330, 430),
  gnd("G5b", 260, 430),
  p("resistor", "R5", 330, 160, 90, { ref: "R5", value: "100K", rating: "1/2W", role: "V1a plate load." }),
  nl("NB3a", 330, 110, 270, "B+3", "+260V"),
  p("capacitor", "C2", 400, 230, 0, { ref: "C2", value: ".02µF", rating: "600V", role: "Coupling cap from V1a to the volume control." }),
  p("pot", "VR1", 470, 280, 90, { ref: "VR1", value: "1 MEG", role: "Volume control. The power switch (SW1) is mounted on the back of this pot." }),
  gnd("G6", 470, 330),

  /* ---- V1b ---- */
  p("triode", "V1b", 570, 280, 0, {
    ref: "V1b",
    value: "12AX7",
    role: "Second gain stage; receives the negative feedback at its cathode.",
    pinNums: { P: "6", G: "7", K: "8" },
    voltages: { P: "+180V", K: "+1.5V" },
  }),
  jn("JK2", 570, 340),
  p("resistor", "R6", 570, 390, 90, { ref: "R6", value: "1500", rating: "1/2W", role: "V1b cathode resistor (unbypassed)." }),
  gnd("G7", 570, 440),
  p("resistor", "R7", 640, 340, 0, { ref: "R7", value: "22K", rating: "1/2W", role: "Negative feedback resistor from the speaker output." }),
  nl("NFB1", 690, 340, 90, "FB"),
  p("resistor", "R8", 570, 170, 90, { ref: "R8", value: "100K", rating: "1/2W", role: "V1b plate load." }),
  nl("NB3b", 570, 120, 270, "B+3", "+260V"),
  p("capacitor", "C3", 640, 240, 0, { ref: "C3", value: ".02µF", rating: "600V", role: "Coupling cap to the 6V6 grid." }),
  jn("JG2", 720, 240),
  p("resistor", "R9", 720, 300, 90, { ref: "R9", value: "220K", rating: "1/2W", role: "6V6 grid-leak resistor." }),
  gnd("G8", 720, 350),

  /* ---- Power stage ---- */
  p("pentode", "V2", 780, 240, 0, {
    ref: "V2",
    value: "6V6GT",
    role: "Single-ended class-A power tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { K: "+19V" },
  }),
  nl("NB2a", 850, 230, 0, "B+2", "+305V"),
  p("resistor", "R10", 780, 340, 90, { ref: "R10", value: "470", rating: "1W", role: "6V6 cathode (bias) resistor. Fender doesn't mark a wattage; use at least 1W." }),
  p("ecap", "C4", 840, 340, 90, { ref: "C4", value: "25µF", rating: "25V", role: "6V6 cathode bypass." }),
  gnd("G9", 780, 390),
  gnd("G10", 840, 390),
  p("ot", "OT", 900, 170, 0, { ref: "OT", value: "Champ OT", rating: "single-ended", role: "Single-ended output transformer (blue lead to the 6V6 plate, red to B+2, shared with the screen)." }),
  nl("NB2c", 830, 190, 180, "B+2", "+305V"),
  jn("JS1", 980, 150),
  jn("JS2", 980, 190),
  gnd("G11", 980, 210),
  nl("NFB2", 980, 120, 270, "FB"),
  p("speaker", "SPK", 1050, 170, 0, { ref: "SPK", value: "Speaker", role: "Speaker via the speaker jack. Match the OT's secondary impedance." }),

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
  p("fuse", "F1", 190, 680, 0, { ref: "F1", value: "2 AMP", role: "Mains fuse." }),
  jn("JDC", 260, 680),
  p("capacitor", "C8", 260, 730, 90, {
    ref: "C8",
    value: ".05µF",
    rating: "600V",
    role: "Line-to-chassis \"death cap\". It can put mains voltage on the chassis if it fails: leave it out of a modern build with a grounded cord.",
  }),
  gnd("G12", 260, 780),

  /* ---- Power transformer & rectifier ---- */
  p("xfmr", "PT", 380, 680, 0, {
    ref: "PT",
    value: "Champ PT",
    role: "Power transformer: HV secondary with grounded center tap; 5V rectifier winding; 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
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
  nl("NB1a", 620, 590, 0, "B+1", "+320V"),
  jn("JB1", 730, 590),
  nl("NB1b", 730, 560, 270, "B+1", "+320V"),
  p("ecap", "C5", 730, 640, 90, { ref: "C5", value: "8µF", rating: "450V", role: "First filter (reservoir) cap, B+1." }),
  gnd("G16", 730, 690),
  p("choke", "L1", 770, 590, 0, { ref: "L1", value: "Choke", role: "Filter choke between B+1 and B+2 (no value printed). The layout shows its two leads coming in through the grommet by the 6V6." }),
  jn("JB2", 810, 590),
  p("ecap", "C6", 810, 640, 90, { ref: "C6", value: "8µF", rating: "450V", role: "B+2 filter cap: supply for the output transformer and the 6V6 screen." }),
  gnd("G17", 810, 690),
  nl("NB2b", 810, 560, 270, "B+2", "+305V"),
  p("resistor", "R11", 880, 590, 0, { ref: "R11", value: "22K", rating: "1/2W", role: "Dropping resistor to the preamp supply (B+3)." }),
  jn("JB3", 940, 590),
  p("ecap", "C7", 940, 640, 90, { ref: "C7", value: "8µF", rating: "450V", role: "Preamp supply filter cap (B+3)." }),
  gnd("G18", 940, 690),
  nl("NB3c", 940, 560, 270, "B+3", "+260V"),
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
  w("JK1.j", "C1.+", { via: [[260, 330]] }),
  w("R4.2", "G5.g"),
  w("C1.-", "G5b.g"),
  w("V1a.P", "R5.2"),
  w("R5.1", "NB3a.n"),
  w("V1a.P", "C2.1"),
  w("C2.2", "VR1.cw"),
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
  w("V1b.P", "C3.1"),
  w("C3.2", "JG2.j"),
  w("JG2.j", "R9.1"),
  w("R9.2", "G8.g"),
  w("JG2.j", "V2.G1"),
  // power stage
  w("V2.G2", "NB2a.n"),
  w("V2.K", "R10.1"),
  w("R10.1", "C4.+"),
  w("R10.2", "G9.g"),
  w("C4.-", "G10.g"),
  w("V2.P", "OT.P", { route: "vh" }),
  w("OT.BP", "NB2c.n"),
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
  w("JDC.j", "C8.1"),
  w("C8.2", "G12.g"),
  // rectifier
  w("PT.HV1", "V3.P1", { via: [[480, 610], [480, 490], [540, 490]] }),
  w("PT.HV2", "V3.P2", { via: [[500, 650], [500, 480], [580, 480]] }),
  w("PT.HVCT", "G13.g"),
  w("PT.F1", "V3.F1", { via: [[520, 680], [520, 610], [550, 610]] }),
  w("PT.F2", "V3.F2", { via: [[600, 700], [600, 610], [570, 610]] }),
  w("V3.F2", "NB1a.n", { route: "vh" }),
  // heaters
  w("PT.H1", "G14.g"),
  w("PT.H2", "PL1.1", { via: [[480, 750]] }),
  w("PL1.2", "G15.g"),
  // filter string
  w("JB1.j", "C5.+"),
  w("JB1.j", "NB1b.n"),
  w("C5.-", "G16.g"),
  w("JB1.j", "L1.1"),
  w("L1.2", "JB2.j"),
  w("JB2.j", "C6.+"),
  w("C6.-", "G17.g"),
  w("JB2.j", "NB2b.n"),
  w("JB2.j", "R11.1"),
  w("R11.2", "JB3.j"),
  w("JB3.j", "C7.+"),
  w("C7.-", "G18.g"),
  w("JB3.j", "NB3c.n"),
];

const schematic: Schematic = {
  title: "Fender Champ 5E1",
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
    { id: "a2", x: 40, y: 60, width: 640, text: "Voltages from Fender's schematic. The layout drawing gives +150V on the 12AX7 plates (schematic: +180V); both read to ground with an electronic voltmeter, ±20%." },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });

/** Main eyelet board: eyelets measured off the drawing (page inches). */
const MB = {
  // top row (y ≈ 5.9–6.1)
  tL: [5.6, 6.1], // heater pass-through hole
  tC5: [6.35, 5.97], // 8µF (+320V) top: ground
  tC6: [7.45, 5.97], // 8µF (+305V) top: ground
  tW: [7.95, 6.1], // hole for the red volume-wiper wire
  tC7: [8.55, 5.97], // 8µF (+260V) top: ground
  tG: [9.9, 5.95], // ground node: 470, 25µF, 1500 (V1b), 220K
  tG2: [11.05, 5.95], // 6V6 grid node: 220K, .02
  tC2: [12.55, 5.9], // .02 to volume
  tR2: [13.1, 5.9], // 68K from input 1
  tR1: [13.48, 5.9], // 68K from input 2
  tR4: [14.45, 5.9], // V1a cathode parts, ground end
  // bottom row (y ≈ 9.1–9.4)
  bL: [5.7, 9.42], // heater pass-through (oval hole)
  bRx: [5.8, 9.38], // rectifier B+ pass-through (same oval hole)
  bB1: [6.45, 9.4], // +320V
  bB2: [7.55, 9.4], // +305V
  bB3: [8.65, 9.4], // +260V
  bG2: [9.15, 9.1], // hole: 6V6 grid wire
  bK2: [9.95, 9.35], // +19V 6V6 cathode
  bFB: [10.45, 9.3], // 22K feedback, to speaker jack
  bP2: [11.1, 9.35], // +150V V1b plate
  bV1r: [11.95, 9.2], // oval hole: red lead (V1b grid)
  bV1y: [12.15, 9.2], // oval hole: yellow lead (V1b cathode)
  bP1: [12.6, 9.3], // +150V V1a plate
  bG1: [13.35, 9.1], // hole: V1a grid
  bK1: [14.5, 9.25], // +1.5V V1a cathode
} as Record<string, [number, number]>;

const layout: Layout = {
  title: "Fender 5E1 layout",
  source: { kind: "manufacturer", maker: "Fender", reference: "Fender \"Champ-Amp\" Layout, Model 5E1 (Amps1/Fender/Champ/5E1 NPTw1.pdf, page 2)" },
  notToScale: true,
  chassis: {
    x: 0.75, y: 1.85, w: 14.3, h: 11.8,
    rearLabel: "Controls & jacks (top of drawing)", frontLabel: "Tube sockets (bottom of drawing)",
    // the drawing shows the chassis flattened, dashed where it folds
    folds: [{ y: 5.1 }, { y: 10.4 }],
    panels: [
      { x: 3.6, y: 2.15, label: "Control panel" },
      { x: 0.95, y: 5.35, label: "Chassis pan" },
      { x: 9.0, y: 10.6, label: "Tube panel" },
    ],
  },
  boards: [{ id: "MB", kind: "eyelet", label: "Eyelet board", rect: [5.45, 5.65, 9.5, 3.9], terminals: MB }],
  fixtures: [
    // sockets, bottom view
    { id: "V3", kind: "octal", label: "5Y3GT", x: 3.65, y: 11.95, rot: 133, part: "V3", pinMap: { "2": "V3.F1", "4": "V3.P1", "6": "V3.P2", "8": "V3.F2" } },
    { id: "V2", kind: "octal", label: "6V6GT", x: 7.65, y: 11.85, rot: 130, part: "V2", pinMap: { "3": "V2.P", "4": "V2.G2", "5": "V2.G1", "8": "V2.K" } },
    {
      id: "V1",
      kind: "noval",
      label: "12AX7",
      x: 12.75,
      y: 11.85,
      rot: 54,
      part: "V1a",
      pinMap: { "1": "V1a.P", "2": "V1a.G", "3": "V1a.K", "6": "V1b.P", "7": "V1b.G", "8": "V1b.K" },
    },
    {
      id: "PT",
      kind: "transformer",
      label: "PT",
      shape: "circle",
      x: 2.3,
      y: 6.9,
      w: 0.6,
      part: "PT",
      leads: [
        { name: "blk1", color: "black", label: "black (primary, to fuse)", at: [-0.05, -0.6] },
        { name: "blk2", color: "black", label: "black (primary, to switch)", at: [0.5, -0.35] },
        { name: "grn2", color: "green", label: "green (6.3V, to pilot)", at: [0.3, -0.5] },
        { name: "grn1", color: "green", label: "green (6.3V, grounded side)", at: [-0.5, 0.3] },
        { name: "redyel", color: "redyellow", label: "red/yellow (HV center tap)", at: [-0.35, 0.5] },
        { name: "red1", color: "red", label: "red (HV)", at: [0.1, 0.6] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.35, 0.5] },
        { name: "yel1", color: "yellow", label: "yellow (5V)", at: [-0.15, 0.6] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [0.55, 0.3] },
      ],
      pinMap: { blk1: "PT.P2", blk2: "PT.P1", grn1: "PT.H1", grn2: "PT.H2", redyel: "PT.HVCT", red1: "PT.HV1", red2: "PT.HV2", yel1: "PT.F1", yel2: "PT.F2" },
    },
    // grommet by the 6V6: OT primary leads plus the two choke leads
    {
      id: "GR1",
      kind: "generic",
      label: "OT primary + choke leads",
      shape: "circle",
      x: 7.0,
      y: 9.95,
      w: 0.3,
      part: "OT",
      terminals: { chA: [-0.12, -0.12], chB: [0.12, -0.12], blue: [-0.1, 0.12], red: [0.05, 0.14] },
      pinMap: { chA: "L1.1", chB: "L1.2", blue: "OT.P", red: "OT.BP" },
    },
    { id: "OTs", kind: "generic", label: "OT secondary", shape: "circle", x: 10.25, y: 9.95, w: 0.3, part: "OT", terminals: { hot: [0.1, 0.13], com: [-0.1, 0.13] }, pinMap: { hot: "OT.S1", com: "OT.S2" } },
    { id: "SJ", kind: "jack", label: "Speaker jack", x: 10.85, y: 12.0, part: "SPK", pinMap: { tip: "SPK.+", sleeve: "SPK.-" } },
    {
      id: "VR1",
      kind: "generic",
      label: "Volume (1 MEG) + AC switch",
      shape: "circle",
      x: 7.7,
      y: 3.35,
      w: 1.2,
      part: "VR1",
      terminals: { "1": [-0.45, -0.3], "2": [0.05, -0.6], "3": [0.55, -0.3], s1: [0.05, 0.05], s2: [0.25, 0.45] },
      pinMap: { "1": "VR1.ccw", "2": "VR1.w", "3": "VR1.cw", s1: "SW1.2", s2: "SW1.1" },
    },
    { id: "F1", kind: "generic", label: "2 AMP fuse", shape: "circle", x: 2.75, y: 3.45, w: 1.0, part: "F1", terminals: { a: [-0.5, 0], b: [0.5, 0.05] }, pinMap: { a: "F1.1", b: "F1.2" } },
    { id: "PL", kind: "generic", label: "Pilot lite", shape: "circle", x: 5.45, y: 3.3, w: 0.9, part: "PL1", terminals: { a: [-0.3, 0.55], b: [0.3, 0.4] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "ACL", kind: "generic", label: "AC line", shape: "circle", x: 1.5, y: 11.15, w: 0.5, part: "AC", terminals: { a: [0.1, -0.2], b: [0.2, -0.1] }, pinMap: { a: "AC.N", b: "AC.L" }, note: "2-prong cord: either side may be either prong." },
    { id: "J1", kind: "jacksw", label: "Input 1", x: 12.15, y: 3.1, rot: 180, part: "J1", pinMap: { tip: "J1.T", sleeve: "J1.S", sw: "J1.SW" } },
    { id: "J2", kind: "jacksw", label: "Input 2", x: 13.45, y: 3.1, rot: 180, part: "J2", pinMap: { tip: "J2.T", sleeve: "J2.S", sw: "J2.SW" } },
    // free solder joints
    { id: "jR10a", kind: "joint", label: "", x: 9.35, y: 6.6, pinMap: {} },
    { id: "jR10b", kind: "joint", label: "", x: 9.35, y: 8.3, pinMap: {} },
    { id: "jR4a", kind: "joint", label: "", x: 14.1, y: 6.8, pinMap: {} },
    { id: "jR4b", kind: "joint", label: "", x: 14.1, y: 7.85, pinMap: {} },
    { id: "jK2", kind: "joint", label: "+1.5V", x: 10.45, y: 7.65, pinMap: {} },
    { id: "jP", kind: "joint", label: "", x: 11.85, y: 7.85, pinMap: {} },
    { id: "jG1", kind: "joint", label: "", x: 13.35, y: 7.5, pinMap: {} },
    // ground points
    { id: "GDC", kind: "groundlug", label: "Ground (.05 cap)", x: 1.0, y: 2.4, pinMap: {} },
    { id: "GPT", kind: "groundlug", label: "Ground (PT center tap, heater)", x: 1.25, y: 9.6, pinMap: {} },
    { id: "GPL", kind: "groundlug", label: "Ground (pilot)", x: 6.0, y: 3.5, pinMap: {} },
    { id: "GVR", kind: "groundlug", label: "Ground (volume)", x: 7.1, y: 2.85, pinMap: {} },
    { id: "GIN", kind: "groundlug", label: "Ground (inputs)", x: 11.1, y: 3.25, pinMap: {} },
    { id: "GB1", kind: "groundlug", label: "Ground (board)", x: 6.35, y: 5.45, pinMap: {} },
    { id: "GB2", kind: "groundlug", label: "Ground (board)", x: 9.9, y: 5.4, pinMap: {} },
    { id: "GB3", kind: "groundlug", label: "Ground (board)", x: 14.45, y: 5.35, pinMap: {} },
    { id: "GV2", kind: "groundlug", label: "Ground (6V6 heater)", x: 6.4, y: 12.55, pinMap: {} },
    { id: "GV1", kind: "groundlug", label: "Ground (12AX7 heater)", x: 12.85, y: 10.6, pinMap: {} },
    { id: "GSJ", kind: "groundlug", label: "Ground (speaker jack)", x: 11.4, y: 12.3, pinMap: {} },
  ],
  placements: [
    // filter caps and dropping resistor
    { part: "C5", leads: { "-": "MB.tC5", "+": "MB.bB1" } },
    { part: "C6", leads: { "-": "MB.tC6", "+": "MB.bB2" } },
    { part: "C7", leads: { "-": "MB.tC7", "+": "MB.bB3" } },
    { part: "R11", leads: { "1": "MB.bB2", "2": "MB.bB3" } },
    // 6V6 cathode and grid
    { part: "R10", leads: { "2": "jR10a.j", "1": "jR10b.j" } },
    { part: "C4", leads: { "-": "MB.tG", "+": "MB.bK2" } },
    { part: "R9", leads: { "2": "MB.tG", "1": "MB.tG2" } },
    { part: "C3", leads: { "2": "MB.tG2", "1": "MB.bP2" } },
    // V1b cathode + feedback, stacked with a joint between
    { part: "R6", leads: { "2": "MB.tG", "1": "jK2.j" } },
    { part: "R7", leads: { "1": "jK2.j", "2": "MB.bFB" } },
    // plate loads meet at a joint fed from +260V
    { part: "R8", leads: { "1": "jP.j", "2": "MB.bP2" } },
    { part: "R5", leads: { "1": "jP.j", "2": "MB.bP1" } },
    { part: "C2", leads: { "1": "MB.bP1", "2": "MB.tC2" } },
    // input network
    { part: "R2", leads: { "1": "MB.tR2", "2": "jG1.j" } },
    { part: "R1", leads: { "1": "MB.tR1", "2": "jG1.j" } },
    { part: "R4", leads: { "2": "jR4a.j", "1": "jR4b.j" } },
    { part: "C1", leads: { "-": "MB.tR4", "+": "MB.bK1" } },
    { part: "R3", leads: { "1": "J1.tip", "2": "GIN.g" } },
    { part: "C8", leads: { "1": "F1.b", "2": "GDC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "F1.a", "black"),
    lw("F1.b", "PT.blk1", "black"),
    lw("ACL.b", "VR1.s2", "black"),
    lw("VR1.s1", "PT.blk2", "black"),
    // heaters: PT → pilot → through the board → 6V6 pin 7 → 12AX7 pins 4+5; other sides grounded
    lw("PT.grn1", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PT.grn2", "PL.a", "green"),
    lw("PL.b", "GPL.g", "bare", { note: "Not drawn: the lamp's other side returns to the chassis through its socket." }),
    lw("PL.a", "MB.tL", "green"),
    lw("MB.tL", "MB.bL", "green", { note: "Heater wire runs under the board (dashed on the drawing)." }),
    lw("MB.bL", "V2.7", "green", { via: [[6.4, 12.3], [7.4, 12.85]] }),
    lw("V2.2", "GV2.g", "bare"),
    lw("V2.1", "V2.2", "bare", { note: "Pins 1 and 2 are jumpered on the drawing." }),
    lw("V2.7", "V1.4", "green", { via: [[10.5, 13.1]] }),
    lw("V1.4", "V1.5", "bare"),
    lw("V1.9", "GV1.g", "bare"),
    // rectifier
    lw("PT.red1", "V3.4", "red"),
    lw("PT.red2", "V3.6", "red"),
    lw("PT.yel1", "V3.2", "yellow"),
    lw("PT.yel2", "V3.8", "yellow"),
    lw("V3.8", "MB.bRx", "red", { via: [[5.0, 10.5]], note: "B+ from the 5Y3 filament (pin 8)." }),
    lw("MB.bRx", "MB.bB1", "red", { note: "Under the board (dashed on the drawing)." }),
    // board ground bus (under the board on the original)
    lw("MB.tC5", "MB.tC6", "bare", { via: [[6.9, 5.8]] }),
    lw("MB.tC6", "MB.tC7", "bare", { via: [[8.0, 5.8]] }),
    lw("MB.tC7", "MB.tG", "bare", { via: [[9.2, 5.8]] }),
    lw("MB.tG", "MB.tR4", "bare", { via: [[10.2, 5.75], [14.2, 5.75]], note: "Ground bus along the top of the board." }),
    lw("MB.tC5", "GB1.g", "bare"),
    lw("MB.tG", "GB2.g", "bare"),
    lw("MB.tR4", "GB3.g", "bare"),
    // leads of the 470 and the V1a 1500, bent over to their eyelets
    lw("jR10a.j", "MB.tG", "bare"),
    lw("jR10b.j", "MB.bK2", "bare"),
    lw("jR4a.j", "MB.tR4", "bare"),
    lw("jR4b.j", "MB.bK1", "bare"),
    // filter / power stage
    lw("MB.bB1", "GR1.chA", "red", { note: "Choke lead (through the grommet)." }),
    lw("GR1.chB", "MB.bB2", "red", { note: "Choke lead (through the grommet)." }),
    lw("MB.bB3", "jP.j", "red", { via: [[9.5, 9.0]], note: "+260V to the 12AX7 plate resistors (under the board, dashed)." }),
    lw("GR1.blue", "V2.3", "blue", { via: [[6.75, 11.4]] }),
    lw("GR1.red", "V2.4", "red"),
    lw("V2.4", "MB.bB2", "red"),
    lw("V2.8", "MB.bK2", "yellow"),
    lw("V2.5", "MB.bG2", "yellow"),
    lw("MB.bG2", "MB.tG2", "yellow", { note: "6V6 grid wire continues under the board (dashed)." }),
    lw("OTs.hot", "SJ.tip", "yellow", { via: [[10.65, 11.0]] }),
    lw("OTs.com", "SJ.sleeve", "black", { note: "The drawing shows the OT secondary as a single line to the jack." }),
    lw("SJ.sleeve", "GSJ.g", "bare", { note: "Not drawn: the jack sleeve grounds through its mounting." }),
    lw("MB.bFB", "SJ.tip", "yellow", { via: [[10.65, 11.0]], note: "Negative feedback from the speaker jack." }),
    // 12AX7
    lw("V1.1", "MB.bP1", "yellow", { via: [[13.55, 10.9]] }),
    lw("V1.2", "MB.bG1", "yellow"),
    lw("MB.bG1", "jG1.j", "yellow", { note: "Under the board (dashed)." }),
    lw("V1.3", "MB.bK1", "yellow"),
    lw("V1.6", "MB.bP2", "yellow"),
    lw("V1.7", "MB.bV1r", "red"),
    lw("MB.bV1r", "MB.tW", "red", { note: "Red volume-wiper wire runs under the board (dashed) from the hole by the 8µF caps." }),
    lw("V1.8", "MB.bV1y", "yellow"),
    lw("MB.bV1y", "jK2.j", "yellow", { note: "Under the board (dashed)." }),
    // volume pot
    lw("VR1.1", "GVR.g", "bare"),
    lw("VR1.2", "MB.tW", "red", { via: [[8.55, 3.6]] }),
    lw("VR1.3", "MB.tC2", "yellow"),
    // inputs
    lw("J1.tip", "MB.tR2", "yellow"),
    lw("J2.tip", "MB.tR1", "yellow"),
    lw("J2.sw", "J1.tip", "bare", { via: [[13.3, 3.75], [12.4, 3.75]] }),
    lw("J1.sw", "GIN.g", "bare"),
    lw("J1.sleeve", "GIN.g", "bare", { note: "Sleeves not drawn: they ground through the jack mounting." }),
    lw("J2.sleeve", "GIN.g", "bare"),
  ],
  notes: [
    { x: 0.9, y: 13.2, w: 7, text: "Factory drawing: not to scale. Wire routes simplified; dashed wires on the original run under the board." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-champ-5e1",
  name: "Champ 5E1",
  maker: "Fender",
  family: "Champ",
  code: "5E1",
  years: "1955–1958",
  era: "Narrow-panel tweed",
  summary:
    "The narrow-panel tweed Champ before the 5F1: two inputs, one volume knob, a 12AX7 and a single cathode-biased 6V6 with a 5Y3 rectifier. Unlike the 5F1 it bypasses the first gain stage's cathode and uses a small choke in the filter supply.",
  verification: "draft",
  verificationNote:
    "Transcribed from Fender's original 5E1 schematic and layout. The schematic gives +180V on the 12AX7 plates, the layout +150V. The choke has no value printed; on the layout its two leads (and the OT primary) come in through the grommet next to the 6V6. The layout shows the OT secondary as a single line to the speaker jack and doesn't draw the jack sleeves or pilot-lamp ground: those returns are added as chassis grounds. Fender doesn't mark resistor wattages: the ratings shown are recommendations. Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Champ/5E1 NPTw1.pdf", pages: "1", contains: ["schematic", "voltages"] },
    { file: "Amps1/Fender/Champ/5E1 NPTw1.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 5W",
    preamp: "1 × 12AX7",
    powerTubes: "1 × 6V6GT (single-ended, class A)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume (with power switch)",
    speaker: "Not given on the drawing; match the OT secondary",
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
        body: "The input jacks are switched: input 1's switch grounds the input with no plug inserted; input 2's switch connects it to input 1's tip node. The volume pot carries the power switch, so mains wiring runs to it: keep that pair twisted and away from the input wiring.",
      },
      {
        title: "Choke",
        body: "The 5E1 has a small filter choke between the first (+320V) and second (+305V) filter caps. Its leads and the OT primary leads come through the grommet next to the 6V6 socket. Both the OT red lead and the 6V6 screen (pin 4) go to the +305V node.",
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
    typicalCathode: "+19V",
    typicalPlate: "about +300V (B+2 is +305V)",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .05µF line-to-ground cap (C8). This is a safety upgrade, not a tone mod: do it on every build." },
    { title: "Power-tube grid stopper", body: "Add a 1.5k resistor right at 6V6 pin 5 in series with the grid lead to suppress parasitic oscillation." },
    { title: "Bigger speaker", body: "A 10\" speaker in a larger cab gives far more low end than the original small speaker." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 2,
    noval: 1,
    knobs: 1,
    extra: [
      { item: "Switched input jacks (2)", qty: 2 },
      { item: "1 MEG volume pot with SPST power switch", qty: 1 },
      { item: "Small filter choke", qty: 1 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
