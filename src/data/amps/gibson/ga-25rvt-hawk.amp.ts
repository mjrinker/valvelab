/**
 * Gibson GA-25RVT Hawk: transcribed from the one-page schematic Amps1/Gibson/GA/GA-25rvt Hawk.pdf,
 * dated Oct. 1963. The sheet numbers only the tubes: every other part number is ours.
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
  /* ---- Channel 1 ---- */
  c("jacksw", "J1", 70, 200, 0, "Input 1", "Channel 1, first input. Its switch grounds the tip with no plug."),
  c("jacksw", "J2", 70, 360, 0, "Input 1", "Channel 1, second input. With no plug, its switch joins it to the first."),
  gnd("GJ1s", 130, 180, 270),
  gnd("GJ1", 100, 240),
  gnd("GJ2", 100, 400),
  jn("JJ1", 160, 200),
  jn("JJ2", 210, 200),
  gnd("GR1", 160, 300),
  jn("JG1", 360, 200),
  gnd("GR4", 480, 340),
  jn("JP1", 560, 130),
  c("resistor", "R1", 160, 250, 90, "1M", "Input grid leak."),
  c("resistor", "R2", 280, 200, 0, "100K", "Input mixing resistor."),
  c("resistor", "R3", 280, 360, 0, "100K", "Input mixing resistor."),
  c("triode", "V1a", 480, 200, 0, "6EU7", "Channel 1 input stage.", { pinNums: { P: "6", G: "5", K: "4" }, voltages: { P: "+145V" } }),
  c("resistor", "R4", 480, 290, 90, "1.5K", "V1a cathode resistor, not bypassed."),
  c("resistor", "R5", 560, 80, 90, "100K", "V1a plate load."),
  nl("NB4a", 560, 40, 270, "B+4"),
  c("capacitor", "C1", 630, 130, 0, ".022µF", "Coupling cap from V1a."),
  c("pot", "VR1", 720, 200, 90, "1M audio", "Channel 1 volume control. The sheet doesn't name it.", { panel: "Volume" }),
  gnd("GVR1", 720, 250),
  c("resistor", "R6", 800, 200, 0, "270K", "Channel 1 mixing resistor."),
  jn("JMX", 880, 200),
  c("resistor", "R7", 880, 400, 90, "270K", "Channel 2 mixing resistor."),

  /* ---- Mixer and tone ---- */
  jn("JKS", 1000, 270),
  gnd("GR8", 1000, 370),
  jn("JX", 1160, 130),
  c("triode", "V3a", 1000, 200, 0, "6EU7", "Mixes the two channels.", { pinNums: { P: "7", G: "8", K: "9" }, voltages: { P: "+117V", K: "+1.3V" } }),
  c("resistor", "R8", 1000, 320, 90, "1.5K", "Cathode resistor shared by V3a and V4a."),
  c("resistor", "R9", 1080, 130, 0, "100K", "In series with V3a's plate, so the reverb joins at V4a's."),
  c("resistor", "R10", 1160, 80, 90, "100K", "Plate load for V3a and V4a."),
  nl("NB4b", 1160, 40, 270, "B+4"),
  c("triode", "V4a", 1160, 430, 0, "6EU7", "Reverb recovery stage: shares V3a's plate load and cathode resistor.", { mirror: true, pinNums: { P: "6", G: "5", K: "4" }, voltages: { P: "+132V" } }),
  c("capacitor", "C2", 1230, 130, 0, ".01µF", "Coupling cap from the mixer."),
  jn("JT1", 1310, 130),
  jn("JT2", 1400, 130),
  gnd("GVR2", 1310, 280),
  c("pot", "VR2", 1310, 230, 90, "500K audio", "Tone control: turned down, it takes the highs to ground through C3. The whole pot is also V4b's grid leak."),
  c("capacitor", "C3", 1400, 180, 90, ".005µF", "Tone cap."),
  c("triode", "V4b", 1520, 130, 0, "6EU7", "Gain stage ahead of the phase inverter.", { pinNums: { P: "7", G: "8", K: "9" }, voltages: { P: "+156V", K: "+1.2V" } }),
  jn("JK4", 1520, 200),
  gnd("GR11", 1520, 300),
  c("resistor", "R11", 1520, 250, 90, "1.5K", "V4b cathode resistor. It also feeds the Monitor jack."),
  c("capacitor", "C4", 1590, 200, 0, ".02µF", "Coupling cap to the Monitor jack."),
  c("jack", "J5", 1700, 200, 0, "Monitor", "Monitor jack: the preamp signal from V4b's cathode.", { mirror: true }),
  gnd("GJ5", 1670, 250),
  jn("JP4", 1600, 60),
  c("resistor", "R12", 1600, 10, 90, "100K", "V4b plate load."),
  nl("NB3a", 1600, -30, 270, "B+3"),
  c("capacitor", "C5", 1680, 60, 0, ".005µF", "Coupling cap to the phase inverter. Its small value trims the lows."),

  /* ---- Phase inverter ---- */
  jn("JG5", 1820, 130),
  jn("JCT", 1930, 270),
  gnd("GR15", 1930, 370),
  jn("JP5", 2010, 60),
  c("triode", "V5a", 1930, 130, 0, "12AU7A", "Split-load phase inverter: equal 56K loads at plate and cathode.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+144V", K: "+88V" } }),
  c("resistor", "R13", 1820, 210, 90, "1M", "V5a grid leak."),
  c("resistor", "R14", 1930, 220, 90, "1.5K", "V5a bias resistor. The sheet gives 86V at its lower end."),
  c("resistor", "R15", 1930, 320, 90, "56K", "V5a cathode load."),
  c("resistor", "R16", 2010, 10, 90, "56K", "V5a plate load."),
  nl("NB3b", 2010, -30, 270, "B+3"),
  c("capacitor", "C6", 2080, 60, 0, ".02µF", "Coupling cap to V6."),
  c("capacitor", "C7", 2080, 360, 0, ".02µF", "Coupling cap to V7."),

  /* ---- Output stage ---- */
  jn("JG6", 2160, 60),
  jn("JG7", 2160, 360),
  jn("JM1", 2160, 210),
  jn("JM2", 2240, 210),
  jn("JM3", 2240, 260),
  gnd("GK", 2240, 290),
  jn("JKa", 2400, 160),
  jn("JKb", 2400, 260),
  jn("JSC", 2510, 210),
  c("resistor", "R17", 2160, 130, 90, "220K", "V6 grid leak."),
  c("resistor", "R18", 2160, 290, 90, "220K", "V7 grid leak."),
  c("pentode", "V6", 2400, 60, 0, "6V6GT", "Push-pull output tube, cathode biased.", { voltages: { P: "+325V" } }),
  c("pentode", "V7", 2400, 360, 180, "6V6GT", "Push-pull output tube, cathode biased.", { mirror: true, voltages: { P: "+325V", K: "+17V" } }),
  c("ecap", "C8", 2320, 160, 180, "20µF", "Output cathode bypass."),
  c("resistor", "R19", 2320, 260, 0, "250Ω", "Cathode bias resistor shared by V6 and V7."),
  nl("NKa", 2410, 160, 0, "V6-V7 K"),
  nl("NB2a", 2520, 210, 0, "B+2"),
  c("xfmr", "T2", 2760, 210, 0, "Output", "Push-pull output transformer. No part number on the sheet.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"] }, { side: "R", pins: ["S1", "S2"] }] }),
  nl("NB1a", 2690, 210, 180, "B+1"),
  jn("JSP", 2870, 230),
  gnd("GSP", 2870, 260),
  c("speaker", "SPK", 2950, 210, 0, "Speaker", "The sheet gives no size or impedance."),

  /* ---- Channel 2 ---- */
  c("jacksw", "J3", 70, 720, 0, "Input 2", "Channel 2, first input. Its switch grounds the tip with no plug."),
  c("jacksw", "J4", 70, 880, 0, "Input 2", "Channel 2, second input. With no plug, its switch joins it to the first."),
  gnd("GJ3s", 130, 700, 270),
  gnd("GJ3", 100, 760),
  gnd("GJ4", 100, 920),
  jn("JJ3", 160, 720),
  jn("JJ4", 210, 720),
  gnd("GR20", 160, 820),
  jn("JG2", 360, 720),
  jn("JK2", 480, 800),
  jn("JK2b", 560, 800),
  gnd("GR23", 480, 900),
  gnd("GC9", 560, 900),
  jn("JP2", 560, 650),
  c("resistor", "R20", 160, 770, 90, "1M", "Input grid leak."),
  c("resistor", "R21", 280, 720, 0, "100K", "Input mixing resistor."),
  c("resistor", "R22", 280, 880, 0, "100K", "Input mixing resistor."),
  c("triode", "V1b", 480, 720, 0, "6EU7", "Channel 2 input stage. The tremolo changes its gain through the shared cathode resistor.", { pinNums: { P: "7", G: "8", K: "9" }, voltages: { P: "+115V", K: "+1.9V" } }),
  c("resistor", "R23", 480, 850, 90, "2.2K", "Cathode resistor shared by V1b and V2a. The value is drawn over on the sheet."),
  c("ecap", "C9", 560, 850, 90, "20µF", "Cathode bypass for V1b and V2a."),
  c("resistor", "R24", 560, 600, 90, "220K", "V1b plate load. The value is written over on the sheet."),
  nl("NB4c", 560, 560, 270, "B+4"),
  c("capacitor", "C10", 630, 650, 0, ".005µF", "Coupling cap from V1b."),
  c("triode", "V2a", 710, 880, 180, "6EU7", "Tremolo modulator: a cathode follower that moves V1b's cathode up and down, and its gain with it.", { mirror: true, pinNums: { P: "6", G: "5", K: "4" } }),
  nl("NB3c", 710, 950, 90, "B+3"),
  jn("JL0", 770, 650),
  jn("JL1", 870, 650),
  jn("JL2", 980, 650),
  jn("JL3", 1090, 650),
  gnd("GR25", 770, 760),
  gnd("GR26", 870, 760),
  gnd("GVR3", 980, 760),
  gnd("GR27", 1090, 760),
  gnd("GVR4", 1210, 770),
  c("resistor", "R25", 770, 710, 90, "1M", "Bass-cut ladder: with C10 to C14 it thins channel 2's low end."),
  c("capacitor", "C11", 820, 650, 0, ".005µF", "Bass-cut ladder."),
  c("resistor", "R26", 870, 710, 90, "1M", "Bass-cut ladder."),
  c("capacitor", "C12", 925, 650, 0, ".005µF", "Bass-cut ladder."),
  c("pot", "VR3", 980, 710, 270, "1M audio", "Reverb control: sets how hard the springs are driven. The sheet doesn't name it.", { mirror: true, panel: "Reverb" }),
  c("capacitor", "C13", 1035, 650, 0, ".005µF", "Bass-cut ladder."),
  c("resistor", "R27", 1090, 710, 90, "1M", "Bass-cut ladder."),
  c("capacitor", "C14", 1145, 650, 0, ".005µF", "Bass-cut ladder."),
  c("pot", "VR4", 1210, 720, 90, "1M audio", "Channel 2 volume control. The sheet doesn't name it.", { panel: "Volume" }),

  /* ---- Reverb ---- */
  c("triode", "V3b", 1010, 1100, 0, "6EU7", "Reverb preamp.", { pinNums: { P: "6", G: "5", K: "4" }, voltages: { P: "+115V", K: "+1V" } }),
  c("resistor", "R28", 1010, 1190, 90, "4.7K", "V3b cathode resistor, not bypassed."),
  gnd("GR28", 1010, 1240),
  jn("JP3", 1090, 1030),
  c("resistor", "R29", 1090, 980, 90, "470K", "V3b plate load. The value is written over on the sheet."),
  nl("NB4d", 1090, 940, 270, "B+4"),
  c("capacitor", "C15", 1160, 1030, 0, ".005µF", "Coupling cap to the reverb driver."),
  jn("JG8", 1230, 1100),
  c("resistor", "R30", 1230, 1190, 90, "470K", "V5b grid leak."),
  gnd("GR30", 1230, 1240),
  c("triode", "V5b", 1340, 1100, 0, "12AU7A", "Reverb driver.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+220V", K: "+8V" } }),
  c("resistor", "R31", 1340, 1190, 90, "1K", "V5b cathode resistor, not bypassed."),
  gnd("GR31", 1340, 1240),
  c("xfmr", "T3", 1490, 1040, 0, "Reverb", "Reverb driver transformer. No part number on the sheet.", { windings: [{ side: "L", pins: ["P", "B"] }, { side: "R", pins: ["S1", "S2"] }] }),
  nl("NB3d", 1440, 1100, 90, "B+3"),
  c("block", "RV", 1660, 1040, 0, "Reverb unit", "Spring reverb unit (dashed on the sheet).", { ref: "RV1", blockPins: [{ name: "in1", side: "L", label: "in" }, { name: "in2", side: "L", label: "in" }, { name: "out", side: "R", label: "out" }, { name: "outG", side: "R", label: "gnd" }] }),
  gnd("GRV", 1730, 1080),
  jn("JR1", 1790, 1030),
  jn("JR2", 1900, 1030),
  jn("JR3", 1990, 1030),
  c("switch", "FS1", 1790, 1100, 90, "Reverb off", "Reverb switch: closed (off), it grounds the reverb signal. Probably a foot switch."),
  gnd("GFS1", 1790, 1150),
  c("resistor", "R32", 1900, 1100, 90, "100K", "V4a grid leak."),
  gnd("GR32", 1900, 1150),
  c("capacitor", "C16", 1990, 1100, 90, ".001µF", "Trims the highs of the reverb."),
  gnd("GC16", 1990, 1150),

  /* ---- Tremolo ---- */
  c("pot", "VR5", 640, 1480, 270, "250K rev. audio", "Depth control: sets how much of the tremolo signal reaches V2a.", { mirror: true }),
  gnd("GVR5", 640, 1530),
  c("resistor", "R33", 730, 1410, 0, "2.2M", "In series with the tremolo signal."),
  jn("JD", 810, 1410),
  c("capacitor", "C17", 810, 1470, 90, ".047µF", "Smooths the tremolo signal."),
  gnd("GC17", 810, 1530),
  c("capacitor", "C18", 890, 1410, 0, ".01µF", "Coupling cap from the tremolo oscillator."),
  jn("JPo", 970, 1410),
  c("resistor", "R34", 970, 1360, 90, "270K", "V2b plate load."),
  nl("NB3e", 970, 1320, 270, "B+3"),
  c("triode", "V2b", 970, 1500, 0, "6EU7", "Tremolo oscillator (phase shift).", { pinNums: { P: "7", G: "8", K: "9" }, voltages: { P: "+150V", K: "+1.5V" } }),
  jn("JK5", 970, 1560),
  c("resistor", "R35", 970, 1610, 90, "1K", "V2b cathode resistor."),
  gnd("GR35", 970, 1660),
  c("ecap", "C19", 1050, 1610, 90, "20µF", "V2b cathode bypass."),
  gnd("GC19", 1050, 1660),
  c("capacitor", "C20", 1130, 1410, 0, ".047µF", "First cap of the phase-shift network."),
  jn("JA", 1210, 1410),
  c("resistor", "R36", 1210, 1470, 90, "47K", "Sets the fastest tremolo speed, in series with VR6."),
  c("pot", "VR6", 1210, 1540, 0, "500K rev. audio", "Frequency control: sets the tremolo speed. Its left end is not connected.", { mirror: true, panel: "Freq." }),
  c("switch", "FS2", 1290, 1590, 90, "Tremolo", "Tremolo switch: closed, the oscillator runs. Probably a foot switch."),
  gnd("GFS2", 1290, 1640),
  c("capacitor", "C21", 1290, 1410, 0, ".047µF", "Second cap of the phase-shift network."),
  jn("JB", 1370, 1410),
  c("resistor", "R37", 1370, 1470, 90, "220K", "Phase-shift resistor."),
  gnd("GR37", 1370, 1520),
  c("capacitor", "C22", 1440, 1410, 0, ".047µF", "Third cap of the phase-shift network."),
  jn("JC", 1510, 1410),
  c("resistor", "R38", 1510, 1470, 90, "470K", "V2b grid leak and last phase-shift resistor."),
  gnd("GR38", 1510, 1520),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 80, 1900, 0, "AC plug", "Original 2-prong AC cord, 110-120V 50-60 cycles. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("fuse", "F1", 290, 1820, 0, "2A", "Mains fuse."),
  c("switch", "SW1", 290, 1990, 0, "On-off", "Power switch.", { panel: "" }),
  jn("JPa", 400, 1820),
  jn("JPb", 400, 1990),
  c("spdt", "SW2", 330, 1900, 0, "Ground", "Polarity switch: connects C23 to one side of the line or the other. The sheet doesn't name it.", { panel: "" }),
  c("capacitor", "C23", 250, 1900, 0, ".022µF", "Line-to-chassis death cap. It can put mains voltage on the chassis: leave it out of a modern build with a grounded cord."),
  gnd("GC23", 200, 1900, 90),
  c("xfmr", "T1", 570, 1930, 0, "Power", "Power transformer: primary with a grounded shield; HV secondary with a grounded center tap; rectifier filament winding; heater winding with its center tap on V6 and V7's cathodes. No part number on the sheet.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "L", pins: ["SH"], label: "Shield" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["F1", "F2"], label: "5Y3 fil." }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GSH", 520, 1960),
  gnd("GCT", 650, 1870, 270),
  c("block", "HT", 830, 1990, 0, "V1-V7 heaters", "Heaters of V1 to V7. The winding's center tap sits at V6 and V7's cathode voltage, about 17V above ground, to keep hum down.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  nl("NKb", 670, 2050, 90, "V6-V7 K"),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V8", 770, 1800, 180, "5Y3GT", "Full-wave rectifier. The sheet doesn't number its pins."),
  jn("JF1", 870, 1870),
  jn("JN1", 940, 1870),
  gnd("GC24", 940, 1980),
  jn("JN2", 1120, 1870),
  gnd("GC25", 1120, 1980),
  jn("JN3", 1300, 1870),
  gnd("GC26", 1300, 1980),
  jn("JN4", 1480, 1870),
  gnd("GC27", 1480, 1980),
  nl("NB1s", 940, 1850, 270, "B+1", "+325V"),
  c("ecap", "C24", 940, 1930, 90, "20µF", "First filter (reservoir) cap; it also feeds the output transformer."),
  c("resistor", "R39", 1030, 1870, 0, "2.2K", "Dropping resistor to the output tubes' screens.", { rating: "5W" }),
  nl("NB2s", 1120, 1850, 270, "B+2", "+290V"),
  c("ecap", "C25", 1120, 1930, 90, "20µF", "Screen supply filter cap."),
  c("resistor", "R40", 1210, 1870, 0, "4.7K", "Dropping resistor to the next supply.", { rating: "1W" }),
  nl("NB3s", 1300, 1850, 270, "B+3", "+235V"),
  c("ecap", "C26", 1300, 1930, 90, "20µF", "Filter cap for the phase inverter, reverb driver and tremolo supply."),
  c("resistor", "R41", 1390, 1870, 0, "6.8K", "Dropping resistor to the preamp supply."),
  nl("NB4s", 1480, 1850, 270, "B+4", "+220V"),
  c("ecap", "C27", 1480, 1930, 90, "20µF", "Preamp supply filter cap."),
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
  // Channel 1
  ...run("J1.T", "JJ1", "JJ2", "R2", "JG1", "V1a.G"),
  ...run("J1.SW", "GJ1s"),
  ...run("J1.S", "GJ1"),
  ...run("JJ1", "R1", "GR1"),
  ...run("JJ2", [210, 340], "J2.SW"),
  ...run("J2.T", "R3", [360, 360], "JG1"),
  ...run("J2.S", "GJ2"),
  ...run("V1a.K", "R4", "GR4"),
  ...run("V1a.P", [480, 130], "JP1", "C1", [720, 130], "VR1.cw"),
  ...run("NB4a", "R5", "JP1"),
  ...run("VR1.ccw", "GVR1"),
  ...run("VR1.w", "R6", "JMX", "V3a.G"),
  ...run("JMX", "R7", [880, 540], [1250, 540], [1250, 720], "VR4.w"),
  // Mixer and tone
  ...run("V3a.K", "JKS", "R8", "GR8"),
  ...run("V3a.P", [1000, 130], "R9", "JX", "C2", "JT1", "JT2", "V4b.G"),
  ...run("NB4b", "R10", "JX", "V4a.P"),
  ...run("V4a.K", [1160, 500], [1070, 500], [1070, 270], "JKS"),
  ...run("JT1", "VR2.cw"),
  ...run("VR2.ccw", "GVR2"),
  ...run("JT2", "C3", [1400, 230], "VR2.w"),
  ...run("V4b.K", "JK4", "R11", "GR11"),
  ...run("JK4", "C4", "J5.T"),
  ...run("J5.S", "GJ5"),
  ...run("V4b.P", [1520, 60], "JP4", "C5", [1820, 60], "JG5", "V5a.G"),
  ...run("NB3a", "R12", "JP4"),
  // Phase inverter
  ...run("JG5", "R13", [1820, 270], "JCT"),
  ...run("V5a.K", "R14", "JCT", "R15", "GR15"),
  ...run("V5a.P", [1930, 60], "JP5", "C6", "JG6", "V6.G1"),
  ...run("NB3b", "R16", "JP5"),
  ...run("JCT", [2000, 270], [2000, 360], "C7", "JG7", "V7.G1"),
  // Output stage
  ...run("JG6", "R17", "JM1", "R18", "JG7"),
  ...run("JM1", "JM2", "JM3", "GK"),
  ...run("JM2", [2240, 160], "~C8", "JKa"),
  ...run("JM3", "R19", "JKb"),
  ...run("V6.K", "JKa", "JKb", "V7.K"),
  ...run("JKa", "NKa"),
  ...run("V6.G2", [2510, 50], "JSC", [2510, 370], "V7.G2"),
  ...run("JSC", "NB2a"),
  ...run("V6.P", [2400, -10], [2700, -10], [2700, 190], "T2.P1"),
  ...run("V7.P", [2400, 430], [2700, 430], [2700, 230], "T2.P2"),
  ...run("NB1a", "T2.CT"),
  ...run("T2.S1", [2850, 200], [2850, 190], "SPK.+"),
  ...run("T2.S2", [2850, 220], [2850, 230], "JSP", "SPK.-"),
  ...run("JSP", "GSP"),
  // Channel 2
  ...run("J3.T", "JJ3", "JJ4", "R21", "JG2", "V1b.G"),
  ...run("J3.SW", "GJ3s"),
  ...run("J3.S", "GJ3"),
  ...run("JJ3", "R20", "GR20"),
  ...run("JJ4", [210, 860], "J4.SW"),
  ...run("J4.T", "R22", [360, 880], "JG2"),
  ...run("J4.S", "GJ4"),
  ...run("V1b.K", "JK2", "R23", "GR23"),
  ...run("JK2", "JK2b", "C9", "GC9"),
  ...run("JK2b", [710, 800], "V2a.K"),
  ...run("V2a.P", "NB3c"),
  ...run("V1b.P", [480, 650], "JP2", "C10", "JL0", "C11", "JL1", "C12", "JL2", "C13", "JL3", "C14", [1210, 650], "VR4.cw"),
  ...run("NB4c", "R24", "JP2"),
  ...run("JL0", "R25", "GR25"),
  ...run("JL1", "R26", "GR26"),
  ...run("JL2", "VR3.cw"),
  ...run("VR3.ccw", "GVR3"),
  ...run("JL3", "R27", "GR27"),
  ...run("VR4.ccw", "GVR4"),
  // Reverb
  ...run("VR3.w", [930, 710], [930, 1100], "V3b.G"),
  ...run("V3b.K", "R28", "GR28"),
  ...run("V3b.P", [1010, 1030], "JP3", "C15", [1230, 1030], "JG8", "V5b.G"),
  ...run("NB4d", "R29", "JP3"),
  ...run("JG8", "R30", "GR30"),
  ...run("V5b.K", "R31", "GR31"),
  ...run("V5b.P", [1340, 1030], "T3.P"),
  ...run("T3.B", "NB3d"),
  ...run("T3.S1", "RV.in1"),
  ...run("T3.S2", "RV.in2"),
  ...run("RV.outG", [1730, 1050], "GRV"),
  ...run("RV.out", "JR1", "JR2", "JR3", [1990, 900], [1300, 900], [1300, 430], "V4a.G"),
  ...run("JR1", "FS1", "GFS1"),
  ...run("JR2", "R32", "GR32"),
  ...run("JR3", "C16", "GC16"),
  // Tremolo
  ...run("V2a.G", [620, 880], "VR5.w"),
  ...run("VR5.ccw", "GVR5"),
  ...run("VR5.cw", [640, 1410], "R33", "JD", "C18", "JPo", "C20", "JA", "C21", "JB", "C22", "JC", [1590, 1410], [1590, 1700], [890, 1700], [890, 1500], "V2b.G"),
  ...run("JD", "C17", "GC17"),
  ...run("NB3e", "R34", "JPo", "V2b.P"),
  ...run("V2b.K", "JK5", "R35", "GR35"),
  ...run("JK5", [1050, 1560], "C19", "GC19"),
  ...run("JA", "R36", "VR6.w"),
  ...run("VR6.cw", [1290, 1540], "FS2", "GFS2"),
  ...run("JB", "R37", "GR37"),
  ...run("JC", "R38", "GR38"),
  // Mains and power transformer
  ...run("AC.L", [150, 1890], [150, 1820], "F1", "JPa", [460, 1820], [460, 1890], "T1.P1"),
  ...run("AC.N", [150, 1910], [150, 1990], "SW1", "JPb", [460, 1990], [460, 1910], "T1.P2"),
  ...run("SW2.A", [400, 1890], "JPa"),
  ...run("SW2.B", [400, 1910], "JPb"),
  ...run("GC23", "C23", "SW2.C"),
  ...run("T1.SH", "GSH"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.H1", [720, 1970], [720, 1980], "HT.a"),
  ...run("T1.H2", [720, 2010], [720, 2000], "HT.b"),
  ...run("T1.HCT", [670, 1990], "NKb"),
  // Rectifier and filter string
  ...run("T1.HV1", [750, 1850], "V8.P2"),
  ...run("T1.HV2", [790, 1890], "V8.P1"),
  ...run("T1.F1", [850, 1920], [850, 1760], "V8.F1"),
  ...run("T1.F2", [870, 1940], "JF1", [870, 1740], [760, 1740], "V8.F2"),
  ...run("JF1", "JN1", "R39", "JN2", "R40", "JN3", "R41", "JN4"),
  ...run("NB1s", "JN1", "C24", "GC24"),
  ...run("NB2s", "JN2", "C25", "GC25"),
  ...run("NB3s", "JN3", "C26", "GC26"),
  ...run("NB4s", "JN4", "C27", "GC27"),
];

const schematic: Schematic = {
  title: "Gibson GA-25RVT Hawk",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1640, y: 1840, width: 520, text: "The sheet names only Tone, Depth, Freq., Reverb and Tremolo (the switches), and Mon. The other control names, and B+1 to B+4, are ours." },
    { id: "a2", x: 1640, y: 1920, width: 520, text: "The sheet gives no pin numbers for V6, V7 and V8. A 6V6GT's are 3 plate, 4 screen, 5 grid and 8 cathode." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-25rvt-hawk",
  name: "GA-25RVT Hawk",
  maker: "Gibson",
  family: "Hawk",
  code: "GA-25RVT",
  years: "1963",
  era: "60s GA series",
  summary:
    "A two-channel combo with two cathode-biased 6V6GTs and a 5Y3GT rectifier. Channel 2 runs through a five-step bass-cut ladder that also feeds the transformer-driven reverb, and has the tremolo: a cathode follower that moves the input tube's bias. Both channels share one tone control. A Monitor jack gives a preamp-level copy of the signal.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a small scan of a hand-drawn schematic titled only \"GA-25RVT, Oct. 1963\"; Hawk comes from the file name, and a parts seller has added its address. The sheet numbers only the tubes: all other part numbers are ours. Three values are written over and need checking first: R24 (220K, could be 270K), R29 (470K) and R23 (2.2K). Also check the B+1 and plate voltages (325V could be 335V) and V1b's plate (115V). The Reverb and Tremolo switches are probably on a foot pedal, but the sheet doesn't say so. The caps carry no voltage ratings. Output power and the speaker are not on the sheet. There is no layout, only a tube placement sketch.",
  sources: [{ file: "Amps1/Gibson/GA/GA-25rvt Hawk.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] }],
  specs: {
    power: "≈ 14W (not on the sheet)",
    preamp: "4 × 6EU7, 1 × 12AU7A",
    powerTubes: "2 × 6V6GT (push-pull, cathode biased)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Channel 1: Volume. Channel 2: Volume, Reverb. Shared: Tone. Tremolo: Depth, Frequency",
    speaker: "1 speaker (size and impedance not on the sheet)",
    difficulty: 4,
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
    tremolo: "cathode",
    deathCap: true,
    extraSteps: [
      {
        title: "Heater center tap",
        body: "This amp's heater center tap goes to the cathodes of V6 and V7, not to ground. That holds the heaters about 17V above ground, which keeps hum down. Don't ground the heater winding anywhere else.",
      },
    ],
    finalNotes: "There is no negative feedback loop in this amp.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 250,
    sharedCathodeResistor: true,
    typicalCathode: "17V",
    typicalPlate: "325V",
  }),
  mods: [
    {
      title: "Grounded cord, no death cap",
      body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and leave out C23 and its switch. This is a safety upgrade, not a tone mod: do it on every build.",
      patch: { removeParts: ["C23", "GC23", "SW2"] },
    },
    {
      title: "Fuller low end into the phase inverter",
      body: "C5 is only .005µF, which trims the lows of both channels. A .022µF cap in its place lets more of them through.",
      patch: { changeParts: [{ id: "C5", set: { value: ".022µF" } }] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 3,
    noval: 5,
    knobs: 6,
    reverbTank: true,
    footswitch: true,
    extra: [
      { item: "Input jack, switched", qty: 4 },
      { item: "Monitor jack", qty: 1 },
      { item: "Reverb driver transformer", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
