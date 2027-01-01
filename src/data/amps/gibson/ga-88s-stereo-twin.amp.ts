/**
 * Gibson GA-88S Stereo Twin: transcribed from the one-page sheet Amps1/Gibson/GA/GA-88s Stereo Twin.pdf.
 * The page is only half of the schematic: the phase inverters, output stages and power supply. The preamp is not on it.
 * The sheet numbers the tubes and the function switch; every other reference designator is ours.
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
const flip = { mirror: true }; // with rot 180: upside down; with rot 270 on a pot: wiper left, hot lug on top
const v4 = { pinNums: { P: "7", G1: "2", G2: "9", K: "3" }, voltages: { P: "305V", G2: "312V", K: "10.6V" } };

interface Channel {
  n: number;
  y: number;
  /** First resistor and first cap; the rest follow in signal order */
  r0: number;
  c0: number;
  h: "A" | "B";
  pins: Record<string, string>;
  tubes: [string, string];
}
const ch1: Channel = { n: 1, y: 200, r0: 3, c0: 1, h: "A", pins: { P: "1", G: "2", K: "3" }, tubes: ["V4", "V5"] };
const ch2: Channel = { n: 2, y: 900, r0: 9, c0: 4, h: "B", pins: { P: "6", G: "7", K: "8" }, tubes: ["V6", "V7"] };

const channel = ({ n, y, r0, c0, h, pins, tubes }: Channel): Part[] => {
  const ch = `channel ${n}`;
  const id = (s: string) => `${s}_${n}`;
  const r = (i: number) => `R${r0 + i}`;
  const k = (i: number) => `C${c0 + i}`;
  const m = y + 130;
  return [
    p("block", `PRE${n}`, 110, y, 0, { ref: `PRE${n}`, value: `Channel ${n} preamp`, role: `The preamp of ${ch}. It is not on this sheet, which shows only the line coming in from it.`, blockPins: [{ name: "out", side: "R", label: " " }] }),
    jn(id("JA"), 260, y),
    c("capacitor", k(0), 590, y, 0, ".005", "Coupling cap to the phase inverter."),
    jn(id("JG"), 680, y),
    c("resistor", r(0), 680, y + 70, 90, "470K", "V3 grid leak, returned to the top of the 100K cathode load."),
    c("triode", `V3${h}`, 780, y, 0, "12AX7", `Phase inverter, ${ch} (split load, or cathodyne): equal and opposite signals from its plate and cathode.`, { pinNums: pins, voltages: { P: "220V", K: "58V" } }),
    c("resistor", r(1), 780, y + 80, 90, "2200Ω", "V3 bias resistor."),
    jn(id("JT"), 780, m),
    c("resistor", r(2), 780, y + 190, 90, "100K", "V3 cathode load, equal to the plate load."),
    gnd(id("GR2"), 780, y + 240),
    jn(id("JP"), 870, y - 70),
    c("resistor", r(3), 870, y - 120, 90, "100K", "V3 plate load."),
    nl(id("NP"), 870, y - 160, 270, "B"),
    c("capacitor", k(1), 970, y - 70, 0, ".022", `Coupling cap to ${tubes[0]}.`),
    c("capacitor", k(2), 970, y + 330, 0, ".022", `Coupling cap to ${tubes[1]}.`),
    jn(id("JX"), 1060, y - 70),
    jn(id("JY"), 1060, y + 330),
    c("resistor", r(4), 1060, y + 30, 90, "270K", `${tubes[0]} grid leak.`),
    jn(id("JMI"), 1060, m),
    gnd(id("GMI"), 1030, m, 90),
    c("resistor", r(5), 1060, y + 230, 90, "270K", `${tubes[1]} grid leak.`),
    c("pentode", tubes[0], 1290, y - 70, 0, "6BQ5", `One of two push-pull power tubes, ${ch}, cathode biased.`, v4),
    c("pentode", tubes[1], 1290, y + 330, 180, "6BQ5", `One of two push-pull power tubes, ${ch}, cathode biased.`, { ...flip, ...v4 }),
    jn(id("JK"), 1290, m),
    jn(id("JKb"), 1220, m),
    jn(id("JSC"), 1400, m),
    jn(id("JSD"), 1450, m),
    nl(id("NA"), 1450, m - 30, 270, "A"),
    c("xfmr", `T${n + 1}`, 1580, m, 0, "Output", `Output transformer, ${ch}. The sheet gives no part number, impedances or lead colors.`, { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
    jn(id("JSG"), 1680, m + 10),
    gnd(id("GSG"), 1680, m + 40),
    c("jacksw", `J${n}`, 1810, m - 10, 0, "Spkr.", `Speaker jack, ${ch}. With no plug in, it shorts the output, which protects the output transformer. The sheet shows no speaker.`, { ...flip, panel: "" }),
    gnd(id("GJ"), 1750, m - 30, 90),
  ];
};

const names = ["Off", "Standby", "Stereo", "Mono"];
const yt = 1600; // supply
const parts: Part[] = [
  ...channel(ch1),
  ...channel(ch2),

  /* ---- Function switch: signal sections ---- */
  jn("JB", 420, 320),
  jn("JB2", 420, 440),
  jn("JB3", 420, 460),
  c("resistor", "R1", 540, 400, 90, "220K", "Joins channel 1 to the middle of the function switch network."),
  jn("JMID", 540, 480),
  c("resistor", "R2", 540, 560, 90, "220K", "Joins channel 2 to the middle of the function switch network."),
  c("mswitch", "S1B", 360, 470, 0, "Function", "Function switch, second section: grounds channel 1's signal in Off and Standby, and the middle of R1 and R2 in Stereo, which keeps the channels apart.", { ref: "S1B", link: "s1", poles: 1, throws: 4, throwNames: names, panel: "" }),
  gnd("GS1B", 300, 470, 90),
  c("mswitch", "S1C", 360, 640, 0, "Function", "Function switch, third section: grounds channel 2's signal in Off and Standby, and joins the two channels in Mono.", { ref: "S1C", link: "s1", poles: 1, throws: 4, throwNames: names, panel: "" }),
  jn("JGS", 460, 610),
  gnd("GS1C", 490, 610, 270),
  jn("JD", 260, 780),

  /* ---- Shared power tube cathode parts ---- */
  c("resistor", "R15", 1150, 380, 90, "68Ω", "Cathode resistor shared by all four power tubes."),
  gnd("GR15", 1150, 430),
  c("ecap", "C7", 1150, 1080, 90, "50", "Power tube cathode bypass, for all four tubes."),
  gnd("GC7", 1150, 1130),

  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 110, yt - 10, 0, "AC mains", "3-prong AC cord. The sheet gives no voltage."),
  gnd("GAC", 100, yt + 40),
  jn("JL", 200, yt - 20),
  c("mswitch", "S1A", 300, yt - 20, 0, "Function", "Function switch, first section: the mains switch. It is on in every position but Off.", { ref: "S1A", link: "s1", poles: 1, throws: 4, throwNames: names, panel: "" }),
  jn("JS2", 390, yt - 10),
  jn("JN", 180, yt + 60),
  c("fuse", "F1", 320, yt + 60, 0, "3A", "Mains fuse."),
  c("spdt", "SW2", 270, yt + 170, 0, "Polarity", "Polarity switch (not named on the sheet): connects C12 to one side of the mains or the other.", { ...flip, panel: "" }),
  c("capacitor", "C12", 370, yt + 170, 0, ".022", "Mains to chassis noise cap (a \"death cap\"). Leave it out of any build."),
  gnd("GC12", 420, yt + 170, 270),
  c("xfmr", "T1", 560, yt, 0, "Power", "Power transformer: primary; HV secondary (310V each side) with a grounded center tap; 5V winding for the rectifier; 6.3V winding whose center tap sits on the power tubes' cathodes. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "310V" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  gnd("GCT", 620, yt - 60, 270),
  nl("NHa", 680, yt + 40, 0, "HTR a"),
  nl("NHb", 680, yt + 80, 0, "HTR b"),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V8", 820, yt - 130, 0, "GZ34", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" }, voltages: { F2: "320V" } }),
  jn("JRC", 830, yt - 50),
  jn("JF0", 930, yt - 50),
  c("ecap", "C8", 930, yt + 10, 90, "20", "First filter (reservoir) cap."),
  gnd("GC8", 930, yt + 60),
  c("choke", "L1", 1020, yt - 50, 0, "Choke", "Filter choke. The sheet gives no value."),
  jn("JFA", 1110, yt - 50),
  nl("NFA", 1110, yt - 80, 270, "A", "312V"),
  c("ecap", "C9", 1110, yt + 10, 90, "20", "Filter cap for the power tubes' plates and screens."),
  gnd("GC9", 1110, yt + 60),
  c("resistor", "R16", 1200, yt - 50, 0, "10K", "Dropping resistor to the phase inverters."),
  jn("JFB", 1290, yt - 50),
  nl("NFB", 1290, yt - 80, 270, "B"),
  c("ecap", "C10", 1290, yt + 10, 90, "20", "Filter cap for the phase inverters."),
  gnd("GC10", 1290, yt + 60),
  c("resistor", "R17", 1380, yt - 50, 0, "10K", "Dropping resistor to the preamp."),
  jn("JFC", 1470, yt - 50),
  nl("NFC", 1470, yt - 80, 270, "C"),
  c("ecap", "C11", 1470, yt + 10, 90, "10", "Filter cap for the preamp."),
  gnd("GC11", 1470, yt + 60),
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

const channelWires = ({ n, y, r0, c0, h, tubes }: Channel): Wire[] => {
  const id = (s: string) => `${s}_${n}`;
  const r = (i: number) => `R${r0 + i}`;
  const k = (i: number) => `C${c0 + i}`;
  const m = y + 130;
  return [
    ...run(`PRE${n}.out`, id("JA"), k(0), id("JG"), `V3${h}.G`),
    ...run(id("JG"), r(0), [680, m], id("JT")),
    ...run(`V3${h}.K`, r(1), id("JT"), r(2), id("GR2")),
    ...run(`V3${h}.P`, [780, y - 70], id("JP"), k(1), id("JX"), `${tubes[0]}.G1`),
    ...run(id("NP"), r(3), id("JP")),
    ...run(id("JT"), [870, m], [870, y + 330], k(2), id("JY"), `${tubes[1]}.G1`),
    ...run(id("JX"), r(4), id("JMI"), r(5), id("JY")),
    ...run(id("JMI"), id("GMI")),
    ...run(`${tubes[0]}.K`, id("JK"), `${tubes[1]}.K`),
    ...run(id("JK"), id("JKb")),
    ...run(`${tubes[0]}.G2`, [1400, y - 80], id("JSC"), id("JSD"), `T${n + 1}.CT`),
    ...run(`${tubes[1]}.G2`, [1400, y + 340], id("JSC")),
    ...run(id("JSD"), id("NA")),
    ...run(`${tubes[0]}.P`, [1290, y - 130], [1510, y - 130], [1510, m - 20], `T${n + 1}.P1`),
    ...run(`${tubes[1]}.P`, [1290, y + 390], [1510, y + 390], [1510, m + 20], `T${n + 1}.P2`),
    ...run(`T${n + 1}.S1`, `J${n}.T`),
    ...run(`T${n + 1}.S2`, id("JSG"), `J${n}.S`),
    ...run(id("JSG"), id("GSG")),
    ...run(`J${n}.SW`, id("GJ")),
  ];
};

const wires: Wire[] = [
  ...channelWires(ch1),
  ...channelWires(ch2),
  // Function switch: signal sections
  ...run("JA_1", [260, 320], "JB", [540, 320], "R1", "JMID", "R2", [540, 780], "JD", "JA_2"),
  ...run("JB", "JB2", "JB3", [420, 670], "S1C.A4"),
  ...run("S1B.A1", "JB2"),
  ...run("S1B.A2", "JB3"),
  ...run("S1B.A3", "JMID"),
  ...run("S1B.A", "GS1B"),
  ...run("S1C.A", [260, 640], "JD"),
  ...run("S1C.A1", "JGS", "GS1C"),
  ...run("S1C.A2", [460, 630], "JGS"),
  // Shared cathode parts, and the heater center tap
  ...run("JKb_1", "JKb_2"),
  ...run("JKb_1", [1150, 330], "R15", "GR15"),
  ...run("JKb_2", [1150, 1030], "C7", "GC7"),
  ...run("JKb_2", [1220, 1350], [1560, 1350], [1560, yt + 140], [790, yt + 140], [790, yt + 60], "T1.HCT"),
  // Mains and power transformer
  ...run("AC.E", "GAC"),
  ...run("AC.L", "JL", "S1A.A"),
  ...run("S1A.A2", [390, yt - 30], "JS2", [390, yt - 10], [460, yt - 10], "T1.P1"),
  ...run("S1A.A3", "JS2"),
  ...run("S1A.A4", [390, yt + 10], "JS2"),
  ...run("AC.N", [180, yt], "JN", "F1", [480, yt + 60], [480, yt + 10], "T1.P2"),
  ...run("JL", [200, yt + 160], "SW2.A"),
  ...run("JN", [180, yt + 180], "SW2.B"),
  ...run("SW2.C", "C12", "GC12"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.H1", "NHa"),
  ...run("T1.H2", "NHb"),
  ...run("T1.HV1", [660, yt - 80], [660, yt - 230], [840, yt - 230], "V8.P2"),
  ...run("T1.HV2", [690, yt - 40], [690, yt - 210], [800, yt - 210], "V8.P1"),
  ...run("T1.R1", [810, yt - 10], "V8.F1"),
  ...run("T1.R2", [830, yt + 10], "JRC", "V8.F2"),
  // Filter string
  ...run("JRC", "JF0", "L1", "JFA", "R16", "JFB", "R17", "JFC"),
  ...run("JF0", "C8", "GC8"),
  ...run("NFA", "JFA", "C9", "GC9"),
  ...run("NFB", "JFB", "C10", "GC10"),
  ...run("NFC", "JFC", "C11", "GC11"),
];

const schematic: Schematic = {
  title: "Gibson GA-88S Stereo Twin (output stages and power supply)",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 40, y: 80, width: 560, text: "This sheet has only the phase inverters, output stages and power supply. The preamp (with V1 and V2, fed from supply C) is missing." },
    { id: "a1", x: 1620, y: 1500, width: 480, text: "Heaters (HTR a and HTR b): 12AX7 pins 4 and 5 to one side, 9 to the other; 6BQ5 pins 4 and 5. Their center tap sits on the power tubes' cathodes, 10.6V above ground, which cuts hum." },
    { id: "a2", x: 1620, y: 1620, width: 480, text: "The sheet numbers the tubes and the function switch and names the supplies A, B and C. The other part numbers and the tube pin numbers are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-88s-stereo-twin",
  name: "GA-88S Stereo Twin",
  maker: "Gibson",
  family: "GA-88",
  code: "GA-88S",
  years: "around 1960",
  era: "60s GA series",
  summary:
    "The output half of a stereo amp: two split-load 12AX7 inverters, each driving a cathode-biased pair of 6BQ5s, with a GZ34 supply. One function switch turns the amp on, puts it in standby, and picks stereo or mono. The sheet we have doesn't include the preamp.",
  verification: "needs-review",
  verificationNote:
    "Incomplete: the only page we have is the second half of the schematic. The preamp, its tubes (V1 and V2) and its controls aren't on it, so this entry can't be built from as it stands. If you have the first half, please add it. What is here is clear. Check first: the function switch. Channel 1's line is read as joining the wire between S1B's first contact and S1C's fourth, where the two meet in a blot; Mono only works if they join. The choke has no value, and the sheet gives no tube pin numbers (the standard ones are used), transformer details or speakers. \"Stereo Twin\" is from the file name; the sheet says only \"Model GA-88S\". The years are ours.",
  sources: [{ file: "Amps1/Gibson/GA/GA-88s Stereo Twin.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 2 × 12W (not on the sheet)",
    preamp: "12AX7 (phase inverters); V1 and V2 are not on the sheet",
    powerTubes: "4 × 6BQ5 (two push-pull pairs, cathode bias)",
    rectifier: "GZ34",
    bias: "cathode",
    controls: "Function (Off, Standby, Stereo, Mono). The preamp's controls are not on the sheet",
    speaker: "External, through two speaker jacks (impedance not on the sheet)",
    difficulty: 4,
    buildHours: "Not known without the preamp",
    approxCost: "Not known without the preamp",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "GZ34",
    bias: "cathode",
    powerTube: "6BQ5",
    powerTubeCount: 4,
    board: "tagstrip",
    deathCap: true,
    extraSteps: [
      {
        title: "The preamp is missing",
        body: "This drawing starts at the phase inverters. Without the preamp's half of the schematic you can use it to repair an amp, or as a stereo power amp that needs a preamp ahead of it, but not to build the whole GA-88S.",
      },
      {
        title: "Two output stages",
        body: "Each channel has its own output transformer and speaker jack. Keep a speaker connected to both whenever the amp is on, even when you use only one channel.",
      },
      {
        title: "Split-load inverters",
        body: "In each channel the 100K plate and cathode loads (R5 and R6, R11 and R12) must match, because the two power tubes get their signals from them. Measure and pair them before fitting.",
      },
    ],
    finalNotes: "The two channels are the same, so you can compare their voltages with each other.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6BQ5",
    tubeCount: 4,
    platePin: "7",
    cathodePin: "3",
    cathodeResistor: 68,
    typicalPlate: "305V",
    typicalCathode: "10.6V",
  }),
  mods: [
    {
      title: "Remove the polarity switch and cap",
      body: "C12 connects the mains to the chassis. If it fails, it can put mains voltage on your guitar strings. With a grounded cord it does nothing useful: leave it and its switch out.",
      patch: { removeParts: ["C12", "GC12", "SW2"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    noval: 5,
    octal: 1,
    knobs: 1,
    extra: [
      { item: "4-position, 3-pole function switch (one section mains rated)", qty: 1 },
      { item: "Speaker jacks, switched", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
