/**
 * Ampeg Jet J-12-A: transcribed from the one-page redraw Amps2/Ampeg/J/J-12-a Jet.pdf (Joe Piazza, 12/06/96).
 * The sheet numbers only the tubes; the other part numbers are ours.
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

const parts: Part[] = [
  /* ---- Inputs and first stage ---- */
  c("jack", "J1", 60, 60, 0, "Input 1", "Input jack 1."),
  c("resistor", "R1", 170, 60, 0, "47K", "Input resistor for jack 1."),
  c("jacksw", "J2", 60, 200, 0, "", "Input jack 2. With no plug in, its switch connects R3 to the input."),
  c("resistor", "R2", 170, 200, 0, "47K", "Input resistor for jack 2."),
  c("resistor", "R3", 130, 280, 90, "47K", "To ground from jack 2's switch contact: with no plug in jack 2, it loads jack 1's signal."),
  c("resistor", "R4", 330, 290, 90, "5.6M", "V1A grid-leak resistor."),
  c("triode", "V1A", 430, 200, 0, "6SL7", "First gain stage.", { pinNums: { P: "2", G: "1", K: "3" } }),
  c("resistor", "R5", 430, 320, 90, "2.2K", "V1A cathode bias resistor."),
  c("ecap", "C1", 500, 320, 90, "100µF", "V1A cathode bypass cap."),
  c("resistor", "R6", 430, 70, 90, "120K", "V1A plate load."),
  c("capacitor", "C2", 500, 130, 0, ".02µF", "Coupling cap to the volume and tone controls."),
  c("pot", "VR1", 660, 130, 180, "1M", "Volume control.", { mirror: true }),
  c("capacitor", "C3", 660, 250, 90, ".002µF", "Treble side of the tone control: lets the highs around the volume control."),
  c("pot", "VR2", 660, 330, 270, "500K", "Tone control: turns from C3, which adds highs, to C4, which cuts them.", { mirror: true }),
  c("capacitor", "C4", 660, 410, 90, ".01µF", "Bass side of the tone control: takes the highs to ground."),

  /* ---- Phase inverter ---- */
  c("triode", "V2A", 900, 200, 0, "6SL7", "First half of the phase inverter, also amplifying the signal.", { pinNums: { P: "2", G: "1", K: "3" } }),
  c("resistor", "R7", 900, 70, 90, "47K", "V2A plate load.", { rating: "1W" }),
  c("resistor", "R8", 900, 310, 90, "220", "The feedback from the speaker adds to the signal across this resistor."),
  c("triode", "V2B", 900, 440, 180, "6SL7", "Second half of the phase inverter: makes the upside-down copy of the signal for V4.", { mirror: true, pinNums: { P: "5", G: "4", K: "6" } }),
  c("resistor", "R9", 810, 360, 0, "1K", "Cathode bias resistor shared by V2A and V2B."),
  c("ecap", "C5", 810, 300, 180, "100µF", "Cathode bypass cap for the phase inverter.", { rating: "6V" }),
  c("capacitor", "C6", 760, 520, 90, "300pF", "Cuts the highest frequencies at V2B's grid."),
  c("resistor", "R10", 820, 520, 90, "470K", "V2B grid-leak resistor."),
  c("resistor", "R11", 900, 580, 90, "47K", "V2B plate load.", { rating: "1W" }),
  c("capacitor", "C7", 980, 700, 0, ".02µF", "Carries the difference between the two outputs to V2B's grid, which keeps them equal."),
  c("resistor", "R12", 1040, 230, 90, "470K", "With R13, compares the phase inverter's two outputs."),
  c("resistor", "R13", 1040, 410, 90, "510K", "With R12, compares the phase inverter's two outputs."),
  c("capacitor", "C8", 1140, 130, 0, ".02µF", "Coupling cap to V3."),
  c("capacitor", "C9", 1140, 520, 0, ".02µF", "Coupling cap to V4."),

  /* ---- Power stage ---- */
  c("resistor", "R14", 1220, 230, 90, "270K", "V3 grid-leak resistor."),
  c("resistor", "R15", 1220, 410, 90, "270K", "V4 grid-leak resistor."),
  c("resistor", "R16", 1300, 130, 0, "1K", "V3 grid stopper."),
  c("resistor", "R17", 1300, 520, 0, "1K", "V4 grid stopper."),
  c("resistor", "R18", 1340, 320, 0, "140", "Cathode bias resistor shared by V3 and V4.", { rating: "10W" }),
  c("ecap", "C10", 1340, 260, 180, "20µF", "Cathode bypass cap for V3 and V4.", { rating: "25V" }),
  c("pentode", "V3", 1430, 130, 0, "7591A", "One of two push-pull power tubes, cathode biased.", { pinNums: { P: "3", G1: "6", G2: "4, 8", K: "5" } }),
  c("pentode", "V4", 1430, 520, 180, "7591A", "One of two push-pull power tubes, cathode biased.", { mirror: true, pinNums: { P: "3", G1: "6", G2: "4, 8", K: "5" } }),
  c("xfmr", "T2", 1760, 320, 0, "Output", "Output transformer, for an 8Ω speaker. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "8Ω" }] }),
  c("resistor", "R19", 1840, 180, 90, "5K-10K", "Negative feedback resistor. The sheet gives a range, 5-10K, not one value."),
  c("speaker", "SP1", 1940, 330, 0, "8Ω", "Speaker, 8Ω."),

  /* ---- Tremolo ---- */
  c("triode", "V1B", 480, 900, 0, "6SL7", "Tremolo oscillator.", { pinNums: { P: "5", G: "4", K: "6" } }),
  c("resistor", "R20", 480, 770, 90, "270K", "V1B plate load."),
  c("capacitor", "C11", 290, 830, 0, ".05µF", "Tremolo oscillator: phase-shift cap, from V1B's plate."),
  c("capacitor", "C12", 170, 900, 0, ".05µF", "Tremolo oscillator: phase-shift cap."),
  c("capacitor", "C13", 310, 900, 0, ".05µF", "Tremolo oscillator: phase-shift cap."),
  c("resistor", "R21", 100, 980, 90, "120K", "Tremolo oscillator: phase-shift resistor."),
  c("resistor", "R22", 240, 980, 90, "120K", "Sets the fastest tremolo speed."),
  c("pot", "VR3", 240, 1070, 0, "500K", "Speed control: the tremolo's rate.", { mirror: true }),
  c("resistor", "R23", 380, 980, 90, "270K", "V1B grid-leak resistor."),
  c("resistor", "R24", 480, 1020, 90, "4.7K", "V1B cathode resistor."),
  c("switch", "S2", 480, 1100, 90, "Tremolo", "Tremolo switch: closed, the tremolo runs. The sheet doesn't name it.", { panel: "" }),
  c("ecap", "C14", 560, 1020, 90, "25µF", "V1B cathode bypass cap.", { rating: "25V" }),
  c("capacitor", "C15", 580, 830, 0, ".1µF", "Carries the tremolo signal to the power tubes' grid leaks, where it swings their bias."),
  c("resistor", "R25", 680, 910, 90, "680K", "Ground return for the tremolo signal and the power tubes' grids."),

  /* ---- Mains ---- */
  c("block", "PL", 800, 1140, 0, "120V AC", "2-prong mains plug, 120V, 50-60 cycles. Fit a 3-prong cord with a real ground instead.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("fuse", "F1", 950, 1130, 0, "2A", "Mains fuse."),
  c("capacitor", "C16", 1020, 1210, 90, ".05µF", "Line to chassis: a \"death cap\". If it shorts, the chassis is live. Leave it out of any build."),
  c("switch", "S1", 1090, 1130, 0, "Power", "Power switch."),

  /* ---- Power supply ---- */
  c("xfmr", "T1", 1280, 1150, 0, "Power", "Power transformer: HV and heater windings with grounded center taps, and a 5V winding for the rectifier. The sheet gives no part number or HV voltage.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["F1", "F2"], label: "5V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  c("rectifier", "V5", 1440, 1000, 180, "5Y3GT", "Rectifier tube.", { pinNums: { P1: "6", P2: "4", F1: "2", F2: "8" } }),
  c("ecap", "C17", 1620, 970, 90, "20µF", "First filter cap, for the output transformer's supply (A).", { rating: "450V" }),
  c("resistor", "R26", 1700, 900, 0, "1K", "Dropping resistor to supply B.", { rating: "10W" }),
  c("ecap", "C18", 1770, 970, 90, "20µF", "Filter cap for the screens and the tremolo (B).", { rating: "450V" }),
  c("resistor", "R27", 1850, 900, 0, "22K", "Dropping resistor to supply C.", { rating: "1W" }),
  c("ecap", "C19", 1920, 970, 90, "20µF", "Filter cap for the preamp and phase inverter (C).", { rating: "450V" }),
  c("block", "HT", 1500, 1270, 0, "Heaters", "Heaters of V1 to V4. The sheet prints no voltage; these tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),

  /* ---- Junctions, grounds and supply labels ---- */
  jn("J270x200", 270, 200),
  gnd("G90x110", 90, 110),
  jn("J330x200", 330, 200),
  gnd("G90x250", 90, 250),
  gnd("G130x330", 130, 330),
  gnd("G330x340", 330, 340),
  jn("J430x260", 430, 260),
  gnd("G430x370", 430, 370),
  gnd("G500x370", 500, 370),
  nl("N430x20", 430, 20, 270, "C"),
  jn("J430x130", 430, 130),
  jn("J560x130", 560, 130),
  gnd("G720x130", 720, 130, 270),
  jn("J660x200", 660, 200),
  gnd("G660x460", 660, 460),
  nl("N900x20", 900, 20, 270, "C"),
  jn("J900x130", 900, 130),
  jn("J900x260", 900, 260),
  jn("J900x360", 900, 360),
  jn("J860x360", 860, 360),
  jn("J760x360", 760, 360),
  gnd("G730x360", 730, 360, 90),
  jn("J760x440", 760, 440),
  jn("J820x440", 820, 440),
  gnd("G760x570", 760, 570),
  gnd("G820x570", 820, 570),
  jn("J900x520", 900, 520),
  nl("N900x630", 900, 630, 90, "C"),
  jn("J1040x130", 1040, 130),
  jn("J1040x320", 1040, 320),
  jn("J1040x520", 1040, 520),
  jn("J1220x130", 1220, 130),
  jn("J1220x520", 1220, 520),
  jn("J1220x320", 1220, 320),
  jn("J1280x320", 1280, 320),
  jn("J1400x320", 1400, 320),
  jn("J1430x320", 1430, 320),
  gnd("G1280x360", 1280, 360),
  jn("J1530x120", 1530, 120),
  nl("N1530x90", 1530, 90, 270, "B"),
  nl("N1630x320", 1630, 320, 180, "A"),
  jn("J1840x310", 1840, 310),
  jn("J1860x350", 1860, 350),
  gnd("G1860x390", 1860, 390),
  nl("N480x720", 480, 720, 270, "B"),
  jn("J480x830", 480, 830),
  jn("J100x900", 100, 900),
  jn("J240x900", 240, 900),
  jn("J380x900", 380, 900),
  gnd("G100x1030", 100, 1030),
  gnd("G290x1070", 290, 1070, 270),
  gnd("G380x1030", 380, 1030),
  jn("J480x960", 480, 960),
  gnd("G480x1150", 480, 1150),
  gnd("G560x1070", 560, 1070),
  jn("J680x830", 680, 830),
  gnd("G680x960", 680, 960),
  jn("J1020x1130", 1020, 1130),
  gnd("G1020x1260", 1020, 1260),
  gnd("G1360x1090", 1360, 1090, 270),
  jn("J1540x900", 1540, 900),
  jn("J1620x900", 1620, 900),
  jn("J1770x900", 1770, 900),
  jn("J1920x900", 1920, 900),
  nl("N1950x900", 1950, 900, 0, "C"),
  nl("N1620x870", 1620, 870, 270, "A"),
  gnd("G1620x1020", 1620, 1020),
  nl("N1770x870", 1770, 870, 270, "B"),
  gnd("G1770x1020", 1770, 1020),
  gnd("G1920x1020", 1920, 1020),
  gnd("G1360x1210", 1360, 1210, 270),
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
  ...run("J1.T", "R1", [270, 60], "J270x200"),
  ...run("J1.S", "G90x110"),
  ...run("J2.T", "R2", "J270x200", "J330x200", "V1A.G"),
  ...run("J2.S", "G90x250"),
  ...run("J2.SW", [130, 180], "R3", "G130x330"),
  ...run("J330x200", "R4", "G330x340"),
  ...run("V1A.K", "J430x260", "R5", "G430x370"),
  ...run("J430x260", [500, 260], "C1", "G500x370"),
  ...run("N430x20", "R6", "J430x130", "V1A.P"),
  ...run("J430x130", "C2", "J560x130", "VR1.cw"),
  ...run("VR1.ccw", "G720x130"),
  ...run("VR1.w", "J660x200", "V2A.G"),
  ...run("J660x200", "C3", "VR2.cw"),
  ...run("J560x130", [560, 330], "VR2.w"),
  ...run("VR2.ccw", "C4", "G660x460"),
  // Phase inverter
  ...run("N900x20", "R7", "J900x130", "V2A.P"),
  ...run("V2A.K", "J900x260", "R8", "J900x360", "V2B.K"),
  ...run("J900x360", "J860x360", "~R9", "J760x360", "G730x360"),
  ...run("J860x360", [860, 300], "C5", [760, 300], "J760x360"),
  ...run("J760x440", "J820x440", "V2B.G"),
  ...run("J760x440", "C6", "G760x570"),
  ...run("J820x440", "R10", "G820x570"),
  ...run("V2B.P", "J900x520", "R11", "N900x630"),
  ...run("J900x130", "J1040x130", "R12", "J1040x320", "R13", "J1040x520", "J900x520"),
  ...run("J1040x320", [1090, 320], [1090, 700], "~C7", [700, 700], [700, 440], "J760x440"),
  ...run("J1040x130", "C8", "J1220x130", "R16", "V3.G1"),
  ...run("J1040x520", "C9", "J1220x520", "R17", "V4.G1"),
  // Power stage
  ...run("J1220x130", "R14", "J1220x320", "R15", "J1220x520"),
  ...run("J1280x320", "R18", "J1400x320", "J1430x320"),
  ...run("J1280x320", "G1280x360"),
  ...run("J1280x320", [1280, 260], "~C10", [1400, 260], "J1400x320"),
  ...run("V3.K", "J1430x320", "V4.K"),
  ...run("V3.G2", "J1530x120", [1530, 530], "V4.G2"),
  ...run("J1530x120", "N1530x90"),
  ...run("V3.P", [1430, 40], [1650, 40], [1650, 300], "T2.P1"),
  ...run("V4.P", [1430, 610], [1650, 610], [1650, 340], "T2.P2"),
  ...run("N1630x320", "T2.CT"),
  ...run("T2.S1", "J1840x310", "SP1.+"),
  ...run("T2.S2", [1830, 330], [1830, 350], "J1860x350", "SP1.-"),
  ...run("J1860x350", "G1860x390"),
  ...run("J900x260", [960, 260], [960, -40], [1840, -40], "R19", "J1840x310"),
  // Tremolo
  ...run("N480x720", "R20", "J480x830", "V1B.P"),
  ...run("J480x830", "~C11", [100, 830], "J100x900", "C12", "J240x900", "C13", "J380x900", "V1B.G"),
  ...run("J100x900", "R21", "G100x1030"),
  ...run("J240x900", "R22", "VR3.w"),
  ...run("VR3.cw", "G290x1070"),
  ...run("J380x900", "R23", "G380x1030"),
  ...run("V1B.K", "J480x960", "R24", "S2", "G480x1150"),
  ...run("J480x960", [560, 960], "C14", "G560x1070"),
  ...run("J480x830", "C15", "J680x830", [1190, 830], [1190, 320], "J1220x320"),
  ...run("J680x830", "R25", "G680x960"),
  // Mains
  ...run("PL.L", "F1", "J1020x1130", "S1", [1200, 1130], [1200, 1140], "T1.P1"),
  ...run("J1020x1130", "C16", "G1020x1260"),
  ...run("PL.N", [870, 1150], [870, 1310], [1200, 1310], [1200, 1160], "T1.P2"),
  // Power supply
  ...run("T1.HV1", [1420, 1070], "V5.P2"),
  ...run("T1.HV2", [1460, 1110], "V5.P1"),
  ...run("T1.HVCT", "G1360x1090"),
  ...run("T1.F1", [1520, 1140], [1520, 930], [1450, 930], "V5.F1"),
  ...run("T1.F2", [1540, 1160], "J1540x900", [1430, 900], "V5.F2"),
  ...run("J1540x900", "J1620x900", "R26", "J1770x900", "R27", "J1920x900", "N1950x900"),
  ...run("N1620x870", "J1620x900", "C17", "G1620x1020"),
  ...run("N1770x870", "J1770x900", "C18", "G1770x1020"),
  ...run("J1920x900", "C19", "G1920x1020"),
  ...run("T1.HCT", "G1360x1210"),
  ...run("T1.H1", [1430, 1190], [1430, 1260], "HT.a"),
  ...run("T1.H2", [1400, 1230], [1400, 1280], "HT.b"),
];

const schematic: Schematic = {
  title: "Ampeg Jet J-12-A",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1650, y: 1120, width: 420, text: "Heaters: 6SL7 pins 7 and 8; 7591A pins 2 and 7." },
    { id: "a2", x: 1650, y: 1170, width: 420, text: "The supply letters A, B and C are the sheet's own. It numbers only the tubes: the other part numbers are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "ampeg-j-12-a-jet",
  name: "Jet J-12-A",
  maker: "Ampeg",
  family: "Jet",
  code: "J-12-A",
  years: "Early 1960s",
  era: "60s",
  summary:
    "A small combo with a pair of cathode-biased 7591As, a tube rectifier and tremolo. One 6SL7 half amplifies the input and the other runs the tremolo, which swings the power tubes' bias. A second 6SL7 is a self-balancing phase inverter with feedback from the speaker. The tone control blends a bright cap around the volume control with a treble cut. Its near twin, J-12-B, the 6V6 version, differs in the power tubes, their cathode resistor, the phase inverter's plate loads and two tremolo resistors.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a clear modern redraw by Joe Piazza dated 12/06/96, titled \"Ampeg Jet Amplifier, Model J-12-A (7591 version)\", not a factory sheet. Check first: the feedback resistor is printed as a range, 5-10K. C1 has no voltage rating. The sheet numbers only the tubes; the other part numbers are ours, and so is the choice of which half of V1 and V2 is A or B (the pin numbers are the sheet's). It gives no voltages and no transformer data. Which end of the speed control is clockwise isn't marked. Years and output power are not on the sheet. There is no layout.",
  sources: [{ file: "Amps2/Ampeg/J/J-12-a Jet.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 18W (not on the sheet)",
    preamp: "2 × 6SL7",
    powerTubes: "2 × 7591A (push-pull, cathode biased)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume, Tone, Speed. Power and tremolo switches",
    speaker: "8Ω (size not on the sheet)",
    difficulty: 3,
    buildHours: "15–25",
    approxCost: "$400–650",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3GT",
    bias: "cathode",
    powerTube: "7591A",
    powerTubeCount: 2,
    deathCap: true,
    tremolo: "bias",
    board: "tagstrip",
    extraSteps: [
      {
        title: "Choose the feedback resistor",
        body: "R19 can be anything from 5K to 10K. A lower value gives more feedback: a cleaner, flatter sound with less gain. If the amp howls when you connect it, swap the output transformer's two plate leads.",
      },
      {
        title: "Tremolo and grid returns",
        body: "The power tubes' grid leaks reach ground only through R25. Check that joint before power-up: if it is open, both grids float.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "7591A",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "5",
    cathodeResistor: 140,
    sharedCathodeResistor: true,
  }),
  mods: [
    {
      title: "Grounded cord, no death cap",
      body: "Fit a 3-prong cord, bond its ground to the chassis, and leave out C16. This is a safety upgrade, not a tone mod: do it on every build.",
      patch: { removeWires: [{ a: "J1020x1130.j", b: "C16.1" }, { a: "C16.2", b: "G1020x1260.g" }], removeParts: ["C16", "G1020x1260"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 5,
    knobs: 3,
    extra: [
      { item: "Input jacks (one switched)", qty: 2 },
      { item: "Tremolo switch", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
