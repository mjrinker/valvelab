/**
 * Gibson GA-5 Skylark: transcribed from the one-page schematic
 * Amps1/Gibson/GA/GA-5 Skylark.pdf, a redrawn sheet dated 4/1/97 and titled "Model GA-5".
 *
 * The sheet numbers only the tubes and the jacks; every other reference designator is ours.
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

const parts: Part[] = [
  /* ---- Inputs ---- */
  c("jacksw", "J1", 70, 200, 0, "Inst.", "Instrument input 1. Its switch grounds the tip with no plug."),
  gnd("GJ1s", 130, 180, 270),
  gnd("GJ1", 100, 240),
  c("jack", "J2", 70, 310, 0, "Inst.", "Instrument input 2."),
  gnd("GJ2", 100, 350),
  c("resistor", "R1", 200, 200, 0, "47K", "Input 1 mixing resistor."),
  c("resistor", "R2", 200, 310, 0, "47K", "Input 2 mixing resistor."),
  jn("JIN", 260, 200),

  /* ---- V1 ---- */
  c("triode", "V1a", 340, 200, 0, "12AX7", "First gain stage.", { pinNums: { P: "6", G: "7", K: "8" } }),
  jn("JK1", 340, 260),
  c("resistor", "R3", 340, 310, 90, "2.2K", "V1a cathode resistor."),
  gnd("GR3", 340, 360),
  c("ecap", "C1", 420, 310, 90, "20µF", "V1a cathode bypass."),
  gnd("GC1", 420, 360),
  jn("JP1", 340, 130),
  c("resistor", "R4", 340, 70, 90, "220K", "V1a plate load."),
  nl("NB3a", 340, 20, 270, "B+3"),
  c("capacitor", "C2", 430, 130, 0, ".02µF", "Coupling cap from V1a to the volume control."),
  c("pot", "VR1", 520, 200, 90, "?", "Volume control. The sheet draws the pot without a name or a value.", { panel: "Volume" }),
  gnd("GVR1", 520, 260),
  c("triode", "V1b", 690, 200, 0, "12AX7", "Second gain stage. The negative feedback comes in at its cathode.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { K: "1.5V" } }),
  jn("JK2", 690, 260),
  c("resistor", "R5", 690, 310, 90, "2.2K", "V1b cathode resistor, not bypassed: the feedback is developed across it."),
  gnd("GR5", 690, 360),
  jn("JP2", 690, 130),
  c("resistor", "R6", 690, 70, 90, "220K", "V1b plate load."),
  nl("NB3b", 690, 20, 270, "B+3"),
  c("capacitor", "C3", 770, 130, 0, ".02µF", "Coupling cap from V1b to V2."),
  c("resistor", "R9", 890, -50, 0, "47K", "Negative feedback resistor, from the speaker's green lead to V1b's cathode."),

  /* ---- Power stage ---- */
  jn("JG2", 840, 200),
  c("resistor", "R7", 840, 260, 90, "220K", "V2 grid-leak resistor."),
  gnd("GR7", 840, 310),
  c("pentode", "V2", 930, 200, 0, "6V6", "Single-ended class-A power tube, cathode biased.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  nl("NB2a", 1000, 190, 0, "B+2"),
  jn("JK3", 930, 260),
  c("resistor", "R8", 930, 310, 90, "470", "V2 cathode bias resistor. The sheet prints no wattage; use at least 1W."),
  gnd("GR8", 930, 360),
  c("ecap", "C4", 1010, 310, 90, "25µF", "V2 cathode bypass.", { rating: "50V" }),
  gnd("GC4", 1010, 360),
  c("ot", "T2", 1110, 100, 0, "Output", "Single-ended output transformer. The sheet gives the lead colors: blue to the plate, red to B+, green and black to the speaker.", { pinNums: { P: "blue", BP: "red", S1: "green", S2: "black" } }),
  nl("NB1a", 1050, 120, 180, "B+1"),
  jn("JSP", 1200, 80),
  c("speaker", "SPK", 1270, 100, 0, "8Ω", "Speaker, wired straight to the output transformer. The sheet draws neither side grounded."),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 80, 620, 0, "120V plug", "Original 2-prong AC cord, 120V AC, 50-60Hz. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("fuse", "F1", 240, 550, 0, "1A", "Mains fuse."),
  jn("JL", 330, 550),
  c("capacitor", "C8", 330, 490, 90, ".02µF", "Line-to-chassis death cap. It can put mains voltage on the chassis: leave it out of a modern build with a grounded cord."),
  gnd("GC8", 330, 440, 180),
  c("switch", "S1", 240, 690, 0, "Power", "Power switch, in the other side of the line. Put it and the fuse in the hot side in a modern build."),
  c("xfmr", "T1", 440, 620, 0, "Power", "Power transformer: primary; 5V rectifier winding; HV secondary, 300V AC each side of its grounded center tap; 6.3V heater winding with one side grounded.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "120V" }, { side: "R", pins: ["F1", "F2"], label: "5V" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "6.3V" }] }),
  gnd("GCT", 530, 620, 270),
  jn("JH1", 580, 670),
  c("lamp", "PL", 580, 710, 90, "Pilot lamp", "Pilot light across the heater winding."),
  jn("JH2", 580, 750),
  gnd("GH", 580, 770),
  c("block", "HT", 750, 710, 0, "V1, V2 heaters", "Heaters of V1 and V2, 6.3V AC. V1: pins 4 and 5 to the live side, pin 9 to the grounded side. V2: pin 2 live, pin 7 grounded.", { blockPins: [{ name: "a", side: "L", label: "4,5/2" }, { name: "b", side: "L", label: "9/7" }] }),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V3", 660, 550, 180, "5Y3", "Full-wave rectifier; B+ is taken from its filament.", { pinNums: { P1: "6", P2: "4", F1: "8", F2: "2" }, voltages: { F1: "380V" } }),
  jn("JR", 670, 470),
  jn("JN1", 820, 470),
  nl("NB1s", 820, 450, 270, "B+1", "380V"),
  c("ecap", "C5", 820, 530, 90, "20µF", "First filter (reservoir) cap; it also feeds the output transformer.", { rating: "450V" }),
  gnd("GC5", 820, 580),
  c("resistor", "R10", 910, 470, 0, "10K", "Dropping resistor to V2's screen supply."),
  jn("JN2", 1000, 470),
  nl("NB2s", 1000, 450, 270, "B+2"),
  c("ecap", "C6", 1000, 530, 90, "10µF", "Filter cap for V2's screen.", { rating: "450V" }),
  gnd("GC6", 1000, 580),
  c("resistor", "R11", 1090, 470, 0, "22K", "Dropping resistor to V1's supply."),
  jn("JN3", 1180, 470),
  nl("NB3s", 1180, 450, 270, "B+3"),
  c("ecap", "C7", 1180, 530, 90, "10µF", "Filter cap for V1's supply.", { rating: "450V" }),
  gnd("GC7", 1180, 580),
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
  w("R2.2", "JIN.j", [260, 310]),
  // V1
  w("JIN.j", "V1a.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R3.1"),
  w("R3.2", "GR3.g"),
  w("JK1.j", "C1.+", [420, 260]),
  w("C1.-", "GC1.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R4.2"),
  w("R4.1", "NB3a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "VR1.cw", [520, 130]),
  w("VR1.ccw", "GVR1.g"),
  w("VR1.w", "V1b.G"),
  w("V1b.K", "JK2.j"),
  w("JK2.j", "R5.1"),
  w("R5.2", "GR5.g"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R6.2"),
  w("R6.1", "NB3b.n"),
  w("JP2.j", "C3.1"),
  w("C3.2", "JG2.j", [840, 130]),
  w("R9.1", "JK2.j", [600, -50], [600, 260]),
  w("R9.2", "JSP.j", [1200, -50]),
  // Power stage
  w("JG2.j", "R7.1"),
  w("R7.2", "GR7.g"),
  w("JG2.j", "V2.G1"),
  w("V2.G2", "NB2a.n"),
  w("V2.K", "JK3.j"),
  w("JK3.j", "R8.1"),
  w("R8.2", "GR8.g"),
  w("JK3.j", "C4.+", [1010, 260]),
  w("C4.-", "GC4.g"),
  w("V2.P", "T2.P", [930, 80]),
  w("NB1a.n", "T2.BP"),
  w("T2.S1", "JSP.j"),
  w("JSP.j", "SPK.+"),
  w("T2.S2", "SPK.-"),
  // Mains and power transformer
  w("AC.L", "F1.1", [160, 610], [160, 550]),
  w("AC.N", "S1.1", [160, 630], [160, 690]),
  w("F1.2", "JL.j"),
  w("JL.j", "C8.2"),
  w("C8.1", "GC8.g"),
  w("JL.j", "T1.P1", [330, 610]),
  w("S1.2", "T1.P2", [330, 690], [330, 630]),
  w("T1.HVCT", "GCT.g"),
  w("T1.H1", "JH1.j"),
  w("T1.H2", "JH2.j", [530, 690], [530, 750]),
  w("JH1.j", "PL.1"),
  w("PL.2", "JH2.j"),
  w("JH2.j", "GH.g"),
  w("JH1.j", "HT.a", [650, 670], [650, 700]),
  w("JH2.j", "HT.b", [650, 750], [650, 720]),
  // Rectifier and filter string
  w("T1.HV1", "V3.P2", [640, 600]),
  w("T1.HV2", "V3.P1", [680, 640]),
  w("T1.F1", "JR.j", [510, 550], [510, 470]),
  w("JR.j", "V3.F1"),
  w("T1.F2", "V3.F2", [540, 570], [540, 490], [650, 490]),
  w("JR.j", "JN1.j"),
  w("JN1.j", "NB1s.n"),
  w("JN1.j", "C5.+"),
  w("C5.-", "GC5.g"),
  w("JN1.j", "R10.1"),
  w("R10.2", "JN2.j"),
  w("JN2.j", "NB2s.n"),
  w("JN2.j", "C6.+"),
  w("C6.-", "GC6.g"),
  w("JN2.j", "R11.1"),
  w("R11.2", "JN3.j"),
  w("JN3.j", "NB3s.n"),
  w("JN3.j", "C7.+"),
  w("C7.-", "GC7.g"),
];

const schematic: Schematic = {
  title: "Gibson GA-5 Skylark",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 880, y: 670, width: 440, text: "The sheet gives 300V AC at each of V3's plates; the other voltages shown are the only ones it has. It numbers only the tubes and jacks: all other part numbers and the B+ labels are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-5-skylark",
  name: "GA-5 Skylark",
  maker: "Gibson",
  family: "GA-5",
  code: "GA-5",
  years: "c. 1957–1962",
  era: "Late 50s and early 60s GA series",
  summary:
    "The 12AX7 version of Gibson's smallest combo: two triode stages, one volume control and a single cathode-biased 6V6, with a 5Y3 rectifier. A 47K resistor feeds the speaker signal back to the second stage's cathode. It is close in design to the tweed Champ 5F1, and much simpler than the later Crest and tremolo Skylarks.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page redrawn schematic titled \"Gibson Model GA-5 Amplifier\", dated 4/1/97, not from a Gibson original: it doesn't use the name Skylark, and it may show an amp as found. The volume pot has no value on the sheet (shown as \"?\"). Check first: the sheet grounds neither side of the speaker, and without a ground on the black lead the feedback has no return path, so a ground there was probably left out of the drawing. Only the 1.5V, 380V and 300V AC readings are printed. The sheet prints no wattages, coupling cap ratings, speaker size or transformer part numbers. Years and output power are not on the sheet. There is no layout.",
  sources: [{ file: "Amps1/Gibson/GA/GA-5 Skylark.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 5W (not on the sheet)",
    preamp: "1 × 12AX7",
    powerTubes: "1 × 6V6 (single-ended, cathode biased)",
    rectifier: "5Y3",
    bias: "cathode",
    controls: "Volume. Power switch",
    speaker: "8Ω (size not on the sheet)",
    difficulty: 1,
    buildHours: "8–14",
    approxCost: "$300–500",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3",
    bias: "cathode",
    powerTube: "6V6",
    powerTubeCount: 1,
    board: "tagstrip",
    extraSteps: [
      {
        title: "Leave out the line cap",
        body: "The original has a .02µF cap (C8) from one side of the mains to the chassis. Leave it out and use a grounded cord.",
      },
      {
        title: "Ground the speaker's black lead",
        body: "The sheet shows no ground on the output transformer's secondary, but the feedback through R9 needs one. Ground the black lead at the speaker connection.",
      },
    ],
    finalNotes: "The speaker is wired straight to the output transformer: never run the amp without it.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 1,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 470,
  }),
  mods: [
    {
      title: "Grounded cord, no death cap",
      body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and leave out C8. This is a safety upgrade, not a tone mod: do it on every build.",
      patch: {
        removeWires: [{ a: "JL.j", b: "C8.2" }, { a: "C8.1", b: "GC8.g" }],
        removeParts: ["C8", "GC8"],
      },
    },
    {
      title: "Ground the speaker's black lead",
      body: "Gives the negative feedback its return path. The sheet doesn't draw this ground, but the feedback loop can't work as intended without it.",
      patch: {
        addParts: [jn("mod-JSG", 1200, 120), gnd("mod-GSP", 1200, 150)],
        removeWires: [{ a: "T2.S2", b: "SPK.-" }],
        addWires: [
          { id: "mod-w1", a: "T2.S2", b: "mod-JSG.j" },
          { id: "mod-w2", a: "mod-JSG.j", b: "SPK.-" },
          { id: "mod-w3", a: "mod-JSG.j", b: "mod-GSP.g" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 2,
    noval: 1,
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
