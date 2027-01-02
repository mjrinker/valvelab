/**
 * Gibson Duo Medalist: transcribed from the one-page schematic Amps1/Gibson/Medalist/Duo Medalist.pdf,
 * whose title block reads "Gibson Duo-Medalist A".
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
const power = { pinNums: { P: "3", G1: "6", G2: "4, 8", K: "5" }, voltages: { P: "+400V", G2: "+340V", K: "+1V" } };

/** The two channels are alike up to the mixing resistors: same drawing, `y` lower down, with their own part numbers and values */
interface Channel { n: string; y: number; j: [string, string]; r: number; cap: number; v: string; vol: string; tre: string; bass: string; cc: string; mix: string; name: string; }
const channel = ({ n, y, j, r, cap, v, vol, tre, bass, cc, mix, name }: Channel): Part[] => {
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
    c("triode", `${v}A`, 420, y, 0, "6EU7", `${name} input preamp.`, { pinNums: firstHalf, voltages: { P: "+150V", K: "+1.2V" } }),
    nl(`N1${n}`, 420, y - 200, 270, "+240/270V"),
    jn(`JB${n}`, 420, y - 180),
    c("resistor", R(3), 420, y - 130, 90, "100K", `${v}A plate load.`),
    c("capacitor", C(0), 350, y - 130, 90, "300pF", `Across ${v}A's plate load: trims the very highest frequencies.`),
    jn(`JP${n}`, 420, y - 70),
    jn(`JK${n}`, 420, y + 60),
    c("resistor", R(4), 420, y + 120, 90, "1.5K", `${v}A cathode bias resistor.`),
    gnd(`G5${n}`, 420, y + 170),
    c("ecap", C(1), 490, y + 120, 90, "1µF", `${v}A cathode bypass cap: a small value, so it thins the deepest bass.`),
    gnd(`G6${n}`, 490, y + 170),
    c("capacitor", C(2), 500, y - 70, 0, cc, "Coupling cap to the tone controls."),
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
    c("resistor", R(5), 850, y - 10, 90, "220K", n === "n" ? "From the top of the volume control to its wiper." : "In series with the reverb control. The sheet draws its lower lead straight across the volume control's wiper line, with no dot."),
    ...(n === "n" ? [jn("JWn", 850, y + 50), c("resistor", "R26", 850, y + 120, 90, "470K", "To ground from the volume control's wiper."), gnd("GR26", 850, y + 170)] : []),
    jn(`JF1${n}`, 900, y + 50),
    c("resistor", R(6), 940, y + 50, 0, "470K", `With ${C(5)}, the first part of a fixed filter that cuts the bass and mids.`),
    jn(`JFM${n}`, 980, y + 50),
    c("resistor", R(7), 1020, y + 50, 0, "220K", `With ${R(8)}, ${C(6)} and ${C(7)}, a fixed mid cut.`),
    jn(`JF2${n}`, 1060, y + 50),
    c("resistor", R(8), 1100, y + 50, 0, "220K", "Part of the fixed mid cut."),
    jn(`JF3${n}`, 1150, y + 50),
    c("capacitor", C(5), 940, y - 20, 0, "330pF", `Across ${R(6)}: lets the highs past.`),
    jn(`JFU${n}`, 980, y - 20),
    c("capacitor", C(6), 1060, y - 20, 0, "470pF", "Part of the fixed mid cut: lets the highs past."),
    c("capacitor", C(7), 1060, y + 120, 90, ".0068µF", "Part of the fixed mid cut."),
    gnd(`G9${n}`, 1060, y + 170),
    c("triode", `${v}B`, 1250, y + 50, 0, "6EU7", `${name} isolation preamp: the second gain stage, before the channels mix.`, { pinNums: secondHalf, voltages: { P: "+150V", K: "+1.2V" } }),
    nl(`N2${n}`, 1250, y - 140, 270, "+240/270V"),
    c("resistor", R(9), 1250, y - 90, 90, "100K", `${v}B plate load.`),
    jn(`JP2${n}`, 1250, y - 20),
    jn(`JK2${n}`, 1250, y + 110),
    c("resistor", R(10), 1250, y + 170, 90, "1.5K", `${v}B cathode bias resistor.`),
    gnd(`G10${n}`, 1250, y + 220),
    c("ecap", C(8), 1320, y + 170, 90, "1µF", `${v}B cathode bypass cap.`),
    gnd(`G11${n}`, 1320, y + 220),
    c("resistor", R(11), 1380, y - 20, 0, mix, `${name} channel mixing resistor.`),
  ];
};

const parts: Part[] = [
  ...channel({ n: "n", y: 200, j: ["J1", "J2"], r: 1, cap: 1, v: "V1", vol: "VR3", tre: "VR2", bass: "VR1", cc: ".01µF", mix: "150K", name: "Normal" }),
  ...channel({ n: "r", y: 760, j: ["J3", "J4"], r: 13, cap: 10, v: "V2", vol: "VR4", tre: "VR6", bass: "VR5", cc: ".0068µF", mix: "18K", name: "Reverb" }),

  /* ---- Mixing and tremolo photocell ---- */
  jn("JMX", 1480, 330),
  c("resistor", "R25", 1480, 540, 90, "100K", "Joins the two channels: the tremolo acts fully on the reverb channel, and much less on the normal one."),
  jn("JMR", 1480, 740),
  c("capacitor", "C19", 1580, 740, 0, ".22µF", "Connects the reverb channel's signal to the tremolo photocell."),
  c("block", "P1", 1900, 750, 0, "Photocell", "Tremolo photocell: a light-dependent resistor and a lamp in one case. As the lamp lights, it shunts the signal to ground.", { blockPins: [{ name: "a", side: "L", label: "LDR" }, { name: "b", side: "L", label: "LDR" }, { name: "l1", side: "R", label: "lamp" }, { name: "l2", side: "R", label: "lamp" }] }),
  gnd("GP1", 1820, 800),
  nl("NP1", 2020, 710, 270, "+180V"),

  /* ---- Voltage amp and phase inverter ---- */
  c("capacitor", "C20", 1560, 330, 0, ".047µF", "Coupling cap to V6A, after the phono plug between the two chassis."),
  jn("JPH", 1510, 330),
  c("switch", "SW4", 1510, 260, 90, "On plug", "Switch on the phono plug between the two chassis: grounds the power amp's input when the plug is out.", { panel: "" }),
  gnd("GSW4", 1510, 220, 180),
  jn("JG6", 1630, 330),
  c("resistor", "R27", 1630, 410, 90, "100K", "V6A grid-leak resistor."),
  gnd("GR27", 1630, 460),
  c("triode", "V6A", 1720, 330, 0, "12AX7", "Voltage amp. Feedback from the speaker comes in at the bottom of its cathode resistor.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+200V", K: "+1.5V" } }),
  nl("N6A", 1720, 140, 270, "+300V"),
  c("resistor", "R28", 1720, 190, 90, "100K", "V6A plate load."),
  jn("JP6", 1720, 250),
  jn("JK6", 1720, 400),
  c("resistor", "R29", 1720, 460, 90, "1.5K", "V6A cathode bias resistor."),
  c("ecap", "C21", 1790, 460, 90, "25µF", "V6A cathode bypass cap."),
  jn("JFB", 1720, 520),
  jn("JFB2", 1790, 520),
  c("resistor", "R30", 1720, 570, 90, "47", "Takes the feedback: with R31, it sets how much."),
  gnd("GR30", 1720, 620),
  c("resistor", "R31", 1980, 660, 0, "1K", "Negative feedback from the speaker to V6A's cathode."),
  c("capacitor", "C22", 1800, 250, 0, ".002µF", "Coupling cap to the phase inverter."),
  jn("JG7", 1870, 250),
  c("triode", "V6B", 1960, 250, 0, "12AX7", "Phase inverter (cathodyne): equal and opposite signals at its plate and cathode.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+257V", K: "+65V" } }),
  nl("N6B", 1960, 40, 270, "+300V"),
  c("resistor", "R32", 1960, 90, 90, "56K", "V6B plate load."),
  jn("JPP", 1960, 150),
  jn("JKP", 1960, 320),
  c("resistor", "R33", 1960, 380, 90, "1K", "V6B cathode bias resistor."),
  c("resistor", "R34", 1870, 360, 90, "1M", "V6B grid leak, returned to the cathode divider for bias."),
  jn("JT", 1960, 430),
  c("resistor", "R35", 1960, 480, 90, "56K", "V6B cathode load."),
  gnd("GR35", 1960, 530),
  c("capacitor", "C23", 2050, 150, 0, ".1µF", "Coupling cap to V7."),
  c("capacitor", "C24", 2060, 450, 0, ".1µF", "Coupling cap to V8."),

  /* ---- Power stage ---- */
  jn("JGA", 2130, 150),
  jn("JGB", 2130, 450),
  c("resistor", "R36", 2130, 220, 90, "220K", "V7 grid-leak resistor, to the bias supply."),
  jn("JBI", 2130, 300),
  nl("NBI", 2160, 300, 0, "-15V"),
  c("resistor", "R37", 2130, 380, 90, "220K", "V8 grid-leak resistor, to the bias supply."),
  c("resistor", "R38", 2210, 150, 0, "1.5K", "V7 grid stopper."),
  c("resistor", "R39", 2210, 450, 0, "1.5K", "V8 grid stopper."),
  c("pentode", "V7", 2320, 150, 0, "7591", "One of two push-pull power tubes, fixed bias. Its suppressor is joined to its cathode inside the tube.", power),
  c("pentode", "V8", 2320, 450, 180, "7591", "One of two push-pull power tubes, fixed bias. Its suppressor is joined to its cathode inside the tube.", { ...flip, ...power }),
  c("resistor", "R40", 2320, 220, 90, "10", "V7 cathode resistor: the chart gives +1V across it, which is 100mA and looks high."),
  c("pot", "VRB", 2320, 290, 270, "100", "Balance adjust (100Ω): shifts cathode current from one power tube to the other, to balance them.", { ref: "VR4B", panel: "Balance", ...wiperLeft }),
  gnd("GVRB", 2280, 290, 90),
  c("resistor", "R41", 2320, 360, 90, "10", "V8 cathode resistor: the chart gives +1V across it, which is 100mA and looks high."),
  c("resistor", "R42", 2420, 220, 90, "100", "V7 screen resistor."),
  jn("JSC", 2420, 300),
  nl("NSC", 2450, 300, 0, "+360V"),
  c("resistor", "R43", 2420, 380, 90, "100", "V8 screen resistor."),
  nl("NOT", 2610, 300, 180, "+400V"),
  c("xfmr", "T2", 2700, 300, 0, "Output", "Output transformer, 8Ω. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "8Ω" }] }),
  gnd("GT2", 2780, 350),
  jn("JSP", 2830, 290),
  c("jacksw", "J5", 2950, 290, 0, "Ext.", "External speaker jack. A plug in it turns off the amp's own speaker.", { mirror: true }),
  gnd("GJ5", 2910, 350),
  c("speaker", "SPK1", 3110, 250, 0, "8Ω 12\"", "One 12\" 8Ω speaker, on a plug."),
  gnd("GS1", 3060, 310),

  /* ---- Reverb drive ---- */
  c("pot", "VR8", 850, 1040, 270, "250K", "Reverb control (250K): sets how hard the springs are driven.", { panel: "Reverb", ...wiperLeft }),
  gnd("GVR8", 850, 1090),
  c("triode", "V5A", 200, 1300, 0, "12AU7", "Reverb preamp.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+100V", K: "+4.6V" } }),
  nl("N5A", 200, 1110, 270, "+240/270V"),
  c("resistor", "R44", 200, 1160, 90, "100K", "V5A plate load."),
  jn("JP5", 200, 1230),
  jn("JK5", 200, 1360),
  c("resistor", "R45", 200, 1420, 90, "3.3K", "V5A cathode bias resistor."),
  gnd("GR45", 200, 1470),
  c("ecap", "C25", 270, 1420, 90, "1µF", "V5A cathode bypass cap."),
  gnd("GC25", 270, 1470),
  c("capacitor", "C26", 270, 1230, 0, ".001µF", "Coupling cap to the reverb driver. Its small value keeps bass out of the springs."),
  jn("JG3", 340, 1230),
  c("resistor", "R46", 340, 1310, 90, "220K", "V3A grid-leak resistor."),
  gnd("GR46", 340, 1360),
  c("triode", "V3A", 440, 1230, 0, "12AU7", "Reverb driver.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+280V", K: "+9V" } }),
  jn("JK3", 440, 1290),
  c("resistor", "R47", 440, 1350, 90, "820", "V3A cathode bias resistor."),
  gnd("GR47", 440, 1400),
  c("capacitor", "C27", 510, 1350, 90, ".18µF", "V3A cathode bypass."),
  gnd("GC27", 510, 1400),
  nl("NT3", 440, 1130, 270, "+300V"),
  c("xfmr", "T3", 540, 1170, 0, "Reverb", "Reverb transformer: matches V3A to the spring unit. The sheet gives no part number.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Pri." }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  gnd("GT3", 610, 1180, 270),
  c("block", "RV", 730, 1160, 0, "Reverb springs", "Reverb spring unit, on plug-in leads.", { ref: "RV1", blockPins: [{ name: "in", side: "L", label: "in" }, { name: "out", side: "R", label: "out" }] }),

  /* ---- Reverb recovery ---- */
  c("resistor", "R48", 870, 1160, 0, "100K", "In series with V4A's grid."),
  jn("JG4", 930, 1160),
  c("resistor", "R49", 930, 1240, 90, "220K", "V4A grid-leak resistor."),
  gnd("GR49", 930, 1290),
  c("triode", "V4A", 1020, 1160, 0, "6EU7", "Reverb amp: recovers the signal from the springs.", { pinNums: firstHalf }),
  nl("N4A", 1020, 1000, 270, "+240/270V"),
  c("resistor", "R50", 1020, 1040, 90, "100K", "V4A plate load."),
  jn("JP4", 1020, 1100),
  c("resistor", "R51", 1020, 1250, 90, "1.5K", "V4A cathode bias resistor."),
  gnd("GR51", 1020, 1300),
  c("capacitor", "C28", 1090, 1100, 0, ".001µF", "Coupling cap for the reverb signal."),
  jn("JRV", 1150, 1100),
  c("resistor", "R52", 1150, 920, 90, "470K", "Mixes the reverb into the channel at V2B's grid."),

  /* ---- Reverb light and footswitches ---- */
  nl("NL", 630, 1240, 270, "+240/270V"),
  jn("JL1", 630, 1270),
  jn("JL2", 630, 1330),
  c("resistor", "R53", 700, 1270, 0, "470K", "Across the reverb light."),
  c("lamp", "NE1", 700, 1330, 0, "Neon", "Reverb light: on with the reverb."),
  jn("JL3", 770, 1330),
  c("resistor", "R54", 770, 1400, 90, "18K", "In series with the reverb light."),
  c("triode", "V3B", 770, 1490, 0, "12AU7", "Reverb light driver: conducts when the footswitch grounds its grid.", { mirror: true, pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+40/200V" } }),
  gnd("GV3B", 770, 1550),
  jn("JGL", 880, 1490),
  c("resistor", "R55", 880, 1560, 90, "330K", "Holds V3B cut off when the reverb is off."),
  nl("NRL", 880, 1610, 90, "-15V"),
  c("spdt", "SW2", 1040, 1480, 0, "Footswitch", "Reverb footswitch: \"on\" grounds V3B's grid, which lights the reverb light; off grounds the reverb signal.", { mirror: true, panel: "" }),
  jn("JSG", 1120, 1480),
  gnd("GSG", 1160, 1480, 270),
  c("switch", "SW3", 1290, 1600, 0, "Footswitch", "Tremolo footswitch: closed, it takes the -15V off V4B's grid and the tremolo runs.", { panel: "" }),

  /* ---- Tremolo ---- */
  c("resistor", "R56", 1270, 1290, 90, "390K", "Tremolo oscillator: phase-shift resistor."),
  gnd("GR56", 1270, 1340),
  jn("JOA", 1360, 1220),
  c("capacitor", "C29", 1360, 1270, 90, ".002µF", "Tremolo oscillator: phase-shift cap."),
  jn("JOB", 1360, 1320),
  c("resistor", "R57", 1360, 1390, 90, "100K", "Sets the fastest tremolo speed."),
  c("pot", "VR9", 1360, 1480, 90, "1.5M", "Tremolo speed control (1.5M).", { panel: "Speed" }),
  jn("JV9", 1360, 1520),
  gnd("GV9", 1360, 1540),
  c("capacitor", "C30", 1470, 1220, 0, ".022µF", "Tremolo oscillator: phase-shift cap, from V4B's plate."),
  c("capacitor", "C31", 1420, 1320, 0, ".01µF", "Tremolo oscillator: phase-shift cap."),
  jn("JGT", 1490, 1320),
  c("resistor", "R58", 1490, 1400, 90, "4.7M", "V4B grid leak, to the footswitch."),
  jn("JTF", 1490, 1600),
  c("resistor", "R59", 1490, 1660, 90, "330K", "Holds the oscillator cut off when the tremolo is off."),
  nl("NTF", 1490, 1710, 90, "-15V"),
  c("triode", "V4B", 1590, 1320, 0, "6EU7", "Tremolo oscillator.", { pinNums: secondHalf, voltages: { P: "+150/170V" } }),
  gnd("GV4B", 1590, 1380),
  nl("N4B", 1590, 1110, 270, "+180V"),
  c("resistor", "R60", 1590, 1160, 90, "150K", "V4B plate load."),
  jn("JPT", 1590, 1220),
  jn("JPT2", 1660, 1220),
  c("lamp", "NE2", 1660, 1130, 90, "Neon", "Tremolo light: flashes with the tremolo."),
  nl("NNE", 1660, 1080, 270, "+200V"),
  c("capacitor", "C32", 1730, 1220, 0, ".022µF", "Coupling cap to the depth control."),
  c("resistor", "R64", 1820, 1220, 0, "470K", "In series with the depth control."),
  c("pot", "VR10", 1890, 1290, 90, "250K", "Tremolo depth control (250K).", { panel: "Depth" }),
  gnd("GVR10", 1890, 1340),
  c("triode", "V5B", 2000, 1290, 0, "12AU7", "Tremolo driver: lights the lamp in P1.", { pinNums: { P: "6", G: "7", K: "8" } }),
  c("pot", "VR11", 2000, 1380, 90, "500", "Tremolo depth trimmer (500Ω): sets the lamp's brightness.", { panel: "Depth Adj." }),
  jn("JV10", 2000, 1430),
  gnd("GVR11", 2000, 1460),

  /* ---- Mains ---- */
  c("block", "AC", 2160, 1000, 0, "AC plug", "Original 2-prong cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  jn("JO1", 2260, 990),
  jn("JO2", 2230, 1160),
  c("block", "OUT", 2360, 1240, 0, "Utility socket", "Outlet for other equipment, not fused or switched. Use a grounded outlet, after the fuse, or leave it out.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  c("fuse", "F1", 2320, 990, 0, "3A", "Mains fuse, slow-blow."),
  c("mswitch", "SW1", 2440, 990, 0, "Polarity", "On/off polarity switch: off, or on with C33 to one side of the line or the other.", { poles: 2, throws: 3, throwNames: ["Off", "On", "On"] }),
  c("capacitor", "C33", 2350, 1060, 0, ".022µF", "Line to chassis: a \"death cap\". If it shorts, the chassis is live. Leave it out of any build."),
  gnd("GC33", 2310, 1060, 90),
  jn("JH1", 2510, 990),
  jn("JH2", 2510, 1010),
  jn("JH3", 2610, 940),
  c("lamp", "PL", 2610, 1050, 90, "Neon", "Pilot light."),
  jn("JN1", 2490, 1160),
  jn("JN2", 2610, 1160),

  /* ---- Power supply ---- */
  c("xfmr", "T1", 2760, 1050, 0, "Power", "Power transformer. The sheet gives no part number or secondary voltages, and shows no center tap or ground on the heater winding.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "6.3V" }] }),
  gnd("GHV", 2820, 1020, 270),
  c("block", "HT", 2960, 1220, 0, "V1–V8 heaters", "Heaters of all eight tubes, 6.3V AC.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  c("diode", "D1", 2920, 900, 0, "SA-1045", "Rectifier diode. D1 and D2 are one three-lead part, a Semtech SA-1045."),
  c("diode", "D2", 2920, 970, 0, "SA-1045", "Rectifier diode. D1 and D2 are one three-lead part, a Semtech SA-1045."),
  jn("JHV", 2870, 1040),
  c("resistor", "R65", 2950, 1120, 0, "120K", "Drops one side of the high voltage for the bias supply."),
  c("diode", "D3", 3030, 1120, 180, "Diode", "Bias rectifier. The sheet gives no type."),
  jn("JBS", 3090, 1120),
  c("resistor", "R66", 3090, 1190, 90, "18K", "With R65, sets the bias voltage."),
  gnd("GR66", 3090, 1240),
  jn("JBS2", 3170, 1120),
  c("ecap", "C34", 3170, 1190, 270, "100µF", "Bias filter cap. Its + lead goes to ground."),
  gnd("GC34", 3170, 1240),
  nl("NBS", 3220, 1120, 0, "-15V"),
  jn("JD", 2990, 900),
  jn("JC1", 3050, 900),
  nl("NC1", 3050, 870, 270, "+400V"),
  c("ecap", "C35", 3050, 970, 90, "20µF", "First filter cap."),
  gnd("GC35", 3050, 1020),
  c("resistor", "R67", 3130, 900, 0, "1K", "Dropping resistor to the screens' supply.", { rating: "7W" }),
  jn("JC2", 3200, 900),
  nl("NC2", 3200, 870, 270, "+360V"),
  c("ecap", "C36", 3200, 970, 90, "20µF", "Filter cap for the screens' supply."),
  gnd("GC36", 3200, 1020),
  jn("JC2b", 3280, 900),
  c("resistor", "R62", 3280, 960, 90, "150K", "With R63, divides the supply for the tremolo light."),
  jn("JDV", 3280, 1020),
  c("resistor", "R63", 3280, 1080, 90, "220K", "With R62, divides the supply for the tremolo light."),
  gnd("GR63", 3280, 1130),
  c("resistor", "R61", 3350, 1020, 0, "47K", "In series with the tremolo light."),
  nl("NC6", 3390, 1020, 0, "+200V"),
  c("resistor", "R68", 3490, 900, 0, "3K", "Dropping resistor to the +300V supply.", { rating: "7W" }),
  jn("JC3", 3560, 900),
  nl("NC3", 3560, 870, 270, "+300V"),
  c("ecap", "C37", 3560, 970, 90, "40µF", "Filter cap for the +300V supply."),
  gnd("GC37", 3560, 1020),
  jn("JC3b", 3630, 900),
  c("resistor", "R69", 3700, 900, 0, "4.7K", "Dropping resistor to the preamp's supply.", { rating: "1W" }),
  jn("JC4", 3770, 900),
  nl("NC4", 3770, 870, 270, "+240/270V"),
  c("ecap", "C38", 3770, 970, 90, "20µF", "Filter cap for the preamp's supply."),
  gnd("GC38", 3770, 1020),
  c("resistor", "R70", 3700, 1080, 0, "10K", "Dropping resistor to the tremolo's supply.", { rating: "7W" }),
  jn("JC5", 3770, 1080),
  c("ecap", "C39", 3770, 1150, 90, "20µF", "Filter cap for the tremolo's supply."),
  gnd("GC39", 3770, 1200),
  nl("NC5", 3810, 1080, 0, "+180V"),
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
    ...run(`JK${n}`, [490, y0 + 60], C(1), `G6${n}`),
    ...run(`JP${n}`, C(2), `JT${n}`),
    ...run(`JT${n}`, `${tre}.ccw`),
    ...run(`${tre}.cw`, `JT2${n}`, C(3), `G7${n}`),
    ...run(`${tre}.w`, [620, y0 + 10], [620, y0 + 60], `JT2${n}`),
    ...run(`JT${n}`, [580, y0 - 140], `${bass}.cw`),
    ...run(`${bass}.w`, [670, y0 - 110], [720, y0 - 110], `JV${n}`),
    ...run(`${bass}.ccw`, `JV${n}`, [760, y0 - 140], `JM${n}`),
    ...run(`JT${n}`, C(4), `JM${n}`, `${vol}.cw`),
    ...run(`${vol}.ccw`, `G8${n}`),
    ...(n === "n"
      ? [...run("JMn", [850, y0 - 70], R(5), "JWn", "R26", "GR26"), ...run(`${vol}.w`, "JWn", "JF1n")]
      : [...run("JMr", [850, y0 - 70], R(5), "VR8.cw"), ...run(`${vol}.w`, "JF1r")]),
    ...run(`JF1${n}`, R(6), `JFM${n}`, R(7), `JF2${n}`, R(8), `JF3${n}`, `${v}B.G`),
    ...run(`JF1${n}`, [900, y0 - 20], C(5), `JFU${n}`, C(6), [1150, y0 - 20], `JF3${n}`),
    ...run(`JFU${n}`, `JFM${n}`),
    ...run(`JF2${n}`, C(7), `G9${n}`),
    ...run(`N2${n}`, R(9), `JP2${n}`, `${v}B.P`),
    ...run(`${v}B.K`, `JK2${n}`, R(10), `G10${n}`),
    ...run(`JK2${n}`, [1320, y0 + 110], C(8), `G11${n}`),
    ...run(`JP2${n}`, R(11), ...mixEnd),
  ];
};

const wires: Wire[] = [
  ...channelWires("n", ["J1", "J2"], 1, 1, "V1", "VR3", "VR2", "VR1", [[1480, 180], "JMX"], 200),
  ...channelWires("r", ["J3", "J4"], 13, 10, "V2", "VR4", "VR6", "VR5", ["JMR"], 760),
  // Mixing and photocell
  ...run("JMX", "R25", "JMR", "C19", "P1.a"),
  ...run("P1.b", [1820, 760], "GP1"),
  ...run("P1.l1", [2020, 740], "NP1"),
  ...run("P1.l2", [2000, 760], "V5B.P"),
  // Voltage amp and phase inverter
  ...run("JMX", "JPH", "C20", "JG6", "V6A.G"),
  ...run("GSW4", "SW4", "JPH"),
  ...run("JG6", "R27", "GR27"),
  ...run("N6A", "R28", "JP6", "V6A.P"),
  ...run("V6A.K", "JK6", "R29", "JFB", "R30", "GR30"),
  ...run("JK6", [1790, 400], "C21", "JFB2"),
  ...run("JFB", "JFB2", [1830, 520], [1830, 660], "R31", [2830, 660], "JSP"),
  ...run("JP6", "C22", "JG7", "V6B.G"),
  ...run("N6B", "R32", "JPP", "V6B.P"),
  ...run("V6B.K", "JKP", "R33", "JT", "R35", "GR35"),
  ...run("JG7", "R34", [1870, 430], "JT"),
  ...run("JPP", "C23", "JGA", "R38", "V7.G1"),
  ...run("JKP", [2010, 320], [2010, 450], "C24", "JGB", "R39", "V8.G1"),
  // Power stage
  ...run("JGA", "R36", "JBI", "R37", "JGB"),
  ...run("JBI", "NBI"),
  ...run("V7.K", "R40", "VRB.cw"),
  ...run("VRB.ccw", "R41", "V8.K"),
  ...run("VRB.w", "GVRB"),
  ...run("V7.G2", [2420, 140], "R42", "JSC", "R43", [2420, 460], "V8.G2"),
  ...run("JSC", "NSC"),
  ...run("V7.P", [2320, 60], [2630, 60], [2630, 280], "T2.P1"),
  ...run("V8.P", [2320, 540], [2630, 540], [2630, 320], "T2.P2"),
  ...run("NOT", "T2.CT"),
  ...run("T2.S2", [2780, 310], "GT2"),
  ...run("T2.S1", "JSP", "J5.T"),
  ...run("J5.S", [2910, 310], "GJ5"),
  ...run("J5.SW", [2890, 270], [2890, 210], [3060, 210], [3060, 230], "SPK1.+"),
  ...run("SPK1.-", [3060, 270], "GS1"),
  // Reverb drive
  ...run("VR8.ccw", "GVR8"),
  ...run("VR8.w", [120, 1040], [120, 1300], "V5A.G"),
  ...run("N5A", "R44", "JP5", "V5A.P"),
  ...run("V5A.K", "JK5", "R45", "GR45"),
  ...run("JK5", [270, 1360], "C25", "GC25"),
  ...run("JP5", "C26", "JG3", "V3A.G"),
  ...run("JG3", "R46", "GR46"),
  ...run("V3A.K", "JK3", "R47", "GR47"),
  ...run("JK3", [510, 1290], "C27", "GC27"),
  ...run("NT3", [440, 1160], "T3.P1"),
  ...run("T3.P2", [440, 1180], "V3A.P"),
  ...run("T3.S1", "RV.in"),
  ...run("T3.S2", "GT3"),
  // Reverb recovery
  ...run("RV.out", "R48", "JG4", "V4A.G"),
  ...run("JG4", "R49", "GR49"),
  ...run("N4A", "R50", "JP4", "V4A.P"),
  ...run("V4A.K", "R51", "GR51"),
  ...run("JP4", "C28", "JRV", "~R52", "JF3r"),
  ...run("JRV", [1150, 1410], [980, 1410], [980, 1470], "SW2.A"),
  // Reverb light and footswitches
  ...run("NL", "JL1", "JL2", "NE1", "JL3", "R54", "V3B.P"),
  ...run("JL1", "R53", [770, 1270], "JL3"),
  ...run("V3B.K", "GV3B"),
  ...run("V3B.G", "JGL", "SW2.B"),
  ...run("JGL", "R55", "NRL"),
  ...run("SW2.C", "JSG", "GSG"),
  ...run("JSG", [1120, 1600], "SW3", "JTF"),
  // Tremolo
  ...run("JPT", "~C30", "JOA", [1270, 1220], "R56", "GR56"),
  ...run("JOA", "C29", "JOB", "R57", "VR9.cw"),
  ...run("VR9.ccw", "JV9", "GV9"),
  ...run("VR9.w", [1400, 1480], [1400, 1520], "JV9"),
  ...run("JOB", "C31", "JGT", "V4B.G"),
  ...run("JGT", "R58", "JTF", "R59", "NTF"),
  ...run("V4B.K", "GV4B"),
  ...run("N4B", "R60", "JPT", "V4B.P"),
  ...run("JPT", "JPT2", "C32", "R64", [1890, 1220], "VR10.cw"),
  ...run("JPT2", "~NE2", "NNE"),
  ...run("VR10.ccw", "GVR10"),
  ...run("VR10.w", "V5B.G"),
  ...run("V5B.K", "VR11.cw"),
  ...run("VR11.ccw", "JV10", "GVR11"),
  ...run("VR11.w", [2040, 1380], [2040, 1430], "JV10"),
  // Mains
  ...run("AC.L", "JO1", "F1", "SW1.A"),
  ...run("AC.N", [2230, 1010], "JO2", "JN1", "JN2", [2690, 1160], [2690, 1060], "T1.P2"),
  ...run("JO1", [2260, 1230], "OUT.a"),
  ...run("JO2", [2230, 1250], "OUT.b"),
  ...run("GC33", "C33", "SW1.B"),
  ...run("SW1.A2", "JH1", "JH2", [2510, 1060], "SW1.B2"),
  ...run("SW1.A3", "JH2"),
  ...run("JH1", [2510, 940], "JH3", [2690, 940], [2690, 1040], "T1.P1"),
  ...run("JH3", "PL", "JN2"),
  ...run("SW1.B3", [2490, 1080], "JN1"),
  // Power supply
  ...run("T1.HVCT", "GHV"),
  ...run("T1.H1", [2850, 1070], [2850, 1210], "HT.a"),
  ...run("T1.H2", [2830, 1090], [2830, 1230], "HT.b"),
  ...run("T1.HV1", [2850, 1000], [2850, 900], "D1"),
  ...run("T1.HV2", "JHV", [2870, 970], "D2"),
  ...run("JHV", [2870, 1120], "R65", "D3.k"),
  ...run("D3.a", "JBS", "JBS2", "NBS"),
  ...run("JBS", "R66", "GR66"),
  ...run("JBS2", "~C34", "GC34"),
  ...run("D1.k", "JD", "JC1", "R67", "JC2", "JC2b", "R68", "JC3", "JC3b", "R69", "JC4", "C38", "GC38"),
  ...run("D2.k", [2990, 970], "JD"),
  ...run("NC1", "JC1", "C35", "GC35"),
  ...run("NC2", "JC2", "C36", "GC36"),
  ...run("JC2b", "R62", "JDV", "R63", "GR63"),
  ...run("JDV", "R61", "NC6"),
  ...run("NC3", "JC3", "C37", "GC37"),
  ...run("NC4", "JC4"),
  ...run("JC3b", [3630, 1080], "R70", "JC5", "C39", "GC39"),
  ...run("JC5", "NC5"),
];

const schematic: Schematic = {
  title: "Gibson Duo Medalist",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 2180, y: 1400, width: 620, text: "Heaters (6.3V AC): 6EU7 pins 1 and 2; 12AU7A and 12AX7A pin 9 and pins 4 + 5; 7591 pins 2 and 7. The sheet shows no ground on this winding." },
    { id: "a2", x: 2180, y: 1480, width: 620, text: "The sheet marks multi-pin plugs (P&S 1, 2, 3 and 5), a speaker plug and a phono plug between the chassis, control panel and footswitch. They aren't drawn here. All voltages are the sheet's, measured to ground with a Simpson 260 meter." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-duo-medalist",
  name: "Duo Medalist",
  maker: "Gibson",
  family: "Medalist",
  code: "Duo-Medalist A",
  years: "Late 1960s",
  era: "60s Medalist",
  summary:
    "The 1×12 version of Gibson's Super 20 Medalist: two channels, reverb and tremolo, into a pair of fixed-bias 7591s. It is mostly the same circuit, with larger cathode bypass caps and a two-part fixed filter after each volume control that cuts the bass and mids hard. The reverb control comes after the tone controls.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a small, slightly soft one-page scan whose title block reads \"Gibson Duo-Medalist A\". The R and C numbers are ours. Check first: R18, whose lower lead crosses the reverb channel's volume wiper line on its way to the reverb control, with no dot; it is shown as not joined, but the normal channel's matching resistor is joined there. Also C22 (.002) and C29 (.002), which are .022 on the Super Medalist sheet. The sheet uses VR4 twice, so the balance control is VR4B here. Some voltages in its chart can't be right and are left out: V4 pin 7 (+.75V, perhaps +75V) and V5 pin 6 (-.4V). The chart's +1V at the 7591 cathodes means 100mA through 10Ω, which looks high. The sheet has no type for D3 or the neon lamps, no part numbers for the transformers and no ground on the heater winding. Years are not on the sheet. There is no layout, only a tube placement chart.",
  sources: [{ file: "Amps1/Gibson/Medalist/Duo Medalist.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 30W (not on the sheet)",
    preamp: "3 × 6EU7, 2 × 12AU7A, 1 × 12AX7A (voltage amp and phase inverter)",
    powerTubes: "2 × 7591 (push-pull, fixed bias)",
    rectifier: "Solid-state (Semtech SA1045)",
    bias: "fixed",
    controls: "Normal: Volume, Treble, Bass. Reverb: Volume, Treble, Bass, Reverb. Tremolo: Depth, Speed. Reverb and tremolo footswitches",
    speaker: "1 × 12\" (8Ω)",
    difficulty: 4,
    buildHours: "35–50",
    approxCost: "$750–1100",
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
        body: "Keep the spring unit away from T1, and wire its output to R48 with shielded cable. P1 needs a lamp that suits V5B: set VR11 so the lamp just glows with the depth control at zero, then check that the tremolo swings evenly.",
      },
      {
        title: "Ground the heaters",
        body: "The sheet shows no ground on the heater winding. Ground its center tap if your transformer has one, or fit two 100Ω resistors from its ends to ground.",
      },
      {
        title: "Leave out the polarity switch",
        body: "With a grounded cord, C33 and the switch's second pole aren't needed: use a plain on-off switch, and put any AC outlet after the fuse.",
        warning: "C33 connects the mains to the chassis. Don't fit it.",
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
    typicalGridBias: "-15V",
  }),
  mods: [
    {
      title: "Restore the mids",
      body: "C8 and C17, between the resistors after each volume control, scoop out the mids. Lift one end of each for a fuller, louder sound.",
      patch: { removeParts: ["C8", "C17", "G9n", "G9r"] },
    },
    {
      title: "Adjustable bias",
      body: "The bias is set by R65 and R66, with no adjustment. Replace R66 with a 10K resistor and a 25K trimmer wired as a variable resistor, and set each tube's current by the voltage across R40 and R41. Start with the trimmer at full resistance, which is the coldest setting.",
    },
  ],
  extraBom: standardHardware({
    board: "turret",
    noval: 6,
    octal: 2,
    knobs: 9,
    extra: [
      { item: "Input jacks with an isolated switch", qty: 4 },
      { item: "External speaker jack (switched)", qty: 1 },
      { item: "Two-button footswitch + cable", qty: 1 },
      { item: "Spring reverb unit to suit T3", qty: 1 },
      { item: "Neon lamps and holders", qty: 3 },
    ],
  }),
  schematic,
};

export default entry;
