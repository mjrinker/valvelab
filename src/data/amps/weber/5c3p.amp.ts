/**
 * Weber 5C3P Octal Proluxe: transcribed from Weber's own schematic (dated August 14, 2005),
 * Amps1/Weber/Classic 50s American/5C3P/5C3P Octal Proluxe Schematic.jpg.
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
const powerRole = "One of two push-pull power tubes, fixed biased.";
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
  c("resistor", "R13", 230, 520, 0, "75K", "Input 1 mixing resistor."),
  c("resistor", "R14", 230, 660, 0, "75K", "Input 2 mixing resistor."),
  jn("JM", 290, 590),
  c("capacitor", "C7", 330, 200, 0, ".1µF", "Input coupling cap, first channel."),
  jn("JG1", 420, 200),
  c("resistor", "R8", 420, 250, 90, "5M", "Grid-leak resistor: with the cathode grounded, grid current through it sets the bias."),
  gnd("GR1", 420, 290),
  c("capacitor", "C8", 350, 590, 0, ".1µF", "Input coupling cap, second channel."),
  jn("JG2", 420, 590),
  c("resistor", "R11", 420, 640, 90, "5M", "Grid-leak resistor: with the cathode grounded, grid current through it sets the bias."),
  gnd("GR2", 420, 680),
  tri("V1a", 500, 200, 0, "6N9P", "First channel gain stage, grid-leak biased.", { pinNums: octA }),
  tri("V1b", 500, 590, 180, "6N9P", "Second channel gain stage, grid-leak biased.", { ...flip, pinNums: octB }),
  jn("JK1", 500, 390),
  gnd("GK1", 460, 390),
  jn("JP1", 620, 160),
  c("resistor", "R7", 620, 250, 90, "250K", "V1a plate load."),
  jn("JC1", 620, 390),
  nl("NC1", 640, 390, 0, "C"),
  c("resistor", "R15", 620, 530, 90, "250K", "V1b plate load."),
  jn("JP2", 620, 630),

  /* ---- Volume and tone controls ---- */
  c("capacitor", "C9", 690, 160, 0, ".047µF", "First channel coupling cap, to its volume control's wiper."),
  c("capacitor", "C10", 690, 630, 0, ".047µF", "Second channel coupling cap, to its volume control's wiper."),
  jn("JT1", 760, 160),
  c("pot", "R17", 840, 160, 270, "1MA", "Volume control, first channel. The signal enters at the wiper, so the two volumes interact."),
  gnd("GV1", 880, 100),
  c("pot", "R12", 840, 630, 270, "1MA", "Volume control, second channel. The signal enters at the wiper, so the two volumes interact.", flip),
  gnd("GV2", 840, 700),
  jn("JBUS", 840, 390),
  c("capacitor", "C1", 760, 230, 90, "500pF", "Treble cap for the tone control."),
  c("pot", "R1", 760, 390, 90, "1MA", "Tone control: its wiper goes to the next stage's grid, its ends to the treble cap and the treble-cut cap."),
  c("capacitor", "C5", 760, 490, 90, ".0047µF", "Treble-cut cap for the tone control."),
  gnd("GTC", 760, 540),

  /* ---- Paraphase inverter ---- */
  tri("V2a", 1000, 390, 0, "6N9P", "Phase inverter, first half: amplifies the signal for the upper power tube.", { pinNums: octA }),
  tri("V2b", 1000, 590, 180, "6N9P", "Phase inverter, second half: driven from a tap in the grid resistors, it makes the opposite phase for the lower power tube.", { ...flip, pinNums: octB }),
  jn("JK2", 1000, 490),
  c("resistor", "R9", 1080, 540, 90, "2.5K", "Cathode resistor shared by both halves of V2."),
  gnd("GRK", 1080, 580),
  jn("JK2b", 1080, 490),
  c("ecap", "C6", 1140, 540, 90, "25µF", "Bypass for the shared cathode resistor."),
  gnd("GCK", 1140, 580),
  jn("JPA", 1230, 240),
  c("resistor", "R10", 1230, 330, 90, "250K", "V2a plate load."),
  jn("JPC", 1230, 460),
  nl("NCP", 1200, 460, 180, "C"),
  c("resistor", "R2", 1230, 590, 90, "250K", "V2b plate load."),
  jn("JPB", 1230, 680),
  c("capacitor", "C11", 1300, 240, 0, ".047µF", "Coupling cap to the upper power tube."),
  c("capacitor", "C12", 1300, 680, 0, ".047µF", "Coupling cap to the lower power tube."),
  jn("JGA", 1370, 240),
  jn("JGB", 1370, 680),
  c("resistor", "R3", 1370, 310, 90, "250K", "Upper power tube's grid resistor; the inverter's second half is fed from its lower end."),
  jn("JF", 1370, 370),
  c("resistor", "R16", 1370, 430, 90, "25K", "Sets how much signal the inverter's second half gets."),
  jn("JGN", 1370, 490),
  c("resistor", "R4", 1370, 590, 90, "250K", "Lower power tube's grid resistor."),
  nl("NGN", 1400, 490, 0, "D"),
  jn("JX", 1010, 740),
  c("capacitor", "C13", 1150, 740, 0, ".1µF", "Blocks the bias voltage from the inverter's grid."),
  c("resistor", "R18", 1010, 790, 90, "1M", "Grid-leak resistor for the inverter's second half."),
  gnd("GXG", 1010, 830),

  /* ---- Power stage and output ---- */
  c("pentode", "V3", 1610, 240, 0, "6L6GC", powerRole, power),
  c("pentode", "V4", 1610, 680, 180, "6L6GC", powerRole, { ...flip, ...power }),
  jn("JKP", 1610, 460),
  gnd("GKP", 1650, 460),
  jn("JSC", 1800, 460),
  nl("NBS", 1820, 460, 0, "B"),
  c("xfmr", "T2", 2010, 460, 0, "W404248", "Output transformer. Primary: brown (V3), red (B+), blue (V4). Secondary: yellow 8Ω (used), green 4Ω, white 2Ω, black common.", {
    windings: [
      { side: "L", pins: ["BRN", "RED", "BLU"], label: "Primary" },
      { side: "R", pins: ["YEL", "GRN", "WHT", "BLK"], label: "Sec." },
    ],
  }),
  nl("NAO", 1940, 460, 180, "A"),
  gnd("GOT", 2060, 520),
  jn("JO2", 2190, 430),
  c("jacksw", "J5", 2340, 360, 0, "Internal", "Internal speaker jack. Its switch shorts the output with no plug, to protect the output transformer.", flip),
  gnd("GS1", 2280, 340),
  gnd("GS2", 2310, 400),
  c("jack", "J6", 2340, 560, 0, "External", "External speaker jack, in parallel.", flip),
  gnd("GS3", 2310, 600),

  /* ---- Bias supply ---- */
  c("diode", "D1", 570, 930, 180, "1N4007", "Bias rectifier: passes the negative half cycles."),
  c("resistor", "R21", 660, 930, 0, "1K", "Bias supply series resistor."),
  jn("JB1", 730, 930),
  c("ecap", "C14", 730, 980, 270, "50µF", "Bias filter cap (+ to ground).", { rating: "50V" }),
  gnd("GC14", 730, 1020),
  c("pot", "R20", 820, 930, 0, "50K", "Bias adjustment, wired as a rheostat in series with the bias line.", { panel: "" }),
  jn("JB2", 890, 930),
  nl("ND", 930, 930, 0, "D"),
  c("resistor", "R19", 890, 980, 90, "27K", "Bias line to ground: with R20 it sets the bias voltage."),
  gnd("GR19", 890, 1020),

  /* ---- Mains, power transformer and rectifier ---- */
  p("acin", "J7", 60, 1210, 0, { ref: "J7", value: "AC inlet", role: "3-prong mains connection; earth goes to the chassis." }),
  gnd("GAC", 50, 1250),
  c("fuse", "F1", 150, 1200, 0, "3A", "Mains fuse.", { rating: "slo-blo" }),
  c("switch", "S1", 240, 1200, 0, "Power", "Power switch."),
  c("xfmr", "T1", 420, 1260, 0, "W025130", "Power transformer. Both primary leads are marked black on the schematic (the layout's chart: black common, brown 120V, blue 125V or 220V). HV: red leads to the rectifier, red/yellow center tap; red/blue feeds the bias supply; the red/white taps are not used. The 5V winding (yellow) is marked not used.", {
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["HV1", "RW1", "BT", "HVCT", "RW2", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      { side: "R", pins: ["Y1", "Y2"], label: "5V" },
    ],
  }),
  gnd("GCT", 520, 1210),
  gnd("GHT", 500, 1300),
  c("block", "HT", 640, 1300, 0, "All filaments", "6.3VAC to all filaments: V1 and V2 on pins 7 and 8, V3 and V4 on pins 2 and 7.", {
    blockPins: [
      { name: "a", side: "L", label: "" },
      { name: "b", side: "L", label: "" },
    ],
  }),
  c("rectifier", "V5", 1000, 1080, 180, "WZ34", "Weber copper cap: a solid-state plug-in for the GZ34 that needs no 5V heater supply.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  jn("JRO", 1110, 1200),

  /* ---- Filter string ---- */
  c("switch", "S2", 1190, 1200, 0, "Standby", "Standby switch."),
  jn("JC2", 1280, 1200),
  nl("NFA", 1280, 1180, 270, "A"),
  c("ecap", "C2", 1280, 1250, 90, "40µF", "Node A filter cap (output transformer)."),
  gnd("GC2", 1280, 1290),
  c("resistor", "R5", 1370, 1200, 0, "10K", "Dropping resistor from node A to node B."),
  jn("JC3", 1460, 1200),
  nl("NFB", 1460, 1180, 270, "B"),
  c("ecap", "C3", 1460, 1250, 90, "16µF", "Node B filter cap (screens)."),
  gnd("GC3", 1460, 1290),
  c("resistor", "R6", 1550, 1200, 0, "10K", "Dropping resistor from node B to node C."),
  jn("JC4", 1640, 1200),
  nl("NFC", 1640, 1180, 270, "C"),
  c("ecap", "C4", 1640, 1250, 90, "16µF", "Node C filter cap (V1 and V2)."),
  gnd("GC4", 1640, 1290),
];

wn = 0;
const wires: Wire[] = [
  // Inputs and first stages
  w("J1.T", "C7.1"),
  w("J1.S", "G1.g"),
  w("J1.SW", "J2.T", [150, 180], [150, 360]),
  w("J2.SW", "G2S.g"),
  w("J2.S", "G2.g"),
  w("J3.T", "JA.j"),
  w("J3.SW", "G3S.g"),
  w("J3.S", "G3.g"),
  w("J4.SW", "JA.j", [170, 640]),
  w("J4.S", "G4.g"),
  w("JA.j", "R13.1"),
  w("J4.T", "R14.1"),
  w("R13.2", "JM.j", [290, 520]),
  w("R14.2", "JM.j", [290, 660]),
  w("JM.j", "C8.1"),
  w("C7.2", "JG1.j"),
  w("JG1.j", "R8.1"),
  w("R8.2", "GR1.g"),
  w("JG1.j", "V1a.G"),
  w("C8.2", "JG2.j"),
  w("JG2.j", "R11.1"),
  w("R11.2", "GR2.g"),
  w("JG2.j", "V1b.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "V1b.K"),
  w("JK1.j", "GK1.g"),
  w("V1a.P", "JP1.j"),
  w("V1b.P", "JP2.j"),
  w("JP1.j", "R7.1"),
  w("R7.2", "JC1.j"),
  w("JC1.j", "NC1.n"),
  w("JC1.j", "R15.1"),
  w("R15.2", "JP2.j"),
  w("JP1.j", "C9.1"),
  w("JP2.j", "C10.1"),
  // Volume and tone controls
  w("C9.2", "JT1.j"),
  w("JT1.j", "R17.w"),
  w("R17.ccw", "GV1.g", [840, 100]),
  w("R17.cw", "JBUS.j"),
  w("JBUS.j", "R12.cw"),
  w("R12.ccw", "GV2.g"),
  w("C10.2", "R12.w"),
  w("JT1.j", "C1.1"),
  w("C1.2", "R1.cw"),
  w("R1.w", "JBUS.j"),
  w("R1.ccw", "C5.1"),
  w("C5.2", "GTC.g"),
  // Paraphase inverter
  w("V2a.P", "JPA.j", [1000, 240]),
  w("V2b.P", "JPB.j", [1000, 680]),
  w("JGN.j", "NGN.n"),
  w("V2b.G", "JX.j", [930, 590], [930, 740]),
  w("JX.j", "R18.1"),
  w("R18.2", "GXG.g"),
  w("JX.j", "C13.1"),
  w("C13.2", "JF.j", [1460, 740], [1460, 370]),
  w("JBUS.j", "V2a.G"),
  w("V2a.K", "JK2.j"),
  w("JK2.j", "V2b.K"),
  w("JK2.j", "JK2b.j"),
  w("JK2b.j", "R9.1"),
  w("R9.2", "GRK.g"),
  w("JK2b.j", "C6.+", [1140, 490]),
  w("C6.-", "GCK.g"),
  w("JPA.j", "R10.1"),
  w("R10.2", "JPC.j"),
  w("JPC.j", "NCP.n"),
  w("JPC.j", "R2.1"),
  w("R2.2", "JPB.j"),
  w("JPA.j", "C11.1"),
  w("JPB.j", "C12.1"),
  w("C11.2", "JGA.j"),
  w("C12.2", "JGB.j"),
  w("JGA.j", "R3.1"),
  w("R3.2", "JF.j"),
  w("JF.j", "R16.1"),
  w("R16.2", "JGN.j"),
  w("JGN.j", "R4.1"),
  w("R4.2", "JGB.j"),
  // Power stage and output
  w("V3.K", "JKP.j"),
  w("JKP.j", "V4.K"),
  w("JKP.j", "GKP.g"),
  w("V3.G2", "JSC.j", [1800, 230]),
  w("V4.G2", "JSC.j", [1800, 690]),
  w("JSC.j", "NBS.n"),
  w("V3.P", "T2.BRN", [1610, 160], [1910, 160], [1910, 440]),
  w("V4.P", "T2.BLU", [1610, 760], [1910, 760], [1910, 480]),
  w("NAO.n", "T2.RED"),
  w("T2.BLK", "GOT.g"),
  w("T2.YEL", "JO2.j"),
  w("JO2.j", "J5.T", [2190, 360]),
  w("JO2.j", "J6.T", [2190, 560]),
  w("J5.SW", "GS1.g"),
  w("J5.S", "GS2.g"),
  w("J6.S", "GS3.g"),
  w("JGA.j", "V3.G1"),
  w("JGB.j", "V4.G1"),
  // Bias supply
  w("T1.BT", "D1.k", [490, 1190], [490, 930]),
  w("D1.a", "R21.1"),
  w("R21.2", "JB1.j"),
  w("JB1.j", "C14.-"),
  w("C14.+", "GC14.g"),
  w("JB1.j", "R20.cw"),
  w("R20.w", "JB2.j", [820, 890], [890, 890]),
  w("R20.ccw", "JB2.j"),
  w("JB2.j", "ND.n"),
  w("JB2.j", "R19.1"),
  w("R19.2", "GR19.g"),
  // Mains, power transformer and rectifier
  w("J7.E", "GAC.g"),
  w("J7.L", "F1.1"),
  w("F1.2", "S1.1"),
  w("S1.2", "T1.P1", [320, 1200], [320, 1250]),
  w("J7.N", "T1.P2", [110, 1220], [110, 1270]),
  w("T1.HVCT", "GCT.g"),
  w("T1.HCT", "GHT.g"),
  w("T1.H1", "HT.a", [530, 1280], [530, 1290]),
  w("T1.H2", "HT.b", [530, 1320], [530, 1310]),
  w("T1.HV1", "V5.P2", [980, 1150]),
  w("T1.HV2", "V5.P1", [1020, 1250]),
  w("V5.F1", "JRO.j", [1010, 1020], [1110, 1020]),
  // Filter string
  w("JRO.j", "S2.1"),
  w("S2.2", "JC2.j"),
  w("JC2.j", "NFA.n"),
  w("JC2.j", "C2.+"),
  w("C2.-", "GC2.g"),
  w("JC2.j", "R5.1"),
  w("R5.2", "JC3.j"),
  w("JC3.j", "NFB.n"),
  w("JC3.j", "C3.+"),
  w("C3.-", "GC3.g"),
  w("JC3.j", "R6.1"),
  w("R6.2", "JC4.j"),
  w("JC4.j", "NFC.n"),
  w("JC4.j", "C4.+"),
  w("C4.-", "GC4.g"),
];

const schematic: Schematic = {
  title: "Weber 5C3P Octal Proluxe",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1850, y: 1000, width: 520, text: "Supply letters are the sheet's: A output transformer, B screens, C V1 and V2, D bias. The sheet prints no voltages. Cap values are in µF unless marked." },
    { id: "a2", x: 1850, y: 1060, width: 520, text: "5VAC winding marked not used on the sheet." },
  ],
};

const entry: AmpEntry = {
  slug: "weber-5c3p",
  name: "5C3P Octal Proluxe",
  maker: "Weber",
  family: "5C3P",
  code: "5C3P",
  years: "2005",
  era: "Kit",
  inspiredBy: "Fender Deluxe 5C3",
  summary:
    "Weber's higher-power take on the 5C3 Deluxe: the same octal preamp, interactive volumes, single tone control and paraphase inverter, driving two 6L6GCs with adjustable fixed bias instead of cathode-biased 6V6s. Copper cap rectifier and an output transformer with 2, 4 and 8Ω taps.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Weber's schematic dated August 14, 2005, a clean CAD drawing with every value legible. Check first: the later layout (Rev 01/21/10) adds a 1.5K grid stopper at each 6L6GC, which the schematic does not have; it is offered here as a mod. The layout also marks the fuse 2A where the schematic says 3A, and draws the 5V winding dashed to the WZ34's socket where the schematic marks it not used; the schematic is followed. Not on the sheet and left out: capacitor voltage ratings (except C14's 50V) and all voltages. 6N9P is a Russian equivalent of the 6SL7. The layout drawing (Rev 01/21/10) was used only as a cross-check and is not transcribed yet, so this entry has no layout. The Deluxe comparison is ours, not Weber's.",
  sources: [
    { file: "Amps1/Weber/Classic 50s American/5C3P/5C3P Octal Proluxe Schematic.jpg", contains: ["schematic", "notes"] },
    { file: "Amps1/Weber/Classic 50s American/5C3P/5C3P Octal Proluxe Layout.jpg", contains: ["layout", "notes"] },
  ],
  specs: {
    power: "Not stated (two 6L6GC, W404248 output transformer)",
    preamp: "2 × 6N9P (6SL7 type)",
    powerTubes: "2 × 6L6GC (push-pull, fixed bias)",
    rectifier: "WZ34 copper cap (solid state)",
    bias: "fixed",
    controls: "Volume (two), Tone; bias adjustment, power, standby",
    speaker: "8Ω as drawn; 2 and 4Ω taps",
    difficulty: 3,
    buildHours: "18–28",
    approxCost: "$550–850",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "WZ34 copper cap",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 2,
    board: "turret",
    standby: true,
    extraSteps: [
      {
        title: "Bias supply first",
        body: "Build the bias supply (D1, R21, C14, R20, R19) and confirm a negative voltage at both 6L6GC grids (pin 5) before the power tubes go in. C14's + end goes to ground.",
      },
      {
        title: "Match the speaker tap",
        body: "Use the yellow lead for 8Ω, green for 4Ω or white for 2Ω, and insulate the other two.",
      },
    ],
  }),
  biasing: standardBiasing({ method: "fixed", tube: "6L6GC", tubeCount: 2, platePin: "3", cathodePin: "8", adjust: "pot" }),
  mods: [
    {
      title: "Grid stoppers on the power tubes",
      body: "Weber's later layout (Rev 01/21/10) fits a 1.5K resistor in series with each 6L6GC grid, at the socket. They stop parasitic oscillation. The refs R22 and R23 are ours.",
      patch: {
        removeWires: [
          { a: "JGA.j", b: "V3.G1" },
          { a: "JGB.j", b: "V4.G1" },
        ],
        addParts: [
          { id: "mod-R22", kind: "resistor", x: 1520, y: 240, rot: 0, ref: "R22", value: "1.5K", role: "V3 grid stopper." },
          { id: "mod-R23", kind: "resistor", x: 1520, y: 680, rot: 0, ref: "R23", value: "1.5K", role: "V4 grid stopper." },
        ],
        addWires: [
          { id: "mod-gs-w1", a: "JGA.j", b: "mod-R22.1" },
          { id: "mod-gs-w2", a: "mod-R22.2", b: "V3.G1" },
          { id: "mod-gs-w3", a: "JGB.j", b: "mod-R23.1" },
          { id: "mod-gs-w4", a: "mod-R23.2", b: "V4.G1" },
        ],
      },
    },
  ],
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
