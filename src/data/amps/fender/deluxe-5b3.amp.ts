/**
 * Fender Deluxe 5B3 — transcribed from the Fender schematic (page 1) of
 * Amps1/Fender/Deluxe/5B3 TV2,WPTw1.pdf; voltages from its layout page (page 2).
 * The layout page is a low-resolution copy whose part labels and crossing wires
 * can't be read reliably, so no layout is transcribed.
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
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
  /* ---- Two-input channel (top of the schematic) ---- */
  p("jacksw", "J1", 60, 140, 0, { ref: "J1", value: "In 1", role: "Two-input channel, input 1. Its switch contact grounds the tip when nothing is plugged in." }),
  p("jacksw", "J2", 60, 260, 0, { ref: "J2", value: "In 2", role: "Two-input channel, input 2. Its switch contact grounds the tip when nothing is plugged in." }),
  gnd("G1", 100, 120),
  gnd("G2", 100, 180),
  gnd("G3", 100, 240),
  gnd("G4", 100, 300),
  p("resistor", "R1", 160, 140, 0, { ref: "R1", value: "50K", rating: "1/2W", role: "Input 1 mixing resistor." }),
  p("resistor", "R2", 160, 260, 0, { ref: "R2", value: "50K", rating: "1/2W", role: "Input 2 mixing resistor." }),
  jn("JN", 210, 200),
  p("capacitor", "C1", 250, 200, 0, { ref: "C1", value: ".05µF", rating: "600V", role: "Input coupling cap: the 6SC7 runs grid-leak bias, so the grid needs DC blocking." }),
  jn("JG1", 290, 200),
  p("resistor", "R3", 290, 250, 90, { ref: "R3", value: "5 MEG", rating: "1/2W", role: "Grid-leak resistor: with the cathode grounded, grid current through it sets the bias (about -.8V)." }),
  gnd("G5", 290, 300),
  p("triode", "V1a", 360, 200, 0, {
    ref: "V1a",
    value: "6SC7",
    role: "First gain stage, two-input channel. Cathode grounded (grid-leak bias).",
    pinNums: { P: "5", G: "4", K: "6" },
    voltages: { P: "+82V", G: "-.9V" },
  }),
  gnd("G6", 360, 260),
  p("resistor", "R5", 360, 90, 90, { ref: "R5", value: "250K", rating: "1/2W", role: "V1a plate load." }),
  nl("NB3a", 360, 40, 270, "B+3", "+250V"),
  jn("JP1", 360, 140),
  p("capacitor", "C3", 450, 140, 0, { ref: "C3", value: ".05µF", rating: "600V", role: "Coupling cap from V1a to its volume's wiper." }),
  jn("JV1", 520, 140),

  /* ---- Single-input channel (bottom) ---- */
  p("jacksw", "J3", 60, 480, 0, { ref: "J3", value: "In", role: "Single-input channel. Its switch contact grounds the tip when nothing is plugged in." }),
  gnd("G7", 100, 460),
  gnd("G8", 100, 520),
  p("capacitor", "C2", 250, 480, 0, { ref: "C2", value: ".05µF", rating: "600V", role: "Input coupling cap (grid-leak bias)." }),
  jn("JG2", 290, 480),
  p("resistor", "R4", 290, 530, 90, { ref: "R4", value: "5 MEG", rating: "1/2W", role: "Grid-leak resistor (grid-leak bias)." }),
  gnd("G9", 290, 580),
  p("triode", "V1b", 360, 480, 0, {
    ref: "V1b",
    value: "6SC7",
    role: "First gain stage, single-input channel. The 6SC7 has one cathode for both triodes, grounded.",
    pinNums: { P: "2", G: "3", K: "6" },
    voltages: { P: "+82V", G: "-.9V" },
  }),
  gnd("G10", 360, 540),
  p("resistor", "R6", 360, 370, 90, { ref: "R6", value: "250K", rating: "1/2W", role: "V1b plate load." }),
  nl("NB3b", 360, 320, 270, "B+3", "+250V"),
  jn("JP2", 360, 420),
  p("capacitor", "C6", 450, 420, 0, { ref: "C6", value: ".05µF", rating: "600V", role: "Coupling cap from V1b to its volume's wiper." }),
  jn("JV2", 520, 420),

  /* ---- Volumes and tone ---- */
  p("pot", "VR1", 640, 140, 270, { ref: "VR1", value: "1 MEG", role: "Volume, two-input channel. Signal enters on the wiper; the outer lug is the mixed output." }),
  gnd("G11", 610, 100),
  p("capacitor", "C4", 520, 200, 90, { ref: "C4", value: ".0005µF", role: "Treble cap from the two-input channel's volume wiper to the tone control." }),
  p("pot", "VR3", 580, 280, 90, { ref: "VR3", value: "1 MEG", role: "Tone control: its wiper feeds the V2a grid; one end via .0005 to the two-input channel, the other via .01 to ground." }),
  p("capacitor", "C5", 580, 350, 90, { ref: "C5", value: ".01µF", role: "Tone control cap to ground." }),
  gnd("G12", 580, 400),
  p("pot", "VR2", 640, 420, 270, { ref: "VR2", value: "1 MEG", role: "Volume, single-input channel, wired like the other volume: wiper in, outer lug to the mixed output." }),
  gnd("G13", 610, 390),
  jn("JM", 700, 280),

  /* ---- V2: second stage and paraphase inverter (one 6SC7, shared cathode) ---- */
  p("triode", "V2a", 790, 280, 0, {
    ref: "V2a",
    value: "6SC7",
    role: "Second gain stage, fed by both channels; drives the upper 6V6.",
    pinNums: { P: "5", G: "4", K: "6" },
    voltages: { P: "+150V", K: "+2.1V" },
  }),
  jn("JK2", 790, 350),
  p("resistor", "R7", 790, 390, 90, { ref: "R7", value: "2500", rating: "1/2W", role: "Cathode resistor shared by both halves of the 6SC7." }),
  gnd("G14", 790, 440),
  p("ecap", "C7", 840, 390, 90, { ref: "C7", value: "25µF", rating: "25V", role: "V2 cathode bypass (printed 25-25)." }),
  gnd("G15", 840, 440),
  nl("NK2a", 750, 350, 180, "V2 K"),
  p("resistor", "R8", 790, 170, 90, { ref: "R8", value: "250K", rating: "1/2W", role: "V2a plate load." }),
  nl("NB3c", 790, 120, 270, "B+3", "+250V"),
  jn("JP3", 790, 210),
  p("capacitor", "C8", 1010, 210, 0, { ref: "C8", value: ".05µF", rating: "600V", role: "Coupling cap from V2a to the upper 6V6 grid." }),
  jn("JG4", 1080, 210),
  p("resistor", "R11", 1080, 270, 90, { ref: "R11", value: "250K", rating: "1/2W", role: "Upper 6V6 grid resistor; top of the paraphase divider." }),
  jn("JTAP", 1080, 320),
  nl("NTAPb", 1040, 320, 180, "PI tap"),
  p("resistor", "R12", 1130, 320, 0, { ref: "R12", value: "7000", rating: "1/2W", role: "Bottom of the paraphase divider, to ground: sets how much signal V2b gets." }),
  gnd("G16", 1160, 340),
  nl("NTAPa", 840, 510, 180, "PI tap"),
  p("triode", "V2b", 900, 510, 0, {
    ref: "V2b",
    value: "6SC7",
    role: "Paraphase inverter: amplifies a fraction of the upper output, taken from the grid-resistor divider, and inverts it for the lower 6V6.",
    pinNums: { P: "2", G: "3", K: "6" },
    voltages: { P: "+150V", K: "+2.1V" },
  }),
  nl("NK2b", 900, 570, 90, "V2 K"),
  p("resistor", "R9", 900, 390, 90, { ref: "R9", value: "250K", rating: "1/2W", role: "V2b plate load." }),
  nl("NB3d", 900, 340, 270, "B+3", "+250V"),
  jn("JP4", 900, 440),
  p("capacitor", "C9", 1000, 440, 0, { ref: "C9", value: ".05µF", rating: "600V", role: "Coupling cap from V2b to the lower 6V6 grid." }),
  jn("JG5", 1080, 440),
  p("resistor", "R13", 1080, 490, 90, { ref: "R13", value: "250K", rating: "1/2W", role: "Lower 6V6 grid resistor to ground." }),
  gnd("G17", 1080, 540),

  /* ---- Power stage ---- */
  p("pentode", "V3", 1180, 210, 0, {
    ref: "V3",
    value: "6V6GT",
    role: "Push-pull output tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { K: "+18V" },
  }),
  p("pentode", "V4", 1180, 440, 0, {
    ref: "V4",
    value: "6V6GT",
    role: "Push-pull output tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { K: "+18V" },
  }),
  nl("NG2a", 1250, 200, 0, "B+2", "+260V"),
  nl("NG2b", 1250, 430, 0, "B+2", "+260V"),
  nl("NKa", 1180, 270, 90, "6V6 K"),
  nl("NKb", 1180, 500, 90, "6V6 K"),
  nl("NKc", 1300, 510, 270, "6V6 K"),
  jn("JKC", 1300, 530),
  jn("JKC2", 1350, 530),
  p("resistor", "R14", 1300, 570, 90, { ref: "R14", value: "250", rating: "5W", role: "Shared cathode (bias) resistor for both 6V6s (printed 250Ω-5W)." }),
  p("ecap", "C10", 1350, 570, 90, { ref: "C10", value: "25µF", rating: "25V", role: "Cathode bypass for the 6V6s (printed 25-25)." }),
  gnd("G18", 1300, 620),
  gnd("G19", 1350, 620),
  p("xfmr", "OT", 1400, 300, 0, {
    ref: "OT",
    value: "Deluxe OT",
    rating: "push-pull",
    role: "Push-pull output transformer, 8Ω secondary.",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "8Ω" },
    ],
  }),
  nl("NB1a", 1310, 300, 180, "B+1", "+350V"),
  gnd("G20", 1470, 330),
  gnd("G21", 1690, 350),
  p("speaker", "SPK", 1720, 310, 0, { ref: "SPK", value: "Speaker", role: "Speaker, wired straight to the OT secondary (no speaker jacks on the 5B3 schematic)." }),
  
  /* ---- Mains ---- */
  p("block", "AC", 80, 880, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  p("switch", "SW1", 500, 840, 0, { ref: "SW1", value: "AC switch", role: "Power switch." }),
  p("fuse", "F1", 400, 920, 0, { ref: "F1", value: "2 AMP", role: "Mains fuse." }),
  jn("JDC", 480, 920),
  p("capacitor", "C14", 480, 970, 90, {
    ref: "C14",
    value: ".05µF",
    rating: "600V",
    role: "Line-to-chassis \"death cap\" (after the fuse). It can put mains voltage on the chassis: leave it out of a modern build with a grounded cord.",
  }),
  gnd("G26", 480, 1020),

  /* ---- Power transformer, rectifier ---- */
  p("xfmr", "PT", 680, 900, 0, {
    ref: "PT",
    value: "Deluxe PT",
    role: "Power transformer: primary; 5V rectifier winding; HV secondary with grounded center tap; 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G27", 750, 900),
  p("rectifier", "V5", 880, 860, 180, {
    ref: "V5",
    value: "5Y3GT",
    role: "Full-wave rectifier; B+ is taken from the filament (pin 8).",
    pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" },
  }),
  gnd("G28", 760, 950),
  p("lamp", "PL1", 800, 1010, 90, { ref: "PL1", value: "Pilot lite", role: "Pilot light on the 6.3V heater line." }),
  gnd("G29", 800, 1060),

  /* ---- Filter string ---- */
  jn("JB1", 980, 720),
  nl("NB1b", 980, 690, 270, "B+1", "+350V"),
  p("ecap", "C11", 980, 770, 90, { ref: "C11", value: "20µF", rating: "450V", role: "First filter cap (B+1: OT center tap)." }),
  gnd("G30", 980, 820),
  p("resistor", "R15", 1050, 720, 0, { ref: "R15", value: "10K", rating: "2W", role: "Dropping resistor to the screen supply (B+2). Fender doesn't mark a wattage." }),
  jn("JB2", 1110, 720),
  nl("NB2a", 1110, 690, 270, "B+2", "+260V"),
  p("ecap", "C12", 1110, 770, 90, { ref: "C12", value: "20µF", rating: "450V", role: "Screen supply filter cap (B+2)." }),
  gnd("G31", 1110, 820),
  p("resistor", "R16", 1180, 720, 0, { ref: "R16", value: "10K", rating: "1W", role: "Dropping resistor to the preamp supply (B+3)." }),
  jn("JB3", 1240, 720),
  nl("NB3e", 1240, 690, 270, "B+3", "+250V"),
  p("ecap", "C13", 1240, 770, 90, { ref: "C13", value: "20µF", rating: "450V", role: "Preamp supply filter cap (B+3)." }),
  gnd("G32", 1240, 820),
];

wn = 0;
const wires: Wire[] = [
  // two-input channel
  w("J1.T", "R1.1"),
  w("J2.T", "R2.1"),
  w("J1.SW", "G1.g"),
  w("J1.S", "G2.g"),
  w("J2.SW", "G3.g"),
  w("J2.S", "G4.g"),
  w("R1.2", "JN.j", { via: [[210, 140]] }),
  w("R2.2", "JN.j", { via: [[210, 260]] }),
  w("JN.j", "C1.1"),
  w("C1.2", "JG1.j"),
  w("JG1.j", "R3.1"),
  w("R3.2", "G5.g"),
  w("JG1.j", "V1a.G"),
  w("V1a.K", "G6.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R5.2"),
  w("R5.1", "NB3a.n"),
  w("JP1.j", "C3.1"),
  w("C3.2", "JV1.j"),
  // single-input channel
  w("J3.T", "C2.1"),
  w("J3.SW", "G7.g"),
  w("J3.S", "G8.g"),
  w("C2.2", "JG2.j"),
  w("JG2.j", "R4.1"),
  w("R4.2", "G9.g"),
  w("JG2.j", "V1b.G"),
  w("V1b.K", "G10.g"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R6.2"),
  w("R6.1", "NB3b.n"),
  w("JP2.j", "C6.1"),
  w("C6.2", "JV2.j"),
  // volumes and tone
  w("JV1.j", "VR1.w"),
  w("VR1.ccw", "G11.g", { via: [[640, 90], [610, 90]] }),
  w("JV1.j", "C4.1"),
  w("C4.2", "VR3.cw", { route: "vh" }),
  w("VR3.ccw", "C5.1"),
  w("C5.2", "G12.g"),
  w("VR3.w", "JM.j"),
  w("VR1.cw", "JM.j", { via: [[640, 190], [700, 190]] }),
  w("JV2.j", "VR2.w"),
  w("VR2.ccw", "G13.g", { via: [[640, 380], [610, 380]] }),
  w("VR2.cw", "JM.j", { via: [[640, 470], [680, 470], [680, 280]] }),
  w("JM.j", "V2a.G"),
  // V2
  w("V2a.K", "JK2.j"),
  w("JK2.j", "R7.1"),
  w("R7.2", "G14.g"),
  w("JK2.j", "C7.+", { via: [[840, 350]] }),
  w("C7.-", "G15.g"),
  w("JK2.j", "NK2a.n"),
  w("V2a.P", "JP3.j"),
  w("JP3.j", "R8.2"),
  w("R8.1", "NB3c.n"),
  w("JP3.j", "C8.1"),
  w("C8.2", "JG4.j"),
  w("JG4.j", "R11.1"),
  w("R11.2", "JTAP.j"),
  w("JTAP.j", "NTAPb.n"),
  w("JTAP.j", "R12.1"),
  w("R12.2", "G16.g"),
  w("NTAPa.n", "V2b.G"),
  w("V2b.K", "NK2b.n"),
  w("V2b.P", "JP4.j"),
  w("JP4.j", "R9.2"),
  w("R9.1", "NB3d.n"),
  w("JP4.j", "C9.1"),
  w("C9.2", "JG5.j"),
  w("JG5.j", "R13.1"),
  w("R13.2", "G17.g"),
  // output stage
  w("JG4.j", "V3.G1"),
  w("JG5.j", "V4.G1"),
  w("V3.G2", "NG2a.n"),
  w("V4.G2", "NG2b.n"),
  w("V3.K", "NKa.n"),
  w("V4.K", "NKb.n"),
  w("NKc.n", "JKC.j"),
  w("JKC.j", "R14.1"),
  w("JKC.j", "JKC2.j"),
  w("JKC2.j", "C10.+"),
  w("R14.2", "G18.g"),
  w("C10.-", "G19.g"),
  w("V3.P", "OT.P1", { via: [[1180, 140], [1320, 140], [1320, 280]] }),
  w("V4.P", "OT.P2", { via: [[1180, 380], [1320, 380], [1320, 320]] }),
  w("OT.CT", "NB1a.n"),
  w("OT.S2", "G20.g", { via: [[1470, 310]] }),
  w("OT.S1", "SPK.+", { via: [[1600, 290]] }),
  w("SPK.-", "G21.g"),
  // mains
  w("AC.L", "SW1.1", { via: [[200, 870], [200, 840]] }),
  w("AC.N", "F1.1", { via: [[240, 890], [240, 920]] }),
  w("F1.2", "JDC.j"),
  w("JDC.j", "C14.1"),
  w("C14.2", "G26.g"),
  w("SW1.2", "PT.P1", { via: [[600, 840], [600, 890]] }),
  w("JDC.j", "PT.P2", { via: [[600, 920], [600, 910]] }),
  // rectifier
  w("PT.F1", "V5.F1", { via: [[890, 830]] }),
  w("PT.F2", "V5.F2", { via: [[760, 850], [760, 800], [870, 800]] }),
  w("PT.HV1", "V5.P2", { via: [[860, 880]] }),
  w("PT.HV2", "V5.P1", { via: [[900, 920]] }),
  w("PT.HVCT", "G27.g"),
  w("V5.F2", "JB1.j", { via: [[870, 720]] }),
  // heaters
  w("PT.H1", "G28.g", { via: [[760, 950]] }),
  w("PT.H2", "PL1.1", { via: [[800, 970]] }),
  w("PL1.2", "G29.g"),
  // filter string
  w("JB1.j", "NB1b.n"),
  w("JB1.j", "C11.+"),
  w("C11.-", "G30.g"),
  w("JB1.j", "R15.1"),
  w("R15.2", "JB2.j"),
  w("JB2.j", "NB2a.n"),
  w("JB2.j", "C12.+"),
  w("C12.-", "G31.g"),
  w("JB2.j", "R16.1"),
  w("R16.2", "JB3.j"),
  w("JB3.j", "NB3e.n"),
  w("JB3.j", "C13.+"),
  w("C13.-", "G32.g"),
];

const schematic: Schematic = {
  title: "Fender Deluxe 5B3",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 1000,
      y: 940,
      width: 560,
      text: "6.3V winding (PT H2) feeds all heaters and the pilot light; H1 is grounded. V1, V2 (6SC7): heater on pins 7 and 8 (one to H2, one to ground). V3, V4 (6V6GT): pin 7 to H2, pin 2 to ground.",
    },
    { id: "a2", x: 40, y: 0, width: 720, text: "Voltages from Fender's layout drawing: read to ground with an electronic voltmeter, values ±20%. Plate voltage of the 6V6s isn't given. The V2 cathode, the paraphase tap and the 6V6 cathodes are joined through labels." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-deluxe-5b3",
  name: "Deluxe 5B3",
  maker: "Fender",
  family: "Deluxe",
  code: "5B3",
  years: "1952–1953",
  era: "Wide-panel tweed",
  summary:
    "An early wide-panel tweed Deluxe: three inputs on two channels, two volumes and a tone, two 6SC7 octal dual triodes (grid-leak biased first stage and a paraphase inverter) and two cathode-biased 6V6s with no negative feedback.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from the 5B3 schematic in this document (a retitled copy with pin numbers added). Voltages from its layout page; B+2 read as +260V and the V2 cathode as +2.1V, both unclear. The layout page itself is too low-resolution to trace (part labels and crossing wires illegible), so no layout is included. Differences on the layout page: it shows the death cap as .01 MFD 600V (schematic .05-600), a 1 MEG pot with switch, and a power cord outlet that the schematic doesn't show. Fender doesn't mark resistor wattages: the ratings shown are recommendations. Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Deluxe/5B3 TV2,WPTw1.pdf", pages: "1", contains: ["schematic"] },
    { file: "Amps1/Fender/Deluxe/5B3 TV2,WPTw1.pdf", pages: "2", contains: ["voltages"] },
  ],
  specs: {
    power: "≈ 15W",
    preamp: "2 × 6SC7",
    powerTubes: "2 × 6V6GT (push-pull, cathode biased)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume (×2), Tone",
    speaker: "12\" (original)",
    difficulty: 3,
    buildHours: "15–25",
    approxCost: "$500–800",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3GT",
    bias: "cathode",
    powerTube: "6V6GT",
    powerTubeCount: 2,
    board: "eyelet",
    deathCap: true,
    extraSteps: [
      {
        title: "6SC7 sockets",
        body: "The 6SC7 is an octal dual triode with one shared cathode (pin 6). Plates are pins 2 and 5, grids 3 and 4, heater 7-8, shell pin 1. The first 6SC7's cathode goes straight to ground: its bias comes from the 5 MEG grid-leak resistors, so keep the .05µF input caps.",
      },
      {
        title: "Paraphase inverter",
        body: "The second 6SC7 triode gets its signal from the tap between the upper 6V6's 250K grid resistor and the 7000Ω to ground. Use the exact values: they set the balance between the 6V6s.",
      },
    ],
    finalNotes: "There's no speaker jack on the 5B3 schematic: the speaker is wired to the OT. Never power the amp without the speaker connected.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 250,
    sharedCathodeResistor: true,
    typicalCathode: "+18V",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the line-to-chassis cap (C14). This is a safety upgrade, not a tone mod: do it on every build." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 5,
    knobs: 3,
    extra: [
      { item: "Switched (shorting) input jacks", qty: 3 },
      { item: "1 MEG pots", qty: 3 },
    ],
  }),
  schematic,
};

export default entry;
