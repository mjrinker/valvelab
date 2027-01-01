/**
 * Gibson EH-100 with 6V6GTs: transcribed from the one-page schematic
 * Amps1/Gibson/EH/EH-100 [60s].pdf. The sheet names the tubes but numbers nothing; every
 * reference designator is ours.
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

const T = 0; // top row of the push-pull stages
const M = 300; // middle
const B = 600; // bottom row
const F = 900; // filter string
const Y = 1050; // power transformer

const parts: Part[] = [
  /* ---- Inputs ---- */
  c("jack", "J1", 70, -160, 0, "Input 1", "First of two inputs that go straight to V2.", { panel: "" }),
  gnd("GJ1", 100, -110),
  c("resistor", "R1", 230, -110, 90, "100K", "Input 1 mixing resistor."),
  jn("JM", 230, -60),
  c("resistor", "R2", 230, -10, 90, "100K", "Input 2 mixing resistor."),
  c("jack", "J2", 70, 40, 0, "Input 2", "Second of two inputs that go straight to V2.", { panel: "" }),
  gnd("GJ2", 100, 90),
  c("resistor", "R3", 400, -60, 0, "500K", "Mixes inputs 1 and 2 with the signal from V1."),
  c("jack", "J3", 70, 300, 0, "Input 3", "Input with an extra stage of gain, probably for a microphone.", { panel: "" }),
  gnd("GJ3", 100, 350),
  jn("JG1", 180, 300),
  c("resistor", "R4", 180, 370, 90, "2M", "V1 grid leak."),
  gnd("GR4", 180, 420),

  /* ---- First stage, for input 3 ---- */
  c("triode", "V1", 330, 300, 0, "6SQ7", "First stage, for input 3 only. The tube's two diodes aren't drawn on the sheet.", { pinNums: { P: "6", G: "2", K: "3" } }),
  jn("JK1", 330, 380),
  c("resistor", "R5", 330, 450, 90, "3K", "V1 cathode resistor."),
  gnd("GR5", 330, 500),
  c("ecap", "C1", 410, 450, 90, "20", "V1 cathode bypass. The value is smudged on the sheet."),
  gnd("GC1", 410, 500),
  jn("JP1", 430, 220),
  c("resistor", "R6", 430, 290, 90, "100K", "V1 plate load."),
  nl("NR6", 430, 340, 90, "B+3"),
  c("capacitor", "C2", 510, 220, 0, ".01", "Coupling cap to the volume control."),
  c("pot", "VR1", 580, 300, 90, "500K", "Volume control, for input 3 only (the sheet doesn't name it)."),
  gnd("GVR1", 580, 350),
  c("resistor", "R7", 650, 190, 90, "500K", "Mixes V1's signal with inputs 1 and 2."),
  jn("JMx", 650, 80),

  /* ---- Second stage ---- */
  c("triode", "V2", 770, 80, 0, "6C5", "Second stage, for all three inputs.", { pinNums: { P: "3", G: "5", K: "8" } }),
  jn("JK2a", 770, 170),
  c("resistor", "R8", 770, 240, 90, "3K", "V2 cathode resistor."),
  gnd("GR8", 770, 290),
  c("ecap", "C3", 860, 240, 90, "20", "V2 cathode bypass."),
  gnd("GC3", 860, 290),
  jn("JP2", 840, 0),
  c("resistor", "R9", 840, 60, 90, "100K", "V2 plate load."),
  nl("NR9", 840, 110, 90, "B+3"),
  c("capacitor", "C4", 920, 0, 0, ".1", "Coupling cap to the phase inverter. The value is a single 1 with its point smudged."),
  jn("JG2", 1000, 80),
  c("resistor", "R10", 1000, 150, 90, "500K", "V3A grid leak."),
  gnd("GR10", 1000, 200),

  /* ---- Phase inverter ---- */
  c("triode", "V3A", 1120, 80, 0, "6N7", "Phase inverter, first half: drives V4, and through the divider R14 and R15 the other half.", { pinNums: { P: "6", G: "5", K: "8" } }),
  c("triode", "V3B", 1120, 520, 180, "6N7", "Phase inverter, second half (paraphase): makes the opposite signal for V5.", { ...flip, pinNums: { P: "3", G: "4", K: "8" } }),
  jn("JK2", 1120, M),
  c("resistor", "R11", 1060, 350, 90, "1000", "Resistor on the one cathode that both halves of V3 share, not bypassed."),
  gnd("GR11", 1060, 390),
  jn("JTc", 1270, T),
  c("resistor", "R12", 1270, 150, 90, "100K", "V3A plate load."),
  jn("JB2", 1270, M),
  nl("NB2", 1300, M, 0, "B+2"),
  c("resistor", "R13", 1270, 450, 90, "100K", "V3B plate load."),
  jn("JBc", 1270, B),
  c("capacitor", "C5", 1420, T, 0, ".05", "Coupling cap to V4."),
  c("capacitor", "C6", 1420, B, 0, ".05", "Coupling cap to V5."),

  /* ---- Power stage ---- */
  jn("JG3", 1560, T),
  c("resistor", "R14", 1560, 100, 90, "237.5K", "V4 grid leak, upper part: with R15, cuts V4's signal down for V3B."),
  jn("JTap", 1560, 180),
  c("resistor", "R15", 1560, 240, 90, "12.5K", "V4 grid leak, lower part: V3B's grid takes its signal from the top of it."),
  jn("JGc", 1560, M),
  gnd("GGc", 1540, M, 90),
  c("resistor", "R16", 1560, 450, 90, "250K", "V5 grid leak."),
  jn("JG4", 1560, B),
  c("resistor", "R17", 1630, M, 0, "200Ω", "Cathode resistor shared by the two power tubes, not bypassed. The sheet writes 200M, which would be 200K; only 200Ω makes sense here."),
  c("pentode", "V4", 1700, T, 0, "6V6GT", "One of two push-pull power tubes, cathode biased.", beam),
  c("pentode", "V5", 1700, B, 180, "6V6GT", "One of two push-pull power tubes, cathode biased.", { ...flip, ...beam }),
  jn("JK3", 1700, M),
  jn("JP3", 1700, T - 80),
  c("resistor", "R18", 1490, T - 80, 0, "500K", "Feedback from V4's plate to V3A's: lowers distortion and steadies the speaker."),
  jn("JP4", 1700, B + 80),
  c("resistor", "R19", 1600, B + 80, 0, "500K", "Feedback from V5's plate to V3B's."),
  jn("JS3", 1780, M),
  jn("JB1", 1860, M),
  nl("NB1", 1860, M - 30, 270, "B+1"),
  c("xfmr", "T2", 2020, M, 0, "DD31", "Output transformer. The sheet gives no impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("speaker", "SPK", 2200, M, 0, "Field coil", "Field-coil speaker. Its field L1 is the filter choke. The sheet gives no size or impedance and grounds neither side."),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y, 0, "AC cord", "Drawn as a two-prong plug with no voltage marked: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 50),
  c("switch", "SW1", 420, Y - 10, 0, "Power", "Mains switch.", { panel: "" }),
  c("fuse", "F1", 290, Y - 10, 0, "Fuse", "Mains fuse, drawn without a value."),
  c("xfmr", "T1", 720, Y, 0, "EG 51", "Power transformer: primary; rectifier winding; HV secondary with a grounded center tap; heater winding with a grounded center tap. The sheet gives no voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Mains" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 790, Y - 10, 270),
  nl("NHa", 810, Y + 40, 0, "HTR a"),
  gnd("GHCT", 790, Y + 60, 270),
  nl("NHb", 810, Y + 80, 0, "HTR b"),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V6", 950, F - 30, 0, "5Y3", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  jn("JR", 960, Y - 60),
  jn("JF0", 1060, F),
  c("ecap", "C7", 1060, F + 50, 90, "40", "First filter (reservoir) cap."),
  gnd("GC7", 1060, F + 90),
  c("choke", "L1", 1160, F, 0, "Spk field", "The speaker's field coil, used as the filter choke. The sheet doesn't give its resistance."),
  jn("JF1b", 1260, F),
  c("resistor", "R20", 1260, F + 50, 90, "20K", "Bleeder: steadies the supply and drains the filter caps."),
  gnd("GR20", 1260, F + 90),
  jn("JF1", 1360, F),
  nl("NF1", 1360, F - 30, 270, "B+1"),
  c("ecap", "C8", 1360, F + 50, 90, "10", "Filter cap for the power tubes."),
  gnd("GC8", 1360, F + 90),
  c("resistor", "R21", 1460, F, 0, "10K", "Dropping resistor to the phase inverter."),
  jn("JF2", 1560, F),
  nl("NF2", 1560, F - 30, 270, "B+2"),
  c("ecap", "C9", 1560, F + 50, 90, "10", "Filter cap for the phase inverter."),
  gnd("GC9", 1560, F + 90),
  c("resistor", "R22", 1670, F, 0, "250K", "Dropping resistor to V1 and V2."),
  jn("JF3", 1780, F),
  nl("NF3", 1780, F - 30, 270, "B+3"),
  c("ecap", "C10", 1780, F + 50, 90, "10", "Filter cap for V1 and V2."),
  gnd("GC10", 1780, F + 90),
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
  // Inputs and first stage
  ...run("J1.T", [230, -160], "R1", "JM", "R2", [230, 40], "J2.T"),
  ...run("J1.S", "GJ1"),
  ...run("J2.S", "GJ2"),
  ...run("JM", "R3", [650, -60], "JMx"),
  ...run("J3.T", "JG1", "V1.G"),
  ...run("J3.S", "GJ3"),
  ...run("JG1", "R4", "GR4"),
  ...run("V1.K", "JK1", "R5", "GR5"),
  ...run("JK1", [410, 380], "C1", "GC1"),
  ...run("V1.P", [330, 220], "JP1", "C2", [580, 220], "VR1.cw"),
  ...run("JP1", "R6", "NR6"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR1.w", [650, 300], "~R7", "JMx", "V2.G"),
  // Second stage
  ...run("V2.K", "JK2a", "R8", "GR8"),
  ...run("JK2a", [860, 170], "C3", "GC3"),
  ...run("V2.P", [770, 0], "JP2", "C4", [1000, 0], "JG2", "V3A.G"),
  ...run("JP2", "R9", "NR9"),
  ...run("JG2", "R10", "GR10"),
  // Phase inverter
  ...run("V3A.K", "JK2", "V3B.K"),
  ...run("JK2", [1060, M], "R11", "GR11"),
  ...run("V3A.P", [1120, T], "JTc", "C5", "JG3", "V4.G1"),
  ...run("V3B.P", [1120, B], "JBc", "C6", "JG4", "V5.G1"),
  ...run("JTc", "R12", "JB2", "R13", "JBc"),
  ...run("JB2", "NB2"),
  ...run("V3B.G", [1030, 520], [1030, 740], [1500, 740], [1500, 180], "JTap"),
  // Power stage
  ...run("JG3", "R14", "JTap", "R15", "JGc", "R16", "JG4"),
  ...run("JGc", "GGc"),
  ...run("JGc", "R17", "JK3"),
  ...run("V4.K", "JK3", "V5.K"),
  ...run("V4.P", "JP3", [1950, T - 80], [1950, M - 20], "T2.P1"),
  ...run("V5.P", "JP4", [1950, B + 80], [1950, M + 20], "T2.P2"),
  ...run("JTc", [1270, T - 80], "R18", "JP3"),
  ...run("JBc", [1270, B + 80], "R19", "JP4"),
  ...run("V4.G2", [1780, T - 10], "JS3", [1780, B + 10], "V5.G2"),
  ...run("JS3", "JB1", "T2.CT"),
  ...run("NB1", "JB1"),
  ...run("T2.S1", [2120, M - 10], [2120, M - 20], "SPK.+"),
  ...run("T2.S2", [2120, M + 10], [2120, M + 20], "SPK.-"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "F1", "SW1", "T1.P1"),
  ...run("AC.N", "T1.P2"),
  // Rectifier and filters
  ...run("T1.R1", [940, Y - 80], "V6.F1"),
  ...run("T1.R2", "JR", "V6.F2"),
  ...run("T1.HV1", [850, Y - 30], [850, F - 100], [970, F - 100], "V6.P2"),
  ...run("T1.HV2", [880, Y + 10], [880, F - 80], [930, F - 80], "V6.P1"),
  ...run("T1.HVCT", "GCT"),
  ...run("JR", [1010, Y - 60], [1010, F], "JF0", "L1", "JF1b", "JF1", "R21", "JF2", "R22", "JF3"),
  ...run("JF0", "C7", "GC7"),
  ...run("JF1b", "R20", "GR20"),
  ...run("NF1", "JF1", "C8", "GC8"),
  ...run("NF2", "JF2", "C9", "GC9"),
  ...run("NF3", "JF3", "C10", "GC10"),
  // Heaters
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H2", "NHb"),
];

const schematic: Schematic = {
  title: "Gibson EH-100 (6V6GT)",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 1900, y: 830, width: 560, text: "Heaters (HTR a and HTR b): 6SQ7 pins 7 and 8; 6C5, 6N7 and 6V6GT pins 2 and 7." },
    { id: "a1", x: 1900, y: 910, width: 560, text: "The sheet writes thousands of ohms with M (500M is 500K, 2 MEG is 2M) and 237,500 and 12,500 in full." },
    { id: "a2", x: 1900, y: 990, width: 560, text: "The sheet names only the tubes and the two transformers. All part numbers, the input and supply labels, the control name and the tube pin numbers are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-eh-100-60s",
  name: "EH-100 (2 × 6V6GT)",
  maker: "Gibson",
  family: "EH-100",
  code: "EH-100",
  years: "Around 1940",
  era: "40s EH series",
  summary:
    "A later EH-100 with octal tubes. Two inputs go to a 6C5, and a third gets an extra 6SQ7 stage and the only volume control. A 6N7 paraphase inverter then drives two cathode-biased 6V6GTs. The speaker's field coil is the filter choke.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page schematic titled only \"EH-100\", with no date. The file name says 60s, but the octal tubes and field-coil speaker point to around 1940: the years are ours. Check first: R17, written 200M (which would be 200K) and read as 200Ω; C1 (20, its first digit is smudged); C2 (.01) and C4 (.1), both with faint decimal points; R22 (250K). The circle in the mains lead is read as a fuse. The electrolytics' polarity isn't marked. The sheet gives no voltages, tube pin numbers (the standard ones are used), speaker details, field coil resistance or control names. It also has a tube placement sketch (6SQ7, 6C5, 6N7, 6V6, 6V6, 5Y3) but no layout.",
  sources: [{ file: "Amps1/Gibson/EH/EH-100 [60s].pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 12W (not on the sheet)",
    preamp: "6SQ7, 6C5, 6N7 (inverter)",
    powerTubes: "2 × 6V6GT (push-pull, cathode bias)",
    rectifier: "5Y3",
    bias: "cathode",
    controls: "Volume (input 3 only), power switch (names ours)",
    speaker: "Field coil (size and resistance not on the sheet)",
    difficulty: 3,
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
        body: "The speaker's field is in series with B+, so the amp has no plate voltage unless it is connected. With a permanent-magnet speaker, fit a choke plus a power resistor in its place. Measure the original field if you have it; about 1000Ω is a usual value for amps of this kind. The resistor must be rated for the amp's whole current (about 80mA, so 10W or more).",
        warning: "The field coil's leads carry over 300 volts to the speaker. Insulate them well, and never unplug the speaker with the amp on.",
      },
      {
        title: "Balance the inverter",
        body: "R15 sets V3B's share of the signal. Put a steady signal into the amp and compare the AC voltage at the two power tube grids: adjust R15 until they match.",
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
      body: "Replace the field coil with a power resistor of the same resistance (about 1000Ω is a usual value; the sheet gives none), 10W or bigger, and fit a permanent-magnet speaker. A choke with a smaller resistor in series hums less than the resistor alone.",
      patch: {
        removeParts: ["L1"],
        changeParts: [{ id: "SPK", set: { value: "Speaker", role: "Permanent-magnet speaker, matched to the output transformer." } }],
        addParts: [{ id: "mod-RF", kind: "resistor", x: 1160, y: 900, rot: 0, ref: "R23", value: "1000", rating: "10W", role: "Takes the place of the speaker field." }],
        addWires: [
          { id: "mod-w1", a: "JF0.j", b: "mod-RF.1" },
          { id: "mod-w2", a: "mod-RF.2", b: "JF1b.j" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 6,
    knobs: 1,
    extra: [{ item: "Input jacks", qty: 3 }],
  }),
  schematic,
};

export default entry;
