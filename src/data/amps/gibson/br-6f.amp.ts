/**
 * Gibson BR-6F: transcribed from the one-page schematic Amps1/Gibson/BR/BR-6F.pdf.
 * The sheet names the tubes but numbers nothing; every reference designator is ours.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

/* ======================= Schematic ======================= */

const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({ id, kind, x, y, rot, ...extra });
const gnd = (id: string, x: number, y: number, rot: Rotation = 0) => p("ground", id, x, y, rot);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string, v?: string) => p("netlabel", id, x, y, rot, { label, ...(v ? { voltages: { net: v } } : {}) });
/** Any part with a ref, value and role */
const c = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, value: string, role: string, extra: Partial<Part> = {}) =>
  p(kind, id, x, y, rot, { ref: id, value, role, ...extra });
const flip = { mirror: true }; // with rot 180: upside down
const beam = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } };
const ta = { pinNums: { P: "2", G: "1", K: "3" } };
const tb = { pinNums: { P: "5", G: "4", K: "6" } };

const T = 0; // top row of the push-pull stages
const M = 300; // middle
const B = 600; // bottom row
const F = 900; // filter string
const Y = 1050; // power transformer

const parts: Part[] = [
  /* ---- Inputs ---- */
  c("jacksw", "J1", 70, 80, 0, "Inst. 1", "First instrument input. With no plug in, its contact grounds the input.", { panel: "" }),
  jn("JJ1", 130, 100),
  gnd("GJ1", 130, 120),
  c("resistor", "R1", 220, 80, 0, "100K", "Input 1 mixing resistor."),
  c("jacksw", "J2", 70, 260, 0, "Inst. 2", "Second instrument input. With no plug in, its contact grounds the input.", { panel: "" }),
  jn("JJ2", 130, 280),
  gnd("GJ2", 130, 300),
  c("resistor", "R2", 220, 260, 0, "100K", "Input 2 mixing resistor."),
  c("jacksw", "J3", 70, 440, 0, "Inst. 3", "Third instrument input. With no plug in, its contact grounds the input.", { panel: "" }),
  jn("JJ3", 130, 460),
  gnd("GJ3", 130, 480),
  c("resistor", "R3", 220, 440, 0, "100K", "Input 3 mixing resistor."),
  jn("JM1", 300, 80),
  jn("JM2", 300, 260),

  /* ---- First stage ---- */
  c("pentode", "V1", 450, 80, 0, "6SJ7", "First stage, a high-gain pentode. Its suppressor grid (pin 3) goes to the cathode.", { pinNums: { P: "8", G1: "4", G2: "6", K: "5" } }),
  jn("JK1", 450, 150),
  c("resistor", "R4", 450, 220, 90, "2.2K", "V1 cathode resistor."),
  gnd("GR4", 450, 270),
  c("ecap", "C1", 370, 220, 90, "20", "V1 cathode bypass."),
  gnd("GC1", 370, 270),
  jn("JS1", 590, 70),
  c("capacitor", "C2", 590, 220, 90, ".05", "V1 screen bypass."),
  gnd("GC2", 590, 270),
  c("resistor", "R5", 690, 130, 90, "2.2M", "V1 screen resistor."),
  jn("JPa", 790, 0),
  c("resistor", "R6", 790, 90, 90, "220K", "V1 plate load."),
  jn("JB3", 790, 190),
  nl("NB3", 790, 220, 90, "B+2"),
  c("capacitor", "C3", 880, 0, 0, ".01", "Coupling cap to the volume control."),
  c("pot", "VR1", 980, 80, 90, "500K", "Volume control (the sheet doesn't name it)."),
  gnd("GVR1", 980, 130),

  /* ---- Phase inverter ---- */
  c("triode", "V2A", 1120, 80, 0, "6SN7", "Phase inverter, first half: drives V3, and through the divider R10 and R11 the other half.", ta),
  c("triode", "V2B", 1120, 520, 180, "6SN7", "Phase inverter, second half (paraphase): makes the opposite signal for V4.", { ...flip, ...tb }),
  jn("JK2", 1120, M),
  c("resistor", "R7", 1060, 350, 90, "3.3K", "Cathode resistor shared by both halves of V2, not bypassed."),
  gnd("GR7", 1060, 390),
  jn("JTc", 1270, T),
  c("resistor", "R8", 1270, 150, 90, "100K", "V2A plate load."),
  jn("JB2", 1270, M),
  nl("NB2", 1300, M, 0, "B+2"),
  c("resistor", "R9", 1270, 450, 90, "100K", "V2B plate load."),
  jn("JBc", 1270, B),
  c("capacitor", "C4", 1420, T, 0, ".05", "Coupling cap to V3."),
  c("capacitor", "C5", 1420, B, 0, ".05", "Coupling cap to V4."),

  /* ---- Power stage ---- */
  jn("JG3", 1560, T),
  c("resistor", "R10", 1560, 100, 90, "100K", "V3 grid leak, upper part: with R11, cuts V3's signal down for V2B."),
  jn("JTap", 1560, 180),
  c("resistor", "R11", 1560, 240, 90, "10K", "V3 grid leak, lower part: V2B's grid takes its signal from the top of it."),
  jn("JGc", 1560, M),
  gnd("GGc", 1540, M, 90),
  c("resistor", "R12", 1560, 450, 90, "100K", "V4 grid leak."),
  jn("JG4", 1560, B),
  c("resistor", "R13", 1630, M, 0, "200Ω", "Cathode resistor shared by the two power tubes, not bypassed."),
  c("pentode", "V3", 1700, T, 0, "6V6GT", "One of two push-pull power tubes, cathode biased.", beam),
  c("pentode", "V4", 1700, B, 180, "6V6GT", "One of two push-pull power tubes, cathode biased.", { ...flip, ...beam }),
  jn("JK3", 1700, M),
  jn("JP3", 1700, T - 80),
  c("resistor", "R14", 1490, T - 80, 0, "470K", "Feedback from V3's plate to V2A's: lowers distortion and steadies the speaker."),
  jn("JP4", 1700, B + 80),
  c("resistor", "R15", 1600, B + 80, 0, "470K", "Feedback from V4's plate to V2B's."),
  jn("JS3", 1780, M),
  jn("JB1", 1860, M),
  nl("NB1", 1860, M - 30, 270, "B+1"),
  c("xfmr", "T2", 2020, M, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors, and shows a short stub in the middle of the secondary that goes nowhere.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("choke", "HB", 2180, M + 20, 0, "Hum coil", "Coil in series with the voice coil, drawn next to the speaker's field and read as its hum-bucking coil: it cancels hum picked up from the field. The sheet doesn't name it."),
  c("speaker", "SPK", 2290, M, 0, "Field coil", "Field-coil speaker. Its field L1 is the filter choke. The sheet gives no size or impedance and grounds neither side."),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y, 0, "117–125V AC", "AC cord, 50–60 cycles, drawn as a two-prong plug: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 50),
  c("switch", "SW1", 320, Y - 10, 0, "Power", "Mains switch.", { panel: "" }),
  c("fuse", "F1", 320, Y + 80, 0, "2A", "Mains fuse."),
  c("xfmr", "T1", 720, Y, 0, "Power", "Power transformer: primary; rectifier winding; HV secondary with a grounded center tap; heater winding with a grounded center tap. The sheet gives no part number, voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "117–125V" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 790, Y - 10, 270),
  nl("NHa", 810, Y + 40, 0, "HTR a"),
  gnd("GHCT", 790, Y + 60, 270),
  nl("NHb", 810, Y + 80, 0, "HTR b"),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V5", 950, F - 30, 0, "5Y3GT", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  jn("JR", 960, Y - 60),
  jn("JF0", 1060, F),
  c("ecap", "C6", 1060, F + 50, 90, "20", "First filter (reservoir) cap."),
  gnd("GC6", 1060, F + 90),
  c("choke", "L1", 1160, F, 0, "Field", "The speaker's field coil, used as the filter choke.", { rating: "1000Ω" }),
  jn("JF1", 1260, F),
  nl("NF1", 1260, F - 30, 270, "B+1"),
  c("ecap", "C7", 1260, F + 50, 90, "10", "Second filter cap. It feeds the power tubes."),
  gnd("GC7", 1260, F + 90),
  c("resistor", "R16", 1380, F, 0, "47K", "Dropping resistor to V1 and V2."),
  jn("JF2", 1500, F),
  nl("NF2", 1500, F - 30, 270, "B+2"),
  c("ecap", "C8", 1500, F + 50, 90, "10", "Filter cap for V1 and V2."),
  gnd("GC8", 1500, F + 90),
];

/* Wires. run() joins the listed parts in order: "R1" goes in at pin 1 and out at pin 2 ("~R1" the other way),
 * "V1a.P" is one pin, and [x, y] is a bend in the wire. */
let wn = 0;
const kindOf = new Map(parts.map((q) => [q.id, q.kind]));
const ends = (n: string): [string, string] => {
  if (n.includes(".")) return [n, n];
  const back = n.startsWith("~");
  const id = back ? n.slice(1) : n;
  const k = kindOf.get(id);
  if (k === "junction") return [`${id}.j`, `${id}.j`];
  if (k === "ground") return [`${id}.g`, `${id}.g`];
  if (k === "netlabel") return [`${id}.n`, `${id}.n`];
  const [a, b] = k === "ecap" ? ["+", "-"] : k === "diode" ? ["a", "k"] : ["1", "2"];
  return back ? [`${id}.${b}`, `${id}.${a}`] : [`${id}.${a}`, `${id}.${b}`];
};
const run = (...path: (string | [number, number])[]): Wire[] => {
  const out: Wire[] = [];
  let from = "";
  let via: [number, number][] = [];
  for (const n of path) {
    if (typeof n !== "string") {
      via.push(n);
      continue;
    }
    const [a, b] = ends(n);
    if (from) out.push({ id: `w${++wn}`, a: from, b: a, ...(via.length ? { via } : {}) });
    from = b;
    via = [];
  }
  return out;
};

const wires: Wire[] = [
  // Inputs
  ...run("J1.SW", [130, 60], "JJ1", "GJ1"),
  ...run("J1.S", "JJ1"),
  ...run("J1.T", "R1", "JM1", "V1.G1"),
  ...run("J2.SW", [130, 240], "JJ2", "GJ2"),
  ...run("J2.S", "JJ2"),
  ...run("J2.T", "R2", "JM2", "JM1"),
  ...run("J3.SW", [130, 420], "JJ3", "GJ3"),
  ...run("J3.S", "JJ3"),
  ...run("J3.T", "R3", [300, 440], "JM2"),
  // First stage
  ...run("V1.K", "JK1", "R4", "GR4"),
  ...run("JK1", [370, 150], "C1", "GC1"),
  ...run("V1.G2", "JS1", "C2", "GC2"),
  ...run("JS1", [690, 70], "R5", [690, 190], "JB3"),
  ...run("V1.P", [450, 0], "JPa", "C3", [980, 0], "VR1.cw"),
  ...run("JPa", "R6", "JB3", "NB3"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR1.w", "V2A.G"),
  // Phase inverter
  ...run("V2A.K", "JK2", "V2B.K"),
  ...run("JK2", [1060, M], "R7", "GR7"),
  ...run("V2A.P", [1120, T], "JTc", "C4", "JG3", "V3.G1"),
  ...run("V2B.P", [1120, B], "JBc", "C5", "JG4", "V4.G1"),
  ...run("JTc", "R8", "JB2", "R9", "JBc"),
  ...run("JB2", "NB2"),
  ...run("V2B.G", [1030, 520], [1030, 740], [1500, 740], [1500, 180], "JTap"),
  // Power stage
  ...run("JG3", "R10", "JTap", "R11", "JGc", "R12", "JG4"),
  ...run("JGc", "GGc"),
  ...run("JGc", "R13", "JK3"),
  ...run("V3.K", "JK3", "V4.K"),
  ...run("V3.P", "JP3", [1950, T - 80], [1950, M - 20], "T2.P1"),
  ...run("V4.P", "JP4", [1950, B + 80], [1950, M + 20], "T2.P2"),
  ...run("JTc", [1270, T - 80], "R14", "JP3"),
  ...run("JBc", [1270, B + 80], "R15", "JP4"),
  ...run("V3.G2", [1780, T - 10], "JS3", [1780, B + 10], "V4.G2"),
  ...run("JS3", "JB1", "T2.CT"),
  ...run("NB1", "JB1"),
  ...run("T2.S1", [2120, M - 10], [2120, M - 20], "SPK.+"),
  ...run("T2.S2", [2120, M + 10], [2120, M + 20], "HB", "SPK.-"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "SW1", "T1.P1"),
  ...run("AC.N", [200, Y + 10], [200, Y + 80], "F1", [620, Y + 80], [620, Y + 10], "T1.P2"),
  // Rectifier and filters
  ...run("T1.R1", [940, Y - 80], "V5.F1"),
  ...run("T1.R2", "JR", "V5.F2"),
  ...run("T1.HV1", [850, Y - 30], [850, F - 100], [970, F - 100], "V5.P2"),
  ...run("T1.HV2", [880, Y + 10], [880, F - 80], [930, F - 80], "V5.P1"),
  ...run("T1.HVCT", "GCT"),
  ...run("JR", [1010, Y - 60], [1010, F], "JF0", "L1", "JF1", "R16", "JF2"),
  ...run("JF0", "C6", "GC6"),
  ...run("NF1", "JF1", "C7", "GC7"),
  ...run("NF2", "JF2", "C8", "GC8"),
  // Heaters
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H2", "NHb"),
];

const schematic: Schematic = {
  title: "Gibson BR-6F",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 1660, y: 880, width: 600, text: "Heaters (HTR a and HTR b): 6SJ7 and 6V6GT pins 2 and 7; 6SN7 pins 7 and 8." },
    { id: "a1", x: 1660, y: 950, width: 600, text: "The sheet names the tubes and the inputs (Instruments). All part numbers, the supply labels, the control name and the tube pin numbers are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-br-6f",
  name: "BR-6F",
  maker: "Gibson",
  family: "BR-6F",
  code: "BR-6F",
  years: "Drawing dated 1960",
  era: "40s BR series",
  summary:
    "A combo with three instrument inputs and one Volume control. A 6SJ7 pentode amplifies the guitar, then a 6SN7 paraphase inverter drives two cathode-biased 6V6GTs. The field-coil speaker's 1000Ω field is the filter choke. Gibson drew this sheet in October 1960.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page Gibson schematic titled \"BR-6F\" and dated 11 Oct 1960. The amp itself is probably older: the field-coil speaker and octal tubes are typical of around 1950. Check first: R5 (2.2M) and R4 (2.2K), both partly filled in; R13 (200Ω); C4 and C5 (.05). The coil between the output transformer and the voice coil isn't named and is read as the speaker's hum-bucking coil. The output transformer's secondary has a short stub in the middle, read as an unused tap and left out. The sheet gives no voltages, tube pin numbers (the standard ones are used), speaker details or transformer details. Besides the schematic it has only a tube placement chart (left to right: 6SJ7, 6SN7, 6V6GT, 6V6GT, 5Y3GT).",
  sources: [{ file: "Amps1/Gibson/BR/BR-6F.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 12W (not on the sheet)",
    preamp: "6SJ7, 6SN7 (inverter)",
    powerTubes: "2 × 6V6GT (push-pull, cathode bias)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume, power switch (names ours)",
    speaker: "Field coil, 1000Ω field (size not on the sheet)",
    difficulty: 2,
    buildHours: "15–25",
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
        body: "The speaker's 1000Ω field is in series with B+, so the amp has no plate voltage unless it is connected. With a permanent-magnet speaker, fit a choke plus a power resistor that total about 1000Ω, rated for the amp's whole current (about 80mA, so 10W or more for the resistor).",
        warning: "The field coil's leads carry over 300 volts to the speaker. Insulate them well, and never unplug the speaker with the amp on.",
      },
      {
        title: "Balance the inverter",
        body: "R11 sets V2B's share of the signal. Put a steady signal into the amp and compare the AC voltage at the two power tube grids: adjust R11 until they match.",
      },
    ],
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
      title: "Use a modern speaker",
      body: "Replace the field coil with a 1000Ω, 10W or bigger power resistor and fit a permanent-magnet speaker, which has no hum-bucking coil. A choke with a smaller resistor in series hums less than the resistor alone.",
      patch: {
        removeParts: ["L1", "HB"],
        changeParts: [{ id: "SPK", set: { value: "Speaker", role: "Permanent-magnet speaker, matched to the output transformer." } }],
        addParts: [{ id: "mod-RF", kind: "resistor", x: 1160, y: 900, rot: 0, ref: "R17", value: "1000", rating: "10W", role: "Takes the place of the speaker field." }],
        addWires: [
          { id: "mod-w1", a: "JF0.j", b: "mod-RF.1" },
          { id: "mod-w2", a: "mod-RF.2", b: "JF1.j" },
          { id: "mod-w3", a: "T2.S2", b: "SPK.-", via: [[2120, 310], [2120, 320]] },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 5,
    knobs: 1,
    extra: [{ item: "Input jacks, switched (Instruments)", qty: 3 }],
  }),
  schematic,
};

export default entry;
