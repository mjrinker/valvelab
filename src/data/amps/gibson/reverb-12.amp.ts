/**
 * Gibson Reverb 12: transcribed from the one-page schematic Amps1/Gibson/Guitar/Reverb 12.pdf.
 *
 * Reference designators are the sheet's (pots are numbered as resistors). Jacks, switches and the
 * AC parts have no numbers on it: those are ours.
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
const halfA = { pinNums: { P: "1", G: "2", K: "3" } };
const halfB = { pinNums: { P: "6", G: "7", K: "8" } };
const power = { pinNums: { P: "7", G1: "2", G2: "9", K: "3" } };
const bplus = (id: string, x: number, y: number) => nl(id, x, y, 270, "B+3");

const parts: Part[] = [
  /* ---- Inputs and first stage ---- */
  c("jacksw", "J1", 70, 200, 0, "Instr. 1", "Instrument input. Its switch grounds the tip with no plug."),
  gnd("GJ1s", 130, 180, 270),
  gnd("GJ1", 100, 250),
  jn("JI1", 170, 200),
  c("resistor", "R2", 170, 260, 90, "1M", "Input grid leak."),
  gnd("GR2", 170, 310),
  c("resistor", "R1", 260, 200, 0, "68K", "Mixing resistor of the first instrument input."),
  c("jacksw", "J2", 70, 380, 0, "Instr. 2", "Instrument input. Its switch grounds the tip with no plug."),
  gnd("GJ2s", 130, 360, 270),
  gnd("GJ2", 100, 430),
  c("resistor", "R3", 260, 380, 0, "68K", "Mixing resistor of the second instrument input."),
  c("jacksw", "J3", 70, 540, 0, "Tape", "Tape or phono input, a phono socket. Its contacts are read as grounding the input with no plug."),
  gnd("GJ3s", 130, 520, 270),
  gnd("GJ3", 100, 590),
  c("resistor", "R4", 260, 540, 0, "68K", "Mixing resistor of the tape and phono input."),
  jn("JG1", 340, 200),
  jn("JG1b", 340, 380),
  c("triode", "V1a", 460, 200, 0, "12AX7", "Input stage.", halfA),
  jn("JK1", 460, 260),
  c("resistor", "R6", 460, 310, 90, "2.2K", "V1A cathode resistor."),
  gnd("GR6", 460, 360),
  c("ecap", "C22", 530, 310, 90, "10µF", "V1A cathode bypass.", { rating: "6V" }),
  gnd("GC22", 530, 360),
  jn("JP1", 460, 130),
  c("resistor", "R5", 460, 70, 90, "470K", "V1A plate load."),
  bplus("NBa", 460, 20),
  c("capacitor", "C1", 540, 130, 0, ".01µF", "Coupling cap from V1A to the tone controls."),

  /* ---- Tone controls and loudness ---- */
  jn("JT1", 760, 130),
  c("resistor", "R7", 760, 190, 90, "220K", "Feeds the bass control."),
  jn("JBt", 760, 240),
  c("pot", "R9", 760, 310, 90, "2M", "Bass control."),
  jn("JBb", 760, 370),
  c("resistor", "R11", 760, 430, 90, "22K", "Sets how far the bass control can cut."),
  gnd("GR11", 760, 480),
  c("capacitor", "C2", 690, 240, 0, ".022µF", "Bass control cap, at its full end."),
  jn("JX", 630, 370),
  c("capacitor", "C3", 690, 370, 0, ".01µF", "Bass control cap, at its cut end."),
  c("resistor", "R10", 630, 430, 90, "220K", "Joins the two bass caps to ground."),
  gnd("GR10", 630, 480),
  c("resistor", "R8", 860, 310, 0, "150K", "Keeps the bass and treble controls apart."),
  jn("JW", 940, 310),
  jn("JT2", 1040, 130),
  c("capacitor", "C4", 1040, 190, 90, "500pF", "Treble cap: feeds the highs to the treble control. The sheet prints just \"500\"."),
  c("pot", "R12", 1040, 310, 270, "2M", "Treble control.", flip),
  c("capacitor", "C5", 1040, 400, 90, ".0047µF", "Treble control cap to ground: cuts the highs."),
  gnd("GC5", 1040, 450),
  c("pot", "R41", 1190, 60, 180, "500K", "Loudness control: the volume.", { ...flip, panel: "Loudness" }),
  gnd("GR41", 1260, 60, 270),
  c("resistor", "R13", 1190, 180, 90, "470K", "Dry signal mixing resistor."),

  /* ---- Second stage and reverb mix ---- */
  jn("JG2", 1190, 270),
  c("resistor", "R14", 1190, 340, 90, "1M", "Reverb mixing resistor."),
  c("pot", "R15", 1190, 430, 90, "2M", "Reverb control: sets how much reverb is mixed in. As the sheet draws it, the signal comes in at the wiper.", { panel: "Reverb" }),
  gnd("GR15", 1190, 480),
  c("triode", "V2a", 1350, 270, 0, "12AX7", "Second stage: mixes the dry signal and the reverb.", halfA),
  jn("JK2", 1350, 330),
  c("resistor", "R43", 1350, 390, 90, "1.5K", "V2A cathode resistor. Its number is written over on the sheet."),
  c("ecap", "C23", 1430, 390, 90, "20µF", "V2A cathode bypass. Partly covered on the sheet.", { rating: "6V" }),
  jn("JY", 1350, 450),
  jn("JY2", 1430, 450),
  c("resistor", "R42", 1350, 510, 90, "150", "Feedback goes into the cathode circuit across this resistor."),
  gnd("GR42", 1350, 560),
  c("ecap", "C24", 1430, 510, 90, "2µF", "Takes the highs of the feedback to ground. Partly covered on the sheet: 2 as read, possibly 20."),
  gnd("GC24", 1430, 560),
  jn("JP2", 1350, 190),
  c("resistor", "R17", 1350, 130, 90, "100K", "V2A plate load."),
  bplus("NBb", 1350, 80),
  jn("JRw", 1260, 620),
  c("resistor", "R16", 1190, 680, 90, "47K", "Loads the reverb signal at the control's wiper."),
  gnd("GR16", 1190, 730),
  c("switch", "FS1", 1340, 680, 90, "Reverb off", "Reverb half of the foot switch: closed, it grounds the reverb signal.", { panel: "" }),
  gnd("GFS1", 1340, 730),
  c("capacitor", "C10", 1260, 710, 90, ".0047µF", "Coupling cap from the reverb amplifier. Its small value cuts the lows."),

  /* ---- Phase inverter ---- */
  c("capacitor", "C6", 1440, 190, 0, ".0047µF", "Coupling cap to the phase inverter."),
  jn("JG3", 1530, 270),
  c("resistor", "R19", 1530, 340, 90, "470K", "Phase inverter grid leak."),
  c("triode", "V2b", 1650, 270, 0, "12AX7", "Split-load phase inverter: equal 150K loads at plate and cathode.", halfB),
  c("resistor", "R20", 1650, 350, 90, "3.3K", "V2B bias resistor."),
  jn("JCT", 1650, 400),
  c("resistor", "R21", 1650, 450, 90, "150K", "V2B cathode load."),
  gnd("GR21", 1650, 500),
  jn("JP3", 1650, 190),
  c("resistor", "R18", 1650, 130, 90, "150K", "V2B plate load."),
  bplus("NBc", 1650, 80),
  c("capacitor", "C7", 1750, 190, 0, ".01µF", "Coupling cap to V4."),
  c("capacitor", "C8", 1750, 400, 0, ".01µF", "Coupling cap to V5."),

  /* ---- Output stage ---- */
  jn("JG4", 1850, 190),
  c("resistor", "R22", 1850, 260, 90, "220K", "V4 grid leak. It returns through the tremolo depth control."),
  jn("JTm", 1850, 330),
  c("resistor", "R23", 1850, 400, 90, "220K", "V5 grid leak. It returns through the tremolo depth control."),
  jn("JG5", 1850, 480),
  c("resistor", "R24", 1930, 190, 0, "1K", "V4 grid stopper."),
  c("resistor", "R26", 1930, 480, 0, "1K", "V5 grid stopper."),
  c("pentode", "V4", 2070, 190, 0, "6BQ5", "Push-pull output tube (EL84), cathode biased. The tremolo swings its grid bias.", power),
  c("pentode", "V5", 2070, 480, 180, "6BQ5", "Push-pull output tube (EL84), cathode biased. The tremolo swings its grid bias.", { ...flip, ...power }),
  nl("NB2a", 2140, 180, 0, "B+2"),
  nl("NB2b", 2140, 490, 0, "B+2"),
  jn("JK4", 2070, 290),
  c("resistor", "R25", 2000, 360, 90, "150", "Cathode bias resistor shared by V4 and V5.", { rating: "2W" }),
  gnd("GR25", 2000, 410),
  c("ecap", "C9", 2140, 360, 90, "100µF", "V4 and V5 cathode bypass.", { rating: "25V" }),
  gnd("GC9", 2140, 410),
  c("xfmr", "T3", 2410, 340, 0, "Output", "Push-pull output transformer. No part number or impedances on the sheet.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  nl("NB1a", 2310, 340, 180, "B+1"),
  jn("JS1", 2500, 330),
  jn("JS2", 2560, 350),
  gnd("GS2", 2560, 380),
  c("jacksw", "J4", 2660, 240, 0, "", "Extension speaker jack. A plug in it switches the amp's own speaker off.", flip),
  c("speaker", "SPK", 2830, 340, 0, "Int. speaker", "The amp's own speaker, on push-on terminals. The sheet gives no size or impedance; the name suggests a 12-inch."),
  c("resistor", "R45", 1590, 610, 0, "8.2K", "Negative feedback resistor. Its first digit is smudged: it could be 6.2K."),
  c("capacitor", "C25", 1710, 610, 0, ".047µF", "In series with the feedback, which then works less on the lowest notes."),

  /* ---- Reverb ---- */
  c("resistor", "R44", 1110, 780, 90, "150K", "Feeds the reverb from the first stage, ahead of the tone controls."),
  jn("JR31", 1110, 960),
  c("resistor", "R31", 1110, 1020, 90, "1M", "V3A grid leak. The sheet's word \"Reverberation\" points at it like a control's name, but it is drawn with no wiper."),
  gnd("GR31", 1110, 1070),
  c("triode", "V3a", 1240, 960, 0, "12AX7", "Reverb driver.", halfB),
  jn("JK3", 1240, 1020),
  c("resistor", "R30", 1240, 1070, 90, "470", "V3A cathode resistor."),
  gnd("GR30", 1240, 1120),
  c("capacitor", "C15", 1310, 1070, 90, ".1µF", "Small V3A cathode bypass: gives the highs more gain than the lows."),
  gnd("GC15", 1310, 1120),
  c("xfmr", "T2", 1410, 880, 0, "Reverb", "Reverb driver transformer. No part number on the sheet.", { windings: [{ side: "L", pins: ["B", "P"], label: "Pri." }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  bplus("NBd", 1330, 850),
  jn("JT2s", 1490, 890),
  gnd("GT2", 1490, 920),
  c("block", "RV", 1610, 880, 0, "Spring unit", "Reverb spring unit. Its output comes back through a 3-pin connector: pin 2 is the signal, pin 3 ground, pin 1 not used.", { ref: "RV1", blockPins: [{ name: "in1", side: "L", label: "in" }, { name: "in2", side: "L", label: "in" }, { name: "out", side: "R", label: "2" }, { name: "outG", side: "R", label: "3" }] }),
  gnd("GRV", 1720, 920),
  jn("JRa", 1790, 870),
  c("resistor", "R29", 1790, 930, 90, "220K", "V3B grid leak. Its number is smudged on the sheet."),
  gnd("GR29", 1790, 980),
  jn("JRb", 1870, 870),
  c("capacitor", "C16", 1870, 930, 90, ".001µF", "Trims the highs of the reverb."),
  gnd("GC16", 1870, 980),
  c("triode", "V3b", 1990, 870, 0, "12AX7", "Reverb recovery amplifier.", halfA),
  jn("JK3b", 1990, 930),
  c("resistor", "R28", 1990, 980, 90, "4.7K", "V3B cathode resistor."),
  gnd("GR28", 1990, 1030),
  c("ecap", "C17", 2060, 980, 90, "10µF", "V3B cathode bypass.", { rating: "25V" }),
  gnd("GC17", 2060, 1030),
  jn("JP3b", 1990, 790),
  c("resistor", "R27", 2090, 730, 90, "220K", "V3B plate load."),
  bplus("NBe", 2090, 680),

  /* ---- Tremolo ---- */
  c("triode", "V1b", 620, 960, 0, "12AX7", "Tremolo oscillator (phase shift). Its cathode is grounded.", halfB),
  gnd("GV1b", 620, 1020),
  jn("JPt", 620, 850),
  c("resistor", "R38", 620, 790, 90, "150K", "V1B plate load."),
  bplus("NBf", 620, 740),
  c("capacitor", "C13", 480, 850, 0, ".022µF", "First cap of the phase-shift network."),
  jn("JA", 150, 960),
  c("resistor", "R34", 150, 1020, 90, "150K", "Phase-shift resistor."),
  gnd("GR34", 150, 1070),
  c("capacitor", "C14", 230, 960, 0, ".022µF", "Second cap of the phase-shift network."),
  jn("JB", 310, 960),
  c("resistor", "R35", 310, 1020, 90, "150K", "Sets the fastest tremolo speed, in series with R36."),
  c("pot", "R36", 310, 1110, 90, "1M", "Tremolo frequency control, wired as a variable resistor with one end left open.", { panel: "Tremolo freq." }),
  c("switch", "FS2", 380, 1180, 90, "Tremolo on", "Tremolo half of the foot switch: closed, the oscillator runs.", { panel: "" }),
  gnd("GFS2", 380, 1230),
  c("capacitor", "C11", 400, 960, 0, ".01µF", "Third cap of the phase-shift network."),
  jn("JC", 490, 960),
  c("resistor", "R37", 490, 1020, 90, "4.7M", "V1B grid leak and last phase-shift resistor."),
  gnd("GR37", 490, 1070),
  c("capacitor", "C12", 720, 850, 0, ".047µF", "Coupling cap from the tremolo oscillator."),
  c("resistor", "R32", 820, 850, 0, "1M", "In series with the tremolo signal."),
  c("pot", "R33", 920, 920, 90, "250K", "Tremolo depth control: sets how much the tremolo swings the output tubes' bias.", { panel: "Tremolo depth" }),
  gnd("GR33", 920, 970),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 90, 1420, 0, "AC plug", "Original 2-prong AC cord. The sheet prints no line voltage. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("switch", "SW1", 270, 1500, 0, "On-off", "Power switch."),
  jn("JO1", 380, 1340),
  jn("JO2", 380, 1500),
  c("block", "OUT", 390, 1420, 0, "Outlet", "AC outlet on the back for another device, ahead of the fuse. Leave it out of a build.", { blockPins: [{ name: "a", side: "T", label: "" }, { name: "b", side: "B", label: "" }] }),
  c("fuse", "F1", 490, 1500, 0, "1A Slo-Blo", "Mains fuse."),
  jn("JC21", 490, 1340),
  c("capacitor", "C21", 490, 1280, 90, ".022µF", "Line-to-chassis death cap. It can put mains voltage on the chassis: leave it out of a modern build with a grounded cord.", { rating: "600V" }),
  gnd("GC21", 490, 1230, 180),
  jn("JL1", 590, 1340),
  jn("JL2", 590, 1500),
  c("lamp", "PL1", 590, 1420, 90, "Neon", "Neon pilot light across the transformer's primary. The sheet shows no series resistor for it."),
  c("xfmr", "T1", 790, 1420, 0, "Power", "Power transformer: primary; HV secondary with grounded center tap; 6.3V heater winding with one side grounded. No part number or HV on the sheet.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "6.3V" }] }),
  gnd("GCT", 870, 1390, 270),

  /* ---- Rectifier, filters and heaters ---- */
  c("diode", "D1", 950, 1370, 0, "SA1045", "Rectifier."),
  c("diode", "D2", 950, 1440, 0, "SA1045", "Rectifier."),
  jn("JD", 1030, 1370),
  jn("JN1", 1110, 1370),
  nl("NB1s", 1110, 1340, 270, "B+1"),
  c("ecap", "C18", 1110, 1430, 90, "40µF", "First filter cap; it also feeds the output transformer.", { rating: "450V" }),
  gnd("GC18", 1110, 1480),
  c("resistor", "R39", 1220, 1370, 0, "1000", "Dropping resistor to the output tubes' screens."),
  jn("JN2", 1330, 1370),
  nl("NB2s", 1330, 1340, 270, "B+2"),
  c("ecap", "C19", 1330, 1430, 90, "20µF", "Screen supply filter cap.", { rating: "450V" }),
  gnd("GC19", 1330, 1480),
  c("resistor", "R40", 1440, 1370, 0, "10K", "Dropping resistor to the supply for V1 to V3."),
  jn("JN3", 1550, 1370),
  bplus("NB3s", 1550, 1340),
  c("ecap", "C20", 1550, 1430, 90, "20µF", "Filter cap for V1 to V3's supply.", { rating: "450V" }),
  gnd("GC20", 1550, 1480),
  c("block", "HT", 1060, 1570, 0, "V1–V5 heaters", "Heaters of V1 to V5: 6.3V AC, with one side grounded.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  jn("JH", 920, 1580),
  gnd("GH", 920, 1600),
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
  ...run("J1.T", "JI1", "R1", "JG1", "V1a.G"),
  ...run("J1.SW", "GJ1s"),
  ...run("J1.S", "GJ1"),
  ...run("JI1", "R2", "GR2"),
  ...run("J2.T", "R3", "JG1b", "JG1"),
  ...run("J2.SW", "GJ2s"),
  ...run("J2.S", "GJ2"),
  ...run("J3.T", "R4", [340, 540], "JG1b"),
  ...run("J3.SW", "GJ3s"),
  ...run("J3.S", "GJ3"),
  ...run("V1a.K", "JK1", "R6", "GR6"),
  ...run("JK1", [530, 260], "C22", "GC22"),
  ...run("NBa", "R5", "JP1", "V1a.P"),
  ...run("JP1", "C1", "JT1", "JT2"),
  // Tone controls and loudness
  ...run("JT1", "R7", "JBt", "R9.cw"),
  ...run("R9.ccw", "JBb", "R11", "GR11"),
  ...run("JBt", "~C2", [630, 240], "JX", "R10", "GR10"),
  ...run("JX", "C3", "JBb"),
  ...run("R9.w", "R8", "JW", "R12.w"),
  ...run("JT2", "C4", "R12.cw"),
  ...run("R12.ccw", "C5", "GC5"),
  ...run("JW", [940, 60], "R41.cw"),
  ...run("R41.ccw", "GR41"),
  ...run("R41.w", "R13", "JG2", "V2a.G"),
  // Second stage and reverb mix
  ...run("JG2", "R14", "R15.cw"),
  ...run("R15.ccw", "GR15"),
  ...run("R15.w", [1260, 430], "JRw", "C10"),
  ...run("JRw", [1190, 620], "R16", "GR16"),
  ...run("JRw", [1340, 620], "FS1", "GFS1"),
  ...run("V2a.K", "JK2", "R43", "JY", "R42", "GR42"),
  ...run("JK2", [1430, 330], "C23", "JY2", "C24", "GC24"),
  ...run("JY", "JY2", [1500, 450], [1500, 610], "R45", "C25", [2500, 610], "JS1"),
  ...run("NBb", "R17", "JP2", "V2a.P"),
  // Phase inverter
  ...run("JP2", "C6", [1530, 190], "JG3", "V2b.G"),
  ...run("JG3", "R19", [1530, 400], "JCT"),
  ...run("V2b.K", "R20", "JCT", "R21", "GR21"),
  ...run("NBc", "R18", "JP3", "V2b.P"),
  ...run("JP3", "C7", "JG4", "R24", "V4.G1"),
  ...run("JCT", "C8", [1790, 400], [1790, 480], "JG5", "R26", "V5.G1"),
  // Output stage
  ...run("JG4", "R22", "JTm", "R23", "JG5"),
  ...run("V4.K", "JK4", "V5.K"),
  ...run("JK4", [2000, 290], "R25", "GR25"),
  ...run("JK4", [2140, 290], "C9", "GC9"),
  ...run("V4.G2", "NB2a"),
  ...run("V5.G2", "NB2b"),
  ...run("V4.P", [2070, 100], [2320, 100], [2320, 320], "T3.P1"),
  ...run("V5.P", [2070, 560], [2320, 560], [2320, 360], "T3.P2"),
  ...run("NB1a", "T3.CT"),
  ...run("T3.S1", "JS1", [2500, 240], "J4.T"),
  ...run("T3.S2", "JS2", "GS2"),
  ...run("JS2", [2560, 260], "J4.S"),
  ...run("J4.SW", [2600, 220], [2600, 170], [2760, 170], [2760, 320], "SPK.+"),
  ...run("JS2", [2740, 350], [2740, 360], "SPK.-"),
  // Reverb
  ...run("JT2", [1110, 130], "R44", "JR31", "V3a.G"),
  ...run("JR31", "R31", "GR31"),
  ...run("V3a.K", "JK3", "R30", "GR30"),
  ...run("JK3", [1310, 1020], "C15", "GC15"),
  ...run("V3a.P", [1240, 890], "T2.P"),
  ...run("NBd", [1330, 870], "T2.B"),
  ...run("T2.S1", "RV.in1"),
  ...run("T2.S2", "JT2s", "RV.in2"),
  ...run("JT2s", "GT2"),
  ...run("RV.out", "JRa", "JRb", "V3b.G"),
  ...run("RV.outG", [1720, 890], "GRV"),
  ...run("JRa", "R29", "GR29"),
  ...run("JRb", "C16", "GC16"),
  ...run("V3b.K", "JK3b", "R28", "GR28"),
  ...run("JK3b", [2060, 930], "C17", "GC17"),
  ...run("C10.2", [1260, 790], "JP3b", "V3b.P"),
  ...run("NBe", "R27", [2090, 790], "JP3b"),
  // Tremolo
  ...run("NBf", "R38", "JPt", "V1b.P"),
  ...run("V1b.K", "GV1b"),
  ...run("JPt", "~C13", [150, 850], "JA", "C14", "JB", "C11", "JC", "V1b.G"),
  ...run("JA", "R34", "GR34"),
  ...run("JB", "R35", "R36.cw"),
  ...run("R36.w", [380, 1110], "FS2", "GFS2"),
  ...run("JC", "R37", "GR37"),
  ...run("JPt", "C12", "R32", [920, 850], "R33.cw"),
  ...run("R33.ccw", "GR33"),
  ...run("R33.w", [1050, 920], [1050, 640], [1820, 640], [1820, 330], "JTm"),
  // Mains and power transformer
  ...run("AC.L", [180, 1410], [180, 1340], "JO1", "JC21", "JL1", [680, 1340], [680, 1410], "T1.P1"),
  ...run("AC.N", [180, 1430], [180, 1500], "SW1", "JO2", "F1", "JL2", [680, 1500], [680, 1430], "T1.P2"),
  ...run("JO1", "OUT.a"),
  ...run("JO2", "OUT.b"),
  ...run("JC21", "~C21", "GC21"),
  ...run("JL1", "PL1", "JL2"),
  ...run("T1.HVCT", "GCT"),
  // Rectifier, filters and heaters
  ...run("T1.HV1", "D1", "JD"),
  ...run("T1.HV2", [890, 1410], [890, 1440], "D2", [1030, 1440], "JD"),
  ...run("JD", "JN1", "R39", "JN2", "R40", "JN3"),
  ...run("NB1s", "JN1", "C18", "GC18"),
  ...run("NB2s", "JN2", "C19", "GC19"),
  ...run("NB3s", "JN3", "C20", "GC20"),
  ...run("T1.H1", [870, 1440], [870, 1560], "HT.a"),
  ...run("T1.H2", [850, 1460], [850, 1580], "JH", "HT.b"),
  ...run("JH", "GH"),
];

const schematic: Schematic = {
  title: "Gibson Reverb 12",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1720, y: 1330, width: 560, text: "The foot pedal plugs into a 4-pin socket. Its tremolo switch turns the tremolo on by grounding R36; its reverb switch turns the reverb off by grounding the wiper of R15. They are drawn here where they act." },
    { id: "a2", x: 1720, y: 1430, width: 560, text: "Heaters (pins not on the sheet): 12AX7 pins 4 and 5 together, and 9; 6BQ5 pins 4 and 5." },
    { id: "a3", x: 1720, y: 1500, width: 560, text: "The sheet prints no voltages. The supply names B+1 to B+3 are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-reverb-12",
  name: "Reverb 12",
  maker: "Gibson",
  family: "Reverb 12",
  code: "Reverb 12",
  years: "1960s",
  era: "60s",
  summary:
    "A single-channel reverb and tremolo amp with a pair of cathode-biased 6BQ5s (EL84s), three 12AX7s and solid-state rectifiers. Two instrument inputs and a tape or phono input share one set of bass, treble and loudness controls. The reverb is taken off ahead of the tone controls, the tremolo swings the output tubes' bias, and the feedback from the speaker goes back to the second stage.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a small but mostly clear scan of a one-page schematic titled \"Gibson Reverb 12\", with no date: the years are ours. Check first the parts around V2A's cathode, which are drawn on top of each other: C24 (2µF as read, could be 20), C23 (20µF 6V) and R43 (1.5K); then R45 (8.2K, could be 6.2K) and R31, a plain 1M resistor as drawn, although the word \"Reverberation\" points at it as if it were a control. R15, called \"Reverb\", is drawn with the signal coming in at its wiper, and is entered that way. The line from R8 to the loudness control crosses C1's output with no clear dot and is read as not joined. The tape socket's contacts are read as grounding the input with no plug. The sheet prints no voltages, line voltage, transformer part numbers, pot tapers or speaker details. There is no wiring layout, only a tube location chart.",
  sources: [{ file: "Amps1/Gibson/Guitar/Reverb 12.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 14W (not on the sheet)",
    preamp: "3 × 12AX7",
    powerTubes: "2 × 6BQ5/EL84 (push-pull, cathode biased)",
    rectifier: "Solid state",
    bias: "cathode",
    controls: "Loudness, Bass, Treble, Reverb, Tremolo Freq., Tremolo Depth. Power switch, two-button foot pedal",
    speaker: "1 × 12\" (from the name; not on the sheet)",
    difficulty: 4,
    buildHours: "25–40",
    approxCost: "$500–850",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "6BQ5",
    powerTubeCount: 2,
    board: "tagstrip",
    reverb: true,
    tremolo: "bias",
    deathCap: true,
    extraSteps: [
      {
        title: "Tremolo and grid returns",
        body: "The output tubes' grid leaks R22 and R23 return to ground only through the depth control R33. Check that joint before power-up: if it is open, both grids float.",
      },
      {
        title: "Extension speaker jack",
        body: "J4's switch carries the signal to the amp's own speaker, so a plug in it silences that speaker. Use a switched jack with good contacts, and never leave a plug in it with no speaker on the other end.",
      },
    ],
    finalNotes: "The tremolo only runs with the foot pedal plugged in and switched on, because the pedal grounds its speed control.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "EL84",
    tubeCount: 2,
    platePin: "7",
    cathodePin: "3",
    cathodeResistor: 150,
    sharedCathodeResistor: true,
  }),
  mods: [
    {
      title: "Grounded cord, no death cap",
      body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and leave out C21 and the AC outlet. This is a safety upgrade, not a tone mod: do it on every build.",
      patch: { removeParts: ["C21", "GC21", "OUT"] },
    },
    {
      title: "Tremolo without the pedal",
      body: "Ground the tremolo frequency control's wiper inside the amp instead of through the foot pedal. The oscillator then always runs, and you turn the tremolo off with the Depth control.",
      patch: {
        removeParts: ["FS2"],
        addWires: [{ id: "mod-trem-w1", a: "R36.w", b: "GFS2.g", via: [[380, 1110]] }],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    noval: 5,
    knobs: 6,
    reverbTank: true,
    footswitch: true,
    extra: [
      { item: "Input jacks, switched", qty: 2 },
      { item: "Phono socket (tape input)", qty: 1 },
      { item: "Extension speaker jack, switched", qty: 1 },
      { item: "Reverb driver transformer", qty: 1 },
      { item: "4-pin foot pedal socket and plug", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
