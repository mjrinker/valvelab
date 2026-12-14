/**
 * Fender "Champ-Amp" Model 800 — transcribed from Amps1/Fender/Champ/800 TV.pdf:
 * page 1 schematic, page 2 layout. Both pages are redrawn in Fender's style and
 * carry the note "This is not an original schematic/layout".
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 * Layout positions are measured off page 2 rendered at 100 dpi. The 800 has no
 * eyelet board on the drawing: parts hang between socket pins and ground lugs.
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
  p("jacksw", "J1", 70, 220, 0, { ref: "J1", value: "Input 1", role: "Input 1. Its switch contact grounds the input when nothing is plugged in." }),
  p("jack", "J2", 70, 320, 0, { ref: "J2", value: "Input 2", role: "Input 2 (plain jack)." }),
  gnd("G1", 100, 270),
  gnd("G2", 100, 360),
  p("resistor", "R1", 200, 220, 0, { ref: "R1", value: "50K", rating: "1/2W", role: "Input 1 mixing resistor." }),
  p("resistor", "R2", 200, 320, 0, { ref: "R2", value: "50K", rating: "1/2W", role: "Input 2 mixing resistor." }),
  jn("JG1", 260, 270),
  p("capacitor", "C1", 310, 270, 0, { ref: "C1", value: ".02µF", rating: "600V", role: "Input coupling cap to the 6SJ7 grid." }),
  jn("JG2", 370, 270),
  p("resistor", "R3", 370, 330, 90, { ref: "R3", value: "5 MEG", rating: "1/2W", role: "6SJ7 grid-leak resistor." }),
  gnd("G3", 370, 380),

  /* ---- V1 6SJ7 ---- */
  p("pentode", "V1", 450, 270, 0, {
    ref: "V1",
    value: "6SJ7",
    role: "Pentode preamp stage. Cathode and suppressor (pin 5) go straight to ground: no cathode resistor.",
    pinNums: { P: "8", G1: "4", G2: "6", K: "3" },
    voltages: { P: "+130V", G2: "+21V" },
  }),
  gnd("G4", 450, 340),
  jn("JS", 530, 260),
  p("resistor", "R4", 530, 170, 90, { ref: "R4", value: "2 MEG", rating: "1/2W", role: "6SJ7 screen-grid resistor." }),
  p("capacitor", "C2", 530, 310, 90, { ref: "C2", value: ".05µF", rating: "600V", role: "6SJ7 screen bypass cap." }),
  gnd("G5", 530, 360),
  p("resistor", "R5", 450, 170, 90, { ref: "R5", value: "250K", rating: "1/2W", role: "6SJ7 plate load." }),
  nl("NB3a", 450, 110, 270, "B+3", "+280V"),
  p("capacitor", "C3", 600, 230, 0, { ref: "C3", value: ".02µF", rating: "600V", role: "Coupling cap to the volume control." }),
  p("pot", "VR1", 680, 280, 90, { ref: "VR1", value: "1 MEG", role: "Volume control; its wiper drives the 6V6 grid. The power switch (SW1) is on the back of this pot." }),
  gnd("G6", 680, 330),

  /* ---- Power stage ---- */
  p("pentode", "V2", 780, 280, 0, {
    ref: "V2",
    value: "6V6",
    role: "Single-ended class-A power tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { P: "+300V", G2: "+280V", K: "+16V" },
  }),
  nl("NB3b", 860, 270, 0, "B+3", "+280V"),
  p("resistor", "R6", 780, 370, 90, { ref: "R6", value: "500", rating: "1W", role: "6V6 cathode (bias) resistor. No wattage marked; use at least 1W." }),
  p("ecap", "C4", 840, 370, 90, { ref: "C4", value: "25µF", rating: "25V", role: "6V6 cathode bypass." }),
  gnd("G7", 780, 420),
  gnd("G8", 840, 420),
  p("ot", "OT", 920, 180, 0, { ref: "OT", value: "Champ OT", rating: "single-ended", role: "Single-ended output transformer (blue lead to the 6V6 plate, red lead to B+2)." }),
  nl("NB2a", 850, 200, 180, "B+2", "+320V"),
  jn("JS2", 980, 200),
  gnd("G9", 980, 220),
  p("speaker", "SPK", 1040, 180, 0, { ref: "SPK", value: "Speaker", role: "Speaker, plugged in at the speaker socket. No negative feedback on this circuit." }),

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
  p("switch", "SW1", 200, 600, 0, { ref: "SW1", value: "AC switch", role: "Power switch, mounted on the volume pot." }),
  jn("JDC", 130, 680),
  p("capacitor", "C8", 130, 730, 90, {
    ref: "C8",
    value: ".05µF",
    rating: "600V",
    role: "Line-to-chassis \"death cap\" (on the plug side of the fuse on this drawing). It can put mains voltage on the chassis if it fails: leave it out of a modern build with a grounded cord.",
  }),
  gnd("G10", 130, 780),
  p("fuse", "F1", 220, 680, 0, { ref: "F1", value: "2 AMP", role: "Mains fuse." }),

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
  gnd("G11", 450, 630),
  p("rectifier", "V3", 560, 550, 0, {
    ref: "V3",
    value: "5Y3GT",
    role: "Full-wave rectifier; B+ is taken from the filament (pin 2 on the layout).",
    pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" },
  }),
  gnd("G12", 450, 730),
  p("lamp", "PL1", 480, 800, 90, { ref: "PL1", value: "Pilot lite", role: "Pilot light on the 6.3V heater line." }),
  gnd("G13", 480, 850),

  /* ---- Filter string ---- */
  nl("NB1a", 620, 590, 0, "B+1", "+340V"),
  jn("JB1", 730, 590),
  nl("NB1b", 730, 560, 270, "B+1", "+340V"),
  p("ecap", "C5", 730, 640, 90, { ref: "C5", value: "8µF", rating: "450V", role: "First filter (reservoir) cap, B+1." }),
  gnd("G14", 730, 690),
  p("resistor", "R7", 790, 590, 0, { ref: "R7", value: "500", rating: "5W", role: "Dropping resistor B+1 → B+2. No wattage marked; a 5W part is a safe choice." }),
  jn("JB2", 850, 590),
  p("ecap", "C6", 850, 640, 90, { ref: "C6", value: "8µF", rating: "450V", role: "B+2 filter cap: output transformer supply." }),
  gnd("G15", 850, 690),
  nl("NB2b", 850, 560, 270, "B+2", "+320V"),
  p("resistor", "R8", 920, 590, 0, { ref: "R8", value: "25K", rating: "1W", role: "Dropping resistor to B+3 (6V6 screen and 6SJ7)." }),
  jn("JB3", 980, 590),
  p("ecap", "C7", 980, 640, 90, { ref: "C7", value: "8µF", rating: "450V", role: "B+3 filter cap." }),
  gnd("G16", 980, 690),
  nl("NB3c", 980, 560, 270, "B+3", "+280V"),
];

wn = 0;
const wires: Wire[] = [
  // inputs
  w("J1.T", "R1.1"),
  w("J1.S", "G1.g"),
  w("J1.SW", "G1.g", { via: [[125, 200], [125, 270]] }),
  w("J2.T", "R2.1"),
  w("J2.S", "G2.g"),
  w("R1.2", "JG1.j"),
  w("R2.2", "JG1.j"),
  w("JG1.j", "C1.1"),
  w("C1.2", "JG2.j"),
  w("JG2.j", "R3.1"),
  w("R3.2", "G3.g"),
  w("JG2.j", "V1.G1"),
  // V1
  w("V1.K", "G4.g"),
  w("V1.G2", "JS.j"),
  w("JS.j", "R4.2"),
  w("JS.j", "C2.1"),
  w("C2.2", "G5.g"),
  w("R4.1", "NB3a.n", { via: [[530, 110]] }),
  w("V1.P", "R5.2"),
  w("R5.1", "NB3a.n"),
  w("V1.P", "C3.1"),
  w("C3.2", "VR1.cw"),
  w("VR1.ccw", "G6.g"),
  w("VR1.w", "V2.G1"),
  // power stage
  w("V2.G2", "NB3b.n"),
  w("V2.K", "R6.1"),
  w("R6.1", "C4.+"),
  w("R6.2", "G7.g"),
  w("C4.-", "G8.g"),
  w("V2.P", "OT.P", { route: "vh" }),
  w("OT.BP", "NB2a.n"),
  w("OT.S1", "SPK.+"),
  w("OT.S2", "JS2.j"),
  w("JS2.j", "SPK.-"),
  w("JS2.j", "G9.g"),
  // mains
  w("AC.L", "SW1.1"),
  w("AC.N", "JDC.j"),
  w("JDC.j", "C8.1"),
  w("C8.2", "G10.g"),
  w("JDC.j", "F1.1"),
  w("SW1.2", "PT.P1"),
  w("F1.2", "PT.P2", { route: "vh" }),
  // rectifier
  w("PT.HV1", "V3.P1", { via: [[480, 610], [480, 490], [540, 490]] }),
  w("PT.HV2", "V3.P2", { via: [[500, 650], [500, 480], [580, 480]] }),
  w("PT.HVCT", "G11.g"),
  w("PT.F1", "V3.F1", { via: [[520, 680], [520, 610], [550, 610]] }),
  w("PT.F2", "V3.F2", { via: [[600, 700], [600, 610], [570, 610]] }),
  w("V3.F2", "NB1a.n", { route: "vh" }),
  // heaters
  w("PT.H1", "G12.g"),
  w("PT.H2", "PL1.1", { via: [[480, 750]] }),
  w("PL1.2", "G13.g"),
  // filter string
  w("JB1.j", "NB1b.n"),
  w("JB1.j", "C5.+"),
  w("C5.-", "G14.g"),
  w("JB1.j", "R7.1"),
  w("R7.2", "JB2.j"),
  w("JB2.j", "C6.+"),
  w("C6.-", "G15.g"),
  w("JB2.j", "NB2b.n"),
  w("JB2.j", "R8.1"),
  w("R8.2", "JB3.j"),
  w("JB3.j", "C7.+"),
  w("C7.-", "G16.g"),
  w("JB3.j", "NB3c.n"),
];

const schematic: Schematic = {
  title: "Fender Champ-Amp Model 800",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 560,
      y: 780,
      width: 440,
      text: "6.3V winding (PT H2) feeds all heaters and the pilot light; the other side (H1) is grounded. From the layout: 6V6 pin 2 and 6SJ7 pin 7 get the heater feed; 6V6 pin 7 and 6SJ7 pin 2 go to ground. 6SJ7 suppressor (pin 5) is tied to its cathode (pin 3) and grounded.",
    },
    { id: "a2", x: 40, y: 50, width: 640, text: "Redrawn schematic (the source notes it is not an original). Voltages are from the matching layout drawing: read to ground with an electronic voltmeter, ±20%." },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });

const layout: Layout = {
  title: "Fender Model 800 layout",
  source: {
    kind: "manufacturer",
    maker: "Fender",
    reference: "Fender \"Champ-Amp\" Layout, Model 800 (Amps1/Fender/Champ/800 TV.pdf, page 2; a redrawn copy marked \"not an original layout\")",
  },
  notToScale: true,
  chassis: {
    x: 0.3, y: 1.1, w: 10.25, h: 6.4,
    rearLabel: "Tube sockets (top of drawing)", frontLabel: "Controls & jacks (bottom of drawing)",
    // the drawing shows the chassis flattened, dashed where it folds
    folds: [{ y: 5.85 }],
    panels: [
      { x: 2.3, y: 1.3, label: "Chassis pan" },
      { x: 5.2, y: 7.25, label: "Control panel" },
    ],
  },
  boards: [],
  fixtures: [
    // sockets, bottom view
    { id: "V1", kind: "octal", label: "6SJ7", x: 1.75, y: 3.7, rot: 84, part: "V1", pinMap: { "3": "V1.K", "4": "V1.G1", "6": "V1.G2", "8": "V1.P" } },
    { id: "V2", kind: "octal", label: "6V6GT", x: 3.8, y: 3.67, rot: 272, part: "V2", pinMap: { "3": "V2.P", "4": "V2.G2", "5": "V2.G1", "8": "V2.K" } },
    { id: "V3", kind: "octal", label: "5Y3GT", x: 6.85, y: 3.7, rot: 266, part: "V3", pinMap: { "2": "V3.F2", "4": "V3.P1", "6": "V3.P2", "8": "V3.F1" } },
    {
      id: "PT",
      kind: "transformer",
      label: "PT",
      shape: "circle",
      x: 9.0,
      y: 4.55,
      w: 0.45,
      part: "PT",
      leads: [
        { name: "blk1", color: "black", label: "black (primary, to fuse)", at: [0.05, 0.3] },
        { name: "blk2", color: "black", label: "black (primary, to switch)", at: [-0.28, 0.15] },
        { name: "grn2", color: "green", label: "green (6.3V, to pilot)", at: [-0.15, 0.28] },
        { name: "grn1", color: "green", label: "green (6.3V, grounded side)", at: [0.2, -0.22] },
        { name: "redyel", color: "redyellow", label: "red/yellow (HV center tap)", at: [0.0, -0.3] },
        { name: "red1", color: "red", label: "red (HV)", at: [-0.28, -0.15] },
        { name: "red2", color: "red", label: "red (HV)", at: [-0.3, -0.05] },
        { name: "yel1", color: "yellow", label: "yellow (5V)", at: [-0.2, -0.24] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [-0.3, 0.05] },
      ],
      pinMap: { blk1: "PT.P2", blk2: "PT.P1", grn1: "PT.H1", grn2: "PT.H2", redyel: "PT.HVCT", red1: "PT.HV1", red2: "PT.HV2", yel1: "PT.F2", yel2: "PT.F1" },
    },
    // output transformer (speaker-mounted) and the speaker socket
    {
      id: "OT",
      kind: "generic",
      label: "Output transformer",
      shape: "circle",
      x: 7.55,
      y: 2.15,
      w: 0.9,
      part: "OT",
      terminals: { blue: [-0.35, 0.4], red: [0.0, 0.42], s1: [-0.3, -0.4], s2: [0.05, -0.42] },
      pinMap: { blue: "OT.P", red: "OT.BP", s1: "OT.S1", s2: "OT.S2" },
    },
    { id: "SPK", kind: "generic", label: "To speaker", shape: "circle", x: 9.0, y: 1.4, w: 0.3, part: "SPK", terminals: { p: [-0.15, -0.05], n: [-0.12, 0.12] }, pinMap: { p: "SPK.+", n: "SPK.-" } },
    { id: "jSa", kind: "joint", label: "", x: 8.4, y: 1.45, pinMap: {} },
    { id: "jSb", kind: "joint", label: "", x: 8.4, y: 1.75, pinMap: {} },
    // controls and jacks (front edge, bottom of the drawing)
    {
      id: "VR1",
      kind: "generic",
      label: "Vol. cont. (1 MEG) + AC switch",
      shape: "circle",
      x: 4.3,
      y: 6.6,
      w: 1.0,
      part: "VR1",
      terminals: { "3": [-0.35, 0.45], "2": [0.0, 0.6], "1": [0.35, 0.45], s1: [-0.15, -0.25], s2: [0.15, 0.0] },
      pinMap: { "1": "VR1.ccw", "2": "VR1.w", "3": "VR1.cw", s1: "SW1.2", s2: "SW1.1" },
    },
    { id: "PL", kind: "generic", label: "Pilot lite", shape: "circle", x: 7.15, y: 6.75, w: 0.75, part: "PL1", terminals: { a: [0.0, -0.35], b: [0.3, 0.2] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "F1", kind: "generic", label: "2 AMP fuse", shape: "circle", x: 9.35, y: 6.8, w: 0.75, part: "F1", terminals: { a: [-0.25, -0.3], b: [0.27, -0.3] }, pinMap: { a: "F1.2", b: "F1.1" } },
    { id: "ACL", kind: "generic", label: "AC line", shape: "circle", x: 9.95, y: 5.0, w: 0.35, part: "AC", terminals: { a: [0.0, 0.18], b: [-0.18, 0.0] }, pinMap: { a: "AC.N", b: "AC.L" }, note: "2-prong cord: either side may be either prong." },
    { id: "J1", kind: "jacksw", label: "Input 1", x: 0.75, y: 6.75, part: "J1", pinMap: { tip: "J1.T", sleeve: "J1.S", sw: "J1.SW" } },
    { id: "J2", kind: "jack", label: "Input 2", x: 2.2, y: 6.75, part: "J2", pinMap: { tip: "J2.T", sleeve: "J2.S" } },
    // free solder joints
    { id: "jIn", kind: "joint", label: "", x: 1.45, y: 6.2, pinMap: {} },
    { id: "jB3", kind: "joint", label: "", x: 1.65, y: 1.8, pinMap: {} },
    { id: "j320", kind: "joint", label: "320V", x: 5.35, y: 3.3, pinMap: {} },
    // ground points
    { id: "GL1", kind: "groundlug", label: "Ground (5 MEG, suppressor)", x: 0.85, y: 3.0, pinMap: {} },
    { id: "GL2", kind: "groundlug", label: "Ground (.05 screen cap)", x: 1.1, y: 1.4, pinMap: {} },
    { id: "GL3", kind: "groundlug", label: "Ground (25µF)", x: 3.0, y: 2.35, pinMap: {} },
    { id: "GL4", kind: "groundlug", label: "Ground (500 cathode resistor)", x: 4.45, y: 4.45, pinMap: {} },
    { id: "GL5", kind: "groundlug", label: "Ground (6V6 pin 1)", x: 3.35, y: 2.9, pinMap: {} },
    { id: "GC1", kind: "groundlug", label: "Ground (8µF)", x: 4.6, y: 1.35, pinMap: {} },
    { id: "GC2", kind: "groundlug", label: "Ground (8µF)", x: 5.55, y: 1.35, pinMap: {} },
    { id: "GC3", kind: "groundlug", label: "Ground (8µF)", x: 6.3, y: 1.35, pinMap: {} },
    { id: "GSP", kind: "groundlug", label: "Ground (speaker strip)", x: 8.4, y: 2.1, pinMap: {} },
    { id: "GPT", kind: "groundlug", label: "Ground (PT center tap, heater)", x: 9.0, y: 2.1, pinMap: {} },
    { id: "GDC", kind: "groundlug", label: "Ground (.05 line cap)", x: 9.65, y: 3.85, pinMap: {} },
    { id: "GPL", kind: "groundlug", label: "Ground (pilot)", x: 7.65, y: 7.1, pinMap: {} },
    { id: "GVR", kind: "groundlug", label: "Ground (volume)", x: 4.75, y: 6.85, pinMap: {} },
    { id: "GJ", kind: "groundlug", label: "Ground (input 1)", x: 1.45, y: 6.6, pinMap: {} },
  ],
  placements: [
    // input network
    { part: "R1", leads: { "1": "J1.tip", "2": "jIn.j" } },
    { part: "R2", leads: { "1": "J2.tip", "2": "jIn.j" } },
    { part: "C1", leads: { "1": "jIn.j", "2": "V1.4" } },
    { part: "R3", leads: { "1": "V1.4", "2": "GL1.g" } },
    // 6SJ7
    { part: "C2", leads: { "1": "V1.6", "2": "GL2.g" } },
    { part: "R4", leads: { "2": "V1.6", "1": "jB3.j" } },
    { part: "R5", leads: { "2": "V1.8", "1": "jB3.j" } },
    { part: "C3", leads: { "1": "V1.8", "2": "VR1.3" } },
    // 6V6
    { part: "C4", leads: { "+": "V2.8", "-": "GL3.g" } },
    { part: "R6", leads: { "1": "V2.8", "2": "GL4.g" } },
    // filter caps and dropping resistors
    { part: "C7", leads: { "+": "V2.4", "-": "GC1.g" } },
    { part: "C6", leads: { "+": "j320.j", "-": "GC2.g" } },
    { part: "C5", leads: { "+": "V3.2", "-": "GC3.g" } },
    { part: "R8", leads: { "2": "V2.4", "1": "j320.j" } },
    { part: "R7", leads: { "2": "j320.j", "1": "V3.2" } },
    // mains
    { part: "C8", leads: { "1": "F1.b", "2": "GDC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "F1.b", "black"),
    lw("F1.a", "PT.blk1", "black"),
    lw("ACL.b", "VR1.s2", "black"),
    lw("VR1.s1", "PT.blk2", "black"),
    // heaters
    lw("PT.grn1", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PT.grn2", "PL.a", "green"),
    lw("PL.b", "GPL.g", "bare", { note: "Not drawn: the lamp's other side returns to the chassis through its socket." }),
    lw("PL.a", "V2.2", "green", { via: [[6.2, 4.6], [5.9, 2.95]] }),
    lw("V2.2", "V1.7", "green", { via: [[2.7, 2.6]] }),
    lw("V2.7", "V2.1", "bare"),
    lw("V2.1", "GL5.g", "bare"),
    lw("V1.2", "V1.3", "bare", { note: "Pins 1, 2 and 3 are jumpered on the drawing." }),
    lw("V1.2", "V1.1", "bare"),
    lw("V1.3", "V1.5", "bare"),
    lw("V1.5", "GL1.g", "bare"),
    // rectifier
    lw("PT.red1", "V3.4", "red"),
    lw("PT.red2", "V3.6", "red"),
    lw("PT.yel1", "V3.2", "yellow", { via: [[8.0, 3.0]] }),
    lw("PT.yel2", "V3.8", "yellow", { via: [[7.0, 4.7], [6.2, 4.2]] }),
    // B+ wiring
    lw("jB3.j", "V2.4", "red", { via: [[3.3, 1.75]], note: "B+ (+280V) to the 6SJ7 plate and screen resistors." }),
    lw("j320.j", "OT.red", "red"),
    lw("OT.blue", "V2.3", "blue", { via: [[5.0, 2.85]] }),
    // output
    lw("OT.s1", "jSa.j", "black"),
    lw("OT.s2", "jSb.j", "black"),
    lw("jSb.j", "GSP.g", "bare"),
    lw("jSa.j", "SPK.p", "black"),
    lw("jSb.j", "SPK.n", "black"),
    // volume / inputs
    lw("V2.5", "VR1.2", "yellow", { via: [[4.3, 5.8]] }),
    lw("VR1.1", "GVR.g", "bare"),
    lw("J1.sw", "GJ.g", "bare"),
    lw("J1.sleeve", "GJ.g", "bare", { note: "Sleeves not drawn: they ground through the jack mounting." }),
    lw("J2.sleeve", "GJ.g", "bare"),
  ],
  notes: [{ x: 0.4, y: 7.95, w: 9, text: "Redrawn Fender-style layout (source marks it \"not an original layout\"). Not to scale; wire routes simplified." }],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-champ-800",
  name: "Champ-Amp 800",
  maker: "Fender",
  family: "Champ",
  code: "800",
  era: "TV-front tweed",
  summary:
    "The earliest Champ-Amp drawing in the set (model 800), with a 6SJ7 pentode preamp tube feeding the volume control and a single cathode-biased 6V6. Two inputs, one knob, 5Y3 rectifier and no negative feedback: about as simple as a guitar amp gets.",
  verification: "draft",
  verificationNote:
    "Transcribed from a redrawn schematic and layout (both marked \"not an original\" in the source). Both drawings title it \"Champ-Amp Model 800\" and are identical to the 5D1 redraws except for 50K input resistors (75K on the 5B1–5D1). The .05µF line cap sits on the plug side of the fuse on both pages. Layout voltages: 6SJ7 screen read as 21V and its grid as about -.5V (small, hard to read). The 6V6 screen is drawn on the +280V node after the 25K, not on the +320V OT supply. The layout doesn't draw the jack sleeves or the pilot-lamp ground: those returns are added as chassis grounds. Fender doesn't mark resistor wattages: the ratings shown are recommendations.",
  sources: [
    { file: "Amps1/Fender/Champ/800 TV.pdf", pages: "1", contains: ["schematic"] },
    { file: "Amps1/Fender/Champ/800 TV.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 4W",
    preamp: "1 × 6SJ7",
    powerTubes: "1 × 6V6 (single-ended, class A)",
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
    board: "point-to-point",
    deathCap: true,
    extraSteps: [
      {
        title: "Socket-to-socket wiring",
        body: "There's no eyelet board on this layout: resistors and caps hang between socket pins, a few free solder joints and ground lugs. Use short leads, sleeve any that could touch, and anchor the heavier filter caps with clamps.",
      },
      {
        title: "6SJ7 pentode",
        body: "The 6SJ7 runs with its cathode (pin 3) and suppressor (pin 5) grounded and a 5 MEG grid leak. Keep the grid (pin 4) wiring short and away from the plate lead (pin 8) and the heater wiring.",
      },
    ],
    finalNotes: "There is no negative feedback loop on the 800, so the OT secondary polarity doesn't matter.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 1,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 500,
    typicalCathode: "+16V",
    typicalPlate: "+300V",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .05µF line-to-ground cap (C8). This is a safety upgrade, not a tone mod: do it on every build." },
    { title: "Power-tube grid stopper", body: "Add a 1.5k resistor right at 6V6 pin 5 in series with the grid lead to suppress parasitic oscillation." },
  ],
  extraBom: standardHardware({
    board: "point-to-point",
    octal: 3,
    knobs: 1,
    extra: [
      { item: "Input jacks (1 switched, 1 plain)", qty: 2 },
      { item: "1 MEG volume pot with SPST power switch", qty: 1 },
      { item: "2-lug terminal strip (speaker leads)", qty: 1 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
