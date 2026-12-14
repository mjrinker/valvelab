/**
 * Fender Princeton 5E2 — transcribed from the original Fender schematic (page 1) and
 * layout drawing (page 2) of Amps1/Fender/Princeton/5E2 NPTw1.pdf (both marked "E-EE").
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
  p("jacksw", "J2", 70, 220, 0, { ref: "J2", value: "Input 2", role: "Input 2 (lower gain). With nothing plugged in, its switch contact joins it to input 1's tip node." }),
  p("jacksw", "J1", 70, 320, 0, { ref: "J1", value: "Input 1", role: "Input 1 (higher gain). Its switch contact grounds the input when nothing is plugged in." }),
  gnd("G1", 100, 260),
  gnd("G2", 100, 360),
  gnd("G3", 115, 450),
  p("resistor", "R1", 200, 220, 0, { ref: "R1", value: "68K", rating: "1/2W", role: "Input 2 mixing/grid-stopper resistor." }),
  p("resistor", "R2", 200, 320, 0, { ref: "R2", value: "68K", rating: "1/2W", role: "Input 1 mixing/grid-stopper resistor." }),
  jn("JT1", 130, 320),
  p("resistor", "R3", 130, 380, 90, { ref: "R3", value: "1 MEG", rating: "1/2W", role: "Input 1 grid-leak to ground." }),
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
  p("resistor", "R4", 330, 370, 90, { ref: "R4", value: "1500", rating: "1/2W", role: "V1a cathode resistor." }),
  jn("JK1", 330, 330),
  p("ecap", "C1", 270, 370, 90, { ref: "C1", value: "25µF", rating: "25V", role: "V1a cathode bypass (the 5F2 that followed dropped it)." }),
  gnd("G5b", 270, 420),
  gnd("G5", 330, 420),
  p("resistor", "R5", 330, 160, 90, { ref: "R5", value: "100K", rating: "1/2W", role: "V1a plate load." }),
  nl("NB3a", 330, 110, 270, "B+3", "+260V"),
  jn("JP1", 330, 210),
  jn("JP2", 400, 210),

  /* ---- Tone and volume ---- */
  p("capacitor", "C3", 400, 260, 90, { ref: "C3", value: ".0005µF", role: "Treble feed from the V1a plate to the top of the tone control." }),
  p("pot", "VR2", 400, 340, 90, { ref: "VR2", value: "250K", role: "Tone control. The AC power switch (SW1) is mounted on the back of this pot." }),
  p("capacitor", "C4", 400, 420, 90, { ref: "C4", value: ".005µF", role: "Tone control's treble-cut cap to ground." }),
  gnd("G6", 400, 470),
  p("capacitor", "C2", 460, 210, 0, { ref: "C2", value: ".02µF", rating: "600V", role: "Coupling cap from V1a to the volume/tone network." }),
  p("resistor", "R6", 520, 250, 90, { ref: "R6", value: "100K", rating: "1/2W", role: "Series resistor from the coupling cap to the top of the volume control; the tone wiper meets it there." }),
  jn("JX", 520, 340),
  p("pot", "VR1", 520, 400, 90, { ref: "VR1", value: "1 MEG", role: "Volume control." }),
  gnd("G7", 520, 460),

  /* ---- V1b ---- */
  p("triode", "V1b", 620, 400, 0, {
    ref: "V1b",
    value: "12AX7",
    role: "Second gain stage; receives the negative feedback at its cathode.",
    pinNums: { P: "6", G: "7", K: "8" },
    voltages: { P: "+150V", K: "+1.5V" },
  }),
  jn("JK2", 620, 460),
  p("resistor", "R7", 620, 510, 90, { ref: "R7", value: "1500", rating: "1/2W", role: "V1b cathode resistor." }),
  gnd("G8", 620, 560),
  p("resistor", "R8", 690, 460, 0, { ref: "R8", value: "22K", rating: "1/2W", role: "Negative feedback resistor from the speaker output." }),
  nl("NFB1", 740, 460, 90, "FB"),
  p("resistor", "R9", 620, 290, 90, { ref: "R9", value: "100K", rating: "1/2W", role: "V1b plate load." }),
  nl("NB3b", 620, 240, 270, "B+3", "+260V"),
  jn("JP3", 620, 340),
  p("capacitor", "C5", 700, 340, 0, { ref: "C5", value: ".02µF", rating: "600V", role: "Coupling cap to the 6V6 grid." }),
  jn("JG2", 770, 340),
  p("resistor", "R10", 770, 400, 90, { ref: "R10", value: "220K", rating: "1/2W", role: "6V6 grid-leak resistor (the layout drawing marks it 270K)." }),
  gnd("G9", 770, 450),

  /* ---- Power stage ---- */
  p("pentode", "V2", 830, 340, 0, {
    ref: "V2",
    value: "6V6GT",
    role: "Single-ended class-A power tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { K: "+19V" },
  }),
  nl("NB2a", 900, 330, 0, "B+2", "+305V"),
  p("resistor", "R11", 830, 440, 90, { ref: "R11", value: "470", rating: "1W", role: "6V6 cathode (bias) resistor. Fender doesn't mark a wattage; use at least 1W." }),
  p("ecap", "C6", 890, 440, 90, { ref: "C6", value: "25µF", rating: "25V", role: "6V6 cathode bypass." }),
  gnd("G10", 830, 490),
  gnd("G11", 890, 490),
  p("ot", "OT", 960, 270, 0, { ref: "OT", value: "OT", rating: "single-ended", role: "Single-ended output transformer (blue lead to the 6V6 plate, red to B+2)." }),
  nl("NB2c", 900, 290, 180, "B+2", "+305V"),
  jn("JS1", 1040, 250),
  jn("JS2", 1040, 290),
  gnd("G12", 1040, 310),
  nl("NFB2", 1040, 220, 270, "FB"),
  p("speaker", "SPK", 1110, 270, 0, { ref: "SPK", value: "Speaker", role: "Speaker via the speaker jack. Match the OT's secondary impedance." }),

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
  p("rectifier", "V3", 560, 650, 0, {
    ref: "V3",
    value: "5Y3GT",
    role: "Full-wave rectifier; B+ is taken from the filament.",
    pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" },
  }),
  gnd("G15", 450, 830),
  p("lamp", "PL1", 480, 900, 90, { ref: "PL1", value: "Pilot lite", role: "Pilot light on the 6.3V heater line." }),
  gnd("G16", 480, 950),

  /* ---- Filter string ---- */
  jn("JB1", 680, 690),
  p("ecap", "C7", 680, 740, 90, { ref: "C7", value: "8µF", rating: "450V", role: "First filter (reservoir) cap, +320V." }),
  gnd("G17", 680, 790),
  p("choke", "CH1", 750, 690, 0, { ref: "CH1", role: "Filter choke between the first and second filter caps (inductance not marked)." }),
  jn("JB2", 810, 690),
  p("ecap", "C8", 810, 740, 90, { ref: "C8", value: "8µF", rating: "450V", role: "Second filter cap: B+2 for the output transformer and the 6V6 screen." }),
  gnd("G18", 810, 790),
  nl("NB2b", 810, 660, 270, "B+2", "+305V"),
  p("resistor", "R12", 880, 690, 0, { ref: "R12", value: "22K", rating: "1W", role: "Dropping resistor to the preamp supply (B+3). Fender doesn't mark a wattage." }),
  jn("JB3", 940, 690),
  p("ecap", "C9", 940, 740, 90, { ref: "C9", value: "8µF", rating: "450V", role: "Preamp supply filter cap (B+3)." }),
  gnd("G19", 940, 790),
  nl("NB3c", 940, 660, 270, "B+3", "+260V"),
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
  w("C1.-", "G5b.g"),
  w("R4.2", "G5.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R5.2"),
  w("R5.1", "NB3a.n"),
  w("JP1.j", "JP2.j"),
  w("JP2.j", "C2.1"),
  // tone
  w("JP2.j", "C3.1"),
  w("C3.2", "VR2.cw"),
  w("VR2.ccw", "C4.1"),
  w("C4.2", "G6.g"),
  w("VR2.w", "JX.j"),
  // volume
  w("C2.2", "R6.1", { route: "hv" }),
  w("R6.2", "JX.j"),
  w("JX.j", "VR1.cw"),
  w("VR1.ccw", "G7.g"),
  w("VR1.w", "V1b.G"),
  // V1b
  w("V1b.K", "JK2.j"),
  w("JK2.j", "R7.1"),
  w("R7.2", "G8.g"),
  w("JK2.j", "R8.1"),
  w("R8.2", "NFB1.n"),
  w("V1b.P", "JP3.j"),
  w("JP3.j", "R9.2"),
  w("R9.1", "NB3b.n"),
  w("JP3.j", "C5.1"),
  w("C5.2", "JG2.j"),
  w("JG2.j", "R10.1"),
  w("R10.2", "G9.g"),
  w("JG2.j", "V2.G1"),
  // power stage
  w("V2.G2", "NB2a.n"),
  w("V2.K", "R11.1"),
  w("R11.1", "C6.+"),
  w("R11.2", "G10.g"),
  w("C6.-", "G11.g"),
  w("V2.P", "OT.P", { route: "vh" }),
  w("OT.BP", "NB2c.n"),
  w("OT.S1", "JS1.j"),
  w("JS1.j", "SPK.+"),
  w("JS1.j", "NFB2.n"),
  w("OT.S2", "JS2.j"),
  w("JS2.j", "SPK.-"),
  w("JS2.j", "G12.g"),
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
  w("JB1.j", "CH1.1"),
  w("CH1.2", "JB2.j"),
  w("JB2.j", "C8.+"),
  w("C8.-", "G18.g"),
  w("JB2.j", "NB2b.n"),
  w("JB2.j", "R12.1"),
  w("R12.2", "JB3.j"),
  w("JB3.j", "C9.+"),
  w("C9.-", "G19.g"),
  w("JB3.j", "NB3c.n"),
];

const schematic: Schematic = {
  title: "Fender Princeton 5E2",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 560,
      y: 880,
      width: 420,
      text: "6.3V winding (PT H2) feeds all heaters and the pilot light (\"to all 6.3 volt filaments and pilot lite\"); the other side (H1) is grounded. Per the layout: V1 (12AX7) pins 4+5 tied to H2, pin 9 to ground; V2 (6V6GT) pin 7 to H2, pin 2 to ground.",
    },
    { id: "a2", x: 640, y: 640, width: 100, text: "+320V at the first filter cap." },
    { id: "a3", x: 40, y: 60, width: 560, text: "Voltages from Fender's drawings: read to ground with an electronic voltmeter, values ±20%." },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });

/** Main eyelet board: eyelets measured off the drawing (page inches). */
const MB = {
  // top row (y ≈ 6.0)
  tC6: [7.54, 6.03], // 8µF (+320V) ground end
  tC7: [8.7, 6.03], // 8µF (+305V) ground end
  tC8: [9.76, 6.03], // 8µF (+260V) ground end
  tA: [11.12, 6.03], // ground node: 470, 25µF, 1500 (V1b), grid leak
  tG2: [12.33, 6.08], // 6V6 grid node: grid leak, .02
  tC1: [13.69, 6.08], // .02 (from V1a) and 100K to the volume control
  tIn1: [14.5, 6.08], // 68K from input 1
  tIn2: [14.85, 6.08], // 68K from input 2
  tR4: [15.51, 6.08], // 1500 (V1a) ground end
  // bottom row (y ≈ 9.4)
  bB1: [7.54, 9.43], // +320V
  bB2: [8.7, 9.43], // +305V
  bB3: [9.76, 9.43], // +260V
  bK2: [11.12, 9.48], // +19V 6V6 cathode
  bFB: [11.72, 9.48], // 22K feedback, to the speaker jack
  bP2: [12.33, 9.48], // +150V V1b plate
  bP1: [13.69, 9.48], // +150V V1a plate
  bC2: [14.14, 9.48], // .0005 bottom, 12AX7 pin 1
  bK1: [15.51, 9.48], // +1.5V V1a cathode
} as Record<string, [number, number]>;

const layout: Layout = {
  title: "Fender 5E2 layout",
  source: { kind: "manufacturer", maker: "Fender", reference: "Fender \"Princeton\" Layout, Model 5E2, E-EE (Amps1/Fender/Princeton/5E2 NPTw1.pdf, page 2)" },
  notToScale: true,
  chassis: { x: 0.63, y: 1.83, w: 15.7, h: 11.75, rearLabel: "Controls & jacks (top of drawing)", frontLabel: "Tube sockets (bottom of drawing)", folds: [{ y: 5.1 }, { y: 10.3 }], panels: [{ x: 3.3, y: 2.18, label: "Control panel" }, { x: 0.85, y: 5.45, label: "Chassis pan" }, { x: 4.9, y: 10.6, label: "Tube panel" }] },
  boards: [{ id: "MB", kind: "eyelet", label: "Eyelet board", rect: [6.63, 5.88, 9.68, 3.8], terminals: MB }],
  fixtures: [
    // sockets, bottom view; rotation matches the drawing
    { id: "V3", kind: "octal", label: "5Y3GT", x: 3.4, y: 11.93, rot: 125, part: "V3", pinMap: { "2": "V3.F1", "4": "V3.P1", "6": "V3.P2", "8": "V3.F2" } },
    { id: "V2", kind: "octal", label: "6V6GT", x: 9.0, y: 11.93, rot: 125, part: "V2", pinMap: { "3": "V2.P", "4": "V2.G2", "5": "V2.G1", "8": "V2.K" } },
    {
      id: "V1",
      kind: "noval",
      label: "12AX7",
      x: 13.99,
      y: 11.98,
      rot: 54,
      part: "V1a",
      pinMap: { "1": "V1a.P", "2": "V1a.G", "3": "V1a.K", "6": "V1b.P", "7": "V1b.G", "8": "V1b.K" },
    },
    // power transformer drawn as a circle with its leads radiating out
    {
      id: "PT",
      kind: "transformer",
      label: "PT",
      shape: "circle",
      x: 2.85,
      y: 7.03,
      w: 0.5,
      part: "PT",
      leads: [
        { name: "blk1", color: "black", label: "black (primary, to fuse)", at: [0.05, -0.3] },
        { name: "grn2", color: "green", label: "green (6.3V)", at: [0.2, -0.25] },
        { name: "blk2", color: "black", label: "black (primary, to switch)", at: [0.3, -0.1] },
        { name: "grn1", color: "green", label: "green (6.3V, grounded side)", at: [-0.3, 0.0] },
        { name: "redyel", color: "redyellow", label: "red/yellow (HV center tap)", at: [-0.25, 0.15] },
        { name: "yel1", color: "yellow", label: "yellow (5V)", at: [-0.15, 0.3] },
        { name: "red1", color: "red", label: "red (HV)", at: [-0.05, 0.3] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.1, 0.3] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [0.22, 0.22] },
      ],
      pinMap: { blk1: "PT.P2", blk2: "PT.P1", grn1: "PT.H1", grn2: "PT.H2", redyel: "PT.HVCT", red1: "PT.HV1", red2: "PT.HV2", yel1: "PT.F1", yel2: "PT.F2" },
    },
    // output transformer and choke leads come in through one grommet; OT secondary through another
    {
      id: "OTg",
      kind: "generic",
      label: "OT primary + choke leads",
      shape: "circle",
      x: 8.14,
      y: 9.98,
      w: 0.3,
      part: "OT",
      terminals: { ch1: [-0.12, -0.1], ch2: [0.12, -0.1], blue: [-0.07, 0.13], red: [0.07, 0.13] },
      pinMap: { ch1: "CH1.1", ch2: "CH1.2", blue: "OT.P", red: "OT.BP" },
      note: "Interpretation: the two leads to the +320V and +305V eyelets are the choke's; blue and red are the OT primary.",
    },
    { id: "OTs", kind: "generic", label: "OT secondary", shape: "circle", x: 10.41, y: 10.03, w: 0.35, part: "OT", terminals: { hot: [0.1, 0.05], com: [-0.1, 0.12] }, pinMap: { hot: "OT.S1", com: "OT.S2" } },
    { id: "SJ", kind: "jack", label: "Speaker jack", x: 11.77, y: 12.18, part: "SPK", pinMap: { tip: "SPK.+", sleeve: "SPK.-" } },
    // tone pot with the power switch on its back
    {
      id: "VR2",
      kind: "generic",
      label: "Tone (250K) + AC switch",
      shape: "circle",
      x: 8.09,
      y: 3.38,
      w: 1.1,
      part: "VR2",
      terminals: { "1": [-0.55, -0.35], "2": [-0.1, -0.6], "3": [0.4, -0.35], s1: [-0.1, 0.1], s2: [0.2, 0.5] },
      pinMap: { "1": "VR2.ccw", "2": "VR2.w", "3": "VR2.cw", s1: "SW1.2", s2: "SW1.1" },
    },
    {
      id: "VR1",
      kind: "generic",
      label: "Volume (1 MEG)",
      shape: "circle",
      x: 11.02,
      y: 3.53,
      w: 1.05,
      part: "VR1",
      terminals: { "1": [-0.5, -0.45], "2": [0, -0.7], "3": [0.5, -0.5] },
      pinMap: { "1": "VR1.ccw", "2": "VR1.w", "3": "VR1.cw" },
    },
    { id: "F1", kind: "generic", label: "2 AMP fuse", shape: "circle", x: 3.3, y: 3.43, w: 0.9, part: "F1", terminals: { top: [0.3, -0.4], bot: [-0.25, 0.45] }, pinMap: { top: "F1.2", bot: "F1.1" } },
    { id: "PL", kind: "generic", label: "Pilot lite", shape: "circle", x: 4.97, y: 3.48, w: 0.85, part: "PL1", terminals: { a: [0, 0.45], b: [0.35, 0.3] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "ACL", kind: "generic", label: "AC line", shape: "circle", x: 1.14, y: 10.73, w: 0.4, part: "AC", terminals: { a: [0.12, -0.12], b: [0.18, -0.03] }, pinMap: { a: "AC.N", b: "AC.L" }, note: "2-prong cord: either side may be either prong." },
    // input jacks (drawn at the top right); terminals face down toward the board
    { id: "J1", kind: "jacksw", label: "Input 1", x: 14.04, y: 2.78, rot: 180, part: "J1", pinMap: { tip: "J1.T", sleeve: "J1.S", sw: "J1.SW" } },
    { id: "J2", kind: "jacksw", label: "Input 2", x: 15.15, y: 2.78, rot: 180, part: "J2", pinMap: { tip: "J2.T", sleeve: "J2.S", sw: "J2.SW" } },
    // free solder joints
    { id: "jJ1", kind: "joint", label: "", x: 14.04, y: 3.93, pinMap: {} },
    { id: "jK2", kind: "joint", label: "+1.5V", x: 11.77, y: 7.78, pinMap: {} },
    { id: "jP", kind: "joint", label: "", x: 13.03, y: 7.98, pinMap: {} },
    { id: "jX", kind: "joint", label: "", x: 14.14, y: 7.63, pinMap: {} },
    { id: "jT", kind: "joint", label: "", x: 14.19, y: 7.95, pinMap: {} },
    { id: "jG1", kind: "joint", label: "", x: 14.85, y: 7.63, pinMap: {} },
    { id: "jR11a", kind: "joint", label: "", x: 10.56, y: 6.98, pinMap: {} },
    { id: "jR11b", kind: "joint", label: "", x: 10.56, y: 8.33, pinMap: {} },
    { id: "jR4a", kind: "joint", label: "", x: 16.05, y: 7.15, pinMap: {} },
    { id: "jR4b", kind: "joint", label: "", x: 16.05, y: 7.95, pinMap: {} },
    { id: "jSJ", kind: "joint", label: "", x: 11.62, y: 11.03, pinMap: {} },
    // ground points
    { id: "GDC", kind: "groundlug", label: "Ground (.05 cap)", x: 0.98, y: 2.48, pinMap: {} },
    { id: "GPT", kind: "groundlug", label: "Ground (PT center tap, heater)", x: 1.14, y: 9.53, pinMap: {} },
    { id: "GPL", kind: "groundlug", label: "Ground (pilot lamp bracket)", x: 5.47, y: 3.98, pinMap: {} },
    { id: "GT", kind: "groundlug", label: "Ground (.005 cap)", x: 7.19, y: 4.13, pinMap: {} },
    { id: "GVOL", kind: "groundlug", label: "Ground (volume)", x: 10.31, y: 3.33, pinMap: {} },
    { id: "GIN", kind: "groundlug", label: "Ground (inputs)", x: 13.03, y: 3.18, pinMap: {} },
    { id: "GB1", kind: "groundlug", label: "Ground (board)", x: 7.54, y: 5.48, pinMap: {} },
    { id: "GB2", kind: "groundlug", label: "Ground (board)", x: 9.76, y: 5.48, pinMap: {} },
    { id: "GB3", kind: "groundlug", label: "Ground (board)", x: 15.51, y: 5.48, pinMap: {} },
    { id: "GV2", kind: "groundlug", label: "Ground (6V6 heater)", x: 8.04, y: 12.78, pinMap: {} },
    { id: "GV1", kind: "groundlug", label: "Ground (12AX7 heater)", x: 14.04, y: 10.93, pinMap: {} },
    { id: "GSJ", kind: "groundlug", label: "Ground (speaker jack)", x: 12.18, y: 11.73, pinMap: {} },
  ],
  placements: [
    // filter caps and dropping resistor
    { part: "C7", leads: { "-": "MB.tC6", "+": "MB.bB1" } },
    { part: "C8", leads: { "-": "MB.tC7", "+": "MB.bB2" } },
    { part: "C9", leads: { "-": "MB.tC8", "+": "MB.bB3" } },
    { part: "R12", leads: { "1": "MB.bB2", "2": "MB.bB3" } },
    // 6V6 cathode and grid
    { part: "R11", leads: { "2": "jR11a.j", "1": "jR11b.j" } },
    { part: "C6", leads: { "-": "MB.tA", "+": "MB.bK2" } },
    { part: "R10", leads: { "2": "MB.tA", "1": "MB.tG2" } },
    { part: "C5", leads: { "2": "MB.tG2", "1": "MB.bP2" } },
    // V1b cathode + feedback, stacked in one column with a joint between
    { part: "R7", leads: { "2": "MB.tA", "1": "jK2.j" } },
    { part: "R8", leads: { "1": "jK2.j", "2": "MB.bFB" } },
    // plate loads meet at a joint fed from +260V
    { part: "R9", leads: { "1": "jP.j", "2": "MB.bP2" } },
    { part: "R5", leads: { "1": "jP.j", "2": "MB.bP1" } },
    // coupling, volume feed and tone caps
    { part: "C2", leads: { "1": "MB.bP1", "2": "MB.tC1" } },
    { part: "R6", leads: { "1": "MB.tC1", "2": "jX.j" } },
    { part: "C3", leads: { "1": "MB.bC2", "2": "jT.j" } },
    // input network
    { part: "R2", leads: { "1": "MB.tIn1", "2": "jG1.j" } },
    { part: "R1", leads: { "1": "MB.tIn2", "2": "jG1.j" } },
    { part: "C1", leads: { "-": "MB.tR4", "+": "MB.bK1" } },
    { part: "R4", leads: { "2": "jR4a.j", "1": "jR4b.j" } },
    { part: "R3", leads: { "1": "jJ1.j", "2": "GIN.g" } },
    // on the controls
    { part: "C4", leads: { "1": "VR2.1", "2": "GT.g" } },
    { part: "C10", leads: { "1": "F1.top", "2": "GDC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "F1.bot", "black", { via: [[4.16, 6.33], [4.11, 4.63]] }),
    lw("F1.top", "PT.blk1", "black", { via: [[4.11, 4.43], [3.71, 5.63]] }),
    lw("ACL.b", "VR2.s2", "black"),
    lw("VR2.s1", "PT.blk2", "black"),
    // heaters: PT → pilot → through the board → 6V6 pin 7 → 12AX7 pins 4+5; other side grounded
    lw("PT.grn1", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PT.grn2", "PL.a", "green"),
    lw("PL.b", "GPL.g", "bare", { note: "Not drawn: the pilot lamp's other side is grounded through its bracket." }),
    lw("PL.a", "V2.7", "green", { via: [[6.78, 6.13], [6.83, 9.33]], note: "Through a hole in the board, under it, and out through the grommet at the lower left." }),
    lw("V2.7", "V1.5", "green", { via: [[11.17, 13.13]] }),
    lw("V1.4", "V1.5", "bare"),
    lw("V1.9", "GV1.g", "bare"),
    lw("V2.1", "V2.2", "bare"),
    lw("V2.2", "GV2.g", "bare"),
    // rectifier
    lw("PT.yel1", "V3.2", "yellow"),
    lw("PT.red1", "V3.4", "red"),
    lw("PT.red2", "V3.6", "red"),
    lw("PT.yel2", "V3.8", "yellow", { via: [[4.56, 11.53]] }),
    lw("V3.8", "MB.bB1", "yellow", { via: [[6.83, 9.33]], note: "B+ from the 5Y3 filament (pin 8), up through the grommet to the +320V eyelet." }),
    // board grounds (the bus runs under the board on the original)
    lw("MB.tC6", "GB1.g", "bare"),
    lw("MB.tC8", "GB2.g", "bare"),
    lw("MB.tR4", "GB3.g", "bare"),
    lw("jR4a.j", "MB.tR4", "bare", { via: [[15.95, 6.5]] }),
    lw("jR4b.j", "MB.bK1", "bare", { via: [[15.95, 9.1]] }),
    lw("MB.tC7", "MB.tC8", "bare", { via: [[9.2, 6.15]] }),
    lw("MB.tC8", "MB.tA", "bare", { via: [[10.46, 5.98]] }),
    // board jumpers
    lw("jR11a.j", "MB.tA", "bare", { via: [[10.72, 6.33]] }),
    lw("jR11b.j", "MB.bK2", "bare", { via: [[10.77, 9.13]] }),
    lw("MB.bB3", "jP.j", "red", { via: [[11.37, 9.18]], note: "+260V to the 12AX7 plate resistors (under the board on the original)." }),
    lw("MB.bC2", "MB.bP1", "bare"),
    // choke and output transformer
    lw("OTg.ch1", "MB.bB1", "red"),
    lw("OTg.ch2", "MB.bB2", "red"),
    lw("OTg.blue", "V2.3", "blue", { via: [[7.99, 11.63]] }),
    lw("OTg.red", "V2.4", "red"),
    lw("MB.bB2", "V2.4", "red"),
    lw("V2.5", "MB.tG2", "yellow", { via: [[10.31, 9.23], [10.31, 7.03]], note: "Grid wire comes up through a hole in the board and runs under it to the grid eyelet." }),
    lw("V2.8", "MB.bK2", "yellow"),
    lw("OTs.hot", "jSJ.j", "yellow"),
    lw("MB.bFB", "jSJ.j", "yellow", { note: "Negative feedback from the speaker jack." }),
    lw("jSJ.j", "SJ.tip", "yellow"),
    lw("OTs.com", "SJ.sleeve", "black", { note: "Not drawn on the factory layout: the OT secondary's other lead goes to the speaker jack sleeve (grounded)." }),
    lw("SJ.sleeve", "GSJ.g", "bare"),
    // 12AX7
    lw("V1.1", "MB.bC2", "yellow"),
    lw("V1.2", "jG1.j", "yellow", { via: [[14.7, 12.38], [14.95, 11.53], [14.85, 9.33]] }),
    lw("V1.3", "MB.bK1", "yellow"),
    lw("V1.6", "MB.bP2", "yellow"),
    lw("V1.8", "jK2.j", "yellow", { via: [[13.03, 9.33]], note: "Under the board, out through the grommet." }),
    // controls
    lw("VR1.2", "V1.7", "red", { via: [[9.2, 6.18], [12.78, 9.33]], note: "Red wire from the volume wiper, down through the board and out through the grommet to pin 7." }),
    lw("VR1.1", "GVOL.g", "bare"),
    lw("VR2.2", "VR1.3", "yellow", { via: [[9.66, 2.48]] }),
    lw("VR1.3", "jX.j", "yellow", { via: [[12.93, 6.38]] }),
    lw("VR2.3", "jT.j", "white", { via: [[12.93, 6.38]] }),
    // inputs
    lw("J1.tip", "jJ1.j", "bare"),
    lw("J1.sw", "GIN.g", "bare"),
    lw("jJ1.j", "J2.sw", "bare", { via: [[14.7, 3.63], [15.15, 3.63]] }),
    lw("jJ1.j", "MB.tIn1", "yellow"),
    lw("J2.tip", "MB.tIn2", "yellow"),
    lw("J1.sleeve", "GIN.g", "bare", { note: "Jack sleeves ground through the chassis (not drawn)." }),
    lw("J2.sleeve", "GIN.g", "bare", { via: [[14.97, 2.43], [13.03, 2.43]] }),
  ],
  notes: [
    { x: 0.78, y: 13.33, w: 6, text: "Factory drawing: not to scale. Wire routes simplified; terminals and connections follow the original." },
    { x: 12.18, y: 4.93, w: 3.5, text: "Layout drawing marks the 6V6 grid leak 270K; the schematic says 220K." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-princeton-5e2",
  name: "Princeton 5E2",
  maker: "Fender",
  family: "Princeton",
  code: "5E2",
  era: "Narrow-panel tweed",
  summary:
    "The narrow-panel tweed Princeton before the 5F2: two inputs, volume and tone (the power switch rides on the tone pot), a 12AX7 with a bypassed first stage, a single cathode-biased 6V6 and a 5Y3, with a filter choke and three filter caps. About 5 watts.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's 5E2 schematic and layout (E-EE). The layout is drawn like the 5F2's (positions measured off this page). The 6V6 grid leak is 220K on the schematic but 270K on the layout: the schematic value is used. The choke's inductance isn't marked. The fuse wiring on the layout is drawn with crossing leads; it was read so that the .05 cap sits on the transformer side of the fuse as on the schematic. The OT secondary's ground lead, the jack sleeves and the pilot lamp's ground aren't drawn on the layout. Fender doesn't mark resistor wattages: the ratings shown are recommendations. Check every value against the source drawing before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Princeton/5E2 NPTw1.pdf", pages: "1", contains: ["schematic", "voltages"] },
    { file: "Amps1/Fender/Princeton/5E2 NPTw1.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 5W",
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
        body: "The input jacks are switched: input 1's switch grounds the input with no plug inserted; input 2's switch connects it to input 1's tip node. Confirm which lug is the switch contact with a meter. The tone pot carries the power switch on its back, so mains wiring runs to it: keep that pair twisted and away from the signal wiring. The .005 tone cap mounts right on the tone pot.",
      },
      {
        title: "Choke",
        body: "A filter choke sits between the first (+320V) and second (+305V) filter caps. Its two leads come in through the same grommet as the output transformer primary on the original.",
      },
    ],
    finalNotes: "The heater winding has one side grounded on the 5E2 (no center tap): wire it as shown.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 1,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 470,
    typicalCathode: "+19V",
    typicalPlate: "a little under +305V (B+2)",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .05µF line-to-ground cap (C10). This is a safety upgrade, not a tone mod: do it on every build." },
    { title: "Power-tube grid stopper", body: "Add a 1.5k resistor right at 6V6 pin 5 in series with the grid lead to suppress parasitic oscillation." },
    { title: "Feedback switch", body: "Put an SPST switch in series with R8 (22K): open removes the feedback for more gain and a looser sound." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 2,
    noval: 1,
    knobs: 2,
    extra: [
      { item: "Switched input jacks (2)", qty: 2 },
      { item: "250K tone pot with SPST power switch", qty: 1 },
      { item: "Filter choke", qty: 1 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
