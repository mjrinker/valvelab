/**
 * Gibson BA-15RV: transcribed from the one-page schematic Amps1/Gibson/Bass/BA-15rv.pdf
 * (schematic, tube location chart, voltage chart). Tube numbers and pins are the sheet's;
 * it numbers no other parts, so their reference designators are ours.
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
const eu1 = { P: "7", G: "8", K: "9" }; // 6EU7, one half
const eu2 = { P: "6", G: "5", K: "4" }; // 6EU7, other half
const v6 = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "315V", G2: "290V" } };

const F = 950; // filter string
const Y = 1120; // power transformer

const parts: Part[] = [
  /* ---- Channel 1 inputs ---- */
  c("jacksw", "J1", 70, -220, 0, "1", "Channel 1, first jack. With no plug in, its contact grounds the input.", { panel: "" }),
  jn("JJ1", 130, -200),
  jn("JJ1b", 130, -150),
  gnd("GJ1", 130, -130),
  jn("JA1", 190, -220),
  jn("JA1b", 190, -150),
  c("resistor", "R1", 160, -150, 0, "1M", "Channel 1 grid leak.", {}),
  c("resistor", "R2", 270, -220, 0, "100K", "Mixing resistor, channel 1 first jack."),
  c("jacksw", "J2", 70, -40, 0, "1", "Channel 1, second jack. With no plug in, its contact joins it to the first jack.", { panel: "" }),
  gnd("GJ2", 130, 0),
  c("resistor", "R3", 270, -40, 0, "100K", "Mixing resistor, channel 1 second jack."),
  jn("JG1", 350, -40),

  /* ---- Channel 2 inputs ---- */
  c("jacksw", "J3", 70, 300, 0, "2", "Channel 2, first jack. With no plug in, its contact grounds the input.", { panel: "" }),
  jn("JJ3", 130, 320),
  jn("JJ3b", 130, 370),
  gnd("GJ3", 130, 390),
  jn("JA2", 190, 300),
  jn("JA2b", 190, 370),
  c("resistor", "R5", 160, 370, 0, "1M", "Channel 2 grid leak."),
  c("resistor", "R6", 270, 300, 0, "100K", "Mixing resistor, channel 2 first jack."),
  c("jacksw", "J4", 70, 480, 0, "2", "Channel 2, second jack. With no plug in, its contact joins it to the first jack.", { panel: "" }),
  gnd("GJ4", 130, 520),
  c("resistor", "R7", 270, 480, 0, "100K", "Mixing resistor, channel 2 second jack."),
  jn("JG2", 350, 300),

  /* ---- First stages ---- */
  c("triode", "V1A", 460, -40, 0, "6EU7", "Channel 1 first stage. The sheet doesn't letter V1's halves.", { pinNums: eu2, voltages: { P: "170V", K: "1.5V" } }),
  c("triode", "V1B", 460, 300, 180, "6EU7", "Channel 2 first stage.", { ...flip, pinNums: eu1, voltages: { P: "170V" } }),
  jn("JK1a", 460, 90),
  jn("JK1b", 460, 150),
  c("ecap", "C1", 400, 90, 180, "20", "V1 cathode bypass."),
  c("resistor", "R4", 400, 150, 0, "1.5K", "Cathode resistor shared by both halves of V1."),
  jn("JK1g", 340, 150),
  gnd("GK1", 340, 180),
  jn("JP1", 560, -120),
  c("resistor", "R8", 560, -20, 90, "100K", "V1A plate load."),
  jn("JB1", 560, 130),
  nl("NB1", 580, 130, 0, "B+4"),
  c("resistor", "R9", 560, 280, 90, "100K", "V1B plate load."),
  jn("JP2", 560, 380),
  c("capacitor", "C2", 640, -120, 0, ".02", "Coupling cap to the channel 1 volume control."),
  c("capacitor", "C3", 640, 380, 0, ".02", "Coupling cap to the channel 2 volume control."),
  c("pot", "VR1", 740, -10, 90, "1M audio", "Volume 1, for channel 1 (the sheet doesn't name it).", { panel: "Volume 1" }),
  c("pot", "VR2", 740, 270, 90, "1M audio", "Volume 2, for channel 2 (the sheet doesn't name it). Its signal also feeds the reverb.", { mirror: true, panel: "Volume 2" }),
  jn("JVg", 740, 130),
  gnd("GVg", 720, 130, 90),
  c("resistor", "R10", 830, 60, 90, "270K", "Channel 1 mixing resistor."),
  jn("JMx", 830, 130),
  c("resistor", "R11", 830, 200, 90, "270K", "Channel 2 mixing resistor."),
  jn("JV2", 830, 270),

  /* ---- Second stage and bass control ---- */
  jn("JN", 920, -40),
  c("resistor", "R12", 920, -130, 90, "470K", "Feedback from V2B's plate to its grid, second half."),
  jn("JBa", 920, -220),
  jn("JBb", 920, -290),
  c("pot", "VR3", 820, -290, 180, "1M linear", "Bass control. As its resistance goes down, less of the low end is fed back, so there is more bass. One end isn't connected."),
  jn("JBw", 820, -220),
  gnd("GBw", 820, -190),
  c("capacitor", "C4", 870, -220, 0, ".005", "Bass control: takes the highs out of the feedback."),
  c("resistor", "R13", 980, -290, 0, "470K", "Feedback from V2B's plate to its grid, first half."),
  c("capacitor", "C5", 1040, -210, 90, ".01", "Keeps V2B's plate voltage out of the feedback path."),
  c("triode", "V2B", 1040, -40, 0, "6EU7", "Mixes the two channels and amplifies them.", { pinNums: eu1, voltages: { P: "137V", K: "1.2V" } }),
  jn("JP3", 1040, -130),
  c("resistor", "R14", 1130, -130, 0, "100K", "From V2B's plate to the reverb mixing point."),
  jn("JK2", 1040, 340),
  c("resistor", "R17", 1040, 410, 90, "1.5K", "Cathode resistor shared by V2B and V3B."),
  gnd("GR17", 1040, 460),
  jn("JM", 1220, -130),
  jn("JM2", 1220, 130),
  c("resistor", "R15", 1220, 220, 90, "100K", "Plate load shared by V2B and V3B."),
  nl("NR15", 1220, 270, 90, "B+4"),

  /* ---- Treble control, third stage ---- */
  c("capacitor", "C6", 1300, -130, 0, ".01", "Coupling cap to V3A."),
  jn("JT1", 1390, -130),
  c("pot", "VR4", 1390, -10, 90, "500K", "Treble control. C7 takes more of the highs to ground as it is turned down.", { panel: "Treb." }),
  jn("JT2", 1470, -130),
  c("capacitor", "C7", 1470, -70, 90, ".005", "Treble control cap."),
  jn("JTg", 1390, 60),
  gnd("GTg", 1390, 80),
  c("resistor", "R16", 1500, 60, 0, "1.5K", "V3A cathode resistor."),
  c("triode", "V3A", 1580, -130, 0, "6EU7", "Makes up for the loss in the mixing and tone controls. The sheet doesn't letter V3's halves.", { pinNums: eu1, voltages: { P: "155V", K: "1.25V" } }),
  c("triode", "V3B", 1480, 240, 0, "6EU7", "Reverb recovery: its plate and cathode share V2B's resistors, which mixes the reverb into the signal.", { pinNums: eu2, voltages: { P: "136V", K: "1.2V" } }),

  /* ---- Phase inverter ---- */
  jn("JP4", 1680, -210),
  c("resistor", "R22", 1680, -130, 90, "100K", "V3A plate load."),
  nl("NR22", 1680, -80, 90, "B+3"),
  c("capacitor", "C10", 1770, -210, 0, ".005", "Coupling cap to the phase inverter."),
  jn("JG4", 1860, -210),
  c("resistor", "R23", 1860, -120, 90, "1M", "V4A grid leak."),
  c("triode", "V4A", 1980, -210, 0, "12AU7A", "Phase inverter (cathodyne): equal and opposite signals come off its plate and its cathode.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "145V", G: "83V", K: "89V" } }),
  c("resistor", "R24", 1980, -100, 90, "1.5K", "V4A bias resistor."),
  jn("JK4", 1980, -40),
  c("resistor", "R25", 1980, 30, 90, "56K", "V4A cathode load."),
  gnd("GR25", 1980, 80),
  jn("JP5", 2080, -290),
  c("resistor", "R26", 2080, -210, 90, "56K", "V4A plate load."),
  nl("NR26", 2080, -160, 90, "B+3"),
  c("capacitor", "C11", 2180, -290, 0, ".02", "Coupling cap to V5."),
  c("capacitor", "C12", 2180, 210, 0, ".02", "Coupling cap to V6."),

  /* ---- Power stage ---- */
  jn("JG5", 2270, -290),
  c("resistor", "R27", 2270, -190, 90, "220K", "V5 grid leak."),
  jn("JGa", 2270, -100),
  jn("JGb", 2270, -40),
  gnd("GGb", 2250, -40, 90),
  c("resistor", "R28", 2270, 90, 90, "220K", "V6 grid leak."),
  jn("JG6", 2270, 210),
  c("ecap", "C13", 2380, -100, 180, "20", "Power tube cathode bypass."),
  c("resistor", "R29", 2380, -40, 0, "250Ω", "Cathode resistor shared by the two power tubes."),
  jn("JK5", 2490, -100),
  jn("JK6", 2490, -40),
  c("pentode", "V5", 2490, -290, 0, "6V6GT", "One of two push-pull power tubes, cathode biased.", { ...v6, voltages: { ...v6.voltages, K: "18V" } }),
  c("pentode", "V6", 2490, 210, 180, "6V6GT", "One of two push-pull power tubes, cathode biased.", { ...flip, ...v6 }),
  jn("JS", 2570, -40),
  nl("NS", 2590, -40, 0, "B+2"),
  nl("NT2", 2740, -40, 180, "B+1"),
  c("xfmr", "T2", 2860, -40, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  jn("JSg", 2940, -20),
  gnd("GSg", 2940, 10),
  c("speaker", "SPK", 3020, -40, 0, "Speaker", "Speaker. The sheet gives no size or impedance."),

  /* ---- Reverb ---- */
  c("triode", "V2A", 960, 640, 0, "6EU7", "Reverb preamp. It is fed from channel 2 only.", { pinNums: eu2, voltages: { P: "96V", K: "1.15V" } }),
  c("resistor", "R18", 960, 750, 90, "4.7K", "V2A cathode resistor."),
  gnd("GR18", 960, 800),
  jn("JPr", 1100, 560),
  c("resistor", "R19", 1100, 490, 90, "470K", "V2A plate load."),
  nl("NR19", 1100, 440, 270, "B+4"),
  c("capacitor", "C8", 1180, 560, 0, ".01", "Coupling cap to the reverb driver."),
  jn("JGr", 1260, 560),
  c("resistor", "R20", 1260, 640, 90, "470K", "V4B grid leak."),
  gnd("GR20", 1260, 690),
  c("triode", "V4B", 1380, 560, 0, "12AU7A", "Reverb driver.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "222V", K: "8V" } }),
  c("resistor", "R21", 1380, 670, 90, "1K", "V4B cathode resistor."),
  gnd("GR21", 1380, 720),
  c("xfmr", "T3", 1560, 580, 0, "Reverb", "Reverb driver transformer. The sheet gives no part number.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "" }, { side: "R", pins: ["S1", "S2"], label: "" }] }),
  nl("NT3", 1490, 650, 90, "B+3"),
  jn("JTi", 1650, 590),
  c("block", "TANK", 1760, 580, 0, "Reverb tank", "Spring reverb tank. Both of its coils' lower ends are drawn joined to its case.", { blockPins: [{ name: "in", side: "L", label: "in" }, { name: "inG", side: "L", label: "" }, { name: "out", side: "R", label: "out" }, { name: "outG", side: "R", label: "" }, { name: "case", side: "B", label: "case" }] }),
  jn("JTc", 1750, 680),
  jn("JCo", 1830, 590),
  jn("JTo", 1850, 570),
  c("switch", "SW2", 1900, 480, 0, "Reverb off", "Reverb switch (probably a foot switch; the sheet marks only Off). Closed, it shorts the tank's output.", { panel: "" }),
  jn("JSw", 1950, 590),
  jn("JR1", 2020, 570),
  c("pot", "VR5", 2020, 640, 90, "50K", "Reverb control, wired as a variable resistor across the tank's output: the lower its resistance, the less reverb."),
  jn("JRg", 2020, 700),
  gnd("GRg", 2020, 720),
  jn("JR2", 2100, 570),
  c("capacitor", "C9", 2180, 570, 0, ".001", "Takes the highest frequencies out of the reverb."),
  gnd("GC9", 2240, 590),

  /* ---- Mains ---- */
  c("acin", "AC", 120, 1100, 0, "117V AC", "AC cord, 50–60 cycles, drawn with two wires: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, 1150),
  c("fuse", "F1", 320, Y - 40, 0, "2 Amp", "Mains fuse."),
  c("switch", "SW1", 320, Y + 60, 0, "Power", "Mains switch.", { panel: "" }),
  jn("JL", 680, Y - 40),
  jn("JNp", 720, Y - 20),
  c("spdt", "SW3", 600, Y + 130, 0, "Polarity", "Polarity switch: connects C18 to one side of the mains or the other.", { panel: "" }),
  c("capacitor", "C18", 500, Y + 130, 0, ".02", "Polarity cap from one side of the mains to the chassis (a \"death cap\"): leave it out of a modern build."),
  gnd("GC18", 440, Y + 160),
  c("xfmr", "T1", 900, Y, 0, "Power", "Power transformer: primary with a grounded shield; rectifier winding; HV secondary with a grounded center tap; heater winding with one side grounded. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "117V" }, { side: "L", pins: ["SH"], label: "Shield" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "Heaters" }] }),
  gnd("GSH", 810, Y + 10, 90),
  gnd("GCT", 970, Y, 270),
  nl("NHa", 990, Y + 50, 0, "HTR"),
  gnd("GHb", 970, Y + 70, 270),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V7", 1130, F - 30, 0, "5Y3GT", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" }, voltages: { P2: "320V AC" } }),
  jn("JR", 1140, Y - 50),
  jn("JF0", 1260, F),
  nl("NF0", 1260, F - 30, 270, "B+1", "325V"),
  c("ecap", "C14", 1260, F + 50, 90, "20", "First filter (reservoir) cap. It feeds the power tubes' plates."),
  gnd("GC14", 1260, F + 90),
  c("resistor", "R30", 1370, F, 0, "2.2K", "Dropping resistor to the power tubes' screens. The sheet shows no decimal point.", { rating: "5W" }),
  jn("JF1", 1480, F),
  nl("NF1", 1480, F - 30, 270, "B+2", "290V"),
  c("ecap", "C15", 1480, F + 50, 90, "10", "Filter cap for the screens."),
  gnd("GC15", 1480, F + 90),
  c("resistor", "R31", 1590, F, 0, "4.7K", "Dropping resistor to V3A and V4.", { rating: "1W" }),
  jn("JF2", 1700, F),
  nl("NF2", 1700, F - 30, 270, "B+3", "235V"),
  c("ecap", "C16", 1700, F + 50, 90, "10", "Filter cap for V3A and V4."),
  gnd("GC16", 1700, F + 90),
  c("resistor", "R32", 1810, F, 0, "6.8K", "Dropping resistor to V1, V2 and V3B."),
  jn("JF3", 1920, F),
  nl("NF3", 1920, F - 30, 270, "B+4", "222V"),
  c("ecap", "C17", 1920, F + 50, 90, "10", "Filter cap for V1, V2 and V3B."),
  gnd("GC17", 1920, F + 90),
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
  // Channel 1 inputs
  ...run("J1.SW", [130, -240], "JJ1", "JJ1b", "GJ1"),
  ...run("J1.S", "JJ1"),
  ...run("JJ1b", "R1", "JA1b"),
  ...run("J1.T", "JA1", "R2", [350, -220], "JG1", "V1A.G"),
  ...run("JA1", "JA1b", [190, -60], "J2.SW"),
  ...run("J2.T", "R3", "JG1"),
  ...run("J2.S", [130, -20], "GJ2"),
  // Channel 2 inputs
  ...run("J3.SW", [130, 280], "JJ3", "JJ3b", "GJ3"),
  ...run("J3.S", "JJ3"),
  ...run("JJ3b", "R5", "JA2b"),
  ...run("J3.T", "JA2", "R6", "JG2", "V1B.G"),
  ...run("JA2", "JA2b", [190, 460], "J4.SW"),
  ...run("J4.T", "R7", [350, 480], "JG2"),
  ...run("J4.S", [130, 500], "GJ4"),
  // First stages
  ...run("V1A.K", "JK1a", "JK1b", "V1B.K"),
  ...run("JK1a", "C1", [340, 90], "JK1g", "R4", "JK1b"),
  ...run("JK1g", "GK1"),
  ...run("V1A.P", [460, -120], "JP1", "C2", [740, -120], "VR1.cw"),
  ...run("V1B.P", [460, 380], "JP2", "C3", [740, 380], "VR2.cw"),
  ...run("JP1", "R8", "JB1", "R9", "JP2"),
  ...run("JB1", "NB1"),
  ...run("VR1.ccw", "JVg", "VR2.ccw"),
  ...run("JVg", "GVg"),
  ...run("VR1.w", [830, -10], "R10", "JMx", "R11", "JV2", "VR2.w"),
  // Second stage and bass control
  ...run("JMx", [920, 130], "JN", "V2B.G"),
  ...run("JN", "~R12", "JBa", "JBb", "R13", [1040, -290], "C5", "JP3"),
  ...run("VR3.cw", "JBb"),
  ...run("VR3.w", "JBw", "GBw"),
  ...run("JBw", "C4", "JBa"),
  ...run("V2B.P", "JP3", "R14", "JM", "C6", "JT1", "JT2", "V3A.G"),
  ...run("V2B.K", "JK2", "R17", "GR17"),
  ...run("JK2", [1480, 340], "V3B.K"),
  ...run("JM", "JM2", "R15", "NR15"),
  ...run("V3B.P", [1480, 130], "JM2"),
  // Treble control, third stage
  ...run("JT1", "VR4.cw"),
  ...run("JT2", "C7", [1470, -10], "VR4.w"),
  ...run("VR4.ccw", "JTg", "GTg"),
  ...run("JTg", "R16", [1580, 60], "V3A.K"),
  // Phase inverter
  ...run("V3A.P", [1580, -210], "JP4", "C10", "JG4", "V4A.G"),
  ...run("JP4", "R22", "NR22"),
  ...run("JG4", "R23", [1860, -40], "JK4"),
  ...run("V4A.K", "R24", "JK4", "R25", "GR25"),
  ...run("V4A.P", [1980, -290], "JP5", "C11", "JG5", "V5.G1"),
  ...run("JP5", "R26", "NR26"),
  ...run("JK4", [2080, -40], [2080, 210], "C12", "JG6", "V6.G1"),
  // Power stage
  ...run("JG5", "R27", "JGa", "JGb", "R28", "JG6"),
  ...run("JGb", "GGb"),
  ...run("JGa", "~C13", "JK5"),
  ...run("JGb", "R29", "JK6"),
  ...run("V5.K", "JK5", "JK6", "V6.K"),
  ...run("V5.G2", [2570, -300], "JS", [2570, 220], "V6.G2"),
  ...run("JS", "NS"),
  ...run("V5.P", [2490, -370], [2770, -370], [2770, -60], "T2.P1"),
  ...run("V6.P", [2490, 290], [2770, 290], [2770, -20], "T2.P2"),
  ...run("NT2", "T2.CT"),
  ...run("T2.S1", [2960, -50], [2960, -60], "SPK.+"),
  ...run("T2.S2", [2920, -30], [2920, -20], "JSg", "SPK.-"),
  ...run("JSg", "GSg"),
  // Reverb
  ...run("JV2", [830, 640], "V2A.G"),
  ...run("V2A.K", "R18", "GR18"),
  ...run("V2A.P", [960, 560], "JPr", "C8", "JGr", "V4B.G"),
  ...run("NR19", "R19", "JPr"),
  ...run("JGr", "R20", "GR20"),
  ...run("V4B.K", "R21", "GR21"),
  ...run("V4B.P", [1380, 500], [1490, 500], [1490, 570], "T3.P1"),
  ...run("T3.P2", [1490, 590], "NT3"),
  ...run("T3.S1", "TANK.in"),
  ...run("T3.S2", "JTi", "TANK.inG"),
  ...run("JTi", [1650, 680], "JTc", "TANK.case"),
  ...run("JTc", [1830, 680], "JCo"),
  ...run("TANK.outG", "JCo", "JSw"),
  ...run("TANK.out", "JTo", "JR1", "JR2", "C9", [2240, 570], "GC9"),
  ...run("JTo", [1850, 480], "SW2", [1950, 480], "JSw"),
  ...run("JSw", [1950, 700], "JRg", "GRg"),
  ...run("JR1", "VR5.cw"),
  ...run("VR5.ccw", "JRg"),
  ...run("VR5.w", [2100, 640], "JR2"),
  ...run("JR2", [2100, 420], [1400, 420], [1400, 240], "V3B.G"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", [200, 1090], [200, Y - 40], "F1", "JL", "T1.P1"),
  ...run("AC.N", [200, 1110], [200, Y + 60], "SW1", [480, Y + 60], [480, Y - 20], "JNp", "T1.P2"),
  ...run("JL", [680, Y + 120], "SW3.A"),
  ...run("JNp", [720, Y + 140], "SW3.B"),
  ...run("SW3.C", "~C18", [440, Y + 130], "GC18"),
  ...run("T1.SH", "GSH"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.H1", "NHa"),
  ...run("T1.H2", "GHb"),
  // Rectifier and filters
  ...run("T1.R1", [1120, Y - 70], "V7.F1"),
  ...run("T1.R2", "JR", "V7.F2"),
  ...run("T1.HV1", [1030, Y - 20], [1030, F - 100], [1150, F - 100], "V7.P2"),
  ...run("T1.HV2", [1060, Y + 20], [1060, F - 80], [1110, F - 80], "V7.P1"),
  ...run("JR", [1200, Y - 50], [1200, F], "JF0", "R30", "JF1", "R31", "JF2", "R32", "JF3"),
  ...run("NF0", "JF0", "C14", "GC14"),
  ...run("NF1", "JF1", "C15", "GC15"),
  ...run("NF2", "JF2", "C16", "GC16"),
  ...run("NF3", "JF3", "C17", "GC17"),
];

const schematic: Schematic = {
  title: "Gibson BA-15RV",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 2180, y: F - 80, width: 720, text: "DC voltages measured to chassis with an 11 meg./volt V.T.V.M. (from the sheet's voltage chart)." },
    { id: "a1", x: 2180, y: F, width: 720, text: "Heaters (HTR; the other side is grounded): 6EU7 pins 1 and 2; 12AU7A pins 4 and 5 together, and 9; 6V6GT pins 2 and 7." },
    { id: "a2", x: 2180, y: F + 90, width: 720, text: "Tube numbers and pins are the sheet's. It numbers no other parts: those numbers, the supply labels and the volume controls' names are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ba-15rv",
  name: "BA-15RV",
  maker: "Gibson",
  family: "BA-15",
  code: "BA-15RV",
  years: "1960s",
  era: "60s BA series",
  summary:
    "A small 1960s bass combo with reverb. Two channels with a volume control each share Bass and Treble controls, and channel 2 also feeds a spring reverb. A 12AU7A splits the phase for two cathode-biased 6V6GTs, with a tube rectifier.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page Gibson schematic titled \"BA-15RV\", with a voltage chart and a tube location chart; it has no date, and the 1960s are our guess from its tubes. Check first: R30, printed \"22K\" with a gap but no decimal point and read as 2.2K, because the chart's drop from 325V to 290V rules out 22K; V7's plate voltages (320V AC, smudged). The Reverb control's wiper is drawn joined to its top end, so it works as a variable load on the tank. The Reverb switch is marked only \"Off\". Dots where the tank's leads cross its dashed outline are read as connections to its case, which would ground the driver side. The sheet doesn't name the volume controls, letter the halves of V1 and V3, or give output power, speaker or transformer details.",
  sources: [{ file: "Amps1/Gibson/Bass/BA-15rv.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 12–15W (not on the sheet)",
    preamp: "3 × 6EU7, 12AU7A (inverter and reverb driver)",
    powerTubes: "2 × 6V6GT (push-pull, cathode bias)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Two volumes, Bass, Treble, Reverb, reverb switch, polarity switch, power switch",
    speaker: "Not on the sheet",
    difficulty: 3,
    buildHours: "25–35",
    approxCost: "$450–750",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3GT",
    bias: "cathode",
    powerTube: "6V6GT",
    powerTubeCount: 2,
    board: "tagstrip",
    reverb: true,
    deathCap: true,
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 250,
    sharedCathodeResistor: true,
    typicalCathode: "18V",
    typicalPlate: "315V",
  }),
  mods: [
    {
      title: "Remove the polarity cap",
      body: "With a grounded 3-prong cord, C18 and the polarity switch do nothing useful, and if C18 shorts it puts mains voltage on the chassis. Take both out.",
      patch: { removeParts: ["C18", "GC18", "SW3"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 3,
    noval: 4,
    knobs: 5,
    reverbTank: true,
    extra: [{ item: "Input jacks, switched", qty: 4 }],
  }),
  schematic,
};

export default entry;
