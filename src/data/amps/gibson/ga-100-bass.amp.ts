/**
 * Gibson GA-100 Bass Amp: transcribed from the one-page factory schematic Amps1/Gibson/GA/GA-100 Bass.pdf.
 * The sheet numbers only the tubes (V1 to V9); every other reference designator is ours.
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
const bd6 = { pinNums: { P: "5", G1: "1", G2: "6", K: "7" } };
const beam = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } };
const fm8 = { pinNums: { P: "9", G: "8", K: "7" } };

const T = 150; // top row of the push-pull stages
const M = 460; // middle
const B = 770; // bottom row
const CT = 1000; // compressor, top row
const CM = 1200;
const CB = 1400;
const Y = 1760; // power transformer
const F = 1610; // filter string
const names = ["On", "Standby", "Off"];

const parts: Part[] = [
  /* ---- Inputs ---- */
  c("jack", "J1", 70, 300, 0, "In 1", "Input 1.", { panel: "" }),
  gnd("GJ1", 100, 350),
  c("switch", "SW4", 210, 230, 0, "J1 contact", "Separate switch contact inside input jack 1: closed until a plug goes in. In series with the one in jack 2 it mutes the amp when both jacks are empty.", { panel: "" }),
  c("resistor", "R1", 230, 300, 0, "47K", "Input 1 mixing resistor."),
  jn("JG", 330, 300),
  c("switch", "SW5", 210, 470, 0, "J2 contact", "Separate switch contact inside input jack 2: closed until a plug goes in.", { panel: "" }),
  gnd("GSW5", 260, 470, 270),
  c("jack", "J2", 70, 550, 0, "In 2", "Input 2.", { panel: "" }),
  gnd("GJ2", 100, 600),
  c("resistor", "R2", 230, 550, 0, "47K", "Input 2 mixing resistor."),
  jn("JG2", 330, 550),
  c("resistor", "R3", 330, 610, 90, "470K", "V1A grid leak."),
  gnd("GR3", 330, 660),

  /* ---- First stage ---- */
  c("triode", "V1A", 460, 300, 0, "6EU7", "First gain stage.", { pinNums: { P: "6", G: "5", K: "4" }, voltages: { P: "235V", G: "0V", K: "1.9V" } }),
  jn("JK1", 460, 360),
  c("resistor", "R4", 460, 410, 90, "2.2K", "V1A cathode resistor."),
  gnd("GR4", 460, 460),
  c("ecap", "C1", 390, 410, 90, "20", "V1A cathode bypass."),
  gnd("GC1", 390, 460),
  jn("JP1", 460, 220),
  c("resistor", "R5", 460, 170, 90, "100K", "V1A plate load."),
  nl("NR5", 460, 120, 270, "B+4"),
  c("capacitor", "C2", 540, 220, 0, ".02", "Coupling cap to the tone controls."),

  /* ---- Tone and volume ---- */
  jn("JX", 610, 220),
  c("capacitor", "C3", 680, 140, 0, ".001", "Treble control: passes only the highs."),
  c("pot", "VR1", 860, 140, 180, "1M audio", "Treble control (1M, marked A): mixes highs in at one end and takes them to ground at the other.", flip),
  c("capacitor", "C4", 960, 140, 0, ".005", "Treble control: takes the highs to ground."),
  gnd("GC4", 1010, 140, 270),
  c("capacitor", "C5", 680, 220, 0, ".001", "Bass control: blocks the lows unless the Bass control shorts it."),
  jn("JZ", 740, 220),
  c("pot", "VR2", 680, 300, 0, "2M reverse audio", "Bass control (2M, marked RA), wired as a variable resistor across C5: the lower its resistance, the more bass gets through.", flip),
  c("resistor", "R6", 800, 220, 0, "100K", "Keeps the bass and treble controls from affecting each other."),
  jn("JY", 860, 220),
  c("pot", "VR3", 860, 290, 90, "1M audio", "Volume control (1M, marked A). The sheet doesn't name it."),
  gnd("GVR3", 860, 340),
  c("capacitor", "C6", 950, 290, 0, ".005", "Coupling cap to the phase inverter."),

  /* ---- Phase inverter ---- */
  jn("JG1b", 1010, 290),
  c("triode", "V1B", 1130, 290, 0, "6EU7", "Phase inverter (split load, or cathodyne): equal and opposite signals from its plate and cathode.", { pinNums: { P: "7", G: "8", K: "9" }, voltages: { P: "255V", G: "39V", K: "76V" } }),
  c("resistor", "R7", 1010, 410, 90, "470K", "V1B grid leak."),
  c("resistor", "R8", 1130, 380, 90, "2.7K", "Sets V1B's bias."),
  jn("JTL", 1060, 460),
  jn("JT", 1130, 460),
  c("resistor", "R9", 1130, 520, 90, "100K", "V1B cathode load, equal to the plate load."),
  gnd("GR9", 1130, 570),
  jn("JP1b", 1130, 220),
  c("resistor", "R10", 1130, 170, 90, "100K", "V1B plate load."),
  nl("NR10", 1130, 120, 270, "B+4"),
  jn("JPx", 1200, 220),
  c("capacitor", "C7", 1270, 220, 0, ".02", "Coupling cap to V2."),
  c("capacitor", "C8", 1270, B - 70, 0, ".02", "Coupling cap to V3."),

  /* ---- Driver, with the gain the compressor controls ---- */
  jn("JG2v", 1380, 220),
  c("resistor", "R11", 1380, 320, 90, "220K", "V2 grid leak. It returns to the compressor's control voltage instead of ground."),
  jn("JBI", 1380, M),
  c("resistor", "R12", 1380, 610, 90, "220K", "V3 grid leak, also to the control voltage."),
  jn("JG3v", 1380, B - 70),
  jn("JB2", 1350, M),
  c("capacitor", "C9", 1290, 520, 90, ".05", "Smooths the compressor's control voltage. With R13 it sets how long the compressor takes to let go."),
  gnd("GC9", 1290, 570),
  c("resistor", "R13", 1440, M, 0, "22M", "Lets the control voltage drain away slowly."),
  jn("JGm", 1490, M),
  gnd("GGm", 1490, M + 20),
  c("resistor", "R14", 1540, M, 0, "470Ω", "Cathode resistor shared by V2 and V3."),
  jn("JK2", 1600, M),
  c("pentode", "V2", 1600, 220, 0, "6BD6", "Push-pull driver. The more negative its grid, the less it amplifies: that is how the compressor works. Its suppressor grid (pin 2) ties to the cathode.", { ...bd6, voltages: { P: "120V", G1: "0V", G2: "45V", K: "2.7V" } }),
  c("pentode", "V3", 1600, B - 70, 180, "6BD6", "Push-pull driver, the other half. Its suppressor grid (pin 2) ties to the cathode.", { ...flip, ...bd6, voltages: { P: "120V", G1: "0V", G2: "45V", K: "2.7V" } }),
  jn("JSC", 1660, M),
  c("resistor", "R15", 1720, M, 0, "220K", "Screen supply for V2 and V3."),
  jn("JB3", 1800, M),
  nl("NB3", 1830, M, 0, "B+3"),
  jn("JPV2", 1800, T),
  c("resistor", "R16", 1800, 300, 90, "100K", "V2 plate load."),
  c("resistor", "R17", 1800, 620, 90, "100K", "V3 plate load."),
  jn("JPV3", 1800, B),
  c("capacitor", "C10", 1880, T, 0, ".05", "Coupling cap to V6."),
  c("capacitor", "C11", 1880, B, 0, ".05", "Coupling cap to V7."),

  /* ---- Power stage ---- */
  jn("JG6", 1950, T),
  c("resistor", "R18", 1950, 300, 90, "100K", "V6 grid leak, to the bias supply."),
  jn("JBS", 1950, M),
  nl("NBS", 1980, M, 0, "Bias"),
  c("resistor", "R19", 1950, 620, 90, "100K", "V7 grid leak, to the bias supply."),
  jn("JG7", 1950, B),
  c("resistor", "R20", 2050, T, 0, "1.5K", "V6 grid stopper."),
  jn("JG6b", 2130, T),
  c("resistor", "R21", 2050, B, 0, "1.5K", "V7 grid stopper."),
  jn("JG7b", 2130, B),
  c("mswitch", "SW1a", 2130, 400, 90, "Off-Stby-On", "Second section of the mains switch. In Standby it joins the two power tube grids, so their signals cancel and the amp is silent.", { link: "sw1", poles: 1, throws: 3, throwNames: names, panel: "" }),
  jn("JSW", 2130, M),
  c("pentode", "V6", 2360, T, 0, "6L6GC", "One of two push-pull power tubes, fixed bias.", { ...beam, voltages: { P: "423V", G1: "-38V", G2: "345V", K: "0V" } }),
  c("pentode", "V7", 2360, B, 180, "6L6GC", "One of two push-pull power tubes, fixed bias.", { ...flip, ...beam, voltages: { P: "423V", G1: "-38V", G2: "345V", K: "0V" } }),
  jn("JK6", 2360, M),
  gnd("GK6", 2330, M, 90),
  jn("JS6", 2440, M),
  nl("NS6", 2470, M, 0, "B+2"),
  c("xfmr", "T2", 2720, M, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  nl("NCT", 2640, M, 180, "B+1"),
  c("jacksw", "J3", 2940, M - 10, 0, "Speaker", "Speaker jack. With no plug in, it shorts the output, which protects the output transformer. The sheet shows no speaker.", { ...flip, panel: "" }),
  jn("JSP", 2860, M + 10),
  gnd("GSP", 2860, M + 40),

  /* ---- Compressor ---- */
  c("capacitor", "C12", 1200, 900, 90, ".02", "Sends the phase inverter's plate signal to the compressor."),
  c("capacitor", "C13", 1060, 900, 90, ".02", "Sends the phase inverter's cathode signal to the compressor."),
  jn("JC4", 1300, CT),
  c("resistor", "R22", 1300, 1050, 90, "470K", "V4 grid leak, upper part."),
  jn("JD1", 1300, 1100),
  c("resistor", "R23", 1300, 1150, 90, "82K", "V4 grid leak, lower part."),
  jn("JGc", 1300, CM),
  gnd("GGc", 1270, CM, 90),
  c("resistor", "R24", 1300, 1250, 90, "82K", "V5 grid leak, lower part."),
  jn("JD2", 1300, 1300),
  c("resistor", "R25", 1300, 1350, 90, "470K", "V5 grid leak, upper part."),
  jn("JC5", 1300, CB),
  c("switch", "SW2", 1150, CM, 90, "Compression", "Compression switch: joins the two grid leak chains where their 470K and 82K resistors meet.", { panel: "" }),
  jn("JGc2", 1380, CM),
  c("resistor", "R26", 1440, CM, 0, "3.9K", "Cathode resistor shared by V4 and V5. Its voltage also holds back the first diode of each tube, so quiet notes aren't compressed."),
  jn("JKc2", 1500, CM),
  c("ecap", "C14", 1440, 1260, 180, "20", "Bypass for the compressor's cathodes."),
  c("triode", "V4A", 1540, CT, 0, "6FM8", "Compressor amplifier, one phase. V4's two diodes are drawn beside it.", { ...fm8, voltages: { P: "260V", G: "0V", K: "3.8V" } }),
  c("triode", "V5A", 1540, CB, 180, "6FM8", "Compressor amplifier, the other phase. V5's two diodes are drawn beside it.", { ...flip, ...fm8, voltages: { P: "260V", G: "0V", K: "3.8V" } }),
  jn("JKc", 1540, CM),
  jn("JP4", 1660, 930),
  c("capacitor", "C15", 1660, 980, 90, ".1", "Feeds V4's amplified signal to its diodes."),
  jn("JD4", 1660, 1040),
  c("diode", "V4B", 1660, 1090, 90, "6FM8", "V4's first diode: pin 2 is its plate, pin 3 its cathode. It charges C15 on positive peaks.", { pinNums: { a: "2", k: "3" }, voltages: { a: "1.6V", k: "3.8V" } }),
  c("diode", "V4C", 1740, 1040, 180, "6FM8", "V4's second diode: pin 6 is its plate, pin 1 its cathode. It passes the negative voltage to the driver tubes' grids.", { pinNums: { a: "6", k: "1" }, voltages: { a: "0V", k: "1.6V" } }),
  jn("JKd", 1660, CM),
  c("diode", "V5B", 1660, 1310, 270, "6FM8", "V5's first diode: pin 2 is its plate, pin 3 its cathode.", { pinNums: { a: "2", k: "3" }, voltages: { a: "1.6V", k: "3.8V" } }),
  c("diode", "V5C", 1740, 1360, 180, "6FM8", "V5's second diode: pin 6 is its plate, pin 1 its cathode.", { pinNums: { a: "6", k: "1" }, voltages: { a: "0V", k: "1.6V" } }),
  jn("JD5", 1660, 1360),
  c("capacitor", "C16", 1660, 1420, 90, ".1", "Feeds V5's amplified signal to its diodes."),
  jn("JP5", 1660, 1470),
  jn("JCB", 1840, 1040),
  c("resistor", "R27", 1740, 930, 0, "100K", "V4 plate load."),
  c("resistor", "R28", 1740, 1470, 0, "100K", "V5 plate load."),
  jn("JB5", 1900, CM),
  c("resistor", "R29", 1970, CM, 0, "47K", "Feeds the compressor: +305V at its left end."),
  nl("NR29", 2030, CM, 0, "B+2"),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y - 10, 0, "110-125V AC", "AC cord, 50-60 cycles. Its third wire is a loose ground clip: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 40),
  jn("JL", 250, Y - 20),
  jn("JN", 200, Y + 70),
  c("mswitch", "SW1b", 430, Y - 20, 0, "Off-Stby-On", "Mains switch, on in Standby and On.", { link: "sw1", poles: 1, throws: 3, throwNames: names, panel: "" }),
  jn("JS2", 510, Y - 20),
  c("fuse", "F1", 430, Y + 70, 0, "3A", "Mains fuse."),
  c("spdt", "SW3", 300, Y + 170, 0, "Polarity", "Polarity switch: connects C17 to one side of the line or the other. Leave it out with a grounded cord.", { ...flip, panel: "" }),
  c("capacitor", "C17", 400, Y + 170, 0, ".02", "Line-to-chassis \"death cap\": leave it out with a grounded cord."),
  gnd("GC17", 450, Y + 170, 270),
  c("xfmr", "T1", 720, Y - 10, 0, "Power", "Power transformer: primary; 5V rectifier winding; HV secondary with a grounded center tap and a tap for the bias supply; heater winding, its center tap on the bias supply. The sheet gives no part number, HV or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "117V" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HVT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  gnd("GCT", 800, Y - 30, 270),
  nl("NHa", 820, Y + 30, 0, "HTR a"),
  nl("NHCT", 820, Y + 60, 0, "Bias"),
  nl("NHb", 820, Y + 90, 0, "HTR b"),

  /* ---- Rectifier and filters ---- */
  c("rectifier", "V9", 950, F - 30, 0, "GZ34", "Rectifier tube.", { pinNums: { P1: "6", P2: "4", F1: "2", F2: "8" }, voltages: { P2: "350V AC", F2: "430V" } }),
  jn("JR", 960, Y - 80),
  jn("JF0", 1060, F),
  c("ecap", "C18", 1060, F + 50, 90, "20", "First filter (reservoir) cap."),
  gnd("GC18", 1060, F + 100),
  c("choke", "L1", 1140, F, 0, "3H", "Filter choke."),
  jn("JF1", 1220, F),
  nl("NF1", 1220, F - 30, 270, "B+1", "+425V"),
  c("ecap", "C19", 1220, F + 50, 90, "20", "Second filter cap. It feeds the power tubes' plates."),
  gnd("GC19", 1220, F + 100),
  c("block", "V8", 1330, F, 0, "0C2", "Gas regulator tube, used here as a dropper: it always takes about 75V off the supply to the screens and the rest of the amp.", { blockPins: [{ name: "A", side: "L", label: "1" }, { name: "K", side: "R", label: "7" }], voltages: { A: "425V", K: "350V" } }),
  c("resistor", "R30", 1450, F, 0, "470Ω", "In series with V8."),
  jn("JF2", 1540, F),
  nl("NF2", 1540, F - 30, 270, "B+2", "+345V"),
  c("ecap", "C20", 1540, F + 50, 90, "40", "Filter cap for the power tubes' screens."),
  gnd("GC20", 1540, F + 100),
  c("resistor", "R31", 1630, F, 0, "2.2K", "Dropping resistor to the driver."),
  jn("JF3", 1720, F),
  nl("NF3", 1720, F - 30, 270, "B+3", "+330V"),
  c("ecap", "C21", 1720, F + 50, 90, "20", "Filter cap for V2 and V3."),
  gnd("GC21", 1720, F + 100),
  c("resistor", "R32", 1810, F, 0, "4.7K", "Dropping resistor to V1."),
  jn("JF4", 1900, F),
  nl("NF4", 1900, F - 30, 270, "B+4", "+320V"),
  c("ecap", "C22", 1900, F + 50, 90, "10", "Filter cap for V1."),
  gnd("GC22", 1900, F + 100),

  /* ---- Bias supply ---- */
  c("resistor", "R33", 1070, Y + 20, 0, "3.9K", "In series with the bias rectifier."),
  c("diode", "D1", 1160, Y + 20, 180, "Diode", "Bias rectifier: makes the negative voltage. The sheet gives no type."),
  jn("JB1", 1250, Y + 20),
  c("ecap", "C23", 1250, Y + 70, 270, "50", "Bias filter cap. The sheet marks + on the bias side, which would be backwards for a negative voltage, so + is drawn to ground here."),
  gnd("GC23", 1250, Y + 120),
  jn("JB0", 1340, Y + 20),
  c("resistor", "R34", 1340, Y + 70, 90, "22K", "Bias supply load."),
  gnd("GR34", 1340, Y + 120),
  nl("NB0", 1390, Y + 20, 0, "Bias", "-38V"),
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
  // Inputs: the two jack contacts in series from the grid to ground
  ...run("J1.T", "R1", "JG", "V1A.G"),
  ...run("J1.S", "GJ1"),
  ...run("JG", [330, 230], "~SW4", [140, 230], [140, 470], "SW5", "GSW5"),
  ...run("J2.T", "R2", "JG2"),
  ...run("J2.S", "GJ2"),
  ...run("JG", "JG2", "R3", "GR3"),
  // First stage
  ...run("V1A.K", "JK1", "R4", "GR4"),
  ...run("JK1", [390, 360], "C1", "GC1"),
  ...run("NR5", "R5", "JP1", "V1A.P"),
  ...run("JP1", "C2", "JX", "C5", "JZ", "R6", "JY", "VR3.cw"),
  // Tone and volume
  ...run("JX", [610, 140], "C3", "VR1.cw"),
  ...run("VR1.ccw", "C4", "GC4"),
  ...run("VR1.w", "JY"),
  ...run("JX", [610, 260], [680, 260], "VR2.w"),
  ...run("VR2.cw", [740, 300], "JZ"),
  ...run("VR3.ccw", "GVR3"),
  ...run("VR3.w", "C6", "JG1b", "V1B.G"),
  // Phase inverter
  ...run("JG1b", "R7", [1010, 460], "JTL", "JT"),
  ...run("V1B.K", "R8", "JT", "R9", "GR9"),
  ...run("NR10", "R10", "JP1b", "V1B.P"),
  ...run("JP1b", "JPx", "C7", "JG2v", "V2.G1"),
  ...run("JT", [1230, M], [1230, B - 70], "C8", "JG3v", "V3.G1"),
  // Driver
  ...run("JG2v", "R11", "JBI", "R12", "JG3v"),
  ...run("JBI", "JB2", [1290, M], "C9", "GC9"),
  ...run("JBI", "R13", "JGm", "R14", "JK2"),
  ...run("JGm", "GGm"),
  ...run("V2.K", "JK2", "V3.K"),
  ...run("V2.G2", [1660, 210], "JSC", [1660, B - 60], "V3.G2"),
  ...run("JSC", "R15", "JB3", "NB3"),
  ...run("V2.P", [1600, T], "JPV2", "C10", "JG6", "R20", "JG6b", "V6.G1"),
  ...run("V3.P", [1600, B], "JPV3", "C11", "JG7", "R21", "JG7b", "V7.G1"),
  ...run("JPV2", "R16", "JB3", "R17", "JPV3"),
  // Power stage
  ...run("JG6", "R18", "JBS", "R19", "JG7"),
  ...run("JBS", "NBS"),
  ...run("JG6b", "SW1a.A"),
  ...run("SW1a.A2", "JSW", "JG7b"),
  ...run("SW1a.A3", [2110, M], "JSW"),
  ...run("V6.K", "JK6", "V7.K"),
  ...run("JK6", "GK6"),
  ...run("V6.G2", [2440, T - 10], "JS6", [2440, B + 10], "V7.G2"),
  ...run("JS6", "NS6"),
  ...run("V6.P", [2360, 80], [2650, 80], [2650, M - 20], "T2.P1"),
  ...run("V7.P", [2360, 840], [2650, 840], [2650, M + 20], "T2.P2"),
  ...run("T2.CT", "NCT"),
  ...run("T2.S1", "J3.T"),
  ...run("T2.S2", "JSP", "J3.S"),
  ...run("J3.SW", [2860, M - 30], "JSP", "GSP"),
  // Compressor
  ...run("JPx", "C12", [1200, CT], "JC4", "V4A.G"),
  ...run("JTL", "C13", [1060, CB], "JC5", "V5A.G"),
  ...run("JC4", "R22", "JD1", "R23", "JGc", "R24", "JD2", "R25", "JC5"),
  ...run("JGc", "GGc"),
  ...run("JD1", [1150, 1100], "SW2", [1150, 1300], "JD2"),
  ...run("JGc", "JGc2", "R26", "JKc2", "JKc", "JKd"),
  ...run("JGc2", [1380, 1260], "~C14", [1500, 1260], "JKc2"),
  ...run("V4A.K", "JKc", "V5A.K"),
  ...run("V4A.P", [1540, 930], "JP4", "C15", "JD4", "V4B", "JKd"),
  ...run("V5A.P", [1540, 1470], "JP5", "~C16", "JD5", "V5B", "JKd"),
  ...run("JD4", "V4C.k"),
  ...run("JD5", "V5C.k"),
  ...run("V4C.a", "JCB", [1840, 1360], "V5C.a"),
  ...run("JCB", [1840, 840], [1350, 840], "JB2"),
  ...run("JP4", "R27", [1900, 930], "JB5", [1900, 1470], "~R28", "JP5"),
  ...run("JB5", "R29", "NR29"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "JL", "SW1b.A"),
  ...run("SW1b.A1", [510, Y - 40], "JS2"),
  ...run("SW1b.A2", "JS2", "T1.P1"),
  ...run("AC.N", [200, Y], "JN", "F1", [640, Y + 70], [640, Y], "T1.P2"),
  ...run("JL", [250, Y + 160], "SW3.A"),
  ...run("JN", [200, Y + 180], "SW3.B"),
  ...run("SW3.C", "C17", "GC17"),
  // Rectifier and filters
  ...run("T1.R1", [940, Y - 100], "V9.F1"),
  ...run("T1.R2", "JR", "V9.F2"),
  ...run("T1.HV1", [850, Y - 50], [850, F - 100], [970, F - 100], "V9.P2"),
  ...run("T1.HV2", [880, Y + 10], [880, F - 80], [930, F - 80], "V9.P1"),
  ...run("T1.HVCT", "GCT"),
  ...run("JR", [1010, Y - 80], [1010, F], "JF0", "L1", "JF1", "V8.A"),
  ...run("V8.K", "R30", "JF2", "R31", "JF3", "R32", "JF4"),
  ...run("JF0", "C18", "GC18"),
  ...[1, 2, 3, 4].flatMap((i) => run(`NF${i}`, `JF${i}`, `C${18 + i}`, `GC${18 + i}`)),
  // Heaters and bias
  ...run("T1.H1", [790, Y + 40], [790, Y + 30], "NHa"),
  ...run("T1.HCT", "NHCT"),
  ...run("T1.H2", [790, Y + 80], [790, Y + 90], "NHb"),
  ...run("T1.HVT", [1000, Y - 10], [1000, Y + 20], "R33", "D1.k"),
  ...run("D1.a", "JB1", "JB0", "NB0"),
  ...run("JB1", "~C23", "GC23"),
  ...run("JB0", "R34", "GR34"),
];

const schematic: Schematic = {
  title: "Gibson GA-100 Bass",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 1340, y: 890, width: 200, text: "Compressor" },
    { id: "a1", x: 2080, y: 1350, width: 800, text: "Heaters (HTR a and HTR b): 6EU7 pins 1 and 2; 6BD6 pins 3 and 4; 6FM8 pins 4 and 5; 6L6GC pins 2 and 7. Their center tap sits on the bias supply, about -38V, which cuts hum." },
    { id: "a2", x: 2080, y: 1450, width: 800, text: "Voltages: measured to the chassis with a V.T.V.M. Each 6FM8 (V4, V5) holds one triode and two diodes, drawn apart here." },
    { id: "a3", x: 2080, y: 1550, width: 800, text: "The sheet numbers only the tubes, V1 to V9. All other part numbers and the supply labels are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-100-bass",
  name: "GA-100 Bass",
  maker: "Gibson",
  family: "GA-100",
  code: "GA-100",
  era: "60s GA series",
  summary:
    "A bass amp with a built-in compressor. Two 6BD6 driver tubes turn themselves down when a pair of 6FM8s senses loud playing, and a pair of fixed-bias 6L6GCs makes the power. Treble, Bass and Volume controls, a compression switch and a tube rectifier.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page factory schematic titled only \"GA-100\" and \"Bass Amp\"; it has no date, and the 60s are our guess from its tubes. The values are clear. Check first: R13, printed 22M with no decimal point (2.2M is possible); C23, whose + is marked on the bias side: the bias is negative, so + is drawn to ground here; the Compression switch, which as drawn joins two points that have little effect on the compressor, so the sheet may be missing something; the separate switch contacts in the input jacks (SW4 and SW5), read as closed with no plug in. The sheet doesn't name the volume control or give the diode's type, the transformer details or the speaker. Its voltage chart shows V1 pin 7 at 255V and the supplies at +320V, +330V and +305V; B+1 and B+2 are taken from the chart's pins. It has a tube placement chart but no wiring layout.",
  sources: [{ file: "Amps1/Gibson/GA/GA-100 Bass.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 35W (not on the sheet)",
    preamp: "6EU7, 2 × 6BD6 (driver), 2 × 6FM8 (compressor), 0C2 (regulator)",
    powerTubes: "2 × 6L6GC (push-pull, fixed bias)",
    rectifier: "GZ34",
    bias: "fixed",
    controls: "Treble, Bass, Volume. Compression switch, Polarity switch, Off-Standby-On switch",
    speaker: "Not on the sheet",
    difficulty: 4,
    buildHours: "30–45",
    approxCost: "$700–1,100",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "GZ34",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 2,
    board: "tagstrip",
    deathCap: true,
    extraSteps: [
      {
        title: "Bias filter cap",
        body: "The bias supply is negative, so C23's + lead goes to ground. The factory sheet marks it the other way round.",
        warning: "An electrolytic fitted backwards can burst.",
      },
      {
        title: "Heater center tap",
        body: "The heater winding's center tap goes to the bias supply, not to ground. Don't also ground the heaters, or the power tubes lose their bias.",
        warning: "Without bias, the power tubes overheat in seconds. Measure about -38V at their pin 5 before fitting them.",
      },
      {
        title: "Compressor",
        body: "Match V2 and V3: any difference between the two 6BD6s comes out as a thump when the compressor acts. R13 is a very high resistance, so clean flux off the parts around it.",
      },
    ],
    finalNotes: "To test the compressor, measure the joint of R11 and R12 with a high-impedance meter: it should go negative when you play hard.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalPlate: "423V",
    typicalGridBias: "-38V",
  }),
  mods: [
    {
      title: "Remove the death cap",
      body: "C17 connects the mains to the chassis. If it fails, it can put mains voltage on your strings. With a grounded cord it does nothing useful: leave it out, with the Polarity switch.",
      patch: { removeParts: ["C17", "GC17", "SW3"] },
    },
    {
      title: "Faster release",
      body: "Changing R13 to 10M lets the compressor recover about twice as fast after a loud note.",
      patch: { changeParts: [{ id: "R13", set: { value: "10M", role: "Lets the control voltage drain away, now about twice as fast." } }] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 3,
    noval: 3,
    mini7: 3,
    knobs: 3,
    extra: [
      { item: "Input jacks with a separate normally closed contact", qty: 2 },
      { item: "3-position, 2-pole mains and standby switch", qty: 1 },
      { item: "Compression switch (on-off)", qty: 1 },
      { item: "Shorting speaker jack", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
