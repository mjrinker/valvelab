/**
 * Gibson Titan Medalist: transcribed from the one-page schematic Amps1/Gibson/Medalist/Titan Medalist.pdf.
 *
 * The page is only the right-hand half of a two-page spread from a book: most of the preamp is missing.
 * Part numbers are the sheet's own.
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
const power = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "414V", G2: "415V" } };
const powerRole = (pair: string) => `One of four push-pull power tubes, fixed bias, in parallel with ${pair}.`;

const parts: Part[] = [
  /* ---- Lines from the missing page, and V2B ---- */
  c("block", "IN1", 80, 200, 0, "Preamp", "A line cut off at the page's edge: the signal from the rest of the preamp.", { blockPins: [{ name: "out", side: "R", label: "" }] }),
  c("block", "IN2", 80, 700, 0, "Preamp", "A line cut off at the page's edge: the signal to V2B's grid.", { blockPins: [{ name: "out", side: "R", label: "" }] }),
  jn("JN", 240, 200),
  jn("JNC", 240, 350),
  c("capacitor", "C22", 300, 410, 90, "330pF", "Takes the very highest frequencies to ground after the channels mix."),
  gnd("GC22", 300, 460),
  c("resistor", "R16", 330, 540, 0, "100K", "V2B's mixing resistor."),
  jn("JP2", 480, 540),
  jn("JP2b", 480, 620),
  c("resistor", "R15", 600, 610, 90, "100K", "V2B plate load."),
  nl("N2B", 600, 660, 90, "287V"),
  c("capacitor", "C9", 400, 620, 0, "330pF", "Treble feedback cap, from plate to grid through the treble control."),
  jn("JG2", 360, 700),
  c("pot", "R60", 360, 780, 270, "500K", "Treble control: feeds V2B's highs back to its grid. Turned down, more comes back and the highs cancel.", { panel: "Treble" }),
  gnd("GR60", 360, 830),
  c("triode", "V2B", 480, 700, 0, "12AU7", "Preamp stage, the last of its channel.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "124V", K: "6.0V" } }),
  jn("JK2", 480, 770),
  c("resistor", "R14", 480, 830, 90, "3.3K", "V2B cathode bias resistor."),
  gnd("GR14", 480, 880),
  c("capacitor", "C10", 560, 830, 90, ".1µF", "V2B cathode bypass: a small value, so it boosts the mids and highs more than the bass."),
  gnd("GC10", 560, 880),

  /* ---- Phase inverter and driver ---- */
  c("capacitor", "C23", 310, 200, 0, ".0047µF", "Coupling cap to the phase inverter."),
  jn("JG3", 390, 200),
  c("resistor", "R32", 390, 280, 90, "470K", "V6A grid leak, returned to the cathode divider for bias."),
  c("triode", "V6A", 480, 200, 0, "12AU7", "Phase inverter (cathodyne): equal and opposite signals at its plate and cathode.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "178V", K: "111V" } }),
  c("resistor", "R33", 480, 290, 90, "3.3K", "V6A cathode bias resistor."),
  jn("JT", 480, 350),
  c("resistor", "R34", 480, 410, 90, "100K", "V6A cathode load: 107V at its top."),
  gnd("GR34", 480, 460),
  jn("JP3", 480, 130),
  c("resistor", "R35", 480, 70, 90, "100K", "V6A plate load."),
  nl("N6A", 480, 20, 270, "287V"),
  c("capacitor", "C24", 570, 130, 0, ".022µF", "Coupling cap to V5A."),
  c("capacitor", "C25", 580, 470, 0, ".022µF", "Coupling cap to V5B."),
  jn("JG4", 640, 130),
  jn("JG5", 640, 470),
  c("resistor", "R36", 640, 210, 90, "220K", "V5A grid-leak resistor."),
  jn("JG0", 640, 300),
  gnd("GJG", 610, 300, 90),
  c("resistor", "R37", 640, 390, 90, "220K", "V5B grid-leak resistor."),
  c("triode", "V5A", 750, 130, 0, "6FQ7", "Driver for V8 and V9, one half of a push-pull pair.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "137V", K: "4.4V" } }),
  c("triode", "V5B", 750, 470, 180, "6FQ7", "Driver for V10 and V11, one half of a push-pull pair.", { ...flip, pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "137V" } }),
  c("resistor", "R38", 690, 300, 0, "680", "Cathode bias resistor shared by V5A and V5B."),
  jn("JK4", 750, 300),
  jn("JP4", 850, 60),
  jn("JP5", 850, 620),
  c("resistor", "R39", 850, 200, 90, "47K", "V5A plate load."),
  jn("JPM", 850, 340),
  nl("NPM", 880, 340, 0, "305V"),
  c("resistor", "R40", 850, 480, 90, "47K", "V5B plate load."),
  c("capacitor", "C26", 930, 60, 0, ".1µF", "Coupling cap to V8 and V9."),
  c("capacitor", "C27", 930, 620, 0, ".1µF", "Coupling cap to V10 and V11."),

  /* ---- Power stage ---- */
  jn("JGA", 1010, 60),
  jn("JGA2", 1010, 230),
  c("resistor", "R41", 1010, 290, 90, "47K", "V8 and V9 grid-leak resistor, to the bias supply."),
  jn("JBI", 1010, 340),
  nl("NBI", 1040, 340, 0, "-45.5V"),
  c("resistor", "R42", 1010, 390, 90, "47K", "V10 and V11 grid-leak resistor, to the bias supply."),
  jn("JGB2", 1010, 450),
  jn("JGB", 1010, 620),
  c("resistor", "R44", 1110, 60, 0, "1K", "V8 grid stopper."),
  c("resistor", "R43", 1110, 230, 0, "1K", "V9 grid stopper."),
  c("resistor", "R45", 1110, 450, 0, "1K", "V10 grid stopper."),
  c("resistor", "R46", 1110, 620, 0, "1K", "V11 grid stopper."),
  c("pentode", "V8", 1240, 60, 0, "6L6GC", powerRole("V9"), power),
  c("pentode", "V9", 1240, 230, 0, "6L6GC", powerRole("V8"), power),
  c("pentode", "V10", 1240, 450, 180, "6L6GC", powerRole("V11"), { ...flip, ...power }),
  c("pentode", "V11", 1240, 620, 180, "6L6GC", powerRole("V10"), { ...flip, ...power }),
  gnd("GV8", 1240, 110),
  jn("JKK", 1240, 340),
  gnd("GKK", 1210, 340, 90),
  gnd("GV11", 1240, 570, 180),
  c("resistor", "R48", 1350, 50, 0, "470", "V8 screen resistor."),
  c("resistor", "R47", 1350, 220, 0, "470", "V9 screen resistor."),
  c("resistor", "R49", 1350, 460, 0, "470", "V10 screen resistor."),
  c("resistor", "R50", 1350, 630, 0, "470", "V11 screen resistor."),
  jn("JS9", 1410, 220),
  jn("JSC", 1410, 340),
  jn("JS10", 1410, 460),
  jn("JPU", 1470, 170),
  jn("JPL", 1470, 510),
  jn("JSC2", 1520, 340),
  nl("NSC", 1520, 310, 270, "415V"),
  c("xfmr", "T2", 1680, 340, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  jn("JSG", 1770, 350),
  gnd("GT2", 1770, 390),
  c("jack", "J3", 1860, 330, 0, "To cabinet", "Speaker jack. The sheet doesn't number it, and draws a switch contact on it that connects to nothing.", { mirror: true }),

  /* ---- Speaker cabinet ---- */
  c("block", "PL1", 2050, 260, 0, "Plug", "Speaker plug: goes into J3.", { blockPins: [{ name: "T", side: "R", label: "tip" }, { name: "S", side: "R", label: "slv" }] }),
  jn("JS1", 2270, 140),
  c("choke", "L1", 2270, 190, 90, "Coil", "Crossover coil: keeps the highs out of the 15\" speaker. The sheet gives no value."),
  jn("JS2", 2270, 250),
  c("capacitor", "C37", 2200, 310, 90, "30µF", "Crossover cap: takes the remaining highs around the 15\" speaker. Non-polar."),
  jn("JS3", 2200, 380),
  c("speaker", "SP2", 2360, 270, 0, "15\" 16Ω", "15\" speaker, 16Ω, for the lows."),
  jn("JS4", 2320, 380),
  c("capacitor", "C36", 2520, 190, 90, "16µF", "Crossover cap: keeps the lows out of the 10\" speaker. Non-polar."),
  jn("JS5", 2520, 250),
  c("choke", "L2", 2520, 320, 90, "Coil", "Crossover coil: takes the remaining lows around the 10\" speaker. The sheet gives no value."),
  jn("JS6", 2520, 380),
  c("speaker", "SP1", 2640, 270, 0, "10\" 16Ω", "10\" speaker, 16Ω, for the highs."),

  /* ---- Mains ---- */
  c("acin", "AC", 230, 1250, 0, "105-125V", "Mains plug, 105-125V AC, 50-60 cycles, with a ground pin."),
  gnd("GAC", 220, 1310),
  jn("JL0", 340, 1240),
  c("block", "OUT", 350, 1450, 0, "Outlet", "Convenience outlet for other equipment. It stays live with the amp switched off.", { ref: "OUT", blockPins: [{ name: "a", side: "T", label: "" }, { name: "b", side: "B", label: "" }] }),
  c("fuse", "F2", 340, 1310, 90, "3A", "Fuse for the convenience outlet."),
  jn("JN1", 340, 1570),
  c("fuse", "F1", 640, 1170, 0, "2A", "Mains fuse, slow-blow."),
  c("mswitch", "S1A", 490, 1240, 0, "Power", "AC power-polarity switch, section A: switches the mains. Positions: off, standby, on, on.", { poles: 1, throws: 4, throwNames: ["Off", "Stby", "On", "On"], link: "s1", panel: "" }),
  jn("JHF", 700, 1170),
  jn("JH1", 560, 1230),
  jn("JH2", 560, 1250),
  jn("JH3", 560, 1270),
  c("mswitch", "S1B", 490, 1360, 0, "Polarity", "AC power-polarity switch, section B: connects C35 to one side of the line or the other.", { poles: 1, throws: 4, throwNames: ["Off", "Stby", "On", "On"], link: "s1", panel: "" }),
  c("capacitor", "C35", 430, 1420, 90, ".022µF", "Line to chassis: a \"death cap\". If it shorts with the ground pin defeated, the chassis is live. Leave it out of any build."),
  gnd("GC35", 430, 1470),
  jn("JN2", 540, 1570),
  jn("JY", 740, 1170),
  jn("JR", 820, 1170),
  c("lamp", "NE2", 740, 1260, 90, "Amber", "Amber neon lamp: lights on standby."),
  c("lamp", "NE1", 820, 1260, 90, "Red", "Red neon lamp: lights when the amp is on."),
  jn("JR2", 780, 1490),
  c("mswitch", "S1D", 860, 1480, 0, "Lamps", "AC power-polarity switch, section D: picks the amber or the red lamp.", { poles: 1, throws: 4, throwNames: ["Off", "Stby", "On", "On"], link: "s1", mirror: true, panel: "" }),
  jn("JN3", 910, 1570),

  /* ---- Power supply ---- */
  c("xfmr", "T1", 1020, 1280, 0, "Power", "Power transformer: HV secondary with a grounded center tap and a tap for the bias, and a heater winding with a grounded center tap. 330-0-330V AC, with the bias tap at 46V AC. The sheet gives no part number.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "TAP", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GHV", 1080, 1250, 270),
  gnd("GHT", 1080, 1320, 270),
  c("block", "HT", 1210, 1380, 0, "Heaters", "Heaters, 6.3V AC (\"to filaments\").", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  c("diode", "D2", 1170, 1170, 0, "Diode", "HV rectifier. The sheet gives no type."),
  c("diode", "D1", 1170, 1230, 0, "Diode", "HV rectifier. The sheet gives no type."),
  jn("JD", 1230, 1170),
  c("diode", "D3", 1100, 1070, 90, "Diode", "Bias rectifier. The sheet gives no type."),
  jn("JB1", 1100, 1000),
  c("ecap", "C30", 1030, 1060, 270, "10µF", "First bias filter cap, at -60.5V. Its + lead goes to ground."),
  gnd("GC30", 1030, 1110),
  c("resistor", "R51", 1170, 1000, 0, "7.5K", "Bias filter resistor."),
  jn("JB2", 1240, 1000),
  c("ecap", "C31", 1240, 1060, 270, "10µF", "Second bias filter cap. Its + lead goes to ground."),
  gnd("GC31", 1240, 1110),
  jn("JB3", 1320, 1000),
  c("resistor", "R52", 1320, 1060, 90, "22K", "With R51, sets the bias voltage."),
  gnd("GR52", 1320, 1110),
  nl("NB", 1440, 1000, 0, "-45.5V"),
  jn("JC1", 1280, 1170),
  c("ecap", "C29A", 1280, 1240, 90, "20µF", "First filter cap, at 425V, one of two in parallel."),
  gnd("GC29A", 1280, 1290),
  c("choke", "L3", 1440, 1170, 0, "Choke", "Filter choke. The sheet gives no number or value."),
  jn("JC2", 1520, 1170),
  nl("NC2", 1520, 1140, 270, "415V"),
  c("ecap", "C28A", 1520, 1240, 90, "20µF", "Filter cap for the output stage, one of two in parallel."),
  gnd("GC28A", 1520, 1290),
  c("resistor", "R54", 1670, 1170, 0, "3K", "Dropping resistor to the driver's supply."),
  jn("JC3", 1730, 1170),
  c("capacitor", "C34", 1810, 1170, 0, ".022µF", "Across the standby contacts: quiets the switch."),
  c("mswitch", "S1C", 1810, 1060, 0, "Standby", "AC power-polarity switch, section C: on standby it cuts the supply to all but the power tubes.", { poles: 1, throws: 4, throwNames: ["Off", "Stby", "On", "On"], link: "s1", panel: "" }),
  jn("JSD", 1890, 1090),
  jn("JC4", 1890, 1170),
  jn("JC5", 1970, 1170),
  nl("NC5", 1970, 1140, 270, "305V"),
  c("ecap", "C32A", 1970, 1240, 90, "20µF", "Filter cap for the driver's supply."),
  gnd("GC32A", 1970, 1290),
  jn("JC6", 2050, 1170),
  c("resistor", "R53", 2130, 1170, 0, "7.5K", "Feeds the regulator tube."),
  jn("JC7", 2200, 1170),
  nl("NC7", 2200, 1140, 270, "150V (reg)"),
  c("block", "V4", 2290, 1260, 0, "OA2", "Gas regulator tube: holds its supply, which goes to the missing preamp page, at a steady 150V. Pin 1 is the anode, pin 7 the cathode.", { blockPins: [{ name: "A", side: "L", label: "1" }, { name: "K", side: "L", label: "7" }] }),
  gnd("GV4", 2230, 1300),
  c("resistor", "R55", 2130, 1410, 0, "2.2K", "Dropping resistor to the 287V supply."),
  jn("JC8", 2200, 1410),
  c("ecap", "C32B", 2200, 1480, 90, "20µF", "Filter cap for the 287V supply, one of two in parallel."),
  gnd("GC32B", 2200, 1530),
  nl("NC8", 2200, 1380, 270, "287V"),
  jn("JC1b", 1360, 1170),
  c("ecap", "C29B", 1360, 1240, 90, "20µF", "First filter cap, one of two in parallel."),
  gnd("GC29B", 1360, 1290),
  jn("JC2b", 1600, 1170),
  c("ecap", "C28B", 1600, 1240, 90, "20µF", "Filter cap for the output stage, one of two in parallel."),
  gnd("GC28B", 1600, 1290),
  jn("JC8b", 2280, 1410),
  c("ecap", "C33B", 2280, 1480, 90, "20µF", "Filter cap for the 287V supply, one of two in parallel."),
  gnd("GC33B", 2280, 1530),
  c("resistor", "R56", 2360, 1410, 0, "2.2K", "Dropping resistor to the 273V supply."),
  jn("JC9", 2430, 1410),
  c("ecap", "C33A", 2430, 1480, 90, "20µF", "Filter cap for the 273V supply, which goes to the missing preamp page."),
  gnd("GC33A", 2430, 1530),
  nl("NC9", 2470, 1410, 0, "273V"),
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
  // V2B
  ...run("IN1.out", "JN", "C23", "JG3", "V6A.G"),
  ...run("JN", "JNC", [240, 540], "R16", "JP2", "JP2b", "V2B.P"),
  ...run("JNC", [300, 350], "C22", "GC22"),
  ...run("JP2", [600, 540], "R15", "N2B"),
  ...run("JP2b", "~C9", [300, 620], [300, 780], "R60.w"),
  ...run("IN2.out", "JG2", "V2B.G"),
  ...run("JG2", "R60.ccw"),
  ...run("R60.cw", "GR60"),
  ...run("V2B.K", "JK2", "R14", "GR14"),
  ...run("JK2", [560, 770], "C10", "GC10"),
  // Phase inverter and driver
  ...run("JG3", "R32", [390, 350], "JT"),
  ...run("V6A.K", "R33", "JT", "R34", "GR34"),
  ...run("N6A", "R35", "JP3", "V6A.P"),
  ...run("JP3", "C24", "JG4", "V5A.G"),
  ...run("JT", [540, 350], [540, 470], "C25", "JG5", "V5B.G"),
  ...run("JG4", "R36", "JG0", "R37", "JG5"),
  ...run("JG0", "GJG"),
  ...run("JG0", "R38", "JK4"),
  ...run("V5A.K", "JK4", "V5B.K"),
  ...run("V5A.P", [750, 60], "JP4", "C26", "JGA", "R44", "V8.G1"),
  ...run("V5B.P", [750, 620], "JP5", "C27", "JGB", "R46", "V11.G1"),
  ...run("JP4", "R39", "JPM", "R40", "JP5"),
  ...run("JPM", "NPM"),
  // Power stage
  ...run("JGA", "JGA2", "R41", "JBI", "R42", "JGB2", "JGB"),
  ...run("JBI", "NBI"),
  ...run("JGA2", "R43", "V9.G1"),
  ...run("JGB2", "R45", "V10.G1"),
  ...run("V8.K", "GV8"),
  ...run("V9.K", "JKK", "V10.K"),
  ...run("JKK", "GKK"),
  ...run("V11.K", "GV11"),
  ...run("V8.G2", "R48", [1410, 50], "JS9", "JSC", "JS10", [1410, 630], "~R50", "V11.G2"),
  ...run("V9.G2", "R47", "JS9"),
  ...run("V10.G2", "R49", "JS10"),
  ...run("JSC", "JSC2", "T2.CT"),
  ...run("JSC2", "NSC"),
  ...run("V8.P", [1240, -20], [1470, -20], "JPU", [1590, 170], [1590, 320], "T2.P1"),
  ...run("V9.P", [1240, 170], "JPU"),
  ...run("V11.P", [1240, 700], [1470, 700], "JPL", [1590, 510], [1590, 360], "T2.P2"),
  ...run("V10.P", [1240, 510], "JPL"),
  ...run("T2.S1", "J3.T"),
  ...run("T2.S2", "JSG", "J3.S"),
  ...run("JSG", "GT2"),
  // Speaker cabinet
  ...run("PL1.T", [2130, 250], [2130, 140], "JS1", "L1", "JS2", "SP2.+"),
  ...run("JS2", [2200, 250], "C37", "JS3"),
  ...run("JS1", [2520, 140], "C36", "JS5", "L2", "JS6"),
  ...run("JS5", "SP1.+"),
  ...run("PL1.S", [2130, 270], [2130, 380], "JS3", "JS4", "JS6", [2590, 380], [2590, 290], "SP1.-"),
  ...run("SP2.-", [2320, 290], "JS4"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "JL0", "S1A.A"),
  ...run("JL0", "F2", "OUT.a"),
  ...run("OUT.b", "JN1"),
  ...run("AC.N", [290, 1260], [290, 1570], "JN1", "JN2", "JN3", [940, 1570], [940, 1290], "T1.P2"),
  ...run("S1A.A2", "JH1"),
  ...run("S1A.A3", "JH2"),
  ...run("S1A.A4", "JH3"),
  ...run("JH3", "JH2", "JH1", [560, 1170], "F1", "JHF", "JY", "JR", [940, 1170], [940, 1270], "T1.P1"),
  ...run("JHF", [700, 1390], "S1B.A4"),
  ...run("S1B.A3", [540, 1370], "JN2"),
  ...run("S1B.A", [430, 1360], "C35", "GC35"),
  ...run("JY", "NE2", [740, 1470], "S1D.A2"),
  ...run("JR", "NE1", [820, 1330], [780, 1330], "JR2", "S1D.A3"),
  ...run("JR2", [780, 1510], "S1D.A4"),
  ...run("S1D.A", [910, 1480], "JN3"),
  // Power supply
  ...run("T1.HVCT", "GHV"),
  ...run("T1.HCT", "GHT"),
  ...run("T1.H1", [1120, 1300], [1120, 1370], "HT.a"),
  ...run("T1.H2", [1090, 1340], [1090, 1390], "HT.b"),
  ...run("T1.HV1", [1080, 1210], [1080, 1170], "D2", "JD"),
  ...run("T1.HV2", [1120, 1270], [1120, 1230], "D1", [1230, 1230], "JD"),
  ...run("T1.TAP", [1100, 1230], "D3.k"),
  ...run("D3.a", "JB1", "R51", "JB2", "JB3", "NB"),
  ...run("JB1", [1030, 1000], "~C30", "GC30"),
  ...run("JB2", "~C31", "GC31"),
  ...run("JB3", "R52", "GR52"),
  ...run("JD", "JC1", "JC1b", "L3", "JC2", "JC2b", "R54", "JC3", "C34", "JC4", "JC5", "JC6", "R53", "JC7"),
  ...run("JC1", "C29A", "GC29A"),
  ...run("NC2", "JC2", "C28A", "GC28A"),
  ...run("JC3", [1730, 1060], "S1C.A"),
  ...run("S1C.A3", [1890, 1070], "JSD"),
  ...run("S1C.A4", "JSD", "JC4"),
  ...run("NC5", "JC5", "C32A", "GC32A"),
  ...run("NC7", "JC7", [2200, 1250], "V4.A"),
  ...run("V4.K", "GV4"),
  ...run("JC6", [2050, 1410], "R55", "JC8", "C32B", "GC32B"),
  ...run("JC8", "NC8"),
  ...run("JC1b", "C29B", "GC29B"),
  ...run("JC2b", "C28B", "GC28B"),
  ...run("JC8", "JC8b", "R56", "JC9", "NC9"),
  ...run("JC8b", "C33B", "GC33B"),
  ...run("JC9", "C33A", "GC33A"),
];

const schematic: Schematic = {
  title: "Gibson Titan Medalist (second half)",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 60, y: -60, width: 400, text: "The source is only the right-hand page of two. The inputs, the other preamp tubes and the rest of the controls are on the missing page." },
    { id: "a2", x: 1750, y: 560, width: 560, text: "Heaters: 12AU7 pins 4 + 5 and 9; 6FQ7 pins 4 and 5; 6L6GC pins 2 and 7. The drawing marks these with arrows. S1A to S1D are four sections of one switch. The supplies of 273V and 150V go to the missing page." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-titan-medalist",
  name: "Titan Medalist (second half)",
  maker: "Gibson",
  family: "Medalist",
  code: "Titan Medalist",
  years: "Late 1960s",
  era: "60s Medalist",
  summary:
    "The power amp, phase inverter, power supply and speaker cabinet of Gibson's big Medalist head, with the last preamp stage of one channel. Four fixed-bias 6L6GCs, driven by a 6FQ7 push-pull pair after a cathodyne phase inverter, feed a cabinet with a 15\" and a 10\" speaker. The sheet we have is only the second page of two, so most of the preamp is missing.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a very clear page that is only the right-hand half of a two-page spread from a book (its caption reads just \"Medalist\" Model.). The left page, with the inputs and most of the preamp, isn't in our sources: the two lines that run off the page end in the blocks IN1 and IN2. Nothing was filled in from other Gibson sheets. The sheet gives no types for the diodes and no values for the coils and transformers; the diodes, fuses and speaker jack aren't numbered (ours here). C36 and C37 are drawn as electrolytics with no polarity. Years are not on the sheet. There is no layout.",
  sources: [{ file: "Amps1/Gibson/Medalist/Titan Medalist.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 90W (not on the sheet)",
    preamp: "12AU7 (phase inverter), 6FQ7 (driver), half a 12AU7 (preamp), OA2 regulator; the rest is on the missing page",
    powerTubes: "4 × 6L6GC (push-pull parallel, fixed bias)",
    rectifier: "Solid-state (two diodes)",
    bias: "fixed",
    controls: "Treble (one channel); the rest are on the missing page. Off/standby/on power switch",
    speaker: "1 × 15\" and 1 × 10\" (16Ω each, with a crossover)",
    difficulty: 4,
    buildHours: "30–45",
    approxCost: "$900–1400",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 4,
    deathCap: true,
    standby: true,
    board: "turret",
    extraSteps: [
      {
        title: "Add a preamp",
        body: "This sheet has only the last stage of one channel. To build a working amp, feed IN1 and IN2 from a preamp of your choice, powered from the 273V or 287V supply. The OA2's 150V supply isn't needed without the missing page's circuits.",
      },
      {
        title: "Simplify the power switch",
        body: "S1 is a four-pole, four-position switch. With a grounded cord, C35 and section B aren't needed: use a plain power switch and a separate standby switch across C34.",
        warning: "C35 connects the mains to the chassis. Don't fit it.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 4,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalPlate: "414V",
    typicalGridBias: "-45.5V",
  }),
  mods: [
    {
      title: "Adjustable bias",
      body: "The bias is set by R51 and R52, with no adjustment. Replace R52 with a 15K resistor and a 25K trimmer wired as a variable resistor, and start with the trimmer at full resistance, which is the coldest setting.",
    },
    {
      title: "Cathode sense resistors",
      body: "Lift each 6L6GC's cathode from ground and add a 1Ω, 1W resistor, so you can read each tube's current as millivolts when you set the bias.",
    },
  ],
  extraBom: standardHardware({
    board: "turret",
    noval: 3,
    octal: 4,
    knobs: 1,
    extra: [
      { item: "7-pin miniature socket (OA2)", qty: 1 },
      { item: "Speaker jack, plug and cable", qty: 1 },
      { item: "Neon lamps and holders", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
