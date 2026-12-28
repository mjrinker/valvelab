/**
 * Weber Smokin' Joe II: transcribed from Weber's own schematic (dated August 26, 2006),
 * Amps1/Weber/Weber Original/Smokin' Joe II/Smokin' Joe II Schematic.jpg.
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

const flip = { mirror: true }; // with rot 180: upside down, as the sheet draws the lower tubes
const power = { pinNums: { P: "7", G1: "2", G2: "9", K: "3" } };
const powerRole = "One of two push-pull power tubes, cathode biased. Its suppressor grid is tied to the cathode, inside the tube on pin 3.";

const parts: Part[] = [
  /* ---- Input and stacked first tube ---- */
  c("jacksw", "J2", 60, 500, 0, "Input", "Input jack. Its switch grounds the tip with no plug."),
  gnd("G1", 120, 480),
  gnd("G2", 90, 540),
  c("resistor", "R2", 170, 500, 0, "68K", "Input grid stopper."),
  jn("JG1", 240, 500),
  c("resistor", "R1", 240, 550, 90, "1M", "Input grid-leak resistor (on the grid side of R2, as drawn)."),
  gnd("G3", 240, 590),
  tri("V1a", 350, 500, 0, "12AX7B", "First gain stage, lower tube of a stacked pair (SRPP)."),
  jn("JK1", 350, 560),
  c("resistor", "R3", 350, 600, 90, "1.5K", "V1a cathode resistor."),
  gnd("G4", 350, 640),
  c("ecap", "C12", 420, 600, 90, "25µF", "V1a cathode bypass.", { rating: "25V" }),
  gnd("G5", 420, 640),
  jn("JP1", 350, 440),
  c("resistor", "R7", 350, 400, 90, "1K", "Cathode resistor of the upper tube, between the two halves of V1."),
  jn("JK2", 350, 350),
  tri("V1b", 350, 300, 0, "12AX7B", "Upper tube of the stacked pair: V1a's active plate load. The output is taken at its cathode."),
  nl("NC1", 350, 240, 270, "C"),
  c("capacitor", "C8", 430, 350, 0, ".047µF", "Coupling cap to the tone and volume controls."),

  /* ---- Tone and volume ---- */
  jn("JV", 510, 350),
  c("pot", "R4", 610, 350, 270, "1ML", "Tone control: one end sends highs to ground through C1, the other feeds highs around the volume control through C2."),
  c("capacitor", "C1", 700, 330, 90, ".0047µF", "Tone cap to ground: cuts the highs."),
  gnd("G6", 700, 370),
  c("capacitor", "C2", 610, 430, 90, "500pF", "Bright cap to the volume control's wiper."),
  c("pot", "R5", 510, 500, 90, "1MA", "Volume control, with the power switch (S1) on its shaft."),
  gnd("G7", 510, 540),
  jn("JW", 610, 500),

  /* ---- Long-tailed-pair phase inverter ---- */
  c("capacitor", "C9", 850, 260, 0, ".033µF", "Coupling cap into the phase inverter."),
  jn("JG2", 930, 260),
  c("resistor", "R12", 930, 320, 90, "1M", "V2a grid-leak resistor, to the tail."),
  jn("JT", 930, 390),
  c("resistor", "R11", 930, 450, 90, "1M", "V2b grid-leak resistor, to the tail."),
  jn("JG3", 930, 520),
  c("capacitor", "C10", 930, 570, 90, ".1µF", "Grounds the V2b grid for signal."),
  gnd("G8", 930, 610),
  c("resistor", "R10", 860, 430, 90, "22K", "Phase-inverter tail resistor."),
  gnd("G9", 860, 470),
  c("resistor", "R13", 1000, 390, 0, "470", "Phase-inverter cathode bias resistor."),
  jn("JK3", 1070, 390),
  tri("V2a", 1070, 260, 0, "12AX7B", "Long-tailed-pair phase inverter, driven side."),
  tri("V2b", 1070, 520, 180, "12AX7B", "Long-tailed-pair phase inverter, grounded-grid side.", flip),
  jn("JPA", 1070, 200),
  c("resistor", "R8", 1070, 150, 90, "82K", "V2a plate load."),
  nl("NC2", 1070, 110, 270, "C"),
  jn("JPB", 1070, 590),
  c("resistor", "R9", 1070, 640, 90, "100K", "V2b plate load."),
  nl("NC3", 1070, 680, 90, "C"),
  c("capacitor", "C3", 1150, 200, 0, ".022µF", "V2a output cap, to the master volume."),
  c("capacitor", "C11", 1150, 590, 0, ".022µF", "V2b output cap, to the master volume."),
  c("pot", "R19", 1250, 250, 90, "1MA", "Master volume, first gang; turns together with R18."),
  gnd("G10", 1250, 290),
  c("pot", "R18", 1250, 640, 90, "1MA", "Master volume, second gang; turns together with R19."),
  gnd("G11", 1250, 680),

  /* ---- Power stage ---- */
  jn("JG4", 1340, 250),
  jn("JG5", 1340, 640),
  c("resistor", "R20", 1340, 350, 90, "270K", "V4 grid-leak resistor."),
  jn("JGG", 1340, 440),
  gnd("G12", 1310, 440),
  c("resistor", "R21", 1340, 540, 90, "270K", "V3 grid-leak resistor."),
  c("resistor", "R22", 1420, 250, 0, "1.5K", "V4 grid stopper."),
  c("resistor", "R23", 1420, 640, 0, "1.5K", "V3 grid stopper."),
  c("pentode", "V4", 1530, 250, 0, "EL84", powerRole, power),
  c("pentode", "V3", 1530, 640, 180, "EL84", powerRole, { ...flip, ...power }),
  nl("NB1", 1610, 240, 0, "B"),
  nl("NB2", 1610, 650, 0, "B"),
  jn("JK4", 1530, 440),
  jn("JK5", 1590, 440),
  c("resistor", "R14", 1590, 490, 90, "130", "Shared cathode bias resistor. It runs hot: space it off the board.", { rating: "5W" }),
  gnd("G13", 1590, 530),
  c("ecap", "C7", 1670, 490, 90, "50µF", "Cathode bypass.", { rating: "25V" }),
  gnd("G14", 1670, 530),
  c("xfmr", "T1", 1900, 440, 0, "W022913", "Push-pull output transformer. Primary: blue (V4), red (B+), brown (V3). Secondary: green 8Ω, black common.", {
    windings: [
      { side: "L", pins: ["BLU", "RED", "BRN"], label: "Primary" },
      { side: "R", pins: ["GRN", "BLK"], label: "8Ω" },
    ],
  }),
  nl("NA1", 1840, 440, 180, "A"),
  gnd("G15", 1950, 470),
  c("jack", "J3", 2090, 430, 0, "Speaker", "Speaker jack, 8 ohms.", { mirror: true }),
  gnd("G16", 2060, 470),

  /* ---- Mains and power transformer ---- */
  p("acin", "J1", 60, 910, 0, { ref: "J1", value: "AC cord", role: "3-prong mains connection; earth goes to the chassis." }),
  gnd("G17", 50, 950),
  c("fuse", "F1", 150, 900, 0, "2A", "Mains fuse.", { rating: "slo-blo" }),
  c("switch", "S1", 240, 900, 0, "Power", "Power switch, on the back of the volume control. It feeds whichever primary lead suits the line voltage."),
  c("xfmr", "T2", 420, 960, 0, "W025130", "Power transformer. US primary: blue 125V, brown 120V, black common. EU version: gray 240V, blue 220V, brown 120V, black common. HV: red/white taps to the rectifier, red/yellow center tap; the red and red/blue leads are not used.", {
    windings: [
      { side: "L", pins: ["125", "120", "COM"], label: "125/120/0" },
      { side: "R", pins: ["HV1", "RW1", "RB", "HVCT", "RW2", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      { side: "R", pins: ["Y1", "Y2"], label: "5V" },
    ],
  }),
  gnd("G18", 510, 910),
  gnd("G19", 500, 1000),
  c("block", "HT", 640, 1000, 0, "Filaments, pilot", "To all filaments and the pilot lamp: V1 and V2 pins 4+5 (tied together) and 9, V3 and V4 pins 4 and 5.", {
    blockPins: [
      { name: "a", side: "L", label: "" },
      { name: "b", side: "L", label: "" },
    ],
  }),

  /* ---- Rectifier and filter string ---- */
  c("diode", "D1", 590, 870, 0, "", "Rectifier diode, first of a series pair. The sheet gives no type."),
  c("diode", "D2", 680, 870, 0, "", "Rectifier diode, second of a series pair. The sheet gives no type."),
  c("diode", "D3", 590, 930, 0, "", "Rectifier diode, first of a series pair. The sheet gives no type."),
  c("diode", "D4", 680, 930, 0, "", "Rectifier diode, second of a series pair. The sheet gives no type."),
  jn("JD", 750, 900),
  c("resistor", "R16", 820, 900, 0, "91", "Series resistor after the rectifier (printed 91 over 10; the layout reads 91 10W). It runs hot: space it off the board.", { rating: "10W" }),
  jn("JA", 900, 900),
  nl("NA2", 900, 880, 270, "A"),
  c("ecap", "C4", 900, 940, 90, "40µF", "Node A filter cap (output transformer).", { rating: "450V" }),
  gnd("G20", 900, 980),
  c("resistor", "R17", 990, 900, 0, "2.2K", "Dropping resistor to the screen supply.", { rating: "2W" }),
  jn("JB", 1080, 900),
  c("resistor", "R15", 1080, 850, 90, "470", "Screen resistor shared by both EL84s, to node B.", { rating: "2W" }),
  nl("NB3", 1080, 810, 270, "B"),
  c("ecap", "C5", 1080, 940, 90, "40µF", "Screen supply filter cap.", { rating: "450V" }),
  gnd("G21", 1080, 980),
  c("resistor", "R6", 1170, 900, 0, "10K", "Dropping resistor to node C.", { rating: "2W" }),
  jn("JC", 1260, 900),
  nl("NC4", 1260, 880, 270, "C"),
  c("ecap", "C6", 1260, 940, 90, "40µF", "Node C filter cap (V1 and V2).", { rating: "450V" }),
  gnd("G22", 1260, 980),
];

wn = 0;
const wires: Wire[] = [
  // input, stacked pair
  w("J2.SW", "G1.g"),
  w("J2.S", "G2.g"),
  w("J2.T", "R2.1"),
  w("R2.2", "JG1.j"),
  w("JG1.j", "R1.1"),
  w("R1.2", "G3.g"),
  w("JG1.j", "V1a.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R3.1"),
  w("R3.2", "G4.g"),
  w("JK1.j", "C12.+", [420, 560]),
  w("C12.-", "G5.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R7.2"),
  w("JP1.j", "V1b.G", [270, 440], [270, 300]),
  w("R7.1", "JK2.j"),
  w("JK2.j", "V1b.K"),
  w("V1b.P", "NC1.n"),
  w("JK2.j", "C8.1"),
  // tone, volume
  w("C8.2", "JV.j"),
  w("JV.j", "R4.w"),
  w("R4.ccw", "C1.1", [610, 300]),
  w("C1.2", "G6.g"),
  w("R4.cw", "C2.1"),
  w("C2.2", "JW.j"),
  w("JV.j", "R5.cw"),
  w("R5.ccw", "G7.g"),
  w("R5.w", "JW.j"),
  // phase inverter
  w("JW.j", "C9.1", [780, 500], [780, 260]),
  w("C9.2", "JG2.j"),
  w("JG2.j", "V2a.G"),
  w("JG2.j", "R12.1"),
  w("R12.2", "JT.j"),
  w("JT.j", "R11.1"),
  w("R11.2", "JG3.j"),
  w("JG3.j", "V2b.G"),
  w("JG3.j", "C10.1"),
  w("C10.2", "G8.g"),
  w("JT.j", "R10.1", [860, 390]),
  w("R10.2", "G9.g"),
  w("JT.j", "R13.1"),
  w("R13.2", "JK3.j"),
  w("V2a.K", "JK3.j"),
  w("JK3.j", "V2b.K"),
  w("V2a.P", "JPA.j"),
  w("JPA.j", "R8.2"),
  w("R8.1", "NC2.n"),
  w("V2b.P", "JPB.j"),
  w("JPB.j", "R9.1"),
  w("R9.2", "NC3.n"),
  w("JPA.j", "C3.1"),
  w("JPB.j", "C11.1"),
  w("C3.2", "R19.cw", [1250, 200]),
  w("R19.ccw", "G10.g"),
  w("C11.2", "R18.cw", [1250, 590]),
  w("R18.ccw", "G11.g"),
  // power stage
  w("R19.w", "JG4.j"),
  w("R18.w", "JG5.j"),
  w("JG4.j", "R20.1"),
  w("R20.2", "JGG.j"),
  w("JGG.j", "G12.g"),
  w("JGG.j", "R21.1"),
  w("R21.2", "JG5.j"),
  w("JG4.j", "R22.1"),
  w("JG5.j", "R23.1"),
  w("R22.2", "V4.G1"),
  w("R23.2", "V3.G1"),
  w("V4.G2", "NB1.n"),
  w("V3.G2", "NB2.n"),
  w("V4.K", "JK4.j"),
  w("JK4.j", "V3.K"),
  w("JK4.j", "JK5.j"),
  w("JK5.j", "R14.1"),
  w("R14.2", "G13.g"),
  w("JK5.j", "C7.+", [1670, 440]),
  w("C7.-", "G14.g"),
  w("V4.P", "T1.BLU", [1530, 170], [1800, 170], [1800, 420]),
  w("V3.P", "T1.BRN", [1530, 720], [1800, 720], [1800, 460]),
  w("NA1.n", "T1.RED"),
  w("T1.GRN", "J3.T"),
  w("T1.BLK", "G15.g"),
  w("J3.S", "G16.g"),
  // mains, transformer, rectifier
  w("J1.E", "G17.g"),
  w("J1.L", "F1.1"),
  w("F1.2", "S1.1"),
  w("S1.2", "T2.120", [320, 900], [320, 960]),
  w("J1.N", "T2.COM", [110, 920], [110, 980]),
  w("T2.RW1", "D1.a"),
  w("D1.k", "D2.a"),
  w("D2.k", "JD.j", [750, 870]),
  w("T2.RW2", "D3.a"),
  w("D3.k", "D4.a"),
  w("D4.k", "JD.j", [750, 930]),
  w("T2.HVCT", "G18.g"),
  w("T2.HCT", "G19.g"),
  w("T2.H1", "HT.a", [530, 980], [530, 990]),
  w("T2.H2", "HT.b", [530, 1020], [530, 1010]),
  // filter string
  w("JD.j", "R16.1"),
  w("R16.2", "JA.j"),
  w("JA.j", "NA2.n"),
  w("JA.j", "C4.+"),
  w("C4.-", "G20.g"),
  w("JA.j", "R17.1"),
  w("R17.2", "JB.j"),
  w("JB.j", "R15.2"),
  w("R15.1", "NB3.n"),
  w("JB.j", "C5.+"),
  w("C5.-", "G21.g"),
  w("JB.j", "R6.1"),
  w("R6.2", "JC.j"),
  w("JC.j", "NC4.n"),
  w("JC.j", "C6.+"),
  w("C6.-", "G22.g"),
];

const schematic: Schematic = {
  title: "Weber Smokin' Joe II",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1420, y: 860, width: 520, text: "Supply letters are the sheet's: A output transformer, B screens, C V1 and V2. The sheet prints no voltages. 5VAC winding not used. On the 12AX7B, tie pins 4 and 5 together." },
    { id: "a2", x: 1420, y: 920, width: 520, text: "The sheet leaves the power switch's lead as an arrow, to join the transformer's 125V or 120V primary lead; it is drawn here on 120V." },
  ],
};

const entry: AmpEntry = {
  slug: "weber-smokin-joe-ii",
  name: "Smokin' Joe II",
  maker: "Weber",
  family: "Smokin' Joe",
  code: "II",
  years: "2006",
  era: "Kit",
  kit: { seller: "Weber", url: "https://www.tedweber.com/sjii-c-kt/" },
  summary:
    "The push-pull version of Weber's Smokin' Joe kit: a stacked-triode (SRPP) first stage with volume and tone, a long-tailed-pair phase inverter, a dual-gang master volume and two cathode-biased EL84s. Solid-state rectifier and no negative feedback.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Weber's schematic dated August 26, 2006, a clean CAD drawing with every value legible. R16 is printed 91 over 10 with no unit; it is entered as 91Ω 10W, which is how the layout reads. The layout drawing (Rev 09/10/06) was used only as a cross-check and is not transcribed yet, so this entry has no layout. The schematic is followed where the two differ: the shared cathode resistor R14 is 5W on the schematic and 10W on the layout, and the blue output transformer lead goes to V4 on the schematic but to V3 on the layout. Not on the sheet and left out: the rectifier diode type (D1 to D4) and all voltages. The tone pot's end lugs were taken from the layout. The 125V/120V primary choice is left open on the sheet (drawn on 120V).",
  sources: [
    { file: "Amps1/Weber/Weber Original/Smokin' Joe II/Smokin' Joe II Schematic.jpg", contains: ["schematic", "notes"] },
    { file: "Amps1/Weber/Weber Original/Smokin' Joe II/Smokin' Joe II Layout.jpg", contains: ["layout", "notes"] },
  ],
  specs: {
    power: "Not stated (two EL84, push-pull, W022913 output transformer)",
    preamp: "2 × 12AX7B",
    powerTubes: "2 × EL84 (push-pull, cathode bias)",
    rectifier: "Solid state (4 diodes)",
    bias: "cathode",
    controls: "Volume (with power switch), Tone, Master Volume",
    speaker: "8Ω",
    difficulty: 3,
    buildHours: "14–22",
    approxCost: "$350–600",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "EL84",
    powerTubeCount: 2,
    board: "turret",
    extraSteps: [
      {
        title: "Hot resistors",
        body: "Space the 91 ohm 10W resistor (R16) and the 130 ohm cathode resistor (R14) up off the board: Weber's layout warns that they get hot.",
      },
    ],
  }),
  biasing: standardBiasing({ method: "cathode", tube: "EL84", tubeCount: 2, platePin: "7", cathodePin: "3", cathodeResistor: 130, sharedCathodeResistor: true }),
  mods: [],
  extraBom: standardHardware({
    board: "turret",
    octal: 0,
    noval: 4,
    knobs: 3,
    extra: [
      { item: "Switched input jack", qty: 1 },
      { item: "Speaker jack", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
