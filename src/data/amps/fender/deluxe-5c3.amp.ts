/**
 * Fender Deluxe 5C3 — transcribed from the original Fender schematic (page 1) and
 * layout drawing with voltages (page 2) of Amps1/Fender/Deluxe/5C3 WPTw2.pdf.
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 * Layout: positions measured in page inches off the layout page rendered at 100 dpi
 * (scripts/grid.py). Wire routes are simplified to straight runs between the same
 * terminals; wires Fender draws dashed (under the board) are marked in notes.
 */
import type {
  Part,
  PartKind,
  Rotation,
  Schematic,
  Wire,
} from "@/lib/schematic/types";
import type { Layout, LayoutWire, WireColor } from "@/lib/layout/types";
import type { AmpEntry } from "../../types";
import {
  standardBiasing,
  standardBuildGuide,
  standardHardware,
} from "../../guides";

/* ======================= Schematic ======================= */

let wn = 0;
const p = (
  kind: PartKind,
  id: string,
  x: number,
  y: number,
  rot: Rotation,
  extra: Partial<Part> = {},
): Part => ({ id, kind, x, y, rot, ...extra });
const w = (a: string, b: string, extra: Partial<Wire> = {}): Wire => ({
  id: `w${++wn}`,
  a,
  b,
  ...extra,
});
const gnd = (id: string, x: number, y: number) => p("ground", id, x, y, 0);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (
  id: string,
  x: number,
  y: number,
  rot: Rotation,
  label: string,
  voltage?: string,
) =>
  p("netlabel", id, x, y, rot, {
    label,
    voltages: voltage ? { net: voltage } : undefined,
  });

const parts: Part[] = [
  /* ---- Two-input channel (top of the schematic) ---- */
  p("jacksw", "J1", 60, 140, 0, {
    ref: "J1",
    value: "In 1",
    role: "Two-input channel, input 1. Its switch contact grounds the tip when nothing is plugged in.",
  }),
  p("jacksw", "J2", 60, 260, 0, {
    ref: "J2",
    value: "In 2",
    role: "Two-input channel, input 2. Its switch contact grounds the tip when nothing is plugged in.",
  }),
  gnd("G1", 100, 120),
  gnd("G2", 100, 180),
  gnd("G3", 100, 240),
  gnd("G4", 100, 300),
  p("resistor", "R1", 160, 140, 0, {
    ref: "R1",
    value: "75K",
    rating: "1/2W",
    role: "Input 1 mixing resistor.",
  }),
  p("resistor", "R2", 160, 260, 0, {
    ref: "R2",
    value: "75K",
    rating: "1/2W",
    role: "Input 2 mixing resistor.",
  }),
  jn("JN", 210, 200),
  p("capacitor", "C1", 250, 200, 0, {
    ref: "C1",
    value: ".1µF",
    rating: "200V",
    role: "Input coupling cap: the 6SC7 runs grid-leak bias, so the grid needs DC blocking.",
  }),
  jn("JG1", 290, 200),
  p("resistor", "R3", 290, 250, 90, {
    ref: "R3",
    value: "5 MEG",
    rating: "1/2W",
    role: "Grid-leak resistor: with the cathode grounded, grid current through it sets the bias (about -.8V).",
  }),
  gnd("G5", 290, 300),
  p("triode", "V1a", 360, 200, 0, {
    ref: "V1a",
    value: "6SC7",
    role: "First gain stage, two-input channel. Cathode grounded (grid-leak bias).",
    pinNums: { P: "2", G: "3", K: "6" },
    voltages: { P: "+85V", G: "-.8V" },
  }),
  gnd("G6", 360, 260),
  p("resistor", "R5", 360, 90, 90, {
    ref: "R5",
    value: "250K",
    rating: "1/2W",
    role: "V1a plate load.",
  }),
  nl("NB3a", 360, 40, 270, "B+3", "+280V"),
  jn("JP1", 360, 140),
  p("capacitor", "C3", 450, 140, 0, {
    ref: "C3",
    value: ".05µF",
    rating: "600V",
    role: "Coupling cap from V1a to its volume's wiper.",
  }),
  jn("JV1", 520, 140),

  /* ---- Single-input channel (bottom) ---- */
  p("jacksw", "J3", 60, 480, 0, {
    ref: "J3",
    value: "In",
    role: "Single-input channel. Its switch contact grounds the tip when nothing is plugged in.",
  }),
  gnd("G7", 100, 460),
  gnd("G8", 100, 520),
  p("capacitor", "C2", 250, 480, 0, {
    ref: "C2",
    value: ".1µF",
    rating: "200V",
    role: "Input coupling cap (grid-leak bias).",
  }),
  jn("JG2", 290, 480),
  p("resistor", "R4", 290, 530, 90, {
    ref: "R4",
    value: "5 MEG",
    rating: "1/2W",
    role: "Grid-leak resistor (grid-leak bias).",
  }),
  gnd("G9", 290, 580),
  p("triode", "V1b", 360, 480, 0, {
    ref: "V1b",
    value: "6SC7",
    role: "First gain stage, single-input channel. The 6SC7 has one cathode for both triodes, grounded.",
    pinNums: { P: "5", G: "4", K: "6" },
    voltages: { P: "+85V", G: "-.8V" },
  }),
  gnd("G10", 360, 540),
  p("resistor", "R6", 360, 370, 90, {
    ref: "R6",
    value: "250K",
    rating: "1/2W",
    role: "V1b plate load.",
  }),
  nl("NB3b", 360, 320, 270, "B+3", "+280V"),
  jn("JP2", 360, 420),
  p("capacitor", "C6", 450, 420, 0, {
    ref: "C6",
    value: ".05µF",
    rating: "600V",
    role: "Coupling cap from V1b to its volume's wiper.",
  }),
  jn("JV2", 520, 420),

  /* ---- Volumes and tone ---- */
  p("pot", "VR1", 640, 140, 270, {
    ref: "VR1",
    value: "1 MEG",
    role: "Volume, two-input channel. Signal enters on the wiper; the outer lug is the mixed output.",
  }),
  gnd("G11", 610, 100),
  p("capacitor", "C4", 520, 200, 90, {
    ref: "C4",
    value: ".0005µF",
    role: "Treble cap from the two-input channel's volume wiper to the tone control.",
  }),
  p("pot", "VR3", 580, 280, 90, {
    ref: "VR3",
    value: "1 MEG",
    role: "Tone control: its wiper feeds the V2a grid; one end via .0005 to the two-input channel, the other via .005 to ground.",
  }),
  p("capacitor", "C5", 580, 350, 90, {
    ref: "C5",
    value: ".005µF",
    rating: "600V",
    role: "Tone control cap to ground.",
  }),
  gnd("G12", 580, 400),
  p("pot", "VR2", 640, 420, 270, {
    ref: "VR2",
    value: "1 MEG",
    role: "Volume, single-input channel, wired like the other volume: wiper in, outer lug to the mixed output.",
  }),
  gnd("G13", 610, 390),
  jn("JM", 700, 280),

  /* ---- V2: second stage and paraphase inverter (one 6SC7, shared cathode) ---- */
  p("triode", "V2a", 790, 280, 0, {
    ref: "V2a",
    value: "6SC7",
    role: "Second gain stage, fed by both channels; drives the upper 6V6.",
    pinNums: { P: "5", G: "4", K: "6" },
    voltages: { P: "+157V", K: "+1.9V" },
  }),
  jn("JK2", 790, 350),
  p("resistor", "R7", 790, 390, 90, {
    ref: "R7",
    value: "2500",
    rating: "1/2W",
    role: "Cathode resistor shared by both halves of the 6SC7.",
  }),
  gnd("G14", 790, 440),
  p("ecap", "C7", 840, 390, 90, {
    ref: "C7",
    value: "25µF",
    rating: "25V",
    role: "V2 cathode bypass (printed 25-25).",
  }),
  gnd("G15", 840, 440),
  nl("NK2a", 750, 350, 180, "V2 K"),
  p("resistor", "R8", 790, 170, 90, {
    ref: "R8",
    value: "250K",
    rating: "1/2W",
    role: "V2a plate load.",
  }),
  nl("NB3c", 790, 120, 270, "B+3", "+280V"),
  jn("JP3", 790, 210),
  p("capacitor", "C8", 1010, 210, 0, {
    ref: "C8",
    value: ".05µF",
    rating: "600V",
    role: "Coupling cap from V2a to the upper 6V6 grid.",
  }),
  jn("JG4", 1080, 210),
  p("resistor", "R10", 1080, 150, 90, {
    ref: "R10",
    value: "1 MEG",
    rating: "1/2W",
    role: "Negative feedback from the speaker output into the upper 6V6 grid.",
  }),
  nl("NFB1", 1080, 100, 270, "FB"),
  p("resistor", "R11", 1080, 270, 90, {
    ref: "R11",
    value: "1 MEG",
    rating: "1/2W",
    role: "Upper 6V6 grid resistor; top of the paraphase divider.",
  }),
  jn("JTAP", 1080, 320),
  nl("NTAPb", 1040, 320, 180, "PI tap"),
  p("resistor", "R12", 1130, 320, 0, {
    ref: "R12",
    value: "25K",
    rating: "1/2W",
    role: "Bottom of the paraphase divider, to ground: sets how much signal V2b gets.",
  }),
  gnd("G16", 1160, 340),
  nl("NTAPa", 840, 510, 180, "PI tap"),
  p("triode", "V2b", 900, 510, 0, {
    ref: "V2b",
    value: "6SC7",
    role: "Paraphase inverter: amplifies a fraction of the upper output, taken from the grid-resistor divider, and inverts it for the lower 6V6.",
    pinNums: { P: "2", G: "3", K: "6" },
    voltages: { P: "+157V", K: "+1.9V" },
  }),
  nl("NK2b", 900, 570, 90, "V2 K"),
  p("resistor", "R9", 900, 390, 90, {
    ref: "R9",
    value: "250K",
    rating: "1/2W",
    role: "V2b plate load.",
  }),
  nl("NB3d", 900, 340, 270, "B+3", "+280V"),
  jn("JP4", 900, 440),
  p("capacitor", "C9", 1000, 440, 0, {
    ref: "C9",
    value: ".05µF",
    rating: "600V",
    role: "Coupling cap from V2b to the lower 6V6 grid.",
  }),
  jn("JG5", 1080, 440),
  p("resistor", "R13", 1080, 490, 90, {
    ref: "R13",
    value: "250K",
    rating: "1/2W",
    role: "Lower 6V6 grid resistor to ground.",
  }),
  gnd("G17", 1080, 540),

  /* ---- Power stage ---- */
  p("pentode", "V3", 1180, 210, 0, {
    ref: "V3",
    value: "6V6GT",
    role: "Push-pull output tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { P: "+350V", K: "+18V" },
  }),
  p("pentode", "V4", 1180, 440, 0, {
    ref: "V4",
    value: "6V6GT",
    role: "Push-pull output tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { P: "+350V", K: "+18V" },
  }),
  nl("NG2a", 1250, 200, 0, "B+2", "+308V"),
  nl("NG2b", 1250, 430, 0, "B+2", "+308V"),
  nl("NKa", 1180, 270, 90, "6V6 K"),
  nl("NKb", 1180, 500, 90, "6V6 K"),
  nl("NKc", 1300, 510, 270, "6V6 K"),
  jn("JKC", 1300, 530),
  jn("JKC2", 1350, 530),
  p("resistor", "R14", 1300, 570, 90, {
    ref: "R14",
    value: "250",
    rating: "5W",
    role: "Shared cathode (bias) resistor for both 6V6s (printed 250Ω-5W).",
  }),
  p("ecap", "C10", 1350, 570, 90, {
    ref: "C10",
    value: "25µF",
    rating: "25V",
    role: "Cathode bypass for the 6V6s (printed 25-25).",
  }),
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
  nl("NB1a", 1310, 300, 180, "B+1", "+360V"),
  jn("JS1", 1540, 290),
  jn("JS2", 1620, 290),
  jn("JS3", 1580, 290),
  nl("NFB2", 1580, 250, 270, "FB"),
  gnd("G20", 1470, 330),
  p("jacksw", "J4", 1540, 330, 270, {
    ref: "J4",
    value: "Spkr",
    role: "Speaker jack. Its switch shorts the OT secondary to ground when no speaker is plugged in.",
  }),
  gnd("G21", 1500, 330),
  gnd("G22", 1580, 330),
  p("jack", "J5", 1620, 330, 270, {
    ref: "J5",
    value: "Extra",
    role: "Extra 8Ω speaker jack, in parallel with the speaker jack.",
  }),
  gnd("G23", 1660, 330),
  p("speaker", "SPK", 1720, 310, 0, {
    ref: "SPK",
    value: "Speaker",
    role: "Original speaker on a plug into the speaker jack.",
  }),
  gnd("G24", 1690, 350),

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
  p("switch", "SW1", 500, 840, 0, {
    ref: "SW1",
    value: "AC switch",
    role: "Power switch.",
  }),
  p("fuse", "F1", 400, 920, 0, {
    ref: "F1",
    value: "2 AMP",
    role: "Mains fuse.",
  }),
  jn("JDC", 480, 920),
  p("capacitor", "C14", 480, 970, 90, {
    ref: "C14",
    value: ".05µF",
    rating: "600V",
    role: 'Line-to-chassis "death cap" (after the fuse). It can put mains voltage on the chassis: leave it out of a modern build with a grounded cord.',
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
  p("lamp", "PL1", 800, 1010, 90, {
    ref: "PL1",
    value: "Pilot lite",
    role: "Pilot light on the 6.3V heater line.",
  }),
  gnd("G29", 800, 1060),

  /* ---- Filter string ---- */
  jn("JB1", 980, 720),
  nl("NB1b", 980, 690, 270, "B+1", "+360V"),
  p("ecap", "C11", 980, 770, 90, {
    ref: "C11",
    value: "16µF",
    rating: "450V",
    role: "First filter cap (B+1: OT center tap).",
  }),
  gnd("G30", 980, 820),
  p("resistor", "R15", 1050, 720, 0, {
    ref: "R15",
    value: "10K",
    rating: "2W",
    role: "Dropping resistor to the screen supply (B+2). Fender doesn't mark a wattage.",
  }),
  jn("JB2", 1110, 720),
  nl("NB2a", 1110, 690, 270, "B+2", "+308V"),
  p("ecap", "C12", 1110, 770, 90, {
    ref: "C12",
    value: "16µF",
    rating: "450V",
    role: "Screen supply filter cap (B+2).",
  }),
  gnd("G31", 1110, 820),
  p("resistor", "R16", 1180, 720, 0, {
    ref: "R16",
    value: "10K",
    rating: "1W",
    role: "Dropping resistor to the preamp supply (B+3).",
  }),
  jn("JB3", 1240, 720),
  nl("NB3e", 1240, 690, 270, "B+3", "+280V"),
  p("ecap", "C13", 1240, 770, 90, {
    ref: "C13",
    value: "16µF",
    rating: "450V",
    role: "Preamp supply filter cap (B+3).",
  }),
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
  w("VR1.ccw", "G11.g", {
    via: [
      [640, 90],
      [610, 90],
    ],
  }),
  w("JV1.j", "C4.1"),
  w("C4.2", "VR3.cw", { route: "vh" }),
  w("VR3.ccw", "C5.1"),
  w("C5.2", "G12.g"),
  w("VR3.w", "JM.j"),
  w("VR1.cw", "JM.j", {
    via: [
      [640, 190],
      [700, 190],
    ],
  }),
  w("JV2.j", "VR2.w"),
  w("VR2.ccw", "G13.g", {
    via: [
      [640, 380],
      [610, 380],
    ],
  }),
  w("VR2.cw", "JM.j", {
    via: [
      [640, 470],
      [680, 470],
      [680, 280],
    ],
  }),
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
  w("JG4.j", "R10.2"),
  w("R10.1", "NFB1.n"),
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
  w("V3.P", "OT.P1", {
    via: [
      [1180, 140],
      [1320, 140],
      [1320, 280],
    ],
  }),
  w("V4.P", "OT.P2", {
    via: [
      [1180, 380],
      [1320, 380],
      [1320, 320],
    ],
  }),
  w("OT.CT", "NB1a.n"),
  w("OT.S1", "JS1.j"),
  w("JS1.j", "J4.T"),
  w("JS1.j", "JS3.j"),
  w("JS3.j", "NFB2.n"),
  w("JS3.j", "JS2.j"),
  w("JS2.j", "J5.T"),
  w("JS2.j", "SPK.+"),
  w("OT.S2", "G20.g", { via: [[1470, 310]] }),
  w("J4.SW", "G21.g", { via: [[1500, 300]] }),
  w("J4.S", "G22.g", { via: [[1580, 300]] }),
  w("J5.S", "G23.g", { via: [[1660, 300]] }),
  w("SPK.-", "G24.g"),
  // mains
  w("AC.L", "SW1.1", {
    via: [
      [200, 870],
      [200, 840],
    ],
  }),
  w("AC.N", "F1.1", {
    via: [
      [240, 890],
      [240, 920],
    ],
  }),
  w("F1.2", "JDC.j"),
  w("JDC.j", "C14.1"),
  w("C14.2", "G26.g"),
  w("SW1.2", "PT.P1", {
    via: [
      [600, 840],
      [600, 890],
    ],
  }),
  w("JDC.j", "PT.P2", {
    via: [
      [600, 920],
      [600, 910],
    ],
  }),
  // rectifier
  w("PT.F1", "V5.F1", { via: [[890, 830]] }),
  w("PT.F2", "V5.F2", {
    via: [
      [760, 850],
      [760, 800],
      [870, 800],
    ],
  }),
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
  title: "Fender Deluxe 5C3",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 1000,
      y: 940,
      width: 560,
      text: "6.3V winding (PT H2) feeds all heaters and the pilot light; H1 is grounded. V1, V2 (6SC7): pin 7 to H2, pin 8 (and shell pin 1) to ground. V3, V4 (6V6GT): pin 7 to H2, pin 2 to ground.",
    },
    {
      id: "a2",
      x: 40,
      y: 0,
      width: 720,
      text: "Voltages from Fender's layout drawing: read to ground with an electronic voltmeter, values ±20%. The V2 cathode, the paraphase tap, the 6V6 cathodes and the feedback line are joined through labels.",
    },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (
  a: string,
  b: string,
  color: WireColor,
  extra: Partial<LayoutWire> = {},
): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });
const UNDER = "Drawn dashed: runs under the board.";
const SLEEVE = "Sleeve grounds through the jack bushing (not drawn).";

/** Main board: eyelets measured off the drawing (page inches). */
const MB = {
  // top row
  tC11: [5.45, 6.25], // first 16µF (ground end)
  tC12: [6.35, 6.25], // second 16µF (ground end)
  tC13: [7.4, 6.25], // third 16µF (ground end)
  tG2: [8.15, 6.15], // ground: 25µF, 250Ω, 250K
  tG5: [9.3, 6.2], // lower 6V6 grid: .05, 250K
  tG4: [10.6, 6.15], // upper 6V6 grid: .05, two 1 MEG
  tG3: [12.15, 6.15], // ground: 25K, 2500, 25µF
  tA: [13.2, 6.15], // .05 to the two-input volume
  tB: [14.55, 6.15], // .05 to the single-input volume
  t75a: [15.05, 6.15], // 75K from input 1
  t75b: [15.4, 6.15], // 75K from input 2
  tG6: [15.95, 6.15], // ground: 5 MEGs, V1 cathode
  tJ3: [16.55, 6.15], // .1 from the single input
  // bottom row
  bB1: [5.45, 9.25], // +360V
  bB2: [6.4, 9.25], // +308V
  bB3: [7.45, 9.25], // +280V
  bK: [8.15, 9.2], // +18V 6V6 cathodes
  bP2b: [9.3, 9.2], // +157V V2b plate
  bP2a: [10.6, 9.2], // +157V V2a plate
  bFB: [11.1, 9.2], // feedback 1 MEG, to the speaker jack
  bTAP: [11.8, 9.2], // divider tap
  bK2: [12.6, 9.2], // +1.9V V2 cathode
  bP1a: [13.3, 9.2], // +85V V1a plate
  bP1b: [14.55, 9.2], // +85V V1b plate
  bG1a: [15.2, 9.2], // -.8V V1a grid
  bG1b: [16.55, 9.2], // -.8V V1b grid
} as Record<string, [number, number]>;

const jack = (id: string, label: string, x: number, part: string) => ({
  id,
  kind: "generic" as const,
  label,
  x,
  y: 3.6,
  w: 0.3,
  h: 0.6,
  part,
  terminals: {
    tip: [0, 0.45] as [number, number],
    sw: [0, -0.15] as [number, number],
    sleeve: [0.2, 0.1] as [number, number],
  },
  pinMap: { tip: `${part}.T`, sw: `${part}.SW`, sleeve: `${part}.S` },
});

const layout: Layout = {
  title: "Fender 5C3 layout",
  source: {
    kind: "manufacturer",
    maker: "Fender",
    reference:
      'Fender "Deluxe" Layout, Model 5C3 (Amps1/Fender/Deluxe/5C3 WPTw2.pdf, page 2)',
  },
  notToScale: true,
  chassis: {
    x: 0.55,
    y: 2.15,
    w: 16.9,
    h: 11.1,
    folds: [{ y: 5.3 }, { y: 10.15 }],
    panels: [
      { x: 12.8, y: 5.05, label: "Control panel" },
      { x: 0.7, y: 5.55, label: "Chassis pan" },
      { x: 13.6, y: 12.9, label: "Tube panel" },
    ],
    rearLabel: "Controls & jacks (top of drawing)",
    frontLabel: "Tube sockets (bottom of drawing)",
  },
  boards: [
    {
      id: "MB",
      kind: "eyelet",
      label: "Eyelet board",
      rect: [4.6, 5.85, 12.45, 3.65],
      terminals: MB,
    },
  ],
  fixtures: [
    {
      id: "V5",
      kind: "octal",
      label: "5Y3GT",
      x: 2.75,
      y: 11.6,
      rot: 130,
      part: "V5",
      pinMap: { "2": "V5.F1", "4": "V5.P1", "6": "V5.P2", "8": "V5.F2" },
    },
    {
      id: "V3",
      kind: "octal",
      label: "6V6GT",
      x: 4.85,
      y: 11.6,
      rot: 130,
      part: "V3",
      pinMap: { "3": "V3.P", "4": "V3.G2", "5": "V3.G1", "8": "V3.K" },
    },
    {
      id: "V4",
      kind: "octal",
      label: "6V6GT",
      x: 7.0,
      y: 11.6,
      rot: 130,
      part: "V4",
      pinMap: { "3": "V4.P", "4": "V4.G2", "5": "V4.G1", "8": "V4.K" },
    },
    // 6SC7: 1 shell, 2 plate, 3 grid, 4 grid, 5 plate, 6 cathode (shared), 7-8 heater; pin 1 at about 8 o'clock
    {
      id: "V2",
      kind: "octal",
      label: "6SC7",
      x: 12.65,
      y: 11.65,
      rot: 218,
      part: "V2a",
      pinMap: {
        "2": "V2b.P",
        "3": "V2b.G",
        "4": "V2a.G",
        "5": "V2a.P",
        "6": "V2a.K",
      },
    },
    {
      id: "V1",
      kind: "octal",
      label: "6SC7",
      x: 16.0,
      y: 11.6,
      rot: 218,
      part: "V1a",
      pinMap: {
        "2": "V1a.P",
        "3": "V1a.G",
        "4": "V1b.G",
        "5": "V1b.P",
        "6": "V1a.K",
      },
    },
    {
      id: "PT",
      kind: "transformer",
      label: "Pwr. trans.",
      shape: "circle",
      x: 2.5,
      y: 8.0,
      w: 0.5,
      part: "PT",
      leads: [
        {
          name: "blk1",
          color: "black",
          label: "black (primary, to fuse)",
          at: [-0.05, -0.27],
        },
        {
          name: "blk2",
          color: "black",
          label: "black (primary, to AC switch)",
          at: [0.12, -0.25],
        },
        {
          name: "grn2",
          color: "green",
          label: "green (6.3V, to pilot)",
          at: [0.25, -0.12],
        },
        {
          name: "grn1",
          color: "green",
          label: "green (6.3V, grounded side)",
          at: [-0.27, 0.0],
        },
        {
          name: "redyel",
          color: "redyellow",
          label: "red/yellow (HV center tap)",
          at: [-0.25, 0.12],
        },
        {
          name: "yel1",
          color: "yellow",
          label: "yellow (5V)",
          at: [-0.18, 0.2],
        },
        { name: "red1", color: "red", label: "red (HV)", at: [-0.07, 0.27] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.07, 0.27] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [0.2, 0.2] },
      ],
      pinMap: {
        blk1: "PT.P2",
        blk2: "PT.P1",
        grn1: "PT.H1",
        grn2: "PT.H2",
        redyel: "PT.HVCT",
        red1: "PT.HV1",
        red2: "PT.HV2",
        yel1: "PT.F1",
        yel2: "PT.F2",
      },
    },
    {
      id: "OTp",
      kind: "generic",
      label: "Out. trans.",
      shape: "circle",
      x: 3.75,
      y: 9.75,
      w: 0.4,
      part: "OT",
      terminals: { red: [-0.1, 0.12], p1: [0.0, 0.15], p2: [0.15, 0.05] },
      pinMap: { red: "OT.CT", p1: "OT.P1", p2: "OT.P2" },
    },
    {
      id: "OTs",
      kind: "generic",
      label: "Voice coil",
      shape: "circle",
      x: 9.05,
      y: 9.85,
      w: 0.35,
      part: "OT",
      terminals: { hot: [-0.1, 0.12], com: [0.12, 0.1] },
      pinMap: { hot: "OT.S1", com: "OT.S2" },
    },
    {
      id: "J4",
      kind: "generic",
      label: "Spkr. jack",
      shape: "circle",
      x: 9.0,
      y: 11.6,
      w: 0.8,
      part: "J4",
      terminals: { tip: [-0.25, -0.6], sw: [0.1, -0.15], sleeve: [-0.3, 0.2] },
      pinMap: { tip: "J4.T", sw: "J4.SW", sleeve: "J4.S" },
    },
    {
      id: "J5",
      kind: "generic",
      label: "Spkr. jack (extra)",
      shape: "circle",
      x: 10.25,
      y: 11.6,
      w: 0.8,
      part: "J5",
      terminals: { tip: [-0.05, -0.65], sleeve: [0.3, 0.2] },
      pinMap: { tip: "J5.T", sleeve: "J5.S" },
    },
    {
      id: "SPK",
      kind: "generic",
      label: "Speaker plug",
      shape: "circle",
      x: 9.0,
      y: 12.55,
      w: 0.3,
      part: "SPK",
      terminals: { plus: [0, -0.12], minus: [0.12, 0] },
      pinMap: { plus: "SPK.+", minus: "SPK.-" },
      note: "The speaker's plug goes into the speaker jack (not drawn on the layout).",
    },
    // controls
    {
      id: "VR3",
      kind: "generic",
      label: "1 MEG tone cont.",
      shape: "circle",
      x: 7.3,
      y: 3.75,
      w: 1.0,
      part: "VR3",
      terminals: { ccw: [-0.45, -0.4], w: [-0.05, -0.6], cw: [0.35, -0.4] },
      pinMap: { ccw: "VR3.ccw", w: "VR3.w", cw: "VR3.cw" },
    },
    {
      id: "VR1",
      kind: "generic",
      label: "1 MEG vol. cont.",
      shape: "circle",
      x: 9.25,
      y: 3.75,
      w: 1.0,
      part: "VR1",
      terminals: { ccw: [-0.35, -0.35], w: [0, -0.6], cw: [0.35, -0.45] },
      pinMap: { ccw: "VR1.ccw", w: "VR1.w", cw: "VR1.cw" },
    },
    {
      id: "VR2",
      kind: "generic",
      label: "1 MEG vol. cont.",
      shape: "circle",
      x: 11.35,
      y: 3.75,
      w: 1.0,
      part: "VR2",
      terminals: { ccw: [-0.35, -0.4], w: [0, -0.6], cw: [0.35, -0.45] },
      pinMap: { ccw: "VR2.ccw", w: "VR2.w", cw: "VR2.cw" },
    },
    jack("J1", "Input 1", 14.25, "J1"),
    jack("J2", "Input 2", 15.35, "J2"),
    jack("J3", "Input", 16.45, "J3"),
    // mains
    {
      id: "F1",
      kind: "generic",
      label: "2 AMP fuse",
      shape: "circle",
      x: 1.95,
      y: 3.8,
      w: 1.0,
      part: "F1",
      terminals: { a: [-0.4, -0.05], b: [0.55, -0.05] },
      pinMap: { a: "F1.1", b: "F1.2" },
    },
    {
      id: "SW1",
      kind: "generic",
      label: "AC switch",
      x: 3.45,
      y: 3.75,
      w: 0.6,
      h: 1.0,
      part: "SW1",
      terminals: { a: [-0.25, -0.5], b: [0.4, -0.5] },
      pinMap: { a: "SW1.1", b: "SW1.2" },
    },
    {
      id: "PL",
      kind: "generic",
      label: "Pilot lite",
      shape: "circle",
      x: 4.95,
      y: 3.65,
      w: 1.0,
      part: "PL1",
      terminals: { a: [0, 0.6], b: [0.45, 0.3] },
      pinMap: { a: "PL1.1", b: "PL1.2" },
    },
    {
      id: "ACL",
      kind: "generic",
      label: "AC line",
      shape: "circle",
      x: 1.15,
      y: 10.65,
      w: 0.45,
      part: "AC",
      terminals: { a: [0.05, -0.22], b: [0.2, -0.12] },
      pinMap: { a: "AC.N", b: "AC.L" },
      note: "2-prong cord: either side may be either prong.",
    },
    // free solder joints
    { id: "jB3a", kind: "joint", label: "", x: 9.95, y: 6.7, pinMap: {} },
    { id: "jB3b", kind: "joint", label: "", x: 13.85, y: 6.7, pinMap: {} },
    { id: "jN", kind: "joint", label: "", x: 15.2, y: 7.5, pinMap: {} },
    // ground points
    {
      id: "GDC",
      kind: "groundlug",
      label: "Ground (.05 cap)",
      x: 0.9,
      y: 2.65,
      pinMap: {},
    },
    {
      id: "GT",
      kind: "groundlug",
      label: "Ground (.005 cap)",
      x: 6.25,
      y: 4.65,
      pinMap: {},
    },
    {
      id: "GPL",
      kind: "groundlug",
      label: "Pilot lamp bracket",
      x: 5.6,
      y: 4.25,
      pinMap: {},
    },
    {
      id: "GPT",
      kind: "groundlug",
      label: "Ground (PT center tap, heater)",
      x: 1.85,
      y: 9.75,
      pinMap: {},
    },
    {
      id: "GB1",
      kind: "groundlug",
      label: "Ground (board)",
      x: 5.45,
      y: 5.45,
      pinMap: {},
    },
    {
      id: "GB2",
      kind: "groundlug",
      label: "Ground (board)",
      x: 8.15,
      y: 5.45,
      pinMap: {},
    },
    {
      id: "GB3",
      kind: "groundlug",
      label: "Ground (board)",
      x: 12.15,
      y: 5.4,
      pinMap: {},
    },
    {
      id: "GB4",
      kind: "groundlug",
      label: "Ground (board)",
      x: 15.95,
      y: 5.4,
      pinMap: {},
    },
    {
      id: "GVR1",
      kind: "groundlug",
      label: "Pot case",
      x: 9.05,
      y: 3.65,
      pinMap: {},
    },
    {
      id: "GVR2",
      kind: "groundlug",
      label: "Pot case",
      x: 11.15,
      y: 3.65,
      pinMap: {},
    },
    {
      id: "GJ1",
      kind: "groundlug",
      label: "Ground",
      x: 13.65,
      y: 3.45,
      pinMap: {},
    },
    {
      id: "GJ2",
      kind: "groundlug",
      label: "Ground",
      x: 14.75,
      y: 3.45,
      pinMap: {},
    },
    {
      id: "GJ3",
      kind: "groundlug",
      label: "Ground",
      x: 15.85,
      y: 3.45,
      pinMap: {},
    },
    {
      id: "GV1",
      kind: "groundlug",
      label: "Ground (6SC7 shell, heater)",
      x: 15.1,
      y: 12.25,
      pinMap: {},
    },
    {
      id: "GV2",
      kind: "groundlug",
      label: "Ground (6SC7 shell, heater)",
      x: 11.75,
      y: 12.25,
      pinMap: {},
    },
    {
      id: "GV3",
      kind: "groundlug",
      label: "Ground (6V6 heater)",
      x: 4.5,
      y: 12.55,
      pinMap: {},
    },
    {
      id: "GV4",
      kind: "groundlug",
      label: "Ground (6V6 heater)",
      x: 6.55,
      y: 12.55,
      pinMap: {},
    },
    {
      id: "GSJ",
      kind: "groundlug",
      label: "Ground (speaker jack)",
      x: 9.55,
      y: 11.45,
      pinMap: {},
    },
  ],
  placements: [
    { part: "R14", leads: { "1": "MB.bK", "2": "MB.tG2" } },
    { part: "C10", leads: { "+": "MB.bK", "-": "MB.tG2" } },
    { part: "C11", leads: { "+": "MB.bB1", "-": "MB.tC11" } },
    { part: "C12", leads: { "+": "MB.bB2", "-": "MB.tC12" } },
    { part: "C13", leads: { "+": "MB.bB3", "-": "MB.tC13" } },
    { part: "R15", leads: { "1": "MB.bB1", "2": "MB.bB2" } },
    { part: "R16", leads: { "1": "MB.bB2", "2": "MB.bB3" } },
    // output grids and paraphase
    { part: "R13", leads: { "1": "MB.tG5", "2": "MB.tG2" } },
    { part: "C9", leads: { "1": "MB.bP2b", "2": "MB.tG5" } },
    { part: "R9", leads: { "1": "jB3a.j", "2": "MB.bP2b" } },
    { part: "R8", leads: { "1": "jB3a.j", "2": "MB.bP2a" } },
    { part: "C8", leads: { "1": "MB.bP2a", "2": "MB.tG4" } },
    { part: "R10", leads: { "2": "MB.tG4", "1": "MB.bFB" } },
    { part: "R11", leads: { "1": "MB.tG4", "2": "MB.bTAP" } },
    { part: "R12", leads: { "1": "MB.bTAP", "2": "MB.tG3" } },
    { part: "R7", leads: { "1": "MB.bK2", "2": "MB.tG3" } },
    { part: "C7", leads: { "+": "MB.bK2", "-": "MB.tG3" } },
    // V1
    { part: "C3", leads: { "1": "MB.bP1a", "2": "MB.tA" } },
    { part: "R5", leads: { "1": "jB3b.j", "2": "MB.bP1a" } },
    { part: "R6", leads: { "1": "jB3b.j", "2": "MB.bP1b" } },
    { part: "C6", leads: { "1": "MB.bP1b", "2": "MB.tB" } },
    { part: "R1", leads: { "1": "MB.t75a", "2": "jN.j" } },
    { part: "R2", leads: { "1": "MB.t75b", "2": "jN.j" } },
    { part: "C1", leads: { "1": "jN.j", "2": "MB.bG1a" } },
    { part: "R3", leads: { "1": "MB.bG1a", "2": "MB.tG6" } },
    { part: "R4", leads: { "1": "MB.bG1b", "2": "MB.tG6" } },
    { part: "C2", leads: { "1": "MB.tJ3", "2": "MB.bG1b" } },
    // the 6SC7s have one cathode (pin 6) for both triodes
    { part: "V1b", leads: { K: "V1.6" } },
    { part: "V2b", leads: { K: "V2.6" } },
    // off-board parts
    { part: "C4", leads: { "1": "VR1.w", "2": "VR3.cw" } },
    { part: "C5", leads: { "1": "VR3.ccw", "2": "GT.g" } },
    { part: "C14", leads: { "1": "F1.b", "2": "GDC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "F1.a", "black"),
    lw("ACL.b", "SW1.a", "black", { via: [[2.6, 6.0]] }),
    lw("F1.b", "PT.blk1", "black"),
    lw("SW1.b", "PT.blk2", "black", { via: [[4.0, 5.0]] }),
    // heaters
    lw("PT.grn1", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PT.grn2", "PL.a", "green"),
    lw("PL.b", "GPL.g", "bare", {
      note: "Pilot lamp's other side is its grounded bracket (not drawn).",
    }),
    lw("PL.a", "V3.7", "green", { via: [[4.3, 7.5]] }),
    lw("V3.7", "V4.7", "green"),
    lw("V4.7", "V2.7", "green", { via: [[9.5, 12.9]] }),
    lw("V2.7", "V1.7", "green", { via: [[14.3, 12.9]] }),
    lw("V3.2", "GV3.g", "bare"),
    lw("V4.2", "GV4.g", "bare"),
    lw("V2.1", "GV2.g", "bare"),
    lw("V2.1", "V2.8", "bare"),
    lw("V1.1", "GV1.g", "bare"),
    lw("V1.1", "V1.8", "bare"),
    // rectifier and B+
    lw("PT.red1", "V5.6", "red"),
    lw("PT.red2", "V5.4", "red"),
    lw("PT.yel1", "V5.2", "yellow", {
      via: [
        [1.9, 11.2],
        [2.2, 12.3],
      ],
    }),
    lw("PT.yel2", "V5.8", "yellow", { via: [[3.55, 11.2]] }),
    lw("V5.8", "OTp.red", "red", {
      note: "B+ from the 5Y3 filament (pin 8) to the OT center tap.",
    }),
    lw("V5.8", "MB.bB1", "red", { via: [[4.4, 10.3]] }),
    // board ground bus and B+3 run (dashed on the drawing)
    lw("MB.tC11", "MB.tC12", "bare", { note: UNDER }),
    lw("MB.tC13", "MB.tG2", "bare", { note: UNDER }),
    lw("MB.tC11", "GB1.g", "bare"),
    lw("MB.tG2", "GB2.g", "bare"),
    lw("MB.tG3", "GB3.g", "bare"),
    lw("MB.tG6", "GB4.g", "bare"),
    lw("MB.bB3", "jB3a.j", "red", { via: [[8.6, 7.6]], note: UNDER }),
    lw("jB3a.j", "jB3b.j", "red", { via: [[12.0, 6.6]], note: UNDER }),
    // output stage
    lw("OTp.p1", "V3.3", "yellow", {
      via: [[4.1, 10.9]],
      note: "The drawing labels this OT lead YELLOW.",
    }),
    lw("OTp.p2", "V4.3", "green", {
      note: "The drawing labels this OT lead GREEN.",
    }),
    lw("V3.4", "V4.4", "black"),
    lw("V4.4", "MB.bB2", "black"),
    lw("V3.8", "V4.8", "black"),
    lw("V4.8", "MB.bK", "black"),
    lw("V3.5", "MB.tG4", "black", {
      via: [[4.85, 8.85]],
      note: "Up through the board at its left edge, then under the board.",
    }),
    lw("V4.5", "MB.tG5", "black", {
      via: [[7.7, 9.15]],
      note: "Up through the board, then under it.",
    }),
    lw("OTs.hot", "J4.tip", "black"),
    lw("OTs.com", "J4.sleeve", "black", {
      via: [[8.5, 10.6]],
      note: "OT secondary return: not drawn on the layout.",
    }),
    lw("J4.tip", "J5.tip", "black"),
    lw("MB.bFB", "J5.tip", "black", {
      note: "Negative feedback from the speaker jack to the 1 MEG on the board.",
    }),
    lw("J4.sw", "GSJ.g", "bare"),
    lw("J4.sleeve", "GSJ.g", "bare", { note: SLEEVE }),
    lw("J5.sleeve", "GSJ.g", "bare", { note: SLEEVE }),
    lw("SPK.plus", "J4.tip", "black", {
      via: [[8.45, 12.2]],
      note: "Speaker plug tip.",
    }),
    lw("SPK.minus", "J4.sleeve", "black", { note: "Speaker plug sleeve." }),
    // V2 6SC7
    lw("V2.5", "MB.bP2a", "black", { via: [[13.5, 10.9]] }),
    lw("V2.2", "MB.bP2b", "black"),
    lw("V2.3", "MB.bTAP", "black"),
    lw("V2.6", "MB.bK2", "black", {
      via: [
        [13.6, 11.9],
        [13.6, 10.6],
      ],
    }),
    // V1 6SC7
    lw("V1.2", "MB.bP1a", "black"),
    lw("V1.5", "MB.bP1b", "black"),
    lw("V1.3", "MB.bG1a", "black"),
    lw("V1.4", "MB.bG1b", "black"),
    lw("V1.6", "MB.tG6", "black", {
      via: [
        [16.9, 11.9],
        [16.9, 10.5],
        [15.95, 9.0],
      ],
      note: "Cathode to ground: drawn dotted under the board, then through it to the socket.",
    }),
    // controls
    lw("MB.tA", "VR1.w", "black", { via: [[10.6, 4.5]] }),
    lw("MB.tB", "VR2.w", "black", { via: [[12.5, 4.3]] }),
    lw("VR1.ccw", "GVR1.g", "bare"),
    lw("VR2.ccw", "GVR2.g", "bare"),
    lw("VR3.w", "VR1.cw", "black", {
      via: [
        [8.4, 2.75],
        [9.7, 2.85],
      ],
    }),
    lw("VR1.cw", "VR2.cw", "black", {
      via: [
        [10.6, 2.8],
        [11.8, 2.9],
      ],
    }),
    lw("VR2.cw", "V2.4", "black", {
      via: [
        [12.85, 6.3],
        [12.85, 9.2],
      ],
      note: "Through the board (circles) to the 6SC7 grid.",
    }),
    // inputs
    lw("J1.tip", "MB.t75a", "black"),
    lw("J2.tip", "MB.t75b", "black"),
    lw("J3.tip", "MB.tJ3", "black"),
    lw("J1.sw", "GJ1.g", "bare"),
    lw("J2.sw", "GJ2.g", "bare"),
    lw("J3.sw", "GJ3.g", "bare"),
    lw("J1.sleeve", "GJ1.g", "bare", { note: SLEEVE }),
    lw("J2.sleeve", "GJ2.g", "bare", { note: SLEEVE }),
    lw("J3.sleeve", "GJ3.g", "bare", { note: SLEEVE }),
  ],
  notes: [
    {
      x: 0.6,
      y: 13.55,
      w: 10,
      text: "Factory drawing: not to scale. Wire routes simplified; dashed runs on the original go under the board. Wire colors are only named on the drawing for the transformer and OT leads.",
    },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-deluxe-5c3",
  name: "Deluxe 5C3",
  maker: "Fender",
  family: "Deluxe",
  code: "5C3",
  years: "1953–1954",
  era: "Wide-panel tweed",
  summary:
    "The early wide-panel tweed Deluxe: three inputs on two channels, two volumes and a tone, two 6SC7 octal dual triodes (grid-leak biased first stage and a paraphase inverter) and two cathode-biased 6V6s, with a touch of negative feedback into the upper 6V6 grid.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's original 5C3 schematic and layout. B+3 read as +280V from the layout (the digits are unclear; +180V is possible but doesn't fit the other readings). V1 and V2 grid/plate pin assignments traced from the layout (6SC7: 2 plate, 3 grid, 4 grid, 5 plate, 6 cathode). Which volume pot is which channel was traced through crossing wires: verify. Wire colors other than the PT/OT leads aren't given (drawn black here). Fender doesn't mark resistor wattages: the ratings shown are recommendations. Check every value against the source before ordering parts.",
  sources: [
    {
      file: "Amps1/Fender/Deluxe/5C3 WPTw2.pdf",
      pages: "1",
      contains: ["schematic"],
    },
    {
      file: "Amps1/Fender/Deluxe/5C3 WPTw2.pdf",
      pages: "2",
      contains: ["layout", "voltages"],
    },
  ],
  specs: {
    power: "≈ 15W",
    preamp: "2 × 6SC7",
    powerTubes: "2 × 6V6GT (push-pull, cathode biased)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume (×2), Tone",
    speaker: '12" (original), 8Ω; extra 8Ω speaker jack',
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
        body: "The 6SC7 is an octal dual triode with one shared cathode (pin 6). Plates are pins 2 and 5, grids 3 and 4, heater 7-8, shell pin 1 (grounded with heater pin 8 here). The first 6SC7's cathode goes straight to ground: its bias comes from the 5 MEG grid-leak resistors, so keep the .1µF input caps.",
      },
      {
        title: "Paraphase inverter and feedback",
        body: "The second 6SC7 triode gets its signal from the tap between the upper 6V6's 1 MEG grid resistor and the 25K to ground. A second 1 MEG feeds the speaker output back to that same grid. Use the exact values: they set the balance between the 6V6s.",
      },
    ],
    finalNotes:
      "The speaker jack shorts the OT secondary when nothing is plugged in; still, never run it without a load.",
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
    typicalPlate: "+350V",
  }),
  mods: [
    {
      title: "Grounded cord, no death cap",
      body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .05µF line-to-chassis cap (C14). This is a safety upgrade, not a tone mod: do it on every build.",
    },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 5,
    knobs: 3,
    extra: [
      { item: "Switched (shorting) input jacks", qty: 3 },
      { item: "Shorting speaker jack + extra speaker jack", qty: 2 },
      { item: "1 MEG pots", qty: 3 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
