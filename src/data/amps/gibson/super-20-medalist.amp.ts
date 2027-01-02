/**
 * Gibson Super 20 Medalist: transcribed from the one-page schematic Amps1/Gibson/Medalist/Super 20 Medalist.pdf,
 * whose title block reads "Gibson Super Medalist, Dwg. No. 1".
 *
 * The sheet numbers the tubes, pots, transformers and rectifier diodes; the R and C numbers are ours.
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
/** A pot standing up with its clockwise end on top and its wiper on the left */
const wiperLeft = { mirror: true };
const firstHalf = { P: "7", G: "8", K: "9" }; // 6EU7
const secondHalf = { P: "6", G: "5", K: "4" };
const power = { pinNums: { P: "3", G1: "6", G2: "4, 8", K: "5" }, voltages: { P: "+410V", G2: "+350V", K: "+.4V" } };

/** The two channels are alike up to the mixing resistors: same drawing, `y` lower down, with their own part numbers and values */
interface Channel { n: string; y: number; j: [string, string]; r: number; cap: number; v: string; vol: string; tre: string; bass: string; pf: string; cc: string; mix: string; name: string; ck: number; cx: number }
const channel = ({ n, y, j, r, cap, v, vol, tre, bass, pf, cc, mix, name, ck, cx }: Channel): Part[] => {
  const R = (i: number) => `R${r + i}`;
  const C = (i: number) => `C${cap + i}`;
  return [
    c("switch", `${j[0]}S`, 210, y - 100, 0, `On ${j[0]}`, `Switch on jack ${j[0]}: opens when a plug goes in. With both jacks empty, the two switches ground the input.`, { panel: "" }),
    c("switch", `${j[1]}S`, 120, y - 100, 0, `On ${j[1]}`, `Switch on jack ${j[1]}: opens when a plug goes in.`, { panel: "" }),
    gnd(`G1${n}`, 70, y - 100, 90),
    c("jack", j[0], 60, y, 0, "Input 1", `${name} channel, input jack 1.`),
    gnd(`G2${n}`, 90, y + 50),
    c("jack", j[1], 60, y + 120, 0, "Input 2", `${name} channel, input jack 2: a lower-gain input through ${R(1)}.`),
    gnd(`G3${n}`, 90, y + 170),
    c("resistor", R(0), 190, y, 0, "68K", "In series with input 1."),
    c("resistor", R(1), 190, y + 120, 0, "330K", "In series with input 2."),
    jn(`JA${n}`, 270, y),
    jn(`JG${n}`, 330, y),
    c("resistor", R(2), 330, y + 80, 90, "220K", `${v}A grid-leak resistor.`),
    gnd(`G4${n}`, 330, y + 130),
    c("triode", `${v}A`, 420, y, 0, "6EU7", `${name} input preamp.`, { pinNums: firstHalf, voltages: { P: "+160V", K: "+1.2V" } }),
    nl(`N1${n}`, 420, y - 200, 270, "+250V"),
    jn(`JB${n}`, 420, y - 180),
    c("resistor", R(3), 420, y - 130, 90, "100K", `${v}A plate load.`),
    c("capacitor", C(0), 350, y - 130, 90, pf, `Across ${v}A's plate load: trims the very highest frequencies.`),
    jn(`JP${n}`, 420, y - 70),
    jn(`JK${n}`, 420, y + 60),
    c("resistor", R(4), 420, y + 120, 90, "1.5K", `${v}A cathode bias resistor.`),
    gnd(`G5${n}`, 420, y + 170),
    c("capacitor", C(1), ck, y + 120, 90, ".22µF", `${v}A cathode bypass: a small value, so it boosts the mids and highs more than the bass.`),
    gnd(`G6${n}`, ck, y + 170),
    c("capacitor", C(2), cx, y - 70, 0, cc, "Coupling cap to the tone controls."),
    jn(`JT${n}`, 580, y - 70),
    c("pot", tre, 580, y + 10, 90, "2M", `Treble control (2M), ${name.toLowerCase()} channel: a variable resistor in series with ${C(3)}.`, { panel: "Treble", mirror: true }),
    jn(`JT2${n}`, 580, y + 60),
    c("capacitor", C(3), 580, y + 120, 90, ".01µF", "Shunts the highs to ground as the treble control is turned down."),
    gnd(`G7${n}`, 580, y + 170),
    c("pot", bass, 670, y - 140, 180, "2M", `Bass control (2M), ${name.toLowerCase()} channel: a variable resistor across ${C(4)}.`, { panel: "Bass", mirror: true }),
    jn(`JV${n}`, 720, y - 140),
    c("capacitor", C(4), 670, y - 70, 0, ".001µF", "Passes only the mids and highs when the bass control is turned down."),
    jn(`JM${n}`, 760, y - 70),
    c("pot", vol, 760, y + 50, 90, "250K", `Volume control (250K), ${name.toLowerCase()} channel.`, { panel: "Volume" }),
    gnd(`G8${n}`, 760, y + 100),
    c("resistor", R(5), 850, y - 10, 90, "220K", "From the top of the volume control to its wiper."),
    jn(`JW${n}`, 850, y + 50),
    jn(`JF1${n}`, 910, y + 50),
    c("resistor", R(6), 970, y + 50, 0, "220K", `With ${R(7)}, ${C(5)} and ${C(6)}, a fixed mid-cut filter.`),
    jn(`JF2${n}`, 1030, y + 50),
    c("resistor", R(7), 1090, y + 50, 0, "220K", "Part of the fixed mid-cut filter."),
    jn(`JF3${n}`, 1150, y + 50),
    c("capacitor", C(5), 1030, y - 20, 0, "330pF", "Part of the fixed mid-cut filter: lets the highs past."),
    c("capacitor", C(6), 1030, y + 120, 90, ".01µF", "Part of the fixed mid-cut filter."),
    gnd(`G9${n}`, 1030, y + 170),
    c("triode", `${v}B`, 1250, y + 50, 0, "6EU7", `${name} isolation preamp: the second gain stage, before the channels mix.`, { pinNums: secondHalf, voltages: { P: "+160V", K: "+1.2V" } }),
    nl(`N2${n}`, 1250, y - 140, 270, "+250V"),
    c("resistor", R(8), 1250, y - 90, 90, "100K", `${v}B plate load.`),
    jn(`JP2${n}`, 1250, y - 20),
    jn(`JK2${n}`, 1250, y + 110),
    c("resistor", R(9), 1250, y + 170, 90, "1.5K", `${v}B cathode bias resistor.`),
    gnd(`G10${n}`, 1250, y + 220),
    c("capacitor", C(7), 1320, y + 170, 90, ".22µF", `${v}B cathode bypass.`),
    gnd(`G11${n}`, 1320, y + 220),
    c("resistor", R(10), 1380, y - 20, 0, mix, `${name} channel mixing resistor.`),
  ];
};

const parts: Part[] = [
  ...channel({ n: "n", y: 200, j: ["J1", "J2"], r: 1, cap: 1, v: "V1", vol: "VR1", tre: "VR2", bass: "VR3", pf: "330pF", cc: ".0022µF", mix: "330K", name: "Normal", ck: 490, cx: 500 }),
  ...channel({ n: "r", y: 760, j: ["J3", "J4"], r: 12, cap: 9, v: "V2", vol: "VR4", tre: "VR6", bass: "VR5", pf: "300pF", cc: ".0047µF", mix: "27K", name: "Reverb", ck: 470, cx: 470 }),

  /* ---- Mixing and tremolo photocell ---- */
  jn("JMX", 1480, 330),
  c("resistor", "R23", 1480, 540, 90, "100K", "Joins the two channels: the tremolo acts fully on the reverb channel, and much less on the normal one."),
  jn("JMR", 1480, 740),
  c("capacitor", "C17", 1580, 740, 0, ".22µF", "Connects the reverb channel's signal to the tremolo photocell."),
  c("block", "P1", 1900, 750, 0, "Photocell", "Tremolo photocell: a light-dependent resistor and a lamp in one case. As the lamp lights, it shunts the signal to ground.", { blockPins: [{ name: "a", side: "L", label: "LDR" }, { name: "b", side: "L", label: "LDR" }, { name: "l1", side: "R", label: "lamp" }, { name: "l2", side: "R", label: "lamp" }] }),
  gnd("GP1", 1820, 800),
  nl("NP1", 2020, 710, 270, "+175V"),

  /* ---- Voltage amp and phase inverter ---- */
  c("capacitor", "C18", 1560, 330, 0, ".047µF", "Coupling cap to V6A, after a pin jack between the two chassis."),
  jn("JG6", 1630, 330),
  c("resistor", "R24", 1630, 410, 90, "220K", "V6A grid-leak resistor."),
  gnd("GR24", 1630, 460),
  c("triode", "V6A", 1720, 330, 0, "12AX7", "Voltage amp. Feedback from the speaker comes in at the bottom of its cathode resistor.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+175V", K: "+1.4V" } }),
  nl("N6A", 1720, 140, 270, "+265V"),
  c("resistor", "R25", 1720, 190, 90, "100K", "V6A plate load."),
  jn("JP6", 1720, 250),
  jn("JK6", 1720, 400),
  c("resistor", "R26", 1720, 460, 90, "1.5K", "V6A cathode bias resistor."),
  c("ecap", "C19", 1790, 460, 90, "25µF", "V6A cathode bypass cap."),
  jn("JFB", 1720, 520),
  jn("JFB2", 1790, 520),
  c("resistor", "R27", 1720, 570, 90, "47", "Takes the feedback: with R28, it sets how much."),
  gnd("GR27", 1720, 620),
  c("resistor", "R28", 1980, 660, 0, "680", "Negative feedback from the speaker to V6A's cathode."),
  c("capacitor", "C20", 1800, 250, 0, ".022µF", "Coupling cap to the phase inverter."),
  jn("JG7", 1870, 250),
  c("triode", "V6B", 1960, 250, 0, "12AX7", "Phase inverter (cathodyne): equal and opposite signals at its plate and cathode.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+210V", K: "+60V" } }),
  nl("N6B", 1960, 40, 270, "+265V"),
  c("resistor", "R29", 1960, 90, 90, "56K", "V6B plate load."),
  jn("JPP", 1960, 150),
  jn("JKP", 1960, 320),
  c("resistor", "R30", 1960, 380, 90, "1K", "V6B cathode bias resistor."),
  c("resistor", "R31", 1870, 360, 90, "1M", "V6B grid leak, returned to the cathode divider for bias."),
  jn("JT", 1960, 430),
  c("resistor", "R32", 1960, 480, 90, "56K", "V6B cathode load."),
  gnd("GR32", 1960, 530),
  c("capacitor", "C21", 2050, 150, 0, ".1µF", "Coupling cap to V7."),
  c("capacitor", "C22", 2060, 450, 0, ".1µF", "Coupling cap to V8."),

  /* ---- Power stage ---- */
  jn("JGA", 2130, 150),
  jn("JGB", 2130, 450),
  c("resistor", "R33", 2130, 220, 90, "220K", "V7 grid-leak resistor, to the bias supply."),
  jn("JBI", 2130, 300),
  nl("NBI", 2160, 300, 0, "-18V"),
  c("resistor", "R34", 2130, 380, 90, "220K", "V8 grid-leak resistor, to the bias supply."),
  c("resistor", "R35", 2210, 150, 0, "1.5K", "V7 grid stopper."),
  c("resistor", "R36", 2210, 450, 0, "1.5K", "V8 grid stopper."),
  c("pentode", "V7", 2320, 150, 0, "7591", "One of two push-pull power tubes, fixed bias. Its suppressor is joined to its cathode inside the tube.", power),
  c("pentode", "V8", 2320, 450, 180, "7591", "One of two push-pull power tubes, fixed bias. Its suppressor is joined to its cathode inside the tube.", { ...flip, ...power }),
  c("resistor", "R37", 2320, 220, 90, "10", "V7 cathode resistor: reads .4V at 40mA."),
  c("pot", "VR11", 2320, 290, 270, "100", "Hum adjust (100Ω, 2W): shifts cathode current from one power tube to the other, to balance them.", { rating: "2W", panel: "Hum Adj.", ...wiperLeft }),
  gnd("GVR11", 2280, 290, 90),
  c("resistor", "R38", 2320, 360, 90, "10", "V8 cathode resistor: reads .4V at 40mA."),
  c("resistor", "R39", 2420, 220, 90, "100", "V7 screen resistor."),
  jn("JSC", 2420, 300),
  nl("NSC", 2450, 300, 0, "+350V"),
  c("resistor", "R40", 2420, 380, 90, "100", "V8 screen resistor."),
  nl("NOT", 2610, 300, 180, "+420V"),
  c("xfmr", "T3", 2700, 300, 0, "Output", "Output transformer with 8Ω and 4Ω taps. The speakers use the 4Ω tap. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S8", "S4", "S0"], label: "8Ω, 4Ω, 0" }] }),
  gnd("GT3", 2780, 350),
  jn("JSP", 2830, 300),
  c("speaker", "SPK1", 2950, 320, 0, "8Ω 12\"", "One of two 12\" 8Ω speakers in parallel: 4Ω together."),
  c("speaker", "SPK2", 3090, 320, 0, "8Ω 12\"", "One of two 12\" 8Ω speakers in parallel: 4Ω together."),
  gnd("GS1", 2900, 370),
  gnd("GS2", 3040, 370),
  jn("JFS", 2830, 660),
  c("jack", "J5", 2950, 660, 0, "Ext. 4Ω", "External speaker jack, 4Ω, in parallel with the speakers.", { mirror: true }),
  gnd("GJ5", 2920, 710),

  /* ---- Reverb drive ---- */
  jn("JR7", 520, 690),
  c("pot", "VR7", 520, 1040, 270, "500K", "Reverb control (500K): sets how hard the springs are driven.", { panel: "Reverb", ...wiperLeft }),
  gnd("GVR7", 520, 1090),
  c("triode", "V5A", 200, 1300, 0, "12AU7", "Reverb preamp.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+100V", K: "+4.5V" } }),
  nl("N5A", 200, 1110, 270, "+250V"),
  c("resistor", "R41", 200, 1160, 90, "100K", "V5A plate load."),
  jn("JP5", 200, 1230),
  jn("JK5", 200, 1360),
  c("resistor", "R42", 200, 1420, 90, "3.3K", "V5A cathode bias resistor."),
  gnd("GR42", 200, 1470),
  c("ecap", "C23", 270, 1420, 90, "1µF", "V5A cathode bypass cap."),
  gnd("GC23", 270, 1470),
  c("capacitor", "C24", 270, 1230, 0, ".001µF", "Coupling cap to the reverb driver. Its small value keeps bass out of the springs."),
  jn("JG3", 340, 1230),
  c("resistor", "R43", 340, 1310, 90, "220K", "V3A grid-leak resistor."),
  gnd("GR43", 340, 1360),
  c("triode", "V3A", 440, 1230, 0, "12AU7", "Reverb driver.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+255V", K: "+8.9V" } }),
  jn("JK3", 440, 1290),
  c("resistor", "R44", 440, 1350, 90, "820", "V3A cathode bias resistor."),
  gnd("GR44", 440, 1400),
  c("capacitor", "C25", 510, 1350, 90, ".18µF", "V3A cathode bypass."),
  gnd("GC25", 510, 1400),
  nl("NT2", 440, 1130, 270, "+265V"),
  c("xfmr", "T2", 540, 1170, 0, "Reverb", "Reverb transformer: matches V3A to the spring unit. The sheet gives no part number.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Pri." }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  gnd("GT2", 610, 1180, 270),
  c("block", "RV", 730, 1160, 0, "Reverb springs", "Reverb spring unit, on plug-in leads.", { ref: "RV1", blockPins: [{ name: "in", side: "L", label: "in" }, { name: "out", side: "R", label: "out" }] }),

  /* ---- Reverb recovery ---- */
  c("resistor", "R45", 870, 1160, 0, "100K", "In series with V4A's grid."),
  jn("JG4", 930, 1160),
  c("resistor", "R46", 930, 1240, 90, "220K", "V4A grid-leak resistor."),
  gnd("GR46", 930, 1290),
  c("triode", "V4A", 1020, 1160, 0, "6EU7", "Reverb amp: recovers the signal from the springs.", { pinNums: firstHalf, voltages: { P: "+160V", K: "+1.2V" } }),
  nl("N4A", 1020, 1000, 270, "+250V"),
  c("resistor", "R47", 1020, 1040, 90, "100K", "V4A plate load."),
  jn("JP4", 1020, 1100),
  c("resistor", "R48", 1020, 1250, 90, "1.5K", "V4A cathode bias resistor."),
  gnd("GR48", 1020, 1300),
  c("capacitor", "C26", 1090, 1100, 0, ".001µF", "Coupling cap for the reverb signal."),
  jn("JRV", 1150, 1100),
  c("resistor", "R49", 1150, 920, 90, "470K", "Mixes the reverb into the channel at V2B's grid."),

  /* ---- Reverb light and footswitches ---- */
  nl("NL", 630, 1240, 270, "+250V"),
  jn("JL1", 630, 1270),
  jn("JL2", 630, 1330),
  c("resistor", "R50", 700, 1270, 0, "470K", "Across the reverb light."),
  c("lamp", "NE1", 700, 1330, 0, "Neon", "Reverb light: on with the reverb."),
  jn("JL3", 770, 1330),
  c("resistor", "R51", 770, 1400, 90, "18K", "In series with the reverb light."),
  c("triode", "V3B", 770, 1490, 0, "12AU7", "Reverb light driver: conducts when the footswitch grounds its grid.", { mirror: true, pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+240V" } }),
  gnd("GV3B", 770, 1550),
  jn("JGL", 880, 1490),
  c("resistor", "R52", 880, 1560, 90, "330K", "Holds V3B cut off when the reverb is off."),
  nl("NRL", 880, 1610, 90, "-18V"),
  c("spdt", "SW2", 1040, 1480, 0, "Footswitch", "Reverb footswitch: \"on\" grounds V3B's grid, which lights the reverb light; off grounds the reverb signal.", { mirror: true, panel: "" }),
  jn("JSG", 1120, 1480),
  gnd("GSG", 1160, 1480, 270),
  c("switch", "SW3", 1290, 1600, 0, "Footswitch", "Tremolo footswitch: closed, it takes the -18V off V4B's grid and the tremolo runs.", { panel: "" }),

  /* ---- Tremolo ---- */
  c("resistor", "R53", 1270, 1290, 90, "390K", "Tremolo oscillator: phase-shift resistor."),
  gnd("GR53", 1270, 1340),
  jn("JOA", 1360, 1220),
  c("capacitor", "C27", 1360, 1270, 90, ".022µF", "Tremolo oscillator: phase-shift cap."),
  jn("JOB", 1360, 1320),
  c("resistor", "R54", 1360, 1390, 90, "100K", "Sets the fastest tremolo speed."),
  c("pot", "VR9", 1360, 1480, 90, "1.5M", "Tremolo speed control (1.5M).", { panel: "Speed" }),
  jn("JV9", 1360, 1520),
  gnd("GV9", 1360, 1540),
  c("capacitor", "C28", 1470, 1220, 0, ".022µF", "Tremolo oscillator: phase-shift cap, from V4B's plate."),
  c("capacitor", "C29", 1420, 1320, 0, ".01µF", "Tremolo oscillator: phase-shift cap."),
  jn("JGT", 1490, 1320),
  c("resistor", "R55", 1490, 1400, 90, "4.7M", "V4B grid leak, to the footswitch."),
  jn("JTF", 1490, 1600),
  c("resistor", "R56", 1490, 1660, 90, "330K", "Holds the oscillator cut off when the tremolo is off."),
  nl("NTF", 1490, 1710, 90, "-18V"),
  c("triode", "V4B", 1590, 1320, 0, "6EU7", "Tremolo oscillator.", { pinNums: secondHalf, voltages: { P: "+170V" } }),
  gnd("GV4B", 1590, 1380),
  nl("N4B", 1590, 1110, 270, "+175V"),
  c("resistor", "R57", 1590, 1160, 90, "150K", "V4B plate load."),
  jn("JPT", 1590, 1220),
  jn("JPT2", 1660, 1220),
  c("lamp", "NE2", 1660, 1130, 90, "Neon", "Tremolo light: flashes with the tremolo."),
  c("resistor", "R58", 1710, 1040, 0, "47K", "In series with the tremolo light."),
  jn("JDV", 1760, 1040),
  nl("NDV", 1760, 920, 270, "+350V"),
  c("resistor", "R59", 1760, 970, 90, "150K", "With R60, divides the supply for the tremolo light."),
  c("resistor", "R60", 1760, 1110, 90, "220K", "With R59, divides the supply for the tremolo light."),
  gnd("GR60", 1760, 1160),
  c("capacitor", "C30", 1730, 1220, 0, ".022µF", "Coupling cap to the depth control."),
  c("resistor", "R61", 1820, 1220, 0, "470K", "In series with the depth control."),
  c("pot", "VR8", 1890, 1290, 90, "250K", "Tremolo depth control (250K). The drawing calls it \"Treble Depth\" and the plug list \"Tremolo Depth\".", { panel: "Depth" }),
  gnd("GVR8", 1890, 1340),
  c("triode", "V5B", 2000, 1290, 0, "12AU7", "Tremolo driver: lights the lamp in P1.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+170V", K: "+3.4V" } }),
  c("pot", "VR10", 2000, 1380, 90, "500", "Tremolo depth trimmer (500Ω): sets the lamp's brightness.", { panel: "Depth Adj." }),
  jn("JV10", 2000, 1430),
  c("resistor", "R62", 2000, 1480, 90, "150", "V5B cathode resistor.", { rating: "1/2W" }),
  gnd("GR62", 2000, 1530),

  /* ---- Mains ---- */
  c("block", "AC", 2160, 1000, 0, "AC plug", "Original 2-prong cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  jn("JO1", 2260, 990),
  jn("JO2", 2230, 1160),
  c("block", "OUT", 2360, 1240, 0, "AC outlet", "Outlet for other equipment, not fused or switched. Use a grounded outlet, after the fuse, or leave it out.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  c("fuse", "F1", 2320, 990, 0, "2A", "Mains fuse."),
  c("mswitch", "SW1", 2440, 990, 0, "Polarity", "On/off polarity switch: off, or on with C31 to one side of the line or the other.", { poles: 2, throws: 3, throwNames: ["Off", "On", "On"] }),
  c("capacitor", "C31", 2350, 1060, 0, ".022µF", "Line to chassis: a \"death cap\". If it shorts, the chassis is live. Leave it out of any build."),
  gnd("GC31", 2310, 1060, 90),
  jn("JH1", 2510, 990),
  jn("JH2", 2510, 1010),
  jn("JH3", 2610, 940),
  c("lamp", "PL", 2610, 1050, 90, "Neon", "Pilot light."),
  jn("JN1", 2490, 1160),
  jn("JN2", 2610, 1160),

  /* ---- Power supply ---- */
  c("xfmr", "T1", 2760, 1050, 0, "Power", "Power transformer. The sheet gives no part number or secondary voltages.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  gnd("GHV", 2820, 1010, 270),
  gnd("GHT", 2820, 1080, 270),
  c("block", "HT", 2960, 1220, 0, "V1–V8 heaters", "Heaters of all eight tubes, 6.3V AC.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  c("diode", "D1", 2920, 900, 0, "SA-1045", "Rectifier diode. D1 and D2 are one three-lead part, a Semtech SA-1045."),
  c("diode", "D2", 2920, 970, 0, "SA-1045", "Rectifier diode. D1 and D2 are one three-lead part, a Semtech SA-1045."),
  jn("JHV", 2870, 1030),
  c("resistor", "R63", 2950, 1120, 0, "120K", "Drops one side of the high voltage for the bias supply.", { rating: "5%" }),
  c("diode", "D3", 3030, 1120, 180, "Diode", "Bias rectifier. The sheet gives no type."),
  jn("JBS", 3090, 1120),
  c("resistor", "R64", 3090, 1190, 90, "18K", "With R63, sets the bias voltage.", { rating: "5%" }),
  gnd("GR64", 3090, 1240),
  jn("JBS2", 3170, 1120),
  c("ecap", "C32", 3170, 1190, 270, "100µF", "Bias filter cap. Its + lead goes to ground."),
  gnd("GC32", 3170, 1240),
  nl("NBS", 3220, 1120, 0, "-18V"),
  jn("JD", 2990, 900),
  jn("JC1", 3050, 900),
  nl("NC1", 3050, 870, 270, "+420V"),
  c("ecap", "C33", 3050, 970, 90, "20µF", "First filter cap."),
  gnd("GC33", 3050, 1020),
  c("resistor", "R65", 3130, 900, 0, "1K", "Dropping resistor to the screens' supply.", { rating: "7W" }),
  jn("JC2", 3200, 900),
  nl("NC2", 3200, 870, 270, "+350V"),
  c("ecap", "C34", 3200, 970, 90, "20µF", "Filter cap for the screens' supply."),
  gnd("GC34", 3200, 1020),
  jn("JC2b", 3280, 900),
  c("resistor", "R66", 3280, 970, 90, "14K", "Bleeder: steadies the supplies after it.", { rating: "15W" }),
  gnd("GR66", 3280, 1020),
  c("resistor", "R67", 3350, 900, 0, "3K", "Dropping resistor to the +265V supply.", { rating: "7W" }),
  jn("JC3", 3420, 900),
  nl("NC3", 3420, 870, 270, "+265V"),
  c("ecap", "C35", 3420, 970, 90, "40µF", "Filter cap for the +265V supply."),
  gnd("GC35", 3420, 1020),
  jn("JC3b", 3490, 900),
  c("resistor", "R68", 3560, 900, 0, "4.7K", "Dropping resistor to the preamp's supply.", { rating: "2W" }),
  jn("JC4", 3630, 900),
  nl("NC4", 3630, 870, 270, "+250V"),
  c("ecap", "C36", 3630, 970, 90, "20µF", "Filter cap for the preamp's supply."),
  gnd("GC36", 3630, 1020),
  c("resistor", "R69", 3560, 1080, 0, "10K", "Dropping resistor to the tremolo's supply.", { rating: "7W" }),
  jn("JC5", 3630, 1080),
  c("ecap", "C37", 3630, 1150, 90, "20µF", "Filter cap for the tremolo's supply."),
  gnd("GC37", 3630, 1200),
  nl("NC5", 3670, 1080, 0, "+175V"),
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

/** One channel's wiring, from its jacks to its mixing resistor */
const channelWires = (n: string, j: [string, string], r: number, cap: number, v: string, vol: string, tre: string, bass: string, mixEnd: (string | [number, number])[], y: number): Wire[] => {
  const R = (i: number) => `R${r + i}`;
  const C = (i: number) => `C${cap + i}`;
  const y0 = y;
  return [
    ...run(`${j[0]}.T`, R(0), `JA${n}`, `JG${n}`, `${v}A.G`),
    ...run(`${j[0]}.S`, `G2${n}`),
    ...run(`${j[1]}.T`, R(1), [270, y0 + 120], `JA${n}`),
    ...run(`${j[1]}.S`, `G3${n}`),
    ...run(`JA${n}`, [270, y0 - 100], `~${j[0]}S`, `~${j[1]}S`, `G1${n}`),
    ...run(`JG${n}`, R(2), `G4${n}`),
    ...run(`N1${n}`, `JB${n}`, R(3), `JP${n}`, `${v}A.P`),
    ...run(`JB${n}`, [350, y0 - 180], C(0), [350, y0 - 70], `JP${n}`),
    ...run(`${v}A.K`, `JK${n}`, R(4), `G5${n}`),
    ...run(`JK${n}`, [n === "n" ? 490 : 470, y0 + 60], C(1), `G6${n}`),
    ...(n === "n" ? run(`JP${n}`, C(2), `JT${n}`) : run(`JP${n}`, C(2), "JR7", `JT${n}`)),
    ...run(`JT${n}`, `${tre}.ccw`),
    ...run(`${tre}.cw`, `JT2${n}`, C(3), `G7${n}`),
    ...run(`${tre}.w`, [620, y0 + 10], [620, y0 + 60], `JT2${n}`),
    ...run(`JT${n}`, [580, y0 - 140], `${bass}.cw`),
    ...run(`${bass}.w`, [670, y0 - 110], [720, y0 - 110], `JV${n}`),
    ...run(`${bass}.ccw`, `JV${n}`, [760, y0 - 140], `JM${n}`),
    ...run(`JT${n}`, C(4), `JM${n}`, `${vol}.cw`),
    ...run(`${vol}.ccw`, `G8${n}`),
    ...run(`JM${n}`, [850, y0 - 70], R(5), `JW${n}`),
    ...run(`${vol}.w`, `JW${n}`, `JF1${n}`, R(6), `JF2${n}`, R(7), `JF3${n}`, `${v}B.G`),
    ...run(`JF1${n}`, [910, y0 - 20], C(5), [1150, y0 - 20], `JF3${n}`),
    ...run(`JF2${n}`, C(6), `G9${n}`),
    ...run(`N2${n}`, R(8), `JP2${n}`, `${v}B.P`),
    ...run(`${v}B.K`, `JK2${n}`, R(9), `G10${n}`),
    ...run(`JK2${n}`, [1320, y0 + 110], C(7), `G11${n}`),
    ...run(`JP2${n}`, R(10), ...mixEnd),
  ];
};

const wires: Wire[] = [
  ...channelWires("n", ["J1", "J2"], 1, 1, "V1", "VR1", "VR2", "VR3", [[1480, 180], "JMX"], 200),
  ...channelWires("r", ["J3", "J4"], 12, 9, "V2", "VR4", "VR6", "VR5", ["JMR"], 760),
  // Mixing and photocell
  ...run("JMX", "R23", "JMR", "C17", "P1.a"),
  ...run("P1.b", [1820, 760], "GP1"),
  ...run("P1.l1", [2020, 740], "NP1"),
  ...run("P1.l2", [2000, 760], "V5B.P"),
  // Voltage amp and phase inverter
  ...run("JMX", "C18", "JG6", "V6A.G"),
  ...run("JG6", "R24", "GR24"),
  ...run("N6A", "R25", "JP6", "V6A.P"),
  ...run("V6A.K", "JK6", "R26", "JFB", "R27", "GR27"),
  ...run("JK6", [1790, 400], "C19", "JFB2"),
  ...run("JFB", "JFB2", [1830, 520], [1830, 660], "R28", "JFS"),
  ...run("JP6", "C20", "JG7", "V6B.G"),
  ...run("N6B", "R29", "JPP", "V6B.P"),
  ...run("V6B.K", "JKP", "R30", "JT", "R32", "GR32"),
  ...run("JG7", "R31", [1870, 430], "JT"),
  ...run("JPP", "C21", "JGA", "R35", "V7.G1"),
  ...run("JKP", [2010, 320], [2010, 450], "C22", "JGB", "R36", "V8.G1"),
  // Power stage
  ...run("JGA", "R33", "JBI", "R34", "JGB"),
  ...run("JBI", "NBI"),
  ...run("V7.K", "R37", "VR11.cw"),
  ...run("VR11.ccw", "R38", "V8.K"),
  ...run("VR11.w", "GVR11"),
  ...run("V7.G2", [2420, 140], "R39", "JSC", "R40", [2420, 460], "V8.G2"),
  ...run("JSC", "NSC"),
  ...run("V7.P", [2320, 60], [2630, 60], [2630, 280], "T3.P1"),
  ...run("V8.P", [2320, 540], [2630, 540], [2630, 320], "T3.P2"),
  ...run("NOT", "T3.CT"),
  ...run("T3.S0", [2780, 320], "GT3"),
  ...run("T3.S4", "JSP", "SPK1.+"),
  ...run("JSP", [2830, 240], [3040, 240], [3040, 300], "SPK2.+"),
  ...run("SPK1.-", [2900, 340], "GS1"),
  ...run("SPK2.-", [3040, 340], "GS2"),
  ...run("JSP", "JFS", "J5.T"),
  ...run("J5.S", "GJ5"),
  // Reverb drive
  ...run("JR7", "VR7.cw"),
  ...run("VR7.ccw", "GVR7"),
  ...run("VR7.w", [120, 1040], [120, 1300], "V5A.G"),
  ...run("N5A", "R41", "JP5", "V5A.P"),
  ...run("V5A.K", "JK5", "R42", "GR42"),
  ...run("JK5", [270, 1360], "C23", "GC23"),
  ...run("JP5", "C24", "JG3", "V3A.G"),
  ...run("JG3", "R43", "GR43"),
  ...run("V3A.K", "JK3", "R44", "GR44"),
  ...run("JK3", [510, 1290], "C25", "GC25"),
  ...run("NT2", [440, 1160], "T2.P1"),
  ...run("T2.P2", [440, 1180], "V3A.P"),
  ...run("T2.S1", "RV.in"),
  ...run("T2.S2", "GT2"),
  // Reverb recovery
  ...run("RV.out", "R45", "JG4", "V4A.G"),
  ...run("JG4", "R46", "GR46"),
  ...run("N4A", "R47", "JP4", "V4A.P"),
  ...run("V4A.K", "R48", "GR48"),
  ...run("JP4", "C26", "JRV", "~R49", "JF3r"),
  ...run("JRV", [1150, 1410], [980, 1410], [980, 1470], "SW2.A"),
  // Reverb light and footswitches
  ...run("NL", "JL1", "JL2", "NE1", "JL3", "R51", "V3B.P"),
  ...run("JL1", "R50", [770, 1270], "JL3"),
  ...run("V3B.K", "GV3B"),
  ...run("V3B.G", "JGL", "SW2.B"),
  ...run("JGL", "R52", "NRL"),
  ...run("SW2.C", "JSG", "GSG"),
  ...run("JSG", [1120, 1600], "SW3", "JTF"),
  // Tremolo
  ...run("JPT", "~C28", "JOA", [1270, 1220], "R53", "GR53"),
  ...run("JOA", "C27", "JOB", "R54", "VR9.cw"),
  ...run("VR9.ccw", "JV9", "GV9"),
  ...run("VR9.w", [1400, 1480], [1400, 1520], "JV9"),
  ...run("JOB", "C29", "JGT", "V4B.G"),
  ...run("JGT", "R55", "JTF", "R56", "NTF"),
  ...run("V4B.K", "GV4B"),
  ...run("N4B", "R57", "JPT", "V4B.P"),
  ...run("JPT", "JPT2", "C30", "R61", [1890, 1220], "VR8.cw"),
  ...run("JPT2", "~NE2", [1660, 1040], "R58", "JDV"),
  ...run("NDV", "R59", "JDV", "R60", "GR60"),
  ...run("VR8.ccw", "GVR8"),
  ...run("VR8.w", "V5B.G"),
  ...run("V5B.K", "VR10.cw"),
  ...run("VR10.ccw", "JV10", "R62", "GR62"),
  ...run("VR10.w", [2040, 1380], [2040, 1430], "JV10"),
  // Mains
  ...run("AC.L", "JO1", "F1", "SW1.A"),
  ...run("AC.N", [2230, 1010], "JO2", "JN1", "JN2", [2690, 1160], [2690, 1060], "T1.P2"),
  ...run("JO1", [2260, 1230], "OUT.a"),
  ...run("JO2", [2230, 1250], "OUT.b"),
  ...run("GC31", "C31", "SW1.B"),
  ...run("SW1.A2", "JH1", "JH2", [2510, 1060], "SW1.B2"),
  ...run("SW1.A3", "JH2"),
  ...run("JH1", [2510, 940], "JH3", [2690, 940], [2690, 1040], "T1.P1"),
  ...run("JH3", "PL", "JN2"),
  ...run("SW1.B3", [2490, 1080], "JN1"),
  // Power supply
  ...run("T1.HVCT", "GHV"),
  ...run("T1.HCT", "GHT"),
  ...run("T1.H1", [2850, 1060], [2850, 1210], "HT.a"),
  ...run("T1.H2", [2830, 1100], [2830, 1230], "HT.b"),
  ...run("T1.HV1", [2850, 990], [2850, 900], "D1"),
  ...run("T1.HV2", "JHV", [2870, 970], "D2"),
  ...run("JHV", [2870, 1120], "R63", "D3.k"),
  ...run("D3.a", "JBS", "JBS2", "NBS"),
  ...run("JBS", "R64", "GR64"),
  ...run("JBS2", "~C32", "GC32"),
  ...run("D1.k", "JD", "JC1", "R65", "JC2", "JC2b", "R67", "JC3", "JC3b", "R68", "JC4", "C36", "GC36"),
  ...run("D2.k", [2990, 970], "JD"),
  ...run("NC1", "JC1", "C33", "GC33"),
  ...run("NC2", "JC2", "C34", "GC34"),
  ...run("JC2b", "R66", "GR66"),
  ...run("NC3", "JC3", "C35", "GC35"),
  ...run("NC4", "JC4"),
  ...run("JC3b", [3490, 1080], "R69", "JC5", "C37", "GC37"),
  ...run("JC5", "NC5"),
];

const schematic: Schematic = {
  title: "Gibson Super 20 Medalist",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 2180, y: 1400, width: 620, text: "Heaters (6.3V AC, center tap grounded): 6EU7 pins 1 and 2; 12AU7 and 12AX7 pin 9 and pins 4 + 5; 7591 pins 2 and 7." },
    { id: "a2", x: 2180, y: 1480, width: 620, text: "The sheet marks five multi-pin plugs (P&S 1 to 5) between the chassis, control panel, footswitch and speakers. They aren't drawn here. All voltages are the sheet's, measured to ground with a Simpson 260 meter." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-super-20-medalist",
  name: "Super 20 Medalist",
  maker: "Gibson",
  family: "Medalist",
  code: "Super Medalist",
  years: "Late 1960s",
  era: "60s Medalist",
  summary:
    "A two-channel 2×12 combo with reverb and tremolo, from Gibson's late-60s Medalist line. A pair of fixed-bias 7591s, a cathodyne phase inverter and a solid-state rectifier. Each channel has treble, bass and volume followed by a fixed mid-cut filter; the tremolo is a photocell driven by its own tube, and the footswitch lights a neon lamp for each effect.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a clear one-page schematic whose title block reads \"Gibson Super Medalist, Dwg. No. 1\"; \"Super 20\" comes from the file name. The R and C numbers are ours. Check first: V4, which the tube chart appears to print as 6AU7: its pins and heater wiring are a 6EU7's, so it is shown as one; and C1 (330) against C9 (300), which differ between otherwise alike channels. The voltage chart gives V3 pin 2 as +2.5V, which looks like a reading through the meter with the reverb switched off. The sheet has no type for D3 or the neon lamps, and no transformer part numbers. Years are not on the sheet. There is no layout, only a tube placement chart.",
  sources: [{ file: "Amps1/Gibson/Medalist/Super 20 Medalist.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 35W (not on the sheet)",
    preamp: "3 × 6EU7, 2 × 12AU7, 1 × 12AX7 (voltage amp and phase inverter)",
    powerTubes: "2 × 7591 (push-pull, fixed bias)",
    rectifier: "Solid-state (Semtech SA-1045)",
    bias: "fixed",
    controls: "Normal: Volume, Treble, Bass. Reverb: Volume, Treble, Bass, Reverb. Tremolo: Depth, Speed. Reverb and tremolo footswitches",
    speaker: "2 × 12\" (8Ω each, 4Ω load)",
    difficulty: 4,
    buildHours: "35–50",
    approxCost: "$800–1200",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "7591",
    powerTubeCount: 2,
    deathCap: true,
    board: "turret",
    extraSteps: [
      {
        title: "Reverb and tremolo",
        body: "Keep the spring unit away from T1, and wire its output to R45 with shielded cable. P1 needs a lamp that suits V5B: set VR10 so the lamp just glows with the depth control at zero, then check that the tremolo swings evenly.",
      },
      {
        title: "Leave out the polarity switch",
        body: "With a grounded cord, C31 and the switch's second pole aren't needed: use a plain on-off switch, and put any AC outlet after the fuse.",
        warning: "C31 connects the mains to the chassis. Don't fit it.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "7591",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "5",
    adjust: "fixed-resistor",
    typicalGridBias: "-18V",
  }),
  mods: [
    {
      title: "Restore the mids",
      body: "C7 and C15, between the resistors after each volume control, scoop out the mids. Lift one end of each for a fuller, louder sound.",
      patch: { removeParts: ["C7", "C15", "G9n", "G9r"] },
    },
    {
      title: "Adjustable bias",
      body: "The bias is set by R63 and R64, with no adjustment. Replace R64 with a 10K resistor and a 25K trimmer wired as a variable resistor, and set each tube's current by the voltage across R37 and R38. Start with the trimmer at full resistance, which is the coldest setting.",
    },
  ],
  extraBom: standardHardware({
    board: "turret",
    noval: 6,
    octal: 2,
    knobs: 9,
    extra: [
      { item: "Input jacks with an isolated switch", qty: 4 },
      { item: "External speaker jack", qty: 1 },
      { item: "Two-button footswitch + cable", qty: 1 },
      { item: "Spring reverb unit to suit T2", qty: 1 },
      { item: "Neon lamps and holders", qty: 3 },
    ],
  }),
  schematic,
};

export default entry;
