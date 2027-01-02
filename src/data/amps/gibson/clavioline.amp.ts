/**
 * Gibson Clavioline amplifier: transcribed from the one-page schematic Amps1/Gibson/Guitar/Clavioline.pdf.
 *
 * The Clavioline is an early keyboard synthesizer; the sheet covers only its amplifier, which also powers
 * the keyboard unit. Part numbers are the sheet's own (its tubes start at V5: V1 to V4 are in the keyboard).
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

const power = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } };

const parts: Part[] = [
  /* ---- Driver ---- */
  jn("JG5", 90, 300),
  c("resistor", "R1", 90, 430, 90, "1 MEG", "V5 grid-leak resistor."),
  gnd("GR1", 90, 480),
  c("triode", "V5", 270, 300, 0, "6J5", "Driver: the amp's only voltage gain stage. Its grid takes the signal from the keyboard unit.", { pinNums: { P: "3", G: "5", K: "8" } }),
  jn("JK5", 270, 370),
  c("ecap", "C1", 180, 430, 90, "20µF", "V5 cathode bypass cap.", { rating: "25V" }),
  gnd("GC1", 180, 480),
  c("resistor", "R2", 270, 430, 90, "8.2K", "V5 cathode bias resistor."),
  gnd("GR2", 270, 480),
  c("resistor", "R3", 270, 100, 90, "270K", "V5 plate load."),
  jn("JP5", 270, 210),
  jn("JC2", 370, 210),
  jn("JC4", 370, 310),
  c("capacitor", "C2", 370, 430, 90, ".002µF", "From V5's plate to ground: rolls off the highs.", { rating: "600V" }),
  gnd("GC2", 370, 480),
  c("capacitor", "C3", 450, 210, 0, "50pF", "Feedback from the power tubes' plates to V5's plate, at high frequencies only. Printed 50 MMF.", { rating: "500V" }),
  c("capacitor", "C4", 440, 310, 0, ".1µF", "Coupling cap to the power tubes.", { rating: "400V" }),

  /* ---- Power stage ---- */
  jn("JG6", 520, 310),
  c("resistor", "R6", 520, 430, 90, "470K", "Grid-leak resistor for both power tubes."),
  gnd("GR6", 520, 480),
  c("pentode", "V6", 620, 310, 0, "6V6G/GT", "First of two power tubes wired in parallel (single-ended), each with its own cathode resistor.", power),
  jn("JK6", 620, 370),
  c("resistor", "R4", 620, 430, 90, "620", "V6 cathode bias resistor."),
  gnd("GR4", 620, 480),
  c("ecap", "C5", 700, 430, 90, "50µF", "V6 cathode bypass cap.", { rating: "50V" }),
  gnd("GC5", 700, 480),
  jn("JP6", 620, 210),
  c("resistor", "R10", 800, 250, 0, "1K", "Grid stopper for V7: keeps the paralleled tubes from oscillating."),
  c("pentode", "V7", 960, 310, 0, "6V6G/GT", "Second of two power tubes wired in parallel (single-ended).", power),
  jn("JK7", 960, 370),
  c("resistor", "R5", 960, 430, 90, "620", "V7 cathode bias resistor."),
  gnd("GR5", 960, 480),
  c("ecap", "C6", 1040, 430, 90, "50µF", "V7 cathode bypass cap.", { rating: "50V" }),
  gnd("GC6", 1040, 480),
  jn("JP7", 960, 210),
  jn("JS6", 720, 0),
  jn("JR9", 820, 0),
  c("resistor", "R9", 820, 50, 90, "4.7K", "With C7, a fixed top cut across the output transformer's primary."),
  c("capacitor", "C7", 820, 150, 90, ".003µF", "With R9, a fixed top cut across the output transformer's primary.", { rating: "600V" }),
  jn("JC7", 820, 210),
  jn("JS7", 1040, 0),
  jn("JT2", 1080, 0),
  c("xfmr", "T2", 1180, 110, 0, "X-3740", "Single-ended output transformer, part no. X-3740. The sheet gives no impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("speaker", "SPK", 1310, 110, 0, "Speaker", "The sheet gives no size or impedance and grounds neither side."),

  /* ---- Regulated supply for the keyboard unit ---- */
  jn("JR7", 1420, 0),
  c("resistor", "R7", 1420, 180, 90, "8.2K", "Dropping resistor to the keyboard unit's supply."),
  jn("JC10", 1420, 250),
  c("ecap", "C10", 1340, 320, 90, "35µF", "Filter cap for the keyboard unit's supply.", { rating: "350V" }),
  gnd("GC10", 1340, 370),
  c("resistor", "R11", 1420, 340, 90, "4.7K", "Series resistor for the regulator tube V9."),
  jn("JV9", 1420, 440),
  c("block", "V9", 1230, 450, 0, "OA2", "Gas regulator tube: holds the keyboard unit's supply at a steady 150V, so the notes stay in tune.", { blockPins: [{ name: "A", side: "R", label: "anode" }, { name: "K", side: "R", label: "cathode" }] }),
  gnd("GV9", 1340, 500),

  /* ---- Connector to the keyboard unit ---- */
  c("block", "X1", 1570, 570, 0, "To keyboard", "Six-pin connector to the Clavioline's keyboard unit. The sheet doesn't number or name its pins: the names are ours, from where the wires go.", {
    blockPins: [
      { name: "REG", side: "L", label: "B+" },
      { name: "SIG", side: "L", label: "signal" },
      { name: "GND", side: "L", label: "ground" },
      { name: "NEG", side: "R", label: "R8" },
      { name: "H1", side: "R", label: "heater" },
      { name: "H2", side: "R", label: "heater" },
    ],
  }),
  gnd("GX1", 1480, 620),
  gnd("GX2", 1660, 620),

  /* ---- Power supply ---- */
  jn("JC8", 1510, 0),
  c("ecap", "C8", 1510, 140, 90, "20µF", "Filter cap after the choke, from B+ to ground.", { rating: "450V" }),
  gnd("GC8", 1510, 190),
  jn("JC9", 1600, 0),
  c("ecap", "C9", 1600, 140, 90, "20µF", "First filter cap, straight across the rectifier's output: its minus side goes to the center tap, not to ground.", { rating: "450V" }),
  jn("JCT", 1600, 270),
  c("choke", "L1", 1600, 360, 90, "GA-10-C", "Filter choke in the negative side of the supply, between the HV center tap and ground. Part no. GA-10-C."),
  gnd("GL1", 1600, 410),
  jn("JR8", 1690, 270),
  c("resistor", "R8", 1690, 360, 90, "2.2 MEG", "From the center tap, which sits below ground, to the keyboard unit."),
  jn("JR", 1750, 110),
  c("rectifier", "V8", 1820, 180, 90, "5Y3G/GT", "Full-wave rectifier; B+ is taken from its filament. The list appears to print \"5V3G/GT\".", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  c("xfmr", "T1", 2030, 180, 0, "GA-40-P", "Power transformer, part no. GA-40-P. Its core or shield is drawn grounded. The sheet gives no voltages or lead colors.", { windings: [{ side: "L", pins: ["F1", "F2"], label: "Rect." }, { side: "L", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "L", pins: ["H1", "H2"], label: "Heaters" }, { side: "R", pins: ["P1", "P2"], label: "Primary" }] }),
  gnd("GH", 1960, 320),
  jn("JH", 1910, 430),
  c("lamp", "P1", 1910, 500, 90, "#44 or #47", "Pilot lamp."),
  gnd("GP1", 1910, 550),
  c("block", "HT", 2060, 430, 0, "V5–V7 heaters", "Heaters of V5, V6 and V7, drawn as an arrow. Their other side is grounded. The sheet prints no voltage; these tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }] }),
  c("fuse", "F1", 2180, 110, 0, "2A", "Mains fuse, type 3AG."),
  c("switch", "S1", 2180, 250, 0, "On-off", "Power switch."),
  c("block", "AC", 2350, 180, 0, "AC line", "Mains, drawn as two arrows. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "L", label: "" }, { name: "N", side: "L", label: "" }] }),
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
  // Driver
  ...run("X1.SIG", [1450, 570], [1450, 680], [30, 680], [30, 300], "JG5", "V5.G"),
  ...run("JG5", "R1", "GR1"),
  ...run("V5.K", "JK5", "R2", "GR2"),
  ...run("JK5", [180, 370], "C1", "GC1"),
  ...run("JS6", [270, 0], "R3", "JP5", "V5.P"),
  ...run("JP5", "JC2", "C3", "JP6"),
  ...run("JC2", "JC4", "C2", "GC2"),
  ...run("JC4", "C4", "JG6", "V6.G1"),
  // Power stage
  ...run("JG6", "R6", "GR6"),
  ...run("V6.K", "JK6", "R4", "GR4"),
  ...run("JK6", [700, 370], "C5", "GC5"),
  ...run("V6.P", "JP6", "JC7", "JP7", [1080, 210], [1080, 120], "T2.P2"),
  ...run("JG6", [520, 250], "R10", [880, 250], [880, 310], "V7.G1"),
  ...run("V7.K", "JK7", "R5", "GR5"),
  ...run("JK7", [1040, 370], "C6", "GC6"),
  ...run("V7.P", "JP7"),
  ...run("V6.G2", [720, 300], "JS6", "JR9", "JS7", "JT2", "JR7", "JC8", "JC9", [1750, 0], "JR"),
  ...run("V7.G2", [1040, 300], "JS7"),
  ...run("JR9", "R9", "C7", "JC7"),
  ...run("JT2", [1080, 100], "T2.P1"),
  ...run("T2.S1", [1260, 100], [1260, 90], "SPK.+"),
  ...run("T2.S2", [1260, 120], [1260, 130], "SPK.-"),
  // Regulated supply and keyboard connector
  ...run("JR7", "R7", "JC10", "R11", "JV9", [1420, 550], "X1.REG"),
  ...run("JC10", [1340, 250], "C10", "GC10"),
  ...run("JV9", "V9.A"),
  ...run("V9.K", [1340, 460], "GV9"),
  ...run("X1.GND", "GX1"),
  ...run("X1.H2", [1660, 590], "GX2"),
  ...run("JH", [1740, 430], [1740, 570], "X1.H1"),
  // Power supply
  ...run("JC8", "C8", "GC8"),
  ...run("JC9", "C9", "JCT", "L1", "GL1"),
  ...run("T1.HVCT", [1930, 180], [1930, 270], "JR8", "JCT"),
  ...run("JR8", "R8", [1690, 550], "X1.NEG"),
  ...run("T1.F1", "JR", [1750, 190], "V8.F2"),
  ...run("T1.F2", [1770, 130], [1770, 170], "V8.F1"),
  ...run("T1.HV1", "V8.P1"),
  ...run("T1.HV2", "V8.P2"),
  ...run("T1.H1", [1910, 230], "JH", "P1", "GP1"),
  ...run("T1.H2", [1960, 250], "GH"),
  ...run("JH", "HT.a"),
  ...run("T1.P1", [2110, 170], [2110, 110], "F1", [2250, 110], [2250, 170], "AC.L"),
  ...run("T1.P2", [2110, 190], [2110, 250], "S1", [2250, 250], [2250, 190], "AC.N"),
];

const schematic: Schematic = {
  title: "Gibson Clavioline amplifier",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 90, y: 760, width: 560, text: "This is only the amplifier and power supply. Tubes V1 to V4, and all the controls, are in the keyboard unit, which plugs into X1 and isn't on the sheet." },
    { id: "a2", x: 800, y: 760, width: 560, text: "The sheet prints no voltages or pin numbers: the pins are the tubes' standard ones. Heaters: 6J5 and 6V6 pins 2 and 7." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-clavioline",
  name: "Clavioline Amplifier",
  maker: "Gibson",
  family: "Clavioline",
  code: "Clavioline",
  years: "1950s",
  era: "50s",
  summary:
    "The amplifier half of Gibson's Clavioline, an early keyboard synthesizer. A 6J5 drives two 6V6s in parallel, single-ended, with the choke in the negative side of the supply. It also powers the keyboard unit, through an OA2 that regulates its B+ at 150V. There are no controls here: volume and tone are in the keyboard.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page schematic titled \"Gibson Clavioline amplifier\", with its own part numbers and parts list but no date: the years are ours. It covers only the amplifier; the keyboard unit (V1 to V4) is not on it. Check first: V8, which the list appears to print as \"5V3G/GT\", taken as 5Y3G/GT; and V9's drawing, which doesn't say which electrode is which (the side toward R11 must be the anode). The connector's pin names are ours. The sheet doesn't mark the electrolytics' polarity: C9's minus side goes to the center tap. It gives no voltages, pin numbers (the standard ones are used), transformer impedances or speaker details. There is no layout.",
  sources: [{ file: "Amps1/Gibson/Guitar/Clavioline.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 8W (not on the sheet)",
    preamp: "6J5 (driver); OA2 regulator for the keyboard unit",
    powerTubes: "2 × 6V6G/GT (parallel, single-ended, cathode biased)",
    rectifier: "5Y3G/GT",
    bias: "cathode",
    controls: "Power switch only (the rest are on the keyboard unit)",
    speaker: "Size and impedance not on the sheet",
    difficulty: 2,
    buildHours: "10–16",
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
        title: "Mind the floating filter cap",
        body: "The choke L1 is in the negative side of the supply, so the HV center tap and C9's minus side sit below ground. Insulate C9's can from the chassis and don't return it to ground: that would short out the choke.",
        warning: "C9 can hold its full charge with neither lead at ground. Discharge it lead to lead, and check it with a meter between its own two leads.",
      },
      {
        title: "Use it without the keyboard",
        body: "As drawn, the signal comes in on the connector X1. To play through the amp, wire a jack from X1's signal pin to ground. With only one gain stage and no volume control, it needs a preamp ahead of it.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 620,
    sharedCathodeResistor: false,
  }),
  mods: [
    {
      title: "Open up the top end",
      body: "Lift C2, which shunts V5's highs to ground, and the R9/C7 top cut across the output transformer, for a brighter amp. They were chosen for the Clavioline's buzzy keyboard tones, not for a guitar.",
      patch: { removeParts: ["C2", "GC2", "R9", "C7"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 4,
    knobs: 0,
    extra: [
      { item: "7-pin miniature socket (OA2)", qty: 1 },
      { item: "Six-pin connector (to the keyboard unit)", qty: 1 },
      { item: "Power switch (SPST)", qty: 1 },
      { item: "Pilot lamp holder", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
