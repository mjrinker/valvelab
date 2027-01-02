/**
 * Ampeg Jet J-12-D: transcribed from the one-page redraw Amps2/Ampeg/J/J-12-d Jet.pdf (Joe Piazza, 7/29/96).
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
  c("resistor", "R3", 130, 280, 90, "100K", "To ground from jack 2's switch contact: with no plug in jack 2, it loads jack 1's signal."),
  c("resistor", "R4", 340, 290, 90, "5.6M", "V2A grid-leak resistor."),
  c("triode", "V2A", 430, 200, 0, "6BK11", "First gain stage: one of the 6BK11's three triodes.", { pinNums: { P: "10", G: "9", K: "4" } }),
  c("resistor", "R5", 430, 290, 90, "1K", "The unbypassed part of V2A's cathode resistor: a little local feedback."),
  c("resistor", "R6", 430, 390, 90, "2.2K", "The bypassed part of V2A's cathode resistor."),
  c("ecap", "C1", 500, 400, 90, "25µF", "Bypasses R6.", { rating: "25V" }),
  c("resistor", "R7", 430, 70, 90, "120K", "V2A plate load."),
  c("capacitor", "C2", 650, 130, 0, ".02µF", "Coupling cap to the volume and tone controls."),
  c("pot", "VR1", 760, 130, 180, "1M", "Volume control.", { mirror: true }),
  c("capacitor", "C3", 760, 250, 90, ".002µF", "Treble side of the tone control: lets the highs around the volume control."),
  c("pot", "VR2", 760, 330, 270, "500K", "Tone control: turns from C3, which adds highs, to C4, which cuts them.", { mirror: true }),
  c("capacitor", "C4", 760, 410, 90, ".01µF", "Bass side of the tone control: takes the highs to ground."),

  /* ---- Tremolo's links to the first stage ---- */
  c("resistor", "R8", 270, 290, 90, "47K", "With C5, lets the tremolo tubes load V2A's grid."),
  c("capacitor", "C5", 270, 400, 90, ".01µF", "With R8, lets the tremolo tubes load V2A's grid."),
  c("capacitor", "C6", 600, 220, 90, ".1µF", "With R9, lets the tremolo tubes load V2A's plate."),
  c("resistor", "R9", 600, 320, 90, "470K", "With C6, lets the tremolo tubes load V2A's plate."),

  /* ---- Phase inverter ---- */
  c("triode", "V2B", 1000, 200, 0, "6BK11", "First half of the phase inverter, also amplifying the signal.", { pinNums: { P: "5", G: "7", K: "6" } }),
  c("resistor", "R11", 1000, 70, 90, "120K", "V2B plate load."),
  c("resistor", "R12", 1000, 310, 90, "220", "The feedback from the speaker adds to the signal across this resistor."),
  c("triode", "V2C", 1000, 440, 180, "6BK11", "Second half of the phase inverter: makes the upside-down copy of the signal for V4.", { mirror: true, pinNums: { P: "2", G: "11", K: "3" } }),
  c("resistor", "R13", 910, 360, 0, "1K", "Cathode bias resistor shared by V2B and V2C."),
  c("ecap", "C7", 910, 300, 180, "25µF", "Cathode bypass cap for the phase inverter.", { rating: "12V" }),
  c("capacitor", "C8", 860, 520, 90, "500pF", "Cuts the highest frequencies at V2C's grid."),
  c("resistor", "R14", 920, 520, 90, "470K", "V2C grid-leak resistor."),
  c("resistor", "R15", 1000, 580, 90, "120K", "V2C plate load."),
  c("capacitor", "C9", 1080, 700, 0, ".02µF", "Carries the difference between the two outputs to V2C's grid, which keeps them equal."),
  c("resistor", "R16", 1140, 230, 90, "470K", "With R17, compares the phase inverter's two outputs."),
  c("resistor", "R17", 1140, 410, 90, "510K", "With R16, compares the phase inverter's two outputs."),
  c("capacitor", "C10", 1240, 130, 0, ".02µF", "Coupling cap to V3."),
  c("capacitor", "C11", 1240, 520, 0, ".02µF", "Coupling cap to V4."),

  /* ---- Power stage ---- */
  c("resistor", "R18", 1320, 230, 90, "270K", "V3 grid-leak resistor."),
  c("resistor", "R19", 1320, 410, 90, "270K", "V4 grid-leak resistor."),
  c("resistor", "R20", 1400, 130, 0, "1K", "V3 grid stopper."),
  c("resistor", "R21", 1400, 520, 0, "1K", "V4 grid stopper."),
  c("resistor", "R22", 1440, 320, 0, "140", "Cathode bias resistor shared by V3 and V4.", { rating: "10W" }),
  c("ecap", "C12", 1440, 260, 180, "25µF", "Cathode bypass cap for V3 and V4.", { rating: "25V" }),
  c("pentode", "V3", 1530, 130, 0, "7591A", "One of two push-pull power tubes, cathode biased.", { pinNums: { P: "3", G1: "6", G2: "4, 8", K: "5" }, voltages: { P: "360V" } }),
  c("pentode", "V4", 1530, 520, 180, "7591A", "One of two push-pull power tubes, cathode biased.", { mirror: true, pinNums: { P: "3", G1: "6", G2: "4, 8", K: "5" }, voltages: { P: "360V" } }),
  c("xfmr", "T2", 1860, 320, 0, "Output", "Output transformer, Ampeg 151-A, for an 8Ω speaker. Plate leads blue (V3) and brown (V4), red to B+; secondary green and black.", { windings: [{ side: "L", pins: ["BLU", "RED", "BRN"], label: "Primary" }, { side: "R", pins: ["GRN", "BLK"], label: "8Ω" }] }),
  c("resistor", "R23", 1940, 180, 90, "6.8K", "Negative feedback resistor, from the speaker to the phase inverter."),
  c("speaker", "SP1", 2040, 330, 0, "8Ω", "Speaker, 8Ω."),

  /* ---- Tremolo ---- */
  c("triode", "V1A", 480, 900, 0, "6BK11", "Tremolo oscillator.", { pinNums: { P: "10", G: "9", K: "4" } }),
  c("resistor", "R24", 480, 770, 90, "270K", "V1A plate load."),
  c("capacitor", "C13", 290, 830, 0, ".05µF", "Tremolo oscillator: phase-shift cap, from V1A's plate."),
  c("capacitor", "C14", 170, 900, 0, ".05µF", "Tremolo oscillator: phase-shift cap."),
  c("capacitor", "C15", 310, 900, 0, ".05µF", "Tremolo oscillator: phase-shift cap."),
  c("resistor", "R25", 100, 980, 90, "120K", "Tremolo oscillator: phase-shift resistor."),
  c("resistor", "R26", 240, 980, 90, "120K", "Sets the fastest tremolo speed."),
  c("pot", "VR3", 240, 1070, 0, "500K", "Speed control: the tremolo's rate.", { mirror: true }),
  c("resistor", "R27", 380, 980, 90, "270K", "V1A grid-leak resistor."),
  c("resistor", "R28", 480, 1020, 90, "no value", "V1A cathode resistor. The sheet gives no value."),
  c("switch", "S2", 480, 1100, 90, "Tremolo Sw.", "Tremolo switch: closed, the tremolo runs.", { panel: "" }),
  c("ecap", "C16", 560, 1020, 90, "25µF", "V1A cathode bypass cap.", { rating: "25V" }),
  c("capacitor", "C17", 560, 830, 0, ".05µF", "Carries the oscillator's signal to the two tremolo tubes."),
  c("resistor", "R29", 660, 830, 0, "470K", "With R30, cuts the oscillator's signal down for the tremolo tubes' grids."),
  c("resistor", "R30", 740, 980, 90, "10K", "Grid leak of V1B and V1C."),
  c("triode", "V1B", 850, 900, 180, "6BK11", "Tremolo tube. V1B and V1C are wired back to back with no supply voltage: together they act as a resistor that the oscillator varies, and load the first stage in time with it.", { mirror: true, pinNums: { P: "2", G: "11", K: "3" } }),
  c("triode", "V1C", 970, 1000, 0, "6BK11", "Tremolo tube, back to back with V1B.", { pinNums: { P: "5", G: "7", K: "6" } }),

  /* ---- Mains ---- */
  c("block", "PL", 1130, 1190, 0, "120V AC", "2-prong mains plug, 120V, 50-60 cycles. Fit a 3-prong cord with a real ground instead.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("switch", "S1", 1270, 1180, 0, "Power", "Power switch."),
  c("capacitor", "C18", 1360, 1230, 90, ".047µF", "Line to chassis: a \"death cap\". If it shorts, the chassis is live. Leave it out of any build.", { rating: "1000V" }),
  c("fuse", "F1", 1320, 1320, 0, "3A", "Mains fuse, in the other side of the line from the switch."),

  /* ---- Power supply ---- */
  c("xfmr", "T1", 1540, 1190, 0, "Power", "Power transformer, Ampeg P.T. 110: 280V AC for the bridge, and a heater winding whose center tap is grounded only through C19.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HV2"], label: "280V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  c("diode", "D1", 1770, 1080, 270, "C931", "Bridge rectifier."),
  c("diode", "D2", 1770, 1220, 270, "C931", "Bridge rectifier."),
  c("diode", "D3", 1880, 1080, 270, "C931", "Bridge rectifier."),
  c("diode", "D4", 1880, 1220, 270, "C931", "Bridge rectifier."),
  c("ecap", "C20", 1970, 1100, 90, "40µF", "First filter cap, for the output transformer's supply (A).", { rating: "450V" }),
  c("resistor", "R31", 2050, 1030, 0, "1K", "Dropping resistor to supply B.", { rating: "10W" }),
  c("ecap", "C21", 2120, 1100, 90, "20µF", "Filter cap for the screens and the tremolo (B).", { rating: "450V" }),
  c("resistor", "R32", 2200, 1030, 0, "22K", "Dropping resistor to supply C.", { rating: "1W" }),
  c("ecap", "C22", 2270, 1100, 90, "20µF", "Filter cap for the preamp and phase inverter (C).", { rating: "450V" }),
  c("capacitor", "C19", 1610, 1300, 90, ".1µF", "Grounds the heater winding's center tap for hum only."),
  c("capacitor", "C23", 1590, 1480, 0, ".22µF", "Grounds one side of the heaters for hum only."),
  c("block", "HT", 1800, 1420, 0, "Heaters", "Heaters of V1 to V4, 6.3V AC.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  c("lamp", "PL1", 1920, 1420, 90, "#1847", "Pilot light."),

  /* ---- Junctions, grounds and supply labels ---- */
  jn("J270x200", 270, 200),
  gnd("G90x110", 90, 110),
  jn("J340x200", 340, 200),
  gnd("G90x250", 90, 250),
  gnd("G130x330", 130, 330),
  gnd("G340x340", 340, 340),
  jn("J430x340", 430, 340),
  gnd("G430x440", 430, 440),
  gnd("G500x450", 500, 450),
  nl("N430x20", 430, 20, 270, "C"),
  jn("J430x130", 430, 130),
  jn("J600x130", 600, 130),
  jn("J690x130", 690, 130),
  gnd("G820x130", 820, 130, 270),
  jn("J760x200", 760, 200),
  gnd("G760x460", 760, 460),
  jn("J600x500", 600, 500),
  jn("J850x760", 850, 760),
  nl("N1000x20", 1000, 20, 270, "C"),
  jn("J1000x130", 1000, 130),
  jn("J1000x260", 1000, 260),
  jn("J1000x360", 1000, 360),
  jn("J960x360", 960, 360),
  jn("J860x360", 860, 360),
  gnd("G830x360", 830, 360, 90),
  jn("J860x440", 860, 440),
  jn("J920x440", 920, 440),
  gnd("G860x570", 860, 570),
  gnd("G920x570", 920, 570),
  jn("J1000x520", 1000, 520),
  nl("N1000x630", 1000, 630, 90, "C"),
  jn("J1140x130", 1140, 130),
  jn("J1140x320", 1140, 320),
  jn("J1140x520", 1140, 520),
  jn("J1320x130", 1320, 130),
  jn("J1320x520", 1320, 520),
  jn("J1320x320", 1320, 320),
  jn("J1380x320", 1380, 320),
  jn("J1500x320", 1500, 320),
  jn("J1530x320", 1530, 320),
  gnd("G1380x360", 1380, 360),
  jn("J1630x120", 1630, 120),
  nl("N1630x90", 1630, 90, 270, "B"),
  nl("N1730x320", 1730, 320, 180, "A"),
  jn("J1940x310", 1940, 310),
  jn("J1960x350", 1960, 350),
  gnd("G1960x390", 1960, 390),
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
  jn("J740x900", 740, 900),
  jn("J780x900", 780, 900),
  gnd("G740x1030", 740, 1030),
  jn("J970x1080", 970, 1080),
  gnd("G970x1110", 970, 1110),
  jn("J1360x1180", 1360, 1180),
  gnd("G1360x1280", 1360, 1280),
  jn("J1770x1140", 1770, 1140),
  jn("J1880x1030", 1880, 1030),
  jn("J1880x1160", 1880, 1160),
  jn("J1880x1280", 1880, 1280),
  gnd("G1930x1280", 1930, 1280, 270),
  jn("J1970x1030", 1970, 1030),
  jn("J2120x1030", 2120, 1030),
  jn("J2270x1030", 2270, 1030),
  nl("N2300x1030", 2300, 1030, 0, "C"),
  nl("N1970x1000", 1970, 1000, 270, "A"),
  gnd("G1970x1150", 1970, 1150),
  nl("N2120x1000", 2120, 1000, 270, "B"),
  gnd("G2120x1150", 2120, 1150),
  gnd("G2270x1150", 2270, 1150),
  gnd("G1610x1350", 1610, 1350),
  jn("J1700x1370", 1700, 1370),
  jn("J1670x1430", 1670, 1430),
  jn("J1670x1480", 1670, 1480),
  gnd("G1540x1480", 1540, 1480, 90),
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
  ...run("J2.T", "R2", "J270x200", "J340x200", "V2A.G"),
  ...run("J2.S", "G90x250"),
  ...run("J2.SW", [130, 180], "R3", "G130x330"),
  ...run("J340x200", "R4", "G340x340"),
  ...run("V2A.K", "R5", "J430x340", "R6", "G430x440"),
  ...run("J430x340", [500, 340], "C1", "G500x450"),
  ...run("N430x20", "R7", "J430x130", "V2A.P"),
  ...run("J430x130", "J600x130", "C2", "J690x130", "VR1.cw"),
  ...run("VR1.ccw", "G820x130"),
  ...run("VR1.w", "J760x200", "V2B.G"),
  ...run("J760x200", "C3", "VR2.cw"),
  ...run("J690x130", [690, 330], "VR2.w"),
  ...run("VR2.ccw", "C4", "G760x460"),
  // Tremolo's links to the first stage
  ...run("J270x200", "R8", "C5", [270, 500], "J600x500", [700, 500], [700, 760], "J850x760", [970, 760], "V1C.P"),
  ...run("J600x130", "C6", "R9", "J600x500"),
  // Phase inverter
  ...run("N1000x20", "R11", "J1000x130", "V2B.P"),
  ...run("V2B.K", "J1000x260", "R12", "J1000x360", "V2C.K"),
  ...run("J1000x360", "J960x360", "~R13", "J860x360", "G830x360"),
  ...run("J960x360", [960, 300], "C7", [860, 300], "J860x360"),
  ...run("J860x440", "J920x440", "V2C.G"),
  ...run("J860x440", "C8", "G860x570"),
  ...run("J920x440", "R14", "G920x570"),
  ...run("V2C.P", "J1000x520", "R15", "N1000x630"),
  ...run("J1000x130", "J1140x130", "R16", "J1140x320", "R17", "J1140x520", "J1000x520"),
  ...run("J1140x320", [1190, 320], [1190, 700], "~C9", [800, 700], [800, 440], "J860x440"),
  ...run("J1140x130", "C10", "J1320x130", "R20", "V3.G1"),
  ...run("J1140x520", "C11", "J1320x520", "R21", "V4.G1"),
  // Power stage
  ...run("J1320x130", "R18", "J1320x320", "R19", "J1320x520"),
  ...run("J1380x320", "R22", "J1500x320", "J1530x320"),
  ...run("J1380x320", "G1380x360"),
  ...run("J1380x320", [1380, 260], "~C12", [1500, 260], "J1500x320"),
  ...run("V3.K", "J1530x320", "V4.K"),
  ...run("V3.G2", "J1630x120", [1630, 530], "V4.G2"),
  ...run("J1630x120", "N1630x90"),
  ...run("V3.P", [1530, 40], [1750, 40], [1750, 300], "T2.BLU"),
  ...run("V4.P", [1530, 610], [1750, 610], [1750, 340], "T2.BRN"),
  ...run("N1730x320", "T2.RED"),
  ...run("T2.GRN", "J1940x310", "SP1.+"),
  ...run("T2.BLK", [1930, 330], [1930, 350], "J1960x350", "SP1.-"),
  ...run("J1960x350", "G1960x390"),
  ...run("J1000x260", [1070, 260], [1070, -40], [1940, -40], "R23", "J1940x310"),
  ...run("J1320x320", "J1380x320"),
  // Tremolo
  ...run("N480x720", "R24", "J480x830", "V1A.P"),
  ...run("J480x830", "~C13", [100, 830], "J100x900", "C14", "J240x900", "C15", "J380x900", "V1A.G"),
  ...run("J100x900", "R25", "G100x1030"),
  ...run("J240x900", "R26", "VR3.w"),
  ...run("VR3.cw", "G290x1070"),
  ...run("J380x900", "R27", "G380x1030"),
  ...run("V1A.K", "J480x960", "R28", "S2", "G480x1150"),
  ...run("J480x960", [560, 960], "C16", "G560x1070"),
  ...run("J480x830", "C17", "R29", [740, 830], "J740x900", "J780x900", "V1B.G"),
  ...run("J740x900", "R30", "G740x1030"),
  ...run("J780x900", [780, 1000], "V1C.G"),
  ...run("J850x760", "V1B.K"),
  ...run("V1B.P", [850, 1080], "J970x1080", "V1C.K"),
  ...run("J970x1080", "G970x1110"),
  // Mains
  ...run("PL.L", "S1", "J1360x1180", "T1.P1"),
  ...run("J1360x1180", "C18", "G1360x1280"),
  ...run("PL.N", [1200, 1200], [1200, 1320], "F1", [1470, 1320], [1470, 1200], "T1.P2"),
  // Power supply
  ...run("T1.HV1", "J1770x1140", "D1", [1770, 1030], "J1880x1030"),
  ...run("T1.HV2", "J1880x1160", "D3", "J1880x1030"),
  ...run("D2", "J1770x1140"),
  ...run("D4", "J1880x1160"),
  ...run("D2.a", [1770, 1280], "J1880x1280", "G1930x1280"),
  ...run("D4.a", "J1880x1280"),
  ...run("J1880x1030", "J1970x1030", "R31", "J2120x1030", "R32", "J2270x1030", "N2300x1030"),
  ...run("N1970x1000", "J1970x1030", "C20", "G1970x1150"),
  ...run("N2120x1000", "J2120x1030", "C21", "G2120x1150"),
  ...run("J2270x1030", "C22", "G2270x1150"),
  ...run("T1.HCT", [1610, 1210], "C19", "G1610x1350"),
  ...run("T1.H1", [1700, 1190], "J1700x1370", [1700, 1410], "HT.a"),
  ...run("T1.H2", [1670, 1230], "J1670x1430", "HT.b"),
  ...run("J1700x1370", [1920, 1370], "PL1", [1920, 1480], "J1670x1480", "J1670x1430"),
  ...run("G1540x1480", "C23", "J1670x1480"),
];

const schematic: Schematic = {
  title: "Ampeg Jet J-12-D",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 2050, y: 1250, width: 420, text: "Heaters: 6BK11 pins 1 and 8 as the sheet prints them (the usual pins are 1 and 12); 7591A pins 2 and 7." },
    { id: "a2", x: 2050, y: 1330, width: 420, text: "The sheet numbers only the tubes. The other part numbers, and the supply letters A, B and C, are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "ampeg-j-12-d-jet",
  name: "Jet J-12-D",
  maker: "Ampeg",
  family: "Jet",
  code: "J-12-D",
  years: "Mid to late 1960s",
  era: "60s",
  summary:
    "The later Jet, a small combo rebuilt around two 6BK11 triple triodes and a solid-state rectifier, with a pair of cathode-biased 7591As. The first 6BK11 is all tremolo: one triode is the oscillator, and the other two, wired back to back, load the first stage in time with it. That replaces the earlier Jets' bias tremolo. The phase inverter is the same self-balancing circuit, with feedback from the speaker.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a clear modern redraw by Joe Piazza dated 7/29/96, titled \"Ampeg Jet Amplifier, Model J-12-D\", not a factory sheet. Check first: the tremolo oscillator's cathode resistor (R28 here) has no value, and the sheet prints the 6BK11 heater pins as 1 and 8, though the tube's usual pins are 1 and 12. The sheet numbers only the tubes; the other part numbers and the supply letters are ours, and so is the choice of which triode is A, B or C (the pin numbers are the sheet's). The only voltages are 360V at the plates and 280V AC at the HV winding. Which end of the speed control is clockwise isn't marked. Years and output power are not on the sheet. There is no layout.",
  sources: [{ file: "Amps2/Ampeg/J/J-12-d Jet.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 18W (not on the sheet)",
    preamp: "2 × 6BK11 (triple triodes)",
    powerTubes: "2 × 7591A (push-pull, cathode biased)",
    rectifier: "Solid-state (diode bridge)",
    bias: "cathode",
    controls: "Volume, Tone, Speed. Power and tremolo switches",
    speaker: "8Ω (size not on the sheet)",
    difficulty: 3,
    buildHours: "15–25",
    approxCost: "$400–650",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "7591A",
    powerTubeCount: 2,
    deathCap: true,
    tremolo: "other",
    board: "turret",
    extraSteps: [
      {
        title: "6BK11 heater pins",
        body: "The sheet prints the 6BK11 heater pins as 1 and 8. The tube's data sheet gives 1 and 12: check it before you wire the sockets.",
      },
      {
        title: "Choose the oscillator's cathode resistor",
        body: "The sheet gives R28 no value. The J-12-A and J-12-B sheets show 4.7K and 1K in the same place. Use one that starts reliably at every speed.",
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
    typicalPlate: "360V",
  }),
  mods: [
    {
      title: "Grounded cord, no death cap",
      body: "Fit a 3-prong cord, bond its ground to the chassis, and leave out C18. This is a safety upgrade, not a tone mod: do it on every build. Move the fuse to the hot side, ahead of the switch.",
      patch: { removeWires: [{ a: "J1360x1180.j", b: "C18.1" }, { a: "C18.2", b: "G1360x1280.g" }], removeParts: ["C18", "G1360x1280"] },
    },
  ],
  extraBom: standardHardware({
    board: "turret",
    octal: 2,
    knobs: 3,
    extra: [
      { item: "12-pin compactron sockets (6BK11)", qty: 2 },
      { item: "Input jacks (one switched)", qty: 2 },
      { item: "Tremolo switch", qty: 1 },
      { item: "Pilot lamp (#1847) and holder", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
