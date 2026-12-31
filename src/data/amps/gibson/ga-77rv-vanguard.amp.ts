/**
 * Gibson GA-77RV Vanguard: transcribed from a one-page schematic (page 2 of Amps1/Gibson/GA/GA-77rv Vanguard.pdf;
 * page 1 is a cover sheet that gives the model name and the year 1961).
 * The sheet numbers only the tubes; every other reference designator is ours. The supply labels are its voltages.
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
const flip = { mirror: true }; // with rot 180: upside down; with rot 270 on a pot: wiper left, hot lug on top
const a6 = { P: "6", G: "5", K: "4" }; // 6EU7 halves
const b6 = { P: "7", G: "8", K: "9" };
const v6 = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "420V", G2: "430V", G1: "-37V" } };
const s1 = { poles: 1, throws: 3, throwNames: ["On", "Stby", "Off"], link: "s1" };

/** One channel's two input jacks; j and r are the first part numbers */
const inputs = (n: number, y: number, j: number, r: number): Part[] => [
  c("jacksw", `J${j}`, 60, y, 0, "Input 1", "Input 1 of its channel. Its switch grounds the tip with no plug."),
  c("jacksw", `J${j + 1}`, 60, y + 160, 0, "Input 2", "Input 2 of its channel. Its switch joins the tip to input 1's with no plug."),
  gnd(`GJ${j}`, 90, y + 40),
  gnd(`GSW${j}`, 120, y - 20, 180),
  gnd(`GJ${j + 1}`, 90, y + 200),
  jn(`JA${n}`, 150, y),
  jn(`JB${n}`, 200, y),
  c("resistor", `R${r + 2}`, 200, y + 50, 90, "1M", "Grid leak."),
  gnd(`GRa${n}`, 200, y + 90),
  c("resistor", `R${r}`, 270, y, 0, "100K", "Input 1 grid stopper and mixing resistor."),
  c("resistor", `R${r + 1}`, 270, y + 160, 0, "100K", "Input 2 grid stopper and mixing resistor."),
  jn(`JC${n}`, 340, y),
];

const parts: Part[] = [
  /* ---- Inputs and first stage ---- */
  ...inputs(1, 140, 1, 1),
  ...inputs(2, 620, 3, 4),
  c("triode", "V1A", 460, 140, 0, "6EU7", "Channel 1 input stage.", { pinNums: a6, voltages: { P: "190V", K: "1.75V" } }),
  c("triode", "V1B", 460, 620, 180, "6EU7", "Channel 2 input stage.", { ...flip, pinNums: b6, voltages: { P: "190V", K: "1.75V" } }),
  jn("JK1", 460, 380),
  jn("JK1b", 390, 380),
  c("resistor", "R7", 390, 440, 90, "1.5K", "Cathode resistor shared by both halves of V1."),
  gnd("GR7", 390, 490),
  c("ecap", "C1", 310, 440, 90, "20", "V1 cathode bypass."),
  gnd("GC1", 310, 490),
  jn("JP1", 460, 60),
  jn("JP1b", 560, 60),
  jn("JP2", 560, 700),
  c("resistor", "R8", 560, 140, 90, "100K", "V1A plate load."),
  c("resistor", "R9", 560, 620, 90, "100K", "V1B plate load."),
  jn("J255", 560, 380),
  nl("N255", 590, 380, 0, "+255V"),

  /* ---- Channel 1: Treble, Bass, Volume ---- */
  c("capacitor", "C2", 610, -20, 0, "50pF", "Treble cap."),
  c("pot", "VR1", 760, 40, 90, "1M audio", "Treble control, channel 1.", { panel: "Treble 1" }),
  jn("JTB", 760, 90),
  c("resistor", "R10", 670, 180, 0, "100K", "Tone network slope resistor."),
  c("capacitor", "C3", 760, 130, 90, ".02", "Bass cap."),
  jn("JSL", 760, 180),
  c("capacitor", "C4", 760, 230, 90, ".02", "Mid cap."),
  jn("JMI", 760, 280),
  c("resistor", "R11", 760, 330, 90, "10K", "Sets the fixed level of the mids."),
  jn("JGT", 760, 380),
  gnd("GT", 760, 400),
  c("pot", "VR2", 860, 280, 270, "1M audio", "Bass control, channel 1.", { ...flip, panel: "Bass 1" }),
  c("pot", "VR3", 980, 200, 90, "1M audio", "Volume control, channel 1.", { panel: "Volume 1" }),
  jn("JGV", 980, 400),
  gnd("GV", 940, 400, 90),
  c("resistor", "R12", 1070, 200, 0, "270K", "Mixing resistor, channel 1."),

  /* ---- Channel 2: Volume, Tone ---- */
  c("capacitor", "C5", 650, 700, 0, ".02", "Channel 2 coupling cap."),
  c("pot", "VR4", 980, 560, 90, "1M audio", "Volume control, channel 2.", { ...flip, panel: "Volume 2" }),
  jn("JH2", 820, 700),
  c("capacitor", "C6", 820, 760, 90, "500pF", "Feeds the highs to the tone control."),
  c("pot", "VR5", 920, 820, 0, "1M", "Tone control, channel 2: from passing the highs around the volume control to taking them to ground.", { panel: "Tone 2" }),
  c("capacitor", "C7", 1010, 820, 0, ".005", "Takes the highs to ground at the dark end of the tone control."),
  gnd("GC7", 1060, 820, 270),
  jn("JW", 1060, 560),
  jn("JW2", 1150, 560),
  c("resistor", "R13", 1150, 400, 90, "2.2M", "Mixing resistor, channel 2."),
  jn("JG2", 1150, 200),

  /* ---- Second and third stages ---- */
  c("triode", "V2A", 1240, 200, 0, "6EU7", "Second stage, both channels.", { pinNums: b6, voltages: { P: "170V", K: "1.35V" } }),
  c("resistor", "R14", 1240, 290, 90, "1.5K", "V2A cathode resistor, not bypassed."),
  gnd("GR14", 1240, 340),
  jn("JP3", 1320, 130),
  c("resistor", "R15", 1320, 80, 90, "100K", "V2A plate load."),
  nl("N270a", 1320, 40, 270, "+270V"),
  c("capacitor", "C8", 1390, 130, 0, ".02", "Coupling cap from V2A."),
  c("resistor", "R16", 1480, 130, 0, "220K", "Mixing resistor for the dry signal."),
  jn("JG3", 1560, 200),
  jn("JG3b", 1620, 200),
  c("resistor", "R17", 1620, 290, 90, "1M", "V3A grid leak."),
  gnd("GR17", 1620, 340),
  c("resistor", "R18", 1560, 290, 90, "47K", "Mixing resistor for the reverb."),
  c("capacitor", "C9", 1560, 390, 90, ".005", "Coupling cap from the reverb."),
  c("triode", "V3A", 1720, 200, 0, "6EU7", "Third stage: the dry signal and the reverb.", { pinNums: b6, voltages: { P: "220V", K: "1.70V" } }),
  jn("JK3", 1720, 270),
  c("resistor", "R19", 1720, 330, 90, "1.5K", "V3A cathode resistor."),
  gnd("GR19", 1720, 380),
  c("capacitor", "C10", 1800, 330, 90, ".22", "V3A cathode bypass: small, so it lifts only the mids and highs."),
  gnd("GC10", 1800, 380),
  jn("JP4", 1800, 130),
  c("resistor", "R20", 1800, 80, 90, "100K", "V3A plate load."),
  nl("N335a", 1800, 40, 270, "+335V"),
  c("capacitor", "C11", 1870, 130, 0, ".005", "Coupling cap to the phase inverter."),

  /* ---- Phase inverter ---- */
  jn("JG4", 1940, 200),
  c("resistor", "R21", 1940, 290, 90, "1M", "V4A grid leak, returned to the top of R23."),
  c("triode", "V4A", 2040, 200, 0, "12AU7A", "Phase inverter (split load, or cathodyne): equal and opposite signals from its plate and cathode.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "210V", K: "130V" } }),
  c("resistor", "R22", 2040, 290, 90, "1.5K", "V4A bias resistor."),
  jn("JTL", 2040, 340),
  c("resistor", "R23", 2040, 400, 90, "56K", "V4A cathode load, equal to the plate load. The sheet gives 127V at its top."),
  gnd("GR23", 2040, 450),
  jn("JP5", 2130, 60),
  c("resistor", "R24", 2130, 10, 90, "56K", "V4A plate load."),
  nl("N335b", 2130, -30, 270, "+335V"),
  c("capacitor", "C12", 2230, 60, 0, ".02", "Coupling cap to V5."),
  c("capacitor", "C13", 2230, 640, 0, ".02", "Coupling cap to V6."),

  /* ---- Output stage ---- */
  jn("JX", 2320, 60),
  jn("JY", 2320, 640),
  jn("JYs", 2220, 360),
  c("mswitch", "SW1B", 2270, 340, 0, "Standby", "Second section of the power switch: in standby (and off) it joins the two power tubes' grids together, so the signals cancel. The high voltage stays on. The sheet draws it by the power transformer and links it here with X and Y.", { ...s1, ...flip, panel: "" }),
  jn("JG5", 2400, 60),
  jn("JG6", 2400, 640),
  c("resistor", "R25", 2400, 200, 90, "220K", "V5 grid resistor, from the bias supply."),
  c("resistor", "R26", 2400, 500, 90, "220K", "V6 grid resistor, from the bias supply."),
  jn("JBI", 2400, 340),
  nl("NBI", 2430, 340, 0, "-37V"),
  c("resistor", "R27", 2480, 60, 0, "1.5K", "V5 grid stopper."),
  c("resistor", "R28", 2480, 640, 0, "1.5K", "V6 grid stopper."),
  c("pentode", "V5", 2630, 130, 0, "6L6GC", "One of two push-pull power tubes, fixed bias.", v6),
  c("pentode", "V6", 2630, 570, 180, "6L6GC", "One of two push-pull power tubes, fixed bias.", { ...flip, ...v6 }),
  jn("JK5", 2630, 340),
  gnd("GK5", 2590, 340, 90),
  jn("JSC", 2750, 340),
  jn("JSD", 2800, 340),
  nl("N430", 2800, 310, 270, "+430V"),
  c("xfmr", "T2", 2930, 340, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  jn("JSG", 3020, 370),
  gnd("GSG", 3020, 390),
  c("speaker", "SPK", 3110, 350, 0, "C15N", "Internal speaker, Jensen C15N (15-inch)."),

  /* ---- Reverb ---- */
  c("triode", "V2B", 700, 1100, 0, "6EU7", "Reverb send, from channel 2 only (after its volume control).", { pinNums: a6, voltages: { P: "205V", K: "1.55V" } }),
  c("resistor", "R29", 700, 1190, 90, "1.5K", "V2B cathode resistor, not bypassed."),
  gnd("GR29", 700, 1240),
  jn("JP6", 780, 1030),
  c("resistor", "R30", 780, 980, 90, "56K", "V2B plate load."),
  nl("N270b", 780, 940, 270, "+270V"),
  c("capacitor", "C14", 850, 1030, 0, ".01", "Coupling cap to the reverb driver."),
  jn("JG8", 920, 1100),
  c("resistor", "R31", 920, 1170, 90, "1M", "V4B grid leak."),
  gnd("GR31", 920, 1220),
  c("triode", "V4B", 1020, 1100, 0, "12AU7A", "Reverb driver.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "255V", K: "8.3V" } }),
  jn("JK4", 1020, 1160),
  c("resistor", "R32", 1020, 1210, 90, "820Ω", "V4B cathode resistor."),
  gnd("GR32", 1020, 1260),
  c("ecap", "C15", 1100, 1210, 90, "20", "V4B cathode bypass."),
  gnd("GC15", 1100, 1260),
  c("xfmr", "T3", 1200, 1040, 0, "Reverb", "Reverb driver transformer. The sheet gives no part number.", { windings: [{ side: "L", pins: ["P", "B"], label: "" }, { side: "R", pins: ["S1", "S2"], label: "" }] }),
  nl("N270c", 1130, 1080, 90, "+270V"),
  c("block", "RV1", 1340, 1040, 0, "Reverb unit", "Spring reverb unit (dashed on the sheet), with its own input and output coils.", { blockPins: [{ name: "in1", side: "L", label: "in" }, { name: "in2", side: "L", label: "in" }, { name: "out1", side: "R", label: "out" }, { name: "out2", side: "R", label: "gnd" }] }),
  jn("JO1", 1460, 1030),
  jn("JO2", 1460, 1180),
  c("switch", "SW2", 1460, 1100, 90, "Reverb off", "Closed, it shorts the reverb unit's output and turns the reverb off.", { panel: "" }),
  c("pot", "VR6", 1560, 1100, 90, "50K linear", "Reverb control.", { panel: "Reverb" }),
  jn("JGR", 1560, 1180),
  gnd("GVR6", 1560, 1200),
  c("triode", "V3B", 1720, 1100, 0, "6EU7", "Reverb recovery stage.", { pinNums: a6, voltages: { P: "110V", K: "1.35V" } }),
  c("resistor", "R33", 1720, 1190, 90, "4.7K", "V3B cathode resistor, not bypassed."),
  gnd("GR33", 1720, 1240),
  jn("JP7", 1720, 1010),
  c("resistor", "R34", 1810, 960, 90, "470K", "V3B plate load."),
  nl("N255b", 1810, 920, 270, "+255V"),

  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 1940, 1150, 0, "Plug", "3-prong AC cord. The plug also has a loose ground clip."),
  gnd("GAC", 1930, 1200),
  jn("JLA", 2020, 1140),
  jn("JNA", 2050, 1160),
  c("mswitch", "SW1A", 2120, 1060, 0, "Off-Stby-On", "Power section of the 3-position switch.", { ...s1, panel: "Power" }),
  jn("JLB", 2180, 1060),
  c("fuse", "F1", 2150, 1160, 0, "3A", "Mains fuse."),
  c("spdt", "SW3", 2140, 1290, 0, "Polarity", "Polarity switch: connects C22 to one side of the mains or the other.", { ...flip, panel: "" }),
  c("capacitor", "C22", 2230, 1290, 0, "?", "Mains to chassis noise cap (a \"death cap\"). The sheet gives no value. Leave it out of any build."),
  gnd("GC22", 2280, 1290, 270),
  c("xfmr", "T1", 2340, 1150, 0, "Power", "Power transformer: primary; 5V rectifier winding; HV secondary (355V AC each side) with a grounded center tap and a tap for the bias supply; heater winding with a grounded center tap. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["F1", "F2"], label: "5V" }, { side: "R", pins: ["HV1", "BT", "HVCT", "HV2"], label: "355V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  gnd("GCT", 2420, 1150, 270),
  gnd("GHCT", 2420, 1220, 270),
  nl("NHa", 2450, 1200, 0, "HTR a"),
  nl("NHb", 2450, 1240, 0, "HTR b"),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V7", 2600, 1050, 180, "GZ-34", "Full-wave rectifier. The sheet's chart gives 355V AC on each plate and the high voltage on pin 2. A GZ34's cathode is on pin 8, so take the high voltage from there in a build.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" }, voltages: { F1: "435V" } }),
  jn("JR", 2610, 960),
  jn("JF0", 2720, 960),
  c("ecap", "C17", 2720, 1020, 90, "20", "First filter (reservoir) cap."),
  gnd("GC17", 2720, 1070),
  c("choke", "L1", 2810, 960, 0, "Choke", "Filter choke. The sheet gives no value."),
  jn("JF1", 2900, 960),
  nl("NF1", 2900, 930, 270, "+430V"),
  c("ecap", "C18", 2900, 1020, 90, "10", "Filter cap for the power tubes' plates and screens."),
  gnd("GC18", 2900, 1070),
  c("resistor", "R37", 2990, 960, 0, "5K", "Dropping resistor from 430V to 335V.", { rating: "5W" }),
  jn("JF2", 3080, 960),
  nl("NF2", 3080, 930, 270, "+335V"),
  c("ecap", "C19", 3080, 1020, 90, "10", "Filter cap for V3A and the phase inverter."),
  gnd("GC19", 3080, 1070),
  c("resistor", "R38", 3170, 960, 0, "4.7K", "Dropping resistor from 335V to 270V.", { rating: "1W" }),
  jn("JF3", 3260, 960),
  nl("NF3", 3260, 930, 270, "+270V"),
  c("ecap", "C20", 3260, 1020, 90, "10", "Filter cap for V2 and the reverb driver."),
  gnd("GC20", 3260, 1070),
  c("resistor", "R39", 3350, 960, 0, "10K", "Dropping resistor from 270V to 255V."),
  jn("JF4", 3440, 960),
  nl("NF4", 3440, 930, 270, "+255V"),
  c("ecap", "C21", 3440, 1020, 90, "10", "Filter cap for V1 and V3B."),
  gnd("GC21", 3440, 1070),

  /* ---- Bias supply ---- */
  c("resistor", "R35", 2740, 1190, 0, "5.6K", "In series with the bias rectifier.", { rating: "1W" }),
  c("diode", "D1", 2840, 1190, 180, "Diode", "Bias rectifier. The sheet gives no type."),
  jn("JBA", 2920, 1190),
  c("ecap", "C16", 2920, 1250, 270, "100", "Bias filter cap. Its plus side is grounded."),
  gnd("GC16", 2920, 1300),
  jn("JBB", 3010, 1190),
  c("resistor", "R36", 3010, 1250, 90, "56K", "Loads the bias supply."),
  gnd("GR36", 3010, 1300),
  nl("NBS", 3050, 1190, 0, "-37V"),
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

const inputWires = (n: number, y: number, j: number, r: number, out: string): Wire[] => [
  ...run(`J${j}.T`, `JA${n}`, `JB${n}`, `R${r}`, `JC${n}`, out),
  ...run(`J${j}.S`, `GJ${j}`),
  ...run(`J${j}.SW`, `GSW${j}`),
  ...run(`JA${n}`, [150, y + 140], `J${j + 1}.SW`),
  ...run(`J${j + 1}.S`, `GJ${j + 1}`),
  ...run(`J${j + 1}.T`, `R${r + 1}`, [340, y + 160], `JC${n}`),
  ...run(`JB${n}`, `R${r + 2}`, `GRa${n}`),
];

const wires: Wire[] = [
  // Inputs and first stage
  ...inputWires(1, 140, 1, 1, "V1A.G"),
  ...inputWires(2, 620, 3, 4, "V1B.G"),
  ...run("V1A.K", "JK1", "V1B.K"),
  ...run("JK1", "JK1b", "R7", "GR7"),
  ...run("JK1b", [310, 380], "C1", "GC1"),
  ...run("V1A.P", "JP1", "JP1b", "R8", "J255", "R9", "JP2"),
  ...run("V1B.P", [460, 700], "JP2", "C5", "JH2", [980, 700], "VR4.cw"),
  ...run("J255", "N255"),
  // Channel 1 tone network and volume
  ...run("JP1", [460, -20], "C2", [760, -20], "VR1.cw"),
  ...run("VR1.ccw", "JTB", "C3", "JSL", "C4", "JMI", "R11", "JGT", "GT"),
  ...run("JP1b", [620, 60], [620, 180], "R10", "JSL"),
  ...run("JTB", [860, 90], "VR2.cw"),
  ...run("VR2.w", "JMI"),
  ...run("VR2.ccw", [860, 380], "JGT"),
  ...run("VR1.w", [980, 40], "VR3.cw"),
  ...run("VR3.ccw", "JGV", "VR4.ccw"),
  ...run("JGV", "GV"),
  ...run("VR3.w", "R12", "JG2", "V2A.G"),
  // Channel 2 volume and tone
  ...run("JH2", "C6", [820, 820], "VR5.cw"),
  ...run("VR5.ccw", "C7", "GC7"),
  ...run("VR5.w", [920, 760], [1060, 760], "JW"),
  ...run("VR4.w", "JW", "JW2", "~R13", "JG2"),
  // Second and third stages
  ...run("V2A.K", "R14", "GR14"),
  ...run("V2A.P", [1240, 130], "JP3", "C8", "R16", [1560, 130], "JG3", "JG3b", "V3A.G"),
  ...run("N270a", "R15", "JP3"),
  ...run("JG3b", "R17", "GR17"),
  ...run("JG3", "R18", "C9", [1560, 500], [1720, 500], "JP7"),
  ...run("V3A.K", "JK3", "R19", "GR19"),
  ...run("JK3", [1800, 270], "C10", "GC10"),
  ...run("V3A.P", [1720, 130], "JP4", "C11", [1940, 130], "JG4", "V4A.G"),
  ...run("N335a", "R20", "JP4"),
  // Phase inverter
  ...run("JG4", "R21", [1940, 340], "JTL"),
  ...run("V4A.K", "R22", "JTL", "R23", "GR23"),
  ...run("V4A.P", [2040, 60], "JP5", "C12", "JX", "JG5", "R27", [2550, 60], [2550, 130], "V5.G1"),
  ...run("N335b", "R24", "JP5"),
  ...run("JTL", [2130, 340], [2130, 640], "C13", "JY", "JG6", "R28", [2550, 640], [2550, 570], "V6.G1"),
  // Output stage
  ...run("SW1B.A", [2320, 340], "JX"),
  ...run("SW1B.A2", [2220, 340], "JYs"),
  ...run("SW1B.A3", "JYs", [2220, 560], [2320, 560], "JY"),
  ...run("JG5", "R25", "JBI", "R26", "JG6"),
  ...run("JBI", "NBI"),
  ...run("V5.K", "JK5", "V6.K"),
  ...run("JK5", "GK5"),
  ...run("V5.G2", [2750, 120], "JSC"),
  ...run("V6.G2", [2750, 580], "JSC"),
  ...run("JSC", "JSD", "T2.CT"),
  ...run("JSD", "N430"),
  ...run("V5.P", [2630, 40], [2860, 40], [2860, 320], "T2.P1"),
  ...run("V6.P", [2630, 660], [2860, 660], [2860, 360], "T2.P2"),
  ...run("T2.S1", "SPK.+"),
  ...run("T2.S2", [3020, 350], "JSG", "SPK.-"),
  ...run("JSG", "GSG"),
  // Reverb
  ...run("JW2", [1150, 880], [610, 880], [610, 1100], "V2B.G"),
  ...run("V2B.K", "R29", "GR29"),
  ...run("V2B.P", [700, 1030], "JP6", "C14", [920, 1030], "JG8", "V4B.G"),
  ...run("N270b", "R30", "JP6"),
  ...run("JG8", "R31", "GR31"),
  ...run("V4B.K", "JK4", "R32", "GR32"),
  ...run("JK4", [1100, 1160], "C15", "GC15"),
  ...run("V4B.P", [1020, 1030], "T3.P"),
  ...run("T3.B", [1130, 1050], "N270c"),
  ...run("T3.S1", "RV1.in1"),
  ...run("T3.S2", "RV1.in2"),
  ...run("RV1.out1", "JO1", [1560, 1030], "VR6.cw"),
  ...run("RV1.out2", [1420, 1050], [1420, 1180], "JO2", "JGR", "GVR6"),
  ...run("JO1", "SW2", "JO2"),
  ...run("VR6.ccw", "JGR"),
  ...run("VR6.w", "V3B.G"),
  ...run("V3B.K", "R33", "GR33"),
  ...run("V3B.P", "JP7", [1810, 1010], "~R34", "N255b"),
  // Mains and power transformer
  ...run("AC.E", "GAC"),
  ...run("AC.L", "JLA", [2020, 1060], "SW1A.A"),
  ...run("SW1A.A1", [2180, 1040], "JLB"),
  ...run("SW1A.A2", "JLB", [2240, 1060], [2240, 1140], "T1.P1"),
  ...run("AC.N", "JNA", "F1", "T1.P2"),
  ...run("JLA", [2020, 1280], "SW3.A"),
  ...run("JNA", [2050, 1300], "SW3.B"),
  ...run("SW3.C", "C22", "GC22"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H1", "NHa"),
  ...run("T1.H2", "NHb"),
  // Rectifier and filter string
  ...run("T1.HV1", [2580, 1110], "V7.P2"),
  ...run("T1.HV2", [2620, 1170], "V7.P1"),
  ...run("T1.F1", [2440, 1060], [2440, 960], "JR"),
  ...run("T1.F2", [2470, 1080], [2470, 980], [2590, 980], "V7.F2"),
  ...run("V7.F1", "JR", "JF0", "L1", "JF1", "R37", "JF2", "R38", "JF3", "R39", "JF4"),
  ...run("JF0", "C17", "GC17"),
  ...run("NF1", "JF1", "C18", "GC18"),
  ...run("NF2", "JF2", "C19", "GC19"),
  ...run("NF3", "JF3", "C20", "GC20"),
  ...run("NF4", "JF4", "C21", "GC21"),
  // Bias supply
  ...run("T1.BT", [2670, 1130], [2670, 1190], "R35", "~D1", "JBA", "JBB", "NBS"),
  ...run("JBA", "~C16", "GC16"),
  ...run("JBB", "R36", "GR36"),
];

const schematic: Schematic = {
  title: "Gibson GA-77RV Vanguard",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 40, width: 100, text: "Channel 1" },
    { id: "a0b", x: 20, y: 530, width: 100, text: "Channel 2" },
    { id: "a0c", x: 520, y: 940, width: 120, text: "Reverb" },
    { id: "a1", x: 3130, y: 1180, width: 480, text: "Heaters (HTR a and HTR b): 6EU7 pins 1 and 2; 12AU7A pins 4 and 5 together, and 9; 6L6GC pins 2 and 7. The voltages are from the sheet's chart, measured with a 20,000 ohm per volt meter." },
    { id: "a2", x: 3130, y: 1280, width: 480, text: "The sheet numbers only the tubes and doesn't name the controls. The other part numbers and the control names are ours; the supply labels are the sheet's voltages." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-77rv-vanguard",
  name: "GA-77RV Vanguard",
  maker: "Gibson",
  family: "GA-77",
  code: "GA-77RV",
  years: "1961",
  era: "60s GA series",
  summary:
    "The 1961 Vanguard with reverb: 6EU7 preamp tubes, channel 1 with its own Treble and Bass, channel 2 with a single Tone control and the spring reverb. A 12AU7A drives the reverb and splits the phase for two fixed-bias 6L6GCs, with a GZ34 and a Jensen C15N 15-inch speaker. There is no negative feedback.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a clean one-page schematic with a parts distributor's cover sheet, which gives the model name and the year 1961; the schematic itself is unnamed. Check first: the polarity cap C22 has no value; Tone 2 (VR5) is printed 1M with a smudged taper letter; the choke has a stray mark like a \"1\" beside it. The chart puts the rectifier's high voltage on pin 2, but a GZ34's cathode is on pin 8. The power switch's contacts were read as On, Stby, Off, with the broken lines beside two of them taken as links to their neighbors. The control names are ours.",
  sources: [{ file: "Amps1/Gibson/GA/GA-77rv Vanguard.pdf", pages: "1-2", contains: ["notes", "schematic", "voltages"] }],
  specs: {
    power: "≈ 40W (not on the sheet)",
    preamp: "3 × 6EU7, 1 × 12AU7A",
    powerTubes: "2 × 6L6GC (push-pull, fixed bias)",
    rectifier: "GZ34",
    bias: "fixed",
    controls: "Volume 1, Treble 1, Bass 1, Volume 2, Tone 2, Reverb. Off-Stby-On switch, Polarity switch, reverb switch",
    speaker: "1 × 15\" Jensen C15N",
    difficulty: 4,
    buildHours: "25–40",
    approxCost: "$800–1,200",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "GZ34",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 2,
    board: "tagstrip",
    reverb: true,
    deathCap: true,
    extraSteps: [
      {
        title: "Check the bias supply first",
        body: "Before fitting the 6L6GCs, power up and check for about -37V at the junction of R25 and R26. C16 goes in with + to ground. Without this voltage the power tubes run away.",
      },
      {
        title: "Split-load inverter",
        body: "R23 and R24 (56K each) must match, because the two power tubes get their signals from them. Measure and pair them before fitting.",
      },
      {
        title: "Rectifier pins",
        body: "The sheet's chart has the high voltage on the GZ34's pin 2. The tube's cathode is joined to pin 8 inside, so wire the first filter cap and choke to pin 8.",
      },
    ],
    finalNotes: "Standby joins the power tubes' grids together; it doesn't switch off any high voltage.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalPlate: "420V",
    typicalGridBias: "-37V",
  }),
  mods: [
    {
      title: "Remove the polarity switch and cap",
      body: "C22 connects the mains to the chassis. If it fails, it can put mains voltage on your guitar strings. With a grounded cord it does nothing useful: leave it and its switch out.",
      patch: { removeParts: ["C22", "GC22", "SW3"] },
    },
    {
      title: "Fuller third stage",
      body: "C10 is small (.22), so V3A amplifies the lows less than the rest. A 22µF cap in its place gives a fuller sound with more bass.",
      patch: { changeParts: [{ id: "C10", set: { value: "22µF", role: "V3A cathode bypass, now large enough to lift the lows too." } }] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 3,
    noval: 4,
    knobs: 6,
    reverbTank: true,
    extra: [
      { item: "Input jacks, switched", qty: 4 },
      { item: "Switch, 2 poles, 3 positions", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
