/**
 * Gibson EH-125: transcribed from the one-page schematic Amps1/Gibson/EH/EH-125.pdf.
 *
 * The sheet numbers no parts: every reference designator is ours. It writes thousands as "M" (100M = 100K).
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

/* ======================= Schematic ======================= */

const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({ id, kind, x, y, rot, ...extra });
const gnd = (id: string, x: number, y: number, rot: Rotation = 0) => p("ground", id, x, y, rot);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string, v?: string) => p("netlabel", id, x, y, rot, { label, ...(v ? { voltages: { net: v } } : {}) });
/** Any part with a ref, value and role (rating only where the sheet prints one) */
const c = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, value: string, role: string, extra: Partial<Part> = {}) =>
  p(kind, id, x, y, rot, { ref: id, value, role, ...extra });

const flip = { mirror: true }; // with rot 180: upside down, plate at the bottom
const sq7 = { pinNums: { P: "6", G: "2", K: "3" } };
const power = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } };
const powerRole = "One of two push-pull power tubes, cathode biased. Its screen runs at the full plate supply voltage.";

const parts: Part[] = [
  /* ---- Inputs 1 and 2: straight to the second stage ---- */
  c("jack", "J1", 70, 60, 0, "Input 1", "Lower-gain input: goes straight to V2, with no volume control."),
  gnd("GJ1", 100, 110),
  c("jack", "J2", 70, 190, 0, "Input 2", "Lower-gain input, joined to input 1."),
  gnd("GJ2", 100, 240),
  jn("JI1", 180, 120),

  /* ---- Input 3: first stage and volume ---- */
  c("jack", "J3", 70, 360, 0, "Input 3", "Higher-gain input: the only one with an extra stage and a volume control."),
  gnd("GJ3", 100, 410),
  jn("JI3", 190, 360),
  c("resistor", "R1", 190, 420, 90, "2 MEG", "V1 grid-leak resistor."),
  gnd("GR1", 190, 470),
  c("triode", "V1", 330, 360, 0, "6SQ7", "First gain stage, for input 3 only. The tube's two diodes aren't drawn on the sheet.", sq7),
  jn("JK1", 330, 420),
  c("resistor", "R2", 330, 470, 90, "3K", "V1 cathode resistor (3M on the sheet)."),
  gnd("GR2", 330, 520),
  c("ecap", "C1", 400, 470, 90, "20µF", "V1 cathode bypass. The sheet prints just \"20\"."),
  gnd("GC1", 400, 520),
  jn("JP1", 470, 290),
  c("resistor", "R3", 470, 360, 90, "100K", "V1 plate load (100M on the sheet)."),
  c("capacitor", "C2", 540, 290, 0, ".01µF", "Coupling cap from V1 to the volume control."),
  c("pot", "VR1", 620, 360, 90, "500K", "Volume control for input 3 (500M on the sheet). The sheet doesn't name it."),
  gnd("GVR1", 620, 410),
  c("resistor", "R4", 710, 360, 0, "500K", "Mixing resistor (500M on the sheet): keeps the volume control from shorting out inputs 1 and 2."),

  /* ---- Second stage ---- */
  jn("JG1", 780, 300),
  jn("JG2", 780, 360),
  c("resistor", "R5", 780, 420, 90, "500K", "V2 grid-leak resistor (500M on the sheet)."),
  gnd("GR5", 780, 470),
  c("triode", "V2", 900, 300, 0, "6SQ7", "Second gain stage, shared by all inputs. The tube's two diodes aren't drawn on the sheet.", sq7),
  jn("JK2", 900, 360),
  c("resistor", "R6", 900, 410, 90, "3K", "V2 cathode resistor (3M on the sheet)."),
  gnd("GR6", 900, 460),
  c("ecap", "C3", 970, 410, 90, "20µF", "V2 cathode bypass. The sheet prints just \"20\"."),
  gnd("GC3", 970, 460),
  jn("JP2", 1050, 300),
  c("resistor", "R7", 1050, 410, 90, "250K", "V2 plate load (250M on the sheet)."),
  c("capacitor", "C4", 1120, 300, 0, ".05µF", "Coupling cap to the phase inverter."),

  /* ---- Phase inverter ---- */
  jn("JG3", 1200, 300),
  c("resistor", "R8", 1200, 390, 90, "500K", "V3 grid leak (500M on the sheet), returned to the cathode divider for bias."),
  c("triode", "V3", 1310, 300, 0, "6J5", "Phase inverter (cathodyne): equal and opposite signals at its plate and cathode.", { pinNums: { P: "3", G: "5", K: "8" } }),
  c("resistor", "R9", 1310, 390, 90, "3K", "V3 cathode bias resistor (3M on the sheet)."),
  jn("JT", 1310, 460),
  c("resistor", "R10", 1310, 510, 90, "100K", "V3 cathode load (100M on the sheet)."),
  gnd("GR10", 1310, 560),
  jn("JP3", 1430, 200),
  c("resistor", "R11", 1430, 260, 90, "250K", "V3 plate load, in parallel with R12 (250M on the sheet): together about 71K."),
  jn("JP4", 1510, 200),
  c("resistor", "R12", 1510, 260, 90, "100K", "V3 plate load, in parallel with R11 (100M on the sheet)."),
  jn("JR12", 1510, 320),
  c("capacitor", "C5", 1610, 200, 0, ".05µF", "Coupling cap to V4."),
  c("capacitor", "C6", 1610, 460, 0, ".05µF", "Coupling cap to V5."),

  /* ---- Power stage ---- */
  jn("JG4", 1710, 200),
  c("resistor", "R13", 1710, 260, 90, "500K", "V4 grid-leak resistor (500M on the sheet)."),
  jn("JGC", 1710, 330),
  gnd("GGC", 1660, 360),
  c("resistor", "R14", 1710, 400, 90, "500K", "V5 grid-leak resistor (500M on the sheet)."),
  jn("JG5", 1710, 460),
  c("resistor", "R15", 1800, 330, 0, "200", "Cathode bias resistor shared by V4 and V5. The sheet prints \"200M\", which elsewhere on it means 200K, but 200Ω must be meant: 200K would leave the tubes cut off. It has no bypass cap."),
  jn("JKK", 1900, 330),
  c("pentode", "V4", 1900, 200, 0, "6V6GT", powerRole, power),
  c("pentode", "V5", 1900, 460, 180, "6V6GT", powerRole, { ...flip, ...power }),
  jn("JSC", 2010, 330),
  jn("JS5", 2010, 470),
  c("xfmr", "T2", 2160, 330, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("speaker", "SPK", 2320, 330, 0, "Field coil", "Field-coil speaker. Its field L1 is the filter choke. The sheet gives no size or impedance and grounds neither side."),

  /* ---- B+ line ---- */
  jn("JB3", 470, 640),
  c("capacitor", "C7", 470, 700, 90, ".1µF", "Filters V1's supply."),
  gnd("GC7", 470, 750),
  c("resistor", "R16", 700, 640, 0, "500K", "Dropping resistor to V1's supply (500M on the sheet)."),
  jn("JB2", 1050, 640),
  jn("JB1", 1510, 640),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 90, 900, 0, "AC plug", "Original 2-prong AC cord. The sheet prints no line voltage. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("fuse", "F1", 250, 840, 0, "?", "Mains fuse. The sheet draws only a circle with a wavy line in this lead, with no name or value: read as a fuse."),
  c("switch", "S1", 370, 840, 0, "On-off", "Power switch."),
  c("xfmr", "T1", 560, 900, 0, "Power", "Power transformer: primary, rectifier winding, HV secondary with grounded center tap, heater winding with grounded center tap. The sheet gives no voltages, part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["F1", "F2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 660, 890, 270),
  gnd("GHC", 660, 960, 270),
  c("block", "HT", 820, 980, 0, "V1–V5 heaters", "Heaters of V1 to V5: the sheet says \"To all heaters\" and prints no voltage. These tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V6", 790, 890, 270, "5Y3", "Full-wave rectifier; B+ is taken from its filament.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  jn("JR0", 910, 820),
  jn("JF1", 1050, 820),
  c("ecap", "C8", 1050, 890, 90, "40µF", "First filter cap, ahead of the field coil. The sheet prints just \"40\"."),
  gnd("GC8", 1050, 940),
  c("choke", "L1", 1260, 820, 0, "Spk field", "The speaker's field coil, used as the filter choke. The sheet gives no resistance."),
  jn("JF2", 1510, 820),
  c("ecap", "C9", 1510, 890, 90, "10µF", "Second filter cap: it feeds the whole amp. The sheet prints just \"10\"; the digits are a little blurred."),
  gnd("GC9", 1510, 940),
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
  // Inputs 1 and 2
  ...run("J1.T", [180, 60], "JI1"),
  ...run("J2.T", [180, 190], "JI1"),
  ...run("J1.S", "GJ1"),
  ...run("J2.S", "GJ2"),
  ...run("JI1", [780, 120], "JG1"),
  // Input 3
  ...run("J3.T", "JI3", "V1.G"),
  ...run("J3.S", "GJ3"),
  ...run("JI3", "R1", "GR1"),
  ...run("V1.K", "JK1", "R2", "GR2"),
  ...run("JK1", [400, 420], "C1", "GC1"),
  ...run("V1.P", [330, 290], "JP1", "C2", [620, 290], "VR1.cw"),
  ...run("JP1", "R3", "JB3"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR1.w", "R4", "JG2"),
  // Second stage
  ...run("JG1", "JG2", "R5", "GR5"),
  ...run("JG1", "V2.G"),
  ...run("V2.K", "JK2", "R6", "GR6"),
  ...run("JK2", [970, 360], "C3", "GC3"),
  ...run("V2.P", [900, 220], [1050, 220], "JP2", "R7", "JB2"),
  ...run("JP2", "C4", "JG3", "V3.G"),
  // Phase inverter
  ...run("JG3", "R8", [1200, 460], "JT"),
  ...run("V3.K", "R9", "JT", "R10", "GR10"),
  ...run("V3.P", [1310, 200], "JP3", "JP4", "C5", "JG4", "V4.G1"),
  ...run("JP3", "R11", [1430, 320], "JR12"),
  ...run("JP4", "R12", "JR12", "JB1"),
  ...run("JT", "C6", "JG5", "V5.G1"),
  // Power stage
  ...run("JG4", "R13", "JGC", "R14", "JG5"),
  ...run("JGC", [1660, 330], "GGC"),
  ...run("JGC", "R15", "JKK"),
  ...run("V4.K", "JKK", "V5.K"),
  ...run("V4.G2", [2010, 190], "JSC", "JS5", [2010, 640], "JB1"),
  ...run("V5.G2", "JS5"),
  ...run("JSC", "T2.CT"),
  ...run("V4.P", [1900, 100], [2070, 100], [2070, 310], "T2.P1"),
  ...run("V5.P", [1900, 560], [2070, 560], [2070, 350], "T2.P2"),
  ...run("T2.S1", [2250, 320], [2250, 310], "SPK.+"),
  ...run("T2.S2", [2250, 340], [2250, 350], "SPK.-"),
  // B+ line
  ...run("JB3", "R16", "JB2", "JB1"),
  ...run("JB3", "C7", "GC7"),
  // Mains and power transformer
  ...run("AC.L", [180, 890], [180, 840], "F1", "S1", [450, 840], [450, 890], "T1.P1"),
  ...run("AC.N", [180, 910], [180, 970], [450, 970], [450, 910], "T1.P2"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.HCT", "GHC"),
  ...run("T1.H1", [710, 940], [710, 970], "HT.a"),
  ...run("T1.H2", [690, 980], [690, 990], "HT.b"),
  // Rectifier and filters
  ...run("T1.HV1", "V6.P2"),
  ...run("T1.HV2", "V6.P1"),
  ...run("T1.F1", "JR0", [910, 900], "V6.F1"),
  ...run("T1.F2", [870, 840], [870, 880], "V6.F2"),
  ...run("JR0", "JF1", "L1", "JF2", "JB1"),
  ...run("JF1", "C8", "GC8"),
  ...run("JF2", "C9", "GC9"),
];

const schematic: Schematic = {
  title: "Gibson EH-125",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1680, y: 760, width: 560, text: "The sheet numbers no parts and prints no voltages or pin numbers: the part numbers are ours, and the pins are the tubes' standard ones." },
    { id: "a2", x: 1680, y: 840, width: 560, text: "The sheet writes thousands as \"M\" (500M = 500K)." },
    { id: "a3", x: 1680, y: 900, width: 560, text: "Heaters (pins not on the sheet): 6SQ7 pins 7 and 8; 6J5 and 6V6GT pins 2 and 7." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-eh-125",
  name: "EH-125",
  maker: "Gibson",
  family: "EH",
  code: "EH-125",
  years: "Early 1940s",
  era: "40s EH series",
  summary:
    "A simple Gibson amp from the line sold with its electric Hawaiian guitars. Two inputs go straight to the second stage; the third has an extra 6SQ7 stage and the amp's only control, a volume. A 6J5 splits the phase for two cathode-biased 6V6GTs, with no negative feedback. The speaker's field coil is the filter choke.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page schematic, clear but untitled except for a handwritten \"EH-125\", with no date: the years are ours. Check first: the power tubes' cathode resistor R15, printed \"200M\" and shown as 200Ω, because the sheet's usual reading of M (thousands) would cut the tubes off. The sheet has no dots at wire crossings: the supply from the field coil is read as joined to the long B+ line where they cross, since nothing else feeds it. The circle in the mains lead is read as a fuse. C9's \"10\" is a little blurred. Capacitor values are read as µF, and the electrolytics' polarity isn't marked. The sheet gives no voltages, pin numbers (the standard ones are used), transformer, field coil or speaker details. There is no layout, only a tube placement sketch.",
  sources: [{ file: "Amps1/Gibson/EH/EH-125.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 10W (not on the sheet)",
    preamp: "2 × 6SQ7, 6J5 (phase inverter)",
    powerTubes: "2 × 6V6GT (push-pull, cathode biased)",
    rectifier: "5Y3",
    bias: "cathode",
    controls: "Volume (input 3 only). Power switch",
    speaker: "Field coil (size and impedance not on the sheet)",
    difficulty: 2,
    buildHours: "12–20",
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
        title: "Use 200Ω for the output cathode resistor",
        body: "The sheet prints 200M for R15, but it has to be 200Ω. Use a 5W or bigger one.",
      },
      {
        title: "Field coil or a substitute",
        body: "The speaker's field is in series with B+, so the amp has no plate voltage unless it is connected. With a permanent-magnet speaker, fit a choke plus a power resistor in its place; the sheet doesn't give the field's resistance, so start high and lower it until the voltages suit the tubes.",
        warning: "The field coil's leads carry the full supply voltage to the speaker. Insulate them well, and never unplug the speaker with the amp on.",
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
      body: "Fit a permanent-magnet speaker matched to the output transformer, and put a choke plus a power resistor in place of the field coil. The sheet doesn't give the field's resistance, so choose the resistor by the voltages you measure.",
    },
    {
      title: "Bypass the output cathodes",
      body: "R15 has no bypass cap. Add 25µF / 50V across it for more output-stage gain and a firmer low end when the amp is pushed.",
      patch: {
        addParts: [p("ecap", "mod-k-C", 1800, 400, 0, { mirror: true, ref: "C10", value: "25µF", rating: "50V", role: "Added cathode bypass for V4 and V5." })],
        addWires: [
          { id: "mod-k-w1", a: "JGC.j", b: "mod-k-C.-", via: [[1740, 330], [1740, 400]] },
          { id: "mod-k-w2", a: "mod-k-C.+", b: "JKK.j", via: [[1860, 400], [1860, 330]] },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 6,
    knobs: 1,
    extra: [
      { item: "Input jacks", qty: 3 },
      { item: "Power switch (SPST)", qty: 1 },
      { item: "5-pin speaker plug and socket", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
