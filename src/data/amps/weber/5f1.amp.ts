/**
 * Weber 5F1: transcribed from Weber's own schematic (dated March 22, 2005),
 * Amps1/Weber/Classic 50s American/5F1/5F1 Schematic.jpg.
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

const parts: Part[] = [
  /* ---- Inputs and V1a ---- */
  c("jacksw", "J1", 60, 200, 0, "Input 2", "Input 2. Its switch joins its tip to input 1's when nothing is plugged in here."),
  gnd("GJ1", 90, 240),
  c("jacksw", "J2", 60, 340, 0, "Input 1", "Input 1. Its switch grounds the tip with no plug."),
  gnd("GW2", 120, 320),
  gnd("GJ2", 90, 380),
  jn("JA1", 140, 340),
  jn("JA2", 180, 340),
  c("resistor", "R1", 180, 390, 90, "1M", "Input grid-leak resistor."),
  gnd("GR1", 180, 430),
  c("resistor", "R2", 250, 200, 0, "68K", "Input 2 grid stopper."),
  c("resistor", "R3", 250, 340, 0, "68K", "Input 1 grid stopper."),
  jn("JG1", 310, 270),
  tri("V1a", 420, 270, 0, "12AX7B", "First gain stage."),
  jn("JK1", 420, 330),
  c("resistor", "R4", 420, 380, 90, "1.5K", "V1a cathode resistor."),
  gnd("GR4", 420, 420),
  c("ecap", "C7", 490, 380, 90, "25µF", "V1a cathode bypass.", { rating: "25V" }),
  gnd("GC1K", 490, 420),
  jn("JP1", 420, 180),
  c("resistor", "R5", 350, 180, 0, "100K", "V1a plate load."),
  nl("NC1", 300, 180, 180, "C"),

  /* ---- Volume ---- */
  c("capacitor", "C1", 640, 240, 90, ".022µF", "V1a coupling cap to the volume control."),
  c("pot", "R12", 640, 350, 90, "1M-A", "Volume control. The power switch is on the back of it."),
  gnd("GV", 640, 390),

  /* ---- V1b ---- */
  tri("V1b", 820, 270, 0, "12AX7B", "Second gain stage, driving the power tube. The negative feedback enters at its cathode."),
  jn("JK2", 820, 350),
  c("resistor", "R6", 820, 400, 90, "1.5K", "V1b cathode resistor."),
  gnd("GR6", 820, 440),
  jn("JP2", 820, 180),
  c("resistor", "R7", 750, 180, 0, "100K", "V1b plate load."),
  nl("NC2", 700, 180, 180, "C"),
  c("capacitor", "C2", 890, 180, 0, ".022µF", "V1b coupling cap to the power tube."),

  /* ---- Power stage ---- */
  jn("JG2", 1010, 270),
  c("resistor", "R9", 1010, 330, 90, "220K", "Power tube grid-leak resistor."),
  gnd("GR9", 1010, 370),
  c("pentode", "V2", 1130, 270, 0, "6V6GT", "Single-ended power tube, cathode biased.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  nl("NB1", 1200, 260, 0, "B"),
  jn("JK3", 1130, 340),
  c("resistor", "R8", 1130, 400, 90, "470", "Power tube cathode bias resistor.", { rating: "5W" }),
  gnd("GR8", 1130, 440),
  c("ecap", "C6", 1220, 400, 90, "25µF", "Power tube cathode bypass.", { rating: "25V" }),
  gnd("GCK", 1220, 440),
  c("resistor", "R13", 1230, 60, 0, "22K", "Negative feedback resistor, from the speaker output to V1b's cathode."),
  c("xfmr", "T2", 1420, 180, 0, "W022905", "Single-ended output transformer. Primary: blue (plate), red (B+). Secondary: green to the speaker, black common. The sheet gives no impedances.", {
    windings: [
      { side: "L", pins: ["BLU", "RED"], label: "Primary" },
      { side: "R", pins: ["GRN", "BLK"], label: "Sec." },
    ],
  }),
  nl("NA1", 1350, 240, 90, "A"),
  gnd("GOT", 1470, 220),
  jn("JO", 1540, 170),
  c("jack", "J3", 1660, 170, 0, "Speaker", "Speaker jack. The sheet draws it as a round pin-type jack.", { mirror: true }),
  gnd("GJ3", 1630, 210),

  /* ---- Mains and power transformer ---- */
  p("acin", "J4", 60, 710, 0, { ref: "J4", value: "AC cord", role: "3-prong mains connection; earth goes to the chassis." }),
  gnd("GAC", 50, 750),
  c("fuse", "F1", 150, 700, 0, "2A", "Mains fuse.", { rating: "slo-blo" }),
  c("switch", "S1", 240, 700, 0, "Power", "Power switch, on the back of the volume control."),
  c("xfmr", "T1", 420, 760, 0, "W022772", "Power transformer. The schematic marks both primary leads black (the layout's chart: black common, brown 120V, blue 125V, or 220V on the EU version). HV: red leads, red/yellow center tap. 6.3V: green, green/yellow center tap. The 5V winding (yellow) is marked not used.", {
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      { side: "R", pins: ["Y1", "Y2"], label: "5V" },
    ],
  }),
  gnd("GCT", 510, 700),
  gnd("GHT", 500, 770),
  c("block", "HT", 640, 770, 0, "Filaments, pilot", "To all filaments and the pilot lamp: V1 pins 4+5 and 9, V2 pins 2 and 7.", {
    blockPins: [
      { name: "a", side: "L", label: "" },
      { name: "b", side: "L", label: "" },
    ],
  }),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V3", 700, 620, 180, "WY3GT", "Weber copper cap: a solid-state plug-in for the 5Y3GT that needs no 5V heater supply.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  jn("JRO", 830, 690),
  jn("JFC3", 910, 690),
  c("ecap", "C3", 910, 740, 90, "16µF", "Node A filter cap (output transformer).", { rating: "450V" }),
  gnd("GFC3", 910, 780),
  nl("NSA", 910, 670, 270, "A"),
  c("resistor", "R10", 1000, 690, 0, "10K", "Dropping resistor to node B.", { rating: "2W" }),
  jn("JFC4", 1090, 690),
  c("ecap", "C4", 1090, 740, 90, "8µF", "Node B filter cap (screen).", { rating: "450V" }),
  gnd("GFC4", 1090, 780),
  nl("NSB", 1090, 670, 270, "B"),
  c("resistor", "R11", 1180, 690, 0, "22K", "Dropping resistor to node C.", { rating: "2W" }),
  jn("JFC5", 1270, 690),
  c("ecap", "C5", 1270, 740, 90, "8µF", "Node C filter cap (V1).", { rating: "450V" }),
  gnd("GFC5", 1270, 780),
  nl("NSC", 1270, 670, 270, "C"),
];

wn = 0;
const wires: Wire[] = [
  w("J1.T", "R2.1"),
  w("J1.S", "GJ1.g"),
  w("J1.SW", "JA1.j", [140, 180]),
  w("J2.T", "JA1.j"),
  w("J2.SW", "GW2.g"),
  w("J2.S", "GJ2.g"),
  w("JA1.j", "JA2.j"),
  w("JA2.j", "R1.1"),
  w("R1.2", "GR1.g"),
  w("JA2.j", "R3.1"),
  w("R2.2", "JG1.j", [310, 200]),
  w("R3.2", "JG1.j", [310, 340]),
  w("JG1.j", "V1a.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R4.1"),
  w("R4.2", "GR4.g"),
  w("JK1.j", "C7.+", [490, 330]),
  w("C7.-", "GC1K.g"),
  w("V1a.P", "JP1.j"),
  w("NC1.n", "R5.1"),
  w("R5.2", "JP1.j"),
  w("JP1.j", "C1.1", [640, 180]),
  w("C1.2", "R12.cw"),
  w("R12.ccw", "GV.g"),
  w("R12.w", "V1b.G", [720, 350], [720, 270]),
  w("V1b.K", "JK2.j"),
  w("JK2.j", "R6.1"),
  w("R6.2", "GR6.g"),
  w("V1b.P", "JP2.j"),
  w("NC2.n", "R7.1"),
  w("R7.2", "JP2.j"),
  w("JP2.j", "C2.1"),
  w("C2.2", "JG2.j", [1010, 180]),
  w("JG2.j", "V2.G1"),
  w("JG2.j", "R9.1"),
  w("R9.2", "GR9.g"),
  w("V2.G2", "NB1.n"),
  w("V2.K", "JK3.j"),
  w("JK3.j", "R8.1"),
  w("R8.2", "GR8.g"),
  w("JK3.j", "C6.+", [1220, 340]),
  w("C6.-", "GCK.g"),
  w("V2.P", "T2.BLU", [1130, 170]),
  w("T2.RED", "NA1.n", [1350, 190]),
  w("T2.BLK", "GOT.g"),
  w("T2.GRN", "JO.j"),
  w("JO.j", "J3.T"),
  w("J3.S", "GJ3.g"),
  w("JK2.j", "R13.1", [940, 350], [940, 60]),
  w("R13.2", "JO.j", [1540, 60]),
  w("J4.E", "GAC.g"),
  w("J4.L", "F1.1"),
  w("F1.2", "S1.1"),
  w("S1.2", "T1.P1", [320, 700], [320, 750]),
  w("J4.N", "T1.P2", [110, 720], [110, 770]),
  w("T1.HV1", "V3.P2", [680, 680]),
  w("T1.HV2", "V3.P1", [720, 720]),
  w("T1.HVCT", "GCT.g"),
  w("T1.HCT", "GHT.g"),
  w("T1.H1", "HT.a", [530, 750], [530, 760]),
  w("T1.H2", "HT.b", [530, 790], [530, 780]),
  w("V3.F1", "JRO.j", [710, 560], [830, 560]),
  w("JRO.j", "JFC3.j"),
  w("JFC3.j", "C3.+"),
  w("C3.-", "GFC3.g"),
  w("JFC3.j", "NSA.n"),
  w("JFC3.j", "R10.1"),
  w("R10.2", "JFC4.j"),
  w("JFC4.j", "C4.+"),
  w("C4.-", "GFC4.g"),
  w("JFC4.j", "NSB.n"),
  w("JFC4.j", "R11.1"),
  w("R11.2", "JFC5.j"),
  w("JFC5.j", "C5.+"),
  w("C5.-", "GFC5.g"),
  w("JFC5.j", "NSC.n"),
];

const schematic: Schematic = {
  title: "Weber 5F1",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 910, y: 850, width: 520, text: "Supply letters are the sheet's: A output transformer, B screen, C V1. The sheet prints no voltages. Cap values are in µF unless marked." },
    { id: "a2", x: 910, y: 910, width: 520, text: "5VAC winding not used with the WY3GT. To use a 5Y3GT tube rectifier, connect the 5VAC to pins 2 and 8 of the copper cap octal socket." },
  ],
};

const entry: AmpEntry = {
  slug: "weber-5f1",
  name: "5F1",
  maker: "Weber",
  family: "5F1",
  code: "5F1",
  years: "2005",
  era: "Kit",
  kit: { seller: "Weber", url: "https://www.tedweber.com/5f1-c-kt/" },
  inspiredBy: "Fender Champ 5F1",
  summary:
    "Weber's version of the tweed Champ 5F1, one of the simplest guitar amps there is: one 12AX7B, one cathode-biased 6V6GT and a single volume control, with negative feedback from the speaker. The rectifier is a copper cap, with a 5Y3GT as an option.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Weber's schematic (titled 5F1 Amp, Weber Version) dated March 22, 2005, a clean CAD drawing with every value legible. The layout (C. Sutton, 9/04) has the power switch ahead of the fuse where the schematic has the fuse first, and draws the 5V winding dashed to the WY3GT's socket where the schematic marks it not used; the schematic is followed. The schematic prints no voltages; the layout does, within 20%: +340V, +275V and +250V at the filter caps, +150V at both V1 plates, +1.5V at V1's cathodes and +18V at the 6V6GT's cathode. The output transformer's impedances are on neither drawing. The layout was used only as a cross-check and is not transcribed yet, so this entry has no layout. The Champ comparison is ours, not Weber's.",
  sources: [
    { file: "Amps1/Weber/Classic 50s American/5F1/5F1 Schematic.jpg", contains: ["schematic", "notes"] },
    { file: "Amps1/Weber/Classic 50s American/5F1/5F1 Layout.jpg", contains: ["layout", "notes"] },
  ],
  specs: {
    power: "Not stated (one 6V6GT, single-ended, W022905 output transformer)",
    preamp: "12AX7B",
    powerTubes: "1 × 6V6GT (single-ended, cathode bias)",
    rectifier: "WY3GT copper cap (solid state), or 5Y3GT",
    bias: "cathode",
    controls: "Volume (with power switch)",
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
  biasing: standardBiasing({ method: "cathode", tube: "6V6GT", tubeCount: 1, platePin: "3", cathodePin: "8", cathodeResistor: 470, typicalCathode: "≈ 18V (from Weber's layout)" }),
  mods: [
    {
      title: "5Y3GT tube rectifier",
      body: "Weber's own option, printed on the schematic: to use a 5Y3GT instead of the WY3GT copper cap, connect the transformer's 5VAC winding to pins 2 and 8 of the rectifier socket.",
      patch: {
        changeParts: [{ id: "V3", set: { value: "5Y3GT", role: "Tube rectifier, heated by the 5V winding." } }],
        addWires: [
          { id: "mod-tr-w1", a: "T1.Y1", b: "V3.F2", via: [[800, 820], [800, 540], [690, 540]] },
          { id: "mod-tr-w2", a: "T1.Y2", b: "JRO.j", via: [[830, 840]] },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "turret",
    octal: 2,
    noval: 1,
    knobs: 1,
    extra: [
      { item: "Switched input jacks", qty: 2 },
      { item: "Speaker jack", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
