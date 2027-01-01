/**
 * Gibson EH-100: transcribed from the one-page schematic Amps1/Gibson/EH/EH-100 [50s].pdf.
 * Part numbers are the sheet's. It leaves out the power tubes' cathode resistor and two center
 * taps; they are added here and marked (see verificationNote).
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
const p42 = { pinNums: { P: "2", G1: "4", G2: "3", K: "5" } };
const F = 780; // filter string
const Y = 930; // power transformer

const parts: Part[] = [
  /* ---- Inputs ---- */
  c("jack", "J1", 70, 40, 0, "Input 1", "Input with the volume control.", { panel: "" }),
  c("pot", "R1", 260, 80, 90, "1M", "Volume control, for input 1 only. The mains switch is on the back of it.", { rating: "½W" }),
  jn("JG1", 260, 130),
  gnd("GR1", 260, 150),
  c("jack", "J2", 70, 360, 0, "Input 2", "Input without a volume control: R2 and R3 cut its signal to about a third.", { panel: "" }),
  c("resistor", "R2", 260, 410, 90, "250K", "Input 2 divider, upper part. The sheet writes 250M, an old way of writing 250,000.", { rating: "½W" }),
  jn("JD", 260, 460),
  c("resistor", "R3", 260, 510, 90, "100K", "Input 2 divider, lower part (100M on the sheet).", { rating: "½W" }),
  jn("JG2", 260, 560),
  gnd("GR3", 260, 580),

  /* ---- First stage ---- */
  c("triode", "V1A", 450, 80, 0, "6C8", "First stage for input 1. Its plate is tied to V1B's, which mixes the two inputs.", { pinNums: { P: "6", G: "cap", K: "8" } }),
  c("triode", "V1B", 450, 460, 180, "6C8", "First stage for input 2.", { ...flip, pinNums: { P: "3", G: "5", K: "4" } }),
  jn("JK1", 450, 240),
  jn("JK1b", 370, 240),
  c("resistor", "R4", 370, 290, 90, "1000", "Cathode resistor shared by both halves of V1.", { rating: "1W" }),
  gnd("GR4", 370, 330),
  c("ecap", "C1A", 280, 290, 90, "10 MFD", "V1 cathode bypass. The sheet calls it C1, like V2's.", { rating: "25V" }),
  gnd("GC1A", 280, 330),
  jn("JPt", 540, 0),
  jn("JPa", 620, 0),
  c("resistor", "R10", 620, 70, 90, "100K", "Plate load shared by both halves of V1 (100M on the sheet).", { rating: "1W" }),
  nl("NR10", 620, 120, 90, "B+3"),
  c("capacitor", "C2A", 710, 0, 0, ".1 MFD", "Coupling cap to the driver. The sheet calls it C2, like the filter cap C2B.", { rating: "400V" }),

  /* ---- Driver ---- */
  jn("JG3", 800, 0),
  c("resistor", "R7", 800, 70, 90, "½ MEG", "V2 grid leak.", { rating: "½W" }),
  gnd("GR7", 800, 120),
  c("triode", "V2", 930, 0, 0, "6C5", "Driver: feeds the two power tubes through the transformer T2.", { pinNums: { P: "3", G: "5", K: "8" } }),
  jn("JK2", 930, 90),
  c("resistor", "R6", 930, 150, 90, "3000", "V2 cathode resistor.", { rating: "1W" }),
  gnd("GR6", 930, 200),
  c("ecap", "C1B", 1020, 150, 90, "10 MFD", "V2 cathode bypass. The sheet calls it C1.", { rating: "25V" }),
  gnd("GC1B", 1020, 200),
  c("xfmr", "T2", 1230, 250, 0, "T-8790", "Driver transformer: gives the two power tubes opposite signals, so no inverter tube is needed. The secondary's grounded center tap isn't drawn on the sheet; it is added here because the power tubes' grids have no other path to ground.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "SCT", "S2"], label: "Sec." }] }),
  nl("NT2", 1120, 300, 90, "B+2"),

  /* ---- Power stage ---- */
  jn("JCg", 1380, 250),
  gnd("GCg", 1380, 280),
  c("resistor", "R8", 1440, 250, 0, "200", "Cathode resistor shared by the two power tubes. It is in the sheet's parts list but missing from the drawing, where the cathodes are only joined to each other; placed here because nothing else would bias the tubes.", { rating: "10W" }),
  jn("JK3", 1510, 250),
  c("pentode", "V3", 1510, 60, 0, "42", "One of two push-pull power tubes.", p42),
  c("pentode", "V4", 1510, 440, 180, "42", "One of two push-pull power tubes.", { ...flip, ...p42 }),
  jn("JS", 1590, 250),
  jn("JB1", 1640, 250),
  nl("NB1", 1640, 280, 90, "B+1"),
  jn("JP3", 1710, -20),
  c("capacitor", "C3", 1710, 120, 90, ".01 MFD", "From plate to plate: softens the highs and damps the output transformer.", { rating: "1000V" }),
  jn("JP4", 1710, 520),
  c("xfmr", "T3", 1900, 250, 0, "T-40173A", "Output transformer. The primary's center tap to B+ isn't drawn on the sheet; it is added here because the plates have no other supply. The sheet gives no impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("speaker", "SPK", 2040, 250, 0, "Field coil", "Field-coil speaker. Its field L1 is the first filter choke. The sheet gives no size or impedance and grounds neither side."),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y, 0, "AC cord", "Drawn as a two-prong plug with no voltage marked: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 50),
  c("fuse", "F1", 290, Y - 10, 0, "Fuse", "Mains fuse, drawn without a value or a number."),
  c("switch", "SW1", 420, Y - 10, 0, "Power", "Mains switch, on the back of the volume control.", { panel: "" }),
  c("xfmr", "T1", 720, Y, 0, "T-8793", "Power transformer: primary; rectifier winding; HV secondary with a grounded center tap; heater winding. The sheet gives no voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "Heaters" }] }),
  gnd("GCT", 790, Y, 270),
  nl("NHa", 810, Y + 50, 0, "HTR a"),
  nl("NHb", 810, Y + 70, 0, "HTR b"),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V5", 950, F - 30, 0, "80", "Rectifier tube.", { pinNums: { P1: "2", P2: "3", F1: "1", F2: "4" } }),
  jn("JR", 960, Y - 50),
  jn("JF0", 1060, F),
  c("ecap", "C5", 1060, F + 60, 90, "16 MFD", "First filter (reservoir) cap.", { rating: "450V" }),
  gnd("GC5", 1060, F + 110),
  c("choke", "L1", 1170, F, 0, "Field", "The speaker's field coil (Spk. Field), used as the first filter choke.", { rating: "1000Ω" }),
  jn("JF1", 1280, F),
  nl("NF1", 1280, F - 30, 270, "B+1"),
  c("ecap", "C4A", 1280, F + 60, 90, "8 MFD", "Second filter cap. It feeds the power tubes. The sheet calls it C4, like the next one.", { rating: "450V" }),
  gnd("GC4A", 1280, F + 110),
  jn("JF1b", 1390, F),
  c("resistor", "R9", 1390, F + 60, 90, "20K", "Bleeder: steadies the supply and drains the filter caps (20M on the sheet).", { rating: "10W" }),
  gnd("GR9", 1390, F + 110),
  c("choke", "L2", 1500, F, 0, "L-690A", "Second filter choke, for the driver and preamp. The sheet gives only its type number."),
  jn("JF2", 1610, F),
  nl("NF2", 1610, F - 30, 270, "B+2"),
  c("ecap", "C4B", 1610, F + 60, 90, "8 MFD", "Filter cap for V2. The sheet calls it C4.", { rating: "450V" }),
  gnd("GC4B", 1610, F + 110),
  c("resistor", "R5", 1720, F, 0, "25K", "Dropping resistor to V1 (25M on the sheet).", { rating: "1W" }),
  jn("JF3", 1830, F),
  nl("NF3", 1830, F - 30, 270, "B+3"),
  c("capacitor", "C2B", 1830, F + 60, 90, ".1 MFD", "Filter cap for V1. The sheet calls it C2.", { rating: "400V" }),
  gnd("GC2B", 1830, F + 110),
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
  ...run("J1.T", [260, 40], "R1.cw"),
  ...run("J1.S", [130, 60], [130, 130], "JG1", "GR1"),
  ...run("R1.ccw", "JG1"),
  ...run("R1.w", "V1A.G"),
  ...run("J2.T", [260, 360], "R2", "JD", "R3", "JG2", "GR3"),
  ...run("J2.S", [130, 380], [130, 560], "JG2"),
  ...run("JD", "V1B.G"),
  // First stage
  ...run("V1A.K", "JK1", "V1B.K"),
  ...run("JK1", "JK1b", "R4", "GR4"),
  ...run("JK1b", [280, 240], "C1A", "GC1A"),
  ...run("V1A.P", [450, 0], "JPt", "JPa", "C2A", "JG3", "V2.G"),
  ...run("V1B.P", [450, 540], [540, 540], "JPt"),
  ...run("JPa", "R10", "NR10"),
  // Driver
  ...run("JG3", "R7", "GR7"),
  ...run("V2.K", "JK2", "R6", "GR6"),
  ...run("JK2", [1020, 90], "C1B", "GC1B"),
  ...run("V2.P", [930, -70], [1120, -70], [1120, 240], "T2.P1"),
  ...run("T2.P2", [1120, 260], "NT2"),
  // Power stage
  ...run("T2.S1", [1330, 230], [1330, 60], "V3.G1"),
  ...run("T2.S2", [1330, 270], [1330, 440], "V4.G1"),
  ...run("T2.SCT", "JCg", "R8", "JK3"),
  ...run("JCg", "GCg"),
  ...run("V3.K", "JK3", "V4.K"),
  ...run("V3.G2", [1590, 50], "JS", [1590, 450], "V4.G2"),
  ...run("JS", "JB1", "T3.CT"),
  ...run("JB1", "NB1"),
  ...run("V3.P", [1510, -20], "JP3", [1820, -20], [1820, 230], "T3.P1"),
  ...run("V4.P", [1510, 520], "JP4", [1820, 520], [1820, 270], "T3.P2"),
  ...run("JP3", "C3", "JP4"),
  ...run("T3.S1", [1980, 240], [1980, 230], "SPK.+"),
  ...run("T3.S2", [1980, 260], [1980, 270], "SPK.-"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "F1", "SW1", "T1.P1"),
  ...run("AC.N", "T1.P2"),
  // Rectifier and filters
  ...run("T1.R1", [940, Y - 70], "V5.F1"),
  ...run("T1.R2", "JR", "V5.F2"),
  ...run("T1.HV1", [850, Y - 20], [850, F - 100], [970, F - 100], "V5.P2"),
  ...run("T1.HV2", [880, Y + 20], [880, F - 80], [930, F - 80], "V5.P1"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.H1", "NHa"),
  ...run("T1.H2", "NHb"),
  ...run("JR", [1010, Y - 50], [1010, F], "JF0", "L1", "JF1", "JF1b", "L2", "JF2", "R5", "JF3"),
  ...run("JF0", "C5", "GC5"),
  ...run("NF1", "JF1", "C4A", "GC4A"),
  ...run("JF1b", "R9", "GR9"),
  ...run("NF2", "JF2", "C4B", "GC4B"),
  ...run("NF3", "JF3", "C2B", "GC2B"),
];

const schematic: Schematic = {
  title: "Gibson EH-100",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 1380, y: 600, width: 700, text: "Not drawn on the sheet, added here: R8 (it is only in the parts list), the grounded center tap of T2 and the B+ center tap of T3. As drawn, the amp could not work." },
    { id: "a1", x: 60, y: Y + 120, width: 760, text: "Heaters (HTR a and HTR b), to all filaments: 6C8 and 6C5 pins 2 and 7; 42 pins 1 and 6. The pin numbers are the standard ones, not the sheet's." },
    { id: "a2", x: 1060, y: Y + 120, width: 1000, text: "The sheet writes thousands of ohms with M (250M is 250K). It uses C1, C2 and C4 for two caps each: the letters after them are ours, as are the supply labels and the numbers of the jacks, tubes, transformers, chokes, fuse and switch." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-eh-100-50s",
  name: "EH-100 (2 × 42)",
  maker: "Gibson",
  family: "EH-100",
  code: "EH-100",
  years: "Late 1930s",
  era: "30s EH series",
  summary:
    "An early Gibson guitar amp, from the line sold with its electric Hawaiian guitars. Two inputs, only one with a volume control, mix in a 6C8. A 6C5 then drives a pair of type 42 power tubes through a transformer, so no inverter tube is needed. The speaker's 1000Ω field coil is the first filter choke.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page schematic titled only \"EH-100\", with a parts list and no date. The file name says 50s, but the tubes (6C8, 6C5, 42, 80) point to the late 1930s: the years are ours. The sheet is incomplete. Check first: R8 (200Ω 10W) is in the parts list but not in the drawing, which joins the power tubes' cathodes to each other and to nothing else; the driver transformer's secondary and the output transformer's primary are drawn without center taps, so the power tubes' grids have no ground and their plates no supply. R8 and both center taps are added here in the usual places. The power tubes' label looks like \"A2\", but the sheet draws every 4 like an A, so they are read as type 42. The circle in the mains lead is read as a fuse. The electrolytics' polarity isn't marked. The sheet gives no voltages, tube pin numbers (the standard ones are used) or speaker details.",
  sources: [{ file: "Amps1/Gibson/EH/EH-100 [50s].pdf", pages: "1", contains: ["schematic", "parts-list"] }],
  specs: {
    power: "≈ 10W (not on the sheet)",
    preamp: "6C8, 6C5 (driver)",
    powerTubes: "2 × 42 (push-pull, cathode bias)",
    rectifier: "80",
    bias: "cathode",
    controls: "Volume with power switch",
    speaker: "Field coil, 1000Ω field (size not on the sheet)",
    difficulty: 3,
    buildHours: "15–25",
    approxCost: "$400–700",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "80",
    bias: "cathode",
    powerTube: "42",
    powerTubeCount: 2,
    board: "tagstrip",
    extraSteps: [
      {
        title: "Connections missing from the sheet",
        body: "The factory drawing leaves out R8 and two center taps. Ground T2's secondary center tap, take T3's primary center tap to B+1, and fit R8 from the two 42 cathodes to ground, as drawn here. If you are repairing an original, go by its own wiring.",
      },
      {
        title: "Field coil or a substitute",
        body: "The speaker's 1000Ω field is in series with B+, so the amp has no plate voltage unless it is connected. With a permanent-magnet speaker, fit a choke plus a power resistor that total about 1000Ω, rated for the amp's whole current (10W or more for the resistor).",
        warning: "The field coil's leads carry over 300 volts to the speaker. Insulate them well, and never unplug the speaker with the amp on.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "42",
    tubeCount: 2,
    platePin: "2",
    cathodePin: "5",
    cathodeResistor: 200,
    sharedCathodeResistor: true,
  }),
  mods: [
    {
      title: "Use a modern speaker",
      body: "Replace the field coil with a 1000Ω, 10W or bigger power resistor and fit a permanent-magnet speaker. A choke with a smaller resistor in series hums less than the resistor alone.",
      patch: {
        removeParts: ["L1"],
        changeParts: [{ id: "SPK", set: { value: "Speaker", role: "Permanent-magnet speaker, matched to the output transformer." } }],
        addParts: [{ id: "mod-RF", kind: "resistor", x: 1170, y: 780, rot: 0, ref: "R11", value: "1000", rating: "10W", role: "Takes the place of the speaker field." }],
        addWires: [
          { id: "mod-w1", a: "JF0.j", b: "mod-RF.1" },
          { id: "mod-w2", a: "mod-RF.2", b: "JF1.j" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 2,
    knobs: 1,
    extra: [
      { item: "6-pin tube socket (42)", qty: 2 },
      { item: "4-pin tube socket (80)", qty: 1 },
      { item: "Grid cap clip (6C8)", qty: 1 },
      { item: "Input jacks", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
