/**
 * Gibson BR-9: transcribed from the one-page schematic Amps1/Gibson/BR/BR-9.pdf.
 * The sheet gives the tube pin numbers but numbers no parts; every reference designator is ours.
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

const T = 0; // top row of the power stage
const M = 200; // middle
const B = 400; // bottom row
const F = 700; // filter string
const Y = 850; // power transformer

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
  jn("JM1", 300, 80),

  /* ---- Preamp and driver ---- */
  c("triode", "V1A", 450, 80, 0, "6SN7", "First stage.", { ...tb, voltages: { P: "+105V", K: "+2.5V" } }),
  jn("JK1", 450, 160),
  c("resistor", "R3", 450, 230, 90, "3.3K", "V1A cathode resistor. The value is partly filled in on the sheet."),
  gnd("GR3", 450, 280),
  c("ecap", "C1", 370, 230, 90, "20", "V1A cathode bypass."),
  gnd("GC1", 370, 280),
  jn("JPa", 560, 0),
  c("resistor", "R4", 560, 90, 90, "100K", "V1A plate load."),
  nl("NR4", 560, 150, 90, "B+2"),
  c("capacitor", "C2", 660, 0, 0, ".02", "Coupling cap to the volume control."),
  c("pot", "VR1", 760, 80, 90, "500K", "Volume control."),
  gnd("GVR1", 760, 130),
  c("triode", "V1B", 960, 80, 0, "6SN7", "Driver: feeds the two power tubes through the transformer T2.", { ...ta, voltages: { P: "+135V", K: "+6V" } }),
  jn("JK2", 960, 160),
  c("resistor", "R5", 960, 230, 90, "3.3K", "V1B cathode resistor."),
  gnd("GR5", 960, 280),
  c("ecap", "C3", 880, 230, 90, "20", "V1B cathode bypass."),
  gnd("GC3", 880, 280),

  /* ---- Power stage ---- */
  nl("NT2", 1080, M + 50, 90, "B+2"),
  c("xfmr", "T2", 1180, M, 0, "Driver", "Driver (interstage) transformer: its center-tapped secondary gives the two power tubes opposite signals, so no inverter tube is needed. The sheet gives no part number, ratio or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "SCT", "S2"], label: "Sec." }] }),
  jn("JGc", 1350, M),
  gnd("GGc", 1350, M + 30),
  c("resistor", "R6", 1440, M, 0, "200Ω", "Cathode resistor shared by the two power tubes."),
  c("ecap", "C4", 1440, M - 60, 180, "20", "Power tube cathode bypass."),
  jn("JK3", 1540, M),
  jn("JK3b", 1540, M - 60),
  c("pentode", "V2", 1540, T, 0, "6V6", "One of two push-pull power tubes, cathode biased.", beam),
  c("pentode", "V3", 1540, B, 180, "6V6", "One of two push-pull power tubes, cathode biased.", { ...flip, ...beam }),
  jn("JS2", 1620, M),
  jn("JB1", 1700, M),
  nl("NB1", 1700, M - 30, 270, "B+1"),
  c("xfmr", "T3", 1870, M, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("choke", "HB", 2030, M + 20, 0, "Hum coil", "Coil in series with the voice coil, drawn next to the speaker's field and read as its hum-bucking coil: it cancels hum picked up from the field. The sheet doesn't name it."),
  c("speaker", "SPK", 2140, M, 0, "Field coil", "Field-coil speaker. Its field L1 is the filter choke. The sheet gives no size or impedance and grounds neither side."),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y, 0, "117V AC", "AC cord, 50–60 cycles, drawn as a two-prong plug: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 50),
  c("switch", "SW1", 320, Y - 10, 0, "Power", "Mains switch.", { panel: "" }),
  c("fuse", "F1", 320, Y + 80, 0, "2 AMP", "Mains fuse."),
  c("xfmr", "T1", 720, Y, 0, "Power", "Power transformer: primary, with a grounded shield over it; rectifier winding; HV secondary with a grounded center tap; heater winding with a grounded center tap. The sheet gives no part number, voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "117V" }, { side: "L", pins: ["SH"], label: "Shield" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GSH", 650, Y + 10, 90),
  gnd("GCT", 790, Y - 10, 270),
  nl("NHa", 810, Y + 40, 0, "HTR a"),
  gnd("GHCT", 790, Y + 60, 270),
  nl("NHb", 810, Y + 80, 0, "HTR b"),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V4", 950, F - 30, 0, "5Y3", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  jn("JR", 960, Y - 60),
  jn("JF0", 1060, F),
  c("ecap", "C5", 1060, F + 50, 90, "20", "First filter (reservoir) cap."),
  gnd("GC5", 1060, F + 90),
  c("choke", "L1", 1160, F, 0, "Field", "The speaker's field coil, used as the filter choke.", { rating: "1000Ω" }),
  jn("JF1", 1260, F),
  nl("NF1", 1260, F - 30, 270, "B+1", "+270V"),
  c("ecap", "C6", 1260, F + 50, 90, "10", "Second filter cap. It feeds the power tubes."),
  gnd("GC6", 1260, F + 90),
  c("resistor", "R7", 1380, F, 0, "47K", "Dropping resistor to V1."),
  jn("JF2", 1500, F),
  nl("NF2", 1500, F - 30, 270, "B+2", "+140V"),
  c("ecap", "C7", 1500, F + 50, 90, "8", "Filter cap for V1."),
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
  // Inputs
  ...run("J1.SW", [130, 60], "JJ1", "GJ1"),
  ...run("J1.S", "JJ1"),
  ...run("J1.T", "R1", "JM1", "V1A.G"),
  ...run("J2.SW", [130, 240], "JJ2", "GJ2"),
  ...run("J2.S", "JJ2"),
  ...run("J2.T", "R2", [300, 260], "JM1"),
  // Preamp and driver
  ...run("V1A.K", "JK1", "R3", "GR3"),
  ...run("JK1", [370, 160], "C1", "GC1"),
  ...run("V1A.P", [450, 0], "JPa", "C2", [760, 0], "VR1.cw"),
  ...run("JPa", "R4", "NR4"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR1.w", "V1B.G"),
  ...run("V1B.K", "JK2", "R5", "GR5"),
  ...run("JK2", [880, 160], "C3", "GC3"),
  ...run("V1B.P", [960, 0], [1080, 0], [1080, M - 10], "T2.P1"),
  ...run("T2.P2", [1080, M + 10], "NT2"),
  // Power stage
  ...run("T2.S1", [1280, M - 20], [1280, T], "V2.G1"),
  ...run("T2.S2", [1280, M + 20], [1280, B], "V3.G1"),
  ...run("T2.SCT", "JGc", "R6", "JK3"),
  ...run("JGc", "GGc"),
  ...run("JGc", [1350, M - 60], "~C4", "JK3b"),
  ...run("V2.K", "JK3b", "JK3", "V3.K"),
  ...run("V2.P", [1540, T - 80], [1790, T - 80], [1790, M - 20], "T3.P1"),
  ...run("V3.P", [1540, B + 80], [1790, B + 80], [1790, M + 20], "T3.P2"),
  ...run("V2.G2", [1620, T - 10], "JS2", [1620, B + 10], "V3.G2"),
  ...run("JS2", "JB1", "T3.CT"),
  ...run("NB1", "JB1"),
  ...run("T3.S1", [1970, M - 10], [1970, M - 20], "SPK.+"),
  ...run("T3.S2", [1970, M + 10], [1970, M + 20], "HB", "SPK.-"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "SW1", [560, Y - 10], [560, Y - 40], "T1.P1"),
  ...run("AC.N", [200, Y + 10], [200, Y + 80], "F1", [620, Y + 80], [620, Y - 20], "T1.P2"),
  // Rectifier and filters
  ...run("T1.R1", [940, Y - 80], "V4.F1"),
  ...run("T1.R2", "JR", "V4.F2"),
  ...run("T1.HV1", [850, Y - 30], [850, F - 100], [970, F - 100], "V4.P2"),
  ...run("T1.HV2", [880, Y + 10], [880, F - 80], [930, F - 80], "V4.P1"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.SH", "GSH"),
  ...run("JR", [1010, Y - 60], [1010, F], "JF0", "L1", "JF1", "R7", "JF2"),
  ...run("JF0", "C5", "GC5"),
  ...run("NF1", "JF1", "C6", "GC6"),
  ...run("NF2", "JF2", "C7", "GC7"),
  // Heaters
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H2", "NHb"),
];

const schematic: Schematic = {
  title: "Gibson BR-9",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 1660, y: F - 20, width: 560, text: "Heaters (HTR a and HTR b): 6V6 pins 2 and 7; 6SN7 pins 7 and 8. Those pin numbers aren't on the sheet." },
    { id: "a1", x: 1660, y: F + 70, width: 560, text: "The tube pin numbers and voltages are the sheet's. All part numbers and the supply labels are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-br-9",
  name: "BR-9",
  maker: "Gibson",
  family: "BR-9",
  code: "BR-9",
  years: "Around 1950",
  era: "40s BR series",
  summary:
    "A small combo with two instrument inputs and one Volume control. A single 6SN7 does all the preamp work, and a driver transformer takes the place of a phase inverter to feed two cathode-biased 6V6s. The field-coil speaker's 1000Ω field is the filter choke.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page schematic titled only \"BR-9\", with no date; the years are ours. The hand lettering is mostly clear. Check first: R3 (read as 3.3K, its second digit is filled in and could be a 9); V1A's plate voltage (+105V, could be 108V); V1B's cathode (\"+6.V\" on the sheet). The electrolytics' polarity isn't marked. J1's switch contact stops just short of its arrow on the sheet and is read as grounding the input like J2's. The coil between the output transformer and the voice coil isn't named and is read as the speaker's hum-bucking coil. The sheet gives no speaker or transformer details. It also has a top view of the chassis (panel: two Instruments jacks, Volume Control, Switch, Fuse; marked 110–125 volts, 70 watts) but no wiring layout.",
  sources: [{ file: "Amps1/Gibson/BR/BR-9.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 12W (not on the sheet)",
    preamp: "6SN7 (preamp and driver)",
    powerTubes: "2 × 6V6 (push-pull, cathode bias)",
    rectifier: "5Y3",
    bias: "cathode",
    controls: "Volume, power switch",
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
        addParts: [{ id: "mod-RF", kind: "resistor", x: 1160, y: 700, rot: 0, ref: "R8", value: "1000", rating: "10W", role: "Takes the place of the speaker field." }],
        addWires: [
          { id: "mod-w1", a: "JF0.j", b: "mod-RF.1" },
          { id: "mod-w2", a: "mod-RF.2", b: "JF1.j" },
          { id: "mod-w3", a: "T3.S2", b: "SPK.-", via: [[1970, 210], [1970, 220]] },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 4,
    knobs: 1,
    extra: [{ item: "Input jacks, switched (Instruments)", qty: 2 }],
  }),
  schematic,
};

export default entry;
