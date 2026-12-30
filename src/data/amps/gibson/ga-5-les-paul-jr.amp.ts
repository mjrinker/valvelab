/**
 * Gibson GA-5 Les Paul Junior: transcribed from the one-page schematic
 * Amps1/Gibson/GA/GA-5 Les Paul Jr..pdf, a redrawn sheet dated 4/1/97.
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
  c("capacitor", "C1", 320, 200, 0, ".02µF", "Input coupling cap: keeps V1's grid-leak bias voltage off the guitar."),
  jn("JG1", 380, 200),
  c("resistor", "R3", 380, 260, 90, "10M", "V1 grid leak. The tube's tiny grid current through it makes V1's bias."),
  gnd("GR3", 380, 310),
  c("pentode", "V1", 470, 200, 0, "6SJ7", "Pentode preamp stage. The cathode goes straight to ground and the suppressor (pin 3) is tied to the cathode.", { pinNums: { P: "8", G1: "4", G2: "6", K: "5" } }),
  gnd("GV1", 470, 260),
  jn("JP1", 470, 130),
  c("resistor", "R4", 470, 70, 90, "220K", "V1 plate load."),
  nl("NB2a", 470, 20, 270, "B+2"),
  jn("JS1", 560, 190),
  c("resistor", "R5", 560, 70, 90, "2.2M", "V1 screen resistor."),
  nl("NB2b", 560, 20, 270, "B+2"),
  c("capacitor", "C2", 560, 260, 90, ".05µF", "V1 screen bypass cap."),
  gnd("GC2", 560, 310),
  c("capacitor", "C3", 640, 130, 0, ".02µF", "Coupling cap from V1 to the volume control."),
  c("pot", "VR1", 720, 200, 90, "1M", "Volume control. Its wiper drives V2's grid directly, and the pot is also V2's grid leak."),
  gnd("GVR1", 720, 260),

  /* ---- Power stage ---- */
  c("pentode", "V2", 890, 200, 0, "6V6", "Single-ended class-A power tube, cathode biased.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  nl("NB2c", 960, 190, 0, "B+2"),
  jn("JK2", 890, 260),
  c("resistor", "R6", 890, 310, 90, "470", "V2 cathode bias resistor. The sheet prints no wattage; use at least 1W."),
  gnd("GR6", 890, 360),
  c("ecap", "C4", 970, 310, 90, "20µF", "V2 cathode bypass.", { rating: "50V" }),
  gnd("GC4", 970, 360),
  c("ot", "T2", 1070, 100, 0, "Output", "Single-ended output transformer. The sheet gives the lead colors: blue to the plate, red to B+, green and black to the speaker.", { pinNums: { P: "blue", BP: "red", S1: "green", S2: "black" } }),
  nl("NB1a", 1010, 120, 180, "B+1"),
  c("speaker", "SPK", 1220, 100, 0, "8Ω", "Speaker, wired straight to the output transformer. Neither side is grounded on the sheet."),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 80, 580, 0, "120V plug", "Original 2-prong AC cord, 120V AC, 50-60Hz. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("fuse", "F1", 240, 510, 0, "1A", "Mains fuse."),
  c("switch", "S1", 240, 650, 0, "Power", "Power switch, in the other side of the line. Put it and the fuse in the hot side in a modern build."),
  c("xfmr", "T1", 440, 580, 0, "Power", "Power transformer: primary; 5V rectifier winding; HV secondary with grounded center tap; 6.3V heater winding with one side grounded.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "120V" }, { side: "R", pins: ["F1", "F2"], label: "5V" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "6.3V" }] }),
  gnd("GCT", 530, 580, 270),
  jn("JH1", 580, 630),
  c("lamp", "PL", 580, 670, 90, "Pilot lamp", "Pilot light across the heater winding."),
  jn("JH2", 580, 710),
  gnd("GH", 580, 730),
  c("block", "HT", 750, 670, 0, "V1, V2 heaters", "Heaters of V1 and V2, 6.3V AC: pins 2 to the live side, pins 7 to the grounded side.", { blockPins: [{ name: "a", side: "L", label: "2" }, { name: "b", side: "L", label: "7" }] }),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V3", 660, 510, 180, "5Y3", "Full-wave rectifier; B+ is taken from its filament.", { pinNums: { P1: "6", P2: "4", F1: "8", F2: "2" } }),
  jn("JR", 670, 430),
  jn("JN0", 800, 430),
  c("ecap", "C5", 800, 490, 90, "20µF", "First filter (reservoir) cap.", { rating: "450V" }),
  gnd("GC5", 800, 540),
  c("resistor", "R7", 890, 430, 0, "470", "Dropping resistor to the output transformer's supply. It carries the whole amp's current; the sheet prints no wattage."),
  jn("JN1", 980, 430),
  nl("NB1s", 980, 410, 270, "B+1"),
  c("ecap", "C6", 980, 490, 90, "10µF", "Filter cap for the output transformer's supply.", { rating: "450V" }),
  gnd("GC6", 980, 540),
  c("resistor", "R8", 1070, 430, 0, "22K", "Dropping resistor to the supply for V2's screen and V1."),
  jn("JN2", 1160, 430),
  nl("NB2s", 1160, 410, 270, "B+2"),
  c("ecap", "C7", 1160, 490, 90, "10µF", "Filter cap for V2's screen and V1.", { rating: "450V" }),
  gnd("GC7", 1160, 540),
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
  w("JIN.j", "C1.1"),
  w("C1.2", "JG1.j"),
  w("JG1.j", "R3.1"),
  w("R3.2", "GR3.g"),
  w("JG1.j", "V1.G1"),
  w("V1.K", "GV1.g"),
  w("V1.P", "JP1.j"),
  w("JP1.j", "R4.2"),
  w("R4.1", "NB2a.n"),
  w("V1.G2", "JS1.j"),
  w("JS1.j", "R5.2"),
  w("R5.1", "NB2b.n"),
  w("JS1.j", "C2.1"),
  w("C2.2", "GC2.g"),
  w("JP1.j", "C3.1"),
  w("C3.2", "VR1.cw", [720, 130]),
  w("VR1.ccw", "GVR1.g"),
  // Power stage
  w("VR1.w", "V2.G1"),
  w("V2.G2", "NB2c.n"),
  w("V2.K", "JK2.j"),
  w("JK2.j", "R6.1"),
  w("R6.2", "GR6.g"),
  w("JK2.j", "C4.+", [970, 260]),
  w("C4.-", "GC4.g"),
  w("V2.P", "T2.P", [890, 80]),
  w("NB1a.n", "T2.BP"),
  w("T2.S1", "SPK.+"),
  w("T2.S2", "SPK.-"),
  // Mains and power transformer
  w("AC.L", "F1.1", [160, 570], [160, 510]),
  w("AC.N", "S1.1", [160, 590], [160, 650]),
  w("F1.2", "T1.P1", [330, 510], [330, 570]),
  w("S1.2", "T1.P2", [330, 650], [330, 590]),
  w("T1.HVCT", "GCT.g"),
  w("T1.H1", "JH1.j"),
  w("T1.H2", "JH2.j", [530, 650], [530, 710]),
  w("JH1.j", "PL.1"),
  w("PL.2", "JH2.j"),
  w("JH2.j", "GH.g"),
  w("JH1.j", "HT.a", [650, 630], [650, 660]),
  w("JH2.j", "HT.b", [650, 710], [650, 680]),
  // Rectifier and filter string
  w("T1.HV1", "V3.P2", [640, 560]),
  w("T1.HV2", "V3.P1", [680, 600]),
  w("T1.F1", "JR.j", [510, 510], [510, 430]),
  w("JR.j", "V3.F1"),
  w("T1.F2", "V3.F2", [540, 530], [540, 450], [650, 450]),
  w("JR.j", "JN0.j"),
  w("JN0.j", "C5.+"),
  w("C5.-", "GC5.g"),
  w("JN0.j", "R7.1"),
  w("R7.2", "JN1.j"),
  w("JN1.j", "NB1s.n"),
  w("JN1.j", "C6.+"),
  w("C6.-", "GC6.g"),
  w("JN1.j", "R8.1"),
  w("R8.2", "JN2.j"),
  w("JN2.j", "NB2s.n"),
  w("JN2.j", "C7.+"),
  w("C7.-", "GC7.g"),
];

const schematic: Schematic = {
  title: "Gibson GA-5 Les Paul Junior",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 860, y: 630, width: 440, text: "V1 pin 3 (suppressor) is tied to pin 5 (cathode). The sheet gives no voltages. It numbers only the tubes and jacks: all other part numbers and the B+1 and B+2 labels are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-5-les-paul-jr",
  name: "GA-5 Les Paul Junior",
  maker: "Gibson",
  family: "GA-5",
  code: "GA-5",
  years: "c. 1954–1957",
  era: "Mid 50s GA series",
  summary:
    "Gibson's small student combo for the Les Paul Junior guitar: a 6SJ7 pentode, a volume control and a single cathode-biased 6V6, with a 5Y3 rectifier. Two inputs share the one stage of preamp gain, and there is no tone control and no negative feedback.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page redrawn schematic titled \"Gibson Les Paul JR. Amplifier\", dated 4/1/97, not from a Gibson original: it may show an amp as found, with later parts. All its values are clear. The sheet prints no voltages, wattages, coupling cap ratings, speaker size or transformer part numbers. Years and output power are not on the sheet. There is no layout.",
  sources: [{ file: "Amps1/Gibson/GA/GA-5 Les Paul Jr..pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 4W (not on the sheet)",
    preamp: "1 × 6SJ7",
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
        title: "Grid-leak biased input stage",
        body: "V1 has no cathode resistor. It is biased by grid current through the 10M resistor R3, so the input cap C1 must not leak. Keep C1, R3 and the lead to pin 4 short and away from the heater wiring.",
      },
    ],
    finalNotes: "There is no negative feedback loop, and the speaker is wired straight to the output transformer: never run the amp without it.",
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
      title: "Grounded cord",
      body: "Fit a 3-prong cord or IEC inlet and bond its earth to the chassis, with the fuse and power switch both in the hot side. This is a safety upgrade, not a tone mod: do it on every build.",
    },
    {
      title: "Grid stopper on the 6V6",
      body: "Put a 1.5K resistor in series with V2's grid, soldered right at the socket. It helps keep the power tube from oscillating and doesn't change the tone.",
      patch: {
        removeWires: [{ a: "VR1.w", b: "V2.G1" }],
        addParts: [c("resistor", "mod-RGS", 800, 200, 0, "1.5K", "Added grid stopper, soldered at V2's socket.", { ref: "R9" })],
        addWires: [
          { id: "mod-w1", a: "VR1.w", b: "mod-RGS.1" },
          { id: "mod-w2", a: "mod-RGS.2", b: "V2.G1" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 3,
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
