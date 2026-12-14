/**
 * Fender Deluxe 5D3 — transcribed from the original Fender schematic (page 1) and
 * layout drawing (page 2) of Amps1/Fender/Deluxe/5D3 WPTw3.pdf.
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
  /* ---- Single-input channel (top of the schematic) ---- */
  p("jacksw", "J1", 60, 140, 0, {
    ref: "J1",
    value: "In",
    role: "Input of the single-input channel. Its switch contact grounds the tip when nothing is plugged in.",
  }),
  gnd("G1", 100, 120),
  gnd("G2", 100, 180),
  jn("JT1", 120, 140),
  p("resistor", "R1", 120, 190, 90, {
    ref: "R1",
    value: "1 MEG",
    rating: "1/2W",
    role: "Input grid-leak to ground. Goes straight to the grid: this channel has no 68K resistor.",
  }),
  gnd("G3", 120, 240),
  p("triode", "V1a", 340, 190, 0, {
    ref: "V1a",
    value: "12AY7",
    role: "First gain stage of the single-input channel (shares its cathode resistor with V1b).",
    pinNums: { P: "1", G: "2", K: "3" },
  }),
  nl("NK1a", 340, 260, 90, "V1 K"),
  p("resistor", "R7", 340, 80, 90, {
    ref: "R7",
    value: "100K",
    rating: "1/2W",
    role: "V1a plate load.",
  }),
  nl("NB3a", 340, 30, 270, "B+3"),
  jn("JP1", 340, 130),
  p("capacitor", "C2", 450, 130, 0, {
    ref: "C2",
    value: ".05µF",
    rating: "600V",
    role: "Coupling cap from V1a to its volume's wiper.",
  }),
  jn("JV1", 520, 130),

  /* ---- Two-input channel (bottom) ---- */
  p("jacksw", "J2", 60, 440, 0, {
    ref: "J2",
    value: "In 1",
    role: "Two-input channel, input 1. Its switch contact grounds the tip when nothing is plugged in.",
  }),
  p("jacksw", "J3", 60, 580, 0, {
    ref: "J3",
    value: "In 2",
    role: "Two-input channel, input 2. Its switch contact grounds the tip when nothing is plugged in.",
  }),
  gnd("G4", 100, 420),
  gnd("G5", 100, 480),
  gnd("G6", 100, 560),
  gnd("G7", 100, 620),
  jn("JT2", 150, 440),
  p("resistor", "R2", 150, 490, 90, {
    ref: "R2",
    value: "1 MEG",
    rating: "1/2W",
    role: "Input 1 grid-leak to ground.",
  }),
  gnd("G8", 150, 540),
  p("resistor", "R3", 210, 440, 0, {
    ref: "R3",
    value: "68K",
    rating: "1/2W",
    role: "Input 1 mixing/grid-stopper resistor.",
  }),
  jn("JT3", 170, 580),
  p("resistor", "R4", 170, 630, 90, {
    ref: "R4",
    value: "1 MEG",
    rating: "1/2W",
    role: "Input 2 grid-leak to ground.",
  }),
  gnd("G9", 170, 680),
  p("resistor", "R5", 230, 580, 0, {
    ref: "R5",
    value: "68K",
    rating: "1/2W",
    role: "Input 2 mixing/grid-stopper resistor.",
  }),
  jn("JG2", 270, 490),
  p("triode", "V1b", 340, 490, 0, {
    ref: "V1b",
    value: "12AY7",
    role: "First gain stage of the two-input channel.",
    pinNums: { P: "6", G: "7", K: "8" },
  }),
  jn("JK1", 340, 560),
  p("resistor", "R6", 340, 610, 90, {
    ref: "R6",
    value: "820",
    rating: "1/2W",
    role: "Shared cathode resistor for both halves of V1.",
  }),
  gnd("G10", 340, 660),
  jn("JK1b", 400, 560),
  p("ecap", "C1", 400, 610, 90, {
    ref: "C1",
    value: "25µF",
    rating: "25V",
    role: "V1 cathode bypass (printed 25-25).",
  }),
  gnd("G11", 400, 660),
  nl("NK1b", 440, 560, 0, "V1 K"),
  p("resistor", "R8", 340, 380, 90, {
    ref: "R8",
    value: "100K",
    rating: "1/2W",
    role: "V1b plate load.",
  }),
  nl("NB3b", 340, 330, 270, "B+3"),
  jn("JP2", 340, 420),
  p("capacitor", "C3", 450, 420, 0, {
    ref: "C3",
    value: ".05µF",
    rating: "600V",
    role: "Coupling cap from V1b to its volume's wiper.",
  }),
  jn("JV2", 520, 420),

  /* ---- Volumes and tone ---- */
  p("pot", "VR1", 640, 130, 270, {
    ref: "VR1",
    value: "1 MEG",
    role: "Volume, single-input channel. Signal enters on the wiper; the outer lug is the mixed output.",
  }),
  gnd("G12", 610, 90),
  p("capacitor", "C5", 580, 200, 90, {
    ref: "C5",
    value: ".005µF",
    rating: "600V",
    role: "Tone control cap to ground.",
  }),
  gnd("G13", 580, 150),
  p("pot", "VR3", 580, 270, 90, {
    ref: "VR3",
    value: "1 MEG",
    role: "Tone control: its wiper feeds the V2a grid; one end via .0005 to the two-input channel, the other via .005 to ground.",
  }),
  p("capacitor", "C4", 520, 370, 90, {
    ref: "C4",
    value: ".0005µF",
    rating: "mica",
    role: "Treble cap from the two-input channel's volume wiper to the tone control.",
  }),
  p("pot", "VR2", 640, 420, 270, {
    ref: "VR2",
    value: "1 MEG",
    role: "Volume, two-input channel, wired like the other volume: wiper in, outer lug to the mixed output.",
  }),
  gnd("G14", 610, 390),
  jn("JM", 700, 270),

  /* ---- V2a: second gain stage ---- */
  p("triode", "V2a", 790, 270, 0, {
    ref: "V2a",
    value: "12AX7",
    role: "Second gain stage, fed by both channels; drives the upper 6V6 and, through the divider, the paraphase inverter.",
    pinNums: { P: "1", G: "2", K: "3" },
  }),
  jn("JK2", 790, 340),
  p("resistor", "R9", 790, 380, 90, {
    ref: "R9",
    value: "1500",
    rating: "1/2W",
    role: "V2a cathode resistor.",
  }),
  gnd("G15", 790, 430),
  p("ecap", "C6", 840, 380, 90, {
    ref: "C6",
    value: "25µF",
    rating: "25V",
    role: "V2a cathode bypass (printed 25-25).",
  }),
  gnd("G16", 840, 430),
  p("resistor", "R10", 790, 160, 90, {
    ref: "R10",
    value: "100K",
    rating: "1/2W",
    role: "V2a plate load.",
  }),
  nl("NB3c", 790, 110, 270, "B+3"),
  jn("JP3", 790, 200),
  jn("JP3b", 940, 200),
  p("capacitor", "C8", 940, 260, 90, {
    ref: "C8",
    value: ".0001µF",
    role: '100pF between the two 12AX7 plates ("100 MMF" on the layout): rolls off highs, helps stability.',
  }),
  p("capacitor", "C7", 1010, 200, 0, {
    ref: "C7",
    value: ".05µF",
    rating: "600V",
    role: "Coupling cap from V2a to the upper 6V6 grid.",
  }),
  jn("JG4", 1080, 200),

  /* ---- V2b: paraphase inverter ---- */
  nl("NTAPa", 840, 500, 180, "PI tap"),
  p("triode", "V2b", 900, 500, 0, {
    ref: "V2b",
    value: "12AX7",
    role: "Paraphase inverter: amplifies a fraction of the upper output (taken from the grid-resistor divider) and inverts it for the lower 6V6.",
    pinNums: { P: "6", G: "7", K: "8" },
  }),
  p("resistor", "R11", 900, 580, 90, {
    ref: "R11",
    value: "1500",
    rating: "1/2W",
    role: "V2b cathode resistor (unbypassed).",
  }),
  gnd("G17", 900, 630),
  p("resistor", "R12", 900, 390, 90, {
    ref: "R12",
    value: "100K",
    rating: "1/2W",
    role: "V2b plate load.",
  }),
  nl("NB3d", 900, 340, 270, "B+3"),
  jn("JP4", 900, 430),
  p("capacitor", "C9", 1000, 430, 0, {
    ref: "C9",
    value: ".05µF",
    rating: "600V",
    role: "Coupling cap from V2b to the lower 6V6 grid.",
  }),
  jn("JG5", 1080, 430),
  p("resistor", "R13", 1080, 260, 90, {
    ref: "R13",
    value: "220K",
    rating: "1/2W",
    role: "Upper 6V6 grid resistor; the top half of the paraphase divider.",
  }),
  jn("JTAP", 1080, 320),
  nl("NTAPb", 1040, 320, 180, "PI tap"),
  p("resistor", "R14", 1080, 370, 90, {
    ref: "R14",
    value: "270K",
    rating: "1/2W",
    role: "Lower 6V6 grid resistor, returned to the divider tap (negative feedback for the inverter's balance).",
  }),
  p("resistor", "R15", 1130, 320, 0, {
    ref: "R15",
    value: "56K",
    rating: "1/2W",
    role: "Bottom of the paraphase divider, to ground: sets how much signal V2b gets.",
  }),
  gnd("G18", 1160, 340),

  /* ---- Power stage ---- */
  p("pentode", "V3", 1180, 200, 0, {
    ref: "V3",
    value: "6V6GT",
    role: "Push-pull output tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
  }),
  p("pentode", "V4", 1180, 430, 0, {
    ref: "V4",
    value: "6V6GT",
    role: "Push-pull output tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
  }),
  nl("NG2a", 1250, 190, 0, "B+2"),
  nl("NG2b", 1250, 420, 0, "B+2"),
  nl("NKa", 1180, 260, 90, "6V6 K"),
  nl("NKb", 1180, 490, 90, "6V6 K"),
  nl("NKc", 1300, 500, 270, "6V6 K"),
  jn("JKC", 1300, 520),
  jn("JKC2", 1350, 520),
  p("resistor", "R16", 1300, 560, 90, {
    ref: "R16",
    value: "250",
    rating: "5W",
    role: "Shared cathode (bias) resistor for both 6V6s (printed 250Ω, 5W on the layout).",
  }),
  p("ecap", "C10", 1350, 560, 90, {
    ref: "C10",
    value: "25µF",
    rating: "25V",
    role: "Cathode bypass for the 6V6s (printed 25-25).",
  }),
  gnd("G19", 1300, 610),
  gnd("G20", 1350, 610),
  p("xfmr", "OT", 1400, 290, 0, {
    ref: "OT",
    value: "Deluxe OT",
    rating: "push-pull",
    role: "Push-pull output transformer, 8Ω secondary.",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "8Ω" },
    ],
  }),
  nl("NB1a", 1310, 290, 180, "B+1"),
  jn("JS1", 1540, 280),
  jn("JS2", 1620, 280),
  gnd("G21", 1470, 320),
  p("jacksw", "J4", 1540, 320, 270, {
    ref: "J4",
    value: "Spkr",
    role: "Speaker jack. Its switch shorts the OT secondary to ground when no speaker is plugged in.",
  }),
  gnd("G22", 1500, 320),
  gnd("G23", 1580, 320),
  p("jack", "J5", 1620, 320, 270, {
    ref: "J5",
    value: "Extra",
    role: "Extra 8Ω speaker jack, in parallel with the speaker jack.",
  }),
  gnd("G24", 1660, 320),
  p("speaker", "SPK", 1720, 300, 0, {
    ref: "SPK",
    value: "Speaker",
    role: "Original speaker on a plug into the speaker jack.",
  }),
  gnd("G25", 1690, 340),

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
  nl("NB1b", 980, 690, 270, "B+1"),
  p("ecap", "C11", 980, 770, 90, {
    ref: "C11",
    value: "16µF",
    rating: "450V",
    role: "First filter cap (B+1: OT center tap).",
  }),
  gnd("G30", 980, 820),
  p("resistor", "R17", 1050, 720, 0, {
    ref: "R17",
    value: "10K",
    rating: "2W",
    role: "Dropping resistor to the screen supply (B+2). Fender doesn't mark a wattage.",
  }),
  jn("JB2", 1110, 720),
  nl("NB2a", 1110, 690, 270, "B+2"),
  p("ecap", "C12", 1110, 770, 90, {
    ref: "C12",
    value: "16µF",
    rating: "450V",
    role: "Screen supply filter cap (B+2).",
  }),
  gnd("G31", 1110, 820),
  p("resistor", "R18", 1180, 720, 0, {
    ref: "R18",
    value: "10K",
    rating: "1W",
    role: "Dropping resistor to the preamp supply (B+3).",
  }),
  jn("JB3", 1240, 720),
  nl("NB3e", 1240, 690, 270, "B+3"),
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
  // single-input channel
  w("J1.T", "JT1.j"),
  w("JT1.j", "R1.1"),
  w("R1.2", "G3.g"),
  w("J1.SW", "G1.g"),
  w("J1.S", "G2.g"),
  w("JT1.j", "V1a.G", {
    via: [
      [270, 140],
      [270, 190],
    ],
  }),
  w("V1a.K", "NK1a.n"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R7.2"),
  w("R7.1", "NB3a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "JV1.j"),
  // two-input channel
  w("J2.T", "JT2.j"),
  w("JT2.j", "R3.1"),
  w("JT2.j", "R2.1"),
  w("R2.2", "G8.g"),
  w("J2.SW", "G4.g"),
  w("J2.S", "G5.g"),
  w("J3.T", "JT3.j"),
  w("JT3.j", "R5.1"),
  w("JT3.j", "R4.1"),
  w("R4.2", "G9.g"),
  w("J3.SW", "G6.g"),
  w("J3.S", "G7.g"),
  w("R3.2", "JG2.j"),
  w("R5.2", "JG2.j"),
  w("JG2.j", "V1b.G"),
  // V1b + shared cathode
  w("V1b.K", "JK1.j"),
  w("JK1.j", "R6.1"),
  w("R6.2", "G10.g"),
  w("JK1.j", "JK1b.j"),
  w("JK1b.j", "C1.+"),
  w("C1.-", "G11.g"),
  w("JK1b.j", "NK1b.n"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R8.2"),
  w("R8.1", "NB3b.n"),
  w("JP2.j", "C3.1"),
  w("C3.2", "JV2.j"),
  // volumes and tone
  w("JV1.j", "VR1.w"),
  w("VR1.ccw", "G12.g", {
    via: [
      [640, 80],
      [610, 80],
    ],
  }),
  w("VR1.cw", "JM.j", {
    via: [
      [640, 180],
      [700, 180],
    ],
  }),
  w("C5.1", "G13.g"),
  w("C5.2", "VR3.cw"),
  w("VR3.w", "JM.j"),
  w("VR3.ccw", "C4.1", { route: "vh" }),
  w("C4.2", "JV2.j"),
  w("JV2.j", "VR2.w"),
  w("VR2.ccw", "G14.g", {
    via: [
      [640, 380],
      [610, 380],
    ],
  }),
  w("VR2.cw", "JM.j", {
    via: [
      [640, 470],
      [700, 470],
    ],
  }),
  w("JM.j", "V2a.G"),
  // V2a
  w("V2a.K", "JK2.j"),
  w("JK2.j", "R9.1"),
  w("R9.2", "G15.g"),
  w("JK2.j", "C6.+", { via: [[840, 340]] }),
  w("C6.-", "G16.g"),
  w("V2a.P", "JP3.j"),
  w("JP3.j", "R10.2"),
  w("R10.1", "NB3c.n"),
  w("JP3.j", "JP3b.j"),
  w("JP3b.j", "C7.1"),
  w("JP3b.j", "C8.1"),
  w("C7.2", "JG4.j"),
  // paraphase inverter
  w("NTAPa.n", "V2b.G"),
  w("V2b.K", "R11.1"),
  w("R11.2", "G17.g"),
  w("V2b.P", "JP4.j"),
  w("JP4.j", "R12.2"),
  w("R12.1", "NB3d.n"),
  w("C8.2", "JP4.j", { via: [[940, 430]] }),
  w("JP4.j", "C9.1"),
  w("C9.2", "JG5.j"),
  w("JG4.j", "R13.1"),
  w("R13.2", "JTAP.j"),
  w("JTAP.j", "R14.1"),
  w("R14.2", "JG5.j"),
  w("JTAP.j", "NTAPb.n"),
  w("JTAP.j", "R15.1"),
  w("R15.2", "G18.g"),
  // output stage
  w("JG4.j", "V3.G1"),
  w("JG5.j", "V4.G1"),
  w("V3.G2", "NG2a.n"),
  w("V4.G2", "NG2b.n"),
  w("V3.K", "NKa.n"),
  w("V4.K", "NKb.n"),
  w("NKc.n", "JKC.j"),
  w("JKC.j", "R16.1"),
  w("JKC.j", "JKC2.j"),
  w("JKC2.j", "C10.+"),
  w("R16.2", "G19.g"),
  w("C10.-", "G20.g"),
  w("V3.P", "OT.P1", {
    via: [
      [1180, 130],
      [1320, 130],
      [1320, 270],
    ],
  }),
  w("V4.P", "OT.P2", {
    via: [
      [1180, 370],
      [1320, 370],
      [1320, 310],
    ],
  }),
  w("OT.CT", "NB1a.n"),
  w("OT.S1", "JS1.j"),
  w("JS1.j", "J4.T"),
  w("JS1.j", "JS2.j"),
  w("JS2.j", "J5.T"),
  w("JS2.j", "SPK.+"),
  w("OT.S2", "G21.g", { via: [[1470, 300]] }),
  w("J4.SW", "G22.g", { via: [[1500, 290]] }),
  w("J4.S", "G23.g", { via: [[1580, 290]] }),
  w("J5.S", "G24.g", { via: [[1660, 290]] }),
  w("SPK.-", "G25.g"),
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
  w("JB1.j", "R17.1"),
  w("R17.2", "JB2.j"),
  w("JB2.j", "NB2a.n"),
  w("JB2.j", "C12.+"),
  w("C12.-", "G31.g"),
  w("JB2.j", "R18.1"),
  w("R18.2", "JB3.j"),
  w("JB3.j", "NB3e.n"),
  w("JB3.j", "C13.+"),
  w("C13.-", "G32.g"),
];

const schematic: Schematic = {
  title: "Fender Deluxe 5D3",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 1000,
      y: 940,
      width: 560,
      text: "6.3V winding (PT H2) feeds all heaters and the pilot light; H1 is grounded. V1 (12AY7) and V2 (12AX7): pins 4+5 tied to H2, pin 9 to ground. V3, V4 (6V6GT): pin 7 to H2, pin 2 to ground.",
    },
    {
      id: "a2",
      x: 40,
      y: 0,
      width: 700,
      text: 'No voltages are given on this Fender document. The V1 cathodes, the 6V6 cathodes and the paraphase tap are joined through the "V1 K", "6V6 K" and "PI tap" labels.',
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
  tC11: [6.18, 6.3], // first 16µF (ground end)
  tC12: [7.35, 6.3], // second 16µF (ground end)
  tC13: [8.55, 6.3], // third 16µF (ground end)
  tGK: [9.45, 6.3], // ground: 25µF + 250Ω (6V6 cathode)
  tG4: [10.95, 6.55], // lower 6V6 grid: .05, 270K
  tG56: [11.6, 6.3], // 56K to ground
  tG3: [12.5, 6.55], // upper 6V6 grid: .05, 220K
  tGV2: [13.95, 6.35], // ground: 12AX7 cathode parts
  tC3: [14.6, 6.3], // .05 to the two-input volume
  t68a: [15.15, 6.3], // 68K from input 1
  t68b: [15.5, 6.3], // 68K from input 2
  tC2: [16.05, 6.3], // .05 to the single-input volume
  tGV1: [16.6, 6.3], // ground: 12AY7 cathode parts
  // bottom row
  bB1: [6.18, 9.4],
  bB2: [7.35, 9.4],
  bB3: [8.55, 9.4],
  bK: [9.45, 9.35], // 6V6 cathodes
  bP2b: [10.95, 9.35], // V2b plate
  bP2a: [12.5, 9.35], // V2a plate
  bK2b: [13.25, 9.35], // V2b cathode
  bK2a: [13.95, 9.35], // V2a cathode
  bP1b: [14.65, 9.35], // V1b plate
  bP1a: [16.1, 9.35], // V1a plate
  bK1: [16.65, 9.35], // V1 cathodes
} as Record<string, [number, number]>;

const jack = (id: string, label: string, x: number, part: string) => ({
  id,
  kind: "generic" as const,
  label,
  x,
  y: 3.45,
  w: 0.3,
  h: 0.6,
  part,
  terminals: {
    tip: [0, 0.4] as [number, number],
    sw: [0, -0.2] as [number, number],
    sleeve: [-0.2, 0.1] as [number, number],
  },
  pinMap: { tip: `${part}.T`, sw: `${part}.SW`, sleeve: `${part}.S` },
});

const layout: Layout = {
  title: "Fender 5D3 layout",
  source: {
    kind: "manufacturer",
    maker: "Fender",
    reference:
      'Fender "Deluxe" Layout, Model 5D3 (Amps1/Fender/Deluxe/5D3 WPTw3.pdf, page 2)',
  },
  notToScale: true,
  chassis: {
    x: 0.55,
    y: 2.3,
    w: 17.45,
    h: 11.0,
    folds: [{ y: 5.4 }, { y: 10.27 }],
    panels: [
      { x: 13.4, y: 5.15, label: "Control panel" },
      { x: 0.7, y: 5.65, label: "Chassis pan" },
      { x: 8.0, y: 12.9, label: "Tube panel" },
    ],
    rearLabel: "Controls & jacks (top of drawing)",
    frontLabel: "Tube sockets (bottom of drawing)",
  },
  boards: [
    {
      id: "MB",
      kind: "eyelet",
      label: "Eyelet board",
      rect: [5.38, 6.0, 12.27, 3.68],
      terminals: MB,
    },
  ],
  fixtures: [
    {
      id: "V5",
      kind: "octal",
      label: "5Y3GT",
      x: 2.4,
      y: 11.95,
      rot: 135,
      part: "V5",
      pinMap: { "2": "V5.F1", "4": "V5.P1", "6": "V5.P2", "8": "V5.F2" },
    },
    {
      id: "V3",
      kind: "octal",
      label: "6V6GT",
      x: 4.55,
      y: 11.95,
      rot: 130,
      part: "V3",
      pinMap: { "3": "V3.P", "4": "V3.G2", "5": "V3.G1", "8": "V3.K" },
    },
    {
      id: "V4",
      kind: "octal",
      label: "6V6GT",
      x: 6.95,
      y: 12.0,
      rot: 130,
      part: "V4",
      pinMap: { "3": "V4.P", "4": "V4.G2", "5": "V4.G1", "8": "V4.K" },
    },
    {
      id: "V2",
      kind: "noval",
      label: "12AX7",
      x: 13.15,
      y: 11.78,
      rot: 55,
      part: "V2a",
      pinMap: {
        "1": "V2a.P",
        "2": "V2a.G",
        "3": "V2a.K",
        "6": "V2b.P",
        "7": "V2b.G",
        "8": "V2b.K",
      },
    },
    {
      id: "V1",
      kind: "noval",
      label: "12AY7",
      x: 16.15,
      y: 11.75,
      rot: 55,
      part: "V1a",
      pinMap: {
        "1": "V1a.P",
        "2": "V1a.G",
        "3": "V1a.K",
        "6": "V1b.P",
        "7": "V1b.G",
        "8": "V1b.K",
      },
    },
    {
      id: "PT",
      kind: "transformer",
      label: "Pwr. trans.",
      shape: "circle",
      x: 3.45,
      y: 7.75,
      w: 0.5,
      part: "PT",
      leads: [
        {
          name: "blk1",
          color: "black",
          label: "black (primary, to fuse)",
          at: [-0.1, -0.27],
        },
        {
          name: "blk2",
          color: "black",
          label: "black (primary, to AC switch)",
          at: [0.08, -0.27],
        },
        {
          name: "grn2",
          color: "green",
          label: "green (6.3V, to pilot)",
          at: [0.22, -0.18],
        },
        {
          name: "grn1",
          color: "green",
          label: "green (6.3V, grounded side)",
          at: [-0.27, 0.05],
        },
        {
          name: "redyel",
          color: "redyellow",
          label: "red/yellow (HV center tap)",
          at: [-0.25, -0.1],
        },
        {
          name: "yel1",
          color: "yellow",
          label: "yellow (5V)",
          at: [-0.2, 0.2],
        },
        { name: "red1", color: "red", label: "red (HV)", at: [-0.08, 0.27] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.05, 0.27] },
        {
          name: "yel2",
          color: "yellow",
          label: "yellow (5V)",
          at: [0.18, 0.22],
        },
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
      x: 4.05,
      y: 9.85,
      w: 0.45,
      part: "OT",
      terminals: { red: [0.1, 0.1], p1: [-0.08, 0.15], p2: [0.15, 0.0] },
      pinMap: { red: "OT.CT", p1: "OT.P1", p2: "OT.P2" },
    },
    {
      id: "OTs",
      kind: "generic",
      label: "Voice coil",
      shape: "circle",
      x: 9.55,
      y: 10.0,
      w: 0.35,
      part: "OT",
      terminals: { hot: [-0.1, 0.12], com: [0.1, 0.12] },
      pinMap: { hot: "OT.S1", com: "OT.S2" },
    },
    {
      id: "J4",
      kind: "generic",
      label: "Spkr. jack",
      x: 9.2,
      y: 11.35,
      w: 0.3,
      h: 0.6,
      part: "J4",
      terminals: { tip: [0, -0.25], sw: [0, 0.2], sleeve: [-0.2, 0.1] },
      pinMap: { tip: "J4.T", sw: "J4.SW", sleeve: "J4.S" },
    },
    {
      id: "J5",
      kind: "generic",
      label: "Ext. spkr.",
      x: 11.0,
      y: 11.35,
      w: 0.3,
      h: 0.6,
      part: "J5",
      terminals: { tip: [0, -0.25], sleeve: [0.2, 0.1] },
      pinMap: { tip: "J5.T", sleeve: "J5.S" },
    },
    {
      id: "SPK",
      kind: "generic",
      label: "Speaker plug",
      shape: "circle",
      x: 9.2,
      y: 12.3,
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
      label: "Tone cont. (1 MEG)",
      shape: "circle",
      x: 8.0,
      y: 3.65,
      w: 1.1,
      part: "VR3",
      terminals: { cw: [-0.5, -0.3], w: [-0.05, -0.45], ccw: [0.35, -0.35] },
      pinMap: { cw: "VR3.cw", w: "VR3.w", ccw: "VR3.ccw" },
    },
    {
      id: "VR2",
      kind: "generic",
      label: "Vol. cont. (1 MEG)",
      shape: "circle",
      x: 10.2,
      y: 3.7,
      w: 1.1,
      part: "VR2",
      terminals: { ccw: [-0.4, -0.35], w: [0, -0.5], cw: [0.35, -0.35] },
      pinMap: { ccw: "VR2.ccw", w: "VR2.w", cw: "VR2.cw" },
    },
    {
      id: "VR1",
      kind: "generic",
      label: "Vol. cont. (1 MEG)",
      shape: "circle",
      x: 12.5,
      y: 3.7,
      w: 1.1,
      part: "VR1",
      terminals: { ccw: [-0.45, -0.35], w: [-0.05, -0.5], cw: [0.35, -0.35] },
      pinMap: { ccw: "VR1.ccw", w: "VR1.w", cw: "VR1.cw" },
    },
    jack("J2", "Input 1", 14.3, "J2"),
    jack("J3", "Input 2", 15.5, "J3"),
    jack("J1", "Input (single)", 16.7, "J1"),
    // mains
    {
      id: "F1",
      kind: "generic",
      label: "2 AMP fuse",
      shape: "circle",
      x: 2.05,
      y: 3.85,
      w: 0.9,
      part: "F1",
      terminals: { a: [-0.45, 0], b: [0.5, 0] },
      pinMap: { a: "F1.1", b: "F1.2" },
    },
    {
      id: "SW1",
      kind: "generic",
      label: "A-C switch",
      x: 3.85,
      y: 3.75,
      w: 0.9,
      h: 1.1,
      part: "SW1",
      terminals: { a: [-0.45, -0.5], b: [0.45, -0.5] },
      pinMap: { a: "SW1.1", b: "SW1.2" },
    },
    {
      id: "PL",
      kind: "generic",
      label: "Pilot lite",
      shape: "circle",
      x: 5.5,
      y: 3.85,
      w: 0.95,
      part: "PL1",
      terminals: { a: [-0.2, 0.45], b: [0.45, 0.15] },
      pinMap: { a: "PL1.1", b: "PL1.2" },
    },
    {
      id: "ACL",
      kind: "generic",
      label: "AC line",
      shape: "circle",
      x: 1.0,
      y: 10.85,
      w: 0.45,
      part: "AC",
      terminals: { a: [0.0, -0.22], b: [0.18, -0.15] },
      pinMap: { a: "AC.N", b: "AC.L" },
      note: "2-prong cord: either side may be either prong.",
    },
    // free solder joints
    { id: "jTAP", kind: "joint", label: "", x: 11.6, y: 7.65, pinMap: {} },
    { id: "jB3a", kind: "joint", label: "", x: 11.65, y: 7.95, pinMap: {} },
    { id: "jG", kind: "joint", label: "", x: 15.35, y: 7.75, pinMap: {} },
    { id: "jB3b", kind: "joint", label: "", x: 15.35, y: 8.05, pinMap: {} },
    // ground points
    {
      id: "GDC",
      kind: "groundlug",
      label: "Ground (.05 cap)",
      x: 0.75,
      y: 2.85,
      pinMap: {},
    },
    {
      id: "GT",
      kind: "groundlug",
      label: "Ground (.005 cap)",
      x: 7.2,
      y: 4.55,
      pinMap: {},
    },
    {
      id: "GPL",
      kind: "groundlug",
      label: "Pilot lamp bracket",
      x: 6.1,
      y: 4.3,
      pinMap: {},
    },
    {
      id: "GPT",
      kind: "groundlug",
      label: "Ground (PT center tap, heater)",
      x: 1.65,
      y: 9.55,
      pinMap: {},
    },
    {
      id: "GB1",
      kind: "groundlug",
      label: "Ground (board)",
      x: 6.18,
      y: 5.2,
      pinMap: {},
    },
    {
      id: "GB2",
      kind: "groundlug",
      label: "Ground (board)",
      x: 9.45,
      y: 5.2,
      pinMap: {},
    },
    {
      id: "GB3",
      kind: "groundlug",
      label: "Ground (board)",
      x: 11.6,
      y: 5.2,
      pinMap: {},
    },
    {
      id: "GB4",
      kind: "groundlug",
      label: "Ground (board)",
      x: 13.95,
      y: 5.2,
      pinMap: {},
    },
    {
      id: "GB5",
      kind: "groundlug",
      label: "Ground (board)",
      x: 16.6,
      y: 5.2,
      pinMap: {},
    },
    {
      id: "GVR2",
      kind: "groundlug",
      label: "Pot case",
      x: 9.95,
      y: 3.6,
      pinMap: {},
    },
    {
      id: "GVR1",
      kind: "groundlug",
      label: "Pot case",
      x: 12.2,
      y: 3.6,
      pinMap: {},
    },
    {
      id: "GJ2",
      kind: "groundlug",
      label: "Ground",
      x: 14.85,
      y: 3.25,
      pinMap: {},
    },
    {
      id: "GJ3",
      kind: "groundlug",
      label: "Ground",
      x: 16.05,
      y: 3.25,
      pinMap: {},
    },
    {
      id: "GJ1",
      kind: "groundlug",
      label: "Ground",
      x: 17.25,
      y: 3.25,
      pinMap: {},
    },
    {
      id: "GV1",
      kind: "groundlug",
      label: "Ground (12AY7 heater)",
      x: 15.6,
      y: 10.6,
      pinMap: {},
    },
    {
      id: "GV2",
      kind: "groundlug",
      label: "Ground (12AX7 heater)",
      x: 12.6,
      y: 10.6,
      pinMap: {},
    },
    {
      id: "GV3",
      kind: "groundlug",
      label: "Ground (6V6 heater)",
      x: 3.55,
      y: 12.6,
      pinMap: {},
    },
    {
      id: "GV4",
      kind: "groundlug",
      label: "Ground (6V6 heater)",
      x: 5.8,
      y: 12.6,
      pinMap: {},
    },
    {
      id: "GSJ",
      kind: "groundlug",
      label: "Ground (speaker jack)",
      x: 9.7,
      y: 11.55,
      pinMap: {},
    },
  ],
  placements: [
    { part: "R16", leads: { "1": "MB.bK", "2": "MB.tGK" } },
    { part: "C10", leads: { "+": "MB.bK", "-": "MB.tGK" } },
    { part: "C11", leads: { "+": "MB.bB1", "-": "MB.tC11" } },
    { part: "C12", leads: { "+": "MB.bB2", "-": "MB.tC12" } },
    { part: "C13", leads: { "+": "MB.bB3", "-": "MB.tC13" } },
    { part: "R17", leads: { "1": "MB.bB1", "2": "MB.bB2" } },
    { part: "R18", leads: { "1": "MB.bB2", "2": "MB.bB3" } },
    // paraphase inverter and output grids
    { part: "C9", leads: { "1": "MB.bP2b", "2": "MB.tG4" } },
    { part: "R14", leads: { "1": "jTAP.j", "2": "MB.tG4" } },
    { part: "R15", leads: { "1": "jTAP.j", "2": "MB.tG56" } },
    { part: "R13", leads: { "1": "MB.tG3", "2": "jTAP.j" } },
    { part: "C7", leads: { "1": "MB.bP2a", "2": "MB.tG3" } },
    { part: "R12", leads: { "1": "jB3a.j", "2": "MB.bP2b" } },
    { part: "R10", leads: { "1": "jB3a.j", "2": "MB.bP2a" } },
    { part: "C8", leads: { "1": "MB.bP2a", "2": "MB.bP2b" } },
    // 12AX7 cathodes
    { part: "R11", leads: { "1": "MB.bK2b", "2": "MB.tGV2" } },
    { part: "R9", leads: { "1": "MB.bK2a", "2": "MB.tGV2" } },
    { part: "C6", leads: { "+": "MB.bK2a", "-": "MB.tGV2" } },
    // V1
    { part: "C3", leads: { "1": "MB.bP1b", "2": "MB.tC3" } },
    { part: "R3", leads: { "1": "MB.t68a", "2": "jG.j" } },
    { part: "R5", leads: { "1": "MB.t68b", "2": "jG.j" } },
    { part: "R8", leads: { "1": "jB3b.j", "2": "MB.bP1b" } },
    { part: "R7", leads: { "1": "jB3b.j", "2": "MB.bP1a" } },
    { part: "C2", leads: { "1": "MB.bP1a", "2": "MB.tC2" } },
    { part: "R6", leads: { "1": "MB.bK1", "2": "MB.tGV1" } },
    { part: "C1", leads: { "+": "MB.bK1", "-": "MB.tGV1" } },
    // off-board parts
    { part: "R1", leads: { "1": "J1.tip", "2": "GJ1.g" } },
    { part: "R2", leads: { "1": "J2.tip", "2": "GJ2.g" } },
    { part: "R4", leads: { "1": "J3.tip", "2": "GJ3.g" } },
    { part: "C4", leads: { "2": "VR2.w", "1": "VR3.ccw" } },
    { part: "C5", leads: { "2": "VR3.cw", "1": "GT.g" } },
    { part: "C14", leads: { "1": "F1.b", "2": "GDC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "F1.a", "black"),
    lw("ACL.b", "SW1.a", "black", { via: [[2.1, 5.5]] }),
    lw("F1.b", "PT.blk1", "black"),
    lw("SW1.b", "PT.blk2", "black", { via: [[4.5, 4.6]] }),
    // heaters
    lw("PT.grn1", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PT.grn2", "PL.a", "green"),
    lw("PL.b", "GPL.g", "bare", {
      note: "Pilot lamp's other side is its grounded bracket (not drawn).",
    }),
    lw("PL.a", "V3.7", "green", { via: [[4.75, 9.6]] }),
    lw("V3.7", "V4.7", "green"),
    lw("V4.7", "V2.4", "green", { via: [[9.5, 13.0]] }),
    lw("V2.4", "V2.5", "bare"),
    lw("V2.4", "V1.4", "green", { via: [[14.8, 12.65]] }),
    lw("V1.4", "V1.5", "bare"),
    lw("V3.2", "GV3.g", "bare"),
    lw("V4.2", "GV4.g", "bare"),
    lw("V2.9", "GV2.g", "bare"),
    lw("V1.9", "GV1.g", "bare"),
    // rectifier and B+
    lw("PT.red1", "V5.6", "red"),
    lw("PT.red2", "V5.4", "red"),
    lw("PT.yel1", "V5.2", "yellow"),
    lw("PT.yel2", "V5.8", "yellow", {
      via: [
        [3.3, 11.4],
        [3.3, 12.2],
      ],
    }),
    lw("V5.8", "OTp.red", "red", {
      note: "B+ from the 5Y3 filament (pin 8) to the OT center tap.",
    }),
    lw("V5.8", "MB.bB1", "red", { via: [[5.6, 9.6]] }),
    // board ground bus and B+3 run (dashed on the drawing)
    lw("MB.tC11", "MB.tC12", "bare", { note: UNDER }),
    lw("MB.tC13", "MB.tGK", "bare", { note: UNDER }),
    lw("MB.tC11", "GB1.g", "bare"),
    lw("MB.tGK", "GB2.g", "bare"),
    lw("MB.tG56", "GB3.g", "bare"),
    lw("MB.tGV2", "GB4.g", "bare"),
    lw("MB.tGV1", "GB5.g", "bare"),
    lw("MB.bB3", "jB3a.j", "red", { via: [[10.2, 8.7]], note: UNDER }),
    lw("jB3a.j", "jB3b.j", "red", { via: [[13.2, 8.3]], note: UNDER }),
    // output stage
    lw("OTp.p1", "V3.3", "yellow", {
      via: [[3.5, 11.0]],
      note: "The drawing labels this OT lead YELLOW.",
    }),
    lw("OTp.p2", "V4.3", "green", {
      note: "The drawing labels this OT lead GREEN.",
    }),
    lw("V3.4", "V4.4", "black"),
    lw("V4.4", "MB.bB2", "black", { via: [[7.2, 10.6]] }),
    lw("V3.8", "V4.8", "black"),
    lw("V4.8", "MB.bK", "black", { via: [[8.3, 10.6]] }),
    lw("V3.5", "MB.tG3", "black", {
      via: [[5.45, 8.85]],
      note: "Passes up through the board at its left edge, then under the board.",
    }),
    lw("V4.5", "MB.tG4", "black", {
      via: [[5.5, 9.1]],
      note: "Passes up through the board at its left edge, then under the board.",
    }),
    lw("OTs.hot", "J4.tip", "black"),
    lw("OTs.com", "J4.sleeve", "black", {
      via: [[8.85, 10.6]],
      note: "OT secondary return: not drawn on the layout.",
    }),
    lw("J4.tip", "J5.tip", "black", { via: [[10.1, 10.85]] }),
    lw("J4.sw", "GSJ.g", "bare"),
    lw("J4.sleeve", "GSJ.g", "bare", { note: SLEEVE }),
    lw("J5.sleeve", "GSJ.g", "bare", { note: SLEEVE }),
    lw("SPK.plus", "J4.tip", "black", {
      via: [[8.95, 11.8]],
      note: "Speaker plug tip.",
    }),
    lw("SPK.minus", "J4.sleeve", "black", { note: "Speaker plug sleeve." }),
    // 12AX7
    lw("V2.1", "MB.bP2a", "black"),
    lw("V2.3", "MB.bK2a", "black"),
    lw("V2.6", "MB.bP2b", "black"),
    lw("V2.7", "jTAP.j", "black", {
      via: [[10.15, 9.25]],
      note: "From the divider tap, under the board, through the board to the socket.",
    }),
    lw("V2.8", "MB.bK2b", "black"),
    // 12AY7
    lw("V1.6", "MB.bP1b", "black"),
    lw("V1.1", "MB.bP1a", "black"),
    lw("V1.3", "MB.bK1", "black"),
    lw("V1.3", "V1.8", "bare"),
    lw("jG.j", "V1.7", "black", {
      via: [[16.4, 9.25]],
      note: "Under the board, then through the oval grommet to the socket.",
    }),
    // controls
    lw("MB.tC3", "VR2.w", "black", { via: [[11.6, 4.4]] }),
    lw("MB.tC2", "VR1.w", "black", { via: [[13.3, 4.3]] }),
    lw("VR2.ccw", "GVR2.g", "bare"),
    lw("VR1.ccw", "GVR1.g", "bare"),
    lw("VR3.w", "VR2.cw", "black", {
      via: [
        [9.3, 2.75],
        [10.6, 2.9],
      ],
    }),
    lw("VR2.cw", "VR1.cw", "black", { via: [[11.8, 2.8]] }),
    lw("VR1.cw", "V2.2", "black", {
      via: [
        [13.15, 6.45],
        [14.3, 9.2],
        [14.1, 12.3],
      ],
      note: "Through the board (circles), under it, to the 12AX7 grid.",
    }),
    // inputs
    lw("J2.tip", "MB.t68a", "black"),
    lw("J3.tip", "MB.t68b", "black"),
    lw("J1.tip", "V1.2", "black", {
      via: [
        [16.4, 6.45],
        [16.4, 9.25],
      ],
      note: "Straight to the grid: through the board, under it and through the oval grommet.",
    }),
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
      text: "Factory drawing: not to scale. Wire routes simplified; dashed runs on the original go under the board. Wire colors are only named on the drawing for the transformer and OT leads. The three 1 MEG input resistors are on the schematic but not on the layout drawing: shown here across each jack.",
    },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-deluxe-5d3",
  name: "Deluxe 5D3",
  maker: "Fender",
  family: "Deluxe",
  code: "5D3",
  years: "1954–1955",
  era: "Wide-panel tweed",
  summary:
    "The last wide-panel tweed Deluxe: three inputs on two channels, two volumes and a tone, a 12AY7 and 12AX7 preamp with a paraphase inverter, and two cathode-biased 6V6s with no negative feedback. Simpler and a little warmer-voiced than the 5E3 that replaced it.",
  verification: "draft",
  verificationNote:
    "Transcribed from Fender's original 5D3 schematic and layout. The three 1 MEG input resistors appear on the schematic but not on the layout drawing. Which V1 half serves which channel (two-input channel = pins 6-8) was traced through crossing wires on the layout: verify. Wire colors other than the PT/OT leads aren't given (drawn black here). Fender doesn't mark resistor wattages: the ratings shown are recommendations. Check every value against the source before ordering parts.",
  sources: [
    {
      file: "Amps1/Fender/Deluxe/5D3 WPTw3.pdf",
      pages: "1",
      contains: ["schematic"],
    },
    {
      file: "Amps1/Fender/Deluxe/5D3 WPTw3.pdf",
      pages: "2",
      contains: ["layout"],
    },
  ],
  specs: {
    power: "≈ 15W",
    preamp: "1 × 12AY7, 1 × 12AX7",
    powerTubes: "2 × 6V6GT (push-pull, cathode biased)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume (×2), Tone",
    speaker: '12" (original), 8Ω; extra 8Ω speaker jack',
    difficulty: 2,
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
        title: "Interactive volume wiring",
        body: "Each channel's signal goes into its volume pot's wiper; the two outer lugs are joined and feed the 12AX7 grid together with the tone pot's wiper, so the volumes interact. Wire it like the drawing.",
      },
      {
        title: "Paraphase inverter",
        body: "The second 12AX7 triode gets its signal from the tap between the 220K and 270K grid resistors (with the 56K to ground). Use the exact values: they set the balance between the two 6V6s.",
      },
    ],
    finalNotes:
      "There is no negative feedback loop on the 5D3. The speaker jack shorts the OT secondary when nothing is plugged in; still, never run it without a load.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 250,
    sharedCathodeResistor: true,
  }),
  mods: [
    {
      title: "Grounded cord, no death cap",
      body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .05µF line-to-chassis cap (C14). This is a safety upgrade, not a tone mod: do it on every build.",
    },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 3,
    noval: 2,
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
