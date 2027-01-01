/**
 * Gibson BR-6: transcribed from the one-page schematic Amps1/Gibson/BR/BR-6.pdf.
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
  /* ---- Inputs and volume ---- */
  c("jack", "J1", 70, 170, 0, "Inst. 1", "First instrument input.", { panel: "" }),
  gnd("GJ1", 100, 220),
  c("jack", "J2", 70, 450, 0, "Inst. 2", "Second instrument input.", { panel: "" }),
  gnd("GJ2", 100, 500),
  c("resistor", "R1", 230, 230, 90, "100K", "Input 1 mixing resistor."),
  jn("JM", 230, 300),
  c("resistor", "R2", 230, 380, 90, "100K", "Input 2 mixing resistor."),
  c("pot", "VR1", 340, 350, 90, "500K", "Volume control (the sheet doesn't name it)."),
  gnd("GVR1", 340, 410),
  jn("JW", 440, 350),

  /* ---- First stage ---- */
  c("triode", "V1A", 650, 170, 0, "6SL7", "First stage. Both halves of the tube work side by side: their grids, cathodes and plates are tied together.", ta),
  c("triode", "V1B", 650, 520, 180, "6SL7", "First stage, second half, in parallel with V1A.", { ...flip, ...tb }),
  jn("JK1", 650, 340),
  jn("JK1b", 590, 340),
  c("resistor", "R3", 590, 390, 90, "2K", "Cathode resistor shared by both halves of V1."),
  gnd("GR3", 590, 430),
  c("ecap", "C1", 510, 390, 90, "20MFD", "V1 cathode bypass."),
  gnd("GC1", 510, 430),
  jn("JPt", 730, 80),
  jn("JPa", 810, 80),
  c("resistor", "R4", 810, 150, 90, "100K", "Plate load shared by both halves of V1."),
  nl("NR4", 810, 200, 90, "B+2"),
  c("capacitor", "C2", 900, 80, 0, ".01MFD", "Coupling cap to the phase inverter."),
  jn("JG2", 990, 80),
  c("resistor", "R5", 990, 150, 90, "500K", "V2A grid leak."),
  gnd("GR5", 990, 190),

  /* ---- Phase inverter ---- */
  c("triode", "V2A", 1120, 80, 0, "6SN7", "Phase inverter, first half: drives V3, and through the divider R9 and R10 the other half.", ta),
  c("triode", "V2B", 1120, 520, 180, "6SN7", "Phase inverter, second half (paraphase): makes the opposite signal for V4.", { ...flip, ...tb }),
  jn("JK2", 1120, M),
  c("resistor", "R6", 1060, 350, 90, "3K", "Cathode resistor shared by both halves of V2, not bypassed."),
  gnd("GR6", 1060, 390),
  jn("JTc", 1270, T),
  c("resistor", "R7", 1270, 150, 90, "100K", "V2A plate load."),
  jn("JB2", 1270, M),
  nl("NB2", 1300, M, 0, "B+1"),
  c("resistor", "R8", 1270, 450, 90, "100K", "V2B plate load."),
  jn("JBc", 1270, B),
  c("capacitor", "C3", 1420, T, 0, ".05MFD", "Coupling cap to V3."),
  c("capacitor", "C4", 1420, B, 0, ".05MFD", "Coupling cap to V4."),

  /* ---- Power stage ---- */
  jn("JG3", 1560, T),
  c("resistor", "R9", 1560, 100, 90, "100K", "V3 grid leak, upper part: with R10, cuts V3's signal down for V2B."),
  jn("JTap", 1560, 180),
  c("resistor", "R10", 1560, 240, 90, "11K", "V3 grid leak, lower part: V2B's grid takes its signal from the top of it."),
  jn("JGc", 1560, M),
  gnd("GGc", 1540, M, 90),
  c("resistor", "R11", 1560, 450, 90, "100K", "V4 grid leak."),
  jn("JG4", 1560, B),
  c("resistor", "R12", 1630, M, 0, "200Ω", "Cathode resistor shared by the two power tubes, not bypassed."),
  c("pentode", "V3", 1700, T, 0, "6V6", "One of two push-pull power tubes, cathode biased.", beam),
  c("pentode", "V4", 1700, B, 180, "6V6", "One of two push-pull power tubes, cathode biased.", { ...flip, ...beam }),
  jn("JK3", 1700, M),
  jn("JP3", 1700, T - 80),
  c("resistor", "R13", 1490, T - 80, 0, "500K", "Feedback from V3's plate to V2A's: lowers distortion and steadies the speaker."),
  jn("JP4", 1700, B + 80),
  c("resistor", "R14", 1600, B + 80, 0, "500K", "Feedback from V4's plate to V2B's."),
  jn("JS3", 1780, M),
  jn("JB1", 1860, M),
  nl("NB1", 1860, M - 30, 270, "B+1"),
  c("xfmr", "T2", 2020, M, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("choke", "HB", 2180, M + 20, 0, "Hum coil", "Coil in series with the voice coil, drawn next to the speaker's field and read as its hum-bucking coil: it cancels hum picked up from the field. The sheet doesn't name it."),
  c("speaker", "SPK", 2290, M, 0, "Field coil", "Field-coil speaker. Its field L1 is the filter choke. The sheet gives no size or impedance and grounds neither side."),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y, 0, "AC cord", "Drawn as a two-prong plug with no voltage marked: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 50),
  c("switch", "SW1", 320, Y - 10, 0, "Power", "Mains switch.", { panel: "" }),
  c("fuse", "F1", 320, Y + 80, 0, "Fuse", "Mains fuse, drawn without a value."),
  c("xfmr", "T1", 720, Y, 0, "Power", "Power transformer: primary; rectifier winding; HV secondary with a grounded center tap; heater winding with a grounded center tap. The sheet gives no part number, voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Mains" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 790, Y - 10, 270),
  nl("NHa", 810, Y + 40, 0, "HTR a"),
  gnd("GHCT", 790, Y + 60, 270),
  nl("NHb", 810, Y + 80, 0, "HTR b"),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V5", 950, F - 30, 0, "5Y3", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  jn("JR", 960, Y - 60),
  jn("JF0", 1060, F),
  c("ecap", "C5", 1060, F + 50, 90, "20MFD", "First filter (reservoir) cap."),
  gnd("GC5", 1060, F + 90),
  c("choke", "L1", 1160, F, 0, "Field", "The speaker's field coil, used as the filter choke.", { rating: "1000Ω" }),
  jn("JF1", 1260, F),
  nl("NF1", 1260, F - 30, 270, "B+1"),
  c("ecap", "C6", 1260, F + 50, 90, "10MFD", "Second filter cap. It feeds the power tubes and the phase inverter."),
  gnd("GC6", 1260, F + 90),
  c("resistor", "R15", 1380, F, 0, "47K", "Dropping resistor to V1."),
  jn("JF2", 1500, F),
  nl("NF2", 1500, F - 30, 270, "B+2"),
  c("ecap", "C7", 1500, F + 50, 90, "10MFD", "Filter cap for V1."),
  gnd("GC7", 1500, F + 90),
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
  // Inputs and volume
  ...run("J1.T", [230, 170], "R1", "JM", "R2", [230, 450], "J2.T"),
  ...run("J1.S", "GJ1"),
  ...run("J2.S", "GJ2"),
  ...run("JM", [340, 300], "VR1.cw"),
  ...run("VR1.ccw", "GVR1"),
  // First stage
  ...run("VR1.w", "JW", [440, 170], "V1A.G"),
  ...run("JW", [440, 520], "V1B.G"),
  ...run("V1A.K", "JK1", "V1B.K"),
  ...run("JK1", "JK1b", "R3", "GR3"),
  ...run("JK1b", [510, 340], "C1", "GC1"),
  ...run("V1A.P", [650, 80], "JPt", "JPa", "C2", "JG2", "V2A.G"),
  ...run("V1B.P", [650, 610], [730, 610], "JPt"),
  ...run("JPa", "R4", "NR4"),
  ...run("JG2", "R5", "GR5"),
  // Phase inverter
  ...run("V2A.K", "JK2", "V2B.K"),
  ...run("JK2", [1060, M], "R6", "GR6"),
  ...run("V2A.P", [1120, T], "JTc", "C3", "JG3", "V3.G1"),
  ...run("V2B.P", [1120, B], "JBc", "C4", "JG4", "V4.G1"),
  ...run("JTc", "R7", "JB2", "R8", "JBc"),
  ...run("JB2", "NB2"),
  ...run("V2B.G", [1030, 520], [1030, 740], [1500, 740], [1500, 180], "JTap"),
  // Power stage
  ...run("JG3", "R9", "JTap", "R10", "JGc", "R11", "JG4"),
  ...run("JGc", "GGc"),
  ...run("JGc", "R12", "JK3"),
  ...run("V3.K", "JK3", "V4.K"),
  ...run("V3.P", "JP3", [1950, T - 80], [1950, M - 20], "T2.P1"),
  ...run("V4.P", "JP4", [1950, B + 80], [1950, M + 20], "T2.P2"),
  ...run("JTc", [1270, T - 80], "R13", "JP3"),
  ...run("JBc", [1270, B + 80], "R14", "JP4"),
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
  ...run("JR", [1010, Y - 60], [1010, F], "JF0", "L1", "JF1", "R15", "JF2"),
  ...run("JF0", "C5", "GC5"),
  ...run("NF1", "JF1", "C6", "GC6"),
  ...run("NF2", "JF2", "C7", "GC7"),
  // Heaters
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H2", "NHb"),
];

const schematic: Schematic = {
  title: "Gibson BR-6",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 1660, y: 880, width: 600, text: "Heaters (HTR a and HTR b): 6V6 pins 2 and 7; 6SL7 and 6SN7 pins 7 and 8." },
    { id: "a1", x: 1660, y: 950, width: 600, text: "The sheet names the tubes and the inputs (Inst.). All part numbers, the supply labels, the control name and the tube pin numbers are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-br-6",
  name: "BR-6",
  maker: "Gibson",
  family: "BR-6",
  code: "BR-6",
  years: "Late 1940s",
  era: "40s BR series",
  summary:
    "A late-1940s combo with two instrument inputs and one Volume control. Both halves of a 6SL7 work in parallel as the only preamp stage, then a 6SN7 paraphase inverter drives two cathode-biased 6V6s. The field-coil speaker's 1000Ω field is the filter choke.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page schematic titled only \"BR-6\", with no date; the years are ours. The sheet is a low-resolution scan with a parts seller's notice printed on it, but the lettering is readable. Check first: R12 (200Ω); R10 (11K); R3 (2K) and R6 (3K); C7 (10MFD). The rectifier's B+ lead crosses the top of its filament winding without a dot, and is read as joined to it. The coil between the output transformer and the voice coil isn't named and is read as the speaker's hum-bucking coil. The fuse is drawn without a value, no pilot lamp is drawn, and the sheet gives no voltages, tube pin numbers (the standard ones are used), speaker details or transformer details.",
  sources: [{ file: "Amps1/Gibson/BR/BR-6.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 12W (not on the sheet)",
    preamp: "6SL7, 6SN7 (inverter)",
    powerTubes: "2 × 6V6 (push-pull, cathode bias)",
    rectifier: "5Y3",
    bias: "cathode",
    controls: "Volume, power switch (names ours)",
    speaker: "Field coil, 1000Ω field (size not on the sheet)",
    difficulty: 2,
    buildHours: "15–25",
    approxCost: "$350–600",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3",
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
        body: "R10 sets V2B's share of the signal. Put a steady signal into the amp and compare the AC voltage at the two power tube grids: adjust R10 until they match.",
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
        addParts: [{ id: "mod-RF", kind: "resistor", x: 1160, y: 900, rot: 0, ref: "R16", value: "1000", rating: "10W", role: "Takes the place of the speaker field." }],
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
    extra: [{ item: "Input jacks (Inst.)", qty: 2 }],
  }),
  schematic,
};

export default entry;
