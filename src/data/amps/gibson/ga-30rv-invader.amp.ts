/**
 * Gibson GA-30RV Invader: transcribed from the one-page factory schematic Amps1/Gibson/GA/GA-30rv Invader.pdf.
 * The sheet numbers only the tubes: every other part number is ours. The nets X and Y are the sheet's.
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
  c("jacksw", "J1", 70, 200, 0, "Input 1", "Channel 1, first input. Its switch grounds the tip with no plug."),
  c("jacksw", "J2", 70, 360, 0, "Input 1", "Channel 1, second input. With no plug, its switch joins it to the first."),
  c("jacksw", "J3", 70, 560, 0, "Input 2", "Channel 2, first input. Its switch grounds the tip with no plug."),
  c("jacksw", "J4", 70, 720, 0, "Input 2", "Channel 2, second input. With no plug, its switch joins it to the first."),
  gnd("GJ1s", 130, 180, 270),
  gnd("GJ1", 100, 240),
  gnd("GJ2", 100, 400),
  gnd("GJ3s", 130, 540, 270),
  gnd("GJ3", 100, 600),
  gnd("GJ4", 100, 760),
  jn("JJ1", 160, 200),
  jn("JJ2", 210, 200),
  jn("JJ3", 160, 560),
  jn("JJ4", 210, 560),
  gnd("GR1", 160, 300),
  gnd("GR4", 160, 660),
  jn("JG1", 360, 200),
  jn("JG2", 360, 560),
  c("resistor", "R1", 160, 250, 90, "1M", "Input grid leak."),
  c("resistor", "R2", 280, 200, 0, "100K", "Input mixing resistor."),
  c("resistor", "R3", 280, 360, 0, "100K", "Input mixing resistor."),
  c("resistor", "R4", 160, 610, 90, "1M", "Input grid leak."),
  c("resistor", "R5", 280, 560, 0, "100K", "Input mixing resistor."),
  c("resistor", "R6", 280, 720, 0, "100K", "Input mixing resistor."),
  c("triode", "V1a", 480, 200, 0, "6EU7", "Channel 1 input stage.", { pinNums: { P: "6", G: "5", K: "4" }, voltages: { P: "+190V", K: "+1.75V" } }),
  c("triode", "V1b", 480, 560, 180, "6EU7", "Channel 2 input stage.", { mirror: true, pinNums: { P: "7", G: "8", K: "9" }, voltages: { P: "+190V", K: "+1.75V" } }),
  jn("JK1", 480, 340),
  jn("JK1b", 560, 340),
  gnd("GR7", 560, 440),
  gnd("GC1", 640, 440),
  c("resistor", "R7", 560, 390, 90, "1.5K", "Cathode resistor shared by V1a and V1b."),
  c("ecap", "C1", 640, 390, 90, "20µF", "V1 cathode bypass."),
  jn("JP1", 560, 130),
  jn("JP2", 560, 640),
  c("resistor", "R8", 560, 80, 90, "100K", "V1a plate load."),
  nl("NB4a", 560, 40, 270, "B+3"),
  c("resistor", "R9", 560, 690, 90, "100K", "V1b plate load."),
  nl("NB4b", 560, 730, 90, "B+3"),
  c("capacitor", "C2", 640, 130, 0, ".02µF", "Coupling cap from V1a."),
  c("capacitor", "C3", 640, 640, 0, ".02µF", "Coupling cap from V1b."),
  jn("JV2", 710, 640),
  c("pot", "VR1", 760, 200, 90, "1M audio", "Channel 1 volume control. The sheet doesn't name it.", { panel: "Volume" }),
  gnd("GVR1", 760, 250),
  c("pot", "VR2", 760, 570, 90, "1M audio", "Channel 2 volume control. The sheet doesn't name it.", { mirror: true, panel: "Volume" }),
  gnd("GVR2", 760, 520, 180),
  c("resistor", "R10", 840, 200, 0, "270K", "Channel 1 mixing resistor."),
  c("resistor", "R11", 910, 390, 90, "270K", "Channel 2 mixing resistor."),
  jn("JMX", 910, 200),

  /* ---- Second stage and tone ---- */
  c("triode", "V2a", 1030, 200, 0, "6EU7", "Mixes the two channels. The negative feedback comes back to its cathode.", { pinNums: { P: "7", G: "8", K: "9" }, voltages: { P: "+160V", K: "+1.20V" } }),
  jn("JK2", 1030, 270),
  gnd("GR12", 1030, 370),
  gnd("GC4", 1110, 370),
  c("resistor", "R12", 1030, 320, 90, "1.5K", "V2a cathode resistor."),
  c("capacitor", "C4", 1110, 320, 90, ".005µF", "V2a cathode bypass: works on the highs only."),
  jn("JP3", 1110, 130),
  c("resistor", "R13", 1110, 80, 90, "100K", "V2a plate load."),
  nl("NB4c", 1110, 40, 270, "B+3"),
  c("resistor", "R14", 1190, 130, 0, "220K", "With C5, rolls off the extreme highs."),
  jn("JF", 1260, 130),
  c("capacitor", "C5", 1260, 190, 90, ".001µF", "Treble roll-off cap."),
  gnd("GC5", 1260, 240),
  c("capacitor", "C6", 1320, 130, 0, ".02µF", "Coupling cap to V3a."),
  jn("JT1", 1390, 200),
  jn("JT2", 1470, 200),
  jn("JT3", 1550, 200),
  c("pot", "VR3", 1390, 300, 90, "1M audio", "Tone control: turned down, it takes the highs to ground through C7. The whole pot is also V3a's grid leak. The sheet doesn't name it.", { panel: "Tone" }),
  gnd("GVR3", 1390, 350),
  c("capacitor", "C7", 1470, 250, 90, ".005µF", "Tone cap."),
  c("capacitor", "C8", 1550, 320, 90, ".005µF", "Coupling cap from the reverb."),
  c("resistor", "R15", 1550, 420, 90, "47K", "Reverb mixing resistor."),
  c("triode", "V3a", 1660, 200, 0, "6EU7", "Gain stage: mixes the dry signal and the reverb.", { pinNums: { P: "7", G: "8", K: "9" }, voltages: { P: "+180V", K: "+1.30V" } }),
  c("resistor", "R16", 1660, 300, 90, "1.5K", "V3a cathode resistor, not bypassed."),
  gnd("GR16", 1660, 350),
  jn("JP4", 1740, 130),
  c("resistor", "R17", 1740, 80, 90, "100K", "V3a plate load."),
  nl("NB3a", 1740, 40, 270, "B+2"),
  c("capacitor", "C9", 1810, 130, 0, ".005µF", "Coupling cap to the phase inverter. Its small value trims the lows."),

  /* ---- Phase inverter ---- */
  jn("JG3", 1880, 200),
  jn("JCT", 1990, 330),
  gnd("GR20", 1990, 430),
  jn("JP5", 2070, 130),
  c("resistor", "R18", 1880, 270, 90, "1M", "V4a grid leak."),
  c("triode", "V4a", 1990, 200, 0, "12AU7A", "Split-load phase inverter: equal 56K loads at plate and cathode.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+170V", G: "+54V", K: "+105V" } }),
  c("resistor", "R19", 1990, 280, 90, "1.5K", "V4a bias resistor."),
  c("resistor", "R20", 1990, 380, 90, "56K", "V4a cathode load."),
  c("resistor", "R21", 2070, 80, 90, "56K", "V4a plate load."),
  nl("NB3b", 2070, 40, 270, "B+2"),
  c("capacitor", "C10", 2150, 130, 0, ".02µF", "Coupling cap to V5."),
  c("capacitor", "C11", 2150, 430, 0, ".02µF", "Coupling cap to V6."),

  /* ---- Output stage ---- */
  jn("JG4", 2230, 130),
  jn("JG5", 2230, 430),
  nl("NXa", 2230, 110, 270, "X"),
  nl("NYa", 2230, 450, 90, "Y"),
  jn("JM1", 2230, 280),
  jn("JM2", 2310, 280),
  jn("JM3", 2310, 330),
  gnd("GK", 2310, 360),
  jn("JKa", 2470, 230),
  jn("JKb", 2470, 330),
  jn("JSC", 2580, 280),
  c("resistor", "R22", 2230, 200, 90, "220K", "V5 grid leak."),
  c("resistor", "R23", 2230, 360, 90, "220K", "V6 grid leak."),
  c("pentode", "V5", 2470, 130, 0, "6V6GT", "Push-pull output tube, cathode biased.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+320V" } }),
  c("pentode", "V6", 2470, 430, 180, "6V6GT", "Push-pull output tube, cathode biased.", { mirror: true, pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+320V", K: "+18V" } }),
  c("ecap", "C12", 2390, 230, 180, "20µF", "Output cathode bypass."),
  c("resistor", "R24", 2390, 330, 0, "250Ω", "Cathode bias resistor shared by V5 and V6."),
  nl("NKa", 2480, 330, 0, "V6 K"),
  nl("NB2a", 2560, 280, 180, "B+1"),
  c("xfmr", "T2", 2770, 280, 0, "Output", "Push-pull output transformer. No part number on the sheet.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"] }, { side: "R", pins: ["S1", "S2"] }] }),
  jn("JS1", 2880, 200),
  jn("JSa", 2960, 200),
  jn("JS2", 2880, 360),
  jn("JSb", 2960, 360),
  gnd("GSP", 2880, 390),
  c("speaker", "SP1", 3020, 280, 0, "Speaker", "The sheet gives no size or impedance."),
  c("speaker", "SP2", 3180, 280, 0, "Speaker", "Second speaker, in parallel."),
  c("resistor", "R25", 2880, 130, 90, "120K", "Negative feedback resistor."),
  jn("JW1", 1360, -60),
  jn("JW2", 1480, -60),
  c("switch", "SW3", 1420, -60, 0, "Feedback", "Bass boost switch: open, C13 blocks the feedback at low frequencies, so the lows come up. The sheet doesn't name it.", { panel: "" }),
  c("capacitor", "C13", 1420, 10, 0, ".0033µF", "Lets only the mids and highs through the feedback line when SW3 is open."),

  /* ---- Reverb ---- */
  c("pot", "VR4", 200, 1010, 90, "1M audio", "Reverb control: sets how hard the springs are driven. The sheet doesn't name it.", { panel: "Reverb" }),
  gnd("GVR4", 200, 1060),
  c("triode", "V2b", 320, 1010, 0, "6EU7", "Reverb preamp.", { pinNums: { P: "6", G: "5", K: "4" }, voltages: { P: "+122V", K: "+1.25V" } }),
  c("resistor", "R26", 320, 1100, 90, "4.7K", "V2b cathode resistor, not bypassed."),
  gnd("GR26", 320, 1150),
  jn("JP6", 400, 940),
  c("resistor", "R27", 400, 890, 90, "470K", "V2b plate load."),
  nl("NB4d", 400, 850, 270, "B+3"),
  c("capacitor", "C14", 470, 940, 0, ".01µF", "Coupling cap to the reverb driver."),
  jn("JG6", 540, 1010),
  c("resistor", "R28", 540, 1100, 90, "470K", "V4b grid leak."),
  gnd("GR28", 540, 1150),
  c("triode", "V4b", 650, 1010, 0, "12AU7A", "Reverb driver.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+250V", K: "+8.6V" } }),
  c("resistor", "R29", 650, 1100, 90, "1K", "V4b cathode resistor, not bypassed."),
  gnd("GR29", 650, 1150),
  c("xfmr", "T3", 800, 950, 0, "Reverb", "Reverb driver transformer. No part number on the sheet.", { windings: [{ side: "L", pins: ["P", "B"] }, { side: "R", pins: ["S1", "S2"] }] }),
  nl("NB3c", 750, 1010, 90, "B+2"),
  c("block", "RV", 980, 950, 0, "Reverb unit", "Spring reverb unit (dashed on the sheet).", { ref: "RV1", blockPins: [{ name: "in1", side: "L", label: "in" }, { name: "in2", side: "L", label: "in" }, { name: "out", side: "R", label: "out" }, { name: "outG", side: "R", label: "gnd" }] }),
  gnd("GRV", 1050, 990),
  jn("JR1", 1130, 940),
  jn("JR2", 1240, 940),
  jn("JR3", 1340, 940),
  c("switch", "FS1", 1130, 1010, 90, "Reverb off", "Reverb switch: closed, it shorts the springs' output. The sheet calls it only SW; probably a foot switch.", { panel: "" }),
  gnd("GFS1", 1130, 1060),
  c("resistor", "R30", 1240, 1010, 90, "100K", "V3b grid leak."),
  gnd("GR30", 1240, 1060),
  c("capacitor", "C15", 1340, 1010, 90, ".001µF", "Trims the highs of the reverb."),
  gnd("GC15", 1340, 1060),
  c("triode", "V3b", 1550, 940, 0, "6EU7", "Reverb recovery stage.", { pinNums: { P: "6", G: "5", K: "4" }, voltages: { P: "+122V", K: "+1.20V" } }),
  jn("JP7", 1550, 860),
  c("resistor", "R31", 1650, 800, 90, "470K", "V3b plate load."),
  nl("NB4e", 1650, 760, 270, "B+3"),
  jn("JK3", 1550, 1010),
  c("resistor", "R32", 1550, 1060, 90, "4.7K", "V3b cathode resistor."),
  gnd("GR32", 1550, 1110),
  c("ecap", "C16", 1640, 1060, 90, "20µF", "V3b cathode bypass."),
  gnd("GC16", 1640, 1110),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 80, 1430, 0, "AC plug", "Original 2-prong AC cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  jn("JLa", 180, 1320),
  jn("JLb", 180, 1540),
  c("mswitch", "SW1a", 300, 1320, 0, "Off-Stby-On", "Power switch: off, standby and on.", { ref: "SW1A", link: "sw1", poles: 1, throws: 3, throwNames: ["On", "Stby", "Off"], panel: "" }),
  jn("JS", 370, 1320),
  c("fuse", "F1", 300, 1540, 0, "2A", "Mains fuse."),
  c("spdt", "SW2", 250, 1450, 0, "Polarity", "Polarity switch: connects C17 to one side of the line or the other.", { mirror: true, panel: "" }),
  c("capacitor", "C17", 330, 1450, 0, ".02µF", "Line-to-chassis death cap. It can put mains voltage on the chassis: leave it out of a modern build with a grounded cord."),
  gnd("GC17", 380, 1450, 270),
  c("xfmr", "T1", 590, 1460, 0, "Power", "Power transformer: HV secondary with a grounded center tap; rectifier filament winding; heater winding with its center tap on V6's cathode. No part number on the sheet.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["F1", "F2"], label: "5Y3 fil." }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 670, 1400, 270),
  c("block", "HT", 850, 1520, 0, "V1-V6 heaters", "Heaters of V1 to V6. The winding's center tap sits at the output tubes' cathode voltage, about 18V above ground, to keep hum down.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  nl("NKb", 690, 1580, 90, "V6 K"),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V7", 790, 1330, 180, "5Y3GT", "Full-wave rectifier.", { pinNums: { P1: "6", P2: "4", F1: "2", F2: "8" } }),
  jn("JF1", 890, 1400),
  jn("JN1", 960, 1400),
  gnd("GC18", 960, 1510),
  jn("JN2", 1140, 1400),
  gnd("GC19", 1140, 1510),
  jn("JN3", 1320, 1400),
  gnd("GC20", 1320, 1510),
  jn("JN4", 1500, 1400),
  gnd("GC21", 1500, 1510),
  c("ecap", "C18", 960, 1460, 90, "20µF", "First filter (reservoir) cap."),
  c("choke", "L1", 1050, 1400, 0, "Choke", "Filter choke. No part number on the sheet."),
  nl("NB2s", 1140, 1380, 270, "B+1", "+325V"),
  c("ecap", "C19", 1140, 1460, 90, "10µF", "Filter cap for the output tubes' plates and screens."),
  c("resistor", "R33", 1230, 1400, 0, "4.7K", "Dropping resistor to the next supply.", { rating: "1W" }),
  nl("NB3s", 1320, 1380, 270, "B+2", "+263V"),
  c("ecap", "C20", 1320, 1460, 90, "20µF", "Filter cap for V3a, V4 and the reverb driver."),
  c("resistor", "R34", 1410, 1400, 0, "6.8K", "Dropping resistor to the preamp supply."),
  nl("NB4s", 1500, 1380, 270, "B+3", "+245V"),
  c("ecap", "C21", 1500, 1460, 90, "10µF", "Preamp supply filter cap."),
  c("mswitch", "SW1b", 1780, 1420, 0, "Off-Stby-On", "Second section of the power switch: in standby and off, it ties the output tubes' grids together, so the push-pull signal cancels.", { ref: "SW1B", link: "sw1", poles: 1, throws: 3, throwNames: ["On", "Stby", "Off"], panel: "" }),
  nl("NXb", 1730, 1420, 180, "X"),
  jn("JY", 1850, 1420),
  nl("NYb", 1870, 1420, 0, "Y"),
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
  ...run("J1.T", "JJ1", "JJ2", "R2", "JG1", "V1a.G"),
  ...run("J1.SW", "GJ1s"),
  ...run("J1.S", "GJ1"),
  ...run("JJ1", "R1", "GR1"),
  ...run("JJ2", [210, 340], "J2.SW"),
  ...run("J2.T", "R3", [360, 360], "JG1"),
  ...run("J2.S", "GJ2"),
  ...run("J3.T", "JJ3", "JJ4", "R5", "JG2", "V1b.G"),
  ...run("J3.SW", "GJ3s"),
  ...run("J3.S", "GJ3"),
  ...run("JJ3", "R4", "GR4"),
  ...run("JJ4", [210, 700], "J4.SW"),
  ...run("J4.T", "R6", [360, 720], "JG2"),
  ...run("J4.S", "GJ4"),
  ...run("V1a.K", "JK1", "V1b.K"),
  ...run("JK1", "JK1b", "R7", "GR7"),
  ...run("JK1b", [640, 340], "C1", "GC1"),
  ...run("V1a.P", [480, 130], "JP1", "C2", [760, 130], "VR1.cw"),
  ...run("NB4a", "R8", "JP1"),
  ...run("V1b.P", [480, 640], "JP2", "C3", "JV2", [760, 640], "VR2.cw"),
  ...run("JP2", "R9", "NB4b"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR2.ccw", "GVR2"),
  ...run("VR1.w", "R10", "JMX", "V2a.G"),
  ...run("JMX", "R11", [910, 570], "VR2.w"),
  // Second stage and tone
  ...run("V2a.K", "JK2", "R12", "GR12"),
  ...run("JK2", [1110, 270], "C4", "GC4"),
  ...run("V2a.P", [1030, 130], "JP3", "R14", "JF", "C6", [1390, 130], "JT1", "JT2", "JT3", "V3a.G"),
  ...run("NB4c", "R13", "JP3"),
  ...run("JF", "C5", "GC5"),
  ...run("JT1", "VR3.cw"),
  ...run("VR3.ccw", "GVR3"),
  ...run("JT2", "C7", [1470, 300], "VR3.w"),
  ...run("JT3", "C8", "R15", "JP7", "V3b.P"),
  ...run("V3a.K", "R16", "GR16"),
  ...run("V3a.P", [1660, 130], "JP4", "C9", [1880, 130], "JG3", "V4a.G"),
  ...run("NB3a", "R17", "JP4"),
  // Phase inverter
  ...run("JG3", "R18", [1880, 330], "JCT"),
  ...run("V4a.K", "R19", "JCT", "R20", "GR20"),
  ...run("V4a.P", [1990, 130], "JP5", "C10", "JG4", "V5.G1"),
  ...run("NB3b", "R21", "JP5"),
  ...run("JCT", [2070, 330], [2070, 430], "C11", "JG5", "V6.G1"),
  // Output stage
  ...run("NXa", "JG4", "R22", "JM1", "R23", "JG5", "NYa"),
  ...run("JM1", "JM2", "JM3", "GK"),
  ...run("JM2", [2310, 230], "~C12", "JKa"),
  ...run("JM3", "R24", "JKb"),
  ...run("V5.K", "JKa", "JKb", "V6.K"),
  ...run("JKb", "NKa"),
  ...run("V5.G2", [2580, 120], "JSC", [2580, 440], "V6.G2"),
  ...run("NB2a", "JSC", "T2.CT"),
  ...run("V5.P", [2470, 60], [2650, 60], [2650, 260], "T2.P1"),
  ...run("V6.P", [2470, 500], [2650, 500], [2650, 300], "T2.P2"),
  ...run("T2.S1", [2880, 270], "JS1", "JSa", [2960, 260], "SP1.+"),
  ...run("JSa", [3120, 200], [3120, 260], "SP2.+"),
  ...run("T2.S2", [2880, 290], "JS2", "JSb", [2960, 300], "SP1.-"),
  ...run("JSb", [3120, 360], [3120, 300], "SP2.-"),
  ...run("JS2", "GSP"),
  ...run("JS1", "~R25", [2880, -60], "JW2", "~SW3", "JW1", [960, -60], [960, 270], "JK2"),
  ...run("JW1", [1360, 10], "C13", [1480, 10], "JW2"),
  // Reverb
  ...run("JV2", [710, 800], [200, 800], "VR4.cw"),
  ...run("VR4.ccw", "GVR4"),
  ...run("VR4.w", "V2b.G"),
  ...run("V2b.K", "R26", "GR26"),
  ...run("V2b.P", [320, 940], "JP6", "C14", [540, 940], "JG6", "V4b.G"),
  ...run("NB4d", "R27", "JP6"),
  ...run("JG6", "R28", "GR28"),
  ...run("V4b.K", "R29", "GR29"),
  ...run("V4b.P", [650, 940], "T3.P"),
  ...run("T3.B", "NB3c"),
  ...run("T3.S1", "RV.in1"),
  ...run("T3.S2", "RV.in2"),
  ...run("RV.outG", [1050, 960], "GRV"),
  ...run("RV.out", "JR1", "JR2", "JR3", "V3b.G"),
  ...run("JR1", "FS1", "GFS1"),
  ...run("JR2", "R30", "GR30"),
  ...run("JR3", "C15", "GC15"),
  ...run("NB4e", "R31", [1650, 860], "JP7"),
  ...run("V3b.K", "JK3", "R32", "GR32"),
  ...run("JK3", [1640, 1010], "C16", "GC16"),
  // Mains and power transformer
  ...run("AC.L", [150, 1420], [150, 1320], "JLa", "SW1a.A"),
  ...run("SW1a.A2", "JS", [500, 1320], [500, 1450], "T1.P1"),
  ...run("SW1a.A1", [370, 1300], "JS"),
  ...run("AC.N", [150, 1440], [150, 1540], "JLb", "F1", [500, 1540], [500, 1470], "T1.P2"),
  ...run("JLa", [180, 1440], "SW2.A"),
  ...run("JLb", [180, 1460], "SW2.B"),
  ...run("SW2.C", "C17", "GC17"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.H1", [740, 1500], [740, 1510], "HT.a"),
  ...run("T1.H2", [740, 1540], [740, 1530], "HT.b"),
  ...run("T1.HCT", [690, 1520], "NKb"),
  // Rectifier and filter string
  ...run("T1.HV1", [770, 1380], "V7.P2"),
  ...run("T1.HV2", [810, 1420], "V7.P1"),
  ...run("T1.F1", [870, 1450], [870, 1290], "V7.F1"),
  ...run("T1.F2", [890, 1470], "JF1", [890, 1270], [780, 1270], "V7.F2"),
  ...run("JF1", "JN1", "L1", "JN2", "R33", "JN3", "R34", "JN4"),
  ...run("JN1", "C18", "GC18"),
  ...run("NB2s", "JN2", "C19", "GC19"),
  ...run("NB3s", "JN3", "C20", "GC20"),
  ...run("NB4s", "JN4", "C21", "GC21"),
  ...run("NXb", "SW1b.A"),
  ...run("SW1b.A2", "JY", "NYb"),
  ...run("SW1b.A3", [1850, 1440], "JY"),
];

const schematic: Schematic = {
  title: "Gibson GA-30RV Invader",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 2000, y: 1350, width: 560, text: "The sheet's note: voltages are measured to chassis with a 20,000 ohm/volt meter. That meter loads high-impedance points, so V4's pin 2 reads far too low. Its chart gives V7 320V AC at each plate and 330V DC at pin 8." },
    { id: "a2", x: 2000, y: 1430, width: 560, text: "Only Polarity and Off-Stby-On are named on the sheet. The other control names, and B+1 to B+3, are ours." },
    { id: "a3", x: 2000, y: 1500, width: 560, text: "Heaters, from the sheet's voltage chart: V1 to V3 pins 1 and 2; V4 pins 4, 5 and 9; V5 and V6 pins 2 and 7." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-30rv-invader",
  name: "GA-30RV Invader",
  maker: "Gibson",
  family: "Invader",
  code: "GA-30RV",
  years: "1960s",
  era: "60s GA series",
  summary:
    "The reverb Invader: a two-channel combo with two cathode-biased 6V6GTs, a 5Y3GT rectifier and two speakers. The two channels share one tone control, and channel 2 feeds a transformer-driven reverb. A switch in the negative feedback line lifts the lows. Standby doesn't cut the high voltage: it ties the output tubes' grids together so the signal cancels.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a scan of the factory schematic, which is titled only \"GA-30RV\"; Invader comes from the file name. The sheet numbers only the tubes: all other part numbers are ours. Check first: R15 (47K, no decimal point seen, though the cathode resistors near it read 4.7K), C14 (.01µF), C19 and C21 (10µF), and R31, whose lower lead is a broken line read as joined to V3's pin 6. V2's cathode pin is smudged, so its pin numbers come from the voltage chart. The capacitors carry no voltage ratings or polarity. Years, output power and speaker sizes are not on the sheet. There is no layout, only a tube placement chart.",
  sources: [{ file: "Amps1/Gibson/GA/GA-30rv Invader.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] }],
  specs: {
    power: "≈ 14W (not on the sheet)",
    preamp: "3 × 6EU7, 1 × 12AU7A",
    powerTubes: "2 × 6V6GT (push-pull, cathode biased)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Channel 1: Volume. Channel 2: Volume, Reverb. Shared: Tone (names ours). Off-Stby-On, Polarity and feedback switches",
    speaker: "2 speakers in parallel (size and impedance not on the sheet)",
    difficulty: 3,
    buildHours: "30–45",
    approxCost: "$600–950",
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
    extraSteps: [
      {
        title: "Heater center tap",
        body: "This amp's heater center tap goes to the output tubes' cathodes, not to ground. That holds the heaters about 18V above ground, which keeps hum down. Don't ground the heater winding anywhere else.",
      },
      {
        title: "Standby leaves the high voltage on",
        body: "In standby, SW1B only ties the output tubes' grids together. Full high voltage stays on every tube, so treat standby as on when you work inside.",
      },
    ],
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
    typicalPlate: "320V",
  }),
  mods: [
    {
      title: "Grounded cord, no death cap",
      body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and leave out C17 and the polarity switch. This is a safety upgrade, not a tone mod: do it on every build.",
      patch: { removeParts: ["C17", "GC17", "SW2"] },
    },
    {
      title: "Brighter: lift C5",
      body: "C5 and R14 roll off the highs ahead of the tone control. Without C5 the amp is brighter, and the tone control has more to work with.",
      patch: { removeParts: ["C5", "GC5"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 3,
    noval: 4,
    knobs: 4,
    reverbTank: true,
    footswitch: true,
    extra: [
      { item: "Input jack, switched", qty: 4 },
      { item: "Reverb driver transformer", qty: 1 },
      { item: "2-pole 3-position switch (Off-Stby-On)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
