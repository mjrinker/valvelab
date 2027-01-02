/**
 * Gibson EH-150 / EH-185: transcribed from the one-page schematic Amps1/Gibson/EH/EH-150.pdf.
 * EH-185.pdf is a cleaner copy of the same drawing under the other model number.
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
  /* ---- Microphone channel ---- */
  c("jacksw", "J1", 70, 200, 0, "Mic", "Microphone input: has one more stage than the instrument inputs. Its switch grounds the grid with nothing plugged in."),
  gnd("GJ1s", 130, 180, 270),
  gnd("GJ1", 100, 250),
  jn("JI1", 190, 200),
  c("resistor", "R1", 190, 260, 90, "2 MEG", "V1 grid-leak resistor. The sheet prints just \"2\"."),
  gnd("GR1", 190, 310),
  c("triode", "V1", 330, 200, 0, "6SQ7", "Microphone preamp stage. The tube's two diodes aren't drawn on the sheet.", sq7),
  jn("JK1", 330, 260),
  c("resistor", "R2", 330, 310, 90, "3K", "V1 cathode resistor (3M on the sheet)."),
  gnd("GR2", 330, 360),
  c("ecap", "C1", 400, 310, 90, "20µF", "V1 cathode bypass. The sheet prints just \"20\"."),
  gnd("GC1", 400, 360),
  jn("JP1", 470, 130),
  c("resistor", "R3", 470, 200, 90, "100K", "V1 plate load (100M on the sheet)."),
  c("capacitor", "C2", 540, 130, 0, ".01µF", "Coupling cap from V1 to the microphone volume control."),
  c("pot", "VR1", 620, 200, 90, "500K", "Microphone volume control (500M on the sheet). The sheet doesn't name it.", { panel: "Mic volume" }),
  gnd("GVR1", 620, 250),
  c("triode", "V2", 800, 200, 0, "6SQ7", "Second stage of the microphone channel. It shares its plate load and cathode resistor with V3, which mixes the two channels.", sq7),

  /* ---- Instrument channel ---- */
  c("jack", "J2", 70, 440, 0, "Instr. 1", "Instrument input."),
  gnd("GJ2", 100, 490),
  c("resistor", "R16", 180, 440, 0, "100K", "Mixing resistor of the first instrument input (100M on the sheet)."),
  c("jack", "J3", 70, 560, 0, "Instr. 2", "Instrument input."),
  gnd("GJ3", 100, 610),
  c("resistor", "R17", 180, 560, 0, "100K", "Mixing resistor of the second instrument input (100M on the sheet)."),
  jn("JI2", 260, 500),
  c("pot", "VR2", 620, 560, 90, "500K", "Instrument volume control (500M on the sheet). The sheet doesn't name it.", { panel: "Inst. volume" }),
  gnd("GVR2", 620, 610),
  c("triode", "V3", 1040, 200, 0, "6SQ7", "Instrument channel stage, sharing its plate load and cathode resistor with V2.", sq7),
  jn("JK2", 800, 260),
  c("resistor", "R4", 800, 310, 90, "1K", "Cathode resistor shared by V2 and V3 (1M on the sheet)."),
  gnd("GR4", 800, 360),
  jn("JK3", 870, 260),
  c("ecap", "C3", 870, 310, 90, "20µF", "V2 and V3 cathode bypass. The sheet prints just \"20\"."),
  gnd("GC3", 870, 360),

  /* ---- Mixed plates and tone control ---- */
  jn("JP2", 1040, 130),
  jn("JP3", 1130, 130),
  c("resistor", "R5", 1130, 200, 90, "100K", "Plate load shared by V2 and V3 (100M on the sheet)."),
  c("capacitor", "C4", 1130, 70, 90, ".1µF", "Passes the full range to the tone control. Its decimal point is faint on one copy of the sheet."),
  c("pot", "VR3", 1200, 20, 180, "1 MEG", "Tone control, wired as a variable resistor with one end left open: with no resistance the full range reaches the grid through C4; turned up, only the highs get through C5. The sheet doesn't name it.", flip),
  c("capacitor", "C5", 1210, 130, 0, ".00075µF", "Small coupling cap (750pF): passes only the highs."),
  jn("JG0", 1290, 130),

  /* ---- Phase inverter ---- */
  jn("JG1", 1290, 200),
  c("resistor", "R6", 1290, 260, 90, "100K", "V4A grid-leak resistor (100M on the sheet)."),
  gnd("GR6", 1290, 300),
  c("triode", "V4A", 1410, 200, 0, "6N7", "First half: amplifies the signal and drives V5, and through the divider R10/R11 the other half.", { pinNums: { P: "6", G: "5", K: "8" } }),
  jn("JK4", 1410, 340),
  c("resistor", "R7", 1360, 340, 0, "1K", "V4 cathode resistor (1M on the sheet). The 6N7's two halves share one cathode."),
  gnd("GR7", 1310, 370),
  c("triode", "V4B", 1410, 480, 180, "6N7", "Second half: phase inverter (paraphase). It makes the opposite signal for V6.", { pinNums: { P: "3", G: "4", K: "8" } }),
  jn("JP4", 1530, 90),
  c("resistor", "R8", 1530, 200, 90, "100K", "V4A plate load (100M on the sheet)."),
  jn("JPB", 1530, 330),
  c("resistor", "R9", 1530, 400, 90, "100K", "V4B plate load (100M on the sheet)."),
  jn("JP5", 1530, 570),
  c("capacitor", "C6", 1630, 90, 0, ".1µF", "Coupling cap to V5. The sheet prints \"1\" with no decimal point."),
  c("capacitor", "C7", 1630, 570, 0, ".1µF", "Coupling cap to V6. Its decimal point is faint on one copy of the sheet."),

  /* ---- Power stage ---- */
  jn("JG5", 1730, 90),
  c("resistor", "R10", 1730, 170, 90, "250K", "Upper part of V5's grid leak, and of the phase inverter's divider (250M on the sheet)."),
  jn("JDV", 1730, 240),
  c("resistor", "R11", 1730, 290, 90, "12,500", "Lower part of the divider: sends about 1/21 of V5's grid signal to V4B."),
  jn("JGC", 1730, 350),
  gnd("GGC", 1680, 380),
  c("resistor", "R12", 1730, 460, 90, "250K", "V6 grid-leak resistor (250M on the sheet)."),
  jn("JG6", 1730, 570),
  c("resistor", "R13", 1820, 350, 0, "200", "Cathode bias resistor shared by V5 and V6. It has no bypass cap."),
  jn("JKK", 1920, 350),
  c("pentode", "V5", 1920, 90, 0, "6L6", powerRole, power),
  c("pentode", "V6", 1920, 570, 180, "6L6", powerRole, { ...flip, ...power }),
  jn("JSC", 2030, 350),
  jn("JS6", 2030, 580),
  c("xfmr", "T2", 2180, 350, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("speaker", "SPK", 2340, 350, 0, "Field coil", "Field-coil speaker. Its field L1 is the filter choke. The sheet gives no size or impedance and grounds neither side."),

  /* ---- B+ line ---- */
  jn("JB1", 1130, 720),
  c("ecap", "C8", 1130, 790, 90, "10µF", "Filter cap for V1 to V3. The sheet prints just \"10\"."),
  gnd("GC8", 1130, 840),
  c("resistor", "R14", 1310, 720, 0, "100K", "Dropping resistor to the supply of V1 to V3 (100M on the sheet, its first 0 filled in)."),
  jn("JB2", 1480, 720),
  c("ecap", "C9", 1480, 790, 90, "10µF", "Filter cap for the phase inverter. The sheet prints just \"10\"."),
  gnd("GC9", 1480, 840),
  c("resistor", "R15", 1760, 720, 0, "10K", "Dropping resistor to the phase inverter's supply (10M on the sheet)."),
  jn("JB3", 2030, 720),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 90, 980, 0, "AC plug", "Original 2-prong AC cord, marked 110 volts AC. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("fuse", "F1", 250, 920, 0, "?", "Mains fuse. The sheet draws only a circle with a wavy line in this lead, with no name or value: read as a fuse."),
  c("switch", "S1", 370, 920, 0, "On-off", "Power switch."),
  c("xfmr", "T1", 560, 980, 0, "T-40069", "Power transformer: 110V primary, rectifier winding, HV secondary with grounded center tap, heater winding. The sheet gives no secondary voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["F1", "F2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "Heaters" }] }),
  gnd("GCT", 660, 980, 270),
  jn("JL2", 700, 1050),
  jn("JL1", 760, 1030),
  c("lamp", "PL1", 730, 1110, 0, "Pilot", "Pilot lamp across the heater winding. The sheet gives no type."),
  c("block", "HT", 1000, 1040, 0, "V1–V6 heaters", "Heaters of V1 to V6, drawn only as two arrows. The sheet prints no voltage and shows no ground on this winding. These tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V7", 790, 980, 270, "5U4", "Full-wave rectifier; B+ is taken from its filament.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  jn("JR0", 910, 910),
  jn("JF1", 1130, 910),
  c("ecap", "C10", 1130, 980, 90, "10µF", "First filter cap, ahead of the field coil. The sheet prints just \"10\"."),
  gnd("GC10", 1130, 1030),
  c("choke", "L1", 1600, 910, 0, "Spk field", "The speaker's field coil, used as the filter choke.", { rating: "750Ω" }),
  jn("JF2", 2030, 910),
  c("ecap", "C11", 2030, 980, 90, "10µF", "Second filter cap: it feeds the power tubes and the rest of the amp. The sheet prints just \"10\"."),
  gnd("GC11", 2030, 1030),
  c("resistor", "R18", 2130, 980, 90, "20K", "Bleeder: steadies the supply and drains the filter caps (20M on the sheet).", { rating: "20W" }),
  gnd("GR18", 2130, 1030),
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
  // Microphone channel
  ...run("J1.T", "JI1", "V1.G"),
  ...run("J1.SW", "GJ1s"),
  ...run("J1.S", "GJ1"),
  ...run("JI1", "R1", "GR1"),
  ...run("V1.K", "JK1", "R2", "GR2"),
  ...run("JK1", [400, 260], "C1", "GC1"),
  ...run("V1.P", [330, 130], "JP1", "C2", [620, 130], "VR1.cw"),
  ...run("JP1", "R3", [470, 720], "JB1"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR1.w", "V2.G"),
  // Instrument channel
  ...run("J2.T", "R16", [260, 440], "JI2"),
  ...run("J2.S", "GJ2"),
  ...run("J3.T", "R17", [260, 560], "JI2"),
  ...run("J3.S", "GJ3"),
  ...run("JI2", [620, 500], "VR2.cw"),
  ...run("VR2.ccw", "GVR2"),
  ...run("VR2.w", [960, 560], [960, 200], "V3.G"),
  ...run("V2.K", "JK2", "R4", "GR4"),
  ...run("JK2", "JK3", "C3", "GC3"),
  ...run("JK3", [1040, 260], "V3.K"),
  // Mixed plates and tone control
  ...run("V2.P", [800, 130], "JP2", "JP3", "C5", "JG0", "JG1", "V4A.G"),
  ...run("V3.P", "JP2"),
  ...run("JP3", "R5", "JB1"),
  ...run("JP3", "~C4", "VR3.w"),
  ...run("VR3.ccw", [1290, 20], "JG0"),
  // Phase inverter
  ...run("JG1", "R6", "GR6"),
  ...run("V4A.K", "JK4", "V4B.K"),
  ...run("JK4", "R7.2"),
  ...run("R7.1", [1310, 340], "GR7"),
  ...run("V4A.P", [1410, 90], "JP4", "C6", "JG5", "V5.G1"),
  ...run("V4B.P", [1410, 570], "JP5", "C7", "JG6", "V6.G1"),
  ...run("JP4", "R8", "JPB", "R9", "JP5"),
  ...run("JPB", [1480, 330], "JB2"),
  ...run("V4B.G", [1630, 480], [1630, 240], "JDV"),
  // Power stage
  ...run("JG5", "R10", "JDV", "R11", "JGC", "R12", "JG6"),
  ...run("JGC", [1680, 350], "GGC"),
  ...run("JGC", "R13", "JKK"),
  ...run("V5.K", "JKK", "V6.K"),
  ...run("V5.G2", [2030, 80], "JSC", "JS6", "JB3"),
  ...run("V6.G2", "JS6"),
  ...run("JSC", "T2.CT"),
  ...run("V5.P", [1920, 0], [2090, 0], [2090, 330], "T2.P1"),
  ...run("V6.P", [1920, 660], [2090, 660], [2090, 370], "T2.P2"),
  ...run("T2.S1", [2270, 340], [2270, 330], "SPK.+"),
  ...run("T2.S2", [2270, 360], [2270, 370], "SPK.-"),
  // B+ line
  ...run("JB1", "R14", "JB2", "R15", "JB3", "JF2"),
  ...run("JB1", "C8", "GC8"),
  ...run("JB2", "C9", "GC9"),
  // Mains and power transformer
  ...run("AC.L", [180, 970], [180, 920], "F1", "S1", [450, 920], [450, 970], "T1.P1"),
  ...run("AC.N", [180, 990], [180, 1050], [450, 1050], [450, 990], "T1.P2"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.H1", "JL1", "HT.a"),
  ...run("T1.H2", "JL2", "HT.b"),
  ...run("JL2", "PL1", "JL1"),
  // Rectifier and filters
  ...run("T1.HV1", "V7.P2"),
  ...run("T1.HV2", "V7.P1"),
  ...run("T1.F1", "JR0", [910, 990], "V7.F1"),
  ...run("T1.F2", [870, 930], [870, 970], "V7.F2"),
  ...run("JR0", "JF1", "L1", "JF2"),
  ...run("JF1", "C10", "GC10"),
  ...run("JF2", "C11", "GC11"),
  ...run("JF2", [2130, 910], "R18", "GR18"),
];

const schematic: Schematic = {
  title: "Gibson EH-150 / EH-185",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1290, y: 990, width: 560, text: "The sheet numbers no parts and prints no voltages or pin numbers: the part numbers are ours, and the pins are the tubes' standard ones." },
    { id: "a2", x: 1290, y: 1060, width: 560, text: "The sheet writes thousands as \"M\" (100M = 100K)." },
    { id: "a3", x: 1290, y: 1110, width: 560, text: "Heaters (pins not on the sheet): 6SQ7 pins 7 and 8; 6N7 and 6L6 pins 2 and 7." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-eh-150",
  name: "EH-150 / EH-185",
  maker: "Gibson",
  family: "EH",
  code: "EH-150 / EH-185",
  years: "Around 1940",
  era: "40s EH series",
  summary:
    "The best-known of Gibson's early amps, sold with its electric Hawaiian and Spanish guitars. This version, whose drawing also turns up titled EH-185, has a microphone channel and two instrument inputs, each with its own volume, mixed in a pair of 6SQ7s that share a plate load. One tone control, a 6N7 paraphase inverter, two cathode-biased 6L6s and a 5U4. The speaker's 750Ω field coil is the filter choke.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a small scan of a one-page schematic with a handwritten \"EH-150\" and no date, and checked against a sharper copy of the same drawing titled \"Gibson Model EH-185\". The two agree part for part, so which model it was drawn for isn't certain; an EH-185 may differ. Gibson built several different EH-150 circuits: this is one of the later ones, by its tubes, and the years are ours. Check first: C6, a coupling cap printed \"1\" with no decimal point on either copy and read as .1µF like C4 and C7; the tone control's small cap C5 (.00075); and R14 (100K, its first 0 is filled in). The circle in the mains lead is read as a fuse, and the arrow at the microphone jack as a contact that grounds the tip with no plug. The sheet doesn't name the controls, and which end of the tone control is clockwise is our choice. It has no dots at wire crossings, but draws a hop wherever wires pass without joining. Capacitor values are read as µF; only C10's polarity is marked. The sheet gives no voltages, pin numbers (the standard ones are used), output transformer or speaker size. There is no layout.",
  sources: [{ file: "Amps1/Gibson/EH/EH-150.pdf", pages: "1", contains: ["schematic"] }, { file: "Amps1/Gibson/EH/EH-185.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 15W (not on the sheet)",
    preamp: "3 × 6SQ7, 6N7 (phase inverter)",
    powerTubes: "2 × 6L6 (push-pull, cathode biased)",
    rectifier: "5U4",
    bias: "cathode",
    controls: "Microphone volume, Instrument volume, Tone (unnamed on the sheet). Power switch",
    speaker: "Field coil, 750Ω field (size not on the sheet)",
    difficulty: 3,
    buildHours: "18–28",
    approxCost: "$500–900",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5U4",
    bias: "cathode",
    powerTube: "6L6",
    powerTubeCount: 2,
    board: "tagstrip",
    extraSteps: [
      {
        title: "Field coil or a substitute",
        body: "The speaker's 750Ω field is in series with B+, so the amp has no plate voltage unless it is connected. With a permanent-magnet speaker, fit a choke plus a power resistor that total about 750Ω, rated for the amp's whole current (20W or more for the resistor).",
        warning: "The field coil's leads carry the full supply voltage to the speaker. Insulate them well, and never unplug the speaker with the amp on.",
      },
      {
        title: "Ground the heater winding",
        body: "The sheet shows no ground on the heater winding. Give it one: a center tap if your transformer has it, or two 100Ω resistors from its ends to the chassis.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6L6",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 200,
    sharedCathodeResistor: true,
  }),
  mods: [
    {
      title: "Use a modern speaker",
      body: "Replace the field coil with a 750Ω, 20W or bigger power resistor and fit a permanent-magnet speaker. A choke with a smaller resistor in series hums less than the resistor alone.",
      patch: {
        removeParts: ["L1"],
        changeParts: [{ id: "SPK", set: { value: "Speaker", role: "Permanent-magnet speaker, matched to the output transformer." } }],
        addParts: [{ id: "mod-RF", kind: "resistor", x: 1600, y: 910, rot: 0, ref: "R19", value: "750", rating: "20W", role: "Takes the place of the speaker field." }],
        addWires: [
          { id: "mod-w1", a: "JF1.j", b: "mod-RF.1" },
          { id: "mod-w2", a: "mod-RF.2", b: "JF2.j" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 7,
    knobs: 3,
    extra: [
      { item: "Input jacks (one switched)", qty: 3 },
      { item: "Power switch (SPST)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
