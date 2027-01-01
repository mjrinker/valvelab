/**
 * Gibson GA-300RVT Super 300: transcribed from the one-page factory schematic
 * Amps1/Gibson/GA/GA-300rvt Super 300.pdf. The sheet numbers only the tubes (V1 to V9);
 * every other reference designator is ours.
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
const flip = { mirror: true }; // with rot 180: upside down; with rot 270 on a pot: wiper left, hot lug on top
const eu7a = { P: "6", G: "5", K: "4" };
const eu7b = { P: "7", G: "8", K: "9" };
const au7a = { P: "1", G: "2", K: "3" };
const au7b = { P: "6", G: "7", K: "8" };
const pwr = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "455V", G1: "-50V", G2: "458V" } };

const T = 150; // top row of the push-pull stages
const M = 460; // middle
const B = 770; // bottom row
const Y1 = 300; // channel 1
const Y2 = 1000; // channel 2
const Y = 1910; // power transformer
const F = 1760; // filter string
const names = ["Off", "Standby", "On", "On 2"];
const sw1 = { link: "sw1", poles: 1, throws: 4, throwNames: names, panel: "" };

interface Channel {
  n: number;
  y: number;
  /** First input jack, jack contact, resistor and cap */
  j: number;
  s: number;
  r: number;
  k: number;
  bass: string;
}
const ch1: Channel = { n: 1, y: Y1, j: 1, s: 4, r: 1, k: 1, bass: "VR1" };
const ch2: Channel = { n: 2, y: Y2, j: 3, s: 6, r: 11, k: 8, bass: "VR4" };

const channel = ({ n, y, j, s, r, k, bass }: Channel): Part[] => [
  c("jack", `J${j}`, 70, y - 100, 0, "In 1", `Input 1, channel ${n}.`, { panel: "" }),
  gnd(`GJ${j}`, 100, y - 60),
  c("jack", `J${j + 1}`, 70, y + 100, 0, "In 2", `Input 2, channel ${n}.`, { panel: "" }),
  gnd(`GJ${j + 1}`, 100, y + 140),
  c("switch", `SW${s}`, 190, y - 180, 0, `J${j} contact`, `Separate switch contact inside input jack ${j}: closed until a plug goes in. In series with the one in jack ${j + 1} it mutes the channel when both jacks are empty.`, { panel: "" }),
  c("switch", `SW${s + 1}`, 190, y + 180, 0, `J${j + 1} contact`, `Separate switch contact inside input jack ${j + 1}: closed until a plug goes in.`, { panel: "" }),
  gnd(`GSW${s + 1}`, 240, y + 180, 270),
  jn(`JI${j}`, 260, y - 100),
  jn(`JI${j + 1}`, 260, y + 100),
  c("capacitor", `C${k}`, 260, y - 50, 90, "330pF", "Passes input 1's highs around the Bass control."),
  jn(`JM${n}`, 260, y),
  c("capacitor", `C${k + 1}`, 260, y + 50, 90, "330pF", "Passes input 2's highs around the Bass control."),
  c("resistor", `R${r}`, 340, y - 100, 0, "150K", "Input 1 mixing resistor."),
  c("resistor", `R${r + 1}`, 340, y + 100, 0, "150K", "Input 2 mixing resistor."),
  jn(`JSa${n}`, 420, y + 60),
  jn(`JSb${n}`, 420, y + 100),
  c("pot", bass, 500, y + 100, 0, "2M reverse audio", `Bass control, channel ${n} (the sheet doesn't name it), wired as a variable resistor. The sheet draws it with a fixed tap for C${k + 2}; ${`R${r + 2}`} beside it stands for the part beyond the tap.`, flip),
  jn(`JTp${n}`, 560, y + 100),
  c("capacitor", `C${k + 2}`, 560, y + 160, 90, ".01", "Bass control: keeps all but the bass out of this path."),
  gnd(`GC${k + 2}`, 560, y + 200),
  c("resistor", `R${r + 2}`, 620, y + 100, 0, "?", `Not a separate part: the end of ${bass} beyond its tap. The sheet gives only the control's total, 2M.`),
  jn(`JGb${n}`, 680, y + 100),
  jn(`JG${n}`, 680, y),
  c("triode", n === 1 ? "V1A" : "V1B", 800, y, 0, "6EU7", `First stage of channel ${n}.`, { pinNums: n === 1 ? eu7a : eu7b, voltages: { P: "190V", K: "1.2V" } }),
  jn(`JK${n}`, 800, y + 60),
  c("resistor", `R${r + 4}`, 800, y + 110, 90, "1.5K", "Cathode resistor."),
  gnd(`GR${r + 4}`, 800, y + 150),
  c("ecap", `C${k + 3}`, 870, y + 110, 90, "20", "Cathode bypass."),
  gnd(`GC${k + 3}`, 870, y + 150),
  jn(`JP${n}`, 880, y - 80),
  c("resistor", `R${r + 5}`, 880, y - 140, 90, "100K", "Plate load."),
  nl(`NP${n}`, 880, y - 190, 270, "B+5"),
];

const parts: Part[] = [
  ...channel(ch1),
  ...channel(ch2),

  /* ---- Channel 1: treble, volume ---- */
  c("resistor", "R4", 680, Y1 + 170, 90, "470K", "V1A grid leak."),
  gnd("GR4", 680, Y1 + 210),
  jn("JTT", 680, Y1 - 180),
  c("capacitor", "C5", 680, Y1 - 230, 90, "500pF", "Treble control: passes only the highs."),
  c("pot", "VR2", 680, Y1 - 290, 180, "10M linear", "Treble control, channel 1 (the sheet doesn't name it): a variable resistor that feeds some of the amplified highs back to the grid, which cancels them. The lower its resistance, the less treble.", flip),
  c("capacitor", "C6", 960, Y1 - 80, 0, ".047", "Coupling cap from V1A."),
  c("resistor", "R7", 1040, Y1 - 80, 0, "100K", "Feeds the volume control."),
  jn("JW", 1100, Y1 - 80),
  c("pot", "VR3", 1160, Y1 - 80, 270, "1M audio", "Volume control, channel 1 (the sheet doesn't name it). The signal goes in at its wiper.", flip),
  gnd("GVR3", 1160, Y1 - 40),
  jn("JMa", 1240, Y1 - 140),
  jn("JMb", 1240, Y1),

  /* ---- Compressor lamp and LDR ---- */
  c("block", "LDR1", 1380, Y1 - 250, 0, "LDR", "Compressor: light-dependent resistor and lamp in one can. Loud playing lights the lamp, and the LDR then shunts some of the signal to ground.", { blockPins: [{ name: "a", side: "L", label: "LDR" }, { name: "b", side: "L", label: "LDR" }, { name: "l1", side: "R", label: "lamp" }, { name: "l2", side: "R", label: "lamp" }] }),
  gnd("GLD1", 1290, Y1 - 240, 90),
  jn("JCo", 1510, Y1 - 240),
  c("resistor", "R8", 1510, Y1 - 190, 90, "220Ω", "In series with the lamp, it nearly stops the compression when the switch is open."),
  gnd("GR8", 1510, Y1 - 150),
  c("switch", "SW2", 1610, Y1 - 190, 90, "Compression", "Compression switch: closed, it shorts R8 so the lamp gets full drive.", { panel: "" }),
  gnd("GSW2", 1610, Y1 - 150),

  /* ---- V5: gain stage and phase inverter ---- */
  c("triode", "V5A", 1420, Y1, 0, "12AU7", "Gain stage for both channels.", { pinNums: au7a, voltages: { P: "125V", K: "5.8V" } }),
  c("resistor", "R20", 1420, Y1 + 90, 90, "3.3K", "V5A cathode resistor, not bypassed."),
  gnd("GR20", 1420, Y1 + 130),
  jn("JP5", 1510, Y1 - 80),
  c("resistor", "R21", 1510, Y1 + 30, 90, "100K", "V5A plate load."),
  nl("NR21", 1510, Y1 + 90, 90, "B+4"),
  c("capacitor", "C14", 1590, Y1 - 80, 0, ".005", "Coupling cap to the phase inverter."),
  jn("JG5", 1670, Y1),
  c("resistor", "R22", 1670, Y1 + 90, 90, "470K", "V5B grid leak."),
  c("triode", "V5B", 1790, Y1, 0, "12AU7", "Phase inverter (split load, or cathodyne): equal and opposite signals from its plate and cathode.", { pinNums: au7b, voltages: { P: "195V" } }),
  c("resistor", "R23", 1790, Y1 + 90, 90, "3.3K", "Sets V5B's bias. The sheet gives +110V at its lower end."),
  jn("JT", 1790, M),
  c("resistor", "R24", 1790, M + 60, 90, "100K", "V5B cathode load, equal to the plate load."),
  gnd("GR24", 1790, M + 100),
  jn("JP5b", 1870, Y1 - 80),
  c("resistor", "R25", 1870, Y1 + 30, 90, "100K", "V5B plate load."),
  nl("NR25", 1870, Y1 + 90, 90, "B+3"),
  c("capacitor", "C15", 1970, T + 70, 0, ".02", "Coupling cap to V6A."),
  c("capacitor", "C16", 1970, B - 70, 0, ".02", "Coupling cap to V6B."),

  /* ---- Driver ---- */
  jn("JG6a", 2060, T + 70),
  c("resistor", "R26", 2060, 320, 90, "470K", "V6A grid leak."),
  jn("JG6m", 2060, M),
  gnd("GG6", 2030, M, 90),
  c("resistor", "R27", 2060, 600, 90, "470K", "V6B grid leak."),
  jn("JG6b", 2060, B - 70),
  jn("JL6", 2120, M),
  c("resistor", "R28", 2180, M, 0, "1.5K", "Cathode resistor shared by both halves of V6."),
  c("ecap", "C17", 2180, M + 60, 180, "20", "V6 cathode bypass. The sheet marks no polarity; + goes to the cathodes."),
  jn("JR6", 2240, M),
  jn("JK6", 2290, M),
  c("triode", "V6A", 2290, T + 70, 0, "12AU7", "Push-pull driver for the power tubes.", { pinNums: au7a, voltages: { P: "120V", K: "5.5V" } }),
  c("triode", "V6B", 2290, B - 70, 180, "12AU7", "Push-pull driver, the other half.", { ...flip, pinNums: au7b, voltages: { P: "120V", K: "5.5V" } }),
  jn("JP6a", 2390, T),
  c("resistor", "R29", 2390, 300, 90, "100K", "V6A plate load."),
  jn("JB3", 2390, M),
  nl("NB3", 2420, M, 0, "B+3"),
  c("resistor", "R30", 2390, 620, 90, "100K", "V6B plate load."),
  jn("JP6b", 2390, B),
  c("capacitor", "C18", 2470, T, 0, ".047", "Coupling cap to V7."),
  c("capacitor", "C19", 2470, B, 0, ".047", "Coupling cap to V8."),

  /* ---- Power stage ---- */
  jn("JS7", 2550, T),
  c("mswitch", "SW1a", 2550, 380, 90, "Off-Stby-On", "Section of the 4-pole mains switch. In Off and Standby it joins the power tubes' grids, so their signals cancel and the amp is silent.", sw1),
  jn("JSW", 2560, M),
  jn("JS8", 2560, B),
  jn("JG7", 2710, T),
  c("resistor", "R31", 2710, 300, 90, "220K", "V7 grid leak, to the bias supply."),
  jn("JBS", 2710, M),
  nl("NBS", 2740, M, 0, "Bias"),
  c("resistor", "R32", 2710, 620, 90, "220K", "V8 grid leak, to the bias supply."),
  jn("JG8", 2710, B),
  c("resistor", "R33", 2800, T, 0, "1.5K", "V7 grid stopper."),
  c("resistor", "R34", 2800, B, 0, "1.5K", "V8 grid stopper."),
  c("pentode", "V7", 2920, T, 0, "6L6GC", "One of two push-pull power tubes, fixed bias.", pwr),
  c("pentode", "V8", 2920, B, 180, "6L6GC", "One of two push-pull power tubes, fixed bias.", { ...flip, ...pwr }),
  jn("JK7", 2920, M),
  gnd("GK7", 2890, M, 90),
  c("resistor", "R35", 3000, 300, 90, "470Ω", "V7 screen resistor."),
  jn("JSC", 3000, M),
  nl("NSC", 3030, M, 0, "B+1"),
  c("resistor", "R36", 3000, 620, 90, "470Ω", "V8 screen resistor."),
  c("xfmr", "T2", 3280, M, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  nl("NCT", 3200, M, 180, "B+1"),

  /* ---- Speaker, monitor and compressor detector ---- */
  jn("JSP", 3420, M - 10),
  jn("JSG", 3500, M + 10),
  gnd("GSG", 3500, M + 40),
  c("jacksw", "J5", 3640, M - 10, 0, "Speaker", "Speaker jack. With no plug in, it shorts the output, which protects the output transformer.", { ...flip, panel: "" }),
  jn("JMo", 3420, 220),
  c("resistor", "R37", 3500, 220, 0, "47K", "With R38, cuts the speaker signal down for another amp or a recorder."),
  jn("JMo2", 3560, 220),
  c("resistor", "R38", 3560, 160, 90, "1K", "Monitor output divider."),
  gnd("GR38", 3560, 110, 180),
  c("jack", "J6", 3680, 220, 0, "Monitor", "Monitor jack: a low-level output taken from the speaker.", { ...flip, panel: "" }),
  gnd("GJ6", 3650, 270),
  jn("JSd", 3420, 0),
  c("diode", "D2", 3340, 0, 180, "Diode", "Compressor detector, positive half. The sheet gives no type."),
  jn("JDb", 3260, 0),
  c("ecap", "C21", 3180, 0, 180, "200", "Compressor detector: charges on positive peaks."),
  c("resistor", "R39", 3260, -60, 90, "68K", "Drains C20 and C21, which sets how fast the compressor lets go."),
  jn("JSc", 3420, -120),
  c("diode", "D1", 3340, -120, 0, "Diode", "Compressor detector, negative half. The sheet gives no type."),
  jn("JDa", 3260, -120),
  c("ecap", "C20", 3180, -120, 0, "200", "Compressor detector: charges on negative peaks."),
  jn("JL1", 3100, -120),
  c("pot", "VR10", 3260, -220, 0, "?", "Compression adjustment, set at the factory: a variable resistor from the speaker to the lamp. The sheet gives no value.", { panel: "Factory adjust" }),
  jn("JVa", 3340, -220),

  /* ---- Channel 2: reverb send, volume, treble, V4A ---- */
  c("pot", "VR9", 680, Y2 + 170, 90, "500K audio", "Reverb control (the sheet doesn't name it): sends part of channel 2's input signal to the reverb. It is also V1B's grid leak."),
  gnd("GVR9", 680, Y2 + 210),
  c("capacitor", "C12", 960, Y2 - 80, 0, ".02", "Coupling cap from V1B."),
  c("resistor", "R17", 1040, Y2 - 80, 0, "220K", "Feeds the volume control."),
  c("pot", "VR5", 1160, Y2 - 80, 270, "1M audio", "Volume control, channel 2 (the sheet doesn't name it). The signal goes in at its wiper.", flip),
  gnd("GVR5", 1160, Y2 - 40),
  jn("JNa", 1240, Y2 - 140),
  jn("JNb", 1240, Y2),
  jn("JNc", 1240, 1180),
  c("triode", "V4A", 1420, Y2, 0, "12AU7", "Extra gain stage for channel 2. It also mixes in the reverb.", { pinNums: au7a, voltages: { P: "125V", K: "5.8V" } }),
  c("resistor", "R18", 1420, Y2 + 90, 90, "3.3K", "V4A cathode resistor, not bypassed."),
  gnd("GR18", 1420, Y2 + 130),
  jn("JP4", 1420, Y2 - 70),
  c("resistor", "R19", 1500, Y2 - 70, 0, "100K", "V4A plate load."),
  nl("NR19", 1550, Y2 - 70, 0, "B+4"),
  c("capacitor", "C13", 1420, Y2 - 120, 90, ".01", "Coupling cap from V4A."),
  jn("JKb", 1420, Y2 - 170),
  c("capacitor", "C22", 1370, Y2 - 170, 0, ".001", "Treble control: passes only the highs."),
  jn("JKa", 1420, Y2 - 230),
  c("pot", "VR6", 1320, Y2 - 230, 180, "2M linear", "Treble control, channel 2 (the sheet doesn't name it): feeds some of V4A's output back to its grid. Toward the grid end, more of the highs cancel."),
  c("resistor", "R9", 1330, 690, 0, "220K", "Mixes channel 2 with channel 1."),

  /* ---- Reverb ---- */
  c("pentode", "V2A", 300, 1440, 0, "7199", "First reverb send stage (the pentode half of a 7199).", { pinNums: { P: "2", G1: "7", G2: "3", K: "6" }, voltages: { P: "58V", G2: "25V", K: "1.3V" } }),
  jn("JK2A", 300, 1500),
  c("resistor", "R40", 300, 1550, 90, "2.2K", "V2A cathode resistor."),
  gnd("GR40", 300, 1590),
  c("capacitor", "C23", 230, 1550, 90, ".2", "V2A cathode bypass."),
  gnd("GC23", 230, 1590),
  jn("JSn", 400, 1430),
  c("capacitor", "C24", 400, 1510, 90, ".047", "V2A screen bypass."),
  gnd("GC24", 400, 1550),
  c("resistor", "R41", 460, 1430, 0, "1.5M", "V2A screen supply."),
  jn("JB5a", 530, 1430),
  nl("NB5a", 560, 1430, 0, "B+5"),
  c("resistor", "R42", 530, 1360, 90, "470K", "V2A plate load."),
  jn("JPv", 530, 1300),
  c("capacitor", "C25", 620, 1300, 0, ".005", "Coupling cap to the reverb driver."),
  jn("JG2b", 710, 1440),
  c("capacitor", "C26", 640, 1510, 90, "75pF", "Takes the highest highs out of the reverb."),
  gnd("GC26", 640, 1550),
  c("resistor", "R43", 710, 1510, 90, "470K", "V2B grid leak."),
  gnd("GR43", 710, 1550),
  c("triode", "V2B", 810, 1440, 0, "7199", "Reverb driver (the triode half of the 7199): drives the reverb unit through T3.", { pinNums: { P: "1", G: "9", K: "8" }, voltages: { P: "245V", K: "10V" } }),
  c("resistor", "R44", 810, 1530, 90, "1K", "V2B cathode resistor, not bypassed."),
  gnd("GR44", 810, 1570),
  c("xfmr", "T3", 970, 1390, 0, "Reverb", "Reverb driver transformer. The sheet gives no part number.", { windings: [{ side: "L", pins: ["P", "B"], label: "" }, { side: "R", pins: ["S1", "S2"], label: "" }] }),
  nl("NT3", 900, 1450, 90, "B+2"),
  jn("JRg", 1040, 1400),
  gnd("GRg", 1040, 1420),
  c("block", "RV1", 1130, 1390, 0, "Reverb unit", "Spring reverb unit, with its own input and output coils.", { blockPins: [{ name: "in1", side: "L", label: "in" }, { name: "in2", side: "L", label: "in" }, { name: "out1", side: "R", label: "out" }, { name: "out2", side: "R", label: "gnd" }] }),
  gnd("GRV", 1200, 1420),
  jn("JR1", 1260, 1380),
  c("capacitor", "C27", 1260, 1450, 90, ".001", "Takes the highest highs from the reverb to ground."),
  gnd("GC27", 1260, 1490),
  jn("JR2", 1340, 1380),
  c("switch", "SW3", 1340, 1460, 90, "Foot sw.", "Footswitch, reverb section (pin 3 of its plug): closed, it grounds the reverb.", { panel: "" }),
  gnd("GSW3", 1340, 1500),
  c("triode", "V3A", 1450, 1380, 0, "6EU7", "Reverb recovery stage.", { pinNums: eu7a, voltages: { P: "145V", K: "1.4V" } }),
  jn("JK3", 1450, 1440),
  c("resistor", "R45", 1450, 1490, 90, "2.2K", "V3A cathode resistor."),
  gnd("GR45", 1450, 1530),
  c("ecap", "C28", 1520, 1490, 90, "20", "V3A cathode bypass."),
  gnd("GC28", 1520, 1530),
  jn("JPr", 1450, 1300),
  c("resistor", "R46", 1530, 1300, 0, "220K", "V3A plate load."),
  nl("NR46", 1580, 1300, 0, "B+5"),
  c("capacitor", "C29", 1380, 1300, 0, ".005", "Coupling cap from the reverb."),
  c("resistor", "R47", 1300, 1300, 0, "220K", "Mixes the reverb into channel 2."),

  /* ---- Tremolo ---- */
  c("block", "LDR2", 1760, 1190, 0, "LDR", "Tremolo: light-dependent resistor and lamp in one can. As the lamp pulses, the LDR shunts channel 2's signal to ground.", { blockPins: [{ name: "a", side: "L", label: "LDR" }, { name: "b", side: "L", label: "LDR" }, { name: "l1", side: "R", label: "lamp" }, { name: "l2", side: "R", label: "lamp" }] }),
  gnd("GLD2", 1680, 1220),
  c("triode", "V4B", 1850, 1330, 0, "12AU7", "Drives the tremolo lamp.", { ...flip, pinNums: au7b }),
  c("pot", "VR8", 1850, 1430, 90, "?", "Tremolo lamp adjustment, set at the factory: sets how brightly the lamp idles. The sheet gives no value.", { panel: "Factory adjust" }),
  gnd("GVR8", 1910, 1450),
  c("block", "V9", 1940, 1170, 0, "0A2", "Gas voltage regulator: holds the tremolo lamp's supply at 150V.", { blockPins: [{ name: "A", side: "T", label: "1" }, { name: "K", side: "B", label: "7" }] }),
  gnd("GV9", 1930, 1230),
  jn("JV9", 1930, 1100),
  c("resistor", "R48", 2010, 1100, 0, "5K", "Feeds V9 and the lamp.", { rating: "5W" }),
  nl("NR48", 2060, 1100, 0, "B+2"),
  c("pot", "VR7", 2000, 1330, 270, "250K reverse audio", "Depth control: how strong the tremolo is.", { ...flip, panel: "Depth" }),
  gnd("GVR7", 2000, 1380),
  c("resistor", "R49", 2070, 1230, 0, "1M", "Feeds the tremolo signal to the Depth control."),
  c("capacitor", "C30", 2170, 1230, 0, ".02", "Coupling cap from the tremolo oscillator."),
  jn("JO", 2270, 1230),
  c("triode", "V3B", 2270, 1330, 0, "6EU7", "Tremolo oscillator.", { pinNums: eu7b }),
  gnd("GV3B", 2270, 1390),
  c("resistor", "R50", 2270, 1140, 90, "150K", "V3B plate load."),
  jn("JT1", 2270, 1080),
  c("ecap", "C31", 2350, 1120, 90, "10", "Filter cap for the tremolo oscillator."),
  gnd("GC31", 2350, 1160),
  c("resistor", "R51", 2270, 1020, 90, "680K", "Supply filter resistor for the tremolo oscillator."),
  nl("NR51", 2270, 970, 270, "B+3"),
  c("capacitor", "C32", 2340, 1230, 0, ".02", "Phase shift network: with its resistors, sets the tremolo speed."),
  jn("JO1", 2400, 1230),
  c("resistor", "R52", 2400, 1300, 90, "330K", "Phase shift network."),
  gnd("GR52", 2400, 1350),
  c("capacitor", "C33", 2470, 1230, 0, ".02", "Phase shift network."),
  jn("JO2", 2530, 1230),
  c("resistor", "R53", 2530, 1300, 90, "150K", "Phase shift network."),
  c("pot", "VR11", 2530, 1400, 0, "1M reverse audio", "Speed control (the sheet doesn't name it), wired as a variable resistor in the phase shift network."),
  c("switch", "SW8", 2460, 1560, 90, "Foot sw.", "Footswitch, tremolo section (pin 2 of its plug): closed, it lets the tremolo run.", { panel: "" }),
  gnd("GSW8", 2460, 1610),
  c("capacitor", "C34", 2600, 1230, 0, ".01", "Phase shift network."),
  jn("JO3", 2660, 1230),
  c("resistor", "R54", 2660, 1300, 90, "4.7M", "V3B grid leak."),
  gnd("GR54", 2660, 1350),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y, 0, "Plug", "AC cord. Its third wire is a loose ground clip: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 50),
  c("fuse", "F1", 240, Y - 10, 0, "3A", "Mains fuse."),
  jn("JL", 300, Y - 10),
  jn("JN", 200, Y + 90),
  c("mswitch", "SW1b", 430, Y - 10, 0, "Off-Stby-On", "Mains section of the 4-pole switch: on in every position but Off.", sw1),
  jn("JS1", 510, Y - 20),
  jn("JS2", 510, Y),
  jn("JLa", 300, Y + 170),
  jn("JLb", 300, Y + 190),
  c("mswitch", "SW1d", 370, Y + 200, 0, "Polarity", "Polarity section of the 4-pole switch: in the last position it moves C35 to the other side of the line.", { ...flip, ...sw1 }),
  c("capacitor", "C35", 460, Y + 200, 0, ".022", "Line-to-chassis \"death cap\": leave it out with a grounded cord."),
  gnd("GC35", 510, Y + 200, 270),
  c("xfmr", "T1", 720, Y, 0, "Power", "Power transformer: primary; HV secondary with a grounded center tap and a tap for the bias supply; heater winding (X and Y) with a grounded center tap. The sheet gives no part number, voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HVT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 800, Y - 50, 270),
  nl("NX", 820, Y + 20, 0, "X"),
  gnd("GHCT", 800, Y + 40, 270),
  nl("NY", 820, Y + 60, 0, "Y"),

  /* ---- Rectifier and filters ---- */
  c("diode", "D3", 960, Y - 70, 0, "Diode", "Rectifier: one of a pair in one package. The sheet gives no type."),
  c("diode", "D4", 960, Y - 10, 0, "Diode", "Rectifier: the other of the pair."),
  jn("JR", 1020, Y - 70),
  jn("JF0", 1100, F),
  c("ecap", "C36", 1100, F + 50, 90, "20", "First filter (reservoir) cap, at 465V."),
  gnd("GC36", 1100, F + 90),
  c("choke", "L1", 1180, F, 0, "?", "Filter choke. The sheet gives no value."),
  jn("JF1", 1260, F),
  nl("NF1", 1260, F - 30, 270, "B+1", "+460V"),
  c("ecap", "C37", 1260, F + 50, 90, "20", "Second filter cap. It feeds the power tubes."),
  gnd("GC37", 1260, F + 90),
  c("resistor", "R55", 1350, F, 0, "12K", "Dropping resistor to V5B and V6.", { rating: "2W" }),
  jn("JF2", 1440, F),
  nl("NF2", 1440, F - 30, 270, "B+3"),
  c("ecap", "C38", 1440, F + 50, 90, "20", "Filter cap for V5B and V6."),
  gnd("GC38", 1440, F + 90),
  c("resistor", "R56", 1530, F, 0, "4.7K", "Dropping resistor to V4A and V5A."),
  jn("JF3", 1620, F),
  nl("NF3", 1620, F - 30, 270, "B+4"),
  c("ecap", "C39", 1620, F + 50, 90, "10", "Filter cap for V4A and V5A."),
  gnd("GC39", 1620, F + 90),
  c("resistor", "R57", 1710, F, 0, "4.7K", "Dropping resistor to V1, V2A and V3A."),
  jn("JF4", 1800, F),
  nl("NF4", 1800, F - 30, 270, "B+5", "+275V"),
  c("ecap", "C40", 1800, F + 50, 90, "10", "Filter cap for V1, V2A and V3A."),
  gnd("GC40", 1800, F + 90),
  nl("NF1b", 1940, F, 180, "B+1"),
  c("resistor", "R58", 2010, F, 0, "5K", "Dropping resistor to the reverb driver and the tremolo.", { rating: "10W" }),
  jn("JF5", 2100, F),
  nl("NF5", 2100, F - 30, 270, "B+2", "+260V"),
  c("ecap", "C41", 2100, F + 50, 90, "10", "Filter cap for the reverb driver and the tremolo."),
  gnd("GC41", 2100, F + 90),

  /* ---- Bias supply ---- */
  c("diode", "D5", 960, Y + 90, 180, "Diode", "Bias rectifier: makes the negative voltage. The sheet gives no type."),
  jn("JB1", 1040, Y + 90),
  c("ecap", "C42", 1040, Y + 140, 270, "10", "First bias filter cap, + to ground."),
  gnd("GC42", 1040, Y + 180),
  c("resistor", "R59", 1120, Y + 90, 0, "7.5K", "Bias filter resistor."),
  jn("JB2", 1200, Y + 90),
  c("ecap", "C43", 1200, Y + 140, 270, "10", "Second bias filter cap, + to ground."),
  gnd("GC43", 1200, Y + 180),
  jn("JB4", 1290, Y + 90),
  c("resistor", "R60", 1290, Y + 140, 90, "22K", "Bias supply load."),
  gnd("GR60", 1290, Y + 180),
  nl("NB0", 1340, Y + 90, 0, "Bias", "-50V"),

  /* ---- Pilot lights ---- */
  nl("NXb", 1560, Y + 100, 180, "X"),
  jn("JX", 1590, Y + 100),
  c("lamp", "LP1", 1660, Y + 70, 0, "Green", "Pilot light, lit in Standby."),
  c("lamp", "LP2", 1660, Y + 140, 0, "Red", "Pilot light, lit in the On positions."),
  jn("JRe", 1740, Y + 130),
  c("mswitch", "SW1c", 1800, Y + 100, 0, "Lights", "Pilot light section of the 4-pole switch.", { ...flip, ...sw1 }),
  nl("NYb", 1860, Y + 100, 0, "Y"),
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

const channelWires = ({ n, y, j, s, r, k, bass }: Channel): Wire[] => [
  ...run(`J${j}.T`, `JI${j}`, `R${r}`, [420, y - 100], `JSa${n}`, `JSb${n}`, `${bass}.ccw`),
  ...run(`J${j + 1}.T`, `JI${j + 1}`, `R${r + 1}`, `JSb${n}`),
  ...run(`J${j}.S`, `GJ${j}`),
  ...run(`J${j + 1}.S`, `GJ${j + 1}`),
  ...run(`JI${j}`, `C${k}`, `JM${n}`, `C${k + 1}`, `JI${j + 1}`),
  ...run(`JM${n}`, `JG${n}`, `${n === 1 ? "V1A" : "V1B"}.G`),
  ...run(`JSa${n}`, [500, y + 60], `${bass}.w`),
  ...run(`${bass}.cw`, `JTp${n}`, `R${r + 2}`, `JGb${n}`, `JG${n}`),
  ...run(`JTp${n}`, `C${k + 2}`, `GC${k + 2}`),
  ...run(n === 1 ? "JTT" : "JG2", ...(n === 1 ? [] : [[680, y - 180] as [number, number]]), `~SW${s}`, [130, y - 180], [130, y + 180], `SW${s + 1}`, `GSW${s + 1}`),
  ...run(`${n === 1 ? "V1A" : "V1B"}.K`, `JK${n}`, `R${r + 4}`, `GR${r + 4}`),
  ...run(`JK${n}`, [870, y + 60], `C${k + 3}`, `GC${k + 3}`),
  ...run(`${n === 1 ? "V1A" : "V1B"}.P`, [800, y - 80], `JP${n}`),
  ...run(`NP${n}`, `R${r + 5}`, `JP${n}`),
];

const wires: Wire[] = [
  ...channelWires(ch1),
  ...channelWires(ch2),
  // Channel 1
  ...run("JGb1", "R4", "GR4"),
  ...run("VR2.w", "C5", "JTT", "JG1"),
  ...run("VR2.ccw", [1100, Y1 - 290], "JW"),
  ...run("JP1", "C6", "R7", "JW", "VR3.w"),
  ...run("VR3.ccw", "GVR3"),
  ...run("VR3.cw", [1160, Y1 - 140], "JMa", "JMb", "V5A.G"),
  ...run("JMa", [1240, Y1 - 260], "LDR1.a"),
  ...run("LDR1.b", "GLD1"),
  ...run("LDR1.l2", "JCo", "R8", "GR8"),
  ...run("JCo", [1610, Y1 - 240], "SW2", "GSW2"),
  ...run("LDR1.l1", [1460, Y1 - 260], [1460, -120], "JL1"),
  // V5
  ...run("V5A.K", "R20", "GR20"),
  ...run("V5A.P", [1420, Y1 - 80], "JP5", "C14", [1670, Y1 - 80], "JG5", "V5B.G"),
  ...run("JP5", "R21", "NR21"),
  ...run("JG5", "R22", [1670, M], "JT"),
  ...run("V5B.K", "R23", "JT", "R24", "GR24"),
  ...run("V5B.P", [1790, Y1 - 80], "JP5b", "C15", "JG6a", "V6A.G"),
  ...run("JP5b", "R25", "NR25"),
  ...run("JT", [1920, M], [1920, B - 70], "C16", "JG6b", "V6B.G"),
  // Driver
  ...run("JG6a", "R26", "JG6m", "R27", "JG6b"),
  ...run("JG6m", "GG6"),
  ...run("JG6m", "JL6", "R28", "JR6", "JK6"),
  ...run("JL6", [2120, M + 60], "~C17", [2240, M + 60], "JR6"),
  ...run("V6A.K", "JK6", "V6B.K"),
  ...run("V6A.P", [2290, T], "JP6a", "C18", "JS7", "JG7", "R33", "V7.G1"),
  ...run("V6B.P", [2290, B], "JP6b", "C19", "JS8", "JG8", "R34", "V8.G1"),
  ...run("JP6a", "R29", "JB3", "R30", "JP6b"),
  ...run("JB3", "NB3"),
  // Power stage
  ...run("JS7", "SW1a.A"),
  ...run("SW1a.A2", "JSW", "JS8"),
  ...run("SW1a.A1", [2580, M], "JSW"),
  ...run("JG7", "R31", "JBS", "R32", "JG8"),
  ...run("JBS", "NBS"),
  ...run("V7.K", "JK7", "V8.K"),
  ...run("JK7", "GK7"),
  ...run("V7.G2", [3000, T - 10], "R35", "JSC", "R36", [3000, B + 10], "V8.G2"),
  ...run("JSC", "NSC"),
  ...run("V7.P", [2920, 80], [3210, 80], [3210, M - 20], "T2.P1"),
  ...run("V8.P", [2920, 840], [3210, 840], [3210, M + 20], "T2.P2"),
  ...run("T2.CT", "NCT"),
  // Speaker, monitor and detector
  ...run("T2.S1", "JSP", "J5.T"),
  ...run("T2.S2", "JSG", "J5.S"),
  ...run("J5.SW", [3500, M - 30], "JSG", "GSG"),
  ...run("JSP", "JMo", "JSd", "JSc", [3420, -220], "JVa", "VR10.ccw"),
  ...run("JMo", "R37", "JMo2", "J6.T"),
  ...run("JMo2", "~R38", "GR38"),
  ...run("J6.S", "GJ6"),
  ...run("JSd", "D2", "JDb", "C21", [3100, 0], "JL1"),
  ...run("JL1", "C20", "JDa", "D1", "JSc"),
  ...run("JDa", "R39", "JDb"),
  ...run("JL1", [3100, -220], "VR10.cw"),
  ...run("VR10.w", [3260, -260], [3340, -260], "JVa"),
  // Channel 2
  ...run("JGb2", "VR9.cw"),
  ...run("VR9.ccw", "GVR9"),
  ...run("VR9.w", [740, Y2 + 170], [740, 1240], [200, 1240], [200, 1440], "V2A.G1"),
  ...run("JP2", "C12", "R17", "VR5.w"),
  ...run("VR5.ccw", "GVR5"),
  ...run("VR5.cw", [1160, Y2 - 140], "JNa", "JNb", "V4A.G"),
  ...run("JNa", [1240, Y2 - 230], "VR6.ccw"),
  ...run("VR6.cw", "JKa", "JKb", "C13", "JP4", "V4A.P"),
  ...run("VR6.w", [1320, Y2 - 170], "C22", "JKb"),
  ...run("V4A.K", "R18", "GR18"),
  ...run("JP4", "R19", "NR19"),
  ...run("JKa", [1420, 690], "~R9", [1240, 690], "JMb"),
  ...run("JNb", "JNc", "LDR2.a"),
  ...run("LDR2.b", [1680, 1200], "GLD2"),
  // Reverb
  ...run("V2A.K", "JK2A", "R40", "GR40"),
  ...run("JK2A", [230, 1500], "C23", "GC23"),
  ...run("V2A.G2", "JSn", "R41", "JB5a", "NB5a"),
  ...run("JSn", "C24", "GC24"),
  ...run("V2A.P", [300, 1300], "JPv", "C25", [710, 1300], "JG2b", "V2B.G"),
  ...run("JPv", "R42", "JB5a"),
  ...run("JG2b", "R43", "GR43"),
  ...run("JG2b", [640, 1440], "C26", "GC26"),
  ...run("V2B.K", "R44", "GR44"),
  ...run("V2B.P", [810, 1380], "T3.P"),
  ...run("T3.B", [900, 1400], "NT3"),
  ...run("T3.S1", "RV1.in1"),
  ...run("T3.S2", "JRg", "RV1.in2"),
  ...run("JRg", "GRg"),
  ...run("RV1.out2", "GRV"),
  ...run("RV1.out1", "JR1", "JR2", "V3A.G"),
  ...run("JR1", "C27", "GC27"),
  ...run("JR2", "SW3", "GSW3"),
  ...run("V3A.K", "JK3", "R45", "GR45"),
  ...run("JK3", [1520, 1440], "C28", "GC28"),
  ...run("V3A.P", "JPr", "R46", "NR46"),
  ...run("JPr", "~C29", "~R47", [1240, 1300], "JNc"),
  // Tremolo
  ...run("LDR2.l1", [1830, 1180], [1830, 1100], "JV9", "R48", "NR48"),
  ...run("JV9", "V9.A"),
  ...run("V9.K", "GV9"),
  ...run("LDR2.l2", [1850, 1200], "V4B.P"),
  ...run("V4B.G", "VR7.w"),
  ...run("V4B.K", "VR8.cw"),
  ...run("VR8.w", [1910, 1430], "GVR8"),
  ...run("VR7.ccw", "GVR7"),
  ...run("VR7.cw", [2000, 1230], "R49", "C30", "JO", "C32", "JO1", "C33", "JO2", "C34", "JO3"),
  ...run("JO", "V3B.P"),
  ...run("V3B.K", "GV3B"),
  ...run("NR51", "R51", "JT1", "R50", "JO"),
  ...run("JT1", [2350, 1080], "C31", "GC31"),
  ...run("JO1", "R52", "GR52"),
  ...run("JO2", "R53", "VR11.w"),
  ...run("VR11.cw", [2460, 1400], "SW8", "GSW8"),
  ...run("JO3", "R54", "GR54"),
  ...run("JO3", [2740, 1230], [2740, 1480], [2190, 1480], [2190, 1330], "V3B.G"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "F1", "JL", "SW1b.A"),
  ...run("SW1b.A2", "JS1", "JS2"),
  ...run("SW1b.A3", "JS2"),
  ...run("SW1b.A4", [510, Y + 20], "JS2"),
  ...run("JS1", [560, Y - 20], [560, Y - 10], "T1.P1"),
  ...run("AC.N", [200, Y + 10], "JN", [640, Y + 90], [640, Y + 10], "T1.P2"),
  ...run("JL", "JLa", "JLb", [300, Y + 210], "SW1d.A3"),
  ...run("JLa", "SW1d.A1"),
  ...run("JLb", "SW1d.A2"),
  ...run("JN", [200, Y + 230], "SW1d.A4"),
  ...run("SW1d.A", "C35", "GC35"),
  // Rectifier and filters
  ...run("T1.HV1", "D3", "JR"),
  ...run("T1.HV2", "D4", [1020, Y - 10], "JR", [1020, F], "JF0", "L1", "JF1", "R55", "JF2", "R56", "JF3", "R57", "JF4"),
  ...run("T1.HVCT", "GCT"),
  ...run("JF0", "C36", "GC36"),
  ...[1, 2, 3, 4].flatMap((i) => run(`NF${i}`, `JF${i}`, `C${36 + i}`, `GC${36 + i}`)),
  ...run("NF1b", "R58", "JF5", "C41", "GC41"),
  ...run("NF5", "JF5"),
  // Heaters, bias and pilot lights
  ...run("T1.H1", "NX"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H2", "NY"),
  ...run("T1.HVT", [890, Y - 30], [890, Y + 90], "D5.k"),
  ...run("D5.a", "JB1", "R59", "JB2", "JB4", "NB0"),
  ...run("JB1", "~C42", "GC42"),
  ...run("JB2", "~C43", "GC43"),
  ...run("JB4", "R60", "GR60"),
  ...run("NXb", "JX"),
  ...run("JX", [1590, Y + 70], "LP1", [1720, Y + 70], [1720, Y + 90], "SW1c.A2"),
  ...run("JX", [1590, Y + 140], "LP2", [1740, Y + 140], "JRe", "SW1c.A4"),
  ...run("JRe", [1740, Y + 110], "SW1c.A3"),
  ...run("SW1c.A", "NYb"),
];

const schematic: Schematic = {
  title: "Gibson GA-300RVT Super 300",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 90, width: 100, text: "Channel 1" },
    { id: "a0b", x: 20, y: 790, width: 100, text: "Channel 2" },
    { id: "a1", x: 2440, y: 1700, width: 800, text: "Heaters, from X and Y: 6EU7 pins 1 and 2; 7199 pins 4 and 5; 12AU7 pins 4 and 5 together, and 9; 6L6GC pins 2 and 7. The winding's center tap is grounded." },
    { id: "a2", x: 2440, y: 1790, width: 800, text: "The bass controls (VR1, VR4) are drawn with a fixed tap for the .01 cap. There is no tapped pot symbol, so R3 and R13 stand for the part of each control beyond the tap." },
    { id: "a3", x: 2440, y: 1880, width: 800, text: "The footswitch connects through a 3-pin plug: pin 1 ground, pin 2 tremolo, pin 3 reverb." },
    { id: "a4", x: 2440, y: 1960, width: 800, text: "The sheet numbers only the tubes, V1 to V9, and names only Compression, Depth, Monitor, Speaker and the two factory adjustments. All other part numbers, names, supply labels and tube pin numbers are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-300rvt-super-300",
  name: "GA-300RVT Super 300",
  maker: "Gibson",
  family: "GA-300",
  code: "GA-300RVT",
  era: "60s GA series",
  summary:
    "A two-channel amp with reverb and tremolo on channel 2 and a compressor on both channels. The compressor and the tremolo each work by a lamp shining on a light-dependent resistor. A pair of fixed-bias 6L6GCs at 455V, with silicon rectifiers and a Monitor jack.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page factory schematic titled only \"GA-300RVT\"; it has no date, and the 60s are our guess from its tubes. \"Super 300\" is from the file name. Most values are clear. Check first: C14 (.005, its last digit is smudged); V2A's cathode voltage (1.3V); R42 and R43 (470K). Each bass control is drawn with a fixed tap for its .01 cap; the sheet gives only the total, 2M, so R3 and R13 (the part beyond the tap) have no value. The sheet also gives no value for the two factory adjustments (VR8, VR10) or the choke, and no type for the diodes, lamps or LDRs. It writes about 5.5V or 8.5V (smudged) at V4B's cathode. The separate switch contacts in the input jacks (SW4 to SW7) are read as closed with no plug in. The 4-pole switch's positions aren't named: Off, Standby, On and On with reversed polarity are read from its contacts. The tone, volume, reverb and speed controls aren't named, and there are no tube pin numbers except on V9 (the standard ones are used). It has a tube placement chart but no wiring layout.",
  sources: [{ file: "Amps1/Gibson/GA/GA-300rvt Super 300.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 45–50W (not on the sheet)",
    preamp: "2 × 6EU7, 7199, 3 × 12AU7, 0A2 (regulator)",
    powerTubes: "2 × 6L6GC (push-pull, fixed bias)",
    rectifier: "Silicon diodes",
    bias: "fixed",
    controls: "Each channel: Treble, Bass, Volume. Channel 2: Reverb, Speed, Depth. Compression switch, 4-position Off-Standby-On switch with polarity",
    speaker: "Not on the sheet",
    difficulty: 5,
    buildHours: "45–70",
    approxCost: "$900–1,500",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 2,
    board: "tagstrip",
    reverb: true,
    tremolo: "opto",
    deathCap: true,
    extraSteps: [
      {
        title: "Set the tremolo lamp",
        body: "VR8 sets how brightly the lamp in LDR2 idles. Start with it at its highest resistance and lower it until the tremolo is smooth and deep without clicking.",
      },
      {
        title: "Set the compressor",
        body: "VR10 sets how much of the speaker signal reaches the lamp in LDR1. Start at its highest resistance, close the Compression switch and lower it until loud chords are held back.",
        warning: "The lamp runs straight from the speaker output. Too low a resistance can burn it out.",
      },
    ],
    finalNotes: "The tremolo runs only with its footswitch section closed: without the footswitch plugged in, it stays off.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalPlate: "455V",
    typicalGridBias: "-50V",
  }),
  mods: [
    {
      title: "Remove the death cap",
      body: "C35 connects the mains to the chassis. If it fails, it can put mains voltage on your guitar strings. With a grounded cord it does nothing useful: leave it out.",
      patch: { removeParts: ["C35", "GC35"] },
    },
    {
      title: "Tremolo without a footswitch",
      body: "Grounding the speed control directly keeps the tremolo running all the time; turn Depth down to stop it.",
      patch: { removeParts: ["SW8"], removeWires: [], addWires: [{ id: "mod-trem", a: "VR11.cw", b: "GSW8.g", via: [[2460, 1400]] }] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 2,
    noval: 6,
    mini7: 1,
    knobs: 9,
    reverbTank: true,
    footswitch: true,
    extra: [
      { item: "Input jacks with a separate normally closed contact", qty: 4 },
      { item: "Speaker jack (shorting) and Monitor jack", qty: 2 },
      { item: "4-position, 4-pole mains and standby switch", qty: 1 },
      { item: "Lamp and LDR units", qty: 2 },
      { item: "3-pin footswitch socket and plug", qty: 1 },
      { item: "Pilot lights, green and red", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
