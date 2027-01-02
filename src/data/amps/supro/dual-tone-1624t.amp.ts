/**
 * Supro 1624T Dual-Tone: transcribed from a one-page redraw by ClassicTubeAmps, Amps8/Supro/1624T.pdf.
 *
 * The sheet numbers no parts: every reference designator is ours.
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
const power = { pinNums: { P: "9", G1: "3,6", G2: "1,8", K: "7" } };
const powerRole = "One of two push-pull power tubes, cathode biased. Pins 3 and 6 are both the control grid, and pins 1 and 8 both the screen.";

const parts: Part[] = [
  /* ---- Channel 1 (upper pair of jacks) ---- */
  c("jack", "J1", 70, 200, 0, "Input", "Channel 1, first input jack: feeds the grid through the small cap C1, so it's the thinner-sounding one."),
  gnd("GJ1", 100, 250),
  c("capacitor", "C1", 180, 200, 0, ".005µF", "Input coupling cap."),
  jn("JI1", 260, 200),
  c("jacksw", "J2", 70, 360, 0, "Input", "Channel 1, second input jack: feeds the grid through R1. Its switch grounds R1 with nothing plugged in."),
  gnd("GJ2s", 130, 340, 270),
  gnd("GJ2", 100, 410),
  c("resistor", "R1", 190, 360, 0, "100K", "Series resistor of the second input. With that jack empty it loads the first input to ground."),
  jn("JI2", 330, 200),
  c("resistor", "R2", 330, 260, 90, "470K", "V1B grid-leak resistor."),
  gnd("GR2", 330, 310),
  c("triode", "V1b", 440, 200, 0, "12AX7", "First gain stage of channel 1.", halfB),
  c("resistor", "R3", 440, 290, 90, "2200", "V1B cathode resistor. It has no bypass cap, so this channel has a little less gain than channel 2."),
  gnd("GR3", 440, 340),
  jn("JP1", 440, 130),
  c("resistor", "R4", 440, 80, 90, "270K", "V1B plate load."),
  jn("JD1", 440, 20),
  c("resistor", "R5", 440, -30, 90, "100K", "Supply decoupling resistor for V1B."),
  nl("NB3a", 440, -80, 270, "B+3"),
  c("capacitor", "C2", 510, 20, 0, ".05µF", "Supply decoupling cap for V1B."),
  gnd("GC2", 560, 20, 270),
  c("capacitor", "C3", 560, 130, 0, ".005µF", "Coupling cap from V1B to the channel 1 volume control."),
  jn("JV1", 660, 130),
  c("pot", "VR1", 660, 200, 90, "500KA", "Volume control of channel 1, audio taper.", { panel: "Volume 1" }),
  gnd("GVR1", 660, 250),
  c("capacitor", "C4", 790, 160, 90, "500pF", "Bright cap across the channel 1 volume control."),
  jn("JW1", 790, 200),
  c("resistor", "R6", 880, 200, 0, "270K", "Channel 1 mixing resistor."),

  /* ---- Channel 2 (lower pair of jacks) ---- */
  c("jack", "J3", 70, 640, 0, "Input", "Channel 2, first input jack: feeds the grid through the small cap C5, so it's the thinner-sounding one."),
  gnd("GJ3", 100, 690),
  c("capacitor", "C5", 180, 640, 0, ".005µF", "Input coupling cap."),
  jn("JI3", 260, 640),
  c("jacksw", "J4", 70, 800, 0, "Input", "Channel 2, second input jack: feeds the grid through R7. Its switch grounds R7 with nothing plugged in."),
  gnd("GJ4s", 130, 780, 270),
  gnd("GJ4", 100, 850),
  c("resistor", "R7", 190, 800, 0, "100K", "Series resistor of the second input. With that jack empty it loads the first input to ground."),
  jn("JI4", 330, 640),
  c("resistor", "R8", 330, 700, 90, "470K", "V1A grid-leak resistor."),
  gnd("GR8", 330, 750),
  c("resistor", "R9", 400, 640, 0, "2200", "V1A grid stopper."),
  c("triode", "V1a", 510, 640, 0, "12AX7", "First gain stage of channel 2. The tremolo is injected at its cathode, so only this channel has tremolo.", halfA),
  jn("JK1", 510, 700),
  c("resistor", "R10", 510, 750, 90, "1500", "V1A cathode resistor."),
  gnd("GR10", 510, 800),
  jn("JKC", 590, 700),
  c("ecap", "C6", 590, 750, 90, "35µF", "V1A cathode bypass.", { rating: "50V" }),
  gnd("GC6", 590, 800),
  nl("NCa", 630, 700, 0, "C"),
  jn("JP2", 510, 570),
  c("resistor", "R11", 510, 520, 90, "270K", "V1A plate load."),
  jn("JD2", 510, 460),
  c("resistor", "R12", 510, 410, 90, "100K", "Supply decoupling resistor for V1A."),
  nl("NB3b", 510, 360, 270, "B+3"),
  c("capacitor", "C7", 580, 460, 0, ".05µF", "Supply decoupling cap for V1A."),
  gnd("GC7", 630, 460, 270),
  c("capacitor", "C8", 620, 570, 0, ".005µF", "First coupling cap from V1A. With R13 it cuts some bass."),
  jn("JG2", 700, 570),
  c("resistor", "R13", 700, 630, 90, "270K", "Load between the two coupling caps."),
  gnd("GR13", 700, 680),
  c("capacitor", "C9", 780, 570, 0, ".005µF", "Second coupling cap, to the channel 2 volume control."),
  jn("JV2", 860, 570),
  c("pot", "VR2", 860, 640, 90, "500KA", "Volume control of channel 2, audio taper.", { panel: "Volume 2" }),
  gnd("GVR2", 860, 690),
  c("capacitor", "C10", 990, 600, 90, "500pF", "Bright cap across the channel 2 volume control."),
  jn("JW2", 990, 640),
  c("resistor", "R14", 1070, 640, 0, "270K", "Channel 2 mixing resistor."),

  /* ---- Shared tone control and driver ---- */
  jn("JM1", 1120, 200),
  jn("JM2", 1200, 200),
  c("pot", "VR3", 1200, 270, 90, "500KL", "Tone control, linear taper, shared by both channels: turned down, it connects C11 to the signal and cuts the highs.", { ...flip, panel: "Tone" }),
  gnd("GVR3", 1200, 320),
  c("capacitor", "C11", 1290, 320, 90, ".005µF", "Tone cap."),
  gnd("GC11", 1290, 370),
  jn("JM3", 1370, 200),
  c("capacitor", "C12", 1370, 260, 90, "500pF", "Trims the top end at V2A's grid."),
  gnd("GC12", 1370, 310),
  c("triode", "V2a", 1480, 200, 0, "12AX7", "Second gain stage. It drives V4, and through the divider R17/R18 also the phase inverter.", halfA),
  jn("JK2", 1480, 260),
  c("resistor", "R15", 1480, 310, 90, "2200", "V2A cathode resistor."),
  gnd("GR15", 1480, 360),
  c("capacitor", "C13", 1560, 310, 90, ".05µF", "Small V2A cathode bypass: gives the highs more gain than the lows."),
  gnd("GC13", 1560, 360),
  jn("JP3", 1480, 130),
  c("resistor", "R16", 1480, 70, 90, "270K", "V2A plate load."),
  nl("NB3c", 1480, 20, 270, "B+3"),
  c("capacitor", "C14", 1600, 130, 0, ".01µF", "Coupling cap to V4."),

  /* ---- Phase inverter ---- */
  c("triode", "V2b", 1480, 640, 0, "12AX7", "Phase inverter (paraphase): amplifies a small part of V4's grid signal and drives V5 with it, upside down.", halfB),
  c("resistor", "R20", 1480, 730, 90, "3900", "V2B cathode resistor."),
  gnd("GR20", 1480, 780),
  jn("JP4", 1480, 570),
  c("resistor", "R21", 1480, 510, 90, "270K", "V2B plate load."),
  nl("NB3d", 1480, 460, 270, "B+3"),
  c("capacitor", "C15", 1600, 570, 0, ".01µF", "Coupling cap to V5."),

  /* ---- Power stage ---- */
  jn("JS1", 1710, 130),
  c("switch", "SW1", 1710, 220, 90, "Standby", "Drawn open, with no name on the sheet. Closed, it joins the two output tubes' grids so their signals cancel: a standby (mute) switch that leaves the high voltage on."),
  jn("JS2", 1710, 570),
  jn("JG4", 1820, 130),
  c("resistor", "R17", 1820, 220, 90, "270K", "Upper part of V4's grid leak, and of the phase inverter's divider."),
  jn("JDV", 1820, 310),
  c("resistor", "R18", 1820, 370, 90, "12K", "Lower part of the divider: passes about 1/24 of V4's grid signal to the phase inverter."),
  jn("JGD", 1820, 440),
  gnd("GGD", 1780, 440, 90),
  c("resistor", "R19", 1820, 500, 90, "470K", "V5 grid-leak resistor."),
  jn("JG5", 1820, 570),
  jn("JR1", 1910, 440),
  c("resistor", "R22", 1990, 440, 0, "250", "Cathode bias resistor shared by V4 and V5. The sheet prints \"250K\", but 250Ω must be meant: 250K would leave the tubes cut off.", { rating: "7W" }),
  c("ecap", "C16", 1990, 370, 0, "35µF", "V4 and V5 cathode bypass.", { ...flip, rating: "50V" }),
  jn("JR2", 2070, 440),
  jn("JKK", 2140, 440),
  c("pentode", "V4", 2140, 130, 0, "6973", powerRole, power),
  c("pentode", "V5", 2140, 570, 180, "6973", powerRole, { ...flip, ...power }),
  jn("JSC", 2230, 340),
  nl("NB2a", 2260, 340, 0, "B+2"),
  c("xfmr", "T1", 2490, 340, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  nl("NB1a", 2390, 340, 180, "B+1"),
  c("speaker", "SPK", 2640, 340, 0, "Speaker", "Speaker, wired straight to the output transformer. The sheet gives no size or impedance."),

  /* ---- Tremolo ---- */
  nl("NB3e", 760, 980, 270, "B+3"),
  c("resistor", "R23", 760, 1030, 90, "270K", "V3B plate load."),
  jn("JP5", 760, 1090),
  c("triode", "V3b", 760, 1180, 0, "12AX7", "Tremolo oscillator (phase shift).", halfB),
  c("resistor", "R24", 760, 1270, 90, "1000", "V3B cathode resistor."),
  gnd("GR24", 760, 1320),
  c("capacitor", "C17", 580, 1090, 0, ".03µF", "First cap of the phase-shift network."),
  jn("JA", 300, 1180),
  c("resistor", "R25", 300, 1240, 90, "100K", "Sets the fastest tremolo speed, in series with VR4."),
  c("pot", "VR4", 300, 1330, 90, "500KL", "Speed control, linear taper, wired as a variable resistor with one end left open. The tremolo on-off switch SW2 is on the back of it.", { panel: "Speed" }),
  gnd("GVR4", 350, 1370),
  c("capacitor", "C18", 380, 1180, 0, ".02µF", "Second cap of the phase-shift network."),
  jn("JB", 450, 1180),
  c("resistor", "R26", 450, 1240, 90, "1M", "Phase-shift resistor."),
  gnd("GR26", 450, 1290),
  c("capacitor", "C19", 520, 1180, 0, ".01µF", "Third cap of the phase-shift network."),
  jn("JC", 590, 1180),
  c("resistor", "R27", 590, 1240, 90, "1.5M", "V3B grid leak and last phase-shift resistor."),
  gnd("GR27", 590, 1290),
  c("resistor", "R28", 660, 1180, 0, "2200", "V3B grid stopper."),
  c("capacitor", "C20", 880, 1090, 0, ".05µF", "Couples the oscillator to the tremolo filter."),
  c("resistor", "R29", 990, 1090, 0, "1M", "With C21 it smooths the tremolo wave."),
  jn("JE", 1080, 1090),
  c("capacitor", "C21", 1080, 1150, 90, ".02µF", "Smoothing cap to ground."),
  gnd("GC21", 1080, 1200),
  c("switch", "SW2", 1170, 1090, 0, "Tremolo", "Tremolo on-off switch, on the speed control."),
  c("jacksw", "J5", 1330, 1090, 0, "", "Tremolo footswitch jack, insulated from the chassis. With nothing plugged in, its own switch passes the tremolo signal; plugged in, the footswitch has to close to pass it.", flip),
  jn("JF1", 1250, 1110),
  c("resistor", "R30", 1250, 1180, 90, "2.2M", "With C22 and VR5 it sets how much tremolo signal reaches V3A, and smooths it again."),
  jn("JF2", 1250, 1260),
  c("capacitor", "C22", 1250, 1320, 90, ".05µF", "Smoothing cap to ground."),
  gnd("GC22", 1250, 1370),
  jn("JF3", 1380, 1260),
  c("pot", "VR5", 1400, 1330, 270, "500KL", "Intensity control, linear taper, wired as a variable resistor to ground with one end left open: turned down, it shorts the tremolo signal to ground.", { mirror: true, panel: "Intensity" }),
  gnd("GVR5", 1400, 1380),
  c("resistor", "R31", 1500, 1260, 0, "2200", "V3A grid stopper."),
  c("triode", "V3a", 1620, 1260, 0, "12AX7", "Tremolo cathode follower: shares V1A's cathode resistor, so it swings that tube's bias and with it the channel 2 gain.", halfA),
  nl("NB3f", 1620, 1190, 270, "B+3"),
  nl("NCb", 1620, 1330, 90, "C"),

  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 100, 1620, 0, "AC plug", "3-prong cord, as the sheet draws it, with the earth to the chassis. The sheet prints no line voltage."),
  gnd("GE", 90, 1680),
  c("switch", "SW3", 250, 1560, 0, "On-off", "Power switch."),
  c("fuse", "F1", 360, 1560, 0, "2A", "Mains fuse. The sheet prints \"2 Amp\"."),
  c("xfmr", "T2", 530, 1620, 0, "Power", "Power transformer: primary, HV secondary with grounded center tap, 5V rectifier winding, heater winding with grounded center tap. The sheet gives no voltages, part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["F1", "F2"], label: "5V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 620, 1560, 270),
  gnd("GHC", 620, 1680, 270),
  c("block", "HT", 800, 1680, 0, "V1–V5 heaters", "Heaters of V1 to V5. The sheet prints no voltage for this winding; these tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V6", 740, 1560, 270, "5Y3", "Full-wave rectifier; B+ is taken from its filament. The sheet prints no pin numbers for it: these are the 5Y3's standard ones.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  jn("JR", 850, 1550),
  jn("JN1", 930, 1550),
  nl("NB1s", 930, 1530, 270, "B+1"),
  c("ecap", "C23", 930, 1610, 90, "20µF", "First filter cap; it also feeds the output transformer.", { rating: "450V" }),
  gnd("GC23", 930, 1660),
  c("resistor", "R32", 1030, 1550, 0, "1K", "Dropping resistor to the screen supply.", { rating: "1W" }),
  jn("JN2", 1130, 1550),
  nl("NB2s", 1130, 1530, 270, "B+2"),
  c("ecap", "C24", 1130, 1610, 90, "10µF", "Filter cap for the output tubes' screens.", { rating: "450V" }),
  gnd("GC24", 1130, 1660),
  c("resistor", "R33", 1230, 1550, 0, "15K", "Dropping resistor to the supply for all three 12AX7s."),
  jn("JN3", 1330, 1550),
  nl("NB3s", 1330, 1530, 270, "B+3"),
  c("ecap", "C25", 1330, 1610, 90, "10µF", "Filter cap for the three 12AX7s.", { rating: "450V" }),
  gnd("GC25", 1330, 1660),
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
  ...run("J1.T", "C1", "JI1", "JI2", "V1b.G"),
  ...run("J1.S", "GJ1"),
  ...run("J2.SW", "GJ2s"),
  ...run("J2.S", "GJ2"),
  ...run("J2.T", "R1", [260, 360], "JI1"),
  ...run("JI2", "R2", "GR2"),
  ...run("V1b.K", "R3", "GR3"),
  ...run("NB3a", "R5", "JD1", "R4", "JP1", "V1b.P"),
  ...run("JD1", "C2", "GC2"),
  ...run("JP1", "C3", "JV1", "VR1.cw"),
  ...run("VR1.ccw", "GVR1"),
  ...run("JV1", "C4", "JW1"),
  ...run("VR1.w", "JW1", "R6", "JM1"),
  // Channel 2
  ...run("J3.T", "C5", "JI3", "JI4", "R9", "V1a.G"),
  ...run("J3.S", "GJ3"),
  ...run("J4.SW", "GJ4s"),
  ...run("J4.S", "GJ4"),
  ...run("J4.T", "R7", [260, 800], "JI3"),
  ...run("JI4", "R8", "GR8"),
  ...run("V1a.K", "JK1", "R10", "GR10"),
  ...run("JK1", "JKC", "C6", "GC6"),
  ...run("JKC", "NCa"),
  ...run("NB3b", "R12", "JD2", "R11", "JP2", "V1a.P"),
  ...run("JD2", "C7", "GC7"),
  ...run("JP2", "C8", "JG2", "C9", "JV2", "VR2.cw"),
  ...run("JG2", "R13", "GR13"),
  ...run("VR2.ccw", "GVR2"),
  ...run("JV2", "C10", "JW2"),
  ...run("VR2.w", "JW2", "R14", [1120, 640], "JM1"),
  // Tone control and driver
  ...run("JM1", "JM2", "JM3", "V2a.G"),
  ...run("JM2", "VR3.ccw"),
  ...run("VR3.cw", "GVR3"),
  ...run("VR3.w", [1290, 270], "C11", "GC11"),
  ...run("JM3", "C12", "GC12"),
  ...run("V2a.K", "JK2", "R15", "GR15"),
  ...run("JK2", [1560, 260], "C13", "GC13"),
  ...run("NB3c", "R16", "JP3", "V2a.P"),
  ...run("JP3", "C14", "JS1", "JG4", "V4.G1"),
  // Phase inverter
  ...run("JDV", [1640, 310], [1640, 410], [1390, 410], [1390, 640], "V2b.G"),
  ...run("V2b.K", "R20", "GR20"),
  ...run("NB3d", "R21", "JP4", "V2b.P"),
  ...run("JP4", "C15", "JS2", "JG5", "V5.G1"),
  // Power stage
  ...run("JS1", "SW1", "JS2"),
  ...run("JG4", "R17", "JDV", "R18", "JGD", "R19", "JG5"),
  ...run("JGD", "GGD"),
  ...run("JGD", "JR1", "R22", "JR2", "JKK"),
  ...run("JR1", [1910, 370], "~C16", [2070, 370], "JR2"),
  ...run("V4.K", "JKK", "V5.K"),
  ...run("V4.G2", [2230, 120], "JSC", [2230, 580], "V5.G2"),
  ...run("JSC", "NB2a"),
  ...run("V4.P", [2140, 50], [2410, 50], [2410, 320], "T1.P1"),
  ...run("V5.P", [2140, 650], [2410, 650], [2410, 360], "T1.P2"),
  ...run("NB1a", "T1.CT"),
  ...run("T1.S1", [2570, 330], [2570, 320], "SPK.+"),
  ...run("T1.S2", [2570, 350], [2570, 360], "SPK.-"),
  // Tremolo
  ...run("NB3e", "R23", "JP5", "V3b.P"),
  ...run("V3b.K", "R24", "GR24"),
  ...run("JP5", "~C17", [300, 1090], "JA", "R25", "VR4.cw"),
  ...run("VR4.w", [350, 1330], "GVR4"),
  ...run("JA", "C18", "JB", "C19", "JC", "R28", "V3b.G"),
  ...run("JB", "R26", "GR26"),
  ...run("JC", "R27", "GR27"),
  ...run("JP5", "C20", "R29", "JE", "SW2", "J5.T"),
  ...run("JE", "C21", "GC21"),
  ...run("J5.SW", [1250, 1070], "JF1"),
  ...run("J5.S", "JF1", "R30", "JF2", "C22", "GC22"),
  ...run("JF2", "JF3", "R31", "V3a.G"),
  ...run("JF3", "VR5.w"),
  ...run("VR5.ccw", "GVR5"),
  ...run("NB3f", "V3a.P"),
  ...run("V3a.K", "NCb"),
  // Mains and power transformer
  ...run("AC.L", [180, 1610], [180, 1560], "SW3", "F1", [440, 1560], [440, 1610], "T2.P1"),
  ...run("AC.N", [180, 1630], [180, 1690], [440, 1690], [440, 1630], "T2.P2"),
  ...run("AC.E", "GE"),
  ...run("T2.HVCT", "GCT"),
  ...run("T2.HCT", "GHC"),
  ...run("T2.H1", [680, 1660], [680, 1670], "HT.a"),
  ...run("T2.H2", [680, 1700], [680, 1690], "HT.b"),
  // Rectifier and filter string
  ...run("T2.HV1", "V6.P2"),
  ...run("T2.HV2", "V6.P1"),
  ...run("T2.F1", [810, 1610], [810, 1570], "V6.F1"),
  ...run("T2.F2", [850, 1630], "JR", "V6.F2"),
  ...run("JR", "JN1", "R32", "JN2", "R33", "JN3"),
  ...run("NB1s", "JN1", "C23", "GC23"),
  ...run("NB2s", "JN2", "C24", "GC24"),
  ...run("NB3s", "JN3", "C25", "GC25"),
];

const schematic: Schematic = {
  title: "Supro 1624T Dual-Tone",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1720, y: 1000, width: 560, text: "The two points marked C are joined: the tremolo's cathode follower V3A drives the cathode of V1A, so only channel 2 has tremolo." },
    { id: "a2", x: 1720, y: 1080, width: 560, text: "The sheet numbers no parts and prints no voltages: the part numbers, the channel numbers and the names B+1 to B+3 are ours." },
    { id: "a3", x: 1720, y: 1160, width: 560, text: "Heaters (pins not on the sheet): 12AX7 pins 4 and 5 together, and 9; 6973 pins 4 and 5." },
  ],
};

const entry: AmpEntry = {
  slug: "supro-dual-tone-1624t",
  name: "Dual-Tone 1624T",
  maker: "Supro",
  family: "Dual-Tone",
  code: "1624T",
  years: "Early 1960s",
  era: "60s",
  summary:
    "A two-channel tremolo combo with a pair of cathode-biased 6973s and a 5Y3 rectifier. Each channel has its own volume with a bright cap, and they share one tone control. The channels aren't the same: the second has a bypassed cathode, an extra bass-cutting coupling stage and the tremolo, which works by swinging its preamp tube's cathode. A simple paraphase inverter, high-value plate loads and no negative feedback give it an early, gritty breakup.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a clean modern redraw (signed Ryan@ClassicTubeAmps.com), not a factory sheet, so any slip in the redraw is carried over. Check first: the output tubes' cathode resistor R22, which the sheet prints as \"250K 7W\" and we show as 250Ω, the only value that makes sense with a 50V bypass cap. V4's grid leak is 270K + 12K and V5's is 470K, as drawn. The switch across the output tubes' grids has no name on the sheet: we call it a standby. The sheet names both volume controls just \"Volume\", and prints no pin numbers for the 5Y3, no heater pins, voltages, transformer data, line voltage or speaker. The first jack of each channel is drawn with no switch contact. Which end of the tone control is clockwise is our choice. The Dual-Tone name, years and output power are not on the sheet. There is no layout.",
  sources: [{ file: "Amps8/Supro/1624T.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 15W (not on the sheet)",
    preamp: "3 × 12AX7",
    powerTubes: "2 × 6973 (push-pull, cathode biased)",
    rectifier: "5Y3",
    bias: "cathode",
    controls: "Volume (each channel), Tone, tremolo Speed (with on-off switch) and Intensity. Standby and power switches, footswitch jack",
    speaker: "1 × 12\" (not on the sheet)",
    difficulty: 3,
    buildHours: "20–30",
    approxCost: "$500–800",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3",
    bias: "cathode",
    powerTube: "6973",
    powerTubeCount: 2,
    board: "tagstrip",
    tremolo: "cathode",
    extraSteps: [
      {
        title: "Double pins on the 6973 sockets",
        body: "The 6973 brings out its control grid on pins 3 and 6 and its screen on pins 1 and 8. Join each pair at the socket, as the schematic shows. An EL84 has a different pinout and won't work in this socket.",
      },
      {
        title: "Insulate the footswitch jack",
        body: "Neither contact of the tremolo footswitch jack is grounded. Mount it with insulating washers and check that its sleeve doesn't read continuity to the chassis.",
      },
      {
        title: "Use 250Ω for the output cathode resistor",
        body: "The source drawing prints 250K for R22, which is a slip: fit 250Ω, 7W or more.",
      },
    ],
    finalNotes: "There is no negative feedback loop, and the speaker is wired straight to the output transformer: never run the amp without it. The standby switch only mutes the signal: the high voltage stays on.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6973",
    tubeCount: 2,
    platePin: "9",
    cathodePin: "7",
    cathodeResistor: 250,
    sharedCathodeResistor: true,
  }),
  mods: [
    {
      title: "Match channel 1's gain to channel 2's",
      body: "Channel 1's cathode resistor has no bypass cap. Add 25µF / 25V across R3 for more gain and a fuller sound.",
      patch: {
        addParts: [
          p("ecap", "mod-k1-C", 510, 290, 90, { ref: "C26", value: "25µF", rating: "25V", role: "Added V1B cathode bypass." }),
          gnd("mod-k1-G", 510, 340),
        ],
        addWires: [
          { id: "mod-k1-w1", a: "V1b.K", b: "mod-k1-C.+", via: [[510, 240]] },
          { id: "mod-k1-w2", a: "mod-k1-C.-", b: "mod-k1-G.g" },
        ],
      },
    },
    {
      title: "More bass from channel 2",
      body: "Change C8 and C9 from .005µF to .02µF. Channel 2 then passes the low end that the two small caps take out.",
      patch: {
        changeParts: [
          { id: "C8", set: { value: ".02µF", role: "First coupling cap from V1A, enlarged for more bass." } },
          { id: "C9", set: { value: ".02µF", role: "Second coupling cap, enlarged for more bass." } },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 1,
    noval: 5,
    knobs: 5,
    footswitch: true,
    extra: [
      { item: "Input jacks (two of them switched)", qty: 4 },
      { item: "Footswitch jack, switched, with insulating washers", qty: 1 },
      { item: "Power switch and standby switch (SPST)", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
