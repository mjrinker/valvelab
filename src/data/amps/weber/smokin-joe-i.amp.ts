/**
 * Weber Smokin' Joe I: transcribed from Weber's own schematic (dated November 1, 2006),
 * Amps1/Weber/Weber Original/Smokin' Joe I/Smokin' Joe I Schematic.jpg.
 *
 * Reference designators are the sheet's. The layout drawing is not transcribed:
 * see verificationNote.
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
  /* ---- Input and V1a ---- */
  c("jacksw", "J1", 60, 280, 0, "Input", "Input jack. Its switch grounds the tip with no plug."),
  gnd("G1", 120, 260),
  gnd("G2", 90, 320),
  c("resistor", "R2", 170, 280, 0, "68K", "Input grid stopper."),
  jn("JG1", 240, 280),
  c("resistor", "R1", 240, 330, 90, "1M", "Input grid-leak resistor (on the grid side of R2, as drawn)."),
  gnd("G3", 240, 370),
  tri("V1a", 350, 280, 0, "12AX7B", "First gain stage."),
  jn("JK1", 350, 340),
  c("resistor", "R3", 350, 380, 90, "1.5K", "V1a cathode resistor."),
  gnd("G4", 350, 420),
  c("ecap", "C4", 420, 380, 90, ".68µF", "V1a cathode bypass: small, so it boosts mostly the upper range.", { rating: "25V" }),
  gnd("G5", 420, 420),
  jn("JP1", 350, 220),
  c("resistor", "R4", 350, 170, 90, "100K", "V1a plate load."),
  nl("NC1", 350, 120, 270, "C"),
  c("capacitor", "C1", 430, 220, 0, ".022µF", "V1a coupling cap to the tone and volume controls."),

  /* ---- Tone and volume ---- */
  jn("JV", 560, 220),
  c("pot", "R6", 660, 220, 270, "1ML", "Tone control: one end sends highs to ground through C2, the other feeds highs around the volume control through C3."),
  c("capacitor", "C2", 760, 200, 90, ".0047µF", "Tone cap to ground: cuts the highs."),
  gnd("G6", 760, 240),
  c("capacitor", "C3", 660, 300, 90, "500pF", "Bright cap to the volume control's wiper."),
  c("pot", "R7", 560, 380, 90, "1MA", "Volume control, with the power switch (S1) on its shaft."),
  gnd("G7", 560, 420),
  jn("JW", 660, 380),

  /* ---- V1b ---- */
  tri("V1b", 840, 380, 0, "12AX7B", "Second gain stage, driving the power tube."),
  jn("JK2", 840, 440),
  c("resistor", "R8", 840, 490, 90, "820", "V1b cathode resistor."),
  gnd("G8", 840, 530),
  c("ecap", "C5", 910, 490, 90, "2.2µF", "V1b cathode bypass."),
  gnd("G9", 910, 530),
  jn("JP2", 840, 320),
  c("resistor", "R5", 840, 270, 90, "100K", "V1b plate load."),
  nl("NC2", 840, 220, 270, "C"),
  c("capacitor", "C6", 920, 320, 0, ".015µF", "V1b coupling cap to the master volume."),
  c("pot", "R12", 1030, 370, 90, "500KA", "Master volume, ahead of the power tube.", { panel: "Master Vol." }),
  gnd("G10", 1030, 410),

  /* ---- Power stage ---- */
  jn("JG2", 1110, 370),
  c("resistor", "R13", 1110, 420, 90, "470K", "Power tube grid-leak resistor."),
  gnd("G11", 1110, 460),
  c("pentode", "V2", 1220, 370, 0, "EL84", "Single-ended power tube, cathode biased. Its suppressor grid is tied to the cathode, inside the tube on pin 3.", {
    pinNums: { P: "7", G1: "2", G2: "9", K: "3" },
  }),
  nl("NB1", 1300, 360, 0, "B"),
  jn("JK3", 1220, 430),
  c("resistor", "R14", 1220, 480, 90, "250", "Power tube cathode bias resistor. It runs hot: space it off the board.", { rating: "5W" }),
  gnd("G12", 1220, 520),
  c("ecap", "C10", 1300, 480, 90, "50µF", "Power tube cathode bypass.", { rating: "25V" }),
  gnd("G13", 1300, 520),
  c("xfmr", "T2", 1460, 300, 0, "W022913", "Single-ended output transformer. Primary: blue (plate), brown (B+); the red center lead is not used. Secondary: green 8Ω, black common.", {
    windings: [
      { side: "L", pins: ["BLU", "RED", "BRN"], label: "Primary" },
      { side: "R", pins: ["GRN", "BLK"], label: "8Ω" },
    ],
  }),
  nl("NA1", 1390, 350, 90, "A"),
  gnd("G14", 1510, 330),
  c("jack", "J2", 1650, 290, 0, "Speaker", "Speaker jack, 8 ohms.", { mirror: true }),
  gnd("G15", 1620, 330),

  /* ---- Mains and power transformer ---- */
  p("acin", "J3", 60, 710, 0, { ref: "J3", value: "AC cord", role: "3-prong mains connection; earth goes to the chassis." }),
  gnd("G16", 50, 750),
  c("fuse", "F1", 150, 700, 0, "1A", "Mains fuse.", { rating: "slo-blo" }),
  c("switch", "S1", 240, 700, 0, "Power", "Power switch, on the back of the volume control. It feeds whichever primary lead suits the line voltage."),
  c("xfmr", "T1", 420, 760, 0, "W025130", "Power transformer. US primary: blue 125V, brown 120V, black common. EU version: gray 240V, blue 220V, brown 120V, black common. HV: red/white taps to the rectifier, red/yellow center tap; the red and red/blue leads are not used.", {
    windings: [
      { side: "L", pins: ["125", "120", "COM"], label: "125/120/0" },
      { side: "R", pins: ["HV1", "RW1", "RB", "HVCT", "RW2", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      { side: "R", pins: ["Y1", "Y2"], label: "5V" },
    ],
  }),
  gnd("G17", 510, 710),
  gnd("G18", 500, 800),
  c("block", "HT", 640, 800, 0, "Filaments, pilot", "To all filaments and the pilot lamp: V1 pins 4+5 (tied together) and 9, V2 pins 4 and 5.", {
    blockPins: [
      { name: "a", side: "L", label: "" },
      { name: "b", side: "L", label: "" },
    ],
  }),

  /* ---- Rectifier and filter string ---- */
  c("diode", "D1", 590, 670, 0, "", "Rectifier diode, first of a series pair. The sheet gives no type."),
  c("diode", "D2", 680, 670, 0, "", "Rectifier diode, second of a series pair. The sheet gives no type."),
  c("diode", "D3", 590, 730, 0, "", "Rectifier diode, first of a series pair. The sheet gives no type."),
  c("diode", "D4", 680, 730, 0, "", "Rectifier diode, second of a series pair. The sheet gives no type."),
  jn("JD", 750, 700),
  c("resistor", "R15", 820, 700, 0, "240", "Series resistor after the rectifier. It runs hot: space it off the board.", { rating: "10W" }),
  jn("JA", 900, 700),
  nl("NA2", 900, 680, 270, "A"),
  c("ecap", "C7", 900, 740, 90, "40µF", "Node A filter cap (output transformer).", { rating: "450V" }),
  gnd("G19", 900, 780),
  c("resistor", "R9", 990, 700, 0, "4.7K", "Dropping resistor to the screen supply.", { rating: "2W" }),
  jn("JB", 1080, 700),
  c("resistor", "R11", 1080, 650, 90, "1K", "Screen resistor for the EL84, to node B.", { rating: "2W" }),
  nl("NB2", 1080, 610, 270, "B"),
  c("ecap", "C8", 1080, 740, 90, "40µF", "Screen supply filter cap.", { rating: "450V" }),
  gnd("G20", 1080, 780),
  c("resistor", "R10", 1170, 700, 0, "10K", "Dropping resistor to node C.", { rating: "2W" }),
  jn("JC", 1260, 700),
  nl("NC3", 1260, 680, 270, "C"),
  c("ecap", "C9", 1260, 740, 90, "40µF", "Node C filter cap (V1).", { rating: "450V" }),
  gnd("G21", 1260, 780),
];

wn = 0;
const wires: Wire[] = [
  // input, V1a
  w("J1.SW", "G1.g"),
  w("J1.S", "G2.g"),
  w("J1.T", "R2.1"),
  w("R2.2", "JG1.j"),
  w("JG1.j", "R1.1"),
  w("R1.2", "G3.g"),
  w("JG1.j", "V1a.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R3.1"),
  w("R3.2", "G4.g"),
  w("JK1.j", "C4.+", [420, 340]),
  w("C4.-", "G5.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R4.2"),
  w("R4.1", "NC1.n"),
  w("JP1.j", "C1.1"),
  // tone, volume
  w("C1.2", "JV.j"),
  w("JV.j", "R6.w"),
  w("R6.ccw", "C2.1", [660, 170]),
  w("C2.2", "G6.g"),
  w("R6.cw", "C3.1"),
  w("C3.2", "JW.j"),
  w("JV.j", "R7.cw"),
  w("R7.ccw", "G7.g"),
  w("R7.w", "JW.j"),
  // V1b, master volume
  w("JW.j", "V1b.G"),
  w("V1b.K", "JK2.j"),
  w("JK2.j", "R8.1"),
  w("R8.2", "G8.g"),
  w("JK2.j", "C5.+", [910, 440]),
  w("C5.-", "G9.g"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R5.2"),
  w("R5.1", "NC2.n"),
  w("JP2.j", "C6.1"),
  w("C6.2", "R12.cw", [1030, 320]),
  w("R12.ccw", "G10.g"),
  w("R12.w", "JG2.j"),
  // power stage
  w("JG2.j", "R13.1"),
  w("R13.2", "G11.g"),
  w("JG2.j", "V2.G1"),
  w("V2.G2", "NB1.n"),
  w("V2.K", "JK3.j"),
  w("JK3.j", "R14.1"),
  w("R14.2", "G12.g"),
  w("JK3.j", "C10.+", [1300, 430]),
  w("C10.-", "G13.g"),
  w("V2.P", "T2.BLU", [1220, 280]),
  w("T2.BRN", "NA1.n", [1390, 320]),
  w("T2.GRN", "J2.T"),
  w("T2.BLK", "G14.g"),
  w("J2.S", "G15.g"),
  // mains, transformer, rectifier
  w("J3.E", "G16.g"),
  w("J3.L", "F1.1"),
  w("F1.2", "S1.1"),
  w("S1.2", "T1.120", [320, 700], [320, 760]),
  w("J3.N", "T1.COM", [110, 720], [110, 780]),
  w("T1.RW1", "D1.a"),
  w("D1.k", "D2.a"),
  w("D2.k", "JD.j", [750, 670]),
  w("T1.RW2", "D3.a"),
  w("D3.k", "D4.a"),
  w("D4.k", "JD.j", [750, 730]),
  w("T1.HVCT", "G17.g"),
  w("T1.HCT", "G18.g"),
  w("T1.H1", "HT.a", [530, 780], [530, 790]),
  w("T1.H2", "HT.b", [530, 820], [530, 810]),
  // filter string
  w("JD.j", "R15.1"),
  w("R15.2", "JA.j"),
  w("JA.j", "NA2.n"),
  w("JA.j", "C7.+"),
  w("C7.-", "G19.g"),
  w("JA.j", "R9.1"),
  w("R9.2", "JB.j"),
  w("JB.j", "R11.2"),
  w("R11.1", "NB2.n"),
  w("JB.j", "C8.+"),
  w("C8.-", "G20.g"),
  w("JB.j", "R10.1"),
  w("R10.2", "JC.j"),
  w("JC.j", "NC3.n"),
  w("JC.j", "C9.+"),
  w("C9.-", "G21.g"),
];

const schematic: Schematic = {
  title: "Weber Smokin' Joe I",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 900, y: 860, width: 520, text: "Supply letters are the sheet's: A output transformer, B screen, C V1. The sheet prints no voltages. 5VAC winding not used. On the 12AX7B, tie pins 4 and 5 together." },
    { id: "a2", x: 900, y: 920, width: 520, text: "The sheet leaves the power switch's lead as an arrow, to join the transformer's 125V or 120V primary lead; it is drawn here on 120V." },
  ],
};

const entry: AmpEntry = {
  slug: "weber-smokin-joe-i",
  name: "Smokin' Joe I",
  maker: "Weber",
  family: "Smokin' Joe",
  code: "I",
  years: "2006",
  era: "Kit",
  summary:
    "Weber's own small single-ended kit: one 12AX7B with volume and tone, a master volume, and a single cathode-biased EL84 into an 8Ω output transformer. Solid-state rectifier and no negative feedback.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Weber's schematic dated November 1, 2006, a clean CAD drawing with every value legible. The layout drawing (Rev 09/10/06) was used only as a cross-check and is not transcribed yet, so this entry has no layout. Not on the sheet and left out: the rectifier diode type (D1 to D4), the voltage rating of C5, and all voltages. The tone pot's end lugs were taken from the layout. The 125V/120V primary choice is left open on the sheet (drawn on 120V).",
  sources: [
    { file: "Amps1/Weber/Weber Original/Smokin' Joe I/Smokin' Joe I Schematic.jpg", contains: ["schematic", "notes"] },
    { file: "Amps1/Weber/Weber Original/Smokin' Joe I/Smokin' Joe I Layout.jpg", contains: ["layout", "notes"] },
  ],
  specs: {
    power: "Not stated (one EL84, single-ended, W022913 output transformer)",
    preamp: "12AX7B",
    powerTubes: "1 × EL84 (single-ended, cathode bias)",
    rectifier: "Solid state (4 diodes)",
    bias: "cathode",
    controls: "Volume (with power switch), Tone, Master Volume",
    speaker: "8Ω",
    difficulty: 2,
    buildHours: "10–16",
    approxCost: "$300–500",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "EL84",
    powerTubeCount: 1,
    board: "turret",
    extraSteps: [
      {
        title: "Hot resistors",
        body: "Space the 240 ohm 10W resistor (R15) and the 250 ohm 5W cathode resistor (R14) up off the board: Weber's layout warns that they get hot.",
      },
    ],
  }),
  biasing: standardBiasing({ method: "cathode", tube: "EL84", tubeCount: 1, platePin: "7", cathodePin: "3", cathodeResistor: 250 }),
  mods: [],
  extraBom: standardHardware({
    board: "turret",
    octal: 0,
    noval: 2,
    knobs: 3,
    extra: [
      { item: "Switched input jack", qty: 1 },
      { item: "Speaker jack", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
