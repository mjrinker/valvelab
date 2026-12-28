/**
 * Weber 5C1: transcribed from Weber's own schematic (dated May 29, 2005),
 * Amps1/Weber/Classic 50s American/5C1/5C1 Schematic.jpg.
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
const flip = { mirror: true }; // with rot 180: upside down, as the sheet draws the lower tubes

const parts: Part[] = [
  /* ---- Inputs and 6SJ7 preamp ---- */
  c("jacksw", "J1", 60, 200, 0, "Input 2", "Input marked 2 on the sheet (Low on the layout). Its switch contact is not connected."),
  gnd("G1", 90, 240),
  c("jacksw", "J2", 60, 360, 0, "Input 1", "Input marked 1 on the sheet (High on the layout). Its switch grounds the tip with no plug."),
  gnd("G2S", 120, 340),
  gnd("G2", 90, 400),
  c("resistor", "R3", 200, 200, 0, "75K", "Input 2 mixing resistor."),
  c("resistor", "R4", 200, 360, 0, "75K", "Input 1 mixing resistor."),
  jn("JM", 270, 280),
  c("capacitor", "C6", 330, 280, 0, ".022µF", "Input coupling cap."),
  jn("JG", 400, 280),
  c("resistor", "R5", 400, 330, 90, "5M", "6SJ7 grid-leak resistor: with the cathode grounded, grid current through it sets the bias."),
  gnd("GR5", 400, 370),
  c("pentode", "V1", 500, 280, 0, "6SJ7", "Pentode preamp stage. Pins 1 (shell), 3 (suppressor grid) and 5 (cathode) each go to ground: there is no cathode resistor.", { pinNums: { P: "8", G1: "4", G2: "6", K: "5" } }),
  gnd("GK1", 500, 340),
  jn("JP", 500, 90),
  c("resistor", "R2", 420, 90, 0, "250K", "6SJ7 plate load."),
  nl("NC1", 370, 90, 180, "C"),
  jn("JS", 610, 270),
  c("resistor", "R6", 610, 210, 90, "2M", "6SJ7 screen-grid resistor."),
  nl("NC2", 610, 160, 270, "C"),
  c("capacitor", "C7", 610, 330, 90, ".047µF", "6SJ7 screen bypass cap."),
  gnd("GC7", 610, 370),
  c("capacitor", "C1", 730, 170, 90, ".022µF", "Coupling cap to the volume control."),
  c("pot", "R1", 730, 280, 90, "1M-A", "Volume control, with the power switch S1 on the back."),
  gnd("GR1", 730, 330),

  /* ---- Power stage and output ---- */
  c("pentode", "V2", 870, 280, 0, "6V6GT", "Single-ended power tube, cathode biased.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  jn("JK", 870, 350),
  c("resistor", "R9", 870, 400, 90, "500", "6V6 cathode resistor: it sets the bias.", { rating: "5W" }),
  gnd("GR9", 870, 440),
  c("ecap", "C5", 950, 400, 90, "25µF", "6V6 cathode bypass.", { rating: "25V" }),
  gnd("GC5", 950, 440),
  nl("NB1", 940, 270, 0, "B"),
  c("ot", "T1", 1070, 220, 0, "W022905", "Output transformer. Primary: blue (plate), red (B+). Secondary: green to the speaker, black ground. The sheet gives no impedance."),
  nl("NA1", 1030, 260, 90, "A"),
  gnd("GT1", 1110, 260),
  c("jack", "J4", 1230, 200, 0, "Speaker", "Speaker output jack.", flip),
  gnd("GJ4", 1200, 240),

  /* ---- Mains, power transformer and rectifier ---- */
  p("acin", "J3", 60, 730, 0, { ref: "J3", value: "AC inlet", role: "3-prong mains connection; earth goes to the chassis." }),
  gnd("GAC", 50, 770),
  c("fuse", "F1", 150, 720, 0, "2A", "Mains fuse.", { rating: "slo-blo" }),
  c("switch", "S1", 240, 720, 0, "Power", "Power switch, on the back of the volume control (dashed link on the sheet)."),
  c("xfmr", "T2", 420, 780, 0, "W022772", "Power transformer. Both primary leads are marked black on the schematic (the layout's chart: black common, brown 120V, blue 125V or 220V). HV: red leads to the rectifier, red/yellow center tap. The 5V winding (yellow) is not used with the WY3GT.", {
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      { side: "R", pins: ["Y1", "Y2"], label: "5V" },
    ],
  }),
  gnd("GCT", 520, 720),
  gnd("GHT", 500, 790),
  c("block", "HT", 640, 790, 0, "Filaments + pilot lamp", "6.3VAC to all filaments and the pilot lamp: V1 on pins 2 and 7, V2 on pins 2 and 7.", {
    blockPins: [
      { name: "a", side: "L", label: "" },
      { name: "b", side: "L", label: "" },
    ],
  }),
  c("rectifier", "V3", 1000, 600, 180, "WY3GT", "Weber copper cap: a solid-state plug-in for the 5Y3GT that needs no 5V heater supply.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  jn("JRO", 1110, 720),

  /* ---- Filter string ---- */
  jn("JC2", 1190, 720),
  nl("NFA", 1190, 700, 270, "A"),
  c("ecap", "C2", 1190, 770, 90, "16µF", "Node A filter cap (output transformer).", { rating: "450V" }),
  gnd("GC2", 1190, 810),
  c("resistor", "R8", 1280, 720, 0, "500", "Dropping resistor from node A to node B.", { rating: "5W" }),
  jn("JC3", 1370, 720),
  nl("NFB", 1370, 700, 270, "B"),
  c("ecap", "C3", 1370, 770, 90, "8µF", "Node B filter cap (6V6 screen).", { rating: "450V" }),
  gnd("GC3", 1370, 810),
  c("resistor", "R7", 1460, 720, 0, "25K", "Dropping resistor from node B to node C.", { rating: "1W" }),
  jn("JC4", 1550, 720),
  nl("NFC", 1550, 700, 270, "C"),
  c("ecap", "C4", 1550, 770, 90, "8µF", "Node C filter cap (6SJ7).", { rating: "450V" }),
  gnd("GC4", 1550, 810),
];

wn = 0;
const wires: Wire[] = [
  // Inputs and 6SJ7 preamp
  // Power stage and output
  w("J1.T", "R3.1"),
  w("J1.S", "G1.g"),
  w("J2.T", "R4.1"),
  w("J2.SW", "G2S.g"),
  w("J2.S", "G2.g"),
  w("R3.2", "JM.j", [270, 200]),
  w("R4.2", "JM.j", [270, 360]),
  w("JM.j", "C6.1"),
  w("C6.2", "JG.j"),
  w("JG.j", "R5.1"),
  w("R5.2", "GR5.g"),
  w("JG.j", "V1.G1"),
  w("V1.K", "GK1.g"),
  w("V1.P", "JP.j"),
  w("NC1.n", "R2.1"),
  w("R2.2", "JP.j"),
  w("V1.G2", "JS.j"),
  w("JS.j", "R6.2"),
  w("R6.1", "NC2.n"),
  w("JS.j", "C7.1"),
  w("C7.2", "GC7.g"),
  w("JP.j", "C1.1", [730, 90]),
  w("C1.2", "R1.cw"),
  w("R1.ccw", "GR1.g"),
  w("R1.w", "V2.G1"),
  w("V2.K", "JK.j"),
  w("JK.j", "R9.1"),
  w("R9.2", "GR9.g"),
  w("JK.j", "C5.+", [950, 350]),
  w("C5.-", "GC5.g"),
  w("V2.G2", "NB1.n"),
  w("V2.P", "T1.P", [870, 200]),
  w("T1.BP", "NA1.n"),
  w("T1.S2", "GT1.g"),
  w("T1.S1", "J4.T"),
  w("J4.S", "GJ4.g"),
  // Mains, power transformer and rectifier
  w("J3.E", "GAC.g"),
  w("J3.L", "F1.1"),
  w("F1.2", "S1.1"),
  w("S1.2", "T2.P1", [320, 720], [320, 770]),
  w("J3.N", "T2.P2", [110, 740], [110, 790]),
  w("T2.HVCT", "GCT.g"),
  w("T2.HCT", "GHT.g"),
  w("T2.H1", "HT.a", [530, 770], [530, 780]),
  w("T2.H2", "HT.b", [530, 810], [530, 800]),
  w("T2.HV1", "V3.P2", [980, 700]),
  w("T2.HV2", "V3.P1", [1020, 740]),
  w("V3.F1", "JRO.j", [1010, 540], [1110, 540]),
  // Filter string
  w("JRO.j", "JC2.j"),
  w("JC2.j", "NFA.n"),
  w("JC2.j", "C2.+"),
  w("C2.-", "GC2.g"),
  w("JC2.j", "R8.1"),
  w("R8.2", "JC3.j"),
  w("JC3.j", "NFB.n"),
  w("JC3.j", "C3.+"),
  w("C3.-", "GC3.g"),
  w("JC3.j", "R7.1"),
  w("R7.2", "JC4.j"),
  w("JC4.j", "NFC.n"),
  w("JC4.j", "C4.+"),
  w("C4.-", "GC4.g"),
];

const schematic: Schematic = {
  title: "Weber 5C1",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1350, y: 60, width: 520, text: "Supply letters are the sheet's: A output transformer, B 6V6 screen, C 6SJ7. The sheet prints no voltages. Cap values are in µF." },
    { id: "a2", x: 1350, y: 120, width: 520, text: "5VAC winding not used with the WY3GT. To use a 5Y3GT tube rectifier, connect the 5VAC to pins 2 and 8 of the copper cap octal socket." },
  ],
};

const entry: AmpEntry = {
  slug: "weber-5c1",
  name: "5C1",
  maker: "Weber",
  family: "5C1",
  code: "5C1",
  years: "2005",
  era: "Kit",
  inspiredBy: "Fender Champ 5C1",
  summary:
    "Weber's version of the 5C1 Champ: a 6SJ7 pentode preamp with grid-leak bias, one volume control and a single cathode-biased 6V6GT, on a copper cap rectifier.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Weber's schematic (titled 5C1 Amp, Weber Version) dated May 29, 2005, a clean CAD drawing with every value legible. The sheet has a leftover note, 'On the 12AX7B, tie pins 4 and 5 together', which does not apply: this amp has no 12AX7B. The sheet grounds 6SJ7 pins 1, 3 and 5; the symbol here shows them as one cathode and suppressor connection. The pilot lamp is only mentioned in a note on the sheet, so it is part of the filament block here. The 5V winding is marked not used on the schematic but is drawn dashed to the WY3GT's socket on the layout; the schematic is followed. Not on the sheet and left out: all voltages and the output transformer's impedance. The layout drawing (Rev 12-16-06) was used only as a cross-check and is not transcribed yet, so this entry has no layout.",
  sources: [
    { file: "Amps1/Weber/Classic 50s American/5C1/5C1 Schematic.jpg", contains: ["schematic", "notes"] },
    { file: "Amps1/Weber/Classic 50s American/5C1/5C1 Layout.jpg", contains: ["layout", "notes"] },
  ],
  specs: {
    power: "Not stated (one 6V6GT, single-ended, W022905 output transformer)",
    preamp: "6SJ7",
    powerTubes: "1 × 6V6GT (single-ended, cathode bias)",
    rectifier: "WY3GT copper cap (solid state), or 5Y3GT",
    bias: "cathode",
    controls: "Volume with power switch",
    speaker: "Not stated (green lead)",
    difficulty: 1,
    buildHours: "8–14",
    approxCost: "$300–500",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "WY3GT copper cap",
    bias: "cathode",
    powerTube: "6V6GT",
    powerTubeCount: 1,
    board: "turret",
  }),
  biasing: standardBiasing({ method: "cathode", tube: "6V6GT", tubeCount: 1, platePin: "3", cathodePin: "8", cathodeResistor: 500 }),
  mods: [
    {
      title: "5Y3GT tube rectifier",
      body: "Weber's own option, printed on the schematic: to use a 5Y3GT instead of the WY3GT copper cap, connect the transformer's 5VAC winding to pins 2 and 8 of the rectifier socket.",
      patch: {
        changeParts: [{ id: "V3", set: { value: "5Y3GT", role: "Tube rectifier, heated by the 5V winding." } }],
        addWires: [
          { id: "mod-tr-w1", a: "T2.Y1", b: "V3.F2", via: [[950, 840], [950, 540], [990, 540]] },
          { id: "mod-tr-w2", a: "T2.Y2", b: "JRO.j", via: [[1110, 860]] },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "turret",
    octal: 3,
    knobs: 1,
    extra: [
      { item: "Switched input jacks", qty: 2 },
      { item: "Speaker jack", qty: 1 },
      { item: "Pilot lamp and holder", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
