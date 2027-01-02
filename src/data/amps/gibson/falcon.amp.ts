/**
 * Gibson Falcon (late version, 12AX7s and 6BQ5As): transcribed from the one-page schematic
 * Amps1/Gibson/Guitar/Falcon.pdf.
 *
 * Tube, pot, transformer, diode and transistor numbers are the sheet's. It doesn't number the
 * resistors, capacitors, jacks or switches: those numbers are ours.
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
const halfA = (v: Record<string, string>) => ({ pinNums: { P: "1", G: "2", K: "3" }, voltages: v });
const halfB = (v: Record<string, string>) => ({ pinNums: { P: "6", G: "7", K: "8" }, voltages: v });
const power = { pinNums: { P: "7", G1: "2", G2: "9", K: "3" }, voltages: { P: "+290V", K: "+9.5V" } };
const bplus = (id: string, x: number, y: number) => nl(id, x, y, 270, "B+3", "+245V");

const parts: Part[] = [
  /* ---- Channel 2 ---- */
  c("jacksw", "J1", 70, 200, 0, "Ch2 #1", "Channel 2, input 1. Its switch grounds the tip with no plug."),
  gnd("GJ1s", 130, 180, 270),
  gnd("GJ1", 100, 250),
  c("resistor", "R1", 190, 200, 0, "47K", "Input 1 mixing resistor."),
  c("jack", "J2", 70, 340, 0, "Ch2 #2", "Channel 2, input 2."),
  gnd("GJ2", 100, 390),
  c("resistor", "R2", 190, 340, 0, "47K", "Input 2 mixing resistor."),
  jn("JG1", 270, 200),
  c("triode", "V1a", 390, 200, 0, "12AX7", "Channel 2 input stage.", halfA({ P: "+132V", K: "+.90V" })),
  c("resistor", "R3", 390, 290, 90, "820", "V1a cathode resistor, not bypassed."),
  gnd("GR3", 390, 340),
  jn("JP1", 390, 130),
  c("resistor", "R4", 390, 70, 90, "100K", "V1a plate load."),
  bplus("NBa", 390, 20),
  c("capacitor", "C1", 460, 130, 0, ".01µF", "Coupling cap from V1a."),
  jn("JT1", 540, 130),
  c("capacitor", "C2", 540, 190, 90, ".0022µF", "Treble cap: takes highs to ground through VR1."),
  c("pot", "VR1", 540, 270, 90, "1M", "Treble control of channel 2, wired as a variable resistor.", { mirror: true, panel: "Treble 2" }),
  jn("JT1g", 540, 320),
  gnd("GVR1", 540, 330),
  jn("JB1", 680, 130),
  c("capacitor", "C3", 680, 190, 90, "330pF", "Lets the highs past the bass control."),
  c("pot", "VR2", 820, 200, 270, "5M", "Bass control of channel 2, wired as a variable resistor: turned down, only C3 passes the signal, which cuts the lows.", { mirror: true, panel: "Bass 2" }),
  jn("JN1", 740, 260),
  jn("JN2", 820, 260),
  c("pot", "VR3", 820, 320, 90, "1M", "Volume control of channel 2.", { panel: "Volume 2" }),
  gnd("GVR3", 820, 370),
  c("resistor", "R5", 920, 320, 0, "1M", "Channel 2 mixing resistor."),

  /* ---- Channel 1 ---- */
  c("jacksw", "J3", 70, 760, 0, "Ch1 #1", "Channel 1, input 1. Its switch grounds the tip with no plug."),
  gnd("GJ3s", 130, 740, 270),
  gnd("GJ3", 100, 810),
  c("resistor", "R6", 190, 760, 0, "47K", "Input 1 mixing resistor."),
  c("jack", "J4", 70, 960, 0, "Ch1 #2", "Channel 1, input 2."),
  gnd("GJ4", 100, 1010),
  c("resistor", "R7", 190, 960, 0, "47K", "Input 2 mixing resistor."),
  jn("JG2", 270, 760),
  c("triode", "V1b", 390, 760, 0, "12AX7", "Channel 1 input stage. The tremolo works at its grid, and the reverb is fed from this channel only.", halfB({ P: "+130V", K: "+.75V" })),
  c("resistor", "R8", 390, 850, 90, "820", "V1b cathode resistor, not bypassed."),
  gnd("GR8", 390, 900),
  jn("JP2", 390, 690),
  c("resistor", "R9", 390, 630, 90, "100K", "V1b plate load."),
  bplus("NBb", 390, 580),
  c("capacitor", "C4", 460, 690, 0, ".01µF", "Coupling cap from V1b."),
  jn("JT2", 540, 690),
  c("capacitor", "C5", 540, 750, 90, ".0022µF", "Treble cap: takes highs to ground through VR4."),
  c("pot", "VR4", 540, 830, 90, "1M", "Treble control of channel 1, wired as a variable resistor.", { mirror: true, panel: "Treble 1" }),
  jn("JT2g", 540, 880),
  gnd("GVR4", 540, 890),
  jn("JB2", 680, 690),
  c("capacitor", "C6", 680, 750, 90, "330pF", "Lets the highs past the bass control."),
  c("pot", "VR5", 820, 760, 270, "5M", "Bass control of channel 1, wired as a variable resistor: turned down, only C6 passes the signal, which cuts the lows.", { mirror: true, panel: "Bass 1" }),
  jn("JN3", 740, 820),
  jn("JN4", 820, 820),
  c("pot", "VR6", 820, 880, 90, "1M", "Volume control of channel 1. It also feeds the reverb.", { panel: "Volume 1" }),
  gnd("GVR6", 820, 930),
  jn("JV6", 1000, 880),
  c("resistor", "R10", 1000, 640, 90, "1M", "Channel 1 mixing resistor."),

  /* ---- Mixer ---- */
  jn("JM", 1000, 470),
  jn("JF1", 1060, 470),
  c("resistor", "R11", 1120, 470, 0, "220K", "Bridged-T network: with R12, C7 and C8 it dips the mids."),
  jn("JF2", 1190, 470),
  c("resistor", "R12", 1260, 470, 0, "220K", "Bridged-T network."),
  jn("JF3", 1320, 470),
  c("capacitor", "C7", 1190, 390, 0, "500pF", "Bridged-T network: passes the highs."),
  c("capacitor", "C8", 1190, 530, 90, ".0047µF", "Bridged-T network: takes the mids to ground."),
  gnd("GC8", 1190, 580),
  jn("JR1", 1390, 470),
  c("resistor", "R13", 1390, 530, 90, "470K", "V2a grid leak."),
  gnd("GR13", 1390, 580),
  jn("JR2", 1480, 470),
  c("resistor", "R14", 1480, 560, 90, "470K", "Reverb mixing resistor."),
  c("triode", "V2a", 1600, 470, 0, "12AX7", "Mixer: joins both channels and the reverb.", halfA({ P: "+130V", K: "+1.5V" })),
  c("resistor", "R15", 1600, 560, 90, "1K", "V2a cathode resistor, not bypassed."),
  gnd("GR15", 1600, 610),
  jn("JP3", 1600, 400),
  c("resistor", "R16", 1600, 340, 90, "100K", "V2a plate load."),
  bplus("NBc", 1600, 290),
  c("capacitor", "C9", 1680, 400, 0, ".0022µF", "Coupling cap to V2b. Its small value keeps some of the bass out."),

  /* ---- Voltage amp ---- */
  jn("JG3", 1760, 400),
  c("resistor", "R17", 1760, 460, 90, "220K", "V2b grid leak."),
  gnd("GR17", 1760, 510),
  c("triode", "V2b", 1880, 400, 0, "12AX7", "Voltage amplifier, with negative feedback from the speaker at its cathode.", halfB({ P: "+195V", K: "+1.90V" })),
  c("resistor", "R18", 1880, 490, 90, "4.7K", "V2b cathode resistor."),
  jn("JFB", 1880, 550),
  c("resistor", "R19", 1880, 610, 90, "470", "Lower half of the feedback divider."),
  gnd("GR19", 1880, 660),
  jn("JP4", 1880, 330),
  c("resistor", "R20", 1880, 270, 90, "100K", "V2b plate load."),
  bplus("NBd", 1880, 220),
  c("capacitor", "C10", 1960, 330, 0, ".01µF", "Coupling cap to the phase inverter."),

  /* ---- Phase inverter ---- */
  jn("JG4", 2040, 330),
  c("resistor", "R21", 2040, 400, 90, "470K", "Phase inverter grid leak."),
  c("triode", "V3a", 2150, 330, 0, "12AX7", "Split-load phase inverter: equal 150K loads at plate and cathode.", halfA({ P: "+180V", K: "+60V" })),
  c("resistor", "R22", 2150, 410, 90, "3.3K", "V3a bias resistor."),
  jn("JCT", 2150, 460),
  c("resistor", "R23", 2150, 510, 90, "150K", "V3a cathode load."),
  gnd("GR23", 2150, 560),
  jn("JP5", 2150, 250),
  c("resistor", "R24", 2150, 190, 90, "150K", "V3a plate load."),
  bplus("NBe", 2150, 140),
  c("capacitor", "C11", 2240, 250, 0, ".01µF", "Coupling cap to V5."),
  c("capacitor", "C12", 2230, 460, 0, ".01µF", "Coupling cap to V6."),

  /* ---- Output stage ---- */
  jn("JG5", 2340, 250),
  c("resistor", "R25", 2340, 320, 90, "220K", "V5 grid leak."),
  jn("JGC", 2340, 400),
  gnd("GGC", 2310, 400, 90),
  c("resistor", "R26", 2340, 510, 90, "220K", "V6 grid leak."),
  jn("JG6", 2340, 620),
  c("pentode", "V5", 2500, 250, 0, "6BQ5A", "Push-pull output tube, cathode biased. The 6BQ5A is an EL84.", power),
  c("pentode", "V6", 2500, 620, 180, "6BQ5A", "Push-pull output tube, cathode biased. The 6BQ5A is an EL84.", { ...flip, ...power }),
  nl("NB2a", 2570, 240, 0, "B+2", "+290V"),
  nl("NB2b", 2570, 630, 0, "B+2", "+290V"),
  jn("JK1", 2500, 340),
  c("resistor", "R27", 2430, 420, 90, "180", "Cathode bias resistor shared by V5 and V6. Its middle digit is smudged: 180 as read.", { rating: "2W" }),
  gnd("GR27", 2430, 470),
  c("ecap", "C13", 2570, 420, 90, "100µF", "V5 and V6 cathode bypass."),
  gnd("GC13", 2570, 470),
  c("xfmr", "T3", 2850, 440, 0, "Output", "Push-pull output transformer. No part number on the sheet, which refers to a parts list that isn't in the file.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  nl("NB1a", 2780, 440, 180, "B+1", "+310V"),
  jn("JSP", 2980, 420),
  gnd("GT3", 2930, 480),
  c("speaker", "SPK", 3090, 440, 0, "12\" 8Ω", "12-inch, 8Ω speaker."),
  gnd("GSP", 3060, 480),
  c("resistor", "R28", 2300, 820, 0, "15K", "Negative feedback resistor, from the speaker."),

  /* ---- Reverb ---- */
  jn("JDr", 1000, 1060),
  c("resistor", "R29", 1000, 1120, 90, "470K", "V4a grid leak."),
  gnd("GR29", 1000, 1170),
  c("triode", "V4a", 1120, 1060, 0, "12AX7", "Reverb driver. It follows channel 1's volume control.", halfA({ P: "+245V", K: "+2.25V" })),
  jn("JK2", 1120, 1120),
  c("resistor", "R30", 1120, 1170, 90, "2.2K", "V4a cathode resistor."),
  gnd("GR30", 1120, 1220),
  c("ecap", "C14", 1200, 1170, 90, "1µF", "V4a cathode bypass: small, so the lowest notes drive the springs less."),
  gnd("GC14", 1200, 1220),
  c("xfmr", "T2", 1260, 970, 0, "Reverb", "Reverb driver transformer. No part number on the sheet.", { windings: [{ side: "L", pins: ["B", "P"], label: "Pri." }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  bplus("NBf", 1170, 930),
  gnd("GT2", 1340, 1010),
  c("block", "RV", 1470, 970, 0, "Spring unit", "Reverb spring unit, on two plugs.", { ref: "RV1", blockPins: [{ name: "in", side: "L", label: "in" }, { name: "out", side: "R", label: "out" }] }),
  c("capacitor", "C15", 1600, 970, 0, ".15µF", "Coupling cap from the springs."),
  jn("JE1", 1670, 970),
  c("resistor", "R31", 1670, 1030, 90, "5.6K", "V4b grid leak. Slightly smudged on the sheet."),
  gnd("GR31", 1670, 1080),
  jn("JE2", 1760, 970),
  c("switch", "FS1", 1760, 1040, 90, "Reverb", "Reverb foot switch, on pins 4 and 3 of the plug P&S1. Closed, it grounds the reverb signal. The sheet marks the open position \"On\".", { panel: "" }),
  gnd("GFS1", 1760, 1090),
  c("triode", "V4b", 1880, 970, 0, "12AX7", "Reverb recovery amplifier.", halfB({ P: "+130V", K: "+.5V" })),
  c("resistor", "R32", 1880, 1060, 90, "470", "V4b cathode resistor, not bypassed."),
  gnd("GR32", 1880, 1110),
  jn("JP6", 1880, 900),
  c("resistor", "R33", 1880, 840, 90, "100K", "V4b plate load."),
  bplus("NBg", 1880, 790),
  c("capacitor", "C16", 1760, 900, 0, ".01µF", "Coupling cap from the reverb amplifier."),
  jn("JV9", 1590, 770),
  c("capacitor", "C17", 1590, 830, 90, ".0047µF", "Trims the highs of the reverb."),
  gnd("GC17", 1590, 880),
  c("pot", "VR9", 1480, 770, 90, "500K", "Reverb volume control. As the sheet draws it, the signal comes in at the wiper.", { panel: "Reverb" }),
  gnd("GVR9", 1480, 820),

  /* ---- Tremolo ---- */
  jn("JG2b", 270, 960),
  c("resistor", "R34", 420, 960, 0, "15K", "Limits the deepest tremolo."),
  jn("JV7", 560, 990),
  c("pot", "VR7", 560, 1050, 90, "1M", "Tremolo depth control, wired as a variable resistor: the less resistance, the more signal Q1 takes to ground.", { mirror: true, panel: "Depth" }),
  c("block", "Q1", 570, 1390, 0, "NPN", "Tremolo driver transistor: takes more or less of channel 1's signal to ground as V3b oscillates. The sheet gives no type number.", { blockPins: [{ name: "B", side: "L", label: "B" }, { name: "C", side: "T", label: "C" }, { name: "E", side: "B", label: "E" }] }),
  gnd("GQ1", 560, 1450),
  c("triode", "V3b", 330, 1300, 0, "12AX7", "Tremolo oscillator (phase shift). Its plate voltage is measured while oscillating.", halfB({ P: "+157V", K: "+.5V" })),
  jn("JP7", 330, 1200),
  c("resistor", "R35", 330, 1140, 90, "150K", "V3b plate load."),
  bplus("NBh", 330, 1090),
  c("capacitor", "C18", 210, 1200, 0, ".033µF", "First cap of the phase-shift network."),
  jn("JA", 90, 1200),
  c("resistor", "R36", 10, 1260, 90, "68K", "Sets the fastest tremolo speed, in series with VR8."),
  c("pot", "VR8", 10, 1350, 90, "500K", "Tremolo speed control, wired as a variable resistor.", { panel: "Speed" }),
  jn("JV8", 10, 1400),
  gnd("GVR8", 10, 1410),
  c("capacitor", "C19", 90, 1250, 90, ".022µF", "Second cap of the phase-shift network."),
  jn("JB", 90, 1300),
  c("resistor", "R37", 90, 1360, 90, "510K", "Phase-shift resistor, 5%."),
  gnd("GR37", 90, 1410),
  c("capacitor", "C20", 160, 1300, 0, ".022µF", "Third cap of the phase-shift network."),
  jn("JC", 220, 1300),
  c("resistor", "R38", 220, 1360, 90, "1.5M", "V3b grid leak and last phase-shift resistor."),
  gnd("GR38", 220, 1410),
  jn("JK3", 330, 1390),
  c("resistor", "R39", 330, 1450, 90, "330", "V3b cathode resistor. The voltage across it drives Q1."),
  gnd("GR39", 330, 1500),
  jn("JQ", 450, 1390),
  c("resistor", "R40", 450, 1320, 90, "470K", "Gives Q1's base a little steady current, so that it is near turning on."),
  bplus("NBi", 450, 1270),
  c("switch", "FS2", 450, 1460, 90, "Tremolo", "Tremolo foot switch, on pins 2 and 1 of the plug P&S1. Closed, it grounds Q1's base and the tremolo stops. The sheet marks the open position \"On\".", { panel: "" }),
  gnd("GFS2", 450, 1510),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 90, 1680, 0, "AC plug", "Original 2-prong AC cord. The sheet prints no line voltage. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("fuse", "F1", 240, 1760, 0, "1A Slo-Blo", "Mains fuse."),
  jn("JDC", 320, 1760),
  c("capacitor", "C21", 320, 1830, 90, ".047µF", "Line-to-chassis death cap. It can put mains voltage on the chassis: leave it out of a modern build with a grounded cord."),
  gnd("GC21", 320, 1880),
  c("switch", "SW1", 400, 1760, 0, "On-off", "Power switch."),
  jn("JL1", 480, 1600),
  jn("JL2", 480, 1760),
  c("lamp", "PL1", 480, 1680, 90, "Neon", "Pilot light across the transformer's primary, drawn as a neon lamp. The sheet shows no series resistor for it."),
  c("xfmr", "T1", 680, 1680, 0, "Power", "Power transformer: primary; HV secondary with grounded center tap; 6V heater winding. No part number on the sheet.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "6V" }] }),
  gnd("GCT", 770, 1650, 270),

  /* ---- Rectifier, filters and heaters ---- */
  c("diode", "D1", 850, 1630, 0, "SA-1005", "Half of the Semtech SA-1005 dual rectifier. Its number is smudged: it could be SA-3005."),
  c("diode", "D2", 850, 1690, 0, "SA-1005", "Half of the Semtech SA-1005 dual rectifier. Its number is smudged: it could be SA-3005."),
  jn("JD", 930, 1630),
  jn("JN1s", 1010, 1630),
  nl("NB1s", 1010, 1600, 270, "B+1", "+310V"),
  c("ecap", "C22", 1010, 1690, 90, "40µF", "First filter cap; it also feeds the output transformer."),
  gnd("GC22", 1010, 1740),
  c("resistor", "R41", 1110, 1630, 0, "1K", "Dropping resistor to the output tubes' screens.", { rating: "2W" }),
  jn("JN2s", 1210, 1630),
  nl("NB2s", 1210, 1600, 270, "B+2", "+290V"),
  c("ecap", "C23", 1210, 1690, 90, "20µF", "Screen supply filter cap."),
  gnd("GC23", 1210, 1740),
  c("resistor", "R42", 1310, 1630, 0, "10K", "Dropping resistor to the supply for V1 to V4."),
  jn("JN3s", 1410, 1630),
  bplus("NB3s", 1410, 1600),
  c("ecap", "C24", 1410, 1690, 90, "20µF", "Filter cap for V1 to V4's supply."),
  gnd("GC24", 1410, 1740),
  jn("JHa", 860, 1800),
  jn("JHb", 790, 1820),
  c("resistor", "R43", 790, 1870, 90, "100", "With R44, balances the heater winding to ground to keep hum down."),
  gnd("GR43", 790, 1920),
  c("resistor", "R44", 860, 1870, 90, "100", "With R43, balances the heater winding to ground to keep hum down."),
  gnd("GR44", 860, 1920),
  c("block", "HT", 1020, 1810, 0, "V1–V6 heaters", "Heaters of V1 to V6. V1 to V4 use pins 4 and 5 together, and 9; V5 and V6 use pins 4 and 5.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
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
  // Channel 2
  ...run("J1.T", "R1", "JG1", "V1a.G"),
  ...run("J1.SW", "GJ1s"),
  ...run("J1.S", "GJ1"),
  ...run("J2.T", "R2", [270, 340], "JG1"),
  ...run("J2.S", "GJ2"),
  ...run("V1a.K", "R3", "GR3"),
  ...run("NBa", "R4", "JP1", "V1a.P"),
  ...run("JP1", "C1", "JT1", "JB1", [820, 130], "VR2.cw"),
  ...run("JT1", "C2", "VR1.ccw"),
  ...run("VR1.cw", "JT1g", "GVR1"),
  ...run("VR1.w", [580, 270], [580, 320], "JT1g"),
  ...run("JB1", "C3", [680, 260], "JN1", "JN2"),
  ...run("VR2.w", [740, 200], "JN1"),
  ...run("VR2.ccw", "JN2", "VR3.cw"),
  ...run("VR3.ccw", "GVR3"),
  ...run("VR3.w", "R5", [1000, 320], "JM"),
  // Channel 1
  ...run("J3.T", "R6", "JG2", "V1b.G"),
  ...run("J3.SW", "GJ3s"),
  ...run("J3.S", "GJ3"),
  ...run("J4.T", "R7", "JG2b", "JG2"),
  ...run("J4.S", "GJ4"),
  ...run("V1b.K", "R8", "GR8"),
  ...run("NBb", "R9", "JP2", "V1b.P"),
  ...run("JP2", "C4", "JT2", "JB2", [820, 690], "VR5.cw"),
  ...run("JT2", "C5", "VR4.ccw"),
  ...run("VR4.cw", "JT2g", "GVR4"),
  ...run("VR4.w", [580, 830], [580, 880], "JT2g"),
  ...run("JB2", "C6", [680, 820], "JN3", "JN4"),
  ...run("VR5.w", [740, 760], "JN3"),
  ...run("VR5.ccw", "JN4", "VR6.cw"),
  ...run("VR6.ccw", "GVR6"),
  ...run("VR6.w", "JV6", "~R10", "JM"),
  // Mixer
  ...run("JM", "JF1", "R11", "JF2", "R12", "JF3", "JR1", "JR2", "V2a.G"),
  ...run("JF1", [1060, 390], "C7", [1320, 390], "JF3"),
  ...run("JF2", "C8", "GC8"),
  ...run("JR1", "R13", "GR13"),
  ...run("JR2", "R14", "VR9.cw"),
  ...run("V2a.K", "R15", "GR15"),
  ...run("NBc", "R16", "JP3", "V2a.P"),
  ...run("JP3", "C9", "JG3", "V2b.G"),
  // Voltage amp
  ...run("JG3", "R17", "GR17"),
  ...run("V2b.K", "R18", "JFB", "R19", "GR19"),
  ...run("NBd", "R20", "JP4", "V2b.P"),
  ...run("JP4", "C10", "JG4", "V3a.G"),
  // Phase inverter
  ...run("JG4", "R21", [2040, 460], "JCT"),
  ...run("V3a.K", "R22", "JCT", "R23", "GR23"),
  ...run("NBe", "R24", "JP5", "V3a.P"),
  ...run("JP5", "C11", "JG5", "V5.G1"),
  ...run("JCT", "C12", [2280, 460], [2280, 620], "JG6", "V6.G1"),
  // Output stage
  ...run("JG5", "R25", "JGC", "R26", "JG6"),
  ...run("JGC", "GGC"),
  ...run("V5.K", "JK1", "V6.K"),
  ...run("JK1", [2430, 340], "R27", "GR27"),
  ...run("JK1", [2570, 340], "C13", "GC13"),
  ...run("V5.G2", "NB2a"),
  ...run("V6.G2", "NB2b"),
  ...run("V5.P", [2500, 150], [2790, 150], [2790, 420], "T3.P1"),
  ...run("V6.P", [2500, 710], [2790, 710], [2790, 460], "T3.P2"),
  ...run("NB1a", "T3.CT"),
  ...run("T3.S1", [2930, 430], [2930, 420], "JSP", "SPK.+"),
  ...run("T3.S2", [2930, 450], "GT3"),
  ...run("SPK.-", "GSP"),
  ...run("JSP", [2980, 820], "R28.2"),
  ...run("R28.1", [1960, 820], [1960, 550], "JFB"),
  // Reverb
  ...run("JV6", "JDr", "V4a.G"),
  ...run("JDr", "R29", "GR29"),
  ...run("V4a.K", "JK2", "R30", "GR30"),
  ...run("JK2", [1200, 1120], "C14", "GC14"),
  ...run("V4a.P", [1120, 980], "T2.P"),
  ...run("NBf", [1170, 960], "T2.B"),
  ...run("T2.S1", [1360, 960], [1360, 970], "RV.in"),
  ...run("T2.S2", [1340, 980], "GT2"),
  ...run("RV.out", "C15", "JE1", "JE2", "V4b.G"),
  ...run("JE1", "R31", "GR31"),
  ...run("JE2", "FS1", "GFS1"),
  ...run("V4b.K", "R32", "GR32"),
  ...run("NBg", "R33", "JP6", "V4b.P"),
  ...run("JP6", "~C16", [1690, 900], [1690, 770], "JV9", "VR9.w"),
  ...run("JV9", "C17", "GC17"),
  ...run("VR9.ccw", "GVR9"),
  // Tremolo
  ...run("JG2b", "R34", [560, 960], "JV7", "VR7.ccw"),
  ...run("VR7.w", [600, 1050], [600, 990], "JV7"),
  ...run("VR7.cw", "Q1.C"),
  ...run("Q1.E", "GQ1"),
  ...run("NBh", "R35", "JP7", "V3b.P"),
  ...run("JP7", "~C18", "JA", [10, 1200], "R36", "VR8.cw"),
  ...run("VR8.ccw", "JV8", "GVR8"),
  ...run("VR8.w", [50, 1350], [50, 1400], "JV8"),
  ...run("JA", "C19", "JB", "C20", "JC", "V3b.G"),
  ...run("JB", "R37", "GR37"),
  ...run("JC", "R38", "GR38"),
  ...run("V3b.K", "JK3", "R39", "GR39"),
  ...run("JK3", "JQ", "Q1.B"),
  ...run("NBi", "R40", "JQ", "FS2", "GFS2"),
  // Mains and power transformer
  ...run("AC.L", [180, 1670], [180, 1600], "JL1", [560, 1600], [560, 1670], "T1.P1"),
  ...run("AC.N", [180, 1690], [180, 1760], "F1", "JDC", "SW1", "JL2", [560, 1760], [560, 1690], "T1.P2"),
  ...run("JDC", "C21", "GC21"),
  ...run("JL1", "PL1", "JL2"),
  ...run("T1.HVCT", "GCT"),
  // Rectifier, filters and heaters
  ...run("T1.HV1", "D1", "JD"),
  ...run("T1.HV2", [790, 1670], [790, 1690], "D2", [930, 1690], "JD"),
  ...run("JD", "JN1s", "R41", "JN2s", "R42", "JN3s"),
  ...run("NB1s", "JN1s", "C22", "GC22"),
  ...run("NB2s", "JN2s", "C23", "GC23"),
  ...run("NB3s", "JN3s", "C24", "GC24"),
  ...run("T1.H1", [760, 1700], [760, 1800], "JHa", "HT.a"),
  ...run("T1.H2", [740, 1720], [740, 1820], "JHb", "HT.b"),
  ...run("JHa", "R44", "GR44"),
  ...run("JHb", "R43", "GR43"),
];

const schematic: Schematic = {
  title: "Gibson Falcon",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1620, y: 1560, width: 560, text: "Voltages are from the sheet's chart: DC to ground, measured with a Simpson 260 meter. Resistors are ½W, 10%, unless marked." },
    { id: "a2", x: 1620, y: 1640, width: 560, text: "The two foot switches connect through a 4-pin plug, P&S1: pins 1 and 2 are the tremolo, pins 3 and 4 the reverb. Both effects are on with the switches open." },
    { id: "a3", x: 1620, y: 1720, width: 560, text: "The supply names B+1 to B+3 are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-falcon",
  name: "Falcon",
  maker: "Gibson",
  family: "Falcon",
  code: "Falcon",
  years: "Late 1960s",
  era: "60s",
  summary:
    "A later Falcon than the GA-19RVT, with a different circuit: two channels with their own bass, treble and volume, four 12AX7s, a pair of cathode-biased 6BQ5As (EL84s) and a 12-inch speaker. Reverb and tremolo work on channel 1 only, and a transistor does the tremolo by shunting the signal at the input tube's grid. It has solid-state rectifiers and some negative feedback.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a small, heavily inked scan of a one-page schematic titled \"Gibson Falcon\", with no model number or date: the years are ours. Many digits are filled in. Check first: the output tubes' cathode resistor R27 (180Ω 2W as read, could be 100), which the chart's 9.5V suits; V5 and V6's plate voltage (290V as read); R31 (5.6K); the speed pot VR8 (500K); and the Semtech rectifier's number (SA-1005 or SA-3005). Other voltages in the chart may be a few volts off. Q1's type isn't on the sheet, nor are transformer part numbers: it refers to a parts list that isn't in the file. VR9 is drawn with the signal coming in at its wiper, and is entered that way. The output tubes are marked \"6BQ5A\". There is no wiring layout, only a sketch of where the tubes and transformers sit.",
  sources: [{ file: "Amps1/Gibson/Guitar/Falcon.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 14W (not on the sheet)",
    preamp: "4 × 12AX7, one transistor (tremolo)",
    powerTubes: "2 × 6BQ5A/EL84 (push-pull, cathode biased)",
    rectifier: "Solid state",
    bias: "cathode",
    controls: "Each channel: Volume, Bass, Treble. Reverb, tremolo Depth and Speed. Power switch, two foot switches",
    speaker: "1 × 12\", 8Ω",
    difficulty: 4,
    buildHours: "30–45",
    approxCost: "$550–900",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "6BQ5",
    powerTubeCount: 2,
    board: "tagstrip",
    reverb: true,
    tremolo: "other",
    deathCap: true,
    extraSteps: [
      {
        title: "Choose the tremolo transistor",
        body: "The sheet doesn't give Q1's type. It only has to be a small silicon NPN that stands the signal at V1b's grid; a 2N3904 is a sensible start. Check its base, collector and emitter leads against its data sheet.",
      },
    ],
    finalNotes: "Both foot switches turn their effect off when closed, so with no foot switch plugged in the tremolo and the reverb are on: turn Depth and Reverb down to stop them.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "EL84",
    tubeCount: 2,
    platePin: "7",
    cathodePin: "3",
    cathodeResistor: 180,
    sharedCathodeResistor: true,
    typicalCathode: "9.5V",
    typicalPlate: "290V",
  }),
  mods: [
    {
      title: "Grounded cord, no death cap",
      body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and leave out C21. This is a safety upgrade, not a tone mod: do it on every build.",
      patch: { removeParts: ["C21", "GC21"] },
    },
    {
      title: "Fuller mids",
      body: "The bridged-T network ahead of the mixer tube scoops the mids of both channels. Lifting C8 from ground takes most of that scoop out.",
      patch: { removeParts: ["C8", "GC8"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    noval: 6,
    knobs: 9,
    reverbTank: true,
    footswitch: true,
    extra: [
      { item: "Input jacks (two of them switched)", qty: 4 },
      { item: "Reverb driver transformer", qty: 1 },
      { item: "4-pin foot switch plug and socket", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
