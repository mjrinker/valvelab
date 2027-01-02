/**
 * Gibson KEH: transcribed from the one-page schematic Amps1/Gibson/Guitar/KEH.pdf.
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
  /* ---- Inputs ---- */
  c("jack", "J1", 70, 140, 0, "Input 1", "Input with the volume control."),
  gnd("GJ1", 100, 190),
  c("pot", "VR1", 220, 200, 90, "500K", "Volume control, for input 1 only. The sheet doesn't name it."),
  gnd("GVR1", 220, 250),
  c("resistor", "R1", 330, 260, 90, "100K", "Input 1 mixing resistor."),
  jn("JM", 330, 320),
  c("jack", "J2", 70, 460, 0, "Input 2", "Input with no volume control."),
  gnd("GJ2", 100, 510),
  c("resistor", "R2", 330, 390, 90, "100K", "Input 2 mixing resistor."),
  c("capacitor", "C1", 410, 320, 0, ".01µF", "Input coupling cap: keeps V1's grid bias off the inputs."),

  /* ---- First stage ---- */
  jn("JG1", 490, 320),
  c("resistor", "R3", 490, 390, 90, "10 MEG", "V1 grid leak. It is so large that the grid biases itself."),
  gnd("GR3", 490, 440),
  c("pentode", "V1", 620, 320, 0, "6SJ7", "Pentode gain stage with a grounded cathode. Its suppressor (pin 3) is joined to the cathode, as the sheet shows.", { pinNums: { P: "8", G1: "4", G2: "6", K: "5" } }),
  gnd("GV1", 620, 390),
  jn("JS1", 710, 310),
  c("capacitor", "C2", 710, 260, 90, "?", "V1 screen bypass. The sheet gives no value."),
  gnd("GC2", 710, 220, 180),
  c("resistor", "R4", 710, 370, 90, "10 MEG", "V1 screen resistor."),
  jn("JN1", 710, 430),
  c("ecap", "C3", 710, 490, 90, "10µF", "Filter cap on the B+ line, after the field coil. The sheet prints just \"10\"."),
  gnd("GC3", 710, 540),
  jn("JP1", 800, 170),
  c("resistor", "R5", 800, 260, 90, "500K", "V1 plate load."),
  jn("JN2", 800, 430),
  c("capacitor", "C4", 870, 170, 0, ".05µF", "Coupling cap to the phase inverter."),

  /* ---- Phase inverter ---- */
  jn("JG2", 950, 240),
  c("resistor", "R6", 950, 310, 90, "500K", "V2 grid leak, returned to the cathode divider for bias."),
  c("triode", "V2", 1070, 240, 0, "6J5", "Phase inverter (cathodyne): equal and opposite signals at its plate and cathode.", { pinNums: { P: "3", G: "5", K: "8" } }),
  c("resistor", "R7", 1070, 330, 90, "3500", "V2 cathode bias resistor."),
  jn("JT", 1070, 400),
  c("resistor", "R8", 1070, 460, 90, "100K", "V2 cathode load."),
  gnd("GR8", 1070, 510),
  jn("JP2", 1190, 170),
  c("resistor", "R9", 1190, 250, 90, "100K", "V2 plate load."),
  c("capacitor", "C5", 1300, 170, 0, ".05µF", "Coupling cap to V3."),
  c("capacitor", "C6", 1290, 400, 0, ".05µF", "Coupling cap to V4."),

  /* ---- Power stage ---- */
  jn("JG3", 1410, 170),
  c("resistor", "R10", 1410, 240, 90, "500K", "V3 grid-leak resistor."),
  jn("JGC", 1410, 320),
  gnd("GGC", 1380, 320, 90),
  c("resistor", "R11", 1410, 410, 90, "500K", "V4 grid-leak resistor."),
  jn("JG4", 1410, 490),
  c("resistor", "R12", 1500, 320, 0, "200", "Cathode bias resistor shared by V3 and V4. It has no bypass cap."),
  jn("JKK", 1600, 320),
  c("pentode", "V3", 1600, 170, 0, "6V6", powerRole, power),
  c("pentode", "V4", 1600, 490, 180, "6V6", powerRole, { ...flip, ...power }),
  jn("JSC", 1710, 320),
  jn("JS4", 1710, 500),
  c("xfmr", "T1", 1860, 320, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("speaker", "SPK", 2020, 320, 0, "Field coil", "Field-coil speaker. Its field L1 is the filter choke. The sheet gives no size or impedance and grounds neither side."),

  /* ---- B+ line and field coil ---- */
  jn("JB1", 1190, 640),
  jn("JB2", 1710, 640),
  c("choke", "L1", 1710, 720, 90, "Field", "The speaker's field coil, used as the filter choke. The sheet gives no resistance."),

  /* ---- Mains, power transformer and rectifier ---- */
  c("block", "AC", 690, 880, 0, "AC plug", "Original 2-prong cord, marked 117 A.C. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("switch", "S1", 900, 820, 0, "On-off", "Power switch. The sheet shows no fuse: add one in any build."),
  c("xfmr", "T2", 1180, 880, 0, "Power", "Power transformer: 117V primary, rectifier winding, HV secondary with grounded center tap, heater winding with grounded center tap. The sheet gives no secondary voltages, part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["F1", "F2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 1280, 870, 270),
  gnd("GHC", 1280, 940, 270),
  c("rectifier", "V5", 1410, 870, 270, "5Y3", "Full-wave rectifier; B+ is taken from its filament. The sheet doesn't name it: 5Y3 is our guess, from Gibson's similar EH-125 and KEH-R.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  jn("JR", 1530, 800),
  jn("JF", 1710, 800),
  c("ecap", "C7", 1710, 870, 90, "40µF", "First filter cap, ahead of the field coil. The sheet prints just \"40\"."),
  gnd("GC7", 1710, 920),
  c("block", "HT", 1450, 960, 0, "V1–V4 heaters", "Heaters of V1 to V4, drawn as two arrows. The sheet prints no voltage; these tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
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
  ...run("J1.T", [220, 140], "VR1.cw"),
  ...run("J1.S", "GJ1"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR1.w", [330, 200], "R1", "JM", "R2", [330, 460], "J2.T"),
  ...run("J2.S", "GJ2"),
  ...run("JM", "C1", "JG1", "V1.G1"),
  // First stage
  ...run("JG1", "R3", "GR3"),
  ...run("V1.K", "GV1"),
  ...run("V1.G2", "JS1", "R4", "JN1", "C3", "GC3"),
  ...run("JS1", "~C2", "GC2"),
  ...run("V1.P", [620, 170], "JP1", "C4", [950, 170], "JG2", "V2.G"),
  ...run("JP1", "R5", "JN2", [800, 640], "JB1"),
  ...run("JN1", "JN2"),
  // Phase inverter
  ...run("JG2", "R6", [950, 400], "JT"),
  ...run("V2.K", "R7", "JT", "R8", "GR8"),
  ...run("V2.P", [1070, 170], "JP2", "C5", "JG3", "V3.G1"),
  ...run("JP2", "R9", "JB1"),
  ...run("JT", "C6", [1350, 400], [1350, 490], "JG4", "V4.G1"),
  // Power stage
  ...run("JG3", "R10", "JGC", "R11", "JG4"),
  ...run("JGC", "GGC"),
  ...run("JGC", "R12", "JKK"),
  ...run("V3.K", "JKK", "V4.K"),
  ...run("V3.G2", [1710, 160], "JSC", "JS4", "JB2"),
  ...run("V4.G2", "JS4"),
  ...run("JSC", "T1.CT"),
  ...run("V3.P", [1600, 70], [1770, 70], [1770, 300], "T1.P1"),
  ...run("V4.P", [1600, 590], [1770, 590], [1770, 340], "T1.P2"),
  ...run("T1.S1", [1950, 310], [1950, 300], "SPK.+"),
  ...run("T1.S2", [1950, 330], [1950, 340], "SPK.-"),
  // B+ line
  ...run("JB1", "JB2", "L1", "JF"),
  // Mains, power transformer and rectifier
  ...run("AC.L", [790, 870], [790, 820], "S1", [1050, 820], [1050, 870], "T2.P1"),
  ...run("AC.N", [790, 890], [790, 940], [1050, 940], [1050, 890], "T2.P2"),
  ...run("T2.HVCT", "GCT"),
  ...run("T2.HCT", "GHC"),
  ...run("T2.H1", [1340, 920], [1340, 950], "HT.a"),
  ...run("T2.H2", [1320, 960], [1320, 970], "HT.b"),
  ...run("T2.HV1", "V5.P2"),
  ...run("T2.HV2", "V5.P1"),
  ...run("T2.F1", "JR", [1530, 880], "V5.F1"),
  ...run("T2.F2", [1490, 820], [1490, 860], "V5.F2"),
  ...run("JR", "JF", "C7", "GC7"),
];

const schematic: Schematic = {
  title: "Gibson KEH",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 80, y: 700, width: 480, text: "The sheet numbers no parts and prints no voltages or pin numbers: the part numbers are ours, and the pins are the tubes' standard ones." },
    { id: "a2", x: 80, y: 790, width: 480, text: "Heaters (pins not on the sheet): 6SJ7, 6J5 and 6V6 pins 2 and 7." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-keh",
  name: "KEH",
  maker: "Gibson",
  family: "KEH",
  code: "KEH",
  years: "Early 1940s",
  era: "40s",
  summary:
    "A very simple early Gibson amp: one 6SJ7 pentode gain stage, a 6J5 phase inverter and two cathode-biased 6V6s, with no negative feedback. Of its two inputs, only one has a volume control, and there are no other controls. The speaker's field coil is the filter choke.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a clear one-page schematic titled \"Gibson Model KEH\", with no date: the years are ours. C2, V1's screen bypass, has no value on the sheet and is shown as \"?\". The rectifier isn't named: 5Y3 is our guess, from the similar EH-125 and KEH-R. Check first: R3 and R4, which both read \"10meg\". Capacitor values are read as µF, and the electrolytics' polarity isn't marked. The sheet shows no fuse. It gives no voltages, pin numbers (the standard ones are used), transformer, field coil or speaker details. There is no layout.",
  sources: [{ file: "Amps1/Gibson/Guitar/KEH.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 10W (not on the sheet)",
    preamp: "6SJ7, 6J5 (phase inverter)",
    powerTubes: "2 × 6V6 (push-pull, cathode biased)",
    rectifier: "5Y3 (our guess: not named on the sheet)",
    bias: "cathode",
    controls: "Volume (input 1 only). Power switch",
    speaker: "Field coil (size and impedance not on the sheet)",
    difficulty: 2,
    buildHours: "10–16",
    approxCost: "$350–600",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3",
    bias: "cathode",
    powerTube: "6V6",
    powerTubeCount: 2,
    board: "tagstrip",
    extraSteps: [
      {
        title: "Add a fuse and choose C2",
        body: "The sheet shows no mains fuse: fit one in the line lead, ahead of the switch. It also gives no value for V1's screen bypass C2. With a 10 MEG screen resistor, .05µF to .1µF at 400V or more is a sensible choice.",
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
      body: "R12 has no bypass cap. Add 25µF / 50V across it for more output-stage gain and a firmer low end when the amp is pushed.",
      patch: {
        addParts: [p("ecap", "mod-k-C", 1500, 390, 0, { mirror: true, ref: "C8", value: "25µF", rating: "50V", role: "Added cathode bypass for V3 and V4." })],
        addWires: [
          { id: "mod-k-w1", a: "JGC.j", b: "mod-k-C.-", via: [[1450, 320], [1450, 390]] },
          { id: "mod-k-w2", a: "mod-k-C.+", b: "JKK.j", via: [[1560, 390], [1560, 320]] },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 5,
    knobs: 1,
    extra: [
      { item: "Input jacks", qty: 2 },
      { item: "Power switch (SPST)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
