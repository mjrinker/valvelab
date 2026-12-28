/**
 * Weber 5C3: transcribed from Weber's own schematic (dated September 22, 2005),
 * Amps1/Weber/Classic 50s American/5C3/5C3 Schematic.jpg.
 *
 * Reference designators are the sheet's.
 * The layout drawing is not transcribed: see verificationNote.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";


/* ======================= Schematic ======================= */

let wn = 0;
const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({ id, kind, x, y, rot, ...extra });
const w = (a: string, b: string, ...via: [number, number][]): Wire => ({ id: `w${++wn}`, a, b, ...(via.length ? { via } : {}) });
const gnd = (id: string, x: number, y: number) => p("ground", id, x, y, 0);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string) => p("netlabel", id, x, y, rot, { label });
/** Any part with a ref, value and role (rating only where the sheet prints one) */
const c = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, value: string, role: string, extra: Partial<Part> = {}) =>
  p(kind, id, x, y, rot, { ref: id, value, role, ...extra });
/** Dual-triode half on the usual pins: a = 1/2/3, b = 6/7/8 */
const tri = (id: string, x: number, y: number, rot: Rotation, value: string, role: string, extra: Partial<Part> = {}) =>
  c("triode", id, x, y, rot, value, role, { pinNums: id.endsWith("a") ? { P: "1", G: "2", K: "3" } : { P: "6", G: "7", K: "8" }, ...extra });

const flip = { mirror: true }; // with rot 180: upside down, as the sheet draws the lower tubes
const power = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } };
const powerRole = "One of two push-pull power tubes, cathode biased.";
/** 6SL7 / 6N9P halves on the octal socket */
const octA = { P: "2", G: "1", K: "3" };
const octB = { P: "5", G: "4", K: "6" };

const parts: Part[] = [
  /* ---- Inputs and first stages ---- */
  c("jacksw", "J1", 60, 200, 0, "Input 1", "First channel, input 1. Its switch joins its tip to input 2's, so a plug here disconnects input 2."),
  gnd("G1", 90, 240),
  c("jacksw", "J2", 60, 360, 0, "Input 2", "First channel, input 2: it reaches the amp through input 1's switch. Its own switch grounds the tip with no plug."),
  gnd("G2S", 120, 340),
  gnd("G2", 90, 400),
  c("jacksw", "J3", 60, 520, 0, "Input 1", "Second channel, input 1. Its switch grounds the tip with no plug."),
  gnd("G3S", 120, 500),
  gnd("G3", 90, 560),
  jn("JA", 170, 520),
  c("jacksw", "J4", 60, 660, 0, "Input 2", "Second channel, input 2. Its switch joins its tip to input 1's with no plug."),
  gnd("G4", 90, 700),
  c("resistor", "R15", 230, 520, 0, "75K", "Input 1 mixing resistor."),
  c("resistor", "R16", 230, 660, 0, "75K", "Input 2 mixing resistor."),
  jn("JM", 290, 590),
  c("capacitor", "C12", 330, 200, 0, ".1µF", "Input coupling cap, first channel."),
  jn("JG1", 420, 200),
  c("resistor", "R10", 420, 250, 90, "5M", "Grid-leak resistor: with the cathode grounded, grid current through it sets the bias."),
  gnd("GR1", 420, 290),
  c("capacitor", "C13", 350, 590, 0, ".1µF", "Input coupling cap, second channel."),
  jn("JG2", 420, 590),
  c("resistor", "R13", 420, 640, 90, "5M", "Grid-leak resistor: with the cathode grounded, grid current through it sets the bias."),
  gnd("GR2", 420, 680),
  tri("V1a", 500, 200, 0, "6N9P", "First channel gain stage, grid-leak biased.", { pinNums: octA }),
  tri("V1b", 500, 590, 180, "6N9P", "Second channel gain stage, grid-leak biased.", { ...flip, pinNums: octB }),
  jn("JK1", 500, 390),
  gnd("GK1", 460, 390),
  jn("JP1", 620, 160),
  c("resistor", "R9", 620, 250, 90, "250K", "V1a plate load."),
  jn("JC1", 620, 390),
  nl("NC1", 640, 390, 0, "C"),
  c("resistor", "R17", 620, 530, 90, "250K", "V1b plate load."),
  jn("JP2", 620, 630),

  /* ---- Volume and tone controls ---- */
  c("capacitor", "C1", 690, 160, 0, ".047µF", "First channel coupling cap, to its volume control's wiper."),
  c("capacitor", "C2", 690, 630, 0, ".047µF", "Second channel coupling cap, to its volume control's wiper."),
  jn("JT1", 760, 160),
  c("pot", "R1", 840, 160, 270, "1MA", "Volume control, first channel. The signal enters at the wiper, so the two volumes interact."),
  gnd("GV1", 880, 100),
  c("pot", "R14", 840, 630, 270, "1MA", "Volume control, second channel. The signal enters at the wiper, so the two volumes interact.", flip),
  gnd("GV2", 840, 700),
  jn("JBUS", 840, 390),
  c("capacitor", "C3", 760, 230, 90, "500pF", "Treble cap for the tone control."),
  c("pot", "R2", 760, 390, 90, "1MA", "Tone control: its wiper goes to the next stage's grid, its ends to the treble cap and the treble-cut cap."),
  c("capacitor", "C8", 760, 490, 90, ".0047µF", "Treble-cut cap for the tone control."),
  gnd("GTC", 760, 540),

  /* ---- Paraphase inverter ---- */
  tri("V2a", 1000, 390, 0, "6N9P", "Phase inverter, first half: amplifies the signal for the upper power tube.", { pinNums: octA }),
  tri("V2b", 1000, 590, 180, "6N9P", "Phase inverter, second half: driven from a tap in the grid resistors, it makes the opposite phase for the lower power tube.", { ...flip, pinNums: octB }),
  jn("JK2", 1000, 490),
  c("resistor", "R11", 1080, 540, 90, "2.5K", "Cathode resistor shared by both halves of V2."),
  gnd("GRK", 1080, 580),
  jn("JK2b", 1080, 490),
  c("ecap", "C9", 1140, 540, 90, "25µF", "Bypass for the shared cathode resistor."),
  gnd("GCK", 1140, 580),
  jn("JPA", 1230, 240),
  c("resistor", "R12", 1230, 330, 90, "250K", "V2a plate load."),
  jn("JPC", 1230, 460),
  nl("NCP", 1200, 460, 180, "C"),
  c("resistor", "R4", 1230, 590, 90, "250K", "V2b plate load."),
  jn("JPB", 1230, 680),
  c("capacitor", "C10", 1300, 240, 0, ".047µF", "Coupling cap to the upper power tube."),
  c("capacitor", "C11", 1300, 680, 0, ".047µF", "Coupling cap to the lower power tube."),
  jn("JGA", 1370, 240),
  jn("JGB", 1370, 680),
  c("resistor", "R5", 1370, 310, 90, "1M", "Upper power tube's grid resistor; the inverter's second half is fed from its lower end."),
  jn("JF", 1370, 370),
  c("resistor", "R18", 1370, 430, 90, "25K", "Sets how much signal the inverter's second half gets."),
  jn("JGN", 1370, 490),
  c("resistor", "R6", 1370, 590, 90, "250K", "Lower power tube's grid resistor."),
  gnd("GGN", 1410, 490),

  /* ---- Power stage and output ---- */
  c("pentode", "V3", 1610, 240, 0, "6V6GT", powerRole, power),
  c("pentode", "V4", 1610, 680, 180, "6V6GT", powerRole, { ...flip, ...power }),
  jn("JKP", 1610, 460),
  c("ecap", "C4", 1550, 460, 180, "25µF", "Bypass cap across the shared cathode resistor."),
  gnd("GC4", 1500, 460),
  c("resistor", "R3", 1680, 460, 0, "250", "Cathode resistor shared by both power tubes: it sets the bias.", { rating: "5W" }),
  gnd("GR3", 1730, 460),
  jn("JSC", 1800, 460),
  nl("NBS", 1820, 460, 0, "B"),
  c("xfmr", "T2", 2010, 460, 0, "W041318", "Output transformer. Primary: brown (V3), red (B+), blue (V4). Secondary: green to the speakers, black common. The sheet gives no impedance.", {
    windings: [
      { side: "L", pins: ["BRN", "RED", "BLU"], label: "Primary" },
      { side: "R", pins: ["GRN", "BLK"], label: "Sec." },
    ],
  }),
  nl("NAO", 1940, 460, 180, "A"),
  gnd("GOT", 2060, 500),
  jn("JO1", 2130, 450),
  jn("JO2", 2190, 450),
  c("jacksw", "J5", 2340, 360, 0, "Internal", "Internal speaker jack. Its switch shorts the output with no plug, to protect the output transformer.", flip),
  gnd("GS1", 2280, 340),
  gnd("GS2", 2310, 400),
  c("jack", "J7", 2340, 560, 0, "External", "External speaker jack, in parallel.", flip),
  gnd("GS3", 2310, 600),
  c("resistor", "R19", 1710, 90, 0, "1M", "Negative feedback resistor, from the speaker output to V3's grid."),

  /* ---- Mains, power transformer and rectifier ---- */
  p("acin", "J6", 60, 1060, 0, { ref: "J6", value: "AC inlet", role: "3-prong mains connection; earth goes to the chassis." }),
  gnd("GAC", 50, 1100),
  c("fuse", "F1", 150, 1050, 0, "3A", "Mains fuse.", { rating: "slo-blo" }),
  c("switch", "S1", 240, 1050, 0, "Power", "Power switch."),
  c("xfmr", "T1", 420, 1110, 0, "W025130", "Power transformer. Both primary leads are marked black on the schematic (the layout's chart: black common, brown 120V, blue 125V or 220V). HV: red leads to the rectifier, red/yellow center tap; the red/white and red/blue taps are not used. The 5V winding (yellow) is marked not used.", {
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["HV1", "RW1", "RB", "HVCT", "RW2", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      { side: "R", pins: ["Y1", "Y2"], label: "5V" },
    ],
  }),
  gnd("GCT", 520, 1060),
  gnd("GHT", 500, 1150),
  c("block", "HT", 640, 1150, 0, "All filaments", "6.3VAC to all filaments: V1 and V2 on pins 7 and 8, V3 and V4 on pins 2 and 7.", {
    blockPins: [
      { name: "a", side: "L", label: "" },
      { name: "b", side: "L", label: "" },
    ],
  }),
  c("rectifier", "V5", 1000, 930, 180, "WY3GT", "Weber copper cap: a solid-state plug-in for the 5Y3GT that needs no 5V heater supply.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  jn("JRO", 1110, 1050),

  /* ---- Filter string ---- */
  c("switch", "S2", 1190, 1050, 0, "Standby", "Standby switch."),
  jn("JC5", 1280, 1050),
  nl("NFA", 1280, 1030, 270, "A"),
  c("ecap", "C5", 1280, 1100, 90, "16µF", "Node A filter cap (output transformer)."),
  gnd("GC5", 1280, 1140),
  c("resistor", "R7", 1370, 1050, 0, "10K", "Dropping resistor from node A to node B."),
  jn("JC6", 1460, 1050),
  nl("NFB", 1460, 1030, 270, "B"),
  c("ecap", "C6", 1460, 1100, 90, "16µF", "Node B filter cap (screens)."),
  gnd("GC6", 1460, 1140),
  c("resistor", "R8", 1550, 1050, 0, "10K", "Dropping resistor from node B to node C."),
  jn("JC7", 1640, 1050),
  nl("NFC", 1640, 1030, 270, "C"),
  c("ecap", "C7", 1640, 1100, 90, "16µF", "Node C filter cap (V1 and V2)."),
  gnd("GC7", 1640, 1140),
];

wn = 0;
const wires: Wire[] = [
  // Inputs and first stages
  w("J1.T", "C12.1"),
  w("J1.S", "G1.g"),
  w("J1.SW", "J2.T", [150, 180], [150, 360]),
  w("J2.SW", "G2S.g"),
  w("J2.S", "G2.g"),
  w("J3.T", "JA.j"),
  w("J3.SW", "G3S.g"),
  w("J3.S", "G3.g"),
  w("J4.SW", "JA.j", [170, 640]),
  w("J4.S", "G4.g"),
  w("JA.j", "R15.1"),
  w("J4.T", "R16.1"),
  w("R15.2", "JM.j", [290, 520]),
  w("R16.2", "JM.j", [290, 660]),
  w("JM.j", "C13.1"),
  w("C12.2", "JG1.j"),
  w("JG1.j", "R10.1"),
  w("R10.2", "GR1.g"),
  w("JG1.j", "V1a.G"),
  w("C13.2", "JG2.j"),
  w("JG2.j", "R13.1"),
  w("R13.2", "GR2.g"),
  w("JG2.j", "V1b.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "V1b.K"),
  w("JK1.j", "GK1.g"),
  w("V1a.P", "JP1.j"),
  w("V1b.P", "JP2.j"),
  w("JP1.j", "R9.1"),
  w("R9.2", "JC1.j"),
  w("JC1.j", "NC1.n"),
  w("JC1.j", "R17.1"),
  w("R17.2", "JP2.j"),
  w("JP1.j", "C1.1"),
  w("JP2.j", "C2.1"),
  // Volume and tone controls
  w("C1.2", "JT1.j"),
  w("JT1.j", "R1.w"),
  w("R1.ccw", "GV1.g", [840, 100]),
  w("R1.cw", "JBUS.j"),
  w("JBUS.j", "R14.cw"),
  w("R14.ccw", "GV2.g"),
  w("C2.2", "R14.w"),
  w("JT1.j", "C3.1"),
  w("C3.2", "R2.cw"),
  w("R2.w", "JBUS.j"),
  w("R2.ccw", "C8.1"),
  w("C8.2", "GTC.g"),
  // Paraphase inverter
  w("V2a.P", "JPA.j", [1000, 240]),
  w("V2b.P", "JPB.j", [1000, 680]),
  w("JGN.j", "GGN.g"),
  w("V2b.G", "JF.j", [930, 590], [930, 740], [1460, 740], [1460, 370]),
  w("JBUS.j", "V2a.G"),
  w("V2a.K", "JK2.j"),
  w("JK2.j", "V2b.K"),
  w("JK2.j", "JK2b.j"),
  w("JK2b.j", "R11.1"),
  w("R11.2", "GRK.g"),
  w("JK2b.j", "C9.+", [1140, 490]),
  w("C9.-", "GCK.g"),
  w("JPA.j", "R12.1"),
  w("R12.2", "JPC.j"),
  w("JPC.j", "NCP.n"),
  w("JPC.j", "R4.1"),
  w("R4.2", "JPB.j"),
  w("JPA.j", "C10.1"),
  w("JPB.j", "C11.1"),
  w("C10.2", "JGA.j"),
  w("C11.2", "JGB.j"),
  w("JGA.j", "R5.1"),
  w("R5.2", "JF.j"),
  w("JF.j", "R18.1"),
  w("R18.2", "JGN.j"),
  w("JGN.j", "R6.1"),
  w("R6.2", "JGB.j"),
  // Power stage and output
  w("V3.K", "JKP.j"),
  w("JKP.j", "V4.K"),
  w("JKP.j", "C4.+"),
  w("C4.-", "GC4.g"),
  w("JKP.j", "R3.1"),
  w("R3.2", "GR3.g"),
  w("V3.G2", "JSC.j", [1800, 230]),
  w("V4.G2", "JSC.j", [1800, 690]),
  w("JSC.j", "NBS.n"),
  w("V3.P", "T2.BRN", [1610, 160], [1910, 160], [1910, 440]),
  w("V4.P", "T2.BLU", [1610, 760], [1910, 760], [1910, 480]),
  w("NAO.n", "T2.RED"),
  w("T2.BLK", "GOT.g"),
  w("T2.GRN", "JO1.j"),
  w("JO1.j", "JO2.j"),
  w("JO2.j", "J5.T", [2190, 360]),
  w("JO2.j", "J7.T", [2190, 560]),
  w("J5.SW", "GS1.g"),
  w("J5.S", "GS2.g"),
  w("J7.S", "GS3.g"),
  w("JGA.j", "R19.1", [1370, 90]),
  w("R19.2", "JO1.j", [2130, 90]),
  w("JGA.j", "V3.G1"),
  w("JGB.j", "V4.G1"),
  // Mains, power transformer and rectifier
  w("J6.E", "GAC.g"),
  w("J6.L", "F1.1"),
  w("F1.2", "S1.1"),
  w("S1.2", "T1.P1", [320, 1050], [320, 1100]),
  w("J6.N", "T1.P2", [110, 1070], [110, 1120]),
  w("T1.HVCT", "GCT.g"),
  w("T1.HCT", "GHT.g"),
  w("T1.H1", "HT.a", [530, 1130], [530, 1140]),
  w("T1.H2", "HT.b", [530, 1170], [530, 1160]),
  w("T1.HV1", "V5.P2", [980, 1000]),
  w("T1.HV2", "V5.P1", [1020, 1100]),
  w("V5.F1", "JRO.j", [1010, 870], [1110, 870]),
  // Filter string
  w("JRO.j", "S2.1"),
  w("S2.2", "JC5.j"),
  w("JC5.j", "NFA.n"),
  w("JC5.j", "C5.+"),
  w("C5.-", "GC5.g"),
  w("JC5.j", "R7.1"),
  w("R7.2", "JC6.j"),
  w("JC6.j", "NFB.n"),
  w("JC6.j", "C6.+"),
  w("C6.-", "GC6.g"),
  w("JC6.j", "R8.1"),
  w("R8.2", "JC7.j"),
  w("JC7.j", "NFC.n"),
  w("JC7.j", "C7.+"),
  w("C7.-", "GC7.g"),
];

const schematic: Schematic = {
  title: "Weber 5C3",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1850, y: 960, width: 520, text: "Supply letters are the sheet's: A output transformer, B screens, C V1 and V2. The sheet prints no voltages. Cap values are in µF unless marked." },
    { id: "a2", x: 1850, y: 1020, width: 520, text: "5VAC winding marked not used on the sheet." },
  ],
};

const entry: AmpEntry = {
  slug: "weber-5c3",
  name: "5C3",
  maker: "Weber",
  family: "5C3",
  code: "5C3",
  years: "2005",
  era: "Kit",
  inspiredBy: "Fender Deluxe 5C3",
  summary:
    "Weber's version of the 5C3 Deluxe: two channels on a grid-leak-biased octal twin triode, interactive volumes with one tone control, a paraphase inverter, negative feedback to one power tube's grid, and two cathode-biased 6V6GTs on a copper cap rectifier.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Weber's schematic dated September 22, 2005, a clean CAD drawing with every value legible. Check first: the two power tube grid resistors differ (R5 1M, R6 250K) and the 1M feedback resistor R19 goes to V3's grid only; both are as drawn, and the layout agrees. A stray '8' printed below V2b is taken as a leftover mark. The layout marks the fuse 2A where the schematic says 3A, and draws the 5V winding dashed to the WY3GT's socket where the schematic marks it not used; the schematic is followed. Not on the sheet and left out: capacitor voltage ratings and all voltages. The output transformer's impedance is not printed either. 6N9P is a Russian equivalent of the 6SL7. The layout drawing (Rev 01/21/10) was used only as a cross-check and is not transcribed yet, so this entry has no layout.",
  sources: [
    { file: "Amps1/Weber/Classic 50s American/5C3/5C3 Schematic.jpg", contains: ["schematic", "notes"] },
    { file: "Amps1/Weber/Classic 50s American/5C3/5C3 Layout.jpg", contains: ["layout", "notes"] },
  ],
  specs: {
    power: "Not stated (two 6V6GT, W041318 output transformer)",
    preamp: "2 × 6N9P (6SL7 type)",
    powerTubes: "2 × 6V6GT (push-pull, cathode bias)",
    rectifier: "WY3GT copper cap (solid state)",
    bias: "cathode",
    controls: "Volume (two), Tone; power, standby",
    speaker: "Not stated (green lead)",
    difficulty: 2,
    buildHours: "15–25",
    approxCost: "$450–700",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "WY3GT copper cap",
    bias: "cathode",
    powerTube: "6V6GT",
    powerTubeCount: 2,
    board: "turret",
    standby: true,
  }),
  biasing: standardBiasing({ method: "cathode", tube: "6V6GT", tubeCount: 2, platePin: "3", cathodePin: "8", cathodeResistor: 250, sharedCathodeResistor: true }),
  mods: [],
  extraBom: standardHardware({
    board: "turret",
    octal: 5,
    knobs: 3,
    extra: [
      { item: "Switched jacks (four input, one speaker)", qty: 5 },
      { item: "Speaker jack", qty: 1 },
      { item: "Power and standby switches (SPST)", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
