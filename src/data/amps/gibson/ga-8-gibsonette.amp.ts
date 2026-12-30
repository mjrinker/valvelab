/**
 * Gibson GA-8 Gibsonette: transcribed from Gibson's one-page schematic,
 * Amps1/Gibson/GA/GA-8 Gibsonette.pdf, titled "Gibsonette Model Amplifier".
 *
 * The sheet gives no reference designators or tube numbers: all of them are ours.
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

const parts: Part[] = [
  /* ---- Inputs ---- */
  c("jacksw", "J1", 70, 200, 0, "1", "Input 1. Its switch grounds the tip with no plug."),
  gnd("GJ1s", 120, 180, 270),
  gnd("GJ1", 100, 240),
  jn("JI1", 150, 200),
  c("resistor", "R1", 200, 250, 90, "1 MEG", "Input grid-leak resistor."),
  jn("JI2", 200, 200),
  gnd("GR1", 200, 290),
  c("resistor", "R2", 270, 200, 0, "82K", "Input 1 mixing resistor."),
  c("jacksw", "J2", 70, 360, 0, "2", "Input 2. With nothing plugged in, its switch joins it to input 1."),
  gnd("GJ2", 100, 400),
  c("resistor", "R3", 270, 360, 0, "82K", "Input 2 mixing resistor."),
  jn("JIN", 330, 200),

  /* ---- V1 ---- */
  c("triode", "V1a", 410, 200, 0, "12AX7", "First gain stage.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "160", K: "1.5" } }),
  jn("JK1", 410, 260),
  c("resistor", "R4", 410, 310, 90, "1500", "V1a cathode resistor."),
  gnd("GR4", 410, 360),
  c("ecap", "C1", 490, 310, 90, "20µF", "V1a cathode bypass. The sheet prints just \"20\"."),
  gnd("GC1", 490, 360),
  jn("JP1", 410, 130),
  c("resistor", "R5", 410, 70, 90, "100K", "V1a plate load."),
  nl("NB3a", 410, 20, 270, "B+3"),
  c("capacitor", "C2", 500, 130, 0, ".022µF", "Coupling cap from V1a to the volume control."),
  c("pot", "VR1", 590, 200, 90, "1 MEG", "Volume control. The sheet doesn't name it.", { panel: "Volume" }),
  gnd("GVR1", 590, 260),
  c("triode", "V1b", 710, 200, 0, "12AX7", "Second gain stage. Its cathode resistor has no bypass cap.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "160", K: "1.5" } }),
  c("resistor", "R6", 710, 310, 90, "1500", "V1b cathode resistor."),
  gnd("GR6", 710, 360),
  jn("JP2", 710, 130),
  c("resistor", "R7", 710, 70, 90, "100K", "V1b plate load."),
  nl("NB3b", 710, 20, 270, "B+3"),
  c("capacitor", "C3", 800, 130, 0, ".022µF", "Coupling cap from V1b to the power tubes."),

  /* ---- Power stage: two 6V6s in parallel ---- */
  jn("JG2", 880, 200),
  c("resistor", "R8", 880, 260, 90, "220K", "Grid-leak resistor for both power tubes."),
  gnd("GR8", 880, 310),
  jn("JG3", 950, 200),
  c("resistor", "R9", 950, 330, 90, "470", "Grid stopper for V3: keeps the two parallel tubes from oscillating."),
  c("pentode", "V2", 1040, 200, 0, "6V6", "One of two power tubes in parallel: single-ended, cathode biased.", { ...power, voltages: { P: "320", K: "16" } }),
  c("pentode", "V3", 1040, 430, 180, "6V6", "One of two power tubes in parallel: single-ended, cathode biased.", { ...flip, ...power }),
  jn("JK3", 1040, 320),
  jn("JSC", 1110, 250),
  nl("NB2a", 1140, 250, 0, "B+2"),
  jn("JK4", 1170, 320),
  c("resistor", "R10", 1170, 380, 90, "200", "Cathode bias resistor shared by V2 and V3. The sheet prints no wattage; it carries both tubes' current, so use 3W or more."),
  gnd("GR10", 1170, 430),
  c("ecap", "C4", 1240, 380, 90, "20µF", "V2 and V3 cathode bypass. The sheet prints just \"20\"."),
  gnd("GC4", 1240, 430),
  jn("JPL", 1320, 80),
  c("ot", "T2", 1490, 100, 0, "GA9-O", "Single-ended output transformer, driven by both 6V6 plates. The number is the one written along it."),
  nl("NB1a", 1430, 120, 180, "B+1"),
  c("speaker", "SPK", 1640, 100, 0, "Speaker", "Speaker, wired straight to the output transformer. The sheet gives no size or impedance and grounds neither side."),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 80, 740, 0, "117V plug", "Original 2-wire AC cord, 117V AC, 50-60 cycles. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("switch", "S1", 240, 670, 0, "Switch", "Power switch."),
  c("fuse", "F1", 240, 810, 0, "Fuse", "Mains fuse, in the other side of the line. The sheet prints no rating. Put it and the switch in the hot side in a modern build."),
  c("xfmr", "T1", 440, 740, 0, "KEA", "Power transformer: primary; rectifier filament winding; HV secondary with grounded center tap; heater winding with one side grounded. KEA, as read, is written along its primary.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "117V" }, { side: "R", pins: ["F1", "F2"], label: "5V" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "Heaters" }] }),
  gnd("GCT", 530, 740, 270),
  jn("JH1", 580, 790),
  c("lamp", "PL", 580, 830, 90, "Pilot lamp", "Pilot light across the heater winding."),
  jn("JH2", 580, 870),
  gnd("GH", 580, 890),
  c("block", "HT", 750, 830, 0, "V1–V3 heaters", "Heaters of V1 to V3. The sheet prints no voltage for this winding; these tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V4", 660, 670, 180, "5Y3", "Full-wave rectifier; B+ is taken from its filament. The sheet's reading there is blurred: 350V or 330V.", { pinNums: { P1: "6", P2: "4", F1: "8", F2: "2" } }),
  jn("JR", 670, 590),
  jn("JN0", 800, 590),
  c("ecap", "C5", 800, 650, 90, "20µF", "First filter (reservoir) cap. The sheet prints just \"20\"."),
  gnd("GC5", 800, 700),
  c("resistor", "R11", 890, 590, 0, "?", "Dropping resistor to the output transformer's supply. The sheet draws it without a value. It carries the whole amp's current."),
  jn("JN1", 980, 590),
  nl("NB1s", 980, 570, 270, "B+1", "325"),
  c("ecap", "C6", 980, 650, 90, "10µF", "Filter cap for the output transformer's supply. The sheet prints just \"10\"."),
  gnd("GC6", 980, 700),
  c("resistor", "R12", 1070, 590, 0, "10K", "Dropping resistor to the power tubes' screen supply."),
  jn("JN2", 1160, 590),
  nl("NB2s", 1160, 570, 270, "B+2"),
  c("ecap", "C7", 1160, 650, 90, "10µF", "Filter cap for the power tubes' screens. The sheet prints just \"10\"."),
  gnd("GC7", 1160, 700),
  c("resistor", "R13", 1250, 590, 0, "22K", "Dropping resistor to V1's supply."),
  jn("JN3", 1340, 590),
  nl("NB3s", 1340, 570, 270, "B+3", "240"),
  c("ecap", "C8", 1340, 650, 90, "10µF", "Filter cap for V1's supply. The sheet prints just \"10\"."),
  gnd("GC8", 1340, 700),
];

wn = 0;
const wires: Wire[] = [
  // Inputs
  w("J1.SW", "GJ1s.g"),
  w("J1.S", "GJ1.g"),
  w("J1.T", "JI1.j"),
  w("JI1.j", "JI2.j"),
  w("JI2.j", "R1.1"),
  w("R1.2", "GR1.g"),
  w("JI2.j", "R2.1"),
  w("J2.SW", "JI1.j", [150, 340]),
  w("J2.S", "GJ2.g"),
  w("J2.T", "R3.1"),
  w("R2.2", "JIN.j"),
  w("R3.2", "JIN.j", [330, 360]),
  // V1
  w("JIN.j", "V1a.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R4.1"),
  w("R4.2", "GR4.g"),
  w("JK1.j", "C1.+", [490, 260]),
  w("C1.-", "GC1.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R5.2"),
  w("R5.1", "NB3a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "VR1.cw", [590, 130]),
  w("VR1.ccw", "GVR1.g"),
  w("VR1.w", "V1b.G"),
  w("V1b.K", "R6.1"),
  w("R6.2", "GR6.g"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R7.2"),
  w("R7.1", "NB3b.n"),
  w("JP2.j", "C3.1"),
  w("C3.2", "JG2.j", [880, 130]),
  // Power stage
  w("JG2.j", "R8.1"),
  w("R8.2", "GR8.g"),
  w("JG2.j", "JG3.j"),
  w("JG3.j", "V2.G1"),
  w("JG3.j", "R9.1"),
  w("R9.2", "V3.G1", [950, 430]),
  w("V2.K", "JK3.j"),
  w("JK3.j", "V3.K"),
  w("V2.G2", "JSC.j", [1110, 190]),
  w("V3.G2", "JSC.j", [1110, 440]),
  w("JSC.j", "NB2a.n"),
  w("JK3.j", "JK4.j"),
  w("JK4.j", "R10.1"),
  w("R10.2", "GR10.g"),
  w("JK4.j", "C4.+", [1240, 320]),
  w("C4.-", "GC4.g"),
  w("V2.P", "JPL.j", [1040, 80]),
  w("V3.P", "JPL.j", [1040, 500], [1320, 500]),
  w("JPL.j", "T2.P"),
  w("NB1a.n", "T2.BP"),
  w("T2.S1", "SPK.+"),
  w("T2.S2", "SPK.-"),
  // Mains and power transformer
  w("AC.L", "S1.1", [160, 730], [160, 670]),
  w("AC.N", "F1.1", [160, 750], [160, 810]),
  w("S1.2", "T1.P1", [330, 670], [330, 730]),
  w("F1.2", "T1.P2", [330, 810], [330, 750]),
  w("T1.HVCT", "GCT.g"),
  w("T1.H1", "JH1.j"),
  w("T1.H2", "JH2.j", [530, 810], [530, 870]),
  w("JH1.j", "PL.1"),
  w("PL.2", "JH2.j"),
  w("JH2.j", "GH.g"),
  w("JH1.j", "HT.a", [650, 790], [650, 820]),
  w("JH2.j", "HT.b", [650, 870], [650, 840]),
  // Rectifier and filter string
  w("T1.HV1", "V4.P2", [640, 720]),
  w("T1.HV2", "V4.P1", [680, 760]),
  w("T1.F1", "JR.j", [510, 670], [510, 590]),
  w("JR.j", "V4.F1"),
  w("T1.F2", "V4.F2", [540, 690], [540, 610], [650, 610]),
  w("JR.j", "JN0.j"),
  w("JN0.j", "C5.+"),
  w("C5.-", "GC5.g"),
  w("JN0.j", "R11.1"),
  w("R11.2", "JN1.j"),
  w("JN1.j", "NB1s.n"),
  w("JN1.j", "C6.+"),
  w("C6.-", "GC6.g"),
  w("JN1.j", "R12.1"),
  w("R12.2", "JN2.j"),
  w("JN2.j", "NB2s.n"),
  w("JN2.j", "C7.+"),
  w("C7.-", "GC7.g"),
  w("JN2.j", "R13.1"),
  w("R13.2", "JN3.j"),
  w("JN3.j", "NB3s.n"),
  w("JN3.j", "C8.+"),
  w("C8.-", "GC8.g"),
];

const schematic: Schematic = {
  title: "Gibson GA-8 Gibsonette",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 880, y: 780, width: 520, text: "DC voltages are the sheet's own, measured to chassis with a 20,000Ω/V meter." },
    { id: "a2", x: 880, y: 830, width: 520, text: "The sheet has no part numbers: all of them, the tube numbers and the B+ labels are ours. The 6V6 pin numbers are handwritten on it; the other pin numbers are the tubes' standard ones." },
    { id: "a3", x: 880, y: 910, width: 520, text: "Tube location, left to right as the sheet draws it: 12AX7, 6V6GT, 6V6GT, 5Y3GT." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-8-gibsonette",
  name: "GA-8 Gibsonette",
  maker: "Gibson",
  family: "GA-8",
  code: "GA-8",
  years: "Late 1950s",
  era: "Late 50s GA series",
  summary:
    "A simple combo with an unusual output stage: two cathode-biased 6V6s in parallel, single-ended, for about twice the power of a one-6V6 student amp. Ahead of them are one 12AX7 and a volume control, and a 5Y3 supplies the B+. There is no tone control and no negative feedback.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a small, faint scan of Gibson's one-page schematic, titled \"Gibsonette Model Amplifier\"; it never says GA-8. The resistor R11, between the rectifier and the output transformer's supply, has no value on the sheet (shown as \"?\"). Check first: the voltage at the rectifier reads as 350V or 330V, so it is not on the drawing. R9 (470), R10 (200) and the 82K input resistors are faint. The transformer number KEA is as read. Capacitor values have no units on the sheet and are read as µF, and no polarity is marked. The sheet prints no fuse rating, wattages, capacitor voltage ratings, heater voltage or speaker data. Which half of the 12AX7 comes first is our choice. Years and output power are not on the sheet. There is no layout, only a tube location sketch.",
  sources: [{ file: "Amps1/Gibson/GA/GA-8 Gibsonette.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 8–10W (not on the sheet)",
    preamp: "1 × 12AX7",
    powerTubes: "2 × 6V6 (parallel single-ended, cathode biased)",
    rectifier: "5Y3",
    bias: "cathode",
    controls: "Volume. Power switch",
    speaker: "Not on the sheet",
    difficulty: 1,
    buildHours: "10–16",
    approxCost: "$350–600",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3",
    bias: "cathode",
    powerTube: "6V6",
    powerTubeCount: 2,
    board: "tagstrip",
    extraSteps: [
      {
        title: "Parallel power tubes",
        body: "The two 6V6s work side by side, not push-pull: their plates, screens and cathodes are joined. The output transformer must be a single-ended (gapped) type rated for both tubes' current, about 80mA, with half the primary impedance of a one-6V6 amp.",
      },
      {
        title: "Choosing R11",
        body: "The sheet gives no value for the resistor between the first two filter caps. Start with a 5W or bigger part of a few hundred ohms or less and adjust it until the output transformer's supply is near 325V.",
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
    typicalPlate: "320V",
  }),
  mods: [
    {
      title: "Grounded cord",
      body: "Fit a 3-prong cord or IEC inlet and bond its earth to the chassis, with the fuse and power switch both in the hot side. This is a safety upgrade, not a tone mod: do it on every build.",
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 3,
    noval: 1,
    knobs: 1,
    extra: [
      { item: "Input jacks, switched", qty: 2 },
      { item: "Power switch (SPST)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
