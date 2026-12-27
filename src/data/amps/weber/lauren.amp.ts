/**
 * Weber Lauren: transcribed from Weber's own schematic (dated October 21, 2006),
 * Amps1/Weber/Weber Original/Lauren/Lauren Schematic.jpg.
 *
 * Reference designators are the sheet's; its output transformer has none (T2 here).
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
  c("jacksw", "J1", 60, 200, 0, "Input 2", "Input 2. Its switch contact picks up input 1 when nothing is plugged in here."),
  gnd("G1", 90, 240),
  c("resistor", "R2", 240, 200, 0, "68K", "Input 2 mixing/grid-stopper resistor."),
  c("jacksw", "J2", 60, 360, 0, "Input 1", "Input 1. Its switch grounds the tip with no plug."),
  gnd("G2", 120, 340),
  gnd("G3", 90, 400),
  jn("JT1", 140, 360),
  jn("JT2", 180, 360),
  c("resistor", "R1", 180, 410, 90, "1M", "Input grid-leak resistor."),
  gnd("G4", 180, 450),
  c("resistor", "R3", 240, 360, 0, "68K", "Input 1 mixing/grid-stopper resistor."),
  jn("JG1", 290, 280),
  tri("V1a", 350, 280, 0, "12AX7B", "First gain stage."),
  jn("JK1", 350, 340),
  c("resistor", "R4", 350, 380, 90, "1.5K", "V1a cathode resistor."),
  gnd("G5", 350, 420),
  c("ecap", "C6", 410, 380, 90, "25µF", "V1a cathode bypass.", { rating: "25V" }),
  gnd("G6", 410, 420),
  jn("JP1", 350, 220),
  c("resistor", "R5", 350, 170, 90, "100K", "V1a plate load."),
  nl("NC1", 350, 120, 270, "C"),
  c("capacitor", "C3", 430, 220, 0, ".022µF", "V1a coupling cap to the tone and volume controls."),

  /* ---- Tone and volume ---- */
  jn("JV", 520, 220),
  c("pot", "R11", 620, 220, 270, "1ML", "Tone control: one end sends highs to ground through C4, the other feeds highs around the volume control through C5."),
  c("capacitor", "C4", 720, 200, 90, ".0047µF", "Tone cap to ground: cuts the highs."),
  gnd("G7", 720, 240),
  c("capacitor", "C5", 620, 300, 90, "500pF", "Bright cap to the volume control's wiper."),
  c("pot", "R12", 520, 380, 90, "1MA", "Volume control."),
  gnd("G8", 520, 420),
  jn("JW", 620, 380),

  /* ---- V1b ---- */
  tri("V1b", 800, 380, 0, "12AX7B", "Second gain stage, driving the power tube; the negative feedback enters at its cathode."),
  jn("JK2", 800, 440),
  c("resistor", "R6", 800, 490, 90, "1K", "V1b cathode resistor (no bypass cap); feedback works across it."),
  gnd("G9", 800, 530),
  jn("JP2", 800, 320),
  c("resistor", "R7", 800, 270, 90, "100K", "V1b plate load."),
  nl("NC2", 800, 220, 270, "C"),
  c("capacitor", "C1", 880, 320, 0, ".022µF", "V1b coupling cap to the power tube."),
  c("resistor", "R10", 1100, 80, 0, "20K", "Negative feedback resistor, from the 16Ω (gray) output tap."),

  /* ---- Power stage ---- */
  jn("JG2", 980, 320),
  c("resistor", "R9", 980, 400, 90, "220K", "Power tube grid-leak resistor."),
  gnd("G10", 980, 440),
  c("pentode", "V2", 1080, 320, 0, "807", "Single-ended power tube, cathode biased. The plate is the cap on top of the tube. The layout warns: to prevent oscillations, keep the plate cap lead as short as possible.", {
    pinNums: { P: "cap", G1: "3", G2: "2", K: "4" },
    voltages: { G2: "300V" },
  }),
  nl("NB1", 1160, 310, 0, "B"),
  jn("JK3", 1080, 380),
  c("resistor", "R8", 1080, 430, 90, "300", "Power tube cathode bias resistor.", { rating: "10W" }),
  gnd("G11", 1080, 470),
  c("ecap", "C2", 1160, 430, 90, "25µF", "Power tube cathode bypass.", { rating: "25V" }),
  gnd("G12", 1160, 470),
  c("xfmr", "T2", 1320, 250, 0, "WSE25", "Single-ended output transformer. Primary: blue (plate), brown (B+). Secondary: gray 16Ω, yellow 8Ω, green 4Ω, white 2Ω, black common.", {
    windings: [
      { side: "L", pins: ["BLU", "BRN"], label: "Primary" },
      { side: "R", pins: ["16", "8", "4", "2", "COM"], label: "Sec." },
    ],
  }),
  nl("NA1", 1250, 290, 90, "A"),
  gnd("G13", 1370, 290),
  c("jack", "J4", 1510, 230, 0, "Speaker", "Speaker jack, wired to the 8Ω (yellow) tap.", { mirror: true }),
  gnd("G14", 1480, 270),

  /* ---- Mains and power transformer ---- */
  p("acin", "J3", 60, 710, 0, { ref: "J3", value: "AC cord", role: "3-prong mains connection; earth goes to the chassis." }),
  gnd("G15", 50, 750),
  c("fuse", "F1", 150, 700, 0, "1A", "Mains fuse.", { rating: "slo-blo" }),
  c("switch", "S1", 240, 700, 0, "Power", "Power switch. It feeds whichever primary lead suits the line voltage."),
  c("xfmr", "T1", 420, 760, 0, "W025130", "Power transformer. US primary: blue 125V, brown 120V, black common. EU version (W025130EU): gray 240V, blue 220V, brown 120V, black 0V. HV: red leads, red/yellow center tap; the red/white and red/blue taps are not used.", {
    windings: [
      { side: "L", pins: ["125", "120", "COM"], label: "125/120/0" },
      { side: "R", pins: ["HV1", "HW1", "RB", "HVCT", "HW2", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      { side: "R", pins: ["Y1", "Y2"], label: "5V" },
    ],
  }),
  gnd("G16", 520, 710),
  gnd("G17", 500, 800),
  c("block", "HT", 640, 800, 0, "Filaments, pilot", "To all filaments and the pilot lamp: V1 pins 4+5 (tied together) and 9, V2 pins 1 and 5.", {
    blockPins: [
      { name: "a", side: "L", label: "" },
      { name: "b", side: "L", label: "" },
    ],
  }),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V3", 700, 670, 180, "WS1", "Weber copper cap: a solid-state plug-in rectifier.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  jn("JC7", 830, 690),
  c("ecap", "C7", 830, 730, 90, "40µF", "First filter cap.", { rating: "450V" }),
  gnd("G18", 830, 770),
  c("choke", "L1", 920, 690, 0, "W014684", "Filter choke."),
  jn("JA", 1000, 690),
  nl("NA2", 1000, 670, 270, "A"),
  c("ecap", "C8", 1000, 730, 90, "40µF", "Node A filter cap (output transformer).", { rating: "450V" }),
  gnd("G19", 1000, 770),
  c("resistor", "R13", 1090, 690, 0, "22K", "Dropping resistor to node B.", { rating: "2W" }),
  jn("JB", 1170, 690),
  nl("NB2", 1170, 670, 270, "B"),
  c("ecap", "C9", 1170, 730, 90, "20µF", "Node B filter cap (screen).", { rating: "450V" }),
  gnd("G20", 1170, 770),
  c("resistor", "R14", 1260, 690, 0, "10K", "Dropping resistor to node C.", { rating: "2W" }),
  jn("JC", 1340, 690),
  nl("NC3", 1340, 670, 270, "C"),
  c("ecap", "C10", 1340, 730, 90, "20µF", "Node C filter cap (V1).", { rating: "450V" }),
  gnd("G21", 1340, 770),
];

wn = 0;
const wires: Wire[] = [
  // inputs, V1a
  w("J1.T", "R2.1"),
  w("J1.S", "G1.g"),
  w("J1.SW", "JT1.j", [140, 180]),
  w("J2.T", "JT1.j"),
  w("J2.SW", "G2.g"),
  w("J2.S", "G3.g"),
  w("JT1.j", "JT2.j"),
  w("JT2.j", "R1.1"),
  w("R1.2", "G4.g"),
  w("JT2.j", "R3.1"),
  w("R2.2", "JG1.j", [290, 200]),
  w("R3.2", "JG1.j", [290, 360]),
  w("JG1.j", "V1a.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R4.1"),
  w("R4.2", "G5.g"),
  w("JK1.j", "C6.+", [410, 340]),
  w("C6.-", "G6.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R5.2"),
  w("R5.1", "NC1.n"),
  w("JP1.j", "C3.1"),
  // tone, volume
  w("C3.2", "JV.j"),
  w("JV.j", "R11.w"),
  w("R11.ccw", "C4.1", [620, 170]),
  w("C4.2", "G7.g"),
  w("R11.cw", "C5.1"),
  w("C5.2", "JW.j"),
  w("JV.j", "R12.cw"),
  w("R12.ccw", "G8.g"),
  w("R12.w", "JW.j"),
  // V1b
  w("JW.j", "V1b.G"),
  w("V1b.K", "JK2.j"),
  w("JK2.j", "R6.1"),
  w("R6.2", "G9.g"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R7.2"),
  w("R7.1", "NC2.n"),
  w("JP2.j", "C1.1"),
  w("JK2.j", "R10.1", [930, 440], [930, 80]),
  w("R10.2", "T2.16", [1390, 80], [1390, 210]),
  // power stage
  w("C1.2", "JG2.j"),
  w("JG2.j", "R9.1"),
  w("R9.2", "G10.g"),
  w("JG2.j", "V2.G1"),
  w("V2.G2", "NB1.n"),
  w("V2.K", "JK3.j"),
  w("JK3.j", "R8.1"),
  w("R8.2", "G11.g"),
  w("JK3.j", "C2.+", [1160, 380]),
  w("C2.-", "G12.g"),
  w("V2.P", "T2.BLU", [1080, 240]),
  w("T2.BRN", "NA1.n", [1250, 260]),
  w("T2.8", "J4.T"),
  w("J4.S", "G14.g"),
  w("T2.COM", "G13.g"),
  // mains, transformer, rectifier
  w("J3.E", "G15.g"),
  w("J3.L", "F1.1"),
  w("F1.2", "S1.1"),
  w("S1.2", "T1.120", [320, 700], [320, 760]),
  w("J3.N", "T1.COM", [110, 720], [110, 780]),
  w("T1.HV1", "V3.P2", [640, 650], [640, 730], [680, 730]),
  w("T1.HV2", "V3.P1", [720, 750]),
  w("T1.HVCT", "G16.g"),
  w("T1.HCT", "G17.g"),
  w("T1.H1", "HT.a", [530, 780], [530, 790]),
  w("T1.H2", "HT.b", [530, 820], [530, 810]),
  // filter string
  w("V3.F1", "JC7.j", [710, 610], [780, 610], [780, 690]),
  w("JC7.j", "C7.+"),
  w("C7.-", "G18.g"),
  w("JC7.j", "L1.1"),
  w("L1.2", "JA.j"),
  w("JA.j", "NA2.n"),
  w("JA.j", "C8.+"),
  w("C8.-", "G19.g"),
  w("JA.j", "R13.1"),
  w("R13.2", "JB.j"),
  w("JB.j", "NB2.n"),
  w("JB.j", "C9.+"),
  w("C9.-", "G20.g"),
  w("JB.j", "R14.1"),
  w("R14.2", "JC.j"),
  w("JC.j", "NC3.n"),
  w("JC.j", "C10.+"),
  w("C10.-", "G21.g"),
];

const schematic: Schematic = {
  title: "Weber Lauren",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 870, y: 850, width: 520, text: "Supply letters are the sheet's: A output transformer, B screen, C V1. The only voltage printed is 300V at the 807's screen. 5VAC winding not used. On the 12AX7B, tie pins 4 and 5 together." },
    { id: "a2", x: 870, y: 910, width: 520, text: "The sheet leaves the power switch's lead as an arrow, to join the transformer's 125V or 120V primary lead; it is drawn here on 120V." },
  ],
};

const entry: AmpEntry = {
  slug: "weber-lauren",
  name: "Lauren",
  maker: "Weber",
  family: "Lauren",
  years: "2006",
  era: "Kit",
  inspiredBy: "Fender Princeton 5F2-A",
  summary:
    "Weber's own single-ended kit: a tweed Princeton-style preamp, one 12AX7B with volume and tone, driving a single cathode-biased 807, a transmitting tube with its plate on a top cap, through a multi-tap output transformer with negative feedback. Copper cap rectifier and filter choke.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Weber's schematic dated October 21, 2006, a clean CAD drawing with every value legible. The layout drawing (Rev 09/25/06) was used only as a cross-check and is not transcribed yet, so this entry has no layout. The two disagree in places, and the schematic is followed here: the volume pot is 1MA on the schematic and 1 MEG-L on the layout; the feedback comes from the 16Ω (gray) tap on the schematic, but on the layout the 20K resistor appears to run to the speaker jack, which is on the 8Ω (yellow) tap; and the 5V winding is marked not used on the schematic but is wired to the WS1's socket on the layout. The sheet prints one voltage (300V at the 807's screen). The output transformer has no reference number on the sheet (T2 here). The tone pot's end lugs were taken from the layout. The 125V/120V primary choice is left open on the sheet (drawn on 120V). The tweed Princeton comparison is ours, not Weber's.",
  sources: [
    { file: "Amps1/Weber/Weber Original/Lauren/Lauren Schematic.jpg", contains: ["schematic", "voltages", "notes"] },
    { file: "Amps1/Weber/Weber Original/Lauren/Lauren Layout.jpg", contains: ["layout", "notes"] },
  ],
  specs: {
    power: "Not stated (one 807, single-ended, WSE25 output transformer)",
    preamp: "12AX7B",
    powerTubes: "1 × 807 (single-ended, cathode bias)",
    rectifier: "WS1 copper cap (solid state)",
    bias: "cathode",
    controls: "Volume, Tone; power",
    speaker: "8Ω as wired; 2, 4 and 16Ω taps",
    difficulty: 2,
    buildHours: "12–20",
    approxCost: "$400–650",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "WS1 copper cap",
    bias: "cathode",
    powerTube: "807",
    powerTubeCount: 1,
    board: "turret",
    extraSteps: [
      {
        title: "807 plate cap",
        body: "The 807's plate is the metal cap on top of the tube. Use an insulated plate cap connector and keep its lead as short as possible to prevent oscillation, as Weber's layout says.",
        warning: "The plate cap carries the full B+ and sits outside the chassis. Never touch it, or run the amp with it exposed.",
      },
    ],
  }),
  biasing: standardBiasing({ method: "cathode", tube: "807", tubeCount: 1, platePin: "top cap", cathodePin: "4", cathodeResistor: 300 }),
  mods: [
    {
      title: "Lift the negative feedback",
      body: "Disconnect the 20K feedback resistor (R10) for more gain and a looser, rougher tone, a common option on tweed-style single-ended amps.",
      patch: { removeParts: ["R10"] },
    },
  ],
  extraBom: standardHardware({
    board: "turret",
    octal: 1,
    noval: 1,
    knobs: 2,
    extra: [
      { item: "5-pin socket for the 807", qty: 1 },
      { item: "Insulated plate cap connector", qty: 1 },
      { item: "Switched input jacks", qty: 2 },
      { item: "Speaker jack", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
