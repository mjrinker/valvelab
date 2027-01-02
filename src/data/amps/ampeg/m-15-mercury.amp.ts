/**
 * Ampeg Mercury M-15: transcribed from the one-page redraw Amps2/Ampeg/J/M-15 Mercury [6L6].pdf (Joe Piazza, 5/7/97).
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
  /* ---- Instrument channel ---- */
  c("jack", "J1", 60, 60, 0, "Inst. 1", "Instrument input jack 1."),
  c("resistor", "R1", 170, 60, 0, "47K", "Input resistor for instrument jack 1."),
  c("jack", "J2", 60, 200, 0, "Inst. 2", "Instrument input jack 2."),
  c("resistor", "R2", 170, 200, 0, "47K", "Input resistor for instrument jack 2."),
  c("resistor", "R3", 310, 290, 90, "1M", "V1A grid-leak resistor."),
  c("triode", "V1A", 430, 200, 0, "6SL7", "Instrument channel gain stage.", { pinNums: { P: "2", G: "1", K: "3" } }),
  c("resistor", "R8", 430, 70, 90, "270K", "V1A plate load."),
  c("capacitor", "C2", 500, 130, 0, ".02µF", "Coupling cap to the instrument channel's controls."),
  c("pot", "VR1", 660, 130, 180, "1M", "Volume control, instrument channel.", { mirror: true }),
  c("capacitor", "C3", 660, 250, 90, ".002µF", "Treble side of the tone control: lets the highs around the volume control."),
  c("pot", "VR2", 660, 330, 270, "500K", "Tone control, instrument channel: turns from C3, which adds highs, to C4, which cuts them.", { mirror: true }),
  c("capacitor", "C4", 660, 410, 90, ".01µF", "Bass side of the tone control: takes the highs to ground."),
  c("resistor", "R10", 750, 200, 0, "270K", "Instrument channel mixing resistor."),

  /* ---- Accordion channel ---- */
  c("jacksw", "J3", 60, 560, 0, "", "Accordion input jack 1. With no plug in, its switch joins the two channels' inputs, so an instrument plays through both.", { panel: "" }),
  c("jack", "J4", 60, 700, 0, "Acc. 2", "Accordion input jack 2."),
  c("resistor", "R4", 190, 560, 0, "47K", "Input resistor for accordion jack 1."),
  c("resistor", "R5", 190, 700, 0, "47K", "Input resistor for accordion jack 2."),
  c("resistor", "R6", 310, 790, 90, "5.6M", "V1B grid-leak resistor."),
  c("triode", "V1B", 430, 700, 0, "6SL7", "Accordion channel gain stage.", { pinNums: { P: "5", G: "4", K: "6" } }),
  c("resistor", "R7", 430, 820, 90, "2.2K", "Cathode bias resistor shared by V1A and V1B."),
  c("ecap", "C1", 500, 820, 90, "100µF", "Cathode bypass cap for V1A and V1B."),
  c("resistor", "R9", 430, 570, 90, "270K", "V1B plate load."),
  c("capacitor", "C5", 500, 630, 0, ".1µF", "Coupling cap to the accordion channel's controls."),
  c("pot", "VR3", 660, 630, 180, "1M", "Volume control, accordion channel.", { mirror: true }),
  c("capacitor", "C6", 660, 750, 90, ".02µF", "Upper side of the tone control: lets the mids and highs around the volume control."),
  c("pot", "VR4", 660, 830, 270, "500K", "Tone control, accordion channel: turns from C6, which adds mids and highs, to C7, which cuts them.", { mirror: true }),
  c("capacitor", "C7", 660, 910, 90, ".02µF", "Lower side of the tone control: takes the mids and highs to ground."),
  c("resistor", "R11", 750, 700, 0, "270K", "Accordion channel mixing resistor."),

  /* ---- Phase inverter ---- */
  c("triode", "V3A", 1080, 200, 0, "6SL7", "First half of the phase inverter, also amplifying the signal.", { pinNums: { P: "2", G: "1", K: "3" } }),
  c("resistor", "R12", 1080, 70, 90, "120K", "V3A plate load.", { rating: "1W" }),
  c("resistor", "R13", 1080, 310, 90, "240", "The feedback from the speaker adds to the signal across this resistor."),
  c("triode", "V3B", 1080, 440, 180, "6SL7", "Second half of the phase inverter: makes the upside-down copy of the signal for V5.", { mirror: true, pinNums: { P: "5", G: "4", K: "6" } }),
  c("resistor", "R14", 990, 360, 0, "1K", "Cathode bias resistor shared by V3A and V3B."),
  c("ecap", "C8", 990, 300, 180, "100µF", "Cathode bypass cap for the phase inverter.", { rating: "6V" }),
  c("capacitor", "C9", 940, 520, 90, "300pF", "Cuts the highest frequencies at V3B's grid."),
  c("resistor", "R15", 1000, 520, 90, "470K", "V3B grid-leak resistor."),
  c("resistor", "R16", 1080, 580, 90, "120K", "V3B plate load.", { rating: "1W" }),
  c("capacitor", "C10", 1160, 700, 0, ".02µF", "Carries the difference between the two outputs to V3B's grid, which keeps them equal."),
  c("resistor", "R17", 1220, 230, 90, "470K", "With R18, compares the phase inverter's two outputs."),
  c("resistor", "R18", 1220, 410, 90, "510K", "With R17, compares the phase inverter's two outputs."),
  c("capacitor", "C11", 1320, 130, 0, ".02µF", "Coupling cap to V4."),
  c("capacitor", "C12", 1320, 520, 0, ".02µF", "Coupling cap to V5."),

  /* ---- Power stage ---- */
  c("resistor", "R19", 1400, 230, 90, "270K", "V4 grid-leak resistor."),
  c("resistor", "R20", 1400, 410, 90, "270K", "V5 grid-leak resistor."),
  c("resistor", "R21", 1480, 130, 0, "1K", "V4 grid stopper."),
  c("resistor", "R22", 1480, 520, 0, "1K", "V5 grid stopper."),
  c("resistor", "R23", 1520, 320, 0, "250", "Cathode bias resistor shared by V4 and V5.", { rating: "10W" }),
  c("ecap", "C13", 1520, 260, 180, "25µF", "Cathode bypass cap for V4 and V5.", { rating: "25V" }),
  c("pentode", "V4", 1610, 130, 0, "6L6", "One of two push-pull power tubes, cathode biased.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  c("pentode", "V5", 1610, 520, 180, "6L6", "One of two push-pull power tubes, cathode biased.", { mirror: true, pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  c("xfmr", "T2", 1940, 320, 0, "Output", "Output transformer, for an 8Ω speaker. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "8Ω" }] }),
  c("resistor", "R24", 2020, 180, 90, "5K-10K", "Negative feedback resistor. The sheet gives a range, 5-10K, not one value."),
  c("speaker", "SP1", 2120, 330, 0, "8Ω", "Speaker, 8Ω."),

  /* ---- Tremolo ---- */
  c("triode", "V2A", 540, 1270, 0, "6SL7", "Tremolo oscillator.", { pinNums: { P: "2", G: "1", K: "3" } }),
  c("resistor", "R25", 540, 1140, 90, "270K", "V2A plate load."),
  c("capacitor", "C14", 320, 1200, 0, ".05µF", "Tremolo oscillator: phase-shift cap, from V2A's plate."),
  c("capacitor", "C15", 170, 1270, 0, ".05µF", "Tremolo oscillator: phase-shift cap."),
  c("capacitor", "C16", 310, 1270, 0, ".05µF", "Tremolo oscillator: phase-shift cap."),
  c("resistor", "R26", 100, 1350, 90, "120K", "Tremolo oscillator: phase-shift resistor."),
  c("resistor", "R27", 240, 1350, 90, "120K", "Sets the fastest tremolo speed."),
  c("pot", "VR5", 240, 1440, 0, "500K", "Speed control: the tremolo's rate.", { mirror: true }),
  c("resistor", "R28", 380, 1350, 90, "no value", "Grid-leak resistor for V2A and V2B. The sheet gives no value."),
  c("triode", "V2B", 720, 1270, 0, "6SL7", "Tremolo output stage: its grid and cathode are joined to V2A's, so it makes a copy of the signal that the intensity control can't load down.", { pinNums: { P: "5", G: "4", K: "6" } }),
  c("resistor", "R30", 720, 1140, 90, "270K", "V2B plate load."),
  c("resistor", "R29", 720, 1390, 90, "2.2K", "Cathode resistor shared by V2A and V2B."),
  c("switch", "S2", 720, 1470, 90, "Ft. Sw.", "Tremolo footswitch: closed, the tremolo runs.", { panel: "" }),
  c("ecap", "C17", 790, 1390, 90, "25µF", "Cathode bypass cap for V2A and V2B.", { rating: "25V" }),
  c("capacitor", "C18", 800, 1200, 0, ".1µF", "Coupling cap to the intensity control."),
  c("resistor", "R31", 950, 1270, 90, "470K", "In series with the intensity control."),
  c("pot", "VR6", 950, 1370, 90, "1M", "Intensity control: how much tremolo signal reaches the power tubes' grid leaks, where it swings their bias."),

  /* ---- Mains ---- */
  c("block", "PL", 1100, 1260, 0, "120V AC", "2-prong mains plug, 120V, 50-60 cycles. Fit a 3-prong cord with a real ground instead.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("fuse", "F1", 1250, 1250, 0, "2A", "Mains fuse."),
  c("capacitor", "C19", 1320, 1330, 90, ".05µF", "Line to chassis: a \"death cap\". If it shorts, the chassis is live. Leave it out of any build."),
  c("switch", "S1", 1390, 1250, 0, "Power", "Power switch."),

  /* ---- Power supply ---- */
  c("xfmr", "T1", 1580, 1270, 0, "Power", "Power transformer: HV and heater windings with grounded center taps, and a 5V winding for the rectifier. The sheet gives no part number or HV voltage.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["F1", "F2"], label: "5V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  c("rectifier", "V6", 1740, 1120, 180, "5U4", "Rectifier tube.", { pinNums: { P1: "6", P2: "4", F1: "2", F2: "8" } }),
  c("ecap", "C20", 1920, 1090, 90, "30µF", "First filter cap, for the output transformer's supply (A).", { rating: "450V" }),
  c("resistor", "R32", 2000, 1020, 0, "1K", "Dropping resistor to supply B.", { rating: "10W" }),
  c("ecap", "C21", 2070, 1090, 90, "20µF", "Filter cap for the screens and the tremolo (B).", { rating: "450V" }),
  c("resistor", "R33", 2150, 1020, 0, "22K", "Dropping resistor to supply C.", { rating: "1W" }),
  c("ecap", "C22", 2220, 1090, 90, "20µF", "Filter cap for the preamp and phase inverter (C).", { rating: "450V" }),
  c("block", "HT", 1800, 1390, 0, "Heaters", "Heaters of V1 to V5. The sheet prints no voltage; these tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),

  /* ---- Junctions, grounds and supply labels ---- */
  jn("J270x200", 270, 200),
  gnd("G90x110", 90, 110),
  jn("J310x200", 310, 200),
  gnd("G90x250", 90, 250),
  gnd("G310x340", 310, 340),
  nl("N430x20", 430, 20, 270, "C"),
  jn("J430x130", 430, 130),
  jn("J560x130", 560, 130),
  gnd("G720x130", 720, 130, 270),
  jn("J660x200", 660, 200),
  jn("J830x200", 830, 200),
  gnd("G660x460", 660, 460),
  jn("J270x700", 270, 700),
  gnd("G90x610", 90, 610),
  jn("J310x700", 310, 700),
  gnd("G90x750", 90, 750),
  gnd("G310x840", 310, 840),
  jn("J430x760", 430, 760),
  gnd("G430x870", 430, 870),
  gnd("G500x870", 500, 870),
  nl("N430x520", 430, 520, 270, "C"),
  jn("J430x630", 430, 630),
  jn("J560x630", 560, 630),
  gnd("G720x630", 720, 630, 270),
  jn("J660x700", 660, 700),
  gnd("G660x960", 660, 960),
  nl("N1080x20", 1080, 20, 270, "C"),
  jn("J1080x130", 1080, 130),
  jn("J1080x260", 1080, 260),
  jn("J1080x360", 1080, 360),
  jn("J1040x360", 1040, 360),
  jn("J940x360", 940, 360),
  gnd("G910x360", 910, 360, 90),
  jn("J940x440", 940, 440),
  jn("J1000x440", 1000, 440),
  gnd("G940x570", 940, 570),
  gnd("G1000x570", 1000, 570),
  jn("J1080x520", 1080, 520),
  nl("N1080x630", 1080, 630, 90, "C"),
  jn("J1220x130", 1220, 130),
  jn("J1220x320", 1220, 320),
  jn("J1220x520", 1220, 520),
  jn("J1400x130", 1400, 130),
  jn("J1400x520", 1400, 520),
  jn("J1400x320", 1400, 320),
  jn("J1460x320", 1460, 320),
  jn("J1580x320", 1580, 320),
  jn("J1610x320", 1610, 320),
  gnd("G1460x360", 1460, 360),
  jn("J1710x120", 1710, 120),
  nl("N1710x90", 1710, 90, 270, "B"),
  nl("N1810x320", 1810, 320, 180, "A"),
  jn("J2020x310", 2020, 310),
  jn("J2040x350", 2040, 350),
  gnd("G2040x390", 2040, 390),
  nl("N540x1090", 540, 1090, 270, "B"),
  jn("J540x1200", 540, 1200),
  jn("J100x1270", 100, 1270),
  jn("J240x1270", 240, 1270),
  jn("J380x1270", 380, 1270),
  jn("J470x1270", 470, 1270),
  gnd("G100x1400", 100, 1400),
  gnd("G290x1440", 290, 1440, 270),
  gnd("G380x1400", 380, 1400),
  jn("J720x1330", 720, 1330),
  gnd("G720x1520", 720, 1520),
  gnd("G790x1440", 790, 1440),
  nl("N720x1090", 720, 1090, 270, "B"),
  jn("J720x1200", 720, 1200),
  gnd("G950x1420", 950, 1420),
  jn("J1320x1250", 1320, 1250),
  gnd("G1320x1380", 1320, 1380),
  gnd("G1660x1210", 1660, 1210, 270),
  jn("J1840x1020", 1840, 1020),
  jn("J1920x1020", 1920, 1020),
  jn("J2070x1020", 2070, 1020),
  jn("J2220x1020", 2220, 1020),
  nl("N2250x1020", 2250, 1020, 0, "C"),
  nl("N1920x990", 1920, 990, 270, "A"),
  gnd("G1920x1140", 1920, 1140),
  nl("N2070x990", 2070, 990, 270, "B"),
  gnd("G2070x1140", 2070, 1140),
  gnd("G2220x1140", 2220, 1140),
  gnd("G1660x1330", 1660, 1330, 270),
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
  // Instrument channel
  ...run("J1.T", "R1", [270, 60], "J270x200"),
  ...run("J1.S", "G90x110"),
  ...run("J2.T", "R2", "J270x200", "J310x200", "V1A.G"),
  ...run("J2.S", "G90x250"),
  ...run("J310x200", "R3", "G310x340"),
  ...run("N430x20", "R8", "J430x130", "V1A.P"),
  ...run("J430x130", "C2", "J560x130", "VR1.cw"),
  ...run("VR1.ccw", "G720x130"),
  ...run("VR1.w", "J660x200", "R10", "J830x200", "V3A.G"),
  ...run("J660x200", "C3", "VR2.cw"),
  ...run("J560x130", [560, 330], "VR2.w"),
  ...run("VR2.ccw", "C4", "G660x460"),
  // Accordion channel
  ...run("J270x200", [270, 450], [130, 450], [130, 540], "J3.SW"),
  ...run("J3.T", "R4", [270, 560], "J270x700"),
  ...run("J3.S", "G90x610"),
  ...run("J4.T", "R5", "J270x700", "J310x700", "V1B.G"),
  ...run("J4.S", "G90x750"),
  ...run("J310x700", "R6", "G310x840"),
  ...run("V1A.K", [430, 270], [370, 270], [370, 760], "J430x760"),
  ...run("V1B.K", "J430x760", "R7", "G430x870"),
  ...run("J430x760", [500, 760], "C1", "G500x870"),
  ...run("N430x520", "R9", "J430x630", "V1B.P"),
  ...run("J430x630", "C5", "J560x630", "VR3.cw"),
  ...run("VR3.ccw", "G720x630"),
  ...run("VR3.w", "J660x700", "R11", [830, 700], "J830x200"),
  ...run("J660x700", "C6", "VR4.cw"),
  ...run("J560x630", [560, 830], "VR4.w"),
  ...run("VR4.ccw", "C7", "G660x960"),
  // Phase inverter
  ...run("N1080x20", "R12", "J1080x130", "V3A.P"),
  ...run("V3A.K", "J1080x260", "R13", "J1080x360", "V3B.K"),
  ...run("J1080x360", "J1040x360", "~R14", "J940x360", "G910x360"),
  ...run("J1040x360", [1040, 300], "C8", [940, 300], "J940x360"),
  ...run("J940x440", "J1000x440", "V3B.G"),
  ...run("J940x440", "C9", "G940x570"),
  ...run("J1000x440", "R15", "G1000x570"),
  ...run("V3B.P", "J1080x520", "R16", "N1080x630"),
  ...run("J1080x130", "J1220x130", "R17", "J1220x320", "R18", "J1220x520", "J1080x520"),
  ...run("J1220x320", [1270, 320], [1270, 700], "~C10", [880, 700], [880, 440], "J940x440"),
  ...run("J1220x130", "C11", "J1400x130", "R21", "V4.G1"),
  ...run("J1220x520", "C12", "J1400x520", "R22", "V5.G1"),
  // Power stage
  ...run("J1400x130", "R19", "J1400x320", "R20", "J1400x520"),
  ...run("J1460x320", "R23", "J1580x320", "J1610x320"),
  ...run("J1460x320", "G1460x360"),
  ...run("J1460x320", [1460, 260], "~C13", [1580, 260], "J1580x320"),
  ...run("V4.K", "J1610x320", "V5.K"),
  ...run("V4.G2", "J1710x120", [1710, 530], "V5.G2"),
  ...run("J1710x120", "N1710x90"),
  ...run("V4.P", [1610, 40], [1830, 40], [1830, 300], "T2.P1"),
  ...run("V5.P", [1610, 610], [1830, 610], [1830, 340], "T2.P2"),
  ...run("N1810x320", "T2.CT"),
  ...run("T2.S1", "J2020x310", "SP1.+"),
  ...run("T2.S2", [2010, 330], [2010, 350], "J2040x350", "SP1.-"),
  ...run("J2040x350", "G2040x390"),
  ...run("J1080x260", [1150, 260], [1150, -40], [2020, -40], "R24", "J2020x310"),
  // Tremolo
  ...run("N540x1090", "R25", "J540x1200", "V2A.P"),
  ...run("J540x1200", "~C14", [100, 1200], "J100x1270", "C15", "J240x1270", "C16", "J380x1270", "J470x1270", "V2A.G"),
  ...run("J100x1270", "R26", "G100x1400"),
  ...run("J240x1270", "R27", "VR5.w"),
  ...run("VR5.cw", "G290x1440"),
  ...run("J380x1270", "R28", "G380x1400"),
  ...run("J470x1270", [470, 1390], [630, 1390], [630, 1270], "V2B.G"),
  ...run("V2A.K", [540, 1330], "J720x1330", "V2B.K"),
  ...run("J720x1330", "R29", "S2", "G720x1520"),
  ...run("J720x1330", [790, 1330], "C17", "G790x1440"),
  ...run("N720x1090", "R30", "J720x1200", "V2B.P"),
  ...run("J720x1200", "C18", [950, 1200], "R31", "VR6.cw"),
  ...run("VR6.ccw", "G950x1420"),
  ...run("VR6.w", [1010, 1370], [1010, 1060], [1370, 1060], [1370, 320], "J1400x320"),
  // Mains
  ...run("PL.L", "F1", "J1320x1250", "S1", [1500, 1250], [1500, 1260], "T1.P1"),
  ...run("J1320x1250", "C19", "G1320x1380"),
  ...run("PL.N", [1170, 1270], [1170, 1430], [1500, 1430], [1500, 1280], "T1.P2"),
  // Power supply
  ...run("T1.HV1", [1720, 1190], "V6.P2"),
  ...run("T1.HV2", [1760, 1230], "V6.P1"),
  ...run("T1.HVCT", "G1660x1210"),
  ...run("T1.F1", [1820, 1260], [1820, 1050], [1750, 1050], "V6.F1"),
  ...run("T1.F2", [1840, 1280], "J1840x1020", [1730, 1020], "V6.F2"),
  ...run("J1840x1020", "J1920x1020", "R32", "J2070x1020", "R33", "J2220x1020", "N2250x1020"),
  ...run("N1920x990", "J1920x1020", "C20", "G1920x1140"),
  ...run("N2070x990", "J2070x1020", "C21", "G2070x1140"),
  ...run("J2220x1020", "C22", "G2220x1140"),
  ...run("T1.HCT", "G1660x1330"),
  ...run("T1.H1", [1730, 1310], [1730, 1380], "HT.a"),
  ...run("T1.H2", [1700, 1350], [1700, 1400], "HT.b"),
];

const schematic: Schematic = {
  title: "Ampeg Mercury M-15",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 20, y: 635, width: 60, text: "Acc. 1" },
    { id: "a2", x: 1950, y: 1240, width: 420, text: "Heaters: 6SL7 pins 7 and 8; 6L6 pins 2 and 7." },
    { id: "a3", x: 1950, y: 1290, width: 420, text: "The sheet numbers only the tubes. The other part numbers, and the supply letters A, B and C, are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "ampeg-m-15-mercury",
  name: "Mercury M-15",
  maker: "Ampeg",
  family: "Mercury",
  code: "M-15",
  years: "Late 1950s to early 1960s",
  era: "50s-60s",
  summary:
    "A two-channel combo, one channel for instruments and one for accordion, with a pair of cathode-biased 6L6s, a tube rectifier and tremolo. Each channel has its own volume and tone. With nothing in the first accordion jack, its switch joins the two inputs, so a guitar plays through both channels. The tremolo swings the power tubes' bias, and the self-balancing phase inverter takes feedback from the speaker. The M-12 and M-12-A are smaller versions of nearly the same circuit, with 6V6s and 7591s.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a clear but small modern redraw by Joe Piazza dated 5/7/97, titled \"Ampeg Amplifier, Model M-15 (6L6 version)\", not a factory sheet. The name Mercury comes from the file name. Check first: the sheet prints one value, 500K, between the speed control and the tremolo's grid leak; it is given here to the speed control, which leaves the grid leak (R28) with no value. The feedback resistor is printed as a range, 5-10K. C1 has no voltage rating. The sheet numbers only the tubes; the other part numbers and the supply letters are ours, and so is the choice of which half of each 6SL7 is A or B (the pin numbers are the sheet's). It gives no voltages and no transformer data. Which end of the speed control is clockwise isn't marked. Years and output power are not on the sheet. There is no layout.",
  sources: [{ file: "Amps2/Ampeg/J/M-15 Mercury [6L6].pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 20W (not on the sheet)",
    preamp: "3 × 6SL7",
    powerTubes: "2 × 6L6 (push-pull, cathode biased)",
    rectifier: "5U4",
    bias: "cathode",
    controls: "Each channel: Volume, Tone. Tremolo: Speed, Intensity. Power switch, tremolo footswitch",
    speaker: "8Ω (size not on the sheet)",
    difficulty: 3,
    buildHours: "20–30",
    approxCost: "$450–750",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5U4",
    bias: "cathode",
    powerTube: "6L6",
    powerTubeCount: 2,
    deathCap: true,
    tremolo: "bias",
    board: "tagstrip",
    extraSteps: [
      {
        title: "Choose the feedback resistor",
        body: "R24 can be anything from 5K to 10K. A lower value gives more feedback: a cleaner, flatter sound with less gain. If the amp howls when you connect it, swap the output transformer's two plate leads.",
      },
      {
        title: "Tremolo parts to check",
        body: "The sheet gives R28 no value. Ampeg's J-12-A Jet sheet shows 270K in the same place. The power tubes' grid leaks reach ground only through the intensity control: check those joints before power-up, or both grids float.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6L6GC",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 250,
    sharedCathodeResistor: true,
  }),
  mods: [
    {
      title: "Grounded cord, no death cap",
      body: "Fit a 3-prong cord, bond its ground to the chassis, and leave out C19. This is a safety upgrade, not a tone mod: do it on every build.",
      patch: { removeWires: [{ a: "J1320x1250.j", b: "C19.1" }, { a: "C19.2", b: "G1320x1380.g" }], removeParts: ["C19", "G1320x1380"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 6,
    knobs: 6,
    footswitch: true,
    extra: [{ item: "Input jacks (one switched)", qty: 4 }],
  }),
  schematic,
};

export default entry;
