/**
 * Gibson BR-3: transcribed from the one-page schematic Amps1/Gibson/BR/BR-3.pdf, a Gibson sheet
 * whose labels have been retyped. It numbers nothing; every reference designator is ours.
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

const T = 0; // top row of the power stage
const M = 300; // middle
const B = 600; // bottom row
const F = 950; // filter string
const Y = 1100; // power transformer
const X = Y + 300; // speaker field supply

const parts: Part[] = [
  /* ---- Microphone input and first stage ---- */
  c("jacksw", "J1", 70, 200, 0, "Mic", "Microphone input. With no plug in, its contact grounds the input.", { panel: "" }),
  jn("JJ1", 130, 220),
  gnd("GJ1", 130, 250),
  jn("JT1", 200, 200),
  c("resistor", "R1", 200, 260, 90, "1M", "V1 grid leak."),
  gnd("GR1", 200, 310),
  c("triode", "V1", 360, 200, 0, "7B4", "First stage, for the microphone input only. A single triode with a loctal base."),
  jn("JK1", 360, 260),
  c("resistor", "R2", 360, 320, 90, "8K", "V1 cathode resistor."),
  gnd("GR2", 360, 370),
  c("ecap", "C1", 290, 320, 90, "20", "V1 cathode bypass."),
  gnd("GC1", 290, 370),
  jn("JP1", 460, 120),
  c("resistor", "R3", 460, 190, 90, "250K", "V1 plate load."),
  nl("NR3", 460, 240, 90, "B+3"),
  c("capacitor", "C2", 560, 120, 0, ".05", "Coupling cap to the microphone volume control."),
  c("pot", "VR1", 650, 170, 90, "500K", "Mic volume control (the sheet doesn't name it)."),
  gnd("GVR1", 650, 210),
  c("resistor", "R4", 760, 170, 0, "500K", "Mixes the microphone with the instruments."),

  /* ---- Instrument inputs ---- */
  c("jacksw", "J2", 70, 480, 0, "Inst 1", "First instrument input. With no plug in, its contact grounds its side of the mixer.", { panel: "" }),
  jn("JJ2", 130, 500),
  gnd("GJ2", 130, 530),
  c("jacksw", "J3", 70, 680, 0, "Inst 2", "Second instrument input, like the first.", { panel: "" }),
  jn("JJ3", 130, 700),
  gnd("GJ3", 130, 730),
  c("resistor", "R5", 220, 480, 0, "50K", "Instrument input 1 mixing resistor."),
  c("resistor", "R6", 220, 680, 0, "50K", "Instrument input 2 mixing resistor."),
  jn("JM", 300, 580),
  jn("JM2", 380, 580),
  c("resistor", "R7", 380, 650, 90, "50K", "Load for the instrument inputs."),
  gnd("GR7", 380, 700),
  c("pot", "VR2", 480, 650, 90, "500K", "Inst volume control (the sheet doesn't name it)."),
  gnd("GVR2", 480, 700),
  c("resistor", "R8", 590, 650, 0, "56K", "Mixes the instruments with the microphone."),

  /* ---- Second stage and tone control ---- */
  jn("JG2", 850, 170),
  c("triode", "V2", 960, 170, 0, "7B4", "Second stage, for both channels. A single triode with a loctal base."),
  jn("JK2", 960, 230),
  c("resistor", "R9", 960, 290, 90, "2K", "V2 cathode resistor."),
  gnd("GR9", 960, 340),
  c("ecap", "C3", 890, 290, 90, "20", "V2 cathode bypass."),
  gnd("GC3", 890, 340),
  jn("JP2", 1050, 100),
  c("resistor", "R10", 1050, 170, 90, "250K", "V2 plate load."),
  nl("NR10", 1050, 220, 90, "B+2"),
  jn("JP2b", 1140, 100),
  c("capacitor", "C4", 1140, 160, 90, ".01", "Tone control: takes the highs to ground."),
  c("pot", "VR3", 1140, 250, 90, "500K", "Tone control (the sheet doesn't name it), wired as a variable resistor to ground: the lower its resistance, the darker the sound.", flip),
  jn("JTg", 1140, 300),
  gnd("GTg", 1140, 310),
  c("capacitor", "C5", 1230, 100, 0, ".05", "Coupling cap to V3."),

  /* ---- Driver and interstage transformer ---- */
  jn("JG3", 1310, 100),
  c("resistor", "R11", 1310, 170, 90, "250K", "V3 grid leak."),
  gnd("GR11", 1310, 220),
  c("triode", "V3", 1440, 100, 0, "6J5", "Driver: feeds the power tubes through the transformer T3.", { pinNums: { P: "3", G: "5", K: "8" } }),
  jn("JK3", 1440, 160),
  c("resistor", "R12", 1440, 220, 90, "2K", "V3 cathode resistor."),
  gnd("GR12", 1440, 270),
  c("ecap", "C6", 1380, 220, 90, "20", "V3 cathode bypass."),
  gnd("GC6", 1380, 270),
  c("xfmr", "T3", 1640, M, 0, "Interstage", "Interstage transformer: its center-tapped secondary gives the two power tubes opposite signals, so no phase inverter tube is needed. The sheet gives no part number or ratio.", { windings: [{ side: "L", pins: ["P", "B"], label: "Primary" }, { side: "R", pins: ["G1", "CT", "G2"], label: "Sec." }] }),
  nl("NT3", 1550, M + 10, 180, "B+2"),

  /* ---- Power stage ---- */
  jn("JGt", 1780, T),
  c("resistor", "R13", 1780, 150, 90, "50K", "Load across one half of T3's secondary: evens out its response."),
  jn("JGc", 1780, M),
  c("resistor", "R14", 1780, 450, 90, "50K", "Load across the other half of T3's secondary."),
  jn("JGb", 1780, B),
  jn("JGe", 1810, M),
  gnd("GGe", 1810, M + 20),
  jn("JGd", 1850, M),
  c("resistor", "R15", 1920, M, 0, ".56K", "Cathode resistor shared by the two power tubes (560Ω)."),
  c("ecap", "C7", 1920, M + 70, 180, "50", "Power tube cathode bypass."),
  jn("JKr", 1990, M),
  jn("JK5", 2060, M),
  c("pentode", "V4", 2060, T, 0, "6V6", "One of two push-pull power tubes, cathode biased.", beam),
  c("pentode", "V5", 2060, B, 180, "6V6", "One of two push-pull power tubes, cathode biased.", { ...flip, ...beam }),
  c("resistor", "R16", 2130, M, 0, "100K", "From the screens to the cathodes: with R17 it sets the screen voltage and keeps it steady."),
  jn("JSc", 2200, M),
  jn("JSc2", 2240, M),
  c("ecap", "C8", 2240, M + 70, 90, "10", "Filter cap for the power tubes' screens."),
  gnd("GC8", 2240, M + 120),
  c("resistor", "R17", 2310, M, 0, "15K", "Dropping resistor to the power tubes' screens."),
  jn("JB1", 2380, M),
  nl("NB1", 2380, M - 30, 270, "B+1"),
  c("xfmr", "T2", 2540, M, 0, "Output", "Output transformer, mounted with the speaker and joined to the amp by the speaker plug. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("speaker", "SPK", 2700, M, 0, "Speaker", "Field-coil or permanent-magnet speaker. The sheet gives no size or impedance and grounds neither side."),

  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 120, Y, 0, "Plug", "AC cord, drawn with two wires: fit a 3-prong cord with its earth on the chassis, as drawn here. The sheet doesn't give the line voltage."),
  gnd("GAC", 110, Y + 50),
  c("switch", "SW1", 320, Y - 10, 0, "Power", "Mains switch.", { panel: "" }),
  jn("JL", 460, Y - 10),
  c("fuse", "F1", 320, Y + 80, 0, "Fuse", "Mains fuse, drawn without a value."),
  jn("JN", 540, Y + 80),
  c("xfmr", "T1", 720, Y, 0, "Power", "Power transformer: primary; rectifier winding; HV secondary and 6.3V heater winding, both with a grounded center tap. The sheet gives no part number, HV or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  gnd("GCT", 790, Y - 10, 270),
  nl("NHa", 810, Y + 40, 0, "HTR a"),
  gnd("GHCT", 790, Y + 60, 270),
  nl("NHb", 810, Y + 80, 0, "HTR b"),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V6", 950, F - 30, 0, "5Z4", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  jn("JR", 960, Y - 60),
  jn("JF0", 1080, F),
  nl("NF0", 1080, F - 30, 270, "B+1"),
  c("ecap", "C9", 1080, F + 50, 90, "40", "First filter (reservoir) cap. It feeds the power tubes' plates directly."),
  gnd("GC9", 1080, F + 90),
  c("resistor", "R18", 1180, F, 0, "38K", "Dropping resistor to V2 and V3."),
  jn("JF1", 1280, F),
  nl("NF1", 1280, F - 30, 270, "B+2"),
  c("ecap", "C10", 1280, F + 50, 90, "20", "Filter cap for V2 and V3."),
  gnd("GC10", 1280, F + 90),
  nl("NF0b", 1420, F, 180, "B+1"),
  c("resistor", "R19", 1490, F, 0, "1M", "Dropping resistor to V1."),
  jn("JF2", 1580, F),
  nl("NF2", 1580, F - 30, 270, "B+3"),
  c("ecap", "C11", 1580, F + 50, 90, "8", "Filter cap for V1."),
  gnd("GC11", 1580, F + 90),

  /* ---- Field supply (electrodynamic speaker only) ---- */
  c("rectifier", "V7", 720, X, 0, "6X5", "Rectifier for the speaker's field, fitted only with a field-coil speaker. It works straight from the mains. The sheet labels it 6K5, which is a triode, but draws a 6X5.", { ...flip, cathode: true, pinNums: { P1: "3", P2: "5", K: "8", F1: "2", F2: "7" } }),
  jn("JPl", 700, X - 70),
  nl("NV7a", 690, X + 70, 180, "HTR a"),
  nl("NV7b", 750, X + 70, 0, "HTR b"),
  jn("JFl", 880, X),
  c("ecap", "C12", 880, X + 60, 90, "80", "Filter cap for the speaker's field, fitted only with a field-coil speaker. Neither side is grounded."),
  jn("JFb", 880, X + 120),
  c("choke", "L1", 980, X + 60, 90, "Field", "The speaker's field coil, used only with a field-coil (electrodynamic) speaker and joined to the amp by the speaker plug. The sheet gives no value."),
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

const jack = (i: number, y: number): Wire[] => [...run(`J${i}.SW`, [130, y - 20], `JJ${i}`, `GJ${i}`), ...run(`J${i}.S`, `JJ${i}`)];
const wires: Wire[] = [
  ...jack(1, 200),
  ...jack(2, 480),
  ...jack(3, 680),
  // Microphone stage
  ...run("J1.T", "JT1", "V1.G"),
  ...run("JT1", "R1", "GR1"),
  ...run("V1.K", "JK1", "R2", "GR2"),
  ...run("JK1", [290, 260], "C1", "GC1"),
  ...run("V1.P", [360, 120], "JP1", "C2", [650, 120], "VR1.cw"),
  ...run("JP1", "R3", "NR3"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR1.w", "R4", "JG2", "V2.G"),
  // Instrument inputs
  ...run("J2.T", "R5", [300, 480], "JM", "JM2", [480, 580], "VR2.cw"),
  ...run("J3.T", "R6", [300, 680], "JM"),
  ...run("JM2", "R7", "GR7"),
  ...run("VR2.ccw", "GVR2"),
  ...run("VR2.w", "R8", [850, 650], "JG2"),
  // Second stage and tone control
  ...run("V2.K", "JK2", "R9", "GR9"),
  ...run("JK2", [890, 230], "C3", "GC3"),
  ...run("V2.P", [960, 100], "JP2", "JP2b", "C5", "JG3", "V3.G"),
  ...run("JP2", "R10", "NR10"),
  ...run("JP2b", "C4", "VR3.ccw"),
  ...run("VR3.cw", "JTg", "GTg"),
  ...run("VR3.w", [1190, 250], [1190, 300], "JTg"),
  // Driver
  ...run("JG3", "R11", "GR11"),
  ...run("V3.K", "JK3", "R12", "GR12"),
  ...run("JK3", [1380, 160], "C6", "GC6"),
  ...run("V3.P", [1440, 20], [1560, 20], [1560, M - 10], "T3.P"),
  ...run("T3.B", "NT3"),
  ...run("T3.G1", [1720, M - 20], [1720, T], "JGt", "V4.G1"),
  ...run("T3.G2", [1720, M + 20], [1720, B], "JGb", "V5.G1"),
  ...run("T3.CT", "JGc", "JGe", "JGd", "R15", "JKr", "JK5"),
  ...run("JGt", "R13", "JGc", "R14", "JGb"),
  ...run("JGe", "GGe"),
  // Power stage
  ...run("JGd", [1850, M + 70], "~C7", [1990, M + 70], "JKr"),
  ...run("V4.K", "JK5", "V5.K"),
  ...run("JK5", "R16", "JSc", "JSc2", "R17", "JB1", "T2.CT"),
  ...run("JSc2", "C8", "GC8"),
  ...run("V4.G2", [2200, T - 10], "JSc", [2200, B + 10], "V5.G2"),
  ...run("NB1", "JB1"),
  ...run("V4.P", [2060, T - 80], [2460, T - 80], [2460, M - 20], "T2.P1"),
  ...run("V5.P", [2060, B + 80], [2460, B + 80], [2460, M + 20], "T2.P2"),
  ...run("T2.S1", [2630, M - 10], [2630, M - 20], "SPK.+"),
  ...run("T2.S2", [2630, M + 10], [2630, M + 20], "SPK.-"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "SW1", "JL", "T1.P1"),
  ...run("AC.N", [200, Y + 10], [200, Y + 80], "F1", "JN", [620, Y + 80], [620, Y + 10], "T1.P2"),
  // Rectifier and filters
  ...run("T1.R1", [940, Y - 80], "V6.F1"),
  ...run("T1.R2", "JR", "V6.F2"),
  ...run("T1.HV1", [850, Y - 30], [850, F - 100], [970, F - 100], "V6.P2"),
  ...run("T1.HV2", [880, Y + 10], [880, F - 80], [930, F - 80], "V6.P1"),
  ...run("T1.HVCT", "GCT"),
  ...run("JR", [1020, Y - 60], [1020, F], "JF0", "R18", "JF1"),
  ...run("NF0", "JF0", "C9", "GC9"),
  ...run("NF1", "JF1", "C10", "GC10"),
  ...run("NF0b", "R19", "JF2", "C11", "GC11"),
  ...run("NF2", "JF2"),
  // Heaters
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H2", "NHb"),
  // Field supply
  ...run("JL", [460, X - 70], "JPl", "V7.P2"),
  ...run("JPl", [740, X - 70], "V7.P1"),
  ...run("V7.K", "JFl", "C12", "JFb"),
  ...run("JFl", [980, X], "L1", [980, X + 120], "JFb"),
  ...run("JN", [540, X + 120], "JFb"),
  ...run("V7.F2", [710, X + 70], "NV7a"),
  ...run("V7.F1", [730, X + 70], "NV7b"),
];

const schematic: Schematic = {
  title: "Gibson BR-3",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 1060, y: X - 20, width: 420, text: "V7, C12 and the field L1 are used only with an electrodynamic (field-coil) speaker. This part is connected straight to the mains, with no transformer: every point of it, and the field's leads, can give a fatal shock." },
    { id: "a1", x: 1760, y: 900, width: 700, text: "Heaters (HTR a and HTR b): 6J5, 6V6 and 6X5 pins 2 and 7; 7B4 as its data sheet shows. The winding's center tap is grounded." },
    { id: "a2", x: 1760, y: 980, width: 700, text: "The speaker, its field and the output transformer join the amp through a 5-pin plug, which is left out here." },
    { id: "a3", x: 1760, y: 1060, width: 700, text: "All part numbers, the supply labels, the control names and the tube pin numbers are ours. The sheet names the jacks Mic and Inst." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-br-3",
  name: "BR-3",
  maker: "Gibson",
  family: "BR-3",
  code: "BR-3",
  years: "1940s",
  era: "40s BR series",
  summary:
    "A 1940s combo with a microphone channel and two instrument inputs. Two 7B4 triodes and a 6J5 drive a pair of cathode-biased 6V6s through an interstage transformer instead of a phase inverter. It was made for either a permanent-magnet or a field-coil speaker, whose field had its own rectifier straight off the mains.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page Gibson schematic dated \"30 Jan\" with no year (the 1940s are ours). Its labels have been retyped over the original, so a typing mistake could hide the factory value. Check first: R15, typed \".56k\" (560Ω); R18 (38K) and R2 (8K), which are unusual values; V7, typed 6K5 but drawn as a 6X5 rectifier. Near V4 the lines to its grid and its plate are drawn almost on top of each other; they are read as separate, as they are at V5. T3's center tap is faint and is read as grounded, with the joint of R13 and R14. No polarity is marked on any cap. The fuse, field coil and transformers have no values, and there are no voltages. The sheet gives no pin numbers: the standard ones are used, none for the 7B4. It doesn't name the controls.",
  sources: [{ file: "Amps1/Gibson/BR/BR-3.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 10–12W (not on the sheet)",
    preamp: "2 × 7B4, 6J5 (driver)",
    powerTubes: "2 × 6V6 (push-pull, cathode bias)",
    rectifier: "5Z4 (and a 6X5 for a field-coil speaker)",
    bias: "cathode",
    controls: "Mic volume, Inst volume, Tone, power switch (names ours)",
    speaker: "Permanent magnet or field coil (size and impedance not on the sheet)",
    difficulty: 4,
    buildHours: "20–35",
    approxCost: "$450–800",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Z4",
    bias: "cathode",
    powerTube: "6V6GT",
    powerTubeCount: 2,
    board: "tagstrip",
    extraSteps: [
      {
        title: "Leave out the field supply",
        body: "Use a permanent-magnet speaker and leave out V7, C12 and the field. The rest of the amp doesn't need them.",
        warning: "The field supply runs straight from the mains with no transformer. Its parts and the speaker's field leads can kill, even if the amp's chassis is earthed.",
      },
      {
        title: "Interstage transformer",
        body: "T3 needs a center-tapped secondary and a primary that can carry V3's current, several milliamps of DC. Keep it away from the power transformer and turn it for the least hum before you bolt it down.",
      },
      {
        title: "7B4 sockets",
        body: "The 7B4 has a loctal base, which doesn't fit an octal socket. A 6J5 is a close cousin but has less gain.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 560,
    sharedCathodeResistor: true,
  }),
  mods: [
    {
      title: "Permanent-magnet speaker only",
      body: "Without a field-coil speaker, the sheet leaves out V7, C12 and the field. This also removes the part of the amp that is connected straight to the mains.",
      patch: { removeParts: ["V7", "JPl", "NV7a", "NV7b", "JFl", "C12", "JFb", "L1"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 5,
    knobs: 3,
    extra: [
      { item: "Loctal tube socket", qty: 2 },
      { item: "Input jacks, switched", qty: 3 },
      { item: "5-pin speaker plug and socket", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
