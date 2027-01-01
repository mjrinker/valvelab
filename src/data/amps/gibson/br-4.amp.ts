/**
 * Gibson BR-4: transcribed from the one-page schematic Amps1/Gibson/BR/BR-4.pdf.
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
  /* ---- Microphone input and first stage ---- */
  c("jacksw", "J1", 70, 200, 0, "Mic.", "Microphone input. With no plug in, its contact grounds the input.", { panel: "" }),
  jn("JJ1", 130, 220),
  gnd("GJ1", 130, 250),
  jn("JT1", 200, 200),
  c("resistor", "R1", 200, 260, 90, "1.2M", "V1 grid leak."),
  gnd("GR1", 200, 310),
  c("pentode", "V1", 360, 200, 0, "6SJ7", "First stage, for the microphone input only. The sheet ties its screen and suppressor grids (pins 6 and 3) to the plate, which makes it work as a triode.", { pinNums: { P: "8", G1: "4", G2: "6", K: "5" } }),
  jn("JK1", 360, 260),
  c("resistor", "R2", 360, 320, 90, "5K", "V1 cathode resistor."),
  gnd("GR2", 360, 370),
  c("ecap", "C1", 290, 320, 90, "20", "V1 cathode bypass."),
  gnd("GC1", 290, 370),
  jn("JSn", 440, 120),
  jn("JP1", 560, 120),
  c("resistor", "R3", 560, 190, 90, "100K", "V1 plate load."),
  nl("NR3", 560, 240, 90, "B+2"),
  c("capacitor", "C2", 660, 120, 0, ".1", "Coupling cap to the microphone volume control."),
  c("pot", "VR1", 760, 170, 90, "1M", "Mic. volume control (the sheet doesn't name it)."),
  gnd("GVR1", 760, 210),

  /* ---- Instrument inputs ---- */
  c("jack", "J2", 70, 480, 0, "Inst. 1", "First instrument input.", { panel: "" }),
  gnd("GJ2", 100, 530),
  c("jack", "J3", 70, 650, 0, "Inst. 2", "Second instrument input.", { panel: "" }),
  gnd("GJ3", 100, 700),
  c("resistor", "R4", 220, 480, 0, "100K", "Instrument input 1 mixing resistor."),
  c("resistor", "R5", 220, 650, 0, "100K", "Instrument input 2 mixing resistor."),
  jn("JM", 300, 480),
  c("pot", "VR2", 390, 560, 90, "500K", "Inst. volume control (the sheet doesn't name it)."),
  gnd("GVR2", 390, 600),

  /* ---- Mixer stage ---- */
  c("triode", "V2A", 900, 170, 0, "6SL7", "Second stage for the microphone. Its plate is tied to V2B's, which mixes the two channels.", ta),
  c("triode", "V2B", 900, 520, 180, "6SL7", "First stage for the instruments.", { ...flip, ...tb }),
  jn("JK2", 900, 350),
  jn("JK2b", 850, 350),
  c("resistor", "R6", 850, 400, 90, "2K", "Cathode resistor shared by both halves of V2."),
  gnd("GR6", 850, 440),
  c("ecap", "C3", 780, 400, 90, "20", "V2 cathode bypass."),
  gnd("GC3", 780, 440),
  jn("JPt", 980, 80),

  /* ---- Tone control ---- */
  jn("JPa", 1060, 80),
  c("resistor", "R7", 1060, 150, 90, "100K", "Plate load shared by both halves of V2."),
  nl("NR7", 1060, 200, 90, "B+2"),
  c("capacitor", "C4", 1120, 0, 0, ".01", "Tone control: takes the highs to ground."),
  c("pot", "VR3", 1210, 0, 180, "1M", "Tone control (the sheet doesn't name it), wired as a variable resistor to ground: the lower its resistance, the darker the sound. One end isn't connected."),
  gnd("GVR3", 1210, 30),
  c("capacitor", "C5", 1170, 80, 0, ".01", "Coupling cap to the phase inverter."),
  jn("JG3", 1270, 80),
  c("resistor", "R8", 1270, 150, 90, "500K", "V3A grid leak."),
  gnd("GR8", 1270, 190),

  /* ---- Phase inverter ---- */
  c("triode", "V3A", 1400, 80, 0, "6SN7", "Phase inverter, first half: drives V4, and through the divider R12 and R13 the other half.", ta),
  c("triode", "V3B", 1400, 520, 180, "6SN7", "Phase inverter, second half (paraphase): makes the opposite signal for V5.", { ...flip, ...tb }),
  jn("JK3", 1400, M),
  c("resistor", "R9", 1340, 350, 90, "3K", "Cathode resistor shared by both halves of V3, not bypassed."),
  gnd("GR9", 1340, 390),
  jn("JTc", 1550, T),
  c("resistor", "R10", 1550, 150, 90, "100K", "V3A plate load."),
  jn("JB2", 1550, M),
  nl("NB2", 1580, M, 0, "B+2"),
  c("resistor", "R11", 1550, 450, 90, "100K", "V3B plate load."),
  jn("JBc", 1550, B),
  c("capacitor", "C6", 1700, T, 0, ".05", "Coupling cap to V4."),
  c("capacitor", "C7", 1700, B, 0, ".05", "Coupling cap to V5."),

  /* ---- Power stage ---- */
  jn("JG4", 1840, T),
  c("resistor", "R12", 1840, 100, 90, "100K", "V4 grid leak, upper part: with R13, cuts V4's signal down for V3B."),
  jn("JTap", 1840, 180),
  c("resistor", "R13", 1840, 240, 90, "11K", "V4 grid leak, lower part: V3B's grid takes its signal from the top of it. The value is smudged on the sheet."),
  jn("JGc", 1840, M),
  gnd("GGc", 1820, M, 90),
  c("resistor", "R14", 1840, 450, 90, "100K", "V5 grid leak."),
  jn("JG5", 1840, B),
  c("resistor", "R15", 1910, M, 0, "250Ω", "Cathode resistor shared by the two power tubes, not bypassed."),
  c("pentode", "V4", 1980, T, 0, "6V6", "One of two push-pull power tubes, cathode biased.", beam),
  c("pentode", "V5", 1980, B, 180, "6V6", "One of two push-pull power tubes, cathode biased.", { ...flip, ...beam }),
  jn("JK5", 1980, M),
  jn("JP4", 1980, T - 80),
  c("resistor", "R16", 1770, T - 80, 0, "500K", "Feedback from V4's plate to V3A's: lowers distortion and steadies the speaker."),
  jn("JP5", 1980, B + 80),
  c("resistor", "R17", 1880, B + 80, 0, "500K", "Feedback from V5's plate to V3B's."),
  jn("JS5", 2060, M),
  jn("JB1", 2140, M),
  nl("NB1", 2140, M - 30, 270, "B+1"),
  c("xfmr", "T2", 2300, M, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("speaker", "SPK", 2460, M, 0, "6Ω", "Field-coil speaker. Its field L1 is the filter choke. The sheet gives no size and grounds neither side."),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y, 0, "115V AC", "AC cord, 60 cycles, drawn with two wires: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 50),
  c("switch", "SW1", 320, Y - 10, 0, "Power", "Mains switch.", { panel: "" }),
  c("fuse", "F1", 320, Y + 80, 0, "Fuse", "Mains fuse, drawn without a value."),
  c("xfmr", "T1", 720, Y, 0, "Power", "Power transformer: primary; rectifier winding; HV secondary with a grounded center tap; heater winding, its center tap read as grounded. The sheet gives no part number, voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "115V" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 790, Y - 10, 270),
  nl("NHa", 810, Y + 40, 0, "HTR a"),
  gnd("GHCT", 790, Y + 60, 270),
  nl("NHb", 810, Y + 80, 0, "HTR b"),
  nl("NLa", 1060, Y + 140, 180, "HTR a"),
  c("lamp", "LP1", 1110, Y + 140, 0, "Pilot", "Pilot lamp."),
  nl("NLb", 1160, Y + 140, 0, "HTR b"),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V6", 950, F - 30, 0, "5Y3", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  jn("JR", 960, Y - 60),
  jn("JF0", 1060, F),
  c("ecap", "C8", 1060, F + 50, 90, "40", "First filter (reservoir) cap."),
  gnd("GC8", 1060, F + 90),
  c("choke", "L1", 1160, F, 0, "Field", "The speaker's field coil, used as the filter choke.", { rating: "1000Ω" }),
  jn("JF1", 1260, F),
  nl("NF1", 1260, F - 30, 270, "B+1"),
  c("ecap", "C9", 1260, F + 50, 90, "10", "Second filter cap. It feeds the power tubes."),
  gnd("GC9", 1260, F + 90),
  c("resistor", "R18", 1360, F, 0, "47K", "Dropping resistor to V1, V2 and V3."),
  jn("JF2", 1460, F),
  nl("NF2", 1460, F - 30, 270, "B+2"),
  c("ecap", "C10", 1460, F + 50, 90, "10", "Filter cap for V1, V2 and V3."),
  gnd("GC10", 1460, F + 90),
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
  // Microphone stage
  ...run("J1.SW", [130, 180], "JJ1", "GJ1"),
  ...run("J1.S", "JJ1"),
  ...run("J1.T", "JT1", "V1.G1"),
  ...run("JT1", "R1", "GR1"),
  ...run("V1.K", "JK1", "R2", "GR2"),
  ...run("JK1", [290, 260], "C1", "GC1"),
  ...run("V1.P", [360, 120], "JSn", "JP1", "C2", [760, 120], "VR1.cw"),
  ...run("V1.G2", [440, 190], "JSn"),
  ...run("JP1", "R3", "NR3"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR1.w", "V2A.G"),
  // Instrument inputs
  ...run("J2.T", "R4", "JM", [390, 480], "VR2.cw"),
  ...run("J2.S", "GJ2"),
  ...run("J3.T", "R5", [300, 650], "JM"),
  ...run("J3.S", "GJ3"),
  ...run("VR2.ccw", "GVR2"),
  ...run("VR2.w", [820, 560], [820, 520], "V2B.G"),
  // Mixer stage and tone control
  ...run("V2A.K", "JK2", "V2B.K"),
  ...run("JK2", "JK2b", "R6", "GR6"),
  ...run("JK2b", [780, 350], "C3", "GC3"),
  ...run("V2A.P", [900, 80], "JPt", "JPa", "C5", "JG3", "V3A.G"),
  ...run("V2B.P", [900, 610], [980, 610], "JPt"),
  ...run("JPa", "R7", "NR7"),
  ...run("JPa", [1060, 0], "C4", "VR3.ccw"),
  ...run("VR3.w", "GVR3"),
  ...run("JG3", "R8", "GR8"),
  // Phase inverter
  ...run("V3A.K", "JK3", "V3B.K"),
  ...run("JK3", [1340, M], "R9", "GR9"),
  ...run("V3A.P", [1400, T], "JTc", "C6", "JG4", "V4.G1"),
  ...run("V3B.P", [1400, B], "JBc", "C7", "JG5", "V5.G1"),
  ...run("JTc", "R10", "JB2", "R11", "JBc"),
  ...run("JB2", "NB2"),
  ...run("V3B.G", [1310, 520], [1310, 740], [1780, 740], [1780, 180], "JTap"),
  // Power stage
  ...run("JG4", "R12", "JTap", "R13", "JGc", "R14", "JG5"),
  ...run("JGc", "GGc"),
  ...run("JGc", "R15", "JK5"),
  ...run("V4.K", "JK5", "V5.K"),
  ...run("V4.P", "JP4", [2230, T - 80], [2230, M - 20], "T2.P1"),
  ...run("V5.P", "JP5", [2230, B + 80], [2230, M + 20], "T2.P2"),
  ...run("JTc", [1550, T - 80], "R16", "JP4"),
  ...run("JBc", [1550, B + 80], "R17", "JP5"),
  ...run("V4.G2", [2060, T - 10], "JS5", [2060, B + 10], "V5.G2"),
  ...run("JS5", "JB1", "T2.CT"),
  ...run("NB1", "JB1"),
  ...run("T2.S1", [2390, M - 10], [2390, M - 20], "SPK.+"),
  ...run("T2.S2", [2390, M + 10], [2390, M + 20], "SPK.-"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "SW1", "T1.P1"),
  ...run("AC.N", [200, Y + 10], [200, Y + 80], "F1", [620, Y + 80], [620, Y + 10], "T1.P2"),
  // Rectifier and filters
  ...run("T1.R1", [940, Y - 80], "V6.F1"),
  ...run("T1.R2", "JR", "V6.F2"),
  ...run("T1.HV1", [850, Y - 30], [850, F - 100], [970, F - 100], "V6.P2"),
  ...run("T1.HV2", [880, Y + 10], [880, F - 80], [930, F - 80], "V6.P1"),
  ...run("T1.HVCT", "GCT"),
  ...run("JR", [1010, Y - 60], [1010, F], "JF0", "L1", "JF1", "R18", "JF2"),
  ...run("JF0", "C8", "GC8"),
  ...run("NF1", "JF1", "C9", "GC9"),
  ...run("NF2", "JF2", "C10", "GC10"),
  // Heaters
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H2", "NHb"),
  ...run("NLa", "LP1", "NLb"),
];

const schematic: Schematic = {
  title: "Gibson BR-4",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 1700, y: 880, width: 640, text: "Heaters (HTR a and HTR b): 6SJ7 and 6V6 pins 2 and 7; 6SL7 and 6SN7 pins 7 and 8." },
    { id: "a1", x: 1700, y: 950, width: 640, text: "V1's suppressor grid (pin 3) goes to the plate with the screen, as the sheet draws it, not to the cathode as the symbol shows." },
    { id: "a2", x: 1700, y: 1040, width: 640, text: "The sheet names the tubes and the jacks (Mic. and Inst.). All part numbers, the supply labels, the control names and the tube pin numbers are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-br-4",
  name: "BR-4",
  maker: "Gibson",
  family: "BR-4",
  code: "BR-4",
  years: "Late 1940s",
  era: "40s BR series",
  summary:
    "A late-1940s combo with a microphone channel and two instrument inputs. The channels mix in the plates of a 6SL7, then go through a single Tone control and a 6SN7 paraphase inverter to two cathode-biased 6V6s. The field-coil speaker's 1000Ω field is the filter choke.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page schematic titled only \"BR-4\", with no date; the years are ours. The lettering is small and partly filled in. Check first: R13 (11K); R2 (5K, could be 3K); R9 (3K, could be 5K); C2 (.1); R15 (250Ω); R3 (100K); C10 (10µF); L1 (1000Ω, its first digit has faded out); the speaker's 6Ω (could be 8Ω). V1's screen and suppressor grids are drawn tied to its plate. The heater winding's center tap ends in an arrowhead and is read as grounded. The fuse is drawn without a value. The sheet doesn't name the controls and gives no voltages, tube pin numbers (the standard ones are used) or transformer details.",
  sources: [{ file: "Amps1/Gibson/BR/BR-4.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 12W (not on the sheet)",
    preamp: "6SJ7, 6SL7, 6SN7 (inverter)",
    powerTubes: "2 × 6V6 (push-pull, cathode bias)",
    rectifier: "5Y3",
    bias: "cathode",
    controls: "Mic. volume, Inst. volume, Tone, power switch (names ours)",
    speaker: "Field coil, 1000Ω field, 6Ω voice coil (size not on the sheet)",
    difficulty: 3,
    buildHours: "20–30",
    approxCost: "$400–700",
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
        body: "R13 sets V3B's share of the signal. Put a steady signal into the amp and compare the AC voltage at the two power tube grids: adjust R13 until they match.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 250,
    sharedCathodeResistor: true,
  }),
  mods: [
    {
      title: "Use a modern speaker",
      body: "Replace the field coil with a 1000Ω, 10W or bigger power resistor and fit a permanent-magnet speaker. A choke with a smaller resistor in series hums less than the resistor alone.",
      patch: {
        removeParts: ["L1"],
        addParts: [{ id: "mod-RF", kind: "resistor", x: 1160, y: 900, rot: 0, ref: "R19", value: "1000", rating: "10W", role: "Takes the place of the speaker field." }],
        addWires: [
          { id: "mod-w1", a: "JF0.j", b: "mod-RF.1" },
          { id: "mod-w2", a: "mod-RF.2", b: "JF1.j" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 6,
    knobs: 3,
    extra: [
      { item: "Input jack, switched (Mic.)", qty: 1 },
      { item: "Input jacks (Inst.)", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
