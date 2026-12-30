/**
 * Gibson GA-15: transcribed from Gibson's one-page schematic, Amps1/Gibson/GA/GA-15.pdf.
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

/** Dual-triode halves: a at the top, b upside down below it (plate at the bottom) */
const flip = { mirror: true }; // with rot 180
const power = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } };
const powerRole = "One of two push-pull power tubes, cathode biased.";

const parts: Part[] = [
  /* ---- Inputs ---- */
  c("jacksw", "J1", 60, 160, 0, "1", "Input of the first channel. Its switch grounds the tip with no plug."),
  gnd("GJ1s", 110, 140, 270),
  gnd("GJ1", 90, 200),
  c("capacitor", "C1", 190, 160, 0, ".01µF", "Input coupling cap: keeps V1A's grid-leak bias voltage off the source."),
  c("jacksw", "J2", 60, 520, 0, "2", "First input of the second channel. Its switch grounds the tip with no plug."),
  gnd("GJ2s", 110, 500, 270),
  gnd("GJ2", 90, 560),
  c("resistor", "R3", 150, 520, 0, "47K", "Mixing resistor for input 2."),
  c("jack", "J3", 60, 630, 0, "3", "Second input of the second channel."),
  gnd("GJ3", 90, 670),
  c("resistor", "R4", 150, 630, 0, "47K", "Mixing resistor for input 3."),
  c("jack", "J4", 60, 740, 0, "4", "Third input of the second channel."),
  gnd("GJ4", 90, 780),
  c("resistor", "R5", 150, 740, 0, "47K", "Mixing resistor for input 4."),
  jn("JM1", 200, 520),
  jn("JM2", 200, 630),
  c("capacitor", "C2", 240, 520, 0, ".05µF", "Input coupling cap: keeps V1B's grid-leak bias voltage off the source."),

  /* ---- V1 ---- */
  jn("JG1", 300, 160),
  c("resistor", "R1", 300, 240, 90, "4.7 meg", "V1A grid leak. The tube's tiny grid current through it makes V1A's bias."),
  jn("JGN", 300, 320),
  gnd("GGN", 260, 320, 90),
  c("resistor", "R2", 300, 420, 90, "4.7 meg", "V1B grid leak. The tube's tiny grid current through it makes V1B's bias."),
  jn("JG2", 300, 520),
  c("triode", "V1a", 410, 160, 0, "12AX7", "First channel's gain stage. Both cathodes of V1 go straight to ground.", { pinNums: { P: "1", G: "2", K: "3" } }),
  c("triode", "V1b", 410, 520, 180, "12AX7", "Second channel's gain stage. Both cathodes of V1 go straight to ground.", { ...flip, pinNums: { P: "6", G: "7", K: "8" } }),
  jn("JK1", 410, 320),
  jn("JP1", 410, 90),
  c("resistor", "R6", 410, 30, 90, "100K", "V1A plate load."),
  nl("NB3a", 410, -20, 270, "B+3"),
  jn("JP2", 410, 590),
  c("resistor", "R7", 410, 650, 90, "100K", "V1B plate load."),
  nl("NB3b", 410, 700, 90, "B+3"),

  /* ---- Volumes and tone ---- */
  c("capacitor", "C3", 520, 90, 0, ".05µF", "First channel's coupling cap."),
  c("pot", "VR1", 720, 180, 270, "1 meg", "First channel's volume. The signal comes in on the wiper and leaves by the top lug, so the two volumes interact. The sheet doesn't name it.", { ...flip, panel: "Volume 1" }),
  jn("JVG", 720, 300),
  gnd("GVG", 760, 300, 270),
  c("pot", "VR2", 720, 420, 270, "1 meg", "Second channel's volume, wired backwards like the other one. The sheet doesn't name it.", { panel: "Volume 2" }),
  jn("JMX", 820, 90),
  jn("JMT", 820, 490),
  c("capacitor", "C4", 520, 590, 0, ".05µF", "Second channel's coupling cap."),
  c("capacitor", "C5", 820, 560, 90, ".01µF", "Tone cap, in series with the tone control."),
  c("pot", "VR3", 910, 640, 270, "250K", "Tone control, wired as a variable resistor from C5 to ground: the less resistance, the fewer highs. The sheet doesn't name it and leaves one end open.", { ...flip, panel: "Tone" }),
  gnd("GVR3", 910, 700),

  /* ---- Phase inverter ---- */
  c("triode", "V2a", 1080, 160, 0, "6SL7", "Second gain stage; also drives V3.", { pinNums: { P: "2", G: "1", K: "3" } }),
  c("triode", "V2b", 1080, 520, 180, "6SL7", "Phase inverter (paraphase): amplifies a small part of the signal at V3's grid and drives V4 with it, inverted.", { ...flip, pinNums: { P: "5", G: "4", K: "6" } }),
  jn("JK2", 1080, 320),
  c("resistor", "R8", 990, 320, 0, "470", "Cathode resistor shared by both halves of V2, not bypassed."),
  gnd("GR8", 940, 320, 90),
  jn("JP3", 1080, 90),
  c("resistor", "R9", 1080, 30, 90, "220K", "V2A plate load."),
  nl("NB3c", 1080, -20, 270, "B+3"),
  jn("JP4", 1080, 590),
  c("resistor", "R10", 1080, 650, 90, "220K", "V2B plate load."),
  nl("NB3d", 1080, 700, 90, "B+3"),
  c("capacitor", "C6", 1200, 90, 0, ".05µF", "Coupling cap to V3."),
  c("capacitor", "C7", 1200, 590, 0, ".05µF", "Coupling cap to V4."),
  jn("JG3", 1310, 90),
  c("resistor", "R11", 1310, 160, 90, "220K", "V3 grid leak, and the upper part of the divider that feeds V2B."),
  jn("JTP", 1310, 230),
  c("resistor", "R12", 1310, 290, 90, "6.8K", "Lower part of the divider that feeds V2B: sets how closely V4's drive matches V3's."),
  jn("JGG", 1310, 360),
  gnd("GGG", 1350, 360, 270),
  c("resistor", "R13", 1310, 480, 90, "220K", "V4 grid-leak resistor."),
  jn("JG4", 1310, 590),

  /* ---- Power stage ---- */
  c("pentode", "V3", 1470, 160, 0, "6V6GT", powerRole, power),
  c("pentode", "V4", 1470, 520, 180, "6V6GT", powerRole, { ...flip, ...power }),
  jn("JK3", 1470, 330),
  c("resistor", "R14", 1520, 380, 90, "200", "Cathode bias resistor shared by V3 and V4. The sheet prints no wattage and draws no bypass cap; use at least 3W."),
  gnd("GR14", 1520, 420),
  jn("JSC", 1610, 290),
  nl("NB2a", 1640, 290, 0, "B+2"),
  c("xfmr", "T2", 1840, 340, 0, "Output", "Output transformer. The sheet gives no part number, primary impedance or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  nl("NB1a", 1770, 340, 180, "B+1"),
  c("speaker", "SPK", 2000, 340, 0, "8Ω", "8Ω speaker, wired straight to the output transformer. The sheet grounds neither side."),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 80, 1060, 0, "117V plug", "Original 2-prong AC cord, 117V AC, 50-60 cycles. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("fuse", "F1", 240, 990, 0, "Fuse", "Mains fuse. The sheet prints no rating."),
  c("switch", "S1", 240, 1130, 0, "Switch", "Power switch, in the other side of the line. Put it and the fuse in the hot side in a modern build."),
  c("xfmr", "T1", 440, 1060, 0, "Power", "Power transformer: primary; rectifier filament winding; HV secondary and heater winding, both with grounded center taps. The sheet also draws a grounded shield between the windings.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "117V" }, { side: "R", pins: ["F1", "F2"], label: "5V" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 530, 1050, 270),
  gnd("GHC", 530, 1120, 270),
  c("block", "HT", 720, 1120, 0, "V1–V4 heaters", "Heaters of V1 to V4. The sheet draws two arrows and prints no voltage; these tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V5", 660, 980, 180, "5Y3GT", "Full-wave rectifier; B+ is taken from its filament.", { pinNums: { P1: "6", P2: "4", F1: "8", F2: "2" } }),
  jn("JR", 670, 900),
  jn("JN1", 840, 900),
  nl("NB1s", 840, 880, 270, "B+1"),
  c("ecap", "C8", 840, 960, 90, "20µF", "First filter (reservoir) cap; it also feeds the output transformer. The sheet prints just \"20\"."),
  gnd("GC8", 840, 1010),
  c("resistor", "R15", 940, 900, 0, "10K", "Dropping resistor to the power tubes' screen supply."),
  jn("JN2", 1040, 900),
  nl("NB2s", 1040, 880, 270, "B+2"),
  c("ecap", "C9", 1040, 960, 90, "10µF", "Filter cap for the power tubes' screens. The sheet prints just \"10\"."),
  gnd("GC9", 1040, 1010),
  c("resistor", "R16", 1140, 900, 0, "10K", "Dropping resistor to the supply for V1 and V2."),
  jn("JN3", 1240, 900),
  nl("NB3s", 1240, 880, 270, "B+3"),
  c("ecap", "C10", 1240, 960, 90, "10µF", "Filter cap for V1 and V2's supply. The sheet prints just \"10\"."),
  gnd("GC10", 1240, 1010),
];

wn = 0;
const wires: Wire[] = [
  // Inputs
  w("J1.SW", "GJ1s.g"),
  w("J1.S", "GJ1.g"),
  w("J1.T", "C1.1"),
  w("C1.2", "JG1.j"),
  w("J2.SW", "GJ2s.g"),
  w("J2.S", "GJ2.g"),
  w("J2.T", "R3.1"),
  w("J3.S", "GJ3.g"),
  w("J3.T", "R4.1"),
  w("J4.S", "GJ4.g"),
  w("J4.T", "R5.1"),
  w("R3.2", "JM1.j"),
  w("R4.2", "JM2.j"),
  w("R5.2", "JM2.j", [200, 740]),
  w("JM2.j", "JM1.j"),
  w("JM1.j", "C2.1"),
  w("C2.2", "JG2.j"),
  // V1
  w("JG1.j", "R1.1"),
  w("R1.2", "JGN.j"),
  w("JGN.j", "GGN.g"),
  w("JGN.j", "R2.1"),
  w("R2.2", "JG2.j"),
  w("JGN.j", "JK1.j"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "V1b.K"),
  w("JG1.j", "V1a.G"),
  w("JG2.j", "V1b.G"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R6.2"),
  w("R6.1", "NB3a.n"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R7.1"),
  w("R7.2", "NB3b.n"),
  // Volumes and tone
  w("JP1.j", "C3.1"),
  w("C3.2", "VR1.w", [640, 90], [640, 180]),
  w("VR1.ccw", "JVG.j"),
  w("JVG.j", "GVG.g"),
  w("JVG.j", "VR2.ccw"),
  w("VR1.cw", "JMX.j", [720, 90]),
  w("JP2.j", "C4.1"),
  w("C4.2", "VR2.w", [640, 590], [640, 420]),
  w("VR2.cw", "JMT.j", [720, 490]),
  w("JMX.j", "JMT.j"),
  w("JMT.j", "C5.1"),
  w("C5.2", "VR3.w", [820, 640]),
  w("VR3.ccw", "GVR3.g"),
  // Phase inverter
  w("JMX.j", "V2a.G", [980, 90], [980, 160]),
  w("V2a.K", "JK2.j"),
  w("JK2.j", "V2b.K"),
  w("JK2.j", "R8.2"),
  w("R8.1", "GR8.g"),
  w("V2a.P", "JP3.j"),
  w("JP3.j", "R9.2"),
  w("R9.1", "NB3c.n"),
  w("V2b.P", "JP4.j"),
  w("JP4.j", "R10.1"),
  w("R10.2", "NB3d.n"),
  w("JP3.j", "C6.1"),
  w("C6.2", "JG3.j"),
  w("JG3.j", "R11.1"),
  w("R11.2", "JTP.j"),
  w("JTP.j", "R12.1"),
  w("R12.2", "JGG.j"),
  w("JGG.j", "GGG.g"),
  w("JGG.j", "R13.1"),
  w("R13.2", "JG4.j"),
  w("JP4.j", "C7.1"),
  w("C7.2", "JG4.j"),
  w("JTP.j", "V2b.G", [1240, 230], [1240, 440], [980, 440], [980, 520]),
  // Power stage
  w("JG3.j", "V3.G1", [1390, 90], [1390, 160]),
  w("JG4.j", "V4.G1", [1390, 590], [1390, 520]),
  w("V3.K", "JK3.j"),
  w("JK3.j", "V4.K"),
  w("JK3.j", "R14.1", [1520, 330]),
  w("R14.2", "GR14.g"),
  w("V3.G2", "JSC.j", [1610, 150]),
  w("V4.G2", "JSC.j", [1610, 530]),
  w("JSC.j", "NB2a.n"),
  w("V3.P", "T2.P1", [1470, 60], [1780, 60], [1780, 320]),
  w("V4.P", "T2.P2", [1470, 620], [1780, 620], [1780, 360]),
  w("NB1a.n", "T2.CT"),
  w("T2.S1", "SPK.+", [1930, 330], [1930, 320]),
  w("T2.S2", "SPK.-", [1930, 350], [1930, 360]),
  // Mains and power transformer
  w("AC.L", "F1.1", [160, 1050], [160, 990]),
  w("AC.N", "S1.1", [160, 1070], [160, 1130]),
  w("F1.2", "T1.P1", [330, 990], [330, 1050]),
  w("S1.2", "T1.P2", [330, 1130], [330, 1070]),
  w("T1.HVCT", "GCT.g"),
  w("T1.HCT", "GHC.g"),
  w("T1.H1", "HT.a", [620, 1100], [620, 1110]),
  w("T1.H2", "HT.b", [620, 1140], [620, 1130]),
  // Rectifier and filter string
  w("T1.HV1", "V5.P2", [640, 1030]),
  w("T1.HV2", "V5.P1", [680, 1070]),
  w("T1.F1", "JR.j", [510, 980], [510, 900]),
  w("JR.j", "V5.F1"),
  w("T1.F2", "V5.F2", [540, 1000], [540, 920], [650, 920]),
  w("JR.j", "JN1.j"),
  w("JN1.j", "NB1s.n"),
  w("JN1.j", "C8.+"),
  w("C8.-", "GC8.g"),
  w("JN1.j", "R15.1"),
  w("R15.2", "JN2.j"),
  w("JN2.j", "NB2s.n"),
  w("JN2.j", "C9.+"),
  w("C9.-", "GC9.g"),
  w("JN2.j", "R16.1"),
  w("R16.2", "JN3.j"),
  w("JN3.j", "NB3s.n"),
  w("JN3.j", "C10.+"),
  w("C10.-", "GC10.g"),
];

const schematic: Schematic = {
  title: "Gibson GA-15",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1420, y: 800, width: 540, text: "The sheet gives no voltages, part numbers or pin numbers. The part and tube numbers and the B+ labels are ours; the pin numbers are the tubes' standard ones." },
    { id: "a2", x: 1420, y: 880, width: 540, text: "The power transformer has a shield between its windings, drawn as a dashed line and connected to ground." },
    { id: "a3", x: 1420, y: 950, width: 540, text: "Tube location, left to right as the sheet draws it: 5Y3GT, 6V6GT, 6V6GT, 6SL7GT, 12AX7." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-15",
  name: "GA-15",
  maker: "Gibson",
  family: "GA-15",
  code: "GA-15",
  years: "Mid 1950s",
  era: "50s GA series",
  summary:
    "A two-channel combo with a grid-leak biased 12AX7, a 6SL7 paraphase inverter and two cathode-biased 6V6GTs in push-pull, with a 5Y3GT rectifier. One channel has a single input and the other has three. Each has its own interactive volume, and they share a simple treble-cut tone control. There is no negative feedback.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a clear one-page schematic marked GA-15. Capacitor values have no units on the sheet and are read as µF, and no polarity is marked. The sheet doesn't name the inputs or the three pots: input numbers 1 to 4 and the names Volume 1, Volume 2 and Tone are ours, from what each does. Check first: the tone pot's open end is drawn that way, with only its lower end grounded, and nothing bypasses V2's 470 or the power tubes' 200 cathode resistor. The sheet prints no voltages, pin numbers, wattages, fuse rating, capacitor voltage ratings or transformer data. Which half of each dual triode serves which position is our choice. Years and output power are not on the sheet. There is no layout, only a tube location sketch.",
  sources: [{ file: "Amps1/Gibson/GA/GA-15.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 12W (not on the sheet)",
    preamp: "1 × 12AX7, 1 × 6SL7GT",
    powerTubes: "2 × 6V6GT (push-pull, cathode biased)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume (first channel), Volume (second channel), Tone. Power switch",
    speaker: "8Ω (size not on the sheet)",
    difficulty: 2,
    buildHours: "12–20",
    approxCost: "$400–700",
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
        title: "Grid-leak biased input stage",
        body: "V1's cathodes go straight to ground. Each half is biased by grid current through its 4.7 meg resistor (R1, R2), so the input caps C1 and C2 must not leak. Keep these parts close to the socket and away from the heater wiring.",
      },
      {
        title: "Interactive volume wiring",
        body: "Each channel's signal goes into its volume pot's wiper, and the mix is taken from the two hot outer lugs, joined together with the tone cap C5 and V2A's grid. Wire it exactly like the drawing: that is why the two volumes interact.",
      },
      {
        title: "Paraphase inverter",
        body: "V2B gets its signal from the junction of R11 (220K) and R12 (6.8K). Measure those two before fitting them: their ratio sets the balance between the power tubes.",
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
  }),
  mods: [
    {
      title: "Grounded cord",
      body: "Fit a 3-prong cord or IEC inlet and bond its earth to the chassis, with the fuse and power switch both in the hot side. This is a safety upgrade, not a tone mod: do it on every build.",
    },
    {
      title: "Cathode bypass cap on the power tubes",
      body: "Add a 25µF 50V cap across R14. It evens out the bias when one tube works harder than the other, for a little more gain and firmer lows.",
      patch: {
        addParts: [
          c("ecap", "mod-CK", 1400, 380, 90, "25µF", "Added bypass cap for the power tubes' cathode resistor.", { ref: "C11", rating: "50V" }),
          gnd("mod-GCK", 1400, 420),
        ],
        addWires: [
          { id: "mod-w1", a: "JK3.j", b: "mod-CK.+", via: [[1400, 330]] },
          { id: "mod-w2", a: "mod-CK.-", b: "mod-GCK.g" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 4,
    noval: 1,
    knobs: 3,
    extra: [
      { item: "Input jacks, switched", qty: 2 },
      { item: "Input jacks", qty: 2 },
      { item: "Power switch (SPST)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
