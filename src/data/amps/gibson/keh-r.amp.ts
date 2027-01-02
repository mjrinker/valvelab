/**
 * Gibson KEH-R: transcribed from the one-page schematic Amps1/Gibson/Guitar/KEH-R.pdf.
 *
 * The sheet numbers no parts: every reference designator is ours.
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
const power = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } };
const powerRole = "One of two push-pull power tubes, cathode biased. Its screen runs at the full plate supply voltage.";

const parts: Part[] = [
  /* ---- Inputs and first stage ---- */
  c("jack", "J1", 70, 80, 0, "Input 1", "Input that skips the first tube and has no volume control."),
  gnd("GJ1", 100, 130),
  c("resistor", "R1", 220, 80, 0, "100K", "In series with input 1."),
  c("resistor", "R2", 480, 80, 0, "500K", "Input 1 mixing resistor."),
  c("jack", "J2", 70, 330, 0, "Input 2", "Input with the extra gain stage and the volume control."),
  gnd("GJ2", 100, 390),
  jn("JG1", 180, 330),
  c("resistor", "R3", 180, 400, 90, "2 MEG", "V1 grid-leak resistor."),
  gnd("GR3", 180, 450),
  c("triode", "V1", 290, 330, 0, "6SQ7", "First gain stage, for input 2 only. The tube's two diodes aren't drawn on the sheet.", { pinNums: { P: "6", G: "2", K: "3" } }),
  jn("JK1", 290, 400),
  c("resistor", "R4", 290, 460, 90, "3K", "V1 cathode bias resistor."),
  gnd("GR4", 290, 510),
  c("ecap", "C1", 370, 460, 90, "20µF", "V1 cathode bypass cap. The sheet prints just \"20\"."),
  gnd("GC1", 370, 510),
  jn("JP1", 450, 250),
  c("resistor", "R5", 450, 320, 90, "100K", "V1 plate load."),
  c("capacitor", "C2", 520, 250, 0, ".01µF", "Coupling cap to the volume control."),
  c("pot", "VR1", 590, 310, 90, "500K", "Volume control, for input 2 only. The sheet doesn't name it."),
  gnd("GVR1", 590, 360),
  c("resistor", "R6", 680, 310, 0, "500K", "Input 2 mixing resistor."),
  jn("JM", 750, 310),

  /* ---- Second stage ---- */
  c("triode", "V2", 830, 310, 0, "6C5", "Second gain stage, shared by both inputs.", { pinNums: { P: "3", G: "5", K: "8" } }),
  jn("JK2", 830, 400),
  c("resistor", "R7", 830, 460, 90, "3K", "V2 cathode bias resistor."),
  gnd("GR7", 830, 510),
  c("ecap", "C3", 910, 460, 90, "20µF", "V2 cathode bypass cap. The sheet prints just \"20\"."),
  gnd("GC3", 910, 510),
  jn("JP2", 990, 200),
  c("resistor", "R8", 990, 320, 90, "100K", "V2 plate load."),
  c("capacitor", "C4", 1060, 200, 0, ".1µF", "Coupling cap to the phase inverter."),

  /* ---- Phase inverter ---- */
  jn("JG3", 1130, 200),
  c("resistor", "R9", 1130, 270, 90, "500K", "V3A grid-leak resistor."),
  gnd("GR9", 1130, 320),
  c("triode", "V3A", 1220, 200, 0, "6N7", "Phase inverter, first half: drives V4, and through the divider R13/R14 the other half. The two halves share one cathode.", { pinNums: { P: "6", G: "5", K: "8" } }),
  c("triode", "V3B", 1220, 440, 180, "6N7", "Phase inverter, second half (paraphase): makes the opposite signal for V5.", { pinNums: { P: "3", G: "4", K: "8" } }),
  jn("JK3", 1220, 320),
  c("resistor", "R10", 1290, 320, 0, "1000", "V3 cathode bias resistor, shared by both halves. It has no bypass cap."),
  gnd("GR10", 1340, 320, 270),
  jn("JPA", 1300, 120),
  jn("JPA2", 1400, 120),
  c("resistor", "R11", 1400, 200, 90, "100K", "V3A plate load."),
  jn("JPM", 1400, 380),
  c("resistor", "R12", 1400, 500, 90, "100K", "V3B plate load."),
  jn("JPB", 1400, 560),
  c("capacitor", "C5", 1490, 120, 0, ".05µF", "Coupling cap to V4."),
  c("capacitor", "C6", 1520, 560, 0, ".05µF", "Coupling cap to V5."),

  /* ---- Power stage ---- */
  jn("JG4", 1600, 120),
  c("resistor", "R13", 1600, 190, 90, "237.5K", "Top of V4's grid leak. With R14 it is a 20:1 divider that feeds V3B. Printed 237,500."),
  jn("JTAP", 1600, 250),
  c("resistor", "R14", 1600, 310, 90, "12.5K", "Bottom of V4's grid leak: V3B's grid takes its signal from the top of it. Printed 12,500."),
  jn("JGC", 1600, 380),
  gnd("GGC", 1570, 380, 90),
  c("resistor", "R15", 1600, 470, 90, "250K", "V5 grid-leak resistor."),
  jn("JG5", 1600, 560),
  c("resistor", "R16", 1520, 40, 0, "500K", "Local negative feedback from V4's plate to V3A's plate."),
  c("resistor", "R17", 1600, 640, 0, "500K", "Local negative feedback from V5's plate to V3B's plate."),
  c("resistor", "R18", 1690, 380, 0, "200", "Cathode bias resistor shared by V4 and V5, with no bypass cap. The sheet prints \"200 M\", which would be 200K and can't be right."),
  jn("JKK", 1770, 380),
  c("pentode", "V4", 1770, 120, 0, "6V6GT", powerRole, power),
  c("pentode", "V5", 1770, 560, 180, "6V6GT", powerRole, { ...flip, ...power }),
  jn("JP4", 1770, 40),
  jn("JP5", 1770, 640),
  jn("JSC", 1880, 380),
  jn("JS5", 1880, 570),
  c("xfmr", "T1", 2030, 380, 0, "DD31", "Output transformer, part no. DD31. The sheet gives no impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("speaker", "SPK", 2190, 380, 0, "Field coil", "Field-coil speaker. Its field L1 is the filter choke. The sheet gives no size or impedance and grounds neither side."),

  /* ---- B+ line ---- */
  jn("JN1", 720, 700),
  c("ecap", "C7", 720, 760, 90, "10µF", "Filter cap for V1 and V2. The sheet prints just \"10\"."),
  gnd("GC7", 720, 810),
  jn("JN2", 990, 700),
  c("resistor", "R19", 1220, 700, 0, "250K", "Dropping resistor to the V1 and V2 supply."),
  jn("JN3", 1460, 700),

  /* ---- Mains, power transformer, rectifier and filter ---- */
  c("block", "AC", 70, 960, 0, "AC plug", "Original 2-prong cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("switch", "S1", 280, 900, 0, "On-off", "Power switch. The sheet shows no fuse: add one in any build."),
  c("xfmr", "T2", 560, 960, 0, "EG51", "Power transformer, part no. EG51: primary, rectifier winding, HV secondary with grounded center tap, heater winding with grounded center tap. The sheet gives no voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["F1", "F2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 660, 950, 270),
  gnd("GHC", 660, 1020, 270),
  c("rectifier", "V6", 790, 950, 270, "5Y3", "Full-wave rectifier; B+ is taken from its filament.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  c("block", "HT", 830, 1040, 0, "V1–V5 heaters", "Heaters of V1 to V5, marked \"to all heaters\". The sheet prints no voltage; these tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  jn("JR", 910, 880),
  jn("JF1", 1000, 880),
  c("ecap", "C8", 1000, 950, 90, "40µF", "First filter cap, ahead of the field coil. The sheet prints just \"40\"."),
  gnd("GC8", 1000, 1000),
  c("choke", "L1", 1090, 880, 0, "Field", "The speaker's field coil (\"Spk field\"), used as the filter choke. The sheet gives no resistance."),
  jn("JF2", 1190, 880),
  c("resistor", "R20", 1190, 950, 90, "20K", "Bleeder across the supply after the field coil."),
  gnd("GR20", 1190, 1000),
  jn("JF3", 1300, 880),
  c("ecap", "C9", 1300, 950, 90, "10µF", "Filter cap for the output plates and screens. The sheet prints just \"10\"."),
  gnd("GC9", 1300, 1000),
  c("resistor", "R21", 1380, 880, 0, "10K", "Dropping resistor to the phase inverter's supply."),
  jn("JF4", 1460, 880),
  c("ecap", "C10", 1460, 950, 90, "10µF", "Filter cap for the phase inverter's supply. The sheet prints just \"10\"."),
  gnd("GC10", 1460, 1000),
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
  ...run("J1.T", "R1", "R2", [750, 80], "JM", "V2.G"),
  ...run("J1.S", "GJ1"),
  ...run("J2.T", "JG1", "V1.G"),
  ...run("J2.S", "GJ2"),
  ...run("JG1", "R3", "GR3"),
  ...run("V1.K", "JK1", "R4", "GR4"),
  ...run("JK1", [370, 400], "C1", "GC1"),
  ...run("V1.P", [290, 250], "JP1", "C2", [590, 250], "VR1.cw"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR1.w", "R6", "JM"),
  ...run("JP1", "R5", [450, 700], "JN1"),
  // Second stage
  ...run("V2.K", "JK2", "R7", "GR7"),
  ...run("JK2", [910, 400], "C3", "GC3"),
  ...run("V2.P", [830, 200], "JP2", "C4", "JG3", "V3A.G"),
  ...run("JP2", "R8", "JN2"),
  // Phase inverter
  ...run("JG3", "R9", "GR9"),
  ...run("V3A.K", "JK3", "V3B.K"),
  ...run("JK3", "R10", "GR10"),
  ...run("V3A.P", [1220, 120], "JPA", "JPA2", "C5", "JG4", "V4.G1"),
  ...run("JPA2", "R11", "JPM", "R12", "JPB"),
  ...run("JPM", [1460, 380], "JN3"),
  ...run("V3B.P", [1220, 560], "JPB", "C6", "JG5", "V5.G1"),
  ...run("V3B.G", [1520, 440], [1520, 250], "JTAP"),
  // Power stage
  ...run("JG4", "R13", "JTAP", "R14", "JGC", "R15", "JG5"),
  ...run("JGC", "GGC"),
  ...run("JGC", "R18", "JKK"),
  ...run("V4.K", "JKK", "V5.K"),
  ...run("JPA", [1300, 40], "R16", "JP4"),
  ...run("JPB", [1400, 640], "R17", "JP5"),
  ...run("V4.P", "JP4", [1940, 40], [1940, 360], "T1.P1"),
  ...run("V5.P", "JP5", [1940, 640], [1940, 400], "T1.P2"),
  ...run("V4.G2", [1880, 110], "JSC", "JS5", [1880, 800], [1300, 800], "JF3"),
  ...run("V5.G2", "JS5"),
  ...run("JSC", "T1.CT"),
  ...run("T1.S1", [2120, 370], [2120, 360], "SPK.+"),
  ...run("T1.S2", [2120, 390], [2120, 400], "SPK.-"),
  // B+ line
  ...run("JN1", "C7", "GC7"),
  ...run("JN1", "JN2", "R19", "JN3", "JF4"),
  // Mains, power transformer, rectifier and filter
  ...run("AC.L", [170, 950], [170, 900], "S1", [430, 900], [430, 950], "T2.P1"),
  ...run("AC.N", [170, 970], [170, 1020], [430, 1020], [430, 970], "T2.P2"),
  ...run("T2.HVCT", "GCT"),
  ...run("T2.HCT", "GHC"),
  ...run("T2.H1", [720, 1000], [720, 1030], "HT.a"),
  ...run("T2.H2", [700, 1040], [700, 1050], "HT.b"),
  ...run("T2.HV1", "V6.P2"),
  ...run("T2.HV2", "V6.P1"),
  ...run("T2.F1", "JR", [910, 960], "V6.F1"),
  ...run("T2.F2", [870, 900], [870, 940], "V6.F2"),
  ...run("JR", "JF1", "C8", "GC8"),
  ...run("JF1", "L1", "JF2", "R20", "GR20"),
  ...run("JF2", "JF3", "C9", "GC9"),
  ...run("JF3", "R21", "JF4", "C10", "GC10"),
];

const schematic: Schematic = {
  title: "Gibson KEH-R",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1560, y: 860, width: 560, text: "The sheet numbers no parts and prints no voltages or pin numbers: the part numbers are ours, and the pins are the tubes' standard ones." },
    { id: "a2", x: 1560, y: 950, width: 560, text: "Heaters (pins not on the sheet): 6SQ7 pins 7 and 8; 6C5, 6N7 and 6V6GT pins 2 and 7." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-keh-r",
  name: "KEH-R",
  maker: "Gibson",
  family: "KEH",
  code: "KEH-R",
  years: "Early 1940s",
  era: "40s",
  summary:
    "An early Gibson amp with two very different inputs: one goes through a 6SQ7 gain stage and a volume control, the other straight to the shared 6C5. A 6N7 paraphase inverter drives two cathode-biased 6V6GTs, with local feedback from each power tube's plate. The speaker's field coil is the filter choke. Despite the name, it isn't the KEH's circuit.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a clear one-page schematic titled \"KEH-R\", with no date: the years are ours. The output cathode resistor R18 is printed \"200 M\" (200K on a sheet where M means thousand), which can't be right, so it is shown as 200Ω. \"100 M\" is printed twice beside input 1 but only one resistor is drawn there: a second part may have been left out. Check first: R13 and R14 (237,500 and 12,500). Capacitor values are read as µF, and the electrolytics' polarity isn't marked. The sheet shows no fuse. It gives no voltages, pin numbers (the standard ones are used), transformer impedances, field coil or speaker details. There is no layout, only a tube placement sketch.",
  sources: [{ file: "Amps1/Gibson/Guitar/KEH-R.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 10W (not on the sheet)",
    preamp: "6SQ7, 6C5, 6N7 (phase inverter)",
    powerTubes: "2 × 6V6GT (push-pull, cathode biased)",
    rectifier: "5Y3",
    bias: "cathode",
    controls: "Volume (input 2 only). Power switch",
    speaker: "Field coil (size and impedance not on the sheet)",
    difficulty: 2,
    buildHours: "12–18",
    approxCost: "$400–650",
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
        title: "Add a fuse",
        body: "The sheet shows no mains fuse: fit one in the line lead, ahead of the switch.",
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
      title: "Remove the local feedback",
      body: "Lift R16 and R17 to take away the feedback around the power tubes: more gain, and a looser, earlier breakup. Lift both, or the two sides won't match.",
      patch: { removeParts: ["R16", "R17"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 6,
    knobs: 1,
    extra: [
      { item: "Input jacks", qty: 2 },
      { item: "Power switch (SPST)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
