/**
 * Gibson GA-9: transcribed from Gibson's one-page schematic, Amps1/Gibson/GA/GA-9.pdf.
 *
 * R1-R10, C1-C7, T1-T3 and F1 are the sheet's own numbers, from its parts list
 * (the volume control is its R7, the speaker field its T2). The tube numbers and the rest are ours.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

/* ======================= Schematic ======================= */

let wn = 0;
const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({ id, kind, x, y, rot, ...extra });
const w = (a: string, b: string, ...via: [number, number][]): Wire => ({ id: `w${++wn}`, a, b, ...(via.length ? { via } : {}) });
const gnd = (id: string, x: number, y: number, rot: Rotation = 0) => p("ground", id, x, y, rot);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string, v?: string) => p("netlabel", id, x, y, rot, { label, ...(v ? { voltages: { net: v } } : {}) });
/** Any part with a ref, value and role (rating only where the sheet prints one) */
const c = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, value: string, role: string, extra: Partial<Part> = {}) =>
  p(kind, id, x, y, rot, { ref: id, value, role, ...extra });

const flip = { mirror: true }; // with rot 180: upside down, plate at the bottom
const power = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } };
const half = { rating: "1/2W" };

const parts: Part[] = [
  /* ---- Inputs ---- */
  c("jacksw", "J1", 70, 200, 0, "1", "Input 1. Its switch grounds the tip with no plug."),
  gnd("GJ1s", 130, 180, 270),
  gnd("GJ1", 100, 240),
  c("jack", "J2", 70, 310, 0, "2", "Input 2."),
  gnd("GJ2", 100, 350),
  c("resistor", "R1", 190, 200, 0, "47K", "Input 1 mixing resistor.", half),
  c("resistor", "R2", 190, 310, 0, "47K", "Input 2 mixing resistor.", half),
  jn("JIN", 250, 200),
  jn("JG1", 310, 200),
  c("resistor", "R3", 310, 260, 90, "220K", "V1 grid-leak resistor.", half),
  gnd("GR3", 310, 310),

  /* ---- V1 ---- */
  c("pentode", "V1", 470, 200, 0, "6SJ7", "Pentode preamp stage, the amp's only stage of voltage gain. Its suppressor (pin 3) is tied to the cathode.", { pinNums: { P: "8", G1: "4", G2: "6", K: "5" }, voltages: { K: ".95V" } }),
  jn("JK1", 470, 270),
  c("resistor", "R4", 470, 320, 90, "1000", "V1 cathode resistor.", half),
  gnd("GR4", 470, 370),
  c("ecap", "C1", 390, 320, 90, "20µF", "V1 cathode bypass.", { rating: "25V" }),
  gnd("GC1", 390, 370),
  jn("JP1", 470, 130),
  c("resistor", "R6", 470, 70, 90, "220K", "V1 plate load.", half),
  nl("NB2a", 470, 20, 270, "B+2"),
  jn("JS1", 560, 190),
  c("resistor", "R5", 560, 70, 90, "1 MEG", "V1 screen resistor.", half),
  nl("NB2b", 560, 20, 270, "B+2"),
  c("capacitor", "C2", 560, 260, 90, ".05µF", "V1 screen bypass cap.", { rating: "600V" }),
  gnd("GC2", 560, 310),
  c("capacitor", "C3", 640, 130, 0, ".05µF", "Coupling cap from V1 to the volume control.", { rating: "600V" }),
  c("pot", "R7", 720, 200, 90, "500K", "Volume control. Its wiper drives the power tubes directly, and the pot is also their grid leak. The sheet numbers it R7.", { panel: "Volume" }),
  gnd("GR7", 720, 260),

  /* ---- Power stage: two 6V6s in parallel ---- */
  jn("JG2", 840, 200),
  c("resistor", "R9", 840, 330, 90, "470", "Grid stopper for V3: keeps the two parallel tubes from oscillating.", half),
  c("pentode", "V2", 940, 200, 0, "6V6GT", "One of two power tubes in parallel: single-ended, cathode biased.", { ...power, voltages: { P: "263V", K: "16V" } }),
  c("pentode", "V3", 940, 430, 180, "6V6GT", "One of two power tubes in parallel: single-ended, cathode biased.", { ...flip, ...power }),
  jn("JK3", 940, 320),
  jn("JSC", 1010, 250),
  nl("NB1b", 1040, 250, 0, "B+1"),
  jn("JK4", 1070, 320),
  c("resistor", "R8", 1070, 380, 90, "200", "Cathode bias resistor shared by V2 and V3.", { rating: "7W" }),
  gnd("GR8", 1070, 430),
  c("ecap", "C4", 1150, 380, 90, "20µF", "V2 and V3 cathode bypass.", { rating: "25V" }),
  gnd("GC4", 1150, 430),
  jn("JPL", 1240, 80),
  c("ot", "T1", 1410, 100, 0, "Output", "Single-ended output transformer, driven by both 6V6 plates."),
  nl("NB1a", 1350, 120, 180, "B+1"),
  c("choke", "HB", 1530, 120, 0, "Hum coil", "Coil in series with the voice coil, drawn next to the speaker and read as its hum-bucking coil: it cancels hum picked up from the field. The sheet doesn't name it."),
  c("speaker", "SPK", 1650, 100, 0, "Field coil", "Field-coil speaker. Its field T2 is the filter choke. The sheet gives no size or voice coil impedance and grounds neither side."),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 80, 740, 0, "AC plug", "Original 2-prong AC cord. The sheet prints no line voltage. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("fuse", "F1", 240, 670, 0, "2A", "Mains fuse, type 3AG."),
  c("switch", "SW", 240, 810, 0, "Switch", "Power switch, in the other side of the line. Put it and the fuse in the hot side in a modern build."),
  c("xfmr", "T3", 440, 740, 0, "Power", "Power transformer: primary; rectifier filament winding; HV secondary with grounded center tap; heater winding with one side grounded. The sheet also draws its core grounded.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["F1", "F2"], label: "5V" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "Heaters" }] }),
  gnd("GCT", 530, 740, 270),
  jn("JH1", 580, 790),
  c("lamp", "PL", 580, 830, 90, "No. 47", "Pilot light across the heater winding."),
  jn("JH2", 580, 870),
  gnd("GH", 580, 890),
  c("block", "HT", 750, 830, 0, "V1–V3 heaters", "Heaters of V1 to V3. The sheet draws two arrows and prints no voltage; these tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V4", 660, 670, 180, "5Y3GT", "Full-wave rectifier; B+ is taken from its filament, on pin 2 as read.", { pinNums: { P1: "6", P2: "4", F1: "2", F2: "8" }, voltages: { F1: "342V" } }),
  jn("JR", 670, 590),
  jn("JN0", 800, 590),
  c("ecap", "C7", 800, 650, 90, "20µF", "First filter (reservoir) cap.", { rating: "450V" }),
  gnd("GC7", 800, 700),
  c("choke", "T2", 890, 590, 0, "Field", "The speaker's field coil, used as the filter choke. It drops 67V while it magnetizes the speaker.", { rating: "1000Ω" }),
  jn("JN1", 980, 590),
  nl("NB1s", 980, 570, 270, "B+1", "275V"),
  c("ecap", "C6", 980, 650, 90, "10µF", "Filter cap for the output transformer and the power tubes' screens.", { rating: "450V" }),
  gnd("GC6", 980, 700),
  c("resistor", "R10", 1070, 590, 0, "47K", "Dropping resistor to V1's supply.", { rating: "1W" }),
  jn("JN2", 1160, 590),
  nl("NB2s", 1160, 570, 270, "B+2", "238V"),
  c("ecap", "C5", 1160, 650, 90, "10µF", "Filter cap for V1's supply.", { rating: "450V" }),
  gnd("GC5", 1160, 700),
];

wn = 0;
const wires: Wire[] = [
  // Inputs
  w("J1.SW", "GJ1s.g"),
  w("J1.S", "GJ1.g"),
  w("J1.T", "R1.1"),
  w("J2.S", "GJ2.g"),
  w("J2.T", "R2.1"),
  w("R1.2", "JIN.j"),
  w("R2.2", "JIN.j", [250, 310]),
  w("JIN.j", "JG1.j"),
  w("JG1.j", "R3.1"),
  w("R3.2", "GR3.g"),
  // V1
  w("JG1.j", "V1.G1"),
  w("V1.K", "JK1.j"),
  w("JK1.j", "R4.1"),
  w("R4.2", "GR4.g"),
  w("JK1.j", "C1.+", [390, 270]),
  w("C1.-", "GC1.g"),
  w("V1.P", "JP1.j"),
  w("JP1.j", "R6.2"),
  w("R6.1", "NB2a.n"),
  w("V1.G2", "JS1.j"),
  w("JS1.j", "R5.2"),
  w("R5.1", "NB2b.n"),
  w("JS1.j", "C2.1"),
  w("C2.2", "GC2.g"),
  w("JP1.j", "C3.1"),
  w("C3.2", "R7.cw", [720, 130]),
  w("R7.ccw", "GR7.g"),
  // Power stage
  w("R7.w", "JG2.j"),
  w("JG2.j", "V2.G1"),
  w("JG2.j", "R9.1"),
  w("R9.2", "V3.G1", [840, 430]),
  w("V2.K", "JK3.j"),
  w("JK3.j", "V3.K"),
  w("V2.G2", "JSC.j", [1010, 190]),
  w("V3.G2", "JSC.j", [1010, 440]),
  w("JSC.j", "NB1b.n"),
  w("JK3.j", "JK4.j"),
  w("JK4.j", "R8.1"),
  w("R8.2", "GR8.g"),
  w("JK4.j", "C4.+", [1150, 320]),
  w("C4.-", "GC4.g"),
  w("V2.P", "JPL.j", [940, 80]),
  w("V3.P", "JPL.j", [940, 500], [1240, 500]),
  w("JPL.j", "T1.P"),
  w("NB1a.n", "T1.BP"),
  w("T1.S1", "SPK.+"),
  w("T1.S2", "HB.1"),
  w("HB.2", "SPK.-"),
  // Mains and power transformer
  w("AC.L", "F1.1", [160, 730], [160, 670]),
  w("AC.N", "SW.1", [160, 750], [160, 810]),
  w("F1.2", "T3.P1", [330, 670], [330, 730]),
  w("SW.2", "T3.P2", [330, 810], [330, 750]),
  w("T3.HVCT", "GCT.g"),
  w("T3.H1", "JH1.j"),
  w("T3.H2", "JH2.j", [530, 810], [530, 870]),
  w("JH1.j", "PL.1"),
  w("PL.2", "JH2.j"),
  w("JH2.j", "GH.g"),
  w("JH1.j", "HT.a", [650, 790], [650, 820]),
  w("JH2.j", "HT.b", [650, 870], [650, 840]),
  // Rectifier and filter string
  w("T3.HV1", "V4.P2", [640, 720]),
  w("T3.HV2", "V4.P1", [680, 760]),
  w("T3.F1", "JR.j", [510, 670], [510, 590]),
  w("JR.j", "V4.F1"),
  w("T3.F2", "V4.F2", [540, 690], [540, 610], [650, 610]),
  w("JR.j", "JN0.j"),
  w("JN0.j", "C7.+"),
  w("C7.-", "GC7.g"),
  w("JN0.j", "T2.1"),
  w("T2.2", "JN1.j"),
  w("JN1.j", "NB1s.n"),
  w("JN1.j", "C6.+"),
  w("C6.-", "GC6.g"),
  w("JN1.j", "R10.1"),
  w("R10.2", "JN2.j"),
  w("JN2.j", "NB2s.n"),
  w("JN2.j", "C5.+"),
  w("C5.-", "GC5.g"),
];

const schematic: Schematic = {
  title: "Gibson GA-9",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 880, y: 780, width: 520, text: "DC voltages are the sheet's own, measured to chassis with a 20,000Ω/V meter." },
    { id: "a2", x: 880, y: 830, width: 520, text: "The R, C, T and F numbers are the sheet's, from its parts list. The tube numbers, the other part names and the B+ labels are ours. V1 pin 3 (suppressor) is tied to pin 5 (cathode)." },
    { id: "a3", x: 880, y: 910, width: 520, text: "Tube location, left to right as the sheet draws it: 6SJ7, 6V6GT, 6V6GT, 5Y3GT." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-9",
  name: "GA-9",
  maker: "Gibson",
  family: "GA-9",
  code: "GA-9",
  years: "Early to mid 1950s",
  era: "50s GA series",
  summary:
    "A small combo with one 6SJ7 pentode driving two 6V6GTs in parallel, single-ended and cathode biased, with a 5Y3GT rectifier. The field-coil speaker's 1000Ω field doubles as the filter choke. Two inputs and a volume control are all there is: no tone control and no negative feedback.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page Gibson schematic with \"GA-9\" lettered on it. Part values come from its parts list and are clear. Check first: V1's plate voltage is too smudged to put on the drawing (80V or 88V), and its cathode's .95V and the 238V supply are smudged readings. The filament pin that feeds B+ reads as pin 2, and the volume control's R7, the grid stopper's R9 and the screen resistor's R5 are matched to the list from blurred numbers. The coil in series with the voice coil is unnamed: read as the speaker's hum-bucking coil. The sheet prints no line or heater voltage, transformer data, speaker size or impedance. Years and output power are not on the sheet. There is no layout, only a tube location sketch.",
  sources: [{ file: "Amps1/Gibson/GA/GA-9.pdf", pages: "1", contains: ["schematic", "voltages", "parts-list"] }],
  specs: {
    power: "≈ 8W (not on the sheet)",
    preamp: "1 × 6SJ7",
    powerTubes: "2 × 6V6GT (parallel single-ended, cathode biased)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume. Power switch",
    speaker: "Field coil, 1000Ω field (size and impedance not on the sheet)",
    difficulty: 2,
    buildHours: "10–16",
    approxCost: "$350–600",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3GT",
    bias: "cathode",
    powerTube: "6V6GT",
    powerTubeCount: 2,
    board: "tagstrip",
    extraSteps: [
      {
        title: "Field coil or a substitute",
        body: "The speaker's 1000Ω field is in series with B+, so the amp has no plate voltage unless it is connected. With a permanent-magnet speaker, fit a choke plus a power resistor that total about 1000Ω, rated for the amp's whole current (about 70mA, so 10W or more for the resistor).",
        warning: "The field coil's leads carry over 300 volts to the speaker. Insulate them well, and never unplug the speaker with the amp on.",
      },
      {
        title: "Parallel power tubes",
        body: "The two 6V6s work side by side, not push-pull: their plates, screens and cathodes are joined. The output transformer must be a single-ended (gapped) type rated for both tubes' current.",
      },
    ],
    finalNotes: "There is no negative feedback loop, and the speaker is wired straight to the output transformer: never run the amp without it.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 200,
    sharedCathodeResistor: true,
    typicalCathode: "16V",
    typicalPlate: "263V",
  }),
  mods: [
    {
      title: "Grounded cord",
      body: "Fit a 3-prong cord or IEC inlet and bond its earth to the chassis, with the fuse and power switch both in the hot side. This is a safety upgrade, not a tone mod: do it on every build.",
    },
    {
      title: "Permanent-magnet speaker",
      body: "Replace the field coil with a 1000Ω, 10W or bigger power resistor and fit a modern speaker, which has no hum-bucking coil. A choke with a smaller resistor in series hums less than the resistor alone.",
      patch: {
        removeWires: [{ a: "HB.2", b: "SPK.-" }, { a: "T1.S2", b: "HB.1" }, { a: "JN0.j", b: "T2.1" }, { a: "T2.2", b: "JN1.j" }],
        removeParts: ["HB", "T2"],
        changeParts: [{ id: "SPK", set: { value: "Speaker", role: "Permanent-magnet speaker, matched to the output transformer." } }],
        addParts: [c("resistor", "mod-RF", 890, 590, 0, "1000", "Takes the place of the speaker field.", { ref: "R11", rating: "10W" })],
        addWires: [
          { id: "mod-w1", a: "T1.S2", b: "SPK.-" },
          { id: "mod-w2", a: "JN0.j", b: "mod-RF.1" },
          { id: "mod-w3", a: "mod-RF.2", b: "JN1.j" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 4,
    knobs: 1,
    extra: [
      { item: "Input jack, switched", qty: 1 },
      { item: "Input jack", qty: 1 },
      { item: "Power switch (SPST)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
