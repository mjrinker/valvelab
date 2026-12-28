/**
 * Weber 5F2H: transcribed from Weber's own schematic (dated March 31, 2007),
 * Amps1/Weber/Weber Original/5F2H/5F2H Schematic.jpg.
 *
 * Reference designators are the sheet's; its power transformer and choke have none
 * (T1 and L1 here). The layout drawing is not transcribed: see verificationNote.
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

const parts: Part[] = [
  /* ---- Inputs and V1a ---- */
  c("jacksw", "J3", 60, 200, 0, "Input 2", "Input 2. Its switch contact joins its tip to input 1's when nothing is plugged in here."),
  gnd("G1", 90, 240),
  c("jacksw", "J4", 60, 360, 0, "Input 1", "Input 1. Its switch grounds the tip with no plug."),
  gnd("G2", 120, 340),
  gnd("G3", 90, 400),
  jn("JN1", 140, 360),
  jn("JN2", 200, 360),
  c("resistor", "R2", 200, 410, 90, "4.7M", "Input grid-leak resistor."),
  gnd("G4", 200, 450),
  c("resistor", "R3", 200, 280, 90, "100K", "Between the two input jacks: grid stopper for input 1 when input 2 is also in use."),
  jn("JN3", 200, 200),
  jn("JG1", 290, 200),
  tri("V1a", 390, 300, 0, "12AX7B", "First gain stage. The lead from the input jacks to its grid is shielded."),
  jn("JK1", 390, 370),
  c("resistor", "R4", 390, 420, 90, "2.2K", "V1a cathode resistor."),
  gnd("G5", 390, 460),
  c("ecap", "C1", 460, 420, 90, "25µF", "V1a cathode bypass.", { rating: "25V" }),
  gnd("G6", 460, 460),
  jn("JP1", 390, 80),
  c("resistor", "R17", 320, 80, 0, "150K", "V1a plate load."),
  nl("NC1", 270, 80, 180, "C"),
  c("resistor", "R6", 490, 140, 0, "4.7M", "Feedback from V1a's plate (after C10) to its grid."),
  c("capacitor", "C10", 490, 80, 0, ".1µF", "V1a coupling cap."),

  /* ---- Tone and volume ---- */
  jn("JX1", 590, 80),
  jn("JX2", 590, 140),
  c("resistor", "R7", 660, 80, 0, "270K", "Bass side of the tone control: with C3 it passes the lows."),
  jn("JY", 750, 80),
  c("capacitor", "C3", 830, 80, 0, ".0068µF", "Shunts highs to ground on the bass side of the tone control."),
  gnd("G7", 880, 80),
  c("capacitor", "C2", 590, 200, 90, ".0033µF", "Treble side of the tone control: with R16 it passes the highs."),
  jn("JZ", 660, 260),
  c("resistor", "R16", 660, 310, 90, "270K", "Treble side of the tone control, to ground."),
  gnd("G8", 660, 350),
  c("pot", "R8", 750, 170, 90, "2MA", "Tone control: blends between the bass and treble networks."),
  c("pot", "R5", 870, 310, 90, "1MA", "Volume control."),
  gnd("G9", 870, 350),

  /* ---- V1b ---- */
  tri("V1b", 1010, 310, 0, "12AX7B", "Second gain stage, driving the power tube."),
  jn("JK2", 1010, 370),
  c("resistor", "R9", 1010, 420, 90, "2.2K", "V1b cathode resistor."),
  gnd("G10", 1010, 460),
  c("ecap", "C4", 1080, 420, 90, "25µF", "V1b cathode bypass.", { rating: "25V" }),
  gnd("G11", 1080, 460),
  jn("JP2", 1010, 240),
  c("resistor", "R15", 1010, 190, 90, "150K", "V1b plate load."),
  nl("NC2", 1010, 150, 270, "C"),
  c("capacitor", "C6", 1090, 240, 0, ".1µF", "V1b coupling cap to the power tube."),

  /* ---- Power stage ---- */
  jn("JG2", 1190, 300),
  c("capacitor", "C11", 1190, 350, 90, ".0033µF", "Shunts the highest frequencies to ground at the power tube's input."),
  gnd("G12", 1190, 390),
  jn("JG3", 1270, 300),
  c("resistor", "R1", 1270, 350, 90, "220K", "Power tube grid-leak resistor."),
  gnd("G13", 1270, 390),
  c("resistor", "R12", 1350, 300, 0, "2.7K", "Power tube grid stopper."),
  c("pentode", "V2", 1460, 300, 0, "KT66", "Single-ended power tube, cathode biased.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  c("resistor", "R10", 1570, 290, 0, "470", "Screen resistor."),
  nl("NB1", 1620, 290, 0, "B"),
  jn("JK3", 1460, 370),
  nl("ND1", 1430, 370, 180, "D"),
  c("resistor", "R11", 1460, 420, 90, "270", "Power tube cathode bias resistor.", { rating: "5W" }),
  gnd("G14", 1460, 460),
  c("ecap", "C5", 1540, 420, 90, "50µF", "Power tube cathode bypass.", { rating: "150V" }),
  gnd("G15", 1540, 460),
  c("xfmr", "T2", 1790, 250, 0, "WSE15", "Single-ended output transformer. Primary: blue (plate), brown (B+). Secondary: gray 16Ω, yellow 8Ω, green 4Ω, white 2Ω, black common.", {
    windings: [
      { side: "L", pins: ["BLU", "BRN"], label: "Primary" },
      { side: "R", pins: ["16", "8", "4", "2", "COM"], label: "Sec." },
    ],
  }),
  nl("NA1", 1710, 300, 90, "A"),
  gnd("G16", 1840, 290),
  c("jack", "J2", 2000, 250, 0, "Speaker", "Speaker jack. The sheet leaves its lead as an arrow, to join the tap that matches the speaker; it is drawn on 4Ω (green), as on Weber's layout.", { mirror: true }),
  gnd("G17", 1970, 290),

  /* ---- Mains and power transformer ---- */
  p("acin", "J1", 60, 710, 0, { ref: "J1", value: "AC cord", role: "3-prong mains connection; earth goes to the chassis." }),
  gnd("G18", 50, 750),
  c("fuse", "F1", 150, 700, 0, "1A", "Mains fuse.", { rating: "slo-blo" }),
  c("switch", "S1", 240, 700, 0, "Power", "Power switch. It feeds whichever primary lead suits the line voltage."),
  c("xfmr", "T1", 420, 760, 0, "W022772", "Power transformer (the part number is from Weber's layout; the schematic gives none). US primary: blue 125V, brown 120V, black common. EU version: gray 240V, blue 220V, brown 120V, black 0V. HV: red leads, red/yellow center tap.", {
    windings: [
      { side: "L", pins: ["125", "120", "COM"], label: "125/120/0" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      { side: "R", pins: ["Y1", "Y2"], label: "5V" },
    ],
  }),
  gnd("G19", 510, 700),
  c("block", "HT", 640, 770, 0, "All filaments", "To all filaments: V1 pins 4+5 and 9, V2 pins 2 and 7.", {
    blockPins: [
      { name: "a", side: "L", label: "" },
      { name: "b", side: "L", label: "" },
    ],
  }),
  c("resistor", "R18", 560, 870, 0, "100", "Ties the heater center tap to the power tube's cathode (node D), which holds the heaters at a small positive voltage to cut hum."),
  nl("ND2", 610, 870, 0, "D"),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V3", 700, 620, 180, "WZ34", "Weber copper cap: a solid-state plug-in for the GZ34 that needs no 5V heater supply.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  c("choke", "L1", 870, 690, 0, "W014684", "Filter choke, straight after the rectifier (choke input: there is no filter cap before it)."),
  jn("JA", 960, 690),
  nl("NA2", 960, 670, 270, "A"),
  c("ecap", "C7", 960, 730, 90, "40µF", "Node A filter cap (output transformer).", { rating: "450V" }),
  gnd("G20", 960, 770),
  c("resistor", "R13", 1050, 690, 0, "2.7K", "Dropping resistor to node B.", { rating: "2W" }),
  jn("JB", 1140, 690),
  nl("NB2", 1140, 670, 270, "B"),
  c("ecap", "C8", 1140, 730, 90, "20µF", "Node B filter cap (screen).", { rating: "450V" }),
  gnd("G21", 1140, 770),
  c("resistor", "R14", 1230, 690, 0, "27K", "Dropping resistor to node C.", { rating: "2W" }),
  jn("JC", 1320, 690),
  nl("NC3", 1320, 670, 270, "C"),
  c("ecap", "C9", 1320, 730, 90, "20µF", "Node C filter cap (V1).", { rating: "450V" }),
  gnd("G22", 1320, 770),
];

wn = 0;
const wires: Wire[] = [
  // inputs, V1a
  w("J3.T", "JN3.j"),
  w("J3.S", "G1.g"),
  w("J3.SW", "JN1.j", [140, 180]),
  w("J4.T", "JN1.j"),
  w("J4.SW", "G2.g"),
  w("J4.S", "G3.g"),
  w("JN1.j", "JN2.j"),
  w("JN2.j", "R2.1"),
  w("R2.2", "G4.g"),
  w("JN3.j", "R3.1"),
  w("R3.2", "JN2.j"),
  w("JN3.j", "JG1.j"),
  w("JG1.j", "V1a.G", [290, 300]),
  w("JG1.j", "R6.1", [290, 140]),
  w("R6.2", "JX2.j"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R4.1"),
  w("R4.2", "G5.g"),
  w("JK1.j", "C1.+", [460, 370]),
  w("C1.-", "G6.g"),
  w("V1a.P", "JP1.j"),
  w("NC1.n", "R17.1"),
  w("R17.2", "JP1.j"),
  w("JP1.j", "C10.1"),
  w("C10.2", "JX1.j"),
  // tone, volume
  w("JX1.j", "JX2.j"),
  w("JX1.j", "R7.1"),
  w("R7.2", "JY.j"),
  w("JY.j", "C3.1"),
  w("C3.2", "G7.g"),
  w("JX2.j", "C2.1"),
  w("C2.2", "JZ.j", [590, 260]),
  w("JZ.j", "R16.1"),
  w("R16.2", "G8.g"),
  w("JY.j", "R8.cw"),
  w("R8.ccw", "JZ.j", [750, 260]),
  w("R8.w", "R5.cw", [870, 170]),
  w("R5.ccw", "G9.g"),
  w("R5.w", "V1b.G"),
  // V1b
  w("V1b.K", "JK2.j"),
  w("JK2.j", "R9.1"),
  w("R9.2", "G10.g"),
  w("JK2.j", "C4.+", [1080, 370]),
  w("C4.-", "G11.g"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R15.2"),
  w("R15.1", "NC2.n"),
  w("JP2.j", "C6.1"),
  w("C6.2", "JG2.j", [1190, 240]),
  // power stage
  w("JG2.j", "C11.1"),
  w("C11.2", "G12.g"),
  w("JG2.j", "JG3.j"),
  w("JG3.j", "R1.1"),
  w("R1.2", "G13.g"),
  w("JG3.j", "R12.1"),
  w("R12.2", "V2.G1"),
  w("V2.G2", "R10.1"),
  w("R10.2", "NB1.n"),
  w("V2.K", "JK3.j"),
  w("JK3.j", "ND1.n"),
  w("JK3.j", "R11.1"),
  w("R11.2", "G14.g"),
  w("JK3.j", "C5.+", [1540, 370]),
  w("C5.-", "G15.g"),
  w("V2.P", "T2.BLU", [1460, 240]),
  w("T2.BRN", "NA1.n", [1710, 260]),
  w("T2.4", "J2.T"),
  w("J2.S", "G17.g"),
  w("T2.COM", "G16.g"),
  // mains, transformer, rectifier
  w("J1.E", "G18.g"),
  w("J1.L", "F1.1"),
  w("F1.2", "S1.1"),
  w("S1.2", "T1.120", [320, 700], [320, 760]),
  w("J1.N", "T1.COM", [110, 720], [110, 780]),
  w("T1.HV1", "V3.P2", [680, 680]),
  w("T1.HV2", "V3.P1", [720, 720]),
  w("T1.HVCT", "G19.g"),
  w("T1.H1", "HT.a", [530, 750], [530, 760]),
  w("T1.H2", "HT.b", [530, 790], [530, 780]),
  w("T1.HCT", "R18.1", [500, 770], [500, 870]),
  w("R18.2", "ND2.n"),
  // filter string
  w("V3.F1", "L1.1", [710, 560], [800, 560], [800, 690]),
  w("L1.2", "JA.j"),
  w("JA.j", "NA2.n"),
  w("JA.j", "C7.+"),
  w("C7.-", "G20.g"),
  w("JA.j", "R13.1"),
  w("R13.2", "JB.j"),
  w("JB.j", "NB2.n"),
  w("JB.j", "C8.+"),
  w("C8.-", "G21.g"),
  w("JB.j", "R14.1"),
  w("R14.2", "JC.j"),
  w("JC.j", "NC3.n"),
  w("JC.j", "C9.+"),
  w("C9.-", "G22.g"),
];

const schematic: Schematic = {
  title: "Weber 5F2H",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 960, y: 840, width: 520, text: "Letters are the sheet's: A output transformer, B screen, C V1, D power tube cathode (heater center tap). The sheet prints no voltages. 5VAC winding not used." },
    { id: "a2", x: 960, y: 900, width: 520, text: "The sheet leaves the power switch's lead as an arrow, to join the transformer's 125V or 120V primary lead; it is drawn here on 120V." },
  ],
};

const entry: AmpEntry = {
  slug: "weber-5f2h",
  name: "5F2H",
  maker: "Weber",
  family: "5F2H",
  code: "5F2H",
  years: "2007",
  era: "Kit",
  kit: { seller: "Weber", url: "https://www.tedweber.com/5f2h-c-kt/" },
  summary:
    "Weber's own single-ended kit with one KT66: a 12AX7B preamp with volume and a tone control that blends between a bass and a treble network, local feedback around the first stage, a choke-input supply on a copper cap rectifier, and a multi-tap output transformer.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Weber's schematic dated March 31, 2007, a clean CAD drawing with every value legible. The layout drawing (Rev 03-30-07) was used only as a cross-check and is not transcribed yet, so this entry has no layout. Check the speaker connection first: the sheet leaves the speaker jack's lead as an open arrow beside the 16, 8, 4 and 2Ω taps, and it is drawn here on 4Ω because the layout wires it there. The power transformer and choke have no reference on the sheet (T1 and L1 here), and the transformer's part number W022772 is from the layout. The 5V winding is marked not used on the schematic but is wired to the WZ34's socket on the layout; the schematic is followed. Not on the sheet and left out: the wattage of R10 and R18 (the layout marks them 470-5 and 100-2) and all voltages. The 125V/120V primary choice is left open on the sheet (drawn on 120V).",
  sources: [
    { file: "Amps1/Weber/Weber Original/5F2H/5F2H Schematic.jpg", contains: ["schematic", "notes"] },
    { file: "Amps1/Weber/Weber Original/5F2H/5F2H Layout.jpg", contains: ["layout", "notes"] },
  ],
  specs: {
    power: "Not stated (one KT66, single-ended, WSE15 output transformer)",
    preamp: "12AX7B",
    powerTubes: "1 × KT66 (single-ended, cathode bias)",
    rectifier: "WZ34 copper cap (solid state)",
    bias: "cathode",
    controls: "Volume, Tone; power",
    speaker: "4Ω as drawn; 2, 8 and 16Ω taps",
    difficulty: 2,
    buildHours: "12–20",
    approxCost: "$400–650",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "WZ34 copper cap",
    bias: "cathode",
    powerTube: "KT66",
    powerTubeCount: 1,
    board: "turret",
    extraSteps: [
      {
        title: "Raised heater center tap",
        body: "The heater center tap (green/yellow) does not go to ground: it goes through R18 (100 ohms) to the KT66's cathode, pin 8. Never ground either heater lead.",
      },
      {
        title: "Match the speaker tap",
        body: "Connect the speaker jack to the output transformer lead that matches your speaker: gray 16Ω, yellow 8Ω, green 4Ω, white 2Ω. Insulate the unused leads.",
      },
    ],
  }),
  biasing: standardBiasing({ method: "cathode", tube: "KT66", tubeCount: 1, platePin: "3", cathodePin: "8", cathodeResistor: 270 }),
  mods: [],
  extraBom: standardHardware({
    board: "turret",
    octal: 2,
    noval: 1,
    knobs: 2,
    extra: [
      { item: "Switched input jacks", qty: 2 },
      { item: "Speaker jack", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
