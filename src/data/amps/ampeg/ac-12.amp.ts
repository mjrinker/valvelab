/**
 * Ampeg AC-12: transcribed from the one-page redraw Amps2/Ampeg/AC/AC-12.pdf (Joe Piazza, 2/21/97).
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
  c("jack", "J1", 60, 200, 0, "Inst.", "Instrument input jack."),
  c("resistor", "R1", 170, 200, 0, "100K", "Input resistor for the instrument jack."),
  c("jacksw", "J2", 60, 380, 0, "", "Accordion input jack. With no plug in, its switch grounds the input resistor."),
  c("resistor", "R2", 190, 380, 0, "47K", "Input resistor for the accordion jack."),
  c("resistor", "R3", 330, 290, 90, "5.6M", "V1A grid-leak resistor."),
  c("triode", "V1A", 430, 200, 0, "12AX7", "First gain stage.", { pinNums: { P: "6", G: "7", K: "8" } }),
  c("resistor", "R4", 430, 320, 90, "2.2K", "V1A cathode bias resistor."),
  c("ecap", "C1", 500, 320, 90, "10µF", "V1A cathode bypass cap.", { rating: "12V" }),
  c("resistor", "R5", 430, 70, 90, "220K", "V1A plate load."),
  c("capacitor", "C2", 500, 130, 0, ".1µF", "Coupling cap to the tremolo and tone controls."),
  c("pot", "VR1", 650, 60, 0, "4M", "Intensity control: bypasses the tremolo photocell. The lower its resistance, the less tremolo."),

  /* ---- Tone and volume ---- */
  c("pot", "VR2", 680, 260, 90, "2M linear", "Tone control: at one end it sends the highs to ground through C4, at the other it leaves them alone."),
  c("resistor", "R6", 820, 210, 90, "560K", "With the tone control turned away, keeps C4 from taking the highs."),
  c("capacitor", "C3", 820, 310, 90, ".001µF", "Joins the signal to the bright end of the tone control."),
  c("capacitor", "C4", 590, 300, 90, ".001µF", "Tone cap: takes the highs to ground as the tone control is turned down."),
  c("resistor", "R7", 680, 410, 90, "560K", "From the bright end of the tone control to ground."),
  c("pot", "VR3", 900, 330, 90, "1M", "Volume control."),

  /* ---- Second stage and mixer ---- */
  c("triode", "V2A", 1040, 200, 0, "6U10", "Second gain stage: one of the 6U10's three triodes.", { pinNums: { P: "10", G: "9", K: "4" } }),
  c("resistor", "R8", 1040, 320, 90, "2.2K", "V2A cathode bias resistor."),
  c("ecap", "C5", 1110, 320, 90, "10µF", "V2A cathode bypass cap.", { rating: "12V" }),
  c("resistor", "R9", 1040, 70, 90, "120K", "V2A plate load."),
  c("capacitor", "C6", 1120, 130, 0, ".1µF", "Coupling cap to the mixer and the reverb driver."),
  c("capacitor", "C7", 1270, 200, 90, "3900pF", "Takes the highest frequencies to ground."),
  c("resistor", "R10", 1340, 130, 0, "2.2M", "Carries the dry signal to the phase inverter."),
  c("resistor", "R11", 1420, 540, 90, "150K", "Carries the reverb signal to the phase inverter."),
  c("resistor", "R12", 1420, 750, 90, "68K", "With R10 and R11, sets the dry signal's level; also part of V3A's grid leak."),

  /* ---- Phase inverter ---- */
  c("triode", "V3A", 1560, 200, 0, "12DW7", "Gain stage ahead of the phase inverter, and where the negative feedback returns.", { pinNums: { P: "6", G: "7", K: "8" } }),
  c("resistor", "R13", 1560, 70, 90, "220K", "V3A plate load."),
  c("resistor", "R14", 1560, 320, 90, "2.2K", "V3A cathode resistor; the negative feedback returns to its top."),
  c("capacitor", "C8", 1490, 380, 90, ".1µF", "Coupling cap to V3B."),
  c("triode", "V3B", 1560, 560, 0, "12DW7", "Phase inverter (cathodyne): equal and opposite signals at its plate and cathode.", { pinNums: { P: "1", G: "2", K: "3" } }),
  c("resistor", "R15", 1490, 660, 90, "1M", "V3B grid-leak resistor."),
  c("resistor", "R16", 1560, 670, 90, "1K", "V3B cathode bias resistor."),
  c("resistor", "R17", 1560, 780, 90, "14K", "V3B cathode load."),
  c("resistor", "R18", 1700, 70, 90, "15K", "V3B plate load."),
  c("capacitor", "C9", 1770, 130, 0, ".33µF", "Coupling cap to V4."),
  c("capacitor", "C10", 1770, 510, 0, ".33µF", "Coupling cap to V5."),

  /* ---- Power stage ---- */
  c("resistor", "R19", 1840, 220, 90, "100K", "V4 grid-leak resistor."),
  c("resistor", "R20", 1840, 420, 90, "100K", "V5 grid-leak resistor."),
  c("resistor", "R21", 1920, 130, 0, "47K", "V4 grid stopper."),
  c("resistor", "R22", 1920, 510, 0, "47K", "V5 grid stopper."),
  c("resistor", "R23", 1950, 320, 0, "140", "Cathode bias resistor shared by V4 and V5.", { rating: "10W" }),
  c("ecap", "C11", 1950, 260, 180, "25µF", "Cathode bypass cap for V4 and V5.", { rating: "25V" }),
  c("pentode", "V4", 2060, 130, 0, "7591A", "One of two push-pull power tubes, cathode biased.", { pinNums: { P: "3", G1: "6", G2: "4, 8", K: "5" } }),
  c("pentode", "V5", 2060, 510, 180, "7591A", "One of two push-pull power tubes, cathode biased.", { mirror: true, pinNums: { P: "3", G1: "6", G2: "4, 8", K: "5" } }),
  c("xfmr", "T2", 2390, 320, 0, "Output", "Output transformer, Ampeg 151 B, for an 8Ω speaker. Plate leads brown (V4) and blue (V5), red to B+; secondary green and black.", { windings: [{ side: "L", pins: ["BRN", "RED", "BLU"], label: "Primary" }, { side: "R", pins: ["GRN", "BLK"], label: "8Ω" }] }),
  c("resistor", "R24", 2470, 180, 90, "no value", "Negative feedback resistor. The sheet gives no value."),
  c("speaker", "SP1", 2570, 330, 0, "8Ω", "Speaker, 8Ω."),

  /* ---- Reverb ---- */
  c("resistor", "R25", 160, 800, 90, "220K", "V2B grid-leak resistor."),
  c("triode", "V2B", 260, 720, 0, "6U10", "Reverb driver.", { pinNums: { P: "2", G: "11", K: "3" } }),
  c("resistor", "R26", 260, 840, 90, "1K", "V2B cathode bias resistor."),
  c("ecap", "C12", 330, 840, 90, "10µF", "V2B cathode bypass cap.", { rating: "12V" }),
  c("resistor", "R27", 260, 590, 90, "10K", "V2B plate load."),
  c("capacitor", "C13", 400, 730, 90, ".02µF", "Takes the highest frequencies to ground."),
  c("capacitor", "C14", 470, 650, 0, ".47µF", "Coupling cap to the reverb unit."),
  c("block", "RV1", 640, 720, 0, "Echo unit", "Reverb spring unit (\"Echo Unit\" on the sheet).", { blockPins: [{ name: "in", side: "L", label: "in" }, { name: "out", side: "R", label: "out" }, { name: "g", side: "B", label: "" }] }),
  c("resistor", "R28", 740, 800, 90, "22K", "Load on the reverb unit's output."),
  c("resistor", "R29", 800, 720, 0, "10K", "In series with V2C's grid."),
  c("triode", "V2C", 940, 720, 0, "6U10", "Reverb recovery stage.", { pinNums: { P: "5", G: "7", K: "6" } }),
  c("capacitor", "C15", 890, 800, 0, ".005µF", "Cuts the highest frequencies in the reverb."),
  c("resistor", "R30", 940, 860, 90, "3.3K", "V2C cathode bias resistor."),
  c("ecap", "C16", 1020, 860, 90, "6.4µF", "V2C cathode bypass cap.", { rating: "40V" }),
  c("resistor", "R31", 940, 590, 90, "470K", "V2C plate load."),
  c("capacitor", "C17", 1020, 650, 0, ".005µF", "Coupling cap to the dimension control."),
  c("pot", "VR4", 1150, 720, 270, "500K", "Dimension control: the reverb level.", { panel: "Dimension", mirror: true }),
  c("capacitor", "C18", 1260, 650, 0, ".002µF", "Thins the reverb signal on its way to the mixer."),

  /* ---- Tremolo ---- */
  c("triode", "V1B", 360, 1160, 0, "12AX7", "Tremolo oscillator.", { mirror: true, pinNums: { P: "1", G: "2", K: "3" } }),
  c("resistor", "R32", 360, 1040, 90, "470K", "V1B plate load."),
  c("resistor", "R33", 360, 1280, 90, "4.7K", "V1B cathode resistor: grounded at the footswitch jack, which turns the tremolo on."),
  c("ecap", "C19", 280, 1280, 90, "25µF", "V1B cathode bypass cap.", { rating: "25V" }),
  c("resistor", "R34", 460, 1240, 90, "270K", "V1B grid-leak resistor."),
  c("capacitor", "C20", 530, 1160, 0, ".05µF", "Tremolo oscillator: phase-shift cap."),
  c("resistor", "R35", 600, 1240, 90, "120K", "Sets the fastest tremolo speed."),
  c("pot", "VR5", 600, 1330, 0, "500K", "Speed control: the tremolo's rate.", { mirror: true }),
  c("capacitor", "C21", 670, 1160, 0, ".05µF", "Tremolo oscillator: phase-shift cap."),
  c("resistor", "R36", 740, 1240, 90, "120K", "Tremolo oscillator: phase-shift resistor."),
  c("capacitor", "C22", 600, 1100, 0, ".05µF", "Tremolo oscillator: phase-shift cap, from V1B's plate."),
  c("resistor", "R37", 600, 1030, 0, "390K", "In series with the lamp in the photocell."),
  c("block", "PC1", 900, 1040, 0, "CL1110M", "Tremolo photocell: a neon lamp and a light-dependent resistor in one case. As the lamp flashes, the resistor, between X and Y, lets more signal past VR1.", { blockPins: [{ name: "+", side: "L", label: "+ lamp" }, { name: "-", side: "L", label: "- lamp" }, { name: "X", side: "R", label: "LDR" }, { name: "Y", side: "R", label: "LDR" }] }),
  c("block", "FS", 240, 1410, 0, "Footswitch", "Reverb / tremolo footswitch jack, a 3-wire jack. Grounding the ring shorts the reverb unit's input; grounding the tip runs the tremolo. With no plug in, the switch contact (sw) touches the tip, so the tremolo runs.", { ref: "J3", blockPins: [{ name: "R", side: "L", label: "ring" }, { name: "T", side: "R", label: "tip" }, { name: "SW", side: "R", label: "sw" }, { name: "S", side: "R", label: "slv" }] }),

  /* ---- Mains ---- */
  c("block", "PL", 1060, 1160, 0, "120V AC", "2-prong mains plug, 120V, 50-60 cycles. Fit a 3-prong cord with a real ground instead.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("block", "OUT", 1190, 1240, 0, "Outlet", "Convenience outlet for other equipment. It stays live with the amp switched off, and the fuse doesn't protect it.", { blockPins: [{ name: "a", side: "T", label: "" }, { name: "b", side: "B", label: "" }] }),
  c("fuse", "F1", 1240, 1150, 0, "3A", "Mains fuse."),
  c("capacitor", "C23", 1300, 1230, 90, ".047µF", "Line to chassis: a \"death cap\". If it shorts, the chassis is live. Leave it out of any build.", { rating: "600V" }),
  c("switch", "S1", 1360, 1150, 0, "Power", "Power switch."),
  c("lamp", "NE1", 1420, 1230, 90, "Neon", "Pilot light: a neon lamp with its own resistor."),

  /* ---- Power supply ---- */
  c("xfmr", "T1", 1540, 1190, 0, "Power", "Power transformer, Ampeg PT-110 V. Primary leads red/black and black, HV leads red, heater leads green/red and green with a white center tap. The sheet gives no HV voltage.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  c("diode", "D1", 1690, 1080, 270, "1A 800 PIV", "Bridge rectifier."),
  c("diode", "D2", 1690, 1220, 270, "1A 800 PIV", "Bridge rectifier."),
  c("diode", "D3", 1800, 1080, 270, "1A 800 PIV", "Bridge rectifier."),
  c("diode", "D4", 1800, 1220, 270, "1A 800 PIV", "Bridge rectifier."),
  c("switch", "S2", 1880, 1280, 0, "Standby", "Standby switch: opens the rectifier's ground return."),
  c("ecap", "C24", 1890, 1100, 90, "70µF", "First filter cap.", { rating: "450V" }),
  c("resistor", "R38", 1970, 1030, 0, "1K", "Dropping resistor to the screen supply.", { rating: "2W" }),
  c("ecap", "C25", 2040, 1100, 90, "40µF", "Filter cap for the screens, the reverb driver and the tremolo.", { rating: "450V" }),
  c("resistor", "R39", 2120, 1030, 0, "10K", "Dropping resistor to the phase inverter's supply.", { rating: "1W" }),
  c("ecap", "C26", 2190, 1100, 90, "20µF", "Filter cap for the phase inverter and V2A.", { rating: "450V" }),
  c("resistor", "R40", 2270, 1030, 0, "47K", "Dropping resistor to the supply of V1A and the reverb recovery stage."),
  c("ecap", "C27", 2340, 1100, 90, "20µF", "Filter cap for V1A and the reverb recovery stage.", { rating: "450V" }),
  c("block", "HT", 1720, 1400, 0, "Heaters", "Heaters, 6.3V AC. Their center tap goes to E, the power tubes' cathodes, which lifts the heaters a few volts above ground to lower the hum.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),

  /* ---- Junctions, grounds and supply labels ---- */
  jn("J270x200", 270, 200),
  jn("J330x200", 330, 200),
  gnd("G90x250", 90, 250),
  jn("J110x400", 110, 400),
  gnd("G110x430", 110, 430),
  gnd("G330x340", 330, 340),
  jn("J430x260", 430, 260),
  gnd("G430x370", 430, 370),
  gnd("G500x370", 500, 370),
  nl("N430x20", 430, 20, 270, "D"),
  jn("J430x130", 430, 130),
  jn("J560x130", 560, 130),
  nl("N590x130", 590, 130, 0, "X"),
  jn("J700x60", 700, 60),
  jn("J760x130", 760, 130),
  jn("J760x260", 760, 260),
  nl("N730x130", 730, 130, 180, "Y"),
  jn("J820x260", 820, 260),
  jn("J680x350", 680, 350),
  gnd("G680x460", 680, 460),
  jn("J680x160", 680, 160),
  gnd("G590x350", 590, 350),
  gnd("G900x380", 900, 380),
  jn("J1040x260", 1040, 260),
  gnd("G1040x370", 1040, 370),
  gnd("G1110x370", 1110, 370),
  nl("N1040x20", 1040, 20, 270, "C"),
  jn("J1040x130", 1040, 130),
  jn("J1200x130", 1200, 130),
  jn("J1270x130", 1270, 130),
  jn("J1420x200", 1420, 200),
  gnd("G1270x250", 1270, 250),
  jn("J1420x650", 1420, 650),
  gnd("G1420x800", 1420, 800),
  jn("J160x720", 160, 720),
  nl("N1560x20", 1560, 20, 270, "C"),
  jn("J1560x130", 1560, 130),
  jn("J1560x260", 1560, 260),
  gnd("G1560x370", 1560, 370),
  jn("J1490x560", 1490, 560),
  jn("J1560x730", 1560, 730),
  jn("J1560x620", 1560, 620),
  gnd("G1560x830", 1560, 830),
  jn("J1700x130", 1700, 130),
  nl("N1700x20", 1700, 20, 270, "C"),
  jn("J1840x130", 1840, 130),
  jn("J1840x510", 1840, 510),
  jn("J1840x320", 1840, 320),
  gnd("G1810x320", 1810, 320, 90),
  jn("J1890x320", 1890, 320),
  jn("J2010x320", 2010, 320),
  jn("J2060x320", 2060, 320),
  nl("N2090x320", 2090, 320, 0, "E"),
  jn("J2160x120", 2160, 120),
  nl("N2160x90", 2160, 90, 270, "B"),
  nl("N2260x320", 2260, 320, 180, "B+"),
  jn("J2470x310", 2470, 310),
  jn("J2490x350", 2490, 350),
  gnd("G2490x390", 2490, 390),
  gnd("G160x850", 160, 850),
  jn("J260x780", 260, 780),
  gnd("G260x890", 260, 890),
  gnd("G330x890", 330, 890),
  nl("N260x540", 260, 540, 270, "B"),
  jn("J260x650", 260, 650),
  jn("J400x650", 400, 650),
  gnd("G400x780", 400, 780),
  jn("J540x720", 540, 720),
  gnd("G610x780", 610, 780),
  jn("J740x720", 740, 720),
  jn("J840x720", 840, 720),
  gnd("G740x850", 740, 850),
  jn("J940x800", 940, 800),
  gnd("G940x910", 940, 910),
  gnd("G1020x910", 1020, 910),
  nl("N940x540", 940, 540, 270, "D"),
  jn("J940x650", 940, 650),
  gnd("G1150x770", 1150, 770),
  nl("N360x990", 360, 990, 270, "B"),
  jn("J360x1100", 360, 1100),
  jn("J360x1220", 360, 1220),
  gnd("G280x1330", 280, 1330),
  jn("J460x1160", 460, 1160),
  jn("J600x1160", 600, 1160),
  jn("J740x1160", 740, 1160),
  gnd("G740x1290", 740, 1290),
  gnd("G460x1290", 460, 1290),
  gnd("G650x1330", 650, 1330, 270),
  jn("J430x1100", 430, 1100),
  gnd("G800x1080", 800, 1080),
  nl("N1000x1030", 1000, 1030, 0, "X"),
  nl("N1000x1050", 1000, 1050, 0, "Y"),
  jn("J340x1410", 340, 1410),
  gnd("G340x1460", 340, 1460),
  jn("J1180x1150", 1180, 1150),
  jn("J1300x1150", 1300, 1150),
  jn("J1420x1150", 1420, 1150),
  jn("J1180x1320", 1180, 1320),
  gnd("G1300x1280", 1300, 1280),
  jn("J1420x1320", 1420, 1320),
  jn("J1690x1140", 1690, 1140),
  jn("J1800x1030", 1800, 1030),
  jn("J1800x1160", 1800, 1160),
  jn("J1800x1280", 1800, 1280),
  gnd("G1930x1280", 1930, 1280, 270),
  jn("J1890x1030", 1890, 1030),
  jn("J2040x1030", 2040, 1030),
  jn("J2190x1030", 2190, 1030),
  jn("J2340x1030", 2340, 1030),
  nl("N2370x1030", 2370, 1030, 0, "D"),
  nl("N1890x1000", 1890, 1000, 270, "B+"),
  gnd("G1890x1150", 1890, 1150),
  nl("N2040x1000", 2040, 1000, 270, "B"),
  gnd("G2040x1150", 2040, 1150),
  nl("N2190x1000", 2190, 1000, 270, "C"),
  gnd("G2190x1150", 2190, 1150),
  gnd("G2340x1150", 2340, 1150),
  nl("N1600x1210", 1600, 1210, 0, "E"),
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
  ...run("J1.T", "R1", "J270x200", "J330x200", "V1A.G"),
  ...run("J1.S", "G90x250"),
  ...run("J2.T", "R2", [270, 380], "J270x200"),
  ...run("J2.S", "J110x400", "G110x430"),
  ...run("J2.SW", [110, 360], "J110x400"),
  ...run("J330x200", "R3", "G330x340"),
  ...run("V1A.K", "J430x260", "R4", "G430x370"),
  ...run("J430x260", [500, 260], "C1", "G500x370"),
  ...run("N430x20", "R5", "J430x130", "V1A.P"),
  ...run("J430x130", "C2", "J560x130", "N590x130"),
  ...run("J560x130", [560, 60], "VR1.cw"),
  ...run("VR1.ccw", "J700x60", [760, 60], "J760x130", "J760x260"),
  ...run("VR1.w", [650, 20], [700, 20], "J700x60"),
  ...run("N730x130", "J760x130"),
  // Tone and volume
  ...run("J760x260", "VR2.w"),
  ...run("J760x260", "J820x260", [900, 260], "VR3.cw"),
  ...run("J820x260", "C3", [820, 350], "J680x350"),
  ...run("R6.2", "J820x260"),
  ...run("VR2.ccw", "J680x350", "R7", "G680x460"),
  ...run("VR2.cw", "J680x160", [820, 160], "R6"),
  ...run("J680x160", [590, 160], "C4", "G590x350"),
  ...run("VR3.ccw", "G900x380"),
  ...run("VR3.w", [960, 330], [960, 200], "V2A.G"),
  // Second stage and mixer
  ...run("V2A.K", "J1040x260", "R8", "G1040x370"),
  ...run("J1040x260", [1110, 260], "C5", "G1110x370"),
  ...run("N1040x20", "R9", "J1040x130", "V2A.P"),
  ...run("J1040x130", "C6", "J1200x130", "J1270x130", "R10", [1420, 130], "J1420x200", "V3A.G"),
  ...run("J1270x130", "C7", "G1270x250"),
  ...run("J1420x200", "R11", "J1420x650", "R12", "G1420x800"),
  ...run("J1200x130", [1200, 480], [100, 480], [100, 720], "J160x720", "V2B.G"),
  // Phase inverter
  ...run("N1560x20", "R13", "J1560x130", "V3A.P"),
  ...run("V3A.K", "J1560x260", "R14", "G1560x370"),
  ...run("J1560x130", [1490, 130], "C8", "J1490x560", "V3B.G"),
  ...run("J1490x560", "R15", [1490, 730], "J1560x730"),
  ...run("V3B.K", "J1560x620", "R16", "J1560x730", "R17", "G1560x830"),
  ...run("V3B.P", [1560, 460], [1700, 460], "J1700x130"),
  ...run("N1700x20", "R18", "J1700x130", "C9", "J1840x130", "R21", "V4.G1"),
  ...run("J1560x620", [1640, 620], [1640, 510], "C10", "J1840x510", "R22", "V5.G1"),
  // Power stage
  ...run("J1840x130", "R19", "J1840x320", "R20", "J1840x510"),
  ...run("J1840x320", "G1810x320"),
  ...run("J1840x320", "J1890x320", "R23", "J2010x320", "J2060x320", "N2090x320"),
  ...run("J1890x320", [1890, 260], "~C11", [2010, 260], "J2010x320"),
  ...run("V4.K", "J2060x320", "V5.K"),
  ...run("V4.G2", "J2160x120", [2160, 520], "V5.G2"),
  ...run("J2160x120", "N2160x90"),
  ...run("V4.P", [2060, 40], [2280, 40], [2280, 300], "T2.BRN"),
  ...run("V5.P", [2060, 600], [2280, 600], [2280, 340], "T2.BLU"),
  ...run("N2260x320", "T2.RED"),
  ...run("T2.GRN", "J2470x310", "SP1.+"),
  ...run("T2.BLK", [2460, 330], [2460, 350], "J2490x350", "SP1.-"),
  ...run("J2490x350", "G2490x390"),
  ...run("J1560x260", [1630, 260], [1630, -40], [2470, -40], "R24", "J2470x310"),
  // Reverb
  ...run("J160x720", "R25", "G160x850"),
  ...run("V2B.K", "J260x780", "R26", "G260x890"),
  ...run("J260x780", [330, 780], "C12", "G330x890"),
  ...run("N260x540", "R27", "J260x650", "V2B.P"),
  ...run("J260x650", "J400x650", "C13", "G400x780"),
  ...run("J400x650", "C14", [540, 650], "J540x720", "RV1.in"),
  ...run("RV1.g", "G610x780"),
  ...run("RV1.out", "J740x720", "R29", "J840x720", "V2C.G"),
  ...run("J740x720", "R28", "G740x850"),
  ...run("J840x720", [840, 800], "C15", "J940x800"),
  ...run("V2C.K", "J940x800", "R30", "G940x910"),
  ...run("J940x800", [1020, 800], "C16", "G1020x910"),
  ...run("N940x540", "R31", "J940x650", "V2C.P"),
  ...run("J940x650", "C17", [1080, 650], [1080, 720], "VR4.w"),
  ...run("VR4.ccw", "G1150x770"),
  ...run("VR4.cw", [1150, 650], "C18", "J1420x650"),
  // Tremolo
  ...run("N360x990", "R32", "J360x1100", "V1B.P"),
  ...run("V1B.K", "J360x1220", "R33", [360, 1390], "FS.T"),
  ...run("J360x1220", [280, 1220], "C19", "G280x1330"),
  ...run("V1B.G", "J460x1160", "C20", "J600x1160", "C21", "J740x1160", "R36", "G740x1290"),
  ...run("J460x1160", "R34", "G460x1290"),
  ...run("J600x1160", "R35", "VR5.w"),
  ...run("VR5.cw", "G650x1330"),
  ...run("J360x1100", "J430x1100", "C22", [740, 1100], "J740x1160"),
  ...run("J430x1100", [430, 1030], "R37", "PC1.+"),
  ...run("PC1.-", [800, 1050], "G800x1080"),
  ...run("PC1.X", "N1000x1030"),
  ...run("PC1.Y", "N1000x1050"),
  ...run("J540x720", [540, 950], [80, 950], [80, 1390], "FS.R"),
  ...run("FS.SW", "J340x1410", "G340x1460"),
  ...run("FS.S", [340, 1430], "J340x1410"),
  // Mains
  ...run("PL.L", "J1180x1150", "F1", "J1300x1150", "S1", "J1420x1150", [1470, 1150], [1470, 1180], "T1.P1"),
  ...run("J1180x1150", "OUT.a"),
  ...run("OUT.b", "J1180x1320"),
  ...run("J1300x1150", "C23", "G1300x1280"),
  ...run("J1420x1150", "NE1", "J1420x1320"),
  ...run("PL.N", [1130, 1170], [1130, 1320], "J1180x1320", "J1420x1320", [1470, 1320], [1470, 1200], "T1.P2"),
  // Power supply
  ...run("T1.HV1", "J1690x1140", "D1", [1690, 1030], "J1800x1030"),
  ...run("T1.HV2", "J1800x1160", "D3", "J1800x1030"),
  ...run("D2", "J1690x1140"),
  ...run("D4", "J1800x1160"),
  ...run("D2.a", [1690, 1280], "J1800x1280", "S2", "G1930x1280"),
  ...run("D4.a", "J1800x1280"),
  ...run("J1800x1030", "J1890x1030", "R38", "J2040x1030", "R39", "J2190x1030", "R40", "J2340x1030", "N2370x1030"),
  ...run("N1890x1000", "J1890x1030", "C24", "G1890x1150"),
  ...run("N2040x1000", "J2040x1030", "C25", "G2040x1150"),
  ...run("N2190x1000", "J2190x1030", "C26", "G2190x1150"),
  ...run("J2340x1030", "C27", "G2340x1150"),
  ...run("T1.H1", [1650, 1190], [1650, 1390], "HT.a"),
  ...run("T1.HCT", "N1600x1210"),
  ...run("T1.H2", [1620, 1230], [1620, 1410], "HT.b"),
];

const schematic: Schematic = {
  title: "Ampeg AC-12",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 20, y: 430, width: 60, text: "Accord." },
    { id: "a2", x: 1920, y: 1350, width: 560, text: "Heaters: 12AX7 and 12DW7 pins 4 + 5 and 9; 6U10 pins 1 and 12; 7591A pins 2 and 7." },
    { id: "a3", x: 1920, y: 1410, width: 560, text: "The supply letters B, C, D and E, and the photocell leads X and Y, are the sheet's own. It letters nothing else but the tubes: the other part numbers, and the B+ label, are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "ampeg-ac-12",
  name: "AC-12",
  maker: "Ampeg",
  family: "AC",
  code: "AC-12",
  years: "1960s",
  era: "60s",
  summary:
    "An accordion and instrument combo with reverb and tremolo, and a pair of cathode-biased 7591As. One input is for the accordion, the other for an instrument. One tone control cuts the highs, the tremolo works by a photocell in the signal path, and the reverb level is marked Dimension. Three of its stages come from a single 6U10 triple triode, and a 12DW7 drives the power tubes, with feedback from the speaker.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a clear modern redraw by Joe Piazza dated 2/21/97, not a factory sheet. Check first: the negative feedback resistor (R24 here) has no value on the sheet, and both power tubes' grid stoppers (R21, R22) are printed as 47K. The sheet numbers only the tubes; the other part numbers are ours. Which triode of V1, V2 and V3 is A, B or C is our choice; the pin numbers are the sheet's. It gives no voltages, no HV winding voltage, no speaker size and no type for the reverb unit. Which end of the intensity and speed controls is clockwise isn't marked. The photocell's lamp is marked + and -, as the sheet has it. Years and output power are not on the sheet. There is no layout.",
  sources: [{ file: "Amps2/Ampeg/AC/AC-12.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 20-25W (not on the sheet)",
    preamp: "1 × 12AX7, 1 × 6U10 (a triple triode), 1 × 12DW7",
    powerTubes: "2 × 7591A (push-pull, cathode biased)",
    rectifier: "Solid-state (diode bridge)",
    bias: "cathode",
    controls: "Volume, Tone, Dimension (reverb), Intensity, Speed. Power and standby switches, reverb/tremolo footswitch",
    speaker: "8Ω (size not on the sheet)",
    difficulty: 4,
    buildHours: "25–35",
    approxCost: "$600–900",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "7591A",
    powerTubeCount: 2,
    deathCap: true,
    standby: true,
    reverb: true,
    tremolo: "opto",
    board: "turret",
    extraSteps: [
      {
        title: "Choose the feedback resistor",
        body: "The sheet gives R24 no value. Start with 6.8K or more and compare the tone with R24 lifted. If the amp howls when you connect it, swap the output transformer's two plate leads.",
      },
      {
        title: "Heater center tap",
        body: "The heater winding's center tap goes to the power tubes' cathodes, not to ground. Don't add a second ground to the heaters, or it will short the cathode resistor.",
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
      body: "Fit a 3-prong cord, bond its ground to the chassis, and leave out C23. This is a safety upgrade, not a tone mod: do it on every build.",
      patch: { removeWires: [{ a: "J1300x1150.j", b: "C23.1" }, { a: "C23.2", b: "G1300x1280.g" }], removeParts: ["C23", "G1300x1280"] },
    },
  ],
  extraBom: standardHardware({
    board: "turret",
    noval: 2,
    octal: 2,
    knobs: 5,
    extra: [
      { item: "12-pin compactron socket (6U10)", qty: 1 },
      { item: "Input jacks (one switched)", qty: 2 },
      { item: "3-wire switched footswitch jack and two-button footswitch", qty: 1 },
      { item: "Reverb spring unit", qty: 1 },
      { item: "Neon pilot lamp", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
