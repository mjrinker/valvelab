/**
 * Gibson BR-1: transcribed from the one-page schematic Amps1/Gibson/BR/BR-1.pdf.
 * The sheet names no tubes and numbers no parts; the tube types are our guess and the reference designators are ours.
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
const GUESS = " The sheet doesn't name the tube: the type is our guess.";

const T = 0; // top row of the push-pull stages
const M = 300; // middle
const B = 600; // bottom row
const F = 900; // filter string
const Y = 1050; // power transformer

const parts: Part[] = [
  /* ---- Microphone input and first stage ---- */
  c("jacksw", "J1", 70, 200, 0, "Mic.", "Microphone input. With no plug in, its contact grounds the input. The sheet doesn't name it.", { panel: "" }),
  jn("JJ1", 130, 220),
  gnd("GJ1", 130, 250),
  jn("JT1", 200, 200),
  c("resistor", "R1", 200, 260, 90, "1M", "V1 grid leak."),
  gnd("GR1", 200, 310),
  c("pentode", "V1", 360, 200, 0, "6SJ7", "First stage, for the microphone input only. Its suppressor grid ties to the cathode." + GUESS, { pinNums: { P: "8", G1: "4", G2: "6", K: "5" } }),
  jn("JK1", 360, 260),
  c("resistor", "R2", 360, 320, 90, "1.5K", "V1 cathode resistor."),
  gnd("GR2", 360, 370),
  c("ecap", "C1", 290, 320, 90, "20", "V1 cathode bypass."),
  gnd("GC1", 290, 370),
  jn("JSn", 440, 260),
  c("capacitor", "C2", 440, 320, 90, "?", "V1 screen bypass. The sheet gives no value."),
  gnd("GC2", 440, 370),
  c("resistor", "R3", 520, 260, 0, "470K", "V1 screen supply."),
  jn("JP1", 610, 120),
  c("resistor", "R4", 610, 190, 90, "47K", "V1 plate load."),
  jn("JV1", 610, 260),
  nl("NV1", 640, 260, 0, "B+4"),
  c("capacitor", "C3", 690, 120, 0, ".005", "Coupling cap to the microphone volume control. Its small value cuts the lows."),
  c("pot", "VR1", 760, 170, 90, "500K", "Mic. volume control (the sheet doesn't name it)."),
  gnd("GVR1", 760, 210),

  /* ---- Instrument inputs ---- */
  c("jacksw", "J2", 70, 480, 0, "Inst. 1", "First instrument input. With no plug in, its contact grounds its side of the mixer. The sheet doesn't name it.", { panel: "" }),
  jn("JJ2", 130, 500),
  gnd("GJ2", 130, 530),
  c("jacksw", "J3", 70, 650, 0, "Inst. 2", "Second instrument input, like the first.", { panel: "" }),
  jn("JJ3", 130, 670),
  gnd("GJ3", 130, 700),
  c("resistor", "R5", 220, 480, 0, "100K", "Instrument input 1 mixing resistor."),
  c("resistor", "R6", 220, 650, 0, "100K", "Instrument input 2 mixing resistor."),
  jn("JM", 300, 480),
  c("pot", "VR2", 390, 560, 90, "?", "Inst. volume control (the sheet doesn't name it or give its value)."),
  gnd("GVR2", 390, 600),

  /* ---- Mixer stage ---- */
  c("triode", "V2A", 900, 170, 0, "6SL7", "Second stage for the microphone. Its plate is tied to V2B's, which mixes the two channels." + GUESS, ta),
  c("triode", "V2B", 900, 520, 180, "6SL7", "First stage for the instruments." + GUESS, { ...flip, ...tb }),
  jn("JK2", 900, 350),
  jn("JK2b", 850, 350),
  c("resistor", "R7", 850, 400, 90, "1.8K", "Cathode resistor shared by both halves of V2."),
  gnd("GR7", 850, 440),
  c("ecap", "C4", 780, 400, 90, "20", "V2 cathode bypass."),
  gnd("GC4", 780, 440),
  jn("JPt", 980, 80),

  /* ---- Tone control ---- */
  jn("JPa", 1060, 80),
  c("resistor", "R8", 1060, 150, 90, "100K", "Plate load shared by both halves of V2."),
  nl("NR8", 1060, 200, 90, "B+3"),
  jn("JPb", 1150, 80),
  c("resistor", "R9", 1150, 150, 90, "47K", "With C6, takes some of the highs to ground."),
  c("capacitor", "C6", 1150, 220, 90, ".05", "With R9, takes some of the highs to ground."),
  gnd("GC6", 1150, 260),
  c("capacitor", "C5", 1120, 0, 0, ".05", "Passes the full signal to the Tone control."),
  c("capacitor", "C7", 1210, 80, 0, ".0007", "Tone control: passes only the highs."),
  jn("JG3", 1260, 80),
  c("pot", "VR3", 1260, 0, 180, "1M", "Tone control (the sheet doesn't name it), wired as a variable resistor around C7: the lower its resistance, the more bass gets through. One end isn't connected.", flip),
  c("resistor", "R10", 1260, 150, 90, "470K", "V3A grid leak."),
  gnd("GR10", 1260, 190),

  /* ---- Phase inverter ---- */
  c("triode", "V3A", 1400, 80, 0, "6SN7", "Phase inverter, first half: drives V4, and through the divider R15 and R16 the other half." + GUESS, ta),
  c("triode", "V3B", 1400, 520, 180, "6SN7", "Phase inverter, second half (paraphase): makes the opposite signal for V5." + GUESS, { ...flip, ...tb }),
  jn("JK3", 1400, M),
  c("resistor", "R11", 1340, 350, 90, "1K", "Cathode resistor shared by both halves of V3, not bypassed."),
  gnd("GR11", 1340, 390),
  jn("JTa", 1480, T),
  c("capacitor", "C8", 1480, 300, 90, ".0007", "Joins the two plates at the highest highs, which cancel."),
  jn("JBa", 1480, B),
  jn("JTb", 1560, T),
  c("resistor", "R12", 1560, 200, 90, "47K", "With C9, makes the top end fall off gradually."),
  c("capacitor", "C9", 1560, 400, 90, ".001", "With R12, lets part of the highs cancel between the two plates."),
  jn("JBb", 1560, B),
  jn("JTc", 1650, T),
  c("resistor", "R13", 1650, 150, 90, "100K", "V3A plate load."),
  jn("JB2", 1650, M),
  nl("NB2", 1680, M, 0, "B+2"),
  c("resistor", "R14", 1650, 450, 90, "100K", "V3B plate load."),
  jn("JBc", 1650, B),
  c("capacitor", "C10", 1740, T, 0, ".05", "Coupling cap to V4."),
  c("capacitor", "C11", 1740, B, 0, ".05", "Coupling cap to V5."),

  /* ---- Power stage ---- */
  jn("JG4", 1840, T),
  c("resistor", "R15", 1840, 100, 90, "100K", "V4 grid leak, upper part: with R16, cuts V4's signal down for V3B."),
  jn("JTap", 1840, 180),
  c("resistor", "R16", 1840, 240, 90, "5.8K", "V4 grid leak, lower part: V3B's grid takes its signal from the top of it. The value is smudged on the sheet."),
  jn("JGc", 1840, M),
  gnd("GGc", 1820, M, 90),
  c("resistor", "R17", 1840, 450, 90, "100K", "V5 grid leak."),
  jn("JG5", 1840, B),
  c("resistor", "R18", 1910, M, 0, "120Ω", "Cathode resistor shared by the two power tubes, not bypassed."),
  c("pentode", "V4", 1980, T, 0, "6L6", "One of two push-pull power tubes, cathode biased." + GUESS, beam),
  c("pentode", "V5", 1980, B, 180, "6L6", "One of two push-pull power tubes, cathode biased." + GUESS, { ...flip, ...beam }),
  jn("JK5", 1980, M),
  jn("JP4", 1980, T - 80),
  c("resistor", "R19", 1810, T - 80, 0, "270K", "Feedback from V4's plate to V3A's: lowers distortion and steadies the speaker."),
  jn("JP5", 1980, B + 80),
  c("resistor", "R20", 1880, B + 80, 0, "270K", "Feedback from V5's plate to V3B's."),
  jn("JS5", 2060, M),
  jn("JB1", 2140, M),
  nl("NB1", 2140, M - 30, 270, "B+1"),
  c("xfmr", "T2", 2300, M, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("choke", "HB", 2460, M + 20, 0, "Hum coil", "Coil in series with the voice coil, drawn next to the speaker's field and read as its hum-bucking coil: it cancels hum picked up from the field. The sheet doesn't name it."),
  c("speaker", "SPK", 2570, M, 0, "Field coil", "Field-coil speaker. Its field L1 is the filter choke. The sheet gives no size or impedance and grounds neither side."),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y, 0, "115V AC", "AC cord, 60 cycles, drawn with two wires: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 50),
  c("switch", "SW1", 320, Y - 10, 0, "Power", "Mains switch.", { panel: "" }),
  c("fuse", "F1", 320, Y + 80, 0, "3A", "Mains fuse."),
  jn("JN", 480, Y + 80),
  c("capacitor", "C12", 480, Y + 140, 90, ".1", "Line-to-chassis \"death cap\": leave it out with a grounded cord."),
  gnd("GC12", 480, Y + 190),
  c("xfmr", "T1", 720, Y, 0, "Power", "Power transformer: primary; rectifier winding; HV secondary and heater winding, both with a grounded center tap. The sheet gives no part number, voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "115V" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 790, Y - 10, 270),
  nl("NHa", 810, Y + 40, 0, "HTR a"),
  gnd("GHCT", 790, Y + 60, 270),
  nl("NHb", 810, Y + 80, 0, "HTR b"),
  nl("NLa", 1060, Y + 140, 180, "HTR a"),
  c("lamp", "LP1", 1110, Y + 140, 0, "Pilot", "Pilot lamp."),
  nl("NLb", 1160, Y + 140, 0, "HTR b"),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V6", 950, F - 30, 0, "5U4G", "Rectifier tube." + GUESS, { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  jn("JR", 960, Y - 60),
  jn("JF0", 1060, F),
  c("ecap", "C13", 1060, F + 50, 90, "20", "First filter (reservoir) cap."),
  gnd("GC13", 1060, F + 90),
  c("choke", "L1", 1150, F, 0, "Field", "The speaker's field coil, used as the filter choke. The sheet gives no value."),
  jn("JF1", 1240, F),
  nl("NF1", 1240, F - 30, 270, "B+1"),
  c("ecap", "C14", 1240, F + 50, 90, "20", "Second filter cap. It feeds the power tubes."),
  gnd("GC14", 1240, F + 90),
  jn("JF1b", 1320, F),
  c("resistor", "R21", 1320, F + 50, 90, "20K", "Bleeder: a steady load on the supply, which also drains the caps when the amp is off. Use a 10W part or bigger."),
  gnd("GR21", 1320, F + 90),
  c("resistor", "R22", 1410, F, 0, "10K", "Dropping resistor to V3."),
  jn("JF2", 1500, F),
  nl("NF2", 1500, F - 30, 270, "B+2"),
  c("ecap", "C15", 1500, F + 50, 90, "20", "Filter cap for V3."),
  gnd("GC15", 1500, F + 90),
  c("resistor", "R23", 1590, F, 0, "4.7K", "Dropping resistor to V2."),
  jn("JF3", 1680, F),
  nl("NF3", 1680, F - 30, 270, "B+3"),
  c("ecap", "C16", 1680, F + 50, 90, "10", "Filter cap for V2."),
  gnd("GC16", 1680, F + 90),
  c("resistor", "R24", 1770, F, 0, "100K", "Dropping resistor to V1."),
  jn("JF4", 1860, F),
  nl("NF4", 1860, F - 30, 270, "B+4"),
  c("ecap", "C17", 1860, F + 50, 90, "5", "Filter cap for V1."),
  gnd("GC17", 1860, F + 90),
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
  ...jack(3, 650),
  // Microphone stage
  ...run("J1.T", "JT1", "V1.G1"),
  ...run("JT1", "R1", "GR1"),
  ...run("V1.K", "JK1", "R2", "GR2"),
  ...run("JK1", [290, 260], "C1", "GC1"),
  ...run("V1.G2", [440, 190], "JSn", "C2", "GC2"),
  ...run("JSn", "R3", "JV1", "NV1"),
  ...run("V1.P", [360, 120], "JP1", "R4", "JV1"),
  ...run("JP1", "C3", [760, 120], "VR1.cw"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR1.w", "V2A.G"),
  // Instrument inputs
  ...run("J2.T", "R5", "JM", [390, 480], "VR2.cw"),
  ...run("J3.T", "R6", [300, 650], "JM"),
  ...run("VR2.ccw", "GVR2"),
  ...run("VR2.w", [820, 560], [820, 520], "V2B.G"),
  // Mixer stage and tone control
  ...run("V2A.K", "JK2", "V2B.K"),
  ...run("JK2", "JK2b", "R7", "GR7"),
  ...run("JK2b", [780, 350], "C4", "GC4"),
  ...run("V2A.P", [900, 80], "JPt", "JPa", "JPb", "C7", "JG3", "V3A.G"),
  ...run("V2B.P", [900, 610], [980, 610], "JPt"),
  ...run("JPa", "R8", "NR8"),
  ...run("JPb", "R9", "C6", "GC6"),
  ...run("JPa", [1060, 0], "C5", "VR3.cw"),
  ...run("VR3.w", "JG3", "R10", "GR10"),
  // Phase inverter
  ...run("V3A.K", "JK3", "V3B.K"),
  ...run("JK3", [1340, M], "R11", "GR11"),
  ...run("V3A.P", [1400, T], "JTa", "JTb", "JTc", "C10", "JG4", "V4.G1"),
  ...run("V3B.P", [1400, B], "JBa", "JBb", "JBc", "C11", "JG5", "V5.G1"),
  ...run("JTa", "C8", "JBa"),
  ...run("JTb", "R12", "C9", "JBb"),
  ...run("JTc", "R13", "JB2", "R14", "JBc"),
  ...run("JB2", "NB2"),
  ...run("V3B.G", [1310, 520], [1310, 740], [1790, 740], [1790, 180], "JTap"),
  // Power stage
  ...run("JG4", "R15", "JTap", "R16", "JGc", "R17", "JG5"),
  ...run("JGc", "GGc"),
  ...run("JGc", "R18", "JK5"),
  ...run("V4.K", "JK5", "V5.K"),
  ...run("V4.P", "JP4", [2230, T - 80], [2230, M - 20], "T2.P1"),
  ...run("V5.P", "JP5", [2230, B + 80], [2230, M + 20], "T2.P2"),
  ...run("JTc", [1650, T - 80], "R19", "JP4"),
  ...run("JBc", [1650, B + 80], "R20", "JP5"),
  ...run("V4.G2", [2060, T - 10], "JS5", [2060, B + 10], "V5.G2"),
  ...run("JS5", "JB1", "T2.CT"),
  ...run("NB1", "JB1"),
  ...run("T2.S1", [2400, M - 10], [2400, M - 20], "SPK.+"),
  ...run("T2.S2", [2400, M + 10], [2400, M + 20], "HB", "SPK.-"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "SW1", "T1.P1"),
  ...run("AC.N", [200, Y + 10], [200, Y + 80], "F1", "JN", [620, Y + 80], [620, Y + 10], "T1.P2"),
  ...run("JN", "C12", "GC12"),
  // Rectifier and filters
  ...run("T1.R1", [940, Y - 80], "V6.F1"),
  ...run("T1.R2", "JR", "V6.F2"),
  ...run("T1.HV1", [850, Y - 30], [850, F - 100], [970, F - 100], "V6.P2"),
  ...run("T1.HV2", [880, Y + 10], [880, F - 80], [930, F - 80], "V6.P1"),
  ...run("T1.HVCT", "GCT"),
  ...run("JR", [1010, Y - 60], [1010, F], "JF0", "L1", "JF1", "JF1b", "R22", "JF2", "R23", "JF3", "R24", "JF4"),
  ...run("JF0", "C13", "GC13"),
  ...run("JF1b", "R21", "GR21"),
  ...[1, 2, 3, 4].flatMap((i) => run(`NF${i}`, `JF${i}`, `C${13 + i}`, `GC${13 + i}`)),
  // Heaters
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H2", "NHb"),
  ...run("NLa", "LP1", "NLb"),
];

const schematic: Schematic = {
  title: "Gibson BR-1",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 2000, y: 860, width: 600, text: "The sheet draws the tubes without naming any. The types shown (6SJ7, 6SL7, 6SN7, 6L6, 5U4G) and their pin numbers are our guess, from the kind of tube drawn, the part values and the BR-4's sheet. Check them against an amp or a tube chart." },
    { id: "a1", x: 2000, y: 980, width: 600, text: "Heaters (HTR a and HTR b): to all tubes except the rectifier. With the types shown: 6SJ7 and 6L6 pins 2 and 7; 6SL7 and 6SN7 pins 7 and 8. The winding's center tap is grounded." },
    { id: "a2", x: 2000, y: 1070, width: 600, text: "All part numbers, the supply labels and the names of the jacks and controls are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-br-1",
  name: "BR-1",
  maker: "Gibson",
  family: "BR-1",
  code: "BR-1",
  years: "Late 1940s",
  era: "40s BR series",
  summary:
    "A late-1940s combo with a microphone channel and two instrument inputs. The channels mix in the plates of one dual triode, then go through a single Tone control and a paraphase inverter to two cathode-biased beam power tubes. The field-coil speaker's field is the filter choke.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page schematic titled only \"BR-1\", with no date; the years are ours. The sheet names no tubes: the types and pin numbers shown are our guess, from the kind of tube drawn, the values around them and the BR-4's sheet. Missing on the sheet: the instrument volume control's value (VR2), V1's screen bypass (C2), the field coil's resistance, transformer details and all voltages. Check first: R16 (5.8K, smudged, could be 5.6K or 5.1K); C5 (.05, could be .02); R2 (1.5K, could be 1.8K); R7 (1.8K); R19 (270K, could be 230K; R20 is clearer); C12 (.1, with no clear decimal point). One lead of the rectifier's HV winding has faded out. The coil beside the speaker is read as a hum-bucking coil. The sheet names no jacks or controls: Mic. and Inst. follow the BR-4, which has the same arrangement.",
  sources: [{ file: "Amps1/Gibson/BR/BR-1.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 18–25W (not on the sheet)",
    preamp: "1 pentode, 2 dual triodes (types not on the sheet)",
    powerTubes: "2 beam power tubes, probably 6L6 (push-pull, cathode bias)",
    rectifier: "Tube (type not on the sheet)",
    bias: "cathode",
    controls: "Mic. volume, Inst. volume, Tone, power switch (names ours)",
    speaker: "Field coil (size and impedance not on the sheet)",
    difficulty: 4,
    buildHours: "25–40",
    approxCost: "$500–900",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5U4G",
    bias: "cathode",
    powerTube: "6L6",
    powerTubeCount: 2,
    board: "tagstrip",
    deathCap: true,
    extraSteps: [
      {
        title: "Confirm the tubes first",
        body: "The sheet names no tubes, so the types here are a guess. Find the amp's own tube chart or a clearer sheet before you order sockets and transformers.",
      },
      {
        title: "Field coil or a substitute",
        body: "The speaker's field is in series with B+, so the amp has no plate voltage unless it is connected. With a permanent-magnet speaker, fit a choke plus a power resistor in its place; the sheet doesn't give the field's resistance, so start high and lower it until the voltages suit the tubes.",
        warning: "The field coil's leads carry the full supply voltage to the speaker. Insulate them well, and never unplug the speaker with the amp on.",
      },
      {
        title: "Balance the inverter",
        body: "R16 sets V3B's share of the signal. Put the same signal into both channels' mixer and compare the AC voltage at the two power tube grids: adjust R16 until they match.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6L6GC",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 120,
    sharedCathodeResistor: true,
  }),
  mods: [
    {
      title: "Remove the death cap",
      body: "C12 connects the mains to the chassis. If it fails, it can put mains voltage on your strings or microphone. With a grounded cord it does nothing useful: leave it out.",
      patch: { removeParts: ["C12", "GC12"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 6,
    knobs: 3,
    extra: [{ item: "Input jacks, switched", qty: 3 }],
  }),
  schematic,
};

export default entry;
