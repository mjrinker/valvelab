/**
 * Gibson Thor Bass Amplifier: transcribed from Gibson's one-page sheet (Dwg. No. 1)
 * Amps1/Gibson/Bass/Thor Bass.pdf (schematic, voltage chart, parts list). Tubes, pins,
 * controls, transformers, diodes and filter cans are numbered as on the sheet; R numbers,
 * C3 and up and the fuse, lamp and jacks are ours.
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
const ca7 = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+420V", G2: "+415V" } };
const s1 = { poles: 1, throws: 3, link: "sw1", throwNames: ["Off", "On (A)", "On (B)"] };

const parts: Part[] = [
  /* ---- Inputs and first stage ---- */
  c("jacksw", "J1", 70, 0, 0, "Input 1", "Input jack #1. With no plug in, its contact grounds the input.", { panel: "" }),
  jn("JJ1", 130, 20),
  gnd("GJ1", 130, 40),
  c("jack", "J2", 70, 180, 0, "Input 2", "Input jack #2.", { panel: "" }),
  gnd("GJ2", 100, 230),
  c("resistor", "R1", 220, 0, 0, "100K", "Input 1 mixing resistor."),
  c("resistor", "R2", 220, 180, 0, "100K", "Input 2 mixing resistor."),
  jn("JM", 300, 0),
  jn("JG1", 360, 0),
  c("resistor", "R3", 360, 80, 90, "470K", "V1A grid leak."),
  gnd("GR3", 360, 130),
  c("triode", "V1A", 460, 0, 0, "6EU7", "Input preamp: the first stage.", { pinNums: eu1, voltages: { P: "+93V", K: "+.85V" } }),
  jn("JK1", 460, 90),
  c("resistor", "R4", 460, 150, 90, "3.3K", "V1A cathode resistor."),
  gnd("GR4", 460, 200),
  c("ecap", "C3", 530, 150, 90, "10", "V1A cathode bypass."),
  gnd("GC3", 530, 200),
  jn("JP1", 460, -100),
  c("resistor", "R5", 460, -160, 90, "47K", "V1A plate load."),
  nl("NR5", 460, -210, 270, "B+4"),
  c("capacitor", "C4", 570, -100, 0, ".022", "Coupling cap to the tone controls."),

  /* ---- Tone and volume controls ---- */
  jn("JT1", 730, -100),
  c("resistor", "R6", 730, -10, 90, "220K", "Feeds the Bass control."),
  jn("JT2", 730, 70),
  c("capacitor", "C5", 620, 120, 90, ".01", "Bass control: takes mids and highs to ground above VR1."),
  gnd("GC5", 620, 160),
  c("pot", "VR1", 730, 150, 90, "2M linear", "Bass control."),
  jn("JT3", 730, 220),
  c("capacitor", "C6", 620, 280, 90, ".0047", "Bass control: takes mids and highs to ground below VR1."),
  gnd("GC6", 620, 330),
  c("resistor", "R7", 730, 280, 90, "22K", "Bottom of the Bass control."),
  gnd("GR7", 730, 330),
  c("resistor", "R8", 830, 150, 0, "100K", "Mixes the Bass control's signal with the Treble control's."),
  c("capacitor", "C7", 810, -100, 0, "500 mmf", "Passes only the highs to the Treble control."),
  c("pot", "VR2", 890, -20, 90, "2M audio", "Treble control."),
  c("capacitor", "C8", 890, 50, 90, ".0047", "Takes the highs to ground at the bottom of the Treble control."),
  gnd("GC8", 890, 90),
  jn("JV", 960, 150),
  c("pot", "VR3", 960, 230, 90, "1M linear", "Volume control."),
  gnd("GVR3", 960, 280),

  /* ---- Voltage amp ---- */
  jn("JG2", 1040, 230),
  c("resistor", "R9", 1040, 300, 90, "100K", "V1B grid leak."),
  gnd("GR9", 1040, 350),
  c("triode", "V1B", 1140, 230, 0, "6EU7", "Voltage amp: makes up for the loss in the tone controls.", { pinNums: eu2, voltages: { P: "+135V", K: "+1.3V" } }),
  c("resistor", "R10", 1140, 330, 90, "4.7K", "V1B cathode resistor, not bypassed.", { rating: "5%" }),
  gnd("GR10", 1140, 380),
  jn("JP2", 1140, 140),
  c("resistor", "R11", 1140, 80, 90, "100K", "V1B plate load."),
  nl("NR11", 1140, 30, 270, "B+3"),
  c("capacitor", "C9", 1220, 140, 0, ".047", "Coupling cap to the phase inverter."),
  jn("JC9", 1300, 140),
  c("capacitor", "C10", 1300, 200, 90, "500 mmf", "Takes the highest frequencies to ground."),
  gnd("GC10", 1300, 250),
  c("resistor", "R12", 1390, 140, 0, "470K", "In series with V2B's grid."),

  /* ---- Phase inverter ---- */
  jn("JG8", 1480, 140),
  c("resistor", "R13", 1480, 40, 90, "1M", "V2B grid resistor."),
  jn("JT", 1480, -60),
  c("resistor", "R14", 1480, -160, 90, "1M", "V2A grid resistor."),
  jn("JG5", 1480, -260),
  c("resistor", "R15", 1570, -60, 0, "820Ω", "V2 bias resistor."),
  c("resistor", "R16", 1390, -60, 0, "6.8K", "Shared tail resistor of the phase inverter."),
  jn("JX", 1300, -260),
  c("capacitor", "C11", 1390, -260, 0, ".1", "Brings the feedback to V2A's grid, and grounds it for the guitar signal."),
  jn("JX2", 1380, -480),
  c("resistor", "R17", 1380, -420, 90, "2.2K", "With R18, sets the amount of feedback."),
  gnd("GR17", 1380, -370),
  jn("JX3", 1470, -480),
  c("capacitor", "C12", 1470, -420, 90, ".1", "Takes highs out of the feedback, so the amp keeps more of them."),
  gnd("GC12", 1470, -370),
  c("resistor", "R18", 1620, -480, 0, "56K", "Negative feedback from the speakers."),
  c("triode", "V2A", 1650, -260, 0, "6EU7", "Phase inverter (long-tailed pair), the half that gets the feedback.", { pinNums: eu2, voltages: { P: "+242V", K: "+20V" } }),
  c("triode", "V2B", 1650, 140, 180, "6EU7", "Phase inverter, the half that gets the signal.", { ...flip, pinNums: eu1, voltages: { P: "+260V" } }),
  jn("JK2", 1650, -60),
  jn("JP3", 1740, -340),
  c("resistor", "R19", 1740, -260, 90, "100K", "V2A plate load."),
  nl("NR19", 1740, -210, 90, "B+2"),
  jn("JP4", 1740, 220),
  c("resistor", "R20", 1740, 150, 90, "82K", "V2B plate load: lower than R19, to even out the two halves."),
  nl("NR20", 1740, 100, 270, "B+2"),
  c("capacitor", "C13", 1830, -340, 0, ".047", "Coupling cap to V3."),
  c("capacitor", "C14", 1830, 220, 0, ".047", "Coupling cap to V4."),

  /* ---- Output stage ---- */
  jn("JG3", 1920, -340),
  c("resistor", "R21", 1920, -200, 90, "220K", "V3 grid leak, to the bias supply."),
  jn("JBi", 1920, -60),
  nl("NBi", 1900, -60, 180, "BIAS"),
  c("resistor", "R22", 1920, 90, 90, "220K", "V4 grid leak, to the bias supply."),
  jn("JG4", 1920, 220),
  c("resistor", "R23", 2010, -340, 0, "1.5K", "V3 grid stopper."),
  c("resistor", "R24", 2010, 220, 0, "1.5K", "V4 grid stopper."),
  c("pentode", "V3", 2150, -340, 0, "6CA7", "One of two push-pull power tubes, fixed bias. Its suppressor grid (pin 1) is grounded.", ca7),
  c("pentode", "V4", 2150, 220, 180, "6CA7", "One of two push-pull power tubes, fixed bias. Its suppressor grid (pin 1) is grounded.", { ...flip, ...ca7 }),
  gnd("GV3", 2150, -270),
  gnd("GV4", 2150, 150, 180),
  jn("JS", 2250, -60),
  c("resistor", "R25", 2170, -60, 0, "1K", "Screen resistor shared by the two power tubes.", { rating: "2W" }),
  nl("NR25", 2120, -60, 180, "B+1"),
  nl("NT2", 2340, -60, 180, "B+1"),
  c("xfmr", "T2", 2440, -60, 0, "955-003623", "Output transformer. The sheet gives no impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  gnd("GT2", 2520, -20),
  jn("JO", 2570, -70),
  c("speaker", "SPK1", 2680, -50, 0, "10\"", "One of two 10-inch speakers in series. The sheet gives no impedance."),
  c("speaker", "SPK2", 2680, 60, 0, "10\"", "One of two 10-inch speakers in series."),
  gnd("GSPK", 2620, 110),

  /* ---- Mains ---- */
  c("acin", "AC", 120, 700, 0, "117V AC", "AC cord, drawn as a two-prong plug: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, 750),
  c("fuse", "F1", 300, 690, 0, "2 Amp", "Mains fuse, slow-blow."),
  c("mswitch", "SW1A", 440, 690, 0, "Power", "Power half of the On/Off Polarity switch: off, or on with either polarity. The sheet draws it in the off position.", { ...s1, panel: "" }),
  jn("JH1", 540, 690),
  jn("JH2", 540, 710),
  jn("JH3", 540, 850),
  jn("JN1", 600, 770),
  jn("JN2", 850, 770),
  c("mswitch", "SW1B", 690, 830, 0, "Polarity", "Polarity half of the switch: connects C15 to one side of the mains or the other.", { ...s1, mirror: true, panel: "" }),
  c("capacitor", "C15", 790, 870, 90, ".022", "Polarity cap from one side of the mains to the chassis (a \"death cap\"): leave it out of a modern build."),
  c("lamp", "PL1", 690, 960, 0, "Pilot", "Pilot light, a mains-voltage neon lamp."),
  gnd("GC15", 790, 910),
  c("xfmr", "T1", 960, 700, 0, "954-003622", "Power transformer: primary; HV secondary with a grounded center tap; 6.3V heater winding with one side grounded. The sheet gives no HV rating or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "6.3V" }] }),
  gnd("GCT", 1030, 670, 270),
  nl("NH", 1050, 720, 0, "HTR"),
  gnd("GH", 1030, 740, 270),

  /* ---- Bias supply ---- */
  jn("JHV", 1060, 650),
  c("resistor", "R26", 1160, 520, 0, "220K", "Feeds the bias rectifier from the HV winding."),
  c("diode", "D3", 1270, 520, 180, "919-003517", "Bias rectifier diode."),
  jn("JB1", 1370, 520),
  c("resistor", "R27", 1370, 580, 90, "56K", "With R26, sets the bias voltage."),
  gnd("GR27", 1370, 630),
  jn("JB2", 1470, 520),
  c("ecap", "C16", 1470, 580, 270, "50 Mfd", "Bias filter cap. The supply is negative, so its + end goes to ground.", { rating: "50V" }),
  gnd("GC16", 1470, 630),
  nl("NB2", 1530, 520, 0, "BIAS", "-34V"),

  /* ---- High voltage ---- */
  c("diode", "D1", 1160, 650, 0, "SA 1045", "HV rectifier diode. D1 and D2 are one dual unit, a Semtech SA 1045 (Gibson 919-012414)."),
  c("diode", "D2", 1160, 790, 0, "SA 1045", "HV rectifier diode, the other half of the dual unit."),
  jn("JD", 1260, 790),
  jn("JF0", 1340, 790),
  c("ecap", "C1A", 1340, 850, 90, "20", "First filter (reservoir) cap, in the can C1.", { rating: "475V" }),
  gnd("GC1A", 1340, 900),
  c("choke", "L1", 1450, 790, 0, "956-003624", "Filter choke. The sheet gives no rating."),
  jn("JF1", 1560, 790),
  nl("NF1", 1560, 760, 270, "B+1", "+450V"),
  c("ecap", "C1B", 1560, 850, 90, "20", "Filter cap for the power tubes, in the can C1.", { rating: "475V" }),
  gnd("GC1B", 1560, 900),
  c("resistor", "R28", 1670, 790, 0, "47K", "Dropping resistor to the phase inverter."),
  jn("JF2", 1780, 790),
  nl("NF2", 1780, 760, 270, "B+2", "+335V"),
  c("ecap", "C1C", 1780, 850, 90, "20", "Filter cap for V2, in the can C1.", { rating: "475V" }),
  gnd("GC1C", 1780, 900),
  c("resistor", "R29", 1890, 790, 0, "330K", "Dropping resistor to V1B."),
  jn("JF3", 2000, 790),
  nl("NF3", 2000, 760, 270, "B+3", "+173V"),
  c("ecap", "C2A", 2000, 850, 90, "20", "Filter cap for V1B, in the can C2.", { rating: "475V" }),
  gnd("GC2A", 2000, 900),
  c("resistor", "R30", 2110, 790, 0, "220K", "Dropping resistor to V1A."),
  jn("JF4", 2220, 790),
  nl("NF4", 2220, 760, 270, "B+4", "+110V"),
  c("ecap", "C2BC", 2220, 850, 90, "40", "Filter cap for V1A: two 20 Mfd sections of the can C2 in parallel.", { rating: "475V" }),
  gnd("GC2BC", 2220, 900),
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
  ...run("J1.SW", [130, -20], "JJ1", "GJ1"),
  ...run("J1.S", "JJ1"),
  ...run("J1.T", "R1", "JM", "JG1", "V1A.G"),
  ...run("J2.T", "R2", [300, 180], "JM"),
  ...run("J2.S", "GJ2"),
  ...run("JG1", "R3", "GR3"),
  ...run("V1A.K", "JK1", "R4", "GR4"),
  ...run("JK1", [530, 90], "C3", "GC3"),
  ...run("NR5", "R5", "JP1", "V1A.P"),
  ...run("JP1", "C4", "JT1", "C7", [890, -100], "VR2.cw"),
  // Tone and volume controls
  ...run("JT1", "R6", "JT2", "VR1.cw"),
  ...run("JT2", [620, 70], "C5", "GC5"),
  ...run("VR1.ccw", "JT3", "R7", "GR7"),
  ...run("JT3", [620, 220], "C6", "GC6"),
  ...run("VR1.w", "R8", "JV", "VR3.cw"),
  ...run("VR2.ccw", "C8", "GC8"),
  ...run("VR2.w", [960, -20], "JV"),
  ...run("VR3.ccw", "GVR3"),
  ...run("VR3.w", "JG2", "V1B.G"),
  // Voltage amp
  ...run("JG2", "R9", "GR9"),
  ...run("V1B.K", "R10", "GR10"),
  ...run("NR11", "R11", "JP2", "V1B.P"),
  ...run("JP2", "C9", "JC9", "R12", "JG8", "V2B.G"),
  ...run("JC9", "C10", "GC10"),
  // Phase inverter
  ...run("JG8", "~R13", "JT", "~R14", "JG5", "V2A.G"),
  ...run("JX", [1300, -60], "R16", "JT", "R15", "JK2"),
  ...run("JX", "C11", "JG5"),
  ...run("V2A.K", "JK2", "V2B.K"),
  ...run("JX", [1300, -480], "JX2", "JX3", "R18", [2570, -480], "JO"),
  ...run("JX2", "R17", "GR17"),
  ...run("JX3", "C12", "GC12"),
  ...run("V2A.P", [1650, -340], "JP3", "C13", "JG3", "R23", "V3.G1"),
  ...run("V2B.P", [1650, 220], "JP4", "C14", "JG4", "R24", "V4.G1"),
  ...run("JP3", "R19", "NR19"),
  ...run("NR20", "R20", "JP4"),
  // Output stage
  ...run("JG3", "R21", "JBi", "R22", "JG4"),
  ...run("JBi", "NBi"),
  ...run("V3.K", "GV3"),
  ...run("V4.K", "GV4"),
  ...run("V3.G2", [2250, -350], "JS", [2250, 230], "V4.G2"),
  ...run("NR25", "R25", "JS"),
  ...run("V3.P", [2150, -420], [2370, -420], [2370, -80], "T2.P1"),
  ...run("V4.P", [2150, 300], [2370, 300], [2370, -40], "T2.P2"),
  ...run("NT2", "T2.CT"),
  ...run("T2.S1", "JO", "SPK1.+"),
  ...run("T2.S2", [2520, -50], "GT2"),
  ...run("SPK1.-", [2620, -30], [2620, 40], "SPK2.+"),
  ...run("SPK2.-", [2620, 80], "GSPK"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "F1", "SW1A.A"),
  ...run("AC.N", [200, 710], [200, 770], "JN1", "JN2", [880, 770], [880, 710], "T1.P2"),
  ...run("SW1A.A2", "JH1", "T1.P1"),
  ...run("SW1A.A3", "JH2"),
  ...run("JH1", "JH2", "JH3", "SW1B.A3"),
  ...run("JN1", [600, 830], "SW1B.A2"),
  ...run("SW1B.A", [790, 830], "C15", "GC15"),
  ...run("JH3", [540, 960], "PL1", [850, 960], "JN2"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.H1", "NH"),
  ...run("T1.H2", "GH"),
  // Bias supply
  ...run("T1.HV1", "JHV", "D1", [1260, 650], "JD"),
  ...run("JHV", [1060, 520], "R26", "~D3", "JB1", "JB2", "NB2"),
  ...run("JB1", "R27", "GR27"),
  ...run("JB2", "~C16", "GC16"),
  // High voltage
  ...run("T1.HV2", [1110, 690], [1110, 790], "D2", "JD", "JF0", "L1", "JF1", "R28", "JF2", "R29", "JF3", "R30", "JF4"),
  ...run("JF0", "C1A", "GC1A"),
  ...run("NF1", "JF1", "C1B", "GC1B"),
  ...run("NF2", "JF2", "C1C", "GC1C"),
  ...run("NF3", "JF3", "C2A", "GC2A"),
  ...run("NF4", "JF4", "C2BC", "GC2BC"),
];

const schematic: Schematic = {
  title: "Gibson Thor Bass Amplifier",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 1680, y: 500, width: 980, text: "Heaters (HTR; the other side is grounded): 6EU7 pins 1 and 2; 6CA7 pins 2 and 7." },
    { id: "a1", x: 1680, y: 560, width: 980, text: "The amp comes apart at three plugs, not drawn here: P&S 1 (chassis to controls: pin 9 before R3, pin 6 after C4, pin 3 after VR3), P&S 2 (mains: fuse, switch and pilot light) and P&S 3 (speakers)." },
    { id: "a2", x: 1680, y: 640, width: 980, text: "Grid voltages in the chart: V2 pin 5 +.63V and pin 8 +.65V; V3 and V4 pin 5 -26V. The R numbers, C3 and up, the supply labels and the numbers of the fuse, lamp, jacks and speakers are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-thor-bass",
  name: "Thor Bass",
  maker: "Gibson",
  family: "Thor",
  code: "Thor",
  years: "1970s",
  era: "70s",
  summary:
    "A bass amp with a pair of fixed-bias 6CA7s (EL34s) and two 10-inch speakers in series. Two inputs share one channel with Bass, Treble and Volume controls, then a 6EU7 long-tailed-pair phase inverter drives the power tubes. Solid-state rectifier, with negative feedback from the speakers.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page Gibson sheet titled \"Gibson Thor Bass Amplifier, Dwg. No. 1\", with a voltage chart, a parts list and a component location diagram; it has no date, and the 1970s are our guess from its part numbers. The scan is small but mostly clear. Check first: R26 (220K) and R27 (56K); R10 (4.7K 5%); C5 (.01) and C6 (.0047). The supply that feeds V2 is +335V in the power supply but looks like +339V by the tubes: +335V is used. The bias supply is marked -34V but the chart gives -26V at the power tubes' grids, probably because the meter loads the 220K grid resistors. The pot values come from the parts list. The sheet gives no output power, speaker impedance, or transformer and choke ratings.",
  sources: [{ file: "Amps1/Gibson/Bass/Thor Bass.pdf", pages: "1", contains: ["schematic", "voltages", "parts-list"] }],
  specs: {
    power: "≈ 50W (not on the sheet)",
    preamp: "2 × 6EU7 (second one is the inverter)",
    powerTubes: "2 × 6CA7 (push-pull, fixed bias)",
    rectifier: "Solid state",
    bias: "fixed",
    controls: "Bass, Treble, Volume, On/Off Polarity switch",
    speaker: "2 × 10\" in series (impedance not on the sheet)",
    difficulty: 3,
    buildHours: "20–30",
    approxCost: "$500–900",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "EL34",
    powerTubeCount: 2,
    board: "tagstrip",
    deathCap: true,
    extraSteps: [
      {
        title: "Bias filter cap",
        body: "The bias supply is negative, so C16's + lead goes to ground.",
        warning: "An electrolytic fitted backwards can burst.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "EL34",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalPlate: "420V",
    typicalGridBias: "-34V",
  }),
  mods: [
    {
      title: "Remove the polarity cap",
      body: "With a grounded 3-prong cord, C15 does nothing useful, and if it shorts it puts mains voltage on the chassis. Take it out.",
      patch: { removeParts: ["C15", "GC15"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 2,
    noval: 2,
    knobs: 3,
    capCan: true,
    extra: [
      { item: "Input jack, switched", qty: 1 },
      { item: "Input jack", qty: 1 },
      { item: "2-pole, 3-position On/Off Polarity switch", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
