/**
 * Fender Deluxe 5E3 — transcribed from the original Fender schematic (page 1) and
 * layout drawing (page 2) of Amps1/Fender/Deluxe/5E3 NPTw1.pdf.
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
  /* ---- Bright (instrument) channel inputs: top pair on the schematic ---- */
  p("jacksw", "J1", 60, 140, 0, {
    ref: "J1",
    value: "In 1",
    role: "Bright channel input 1 (high gain). Its switch contact grounds this input's tip when nothing is plugged in.",
  }),
  p("jacksw", "J2", 60, 260, 0, {
    ref: "J2",
    value: "In 2",
    role: "Bright channel input 2 (lower gain). With nothing plugged in, its switch joins it to input 1's tip.",
  }),
  gnd("G1", 100, 120),
  gnd("G2", 100, 180),
  gnd("G3", 100, 300),
  jn("JT1", 120, 140),
  jn("JT2", 150, 140),
  p("resistor", "R1", 150, 190, 90, {
    ref: "R1",
    value: "1 MEG",
    rating: "1/2W",
    role: "Input 1 grid-leak to ground (bright channel).",
  }),
  gnd("G4", 150, 240),
  p("resistor", "R2", 210, 140, 0, {
    ref: "R2",
    value: "68K",
    rating: "1/2W",
    role: "Input 1 mixing/grid-stopper resistor (bright channel).",
  }),
  p("resistor", "R3", 210, 260, 0, {
    ref: "R3",
    value: "68K",
    rating: "1/2W",
    role: "Input 2 mixing/grid-stopper resistor (bright channel).",
  }),
  jn("JG1", 270, 190),
  p("triode", "V1b", 340, 190, 0, {
    ref: "V1b",
    value: "12AY7",
    role: "Bright channel first gain stage (shares its cathode resistor with V1a).",
    pinNums: { P: "6", G: "7", K: "8" },
  }),
  nl("NK1a", 340, 260, 90, "V1 K"),
  p("resistor", "R8", 340, 80, 90, {
    ref: "R8",
    value: "100K",
    rating: "1/2W",
    role: "V1b plate load.",
  }),
  nl("NB3a", 340, 30, 270, "B+3"),
  jn("JP1", 340, 130),
  p("capacitor", "C2", 450, 130, 0, {
    ref: "C2",
    value: ".1µF",
    rating: "400V",
    role: "Coupling cap from V1b to the bright volume's wiper.",
  }),
  jn("JV1", 520, 130),

  /* ---- Normal (microphone) channel inputs: bottom pair ---- */
  p("jacksw", "J3", 60, 440, 0, {
    ref: "J3",
    value: "In 1",
    role: "Normal channel input 1 (high gain). Its switch contact grounds this input's tip when nothing is plugged in.",
  }),
  p("jacksw", "J4", 60, 560, 0, {
    ref: "J4",
    value: "In 2",
    role: "Normal channel input 2 (lower gain). With nothing plugged in, its switch joins it to input 1's tip.",
  }),
  gnd("G5", 100, 420),
  gnd("G6", 100, 480),
  gnd("G7", 100, 600),
  jn("JT3", 120, 440),
  jn("JT4", 150, 440),
  p("resistor", "R4", 150, 490, 90, {
    ref: "R4",
    value: "1 MEG",
    rating: "1/2W",
    role: "Input 1 grid-leak to ground (normal channel).",
  }),
  gnd("G8", 150, 540),
  p("resistor", "R5", 210, 440, 0, {
    ref: "R5",
    value: "68K",
    rating: "1/2W",
    role: "Input 1 mixing/grid-stopper resistor (normal channel).",
  }),
  p("resistor", "R6", 210, 560, 0, {
    ref: "R6",
    value: "68K",
    rating: "1/2W",
    role: "Input 2 mixing/grid-stopper resistor (normal channel).",
  }),
  jn("JG2", 270, 490),
  p("triode", "V1a", 340, 490, 0, {
    ref: "V1a",
    value: "12AY7",
    role: "Normal channel first gain stage.",
    pinNums: { P: "1", G: "2", K: "3" },
  }),
  jn("JK1", 340, 560),
  p("resistor", "R7", 340, 610, 90, {
    ref: "R7",
    value: "820",
    rating: "1/2W",
    role: "Shared cathode resistor for both halves of V1.",
  }),
  gnd("G9", 340, 660),
  jn("JK1b", 400, 560),
  p("ecap", "C1", 400, 610, 90, {
    ref: "C1",
    value: "25µF",
    rating: "25V",
    role: "V1 cathode bypass (printed 25-25).",
  }),
  gnd("G10", 400, 660),
  nl("NK1b", 440, 560, 0, "V1 K"),
  p("resistor", "R9", 340, 380, 90, {
    ref: "R9",
    value: "100K",
    rating: "1/2W",
    role: "V1a plate load.",
  }),
  nl("NB3b", 340, 330, 270, "B+3"),
  jn("JP2", 340, 420),
  p("capacitor", "C3", 450, 420, 0, {
    ref: "C3",
    value: ".1µF",
    rating: "400V",
    role: "Coupling cap from V1a to the normal volume's wiper.",
  }),
  jn("JV2", 520, 420),

  /* ---- Volumes and tone ---- */
  p("pot", "VR1", 640, 130, 270, {
    ref: "VR1",
    value: "1 MEG",
    role: "Bright channel volume. Signal enters on the wiper; the outer lug is the mixed output (the 5E3's interactive volume wiring).",
  }),
  gnd("G11", 610, 90),
  p("capacitor", "C4", 520, 190, 90, {
    ref: "C4",
    value: ".0005µF",
    rating: "mica",
    role: "Treble cap from the bright volume's wiper to the tone control.",
  }),
  p("pot", "VR3", 580, 270, 90, {
    ref: "VR3",
    value: "1 MEG",
    role: "Tone control: its wiper feeds the V2a grid; one end via .0005 to the bright channel, the other via .005 to ground.",
  }),
  p("capacitor", "C5", 580, 340, 90, {
    ref: "C5",
    value: ".005µF",
    rating: "600V",
    role: "Tone control cap to ground.",
  }),
  gnd("G12", 580, 390),
  p("pot", "VR2", 640, 420, 270, {
    ref: "VR2",
    value: "1 MEG",
    role: "Normal channel volume, wired like the bright volume: wiper in, outer lug to the mixed output.",
  }),
  gnd("G13", 610, 390),
  jn("JM", 700, 270),

  /* ---- V2a: second gain stage ---- */
  p("triode", "V2a", 790, 270, 0, {
    ref: "V2a",
    value: "12AX7",
    role: "Second gain stage, fed by both channels.",
    pinNums: { P: "1", G: "2", K: "3" },
  }),
  jn("JK2", 790, 340),
  p("resistor", "R10", 790, 380, 90, {
    ref: "R10",
    value: "1500",
    rating: "1/2W",
    role: "V2a cathode resistor.",
  }),
  gnd("G14", 790, 430),
  p("ecap", "C6", 840, 380, 90, {
    ref: "C6",
    value: "25µF",
    rating: "25V",
    role: "V2a cathode bypass (printed 25-25).",
  }),
  gnd("G15", 840, 430),
  p("resistor", "R11", 790, 160, 90, {
    ref: "R11",
    value: "100K",
    rating: "1/2W",
    role: "V2a plate load.",
  }),
  nl("NB3c", 790, 110, 270, "B+3"),
  jn("JP3", 790, 200),
  p("capacitor", "C7", 870, 200, 0, {
    ref: "C7",
    value: ".02µF",
    rating: "600V",
    role: "Coupling cap to the phase inverter grid (value not printed on the schematic; read from the layout).",
  }),
  jn("JG3", 930, 200),

  /* ---- V2b: cathodyne phase inverter ---- */
  p("triode", "V2b", 1000, 200, 0, {
    ref: "V2b",
    value: "12AX7",
    role: "Split-load (cathodyne) phase inverter: equal and opposite signals at plate and cathode.",
    pinNums: { P: "6", G: "7", K: "8" },
  }),
  p("resistor", "R12", 930, 260, 90, {
    ref: "R12",
    value: "1 MEG",
    rating: "1/2W",
    role: "Phase inverter grid resistor, returned to the cathode tap.",
  }),
  jn("JK3", 1000, 260),
  p("resistor", "R13", 1000, 300, 90, {
    ref: "R13",
    value: "1500",
    rating: "1/2W",
    role: "Phase inverter bias resistor.",
  }),
  jn("JTL", 1000, 350),
  p("resistor", "R14", 1000, 390, 90, {
    ref: "R14",
    value: "56K",
    rating: "1W",
    role: "Phase inverter cathode load.",
  }),
  gnd("G16", 1000, 440),
  p("resistor", "R15", 1000, 90, 90, {
    ref: "R15",
    value: "56K",
    rating: "1W",
    role: "Phase inverter plate load.",
  }),
  nl("NB3d", 1000, 40, 270, "B+3"),
  jn("JP4", 1000, 130),
  p("capacitor", "C8", 1080, 130, 0, {
    ref: "C8",
    value: ".1µF",
    rating: "400V",
    role: "Coupling cap from the inverter plate to V3.",
  }),
  jn("JG4", 1140, 130),
  p("capacitor", "C9", 1080, 300, 0, {
    ref: "C9",
    value: ".1µF",
    rating: "200V",
    role: "Coupling cap from the inverter cathode to V4 (printed .1-200).",
  }),
  jn("JG5", 1140, 300),
  p("resistor", "R16", 1140, 170, 90, {
    ref: "R16",
    value: "220K",
    rating: "1/2W",
    role: "V3 grid-leak resistor.",
  }),
  jn("JGR", 1140, 220),
  gnd("G17", 1100, 220),
  p("resistor", "R17", 1140, 260, 90, {
    ref: "R17",
    value: "220K",
    rating: "1/2W",
    role: "V4 grid-leak resistor.",
  }),
  p("resistor", "R18", 1200, 130, 0, {
    ref: "R18",
    value: "1500",
    rating: "1/2W",
    role: "V3 grid stopper (mounted on the socket, pin 6 to pin 5).",
  }),
  p("resistor", "R19", 1200, 300, 0, {
    ref: "R19",
    value: "1500",
    rating: "1/2W",
    role: "V4 grid stopper (mounted on the socket, pin 6 to pin 5).",
  }),

  /* ---- Power stage ---- */
  p("pentode", "V3", 1290, 130, 0, {
    ref: "V3",
    value: "6V6GT",
    role: "Push-pull output tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
  }),
  p("pentode", "V4", 1290, 300, 0, {
    ref: "V4",
    value: "6V6GT",
    role: "Push-pull output tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
  }),
  nl("NG2a", 1360, 120, 0, "B+2"),
  nl("NG2b", 1360, 290, 0, "B+2"),
  nl("NKa", 1290, 190, 90, "6V6 K"),
  nl("NKb", 1290, 360, 90, "6V6 K"),
  p("resistor", "R20", 1200, 420, 90, {
    ref: "R20",
    value: "250",
    rating: "5W",
    role: "Shared cathode (bias) resistor for both 6V6s (printed 250-5W).",
  }),
  p("ecap", "C10", 1250, 420, 90, {
    ref: "C10",
    value: "25µF",
    rating: "25V",
    role: "Cathode bypass for the 6V6s (printed 25-25).",
  }),
  jn("JKC", 1200, 380),
  jn("JKC2", 1250, 380),
  nl("NKc", 1200, 360, 270, "6V6 K"),
  gnd("G18", 1200, 470),
  gnd("G19", 1250, 470),
  p("xfmr", "OT", 1520, 220, 0, {
    ref: "OT",
    value: "Deluxe OT",
    rating: "push-pull",
    role: "Push-pull output transformer, 8Ω secondary.",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "8Ω" },
    ],
  }),
  nl("NB1a", 1430, 220, 180, "B+1"),
  jn("JS1", 1660, 210),
  jn("JS2", 1740, 210),
  gnd("G20", 1590, 250),
  p("jacksw", "J5", 1660, 250, 270, {
    ref: "J5",
    value: "Spkr",
    role: "Speaker jack. Its switch shorts the OT secondary to ground when no speaker is plugged in.",
  }),
  gnd("G21", 1620, 250),
  gnd("G22", 1700, 250),
  p("jack", "J6", 1740, 250, 270, {
    ref: "J6",
    value: "Extra",
    role: "Extra 8Ω speaker jack, in parallel with the speaker jack.",
  }),
  gnd("G23", 1780, 250),
  p("speaker", "SPK", 1840, 230, 0, {
    ref: "SPK",
    value: "Speaker",
    role: 'Original: 12" speaker on a plug into the speaker jack.',
  }),
  gnd("G24", 1810, 270),

  /* ---- Mains ---- */
  p("block", "AC", 80, 800, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  jn("JL", 200, 760),
  jn("JN", 240, 840),
  p("spdt", "SW2", 310, 800, 180, {
    ref: "SW2",
    value: "Ground switch",
    role: "Ground switch: connects the .05 cap to one side of the mains or the other (to reduce hum). Omit with a grounded cord.",
  }),
  p("capacitor", "C14", 390, 800, 0, {
    ref: "C14",
    value: ".05µF",
    rating: "600V",
    role: 'Line-to-chassis "death cap" on the ground switch. It can put mains voltage on the chassis: leave it (and the ground switch) out of a modern build with a grounded cord.',
  }),
  gnd("G25", 440, 820),
  p("switch", "SW1", 500, 760, 0, {
    ref: "SW1",
    value: "AC switch",
    role: "Power switch.",
  }),
  p("fuse", "F1", 500, 840, 0, {
    ref: "F1",
    value: "2 AMP",
    role: "Mains fuse.",
  }),

  /* ---- Power transformer, rectifier ---- */
  p("xfmr", "PT", 680, 820, 0, {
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
  gnd("G26", 750, 820),
  p("rectifier", "V5", 880, 780, 180, {
    ref: "V5",
    value: "5Y3GT",
    role: "Full-wave rectifier; B+ is taken from the filament (pin 8).",
    pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" },
  }),
  gnd("G27", 760, 870),
  p("lamp", "PL1", 800, 930, 90, {
    ref: "PL1",
    value: "Pilot lite",
    role: "Pilot light on the 6.3V heater line.",
  }),
  gnd("G28", 800, 980),

  /* ---- Filter string ---- */
  jn("JB1", 980, 640),
  nl("NB1b", 980, 610, 270, "B+1"),
  p("ecap", "C11", 980, 690, 90, {
    ref: "C11",
    value: "16µF",
    rating: "450V",
    role: "First filter cap (B+1: OT center tap).",
  }),
  gnd("G29", 980, 740),
  p("resistor", "R21", 1050, 640, 0, {
    ref: "R21",
    value: "5000",
    rating: "5W",
    role: "Dropping resistor to the screen supply (B+2). Fender doesn't mark a wattage; use 5W.",
  }),
  jn("JB2", 1110, 640),
  nl("NB2a", 1110, 610, 270, "B+2"),
  p("ecap", "C12", 1110, 690, 90, {
    ref: "C12",
    value: "16µF",
    rating: "450V",
    role: "Screen supply filter cap (B+2).",
  }),
  gnd("G30", 1110, 740),
  p("resistor", "R22", 1180, 640, 0, {
    ref: "R22",
    value: "22K",
    rating: "1W",
    role: "Dropping resistor to the preamp supply (B+3).",
  }),
  jn("JB3", 1240, 640),
  nl("NB3e", 1240, 610, 270, "B+3"),
  p("ecap", "C13", 1240, 690, 90, {
    ref: "C13",
    value: "16µF",
    rating: "450V",
    role: "Preamp supply filter cap (B+3).",
  }),
  gnd("G31", 1240, 740),
];

wn = 0;
const wires: Wire[] = [
  // bright inputs
  w("J1.T", "JT1.j"),
  w("JT1.j", "JT2.j"),
  w("JT2.j", "R2.1", { via: [[180, 140]] }),
  w("JT2.j", "R1.1"),
  w("R1.2", "G4.g"),
  w("J1.SW", "G1.g"),
  w("J1.S", "G2.g"),
  w("J2.SW", "JT1.j", { via: [[120, 240]] }),
  w("J2.T", "R3.1"),
  w("J2.S", "G3.g"),
  w("R2.2", "JG1.j"),
  w("R3.2", "JG1.j"),
  w("JG1.j", "V1b.G"),
  // V1b
  w("V1b.K", "NK1a.n"),
  w("V1b.P", "JP1.j"),
  w("JP1.j", "R8.2"),
  w("R8.1", "NB3a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "JV1.j"),
  // normal inputs
  w("J3.T", "JT3.j"),
  w("JT3.j", "JT4.j"),
  w("JT4.j", "R5.1"),
  w("JT4.j", "R4.1"),
  w("R4.2", "G8.g"),
  w("J3.SW", "G5.g"),
  w("J3.S", "G6.g"),
  w("J4.SW", "JT3.j", { via: [[120, 540]] }),
  w("J4.T", "R6.1"),
  w("J4.S", "G7.g"),
  w("R5.2", "JG2.j"),
  w("R6.2", "JG2.j"),
  w("JG2.j", "V1a.G"),
  // V1a + shared cathode
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R7.1"),
  w("R7.2", "G9.g"),
  w("JK1.j", "JK1b.j"),
  w("JK1b.j", "C1.+"),
  w("C1.-", "G10.g"),
  w("JK1b.j", "NK1b.n"),
  w("V1a.P", "JP2.j"),
  w("JP2.j", "R9.2"),
  w("R9.1", "NB3b.n"),
  w("JP2.j", "C3.1"),
  w("C3.2", "JV2.j"),
  // volumes and tone
  w("JV1.j", "VR1.w"),
  w("VR1.ccw", "G11.g", {
    via: [
      [640, 80],
      [610, 80],
    ],
  }),
  w("JV1.j", "C4.1"),
  w("C4.2", "VR3.cw", { route: "vh" }),
  w("VR3.ccw", "C5.1"),
  w("C5.2", "G12.g"),
  w("VR3.w", "JM.j"),
  w("VR1.cw", "JM.j", {
    via: [
      [640, 180],
      [700, 180],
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
      [700, 470],
    ],
  }),
  w("JM.j", "V2a.G"),
  // V2a
  w("V2a.K", "JK2.j"),
  w("JK2.j", "R10.1"),
  w("R10.2", "G14.g"),
  w("JK2.j", "C6.+", { via: [[840, 340]] }),
  w("C6.-", "G15.g"),
  w("V2a.P", "JP3.j"),
  w("JP3.j", "R11.2"),
  w("R11.1", "NB3c.n"),
  w("JP3.j", "C7.1"),
  w("C7.2", "JG3.j"),
  // phase inverter
  w("JG3.j", "V2b.G"),
  w("JG3.j", "R12.1"),
  w("R12.2", "JTL.j", { route: "vh" }),
  w("V2b.K", "JK3.j"),
  w("JK3.j", "R13.1"),
  w("R13.2", "JTL.j"),
  w("JTL.j", "R14.1"),
  w("R14.2", "G16.g"),
  w("V2b.P", "JP4.j"),
  w("JP4.j", "R15.2"),
  w("R15.1", "NB3d.n"),
  w("JP4.j", "C8.1"),
  w("C8.2", "JG4.j"),
  w("JK3.j", "C9.1", { via: [[1050, 260]] }),
  w("C9.2", "JG5.j"),
  // output grids
  w("JG4.j", "R16.1"),
  w("R16.2", "JGR.j"),
  w("JGR.j", "R17.1"),
  w("R17.2", "JG5.j"),
  w("JGR.j", "G17.g"),
  w("JG4.j", "R18.1"),
  w("R18.2", "V3.G1"),
  w("JG5.j", "R19.1"),
  w("R19.2", "V4.G1"),
  // output stage
  w("V3.G2", "NG2a.n"),
  w("V4.G2", "NG2b.n"),
  w("V3.K", "NKa.n"),
  w("V4.K", "NKb.n"),
  w("NKc.n", "JKC.j"),
  w("JKC.j", "R20.1"),
  w("JKC.j", "JKC2.j"),
  w("JKC2.j", "C10.+"),
  w("R20.2", "G18.g"),
  w("C10.-", "G19.g"),
  w("V3.P", "OT.P1", {
    via: [
      [1290, 60],
      [1440, 60],
      [1440, 200],
    ],
  }),
  w("V4.P", "OT.P2", {
    via: [
      [1290, 250],
      [1440, 250],
      [1440, 240],
    ],
  }),
  w("OT.CT", "NB1a.n"),
  w("OT.S1", "JS1.j"),
  w("JS1.j", "J5.T"),
  w("JS1.j", "JS2.j"),
  w("JS2.j", "J6.T"),
  w("JS2.j", "SPK.+"),
  w("OT.S2", "G20.g", { via: [[1590, 230]] }),
  w("J5.SW", "G21.g", { via: [[1620, 220]] }),
  w("J5.S", "G22.g", { via: [[1700, 220]] }),
  w("J6.S", "G23.g", { via: [[1780, 220]] }),
  w("SPK.-", "G24.g"),
  // mains
  w("AC.L", "JL.j"),
  w("AC.N", "JN.j"),
  w("JL.j", "SW2.B", { via: [[280, 760]] }),
  w("JN.j", "SW2.A", { via: [[280, 840]] }),
  w("SW2.C", "C14.1"),
  w("C14.2", "G25.g", { via: [[440, 800]] }),
  w("JL.j", "SW1.1"),
  w("JN.j", "F1.1"),
  w("SW1.2", "PT.P1", {
    via: [
      [600, 760],
      [600, 810],
    ],
  }),
  w("F1.2", "PT.P2", {
    via: [
      [600, 840],
      [600, 830],
    ],
  }),
  // rectifier
  w("PT.F1", "V5.F1", { via: [[890, 750]] }),
  w("PT.F2", "V5.F2", {
    via: [
      [760, 770],
      [760, 720],
      [870, 720],
    ],
  }),
  w("PT.HV1", "V5.P2", { via: [[860, 800]] }),
  w("PT.HV2", "V5.P1", { via: [[900, 840]] }),
  w("PT.HVCT", "G26.g"),
  w("V5.F2", "JB1.j", { via: [[870, 640]] }),
  // heaters
  w("PT.H1", "G27.g", { via: [[760, 870]] }),
  w("PT.H2", "PL1.1", { via: [[800, 890]] }),
  w("PL1.2", "G28.g"),
  // filter string
  w("JB1.j", "NB1b.n"),
  w("JB1.j", "C11.+"),
  w("C11.-", "G29.g"),
  w("JB1.j", "R21.1"),
  w("R21.2", "JB2.j"),
  w("JB2.j", "NB2a.n"),
  w("JB2.j", "C12.+"),
  w("C12.-", "G30.g"),
  w("JB2.j", "R22.1"),
  w("R22.2", "JB3.j"),
  w("JB3.j", "NB3e.n"),
  w("JB3.j", "C13.+"),
  w("C13.-", "G31.g"),
];

const schematic: Schematic = {
  title: "Fender Deluxe 5E3",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 1000,
      y: 860,
      width: 560,
      text: "6.3V winding (PT H2) feeds all heaters and the pilot light; H1 is grounded. V1 (12AY7) and V2 (12AX7): pins 4+5 tied to H2, pin 9 to ground. V3, V4 (6V6GT): pin 7 to H2, pin 2 to ground.",
    },
    {
      id: "a2",
      x: 40,
      y: 0,
      width: 640,
      text: 'No voltages are given on this Fender document. Shared-cathode V1 and both 6V6 cathodes are joined through the "V1 K" and "6V6 K" labels.',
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

/** Main board: eyelets measured off the drawing (page inches). */
const MB = {
  // top row (y ≈ 5.6–5.8)
  tG1: [7.42, 5.77], // ground: 250Ω, 25µF (6V6 cathode)
  tC11: [8.35, 5.73], // first 16µF (ground end)
  tC12: [9.55, 5.73], // second 16µF (ground end)
  tC13: [10.6, 5.73], // third 16µF (ground end), PI 56K tail
  tG4: [12.3, 5.73], // V4 grid node: .1-200, 220K
  tG3: [13.75, 5.73], // V3 grid node: .1-400, 220K
  tPG: [14.75, 5.7], // PI grid: .02
  tG5: [16.05, 5.6], // ground: V2a 1500 + 25µF
  tVR1: [16.8, 5.6], // .1 to bright volume
  t68a: [17.25, 5.55], // 68K from bright input 2
  t68b: [17.6, 5.55], // 68K from bright input 1
  tVR2: [18.15, 5.6], // .1 to normal volume
  t68c: [18.75, 5.55], // 68K from normal input 2
  t68d: [19.05, 5.55], // 68K from normal input 1
  tG6: [19.75, 5.55], // ground: V1 820 + 25µF
  // bottom row (y ≈ 8.85–8.95)
  bK: [7.5, 8.95], // 6V6 cathodes
  bB1: [8.45, 8.95], // B+1
  bB2: [9.55, 8.95], // B+2 (screens)
  bB3: [10.7, 8.95], // B+3 (preamp)
  bPG: [11.45, 8.95], // PI grid (1 MEG)
  bPK: [12.4, 8.9], // PI cathode
  bPP: [13.6, 8.95], // PI plate
  bP2a: [14.75, 8.95], // V2a plate
  bK2a: [15.95, 8.9], // V2a cathode
  bP1b: [16.85, 8.9], // V1b plate (bright)
  bP1a: [18.25, 8.9], // V1a plate (normal)
  bK1: [19.75, 8.85], // V1 cathodes
} as Record<string, [number, number]>;

const layout: Layout = {
  title: "Fender 5E3 layout",
  source: {
    kind: "manufacturer",
    maker: "Fender",
    reference:
      'Fender "Deluxe" Layout, Model 5E3 (Amps1/Fender/Deluxe/5E3 NPTw1.pdf, page 2)',
  },
  notToScale: true,
  chassis: {
    x: 0.45,
    y: 1.7,
    w: 20.15,
    h: 11.15,
    folds: [{ y: 4.95 }, { y: 9.7 }],
    panels: [
      { x: 12.6, y: 4.7, label: "Control panel" },
      { x: 0.7, y: 5.15, label: "Chassis pan" },
      { x: 12.4, y: 12.6, label: "Tube panel" },
    ],
    rearLabel: "Controls & jacks (top of drawing)",
    frontLabel: "Tube sockets (bottom of drawing)",
  },
  boards: [
    {
      id: "MB",
      kind: "eyelet",
      label: "Eyelet board",
      rect: [6.25, 5.5, 14.2, 3.65],
      terminals: MB,
    },
  ],
  fixtures: [
    // sockets, bottom view (pin 1 at about 5 o'clock on the octals, 3 o'clock on the novals)
    {
      id: "V5",
      kind: "octal",
      label: "5Y3GT",
      x: 2.37,
      y: 11.35,
      rot: 135,
      part: "V5",
      pinMap: { "2": "V5.F1", "4": "V5.P1", "6": "V5.P2", "8": "V5.F2" },
    },
    {
      id: "V3",
      kind: "octal",
      label: "6V6GT",
      x: 4.97,
      y: 11.3,
      rot: 130,
      part: "V3",
      pinMap: { "3": "V3.P", "4": "V3.G2", "5": "V3.G1", "8": "V3.K" },
    },
    {
      id: "V4",
      kind: "octal",
      label: "6V6GT",
      x: 7.65,
      y: 11.35,
      rot: 130,
      part: "V4",
      pinMap: { "3": "V4.P", "4": "V4.G2", "5": "V4.G1", "8": "V4.K" },
    },
    {
      id: "V2",
      kind: "noval",
      label: "12AX7",
      x: 14.82,
      y: 11.22,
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
      x: 18.55,
      y: 11.18,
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
    // power transformer drawn as a small circle with its leads radiating out
    {
      id: "PT",
      kind: "transformer",
      label: "PT",
      shape: "circle",
      x: 2.75,
      y: 7.4,
      w: 0.45,
      part: "PT",
      leads: [
        {
          name: "blk1",
          color: "black",
          label: "black (primary, to fuse)",
          at: [0.1, -0.25],
        },
        {
          name: "blk2",
          color: "black",
          label: "black (primary, to AC switch)",
          at: [0.22, -0.15],
        },
        {
          name: "grn2",
          color: "green",
          label: "green (6.3V, to pilot)",
          at: [0.25, -0.05],
        },
        {
          name: "grn1",
          color: "green",
          label: "green (6.3V, grounded side)",
          at: [-0.25, -0.05],
        },
        {
          name: "redyel",
          color: "redyellow",
          label: "red/yellow (HV center tap)",
          at: [-0.22, 0.1],
        },
        {
          name: "yel1",
          color: "yellow",
          label: "yellow (5V)",
          at: [-0.15, 0.22],
        },
        { name: "red1", color: "red", label: "red (HV)", at: [-0.05, 0.25] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.05, 0.25] },
        {
          name: "yel2",
          color: "yellow",
          label: "yellow (5V)",
          at: [0.15, 0.22],
        },
      ],
      pinMap: {
        blk1: "PT.P2",
        blk2: "PT.P1",
        grn1: "PT.H1",
        grn2: "PT.H2",
        redyel: "PT.HVCT",
        red1: "PT.HV2",
        red2: "PT.HV1",
        yel1: "PT.F1",
        yel2: "PT.F2",
      },
    },
    // output transformer leads come in through grommets (OT mounted off the chassis)
    {
      id: "OTp",
      kind: "generic",
      label: "OT primary",
      shape: "circle",
      x: 5.35,
      y: 9.5,
      w: 0.35,
      part: "OT",
      terminals: { red: [-0.1, 0.05], p1: [0.0, 0.1], p2: [0.1, 0.05] },
      pinMap: { red: "OT.CT", p1: "OT.P1", p2: "OT.P2" },
    },
    {
      id: "OTs",
      kind: "generic",
      label: "OT secondary",
      shape: "circle",
      x: 10.6,
      y: 9.4,
      w: 0.3,
      part: "OT",
      terminals: { hot: [0, 0.12], com: [-0.1, 0.08] },
      pinMap: { hot: "OT.S1", com: "OT.S2" },
    },
    // speaker jacks
    {
      id: "J5",
      kind: "generic",
      label: "Spkr. jack",
      x: 10.3,
      y: 10.75,
      w: 0.3,
      h: 0.6,
      part: "J5",
      terminals: { tip: [0, -0.25], sw: [0.05, 0.25], sleeve: [-0.15, 0.1] },
      pinMap: { tip: "J5.T", sw: "J5.SW", sleeve: "J5.S" },
    },
    {
      id: "J6",
      kind: "generic",
      label: "Extra spkr.",
      x: 12.1,
      y: 10.75,
      w: 0.3,
      h: 0.6,
      part: "J6",
      terminals: { tip: [0, -0.25], sleeve: [0.15, 0.1] },
      pinMap: { tip: "J6.T", sleeve: "J6.S" },
    },
    {
      id: "SPK",
      kind: "generic",
      label: "Speaker plug",
      shape: "circle",
      x: 10.3,
      y: 11.75,
      w: 0.3,
      part: "SPK",
      terminals: { plus: [0, -0.12], minus: [0.12, 0] },
      pinMap: { plus: "SPK.+", minus: "SPK.-" },
      note: "The speaker's plug goes into the speaker jack (not drawn on the layout).",
    },
    // controls (rear view of the pots)
    {
      id: "VR3",
      kind: "generic",
      label: "Tone (1 MEG)",
      shape: "circle",
      x: 8.9,
      y: 3.5,
      w: 1.1,
      part: "VR3",
      terminals: { ccw: [-0.7, -0.45], w: [-0.25, -0.75], cw: [0.25, -0.5] },
      pinMap: { ccw: "VR3.ccw", w: "VR3.w", cw: "VR3.cw" },
    },
    {
      id: "VR1",
      kind: "generic",
      label: "Volume, bright (1 MEG)",
      shape: "circle",
      x: 11.5,
      y: 3.45,
      w: 1.1,
      part: "VR1",
      terminals: { ccw: [-0.5, -0.45], w: [0, -0.7], cw: [0.5, -0.45] },
      pinMap: { ccw: "VR1.ccw", w: "VR1.w", cw: "VR1.cw" },
    },
    {
      id: "VR2",
      kind: "generic",
      label: "Volume, normal (1 MEG)",
      shape: "circle",
      x: 14.35,
      y: 3.45,
      w: 1.1,
      part: "VR2",
      terminals: { ccw: [-0.45, -0.45], w: [-0.05, -0.75], cw: [0.45, -0.45] },
      pinMap: { ccw: "VR2.ccw", w: "VR2.w", cw: "VR2.cw" },
    },
    // input jacks: left pair = bright, right pair = normal
    {
      id: "J1",
      kind: "generic",
      label: "Bright 1",
      x: 17.1,
      y: 2.5,
      w: 0.3,
      h: 0.6,
      part: "J1",
      terminals: { tip: [0, 0.25], sw: [0, -0.2], sleeve: [0.2, -0.05] },
      pinMap: { tip: "J1.T", sw: "J1.SW", sleeve: "J1.S" },
    },
    {
      id: "J2",
      kind: "generic",
      label: "Bright 2",
      x: 17.1,
      y: 3.75,
      w: 0.3,
      h: 0.6,
      part: "J2",
      terminals: { tip: [0.05, 0.25], sw: [0, -0.2], sleeve: [0.2, -0.05] },
      pinMap: { tip: "J2.T", sw: "J2.SW", sleeve: "J2.S" },
    },
    {
      id: "J3",
      kind: "generic",
      label: "Normal 1",
      x: 19.0,
      y: 2.5,
      w: 0.3,
      h: 0.6,
      part: "J3",
      terminals: { tip: [0, 0.25], sw: [0, -0.2], sleeve: [0.2, -0.05] },
      pinMap: { tip: "J3.T", sw: "J3.SW", sleeve: "J3.S" },
    },
    {
      id: "J4",
      kind: "generic",
      label: "Normal 2",
      x: 19.0,
      y: 3.75,
      w: 0.3,
      h: 0.6,
      part: "J4",
      terminals: { tip: [0.05, 0.25], sw: [0, -0.2], sleeve: [0.2, -0.05] },
      pinMap: { tip: "J4.T", sw: "J4.SW", sleeve: "J4.S" },
    },
    // mains
    {
      id: "GS",
      kind: "generic",
      label: "Ground switch",
      x: 1.65,
      y: 3.45,
      w: 1.0,
      h: 0.55,
      part: "SW2",
      terminals: { c: [0.55, -0.3], a: [-0.45, 0.3], b: [0.5, 0.3] },
      pinMap: { c: "SW2.C", a: "SW2.A", b: "SW2.B" },
    },
    {
      id: "F1",
      kind: "generic",
      label: "2 AMP fuse",
      shape: "circle",
      x: 3.5,
      y: 3.5,
      w: 0.85,
      part: "F1",
      terminals: { a: [-0.3, 0.25], b: [0.3, 0.25] },
      pinMap: { a: "F1.1", b: "F1.2" },
    },
    {
      id: "SW1",
      kind: "generic",
      label: "AC switch",
      x: 5.02,
      y: 3.5,
      w: 0.6,
      h: 1.0,
      part: "SW1",
      terminals: { a: [-0.32, -0.5], b: [0.33, -0.5] },
      pinMap: { a: "SW1.1", b: "SW1.2" },
    },
    {
      id: "PL",
      kind: "generic",
      label: "Pilot lite",
      shape: "circle",
      x: 6.6,
      y: 3.45,
      w: 0.9,
      part: "PL1",
      terminals: { a: [-0.2, 0.4], b: [0.3, 0.3] },
      pinMap: { a: "PL1.1", b: "PL1.2" },
    },
    {
      id: "ACL",
      kind: "generic",
      label: "AC line",
      shape: "circle",
      x: 1.1,
      y: 10.3,
      w: 0.4,
      part: "AC",
      terminals: { a: [0.05, -0.2], b: [0.18, -0.1] },
      pinMap: { a: "AC.N", b: "AC.L" },
      note: "2-prong cord: either side may be either prong.",
    },
    // free solder joints between stacked board parts
    { id: "jTL", kind: "joint", label: "", x: 11.45, y: 7.0, pinMap: {} },
    { id: "jGR", kind: "joint", label: "", x: 13.05, y: 7.0, pinMap: {} },
    { id: "jB3a", kind: "joint", label: "", x: 14.5, y: 7.55, pinMap: {} },
    { id: "jB3b", kind: "joint", label: "", x: 17.55, y: 7.55, pinMap: {} },
    { id: "jG1", kind: "joint", label: "", x: 17.45, y: 7.0, pinMap: {} },
    { id: "jG2", kind: "joint", label: "", x: 18.95, y: 7.0, pinMap: {} },
    // ground points
    {
      id: "GDC",
      kind: "groundlug",
      label: "Ground (.05 cap)",
      x: 0.85,
      y: 2.45,
      pinMap: {},
    },
    {
      id: "GT",
      kind: "groundlug",
      label: "Ground (.005 cap)",
      x: 7.75,
      y: 4.3,
      pinMap: {},
    },
    {
      id: "GPL",
      kind: "groundlug",
      label: "Pilot lamp bracket",
      x: 7.0,
      y: 3.9,
      pinMap: {},
    },
    {
      id: "GPT",
      kind: "groundlug",
      label: "Ground (PT center tap, heater)",
      x: 1.3,
      y: 8.75,
      pinMap: {},
    },
    {
      id: "GB1",
      kind: "groundlug",
      label: "Ground (board)",
      x: 7.42,
      y: 5.3,
      pinMap: {},
    },
    {
      id: "GB2",
      kind: "groundlug",
      label: "Ground (board)",
      x: 10.6,
      y: 5.3,
      pinMap: {},
    },
    {
      id: "GB3",
      kind: "groundlug",
      label: "Ground (board)",
      x: 16.05,
      y: 5.0,
      pinMap: {},
    },
    {
      id: "GB4",
      kind: "groundlug",
      label: "Ground (board)",
      x: 19.75,
      y: 5.0,
      pinMap: {},
    },
    {
      id: "GVR1",
      kind: "groundlug",
      label: "Pot case",
      x: 11.15,
      y: 3.2,
      pinMap: {},
    },
    {
      id: "GVR2",
      kind: "groundlug",
      label: "Pot case",
      x: 14.05,
      y: 3.2,
      pinMap: {},
    },
    {
      id: "GJ1",
      kind: "groundlug",
      label: "Ground (bright inputs)",
      x: 16.25,
      y: 2.3,
      pinMap: {},
    },
    {
      id: "GJ2",
      kind: "groundlug",
      label: "Ground (normal inputs)",
      x: 18.1,
      y: 2.3,
      pinMap: {},
    },
    {
      id: "GV1",
      kind: "groundlug",
      label: "Ground (12AY7 heater)",
      x: 18.15,
      y: 10.05,
      pinMap: {},
    },
    {
      id: "GV2",
      kind: "groundlug",
      label: "Ground (12AX7 heater)",
      x: 14.6,
      y: 10.1,
      pinMap: {},
    },
    {
      id: "GV3",
      kind: "groundlug",
      label: "Ground (6V6 heater)",
      x: 4.2,
      y: 12.05,
      pinMap: {},
    },
    {
      id: "GV4",
      kind: "groundlug",
      label: "Ground (6V6 heater)",
      x: 6.9,
      y: 12.1,
      pinMap: {},
    },
    {
      id: "GSJ",
      kind: "groundlug",
      label: "Ground (speaker jack)",
      x: 11.05,
      y: 11.0,
      pinMap: {},
    },
  ],
  placements: [
    // power stage cathode
    { part: "R20", leads: { "1": "MB.bK", "2": "MB.tG1" } },
    { part: "C10", leads: { "+": "MB.bK", "-": "MB.tG1" } },
    // filter caps and dropping resistors
    { part: "C11", leads: { "+": "MB.bB1", "-": "MB.tC11" } },
    { part: "C12", leads: { "+": "MB.bB2", "-": "MB.tC12" } },
    { part: "C13", leads: { "+": "MB.bB3", "-": "MB.tC13" } },
    { part: "R21", leads: { "1": "MB.bB1", "2": "MB.bB2" } },
    { part: "R22", leads: { "1": "MB.bB2", "2": "MB.bB3" } },
    // phase inverter
    { part: "R14", leads: { "1": "jTL.j", "2": "MB.tC13" } },
    { part: "R12", leads: { "1": "MB.bPG", "2": "jTL.j" } },
    { part: "R13", leads: { "1": "MB.bPK", "2": "jTL.j" } },
    { part: "C9", leads: { "1": "MB.bPK", "2": "MB.tG4" } },
    { part: "R17", leads: { "1": "jGR.j", "2": "MB.tG4" } },
    { part: "R16", leads: { "1": "MB.tG3", "2": "jGR.j" } },
    { part: "C8", leads: { "1": "MB.bPP", "2": "MB.tG3" } },
    { part: "R15", leads: { "1": "jB3a.j", "2": "MB.bPP" } },
    { part: "R11", leads: { "1": "jB3a.j", "2": "MB.bP2a" } },
    { part: "C7", leads: { "1": "MB.bP2a", "2": "MB.tPG" } },
    // V2a cathode
    { part: "R10", leads: { "1": "MB.bK2a", "2": "MB.tG5" } },
    { part: "C6", leads: { "+": "MB.bK2a", "-": "MB.tG5" } },
    // V1
    { part: "C2", leads: { "1": "MB.bP1b", "2": "MB.tVR1" } },
    { part: "R8", leads: { "1": "jB3b.j", "2": "MB.bP1b" } },
    { part: "R9", leads: { "1": "jB3b.j", "2": "MB.bP1a" } },
    { part: "C3", leads: { "1": "MB.bP1a", "2": "MB.tVR2" } },
    { part: "R3", leads: { "1": "MB.t68a", "2": "jG1.j" } },
    { part: "R2", leads: { "1": "MB.t68b", "2": "jG1.j" } },
    { part: "R6", leads: { "1": "MB.t68c", "2": "jG2.j" } },
    { part: "R5", leads: { "1": "MB.t68d", "2": "jG2.j" } },
    { part: "R7", leads: { "1": "MB.bK1", "2": "MB.tG6" } },
    { part: "C1", leads: { "+": "MB.bK1", "-": "MB.tG6" } },
    // off-board parts
    { part: "R1", leads: { "1": "J1.tip", "2": "GJ1.g" } },
    { part: "R4", leads: { "1": "J3.tip", "2": "GJ2.g" } },
    { part: "R18", leads: { "1": "V3.6", "2": "V3.5" } },
    { part: "R19", leads: { "1": "V4.6", "2": "V4.5" } },
    { part: "C4", leads: { "1": "VR1.w", "2": "VR3.cw" } },
    { part: "C5", leads: { "1": "VR3.ccw", "2": "GT.g" } },
    { part: "C14", leads: { "1": "GS.c", "2": "GDC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "GS.a", "black"),
    lw("ACL.b", "GS.b", "black"),
    lw("GS.a", "F1.a", "black", {
      via: [
        [1.4, 4.0],
        [3.0, 4.0],
      ],
    }),
    lw("GS.b", "SW1.a", "black"),
    lw("F1.b", "PT.blk1", "black"),
    lw("SW1.b", "PT.blk2", "black"),
    // heaters: PT → pilot → 6V6s → 12AX7 → 12AY7; other side grounded
    lw("PT.grn1", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PT.grn2", "PL.a", "green"),
    lw("PL.b", "GPL.g", "bare", {
      note: "Pilot lamp's other side is its grounded bracket (not drawn).",
    }),
    lw("PL.a", "V3.7", "green"),
    lw("V3.7", "V4.7", "green"),
    lw("V4.7", "V2.4", "green", { via: [[10.0, 12.6]] }),
    lw("V2.4", "V2.5", "bare"),
    lw("V2.4", "V1.4", "green", { via: [[16.6, 12.2]] }),
    lw("V1.4", "V1.5", "bare"),
    lw("V3.2", "GV3.g", "bare"),
    lw("V4.2", "GV4.g", "bare"),
    lw("V2.9", "GV2.g", "bare"),
    lw("V1.9", "GV1.g", "bare"),
    // rectifier and B+
    lw("PT.red1", "V5.4", "red"),
    lw("PT.red2", "V5.6", "red"),
    lw("PT.yel1", "V5.2", "yellow"),
    lw("PT.yel2", "V5.8", "yellow", {
      via: [
        [3.3, 10.8],
        [3.3, 11.6],
      ],
    }),
    lw("V5.8", "OTp.red", "red", {
      note: "B+ from the 5Y3 filament (pin 8) to the OT center tap.",
    }),
    lw("V5.8", "MB.bB1", "red", {
      via: [
        [5.5, 9.05],
        [8.0, 9.3],
        [8.45, 9.3],
      ],
    }),
    // board ground bus and B+3 run (dashed on the drawing)
    lw("MB.tG1", "MB.tC11", "bare", { note: UNDER }),
    lw("MB.tC12", "MB.tC13", "bare", { note: UNDER }),
    lw("MB.tC13", "jGR.j", "bare", { note: UNDER }),
    lw("MB.tG1", "GB1.g", "bare"),
    lw("MB.tC13", "GB2.g", "bare"),
    lw("MB.tG5", "GB3.g", "bare"),
    lw("MB.tG6", "GB4.g", "bare"),
    lw("MB.bB3", "jB3a.j", "red", { via: [[12.0, 8.2]], note: UNDER }),
    lw("jB3a.j", "jB3b.j", "red", { note: UNDER }),
    lw("MB.tPG", "MB.bPG", "yellow", { via: [[13.2, 7.6]], note: UNDER }),
    // output stage
    lw("OTp.p1", "V3.3", "blue"),
    lw("OTp.p2", "V4.3", "green", {
      note: "The drawing labels this OT lead GREEN.",
    }),
    lw("V3.4", "MB.bB2", "yellow", {
      via: [
        [4.05, 10.3],
        [6.4, 8.35],
      ],
      note: "Labelled YELLOW; passes up through the board at the left.",
    }),
    lw("V3.4", "V4.4", "yellow"),
    lw("V3.8", "MB.bK", "yellow"),
    lw("V3.8", "V4.8", "yellow"),
    lw("V3.6", "MB.tG3", "yellow", { via: [[6.55, 8.92]] }),
    lw("V4.6", "MB.tG4", "yellow", { via: [[6.5, 8.62]] }),
    lw("OTs.hot", "J5.tip", "yellow"),
    lw("OTs.com", "J5.sleeve", "black", {
      note: "OT secondary return: not drawn on the layout.",
    }),
    lw("J5.tip", "J6.tip", "yellow"),
    lw("J5.sw", "GSJ.g", "bare"),
    lw("J5.sleeve", "GSJ.g", "bare", {
      note: "Sleeve grounds through the jack bushing (not drawn).",
    }),
    lw("J6.sleeve", "GSJ.g", "bare", {
      note: "Sleeve grounds through the jack bushing (not drawn).",
    }),
    lw("SPK.plus", "J5.tip", "yellow", { note: "Speaker plug tip." }),
    lw("SPK.minus", "J5.sleeve", "black", { note: "Speaker plug sleeve." }),
    // 12AX7
    lw("V2.1", "MB.bP2a", "yellow"),
    lw("V2.3", "MB.bK2a", "yellow"),
    lw("V2.6", "MB.bPP", "yellow"),
    lw("V2.7", "MB.bPG", "yellow"),
    lw("V2.8", "MB.bPK", "yellow"),
    // 12AY7
    lw("V1.6", "MB.bP1b", "yellow"),
    lw("V1.1", "MB.bP1a", "yellow"),
    lw("V1.3", "MB.bK1", "yellow"),
    lw("V1.3", "V1.8", "bare"),
    lw("jG1.j", "V1.7", "yellow", {
      via: [[18.95, 8.6]],
      note: "Grid wires pass down through the board (oval) to the socket.",
    }),
    lw("jG2.j", "V1.2", "yellow", { via: [[18.95, 8.6]] }),
    // controls
    lw("MB.tVR1", "VR1.w", "yellow", { via: [[12.0, 2.6]] }),
    lw("MB.tVR2", "VR2.w", "yellow"),
    lw("VR1.ccw", "GVR1.g", "bare"),
    lw("VR2.ccw", "GVR2.g", "bare"),
    lw("VR3.w", "VR1.cw", "yellow", {
      via: [
        [10.5, 2.3],
        [12.0, 2.4],
      ],
    }),
    lw("VR1.cw", "VR2.cw", "yellow", { via: [[13.4, 2.45]] }),
    lw("VR2.cw", "V2.2", "yellow", {
      via: [
        [15.4, 5.85],
        [15.45, 8.7],
      ],
      note: "Passes through the board (circles at both edges) to the 12AX7 grid.",
    }),
    // inputs
    lw("J1.tip", "MB.t68b", "yellow", {
      via: [
        [17.45, 3.0],
        [17.6, 4.5],
      ],
    }),
    lw("J2.tip", "MB.t68a", "yellow"),
    lw("J1.sw", "GJ1.g", "bare"),
    lw("J2.sw", "J1.tip", "bare", { via: [[16.25, 3.55]] }),
    lw("J1.sleeve", "GJ1.g", "bare", {
      note: "Sleeve grounds through the jack bushing (not drawn).",
    }),
    lw("J2.sleeve", "GJ1.g", "bare", {
      note: "Sleeve grounds through the jack bushing (not drawn).",
    }),
    lw("J3.tip", "MB.t68d", "yellow", {
      via: [
        [19.35, 3.2],
        [19.35, 5.0],
      ],
    }),
    lw("J4.tip", "MB.t68c", "yellow"),
    lw("J3.sw", "GJ2.g", "bare"),
    lw("J4.sw", "J3.tip", "bare", { via: [[18.1, 3.55]] }),
    lw("J3.sleeve", "GJ2.g", "bare", {
      note: "Sleeve grounds through the jack bushing (not drawn).",
    }),
    lw("J4.sleeve", "GJ2.g", "bare", {
      note: "Sleeve grounds through the jack bushing (not drawn).",
    }),
  ],
  notes: [
    {
      x: 0.6,
      y: 13.15,
      w: 9,
      text: "Factory drawing: not to scale. Wire routes simplified; dashed runs on the original go under the board. Jack sleeves and the OT secondary return aren't drawn on the original.",
    },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-deluxe-5e3",
  name: "Deluxe 5E3",
  maker: "Fender",
  family: "Deluxe",
  code: "5E3",
  years: "1955–1960",
  era: "Narrow-panel tweed",
  summary:
    "The narrow-panel tweed Deluxe: two channels (four inputs), two interactive volumes and one tone, a 12AY7 and 12AX7 preamp, a cathodyne phase inverter and two cathode-biased 6V6s with no negative feedback. Around 15–20 watts that break up early and sweetly; one of the most-built amps of all.",
  verification: "draft",
  verificationNote:
    "Transcribed from Fender's original 5E3 schematic and layout. The V2a→V2b coupling cap has no value on the schematic: read as .02µF 600V from the layout. The .005 tone cap's voltage (600V) read from the layout. Which V1 half serves which channel (bright = pins 6-8) and which jack pair is which were traced through crossing wires on the layout: verify. Channel names (bright/normal) are ours; the drawing doesn't name them. OT lead colors other than the one labelled GREEN are not given. Fender doesn't mark resistor wattages: the ratings shown are recommendations. Check every value against the source before ordering parts.",
  sources: [
    {
      file: "Amps1/Fender/Deluxe/5E3 NPTw1.pdf",
      pages: "1",
      contains: ["schematic"],
    },
    {
      file: "Amps1/Fender/Deluxe/5E3 NPTw1.pdf",
      pages: "2",
      contains: ["layout"],
    },
  ],
  specs: {
    power: "≈ 15–20W",
    preamp: "1 × 12AY7, 1 × 12AX7",
    powerTubes: "2 × 6V6GT (push-pull, cathode biased)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Bright volume, Normal volume, Tone",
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
        body: "On the 5E3 the signal from each channel goes into the volume pot's wiper and the mix is taken from an outer lug: both outer lugs are joined and go to the 12AX7 grid together with the tone pot's wiper. That's why the two volumes interact. Wire it exactly like the drawing.",
      },
      {
        title: "Grid stoppers on the sockets",
        body: "The 1500Ω grid stoppers are soldered right on the 6V6 sockets, from pin 5 (grid) to the unused pin 6, which serves as a tie point for the wire from the board.",
      },
    ],
    finalNotes:
      "There is no negative feedback loop on the 5E3. The speaker jack shorts the OT secondary when nothing is plugged in; still, never run it without a load.",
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
      body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the ground switch and its .05µF cap (C14). This is a safety upgrade, not a tone mod: do it on every build.",
    },
    {
      title: "12AX7 in V1",
      body: "Swapping the 12AY7 for a 12AX7 gives more gain and earlier breakup; it's a plug-in change, no wiring.",
    },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 3,
    noval: 2,
    knobs: 3,
    extra: [
      { item: "Switched input jacks", qty: 4 },
      { item: "Shorting speaker jack + extra speaker jack", qty: 2 },
      { item: "1 MEG pots", qty: 3 },
      {
        item: "SPDT ground switch (original; omit with a grounded cord)",
        qty: 1,
      },
    ],
  }),
  schematic,
  layout,
};

export default entry;
