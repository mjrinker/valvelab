/**
 * Gibson GA-200 Rhythm King: transcribed from the one-page factory schematic Amps1/Gibson/GA/GA-200 Rhythm King.pdf.
 * The sheet numbers only the tubes (V1 to V11), the switches S1 and S2 and the speaker jacks J1 and J2;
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
const ta = { P: "1", G: "2", K: "3" };
const tb = { P: "6", G: "7", K: "8" };
const sk7 = { pinNums: { P: "8", G1: "4", G2: "6", K: "5" }, voltages: { P: "145V", G1: "-0.1V", G2: "42V", K: "1.5V" } };
const beam = { P: "3", G1: "5", G2: "4", K: "8" };
const pwr = { pinNums: beam, voltages: { P: "570V", G1: "-33V", G2: "300V", K: "0V" } };

const M = 300; // middle of the push-pull stages
const Y = 1550; // power transformer
const F = 1400; // filter string
const names = ["Off", "Standby", "On"];

/** Two inputs, each with its own half of a 12AX7, and their plate loads */
interface Channel {
  n: number;
  y: number;
  j: number;
  r: number;
  k: string;
  vp: string;
  vk: string;
}
const ch1: Channel = { n: 1, y: 150, j: 3, r: 1, k: "C1", vp: "135V", vk: "1.15V" };
const ch2: Channel = { n: 2, y: 700, j: 5, r: 14, k: "C8", vp: "120V", vk: "1.1V" };
const inputs = ({ n, y, j, r, k, vp, vk }: Channel): Part[] => [
  ...[0, 1].flatMap((i) => {
    const yy = y + 260 * i;
    return [
      c("jacksw", `J${j + i}`, 70, yy, 0, `In ${i + 1}`, `Input ${i + 1}, channel ${n}. With no plug in, its contact grounds the input.`, { panel: "" }),
      jn(`JJ${j + i}`, 130, yy + 20),
      gnd(`GJ${j + i}`, 130, yy + 50),
      jn(`JT${j + i}`, 200, yy),
      c("resistor", `R${r + i}`, 200, yy + 50, 90, "1M", "Grid leak."),
      gnd(`GR${r + i}`, 200, yy + 90),
    ];
  }),
  c("triode", `V${n}A`, 360, y, 0, "12AX7", `First stage for input 1 of channel ${n}.`, { pinNums: ta, voltages: { P: vp, G: "0V", K: vk } }),
  c("triode", `V${n}B`, 360, y + 260, 180, "12AX7", `First stage for input 2 of channel ${n}.`, { ...flip, pinNums: tb, voltages: { P: vp, G: "0V", K: vk } }),
  jn(`JKa${n}`, 360, y + 130),
  jn(`JKb${n}`, 310, y + 130),
  c("resistor", `R${r + 2}`, 310, y + 180, 90, "820Ω", `Cathode resistor shared by both halves of V${n}.`),
  gnd(`GR${r + 2}`, 310, y + 220),
  c("ecap", k, 250, y + 180, 90, "20", `V${n} cathode bypass.`),
  gnd(`G${k}`, 250, y + 220),
  jn(`JPa${n}`, 450, y - 70),
  c("resistor", `R${r + 3}`, 450, y + 30, 90, "220K", `V${n}A plate load.`),
  jn(`JBa${n}`, 450, y + 130),
  nl(`NBa${n}`, 480, y + 130, 0, "B+5"),
  c("resistor", `R${r + 4}`, 450, y + 230, 90, "220K", `V${n}B plate load.`),
  jn(`JPb${n}`, 450, y + 330),
];

const parts: Part[] = [
  ...inputs(ch1),
  ...inputs(ch2),

  /* ---- Channel 1 tone and volume ---- */
  jn("JC1", 570, 80),
  c("capacitor", "C2", 570, 180, 90, ".005", "Treble control: passes V1A's highs around R6."),
  jn("JM1", 570, 280),
  c("capacitor", "C3", 570, 380, 90, ".005", "Treble control: passes V1B's highs around R7."),
  jn("JC2", 570, 480),
  c("resistor", "R6", 650, 80, 0, "100K", "Mixes input 1 into the channel."),
  c("resistor", "R7", 650, 480, 0, "100K", "Mixes input 2 into the channel."),
  jn("JN1", 740, 80),
  jn("JN2", 840, 80),
  c("pot", "VR1", 840, 280, 270, "2M linear", "Treble control, channel 1 (the sheet doesn't name it): passes the highs at one end, takes them to ground through C4 at the other.", flip),
  c("capacitor", "C4", 840, 380, 90, ".02", "Treble control: takes the highs to ground."),
  gnd("GC4", 840, 430),
  jn("JN3", 980, 80),
  c("resistor", "R8", 980, 140, 90, "100K", "In series with the Bass control."),
  c("pot", "VR2", 980, 280, 90, "2M linear", "Bass control, channel 1 (the sheet doesn't name it), wired as a variable resistor: the lower its resistance, the more bass gets through."),
  jn("JL1", 980, 340),
  c("capacitor", "C5", 980, 390, 90, ".02", "Bass control: takes everything but the bass to ground."),
  gnd("GC5", 980, 430),
  c("capacitor", "C6", 1060, 80, 0, ".0005", "Passes the highs around the Bass control."),
  jn("JN4", 1140, 80),
  c("resistor", "R9", 1140, 140, 90, "100K", "Brings the bass back in with the highs."),
  jn("JL2", 1140, 280),
  c("capacitor", "C7", 1210, 80, 0, ".05", "Coupling cap to the volume control."),
  c("pot", "VR3", 1320, 150, 270, "1M linear", "Volume control, channel 1 (the sheet doesn't name it). The signal goes in at its wiper.", flip),
  gnd("GVR3", 1320, 200),
  jn("JMX", 1400, 80),

  /* ---- Channel 2 tone and volume ---- */
  c("resistor", "R19", 550, 630, 0, "100K", "Mixes input 1 into the channel."),
  c("resistor", "R20", 550, 1030, 0, "100K", "Mixes input 2 into the channel."),
  jn("JN5", 620, 630),
  c("capacitor", "C9", 700, 630, 0, ".05", "Coupling cap to the tone controls."),
  jn("JQ", 820, 630),
  c("capacitor", "C10", 960, 630, 0, ".001", "Bass control: blocks the lows unless the Bass control shorts it."),
  jn("JQ2", 820, 760),
  c("pot", "VR4", 730, 760, 90, "1M audio", "Treble control, channel 2 (the sheet doesn't name it), wired as a variable resistor: the lower its resistance, the more highs go to ground. One end isn't connected."),
  c("capacitor", "C11", 820, 810, 90, ".00025", "Takes the highest highs around the Treble control."),
  jn("JQ3", 730, 860),
  c("capacitor", "C12", 730, 910, 90, ".01", "Treble control: takes the highs to ground."),
  gnd("GC12", 730, 950),
  c("pot", "VR5", 930, 760, 270, "2M linear", "Bass control, channel 2 (the sheet doesn't name it), wired as a variable resistor across C10. One end isn't connected.", flip),
  jn("JW", 1060, 630),
  jn("JW2", 1060, 690),
  c("pot", "VR6", 1170, 760, 270, "1M audio", "Volume control, channel 2 (the sheet doesn't name it). The signal goes in at its wiper.", flip),
  gnd("GVR6", 1170, 810),
  c("resistor", "R21", 1270, 630, 0, "220K", "Mixes channel 2 with channel 1."),

  /* ---- Phase splitter ---- */
  c("capacitor", "C13", 1470, 80, 0, ".01", "Coupling cap to the phase splitter."),
  jn("JG3", 1540, 80),
  c("resistor", "R10", 1540, 200, 90, "470K", "V3 grid leak."),
  jn("JST", 1540, M),
  c("resistor", "R11", 1540, 370, 90, "22K", "V3 cathode load, equal to the plate load. Its top is marked * on the sheet, for a second grid voltage reading in the chart."),
  gnd("GR11", 1540, 420),
  c("triode", "V3", 1680, 80, 0, "12AY7", "Phase splitter (split load, or cathodyne): equal and opposite signals from its plate and cathode. The other half isn't drawn.", { pinNums: ta, voltages: { P: "200V", K: "69V" } }),
  c("resistor", "R12", 1680, 200, 90, "470Ω", "Sets V3's bias."),
  jn("JS2", 1680, M),
  jn("JPP", 1800, 0),
  c("resistor", "R13", 1800, -60, 90, "22K", "V3 plate load."),
  nl("NR13", 1800, -110, 270, "B+4"),
  jn("JPP2", 1870, 0),
  jn("JS3", 1760, M),
  c("capacitor", "C14", 1960, 0, 0, ".05", "Coupling cap to V6."),
  c("capacitor", "C15", 1960, M, 0, ".05", "Coupling cap to V7."),

  /* ---- Compressor drive ---- */
  c("capacitor", "C16", 1760, 420, 90, ".05", "Sends the cathode signal to the compressor."),
  c("capacitor", "C17", 1870, 420, 90, ".05", "Sends the plate signal to the compressor."),
  c("resistor", "R22", 1760, 520, 90, "910K", "With R24, cuts the signal to the compressor to about a tenth."),
  c("resistor", "R23", 1870, 520, 90, "910K", "With R25, cuts the signal to the compressor to about a tenth."),
  jn("JSa", 1760, 620),
  jn("JSb", 1870, 620),
  c("switch", "S2a", 1690, 620, 180, "Compressor off", "Compressor switch (S2), first section: closed, it grounds V5's grid, which turns the compressor off.", { link: "s2", panel: "" }),
  gnd("GS2a", 1640, 620, 90),
  c("switch", "S2b", 1940, 620, 0, "Compressor off", "Compressor switch (S2), second section: closed, it grounds V4's grid.", { link: "s2", panel: "" }),
  gnd("GS2b", 1990, 620, 270),
  jn("JRa", 1760, 710),
  jn("JRb", 1870, 710),
  c("resistor", "R24", 1690, 710, 180, "100K", "V5 grid leak."),
  gnd("GR24", 1640, 710, 90),
  c("resistor", "R25", 1940, 710, 0, "100K", "V4 grid leak."),
  gnd("GR25", 1990, 710, 270),

  /* ---- Compressor ---- */
  c("triode", "V4A", 2060, 880, 0, "6BJ8", "Compressor amplifier, one phase. V4's two diodes are drawn beside it.", { voltages: { P: "100V", G: "0V", K: "4.9V" } }),
  c("triode", "V5A", 2060, 1280, 180, "6BJ8", "Compressor amplifier, the other phase. V5's two diodes are drawn beside it.", { ...flip, voltages: { P: "110V", G: "0V", K: "4.9V" } }),
  jn("JKc", 2060, 1080),
  jn("JKl", 1990, 1080),
  c("resistor", "R26", 1990, 1130, 90, "1.5K", "Cathode resistor shared by V4 and V5. Its voltage also holds back the first diode of each tube, so quiet notes aren't compressed."),
  gnd("GR26", 1990, 1180),
  c("ecap", "C18", 1910, 1130, 90, "20", "Bypass for the compressor's cathodes."),
  gnd("GC18", 1910, 1180),
  jn("JP4", 2170, 810),
  c("resistor", "R27", 2170, 940, 90, "100K", "V4 plate load."),
  jn("JBc", 2170, 1030),
  nl("NBc", 2200, 1030, 0, "B+4"),
  c("resistor", "R28", 2170, 1220, 90, "100K", "V5 plate load."),
  jn("JP5", 2170, 1350),
  c("capacitor", "C19", 2250, 810, 0, ".05", "Feeds V4's amplified signal to its diodes."),
  c("capacitor", "C20", 2250, 1350, 0, ".05", "Feeds V5's amplified signal to its diodes."),
  jn("JD4", 2330, 810),
  jn("JD5", 2330, 1350),
  c("diode", "V4B", 2330, 920, 90, "6BJ8", "V4's first diode. It charges C19 on positive peaks."),
  c("diode", "V5B", 2330, 1240, 270, "6BJ8", "V5's first diode. It charges C20 on positive peaks."),
  jn("JKd", 2330, 1080),
  c("diode", "V4C", 2410, 810, 180, "6BJ8", "V4's second diode: passes the negative voltage to the driver tubes' grids."),
  c("diode", "V5C", 2410, 1350, 180, "6BJ8", "V5's second diode: passes the negative voltage to the driver tubes' grids."),
  jn("JX4", 2500, 810),
  jn("JX5", 2500, 1350),
  c("capacitor", "C21", 2500, 1410, 90, ".05", "Smooths the compressor's control voltage. With R31 it sets how long the compressor takes to let go."),
  gnd("GC21", 2500, 1460),

  /* ---- Driver ---- */
  jn("JSg", 2100, 0),
  c("mswitch", "S1A", 2100, 200, 90, "Off-Stby-On", "Mains and standby switch (S1), first section: in Off and Standby it joins the two driver grids, so their signals cancel and the amp is silent.", { link: "s1", poles: 1, throws: 3, throwNames: names, panel: "" }),
  jn("JSj", 2100, 270),
  jn("JSh", 2100, 600),
  jn("JG6", 2240, 0),
  c("resistor", "R29", 2240, 120, 90, "220K", "V6 grid leak. It returns to the compressor's control voltage instead of ground."),
  jn("JC", 2240, M),
  c("resistor", "R30", 2240, 480, 90, "220K", "V7 grid leak, also to the control voltage."),
  jn("JG7", 2240, 600),
  c("resistor", "R31", 2310, M, 0, "2.2M", "Lets the control voltage drain away slowly."),
  jn("JGm", 2360, M),
  gnd("GGm", 2360, M + 20),
  c("resistor", "R32", 2410, M, 0, "220Ω", "Cathode resistor shared by V6 and V7."),
  jn("JK6", 2470, M),
  c("pentode", "V6", 2470, 0, 0, "6SK7", "Push-pull driver. The more negative its grid, the less it amplifies: that is how the compressor works. Its suppressor grid (pin 3) goes to ground.", sk7),
  c("pentode", "V7", 2470, 600, 180, "6SK7", "Push-pull driver, the other half. Its suppressor grid (pin 3) goes to ground.", { ...flip, ...sk7 }),
  jn("JSC", 2530, M),
  c("resistor", "R33", 2590, M, 0, "150K", "Screen supply for V6 and V7."),
  jn("JB4", 2670, M),
  nl("NB4", 2700, M, 0, "B+4"),
  jn("JP6", 2670, -70),
  c("resistor", "R34", 2670, 100, 90, "47K", "V6 plate load."),
  c("resistor", "R35", 2670, 500, 90, "47K", "V7 plate load."),
  jn("JP7", 2670, 670),
  c("capacitor", "C22", 2750, -70, 0, ".05", "Coupling cap to V8."),
  c("capacitor", "C23", 2750, 670, 0, ".05", "Coupling cap to V9."),

  /* ---- Power stage ---- */
  jn("JG8", 2830, -70),
  c("resistor", "R36", 2830, 100, 90, "47K", "V8 grid leak, to the bias supply."),
  jn("JBS", 2830, M),
  nl("NBS", 2860, M, 0, "Bias"),
  c("resistor", "R37", 2830, 500, 90, "47K", "V9 grid leak, to the bias supply."),
  jn("JG9", 2830, 670),
  c("resistor", "R38", 2920, -70, 0, "1K", "V8 grid stopper."),
  c("resistor", "R39", 2920, 670, 0, "1K", "V9 grid stopper."),
  c("pentode", "V8", 3060, -70, 0, "6550", "One of two push-pull power tubes, fixed bias.", pwr),
  c("pentode", "V9", 3060, 670, 180, "6550", "One of two push-pull power tubes, fixed bias.", { ...flip, ...pwr }),
  jn("JK8", 3060, M),
  gnd("GK8", 3030, M, 90),
  jn("JS8", 3140, M),
  nl("NS8", 3170, M, 0, "B+3"),
  c("xfmr", "T2", 3400, M, 0, "Output", "Output transformer: 5000Ω primary, 4Ω secondary. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "5000Ω" }, { side: "R", pins: ["S1", "S2"], label: "4Ω" }] }),
  nl("NCT", 3320, M, 180, "B+1"),
  c("jacksw", "J1", 3660, M - 10, 0, "Speaker", "First speaker jack. With no plug in, it shorts the output, which protects the output transformer.", { ...flip, panel: "" }),
  c("jack", "J2", 3660, M + 130, 0, "Ext. speaker", "Second speaker jack, in parallel with J1. Use J1 first: its contact shorts both until it has a plug in it.", { ...flip, panel: "" }),
  jn("JSW", 3500, M + 10),
  jn("JSS", 3540, M + 10),
  jn("JSS2", 3540, M + 150),
  gnd("GSS", 3540, M + 180),
  jn("JSP", 3590, M - 10),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y, 0, "117V AC", "AC cord, 50-60 cycles, drawn with two wires: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 50),
  c("mswitch", "S1B", 430, Y - 10, 0, "Off-Stby-On", "Mains and standby switch (S1), second section: mains on in Standby and On. It is on the preamp chassis.", { link: "s1", poles: 1, throws: 3, throwNames: names, panel: "" }),
  jn("JS1", 520, Y - 10),
  c("fuse", "F1", 430, Y + 80, 0, "Fuse", "Mains fuse, drawn without a value."),
  c("xfmr", "T1", 720, Y, 0, "Power", "Power transformer, with a grounded shield: primary; 5V rectifier winding; HV secondary with a grounded center tap and a tap for the bias supply; 6.3V winding with its center tap on the bias supply; a separate winding (X) for V10's heater. The sheet gives no part number, HV or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "117V" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HVT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }, { side: "R", pins: ["X1", "X2"], label: "X" }] }),
  gnd("GCT", 800, Y - 50, 270),
  nl("NHa", 820, Y + 20, 0, "HTR a"),
  nl("NHCT", 820, Y + 50, 0, "Bias"),
  nl("NHb", 820, Y + 80, 0, "HTR b"),
  nl("NX1", 820, Y + 110, 0, "X1"),
  nl("NX2", 820, Y + 140, 0, "X2"),
  nl("NLa", 1060, Y + 210, 180, "HTR a"),
  c("lamp", "LP1", 1110, Y + 210, 0, "Pilot", "Pilot lamp, on the preamp chassis."),
  nl("NLb", 1160, Y + 210, 0, "HTR b"),

  /* ---- Rectifier, filters and screen regulator ---- */
  c("rectifier", "V11", 950, F - 30, 0, "GZ34", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" }, voltages: { F2: "580V" } }),
  jn("JR", 960, Y - 100),
  jn("JF0", 1060, F),
  c("ecap", "C24", 1060, F + 50, 90, "20", "First filter (reservoir) cap."),
  gnd("GC24", 1060, F + 100),
  c("choke", "L1", 1140, F, 0, "3H", "Filter choke."),
  jn("JF1", 1220, F),
  nl("NF1", 1220, F - 30, 270, "B+1", "+570V"),
  c("ecap", "C25", 1220, F + 50, 90, "20", "Second filter cap. It feeds the power tubes' plates."),
  gnd("GC25", 1220, F + 100),
  jn("JD1", 1320, F),
  c("resistor", "R40", 1320, F + 50, 90, "100K", "With R41, halves the supply to set V10's grid voltage."),
  jn("JD2", 1320, F + 100),
  c("resistor", "R41", 1320, F + 150, 90, "100K", "With R40, sets V10's grid voltage."),
  gnd("GR41", 1320, F + 200),
  jn("JD3", 1390, F + 100),
  c("ecap", "C26", 1390, F + 150, 90, "10", "Keeps V10's grid voltage steady."),
  gnd("GC26", 1390, F + 200),
  c("pentode", "V10", 1490, F + 100, 0, "6V6", "Voltage regulator for the power tubes' screens and everything before them: its cathode follows its grid, at about 300V. Its heater has its own winding (X).", { pinNums: beam, voltages: { P: "570V", G1: "285V", G2: "570V", K: "300V" } }),
  jn("JD4p", 1490, F),
  jn("JF2", 1640, F),
  nl("NF2", 1640, F - 30, 270, "B+3", "+300V"),
  c("ecap", "C27", 1640, F + 50, 90, "10", "Filter cap for the power tubes' screens."),
  gnd("GC27", 1640, F + 100),
  c("resistor", "R42", 1730, F, 0, "2.7K", "Dropping resistor to the driver, phase splitter and compressor."),
  jn("JF3", 1820, F),
  nl("NF3", 1820, F - 30, 270, "B+4", "+265V"),
  c("ecap", "C28", 1820, F + 50, 90, "20", "Filter cap for V3 to V7."),
  gnd("GC28", 1820, F + 100),
  c("resistor", "R43", 1910, F, 0, "4.7K", "Dropping resistor to V1 and V2."),
  jn("JF4", 2000, F),
  nl("NF4", 2000, F - 30, 270, "B+5"),
  c("ecap", "C29", 2000, F + 50, 90, "16", "Filter cap for V1 and V2."),
  gnd("GC29", 2000, F + 100),

  /* ---- Bias supply ---- */
  c("diode", "D1", 1070, Y + 90, 180, "Diode", "Bias rectifier: makes the negative voltage. The sheet gives no type."),
  jn("JB1", 1160, Y + 90),
  c("ecap", "C30", 1160, Y + 140, 270, "10", "First bias filter cap. The sheet marks no polarity: + goes to ground, because the voltage is negative."),
  gnd("GC30", 1160, Y + 180),
  c("resistor", "R44", 1240, Y + 90, 0, "470Ω", "Bias filter resistor."),
  jn("JB2", 1320, Y + 90),
  c("ecap", "C31", 1320, Y + 140, 270, "50", "Second bias filter cap, + to ground."),
  gnd("GC31", 1320, Y + 180),
  jn("JB3", 1410, Y + 90),
  c("resistor", "R45", 1410, Y + 140, 90, "3.3K", "Bias supply load: sets the bias voltage."),
  gnd("GR45", 1410, Y + 180),
  nl("NB0", 1460, Y + 90, 0, "Bias", "-33V"),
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

const inputWires = ({ n, y, j, r, k }: Channel): Wire[] => [
  ...[0, 1].flatMap((i) => {
    const yy = y + 260 * i;
    return [
      ...run(`J${j + i}.T`, `JT${j + i}`, `V${n}${i ? "B" : "A"}.G`),
      ...run(`JT${j + i}`, `R${r + i}`, `GR${r + i}`),
      ...run(`J${j + i}.SW`, [130, yy - 20], `JJ${j + i}`, `GJ${j + i}`),
      ...run(`J${j + i}.S`, `JJ${j + i}`),
    ];
  }),
  ...run(`V${n}A.K`, `JKa${n}`, `V${n}B.K`),
  ...run(`JKa${n}`, `JKb${n}`, `R${r + 2}`, `GR${r + 2}`),
  ...run(`JKb${n}`, [250, y + 130], k, `G${k}`),
  ...run(`V${n}A.P`, [360, y - 70], `JPa${n}`, `R${r + 3}`, `JBa${n}`, `R${r + 4}`, `JPb${n}`, [360, y + 330], `V${n}B.P`),
  ...run(`JBa${n}`, `NBa${n}`),
];

const wires: Wire[] = [
  ...inputWires(ch1),
  ...inputWires(ch2),
  // Channel 1
  ...run("JPa1", "JC1", "R6", "JN1", "JN2", "JN3", "C6", "JN4", "C7", [1260, 80], [1260, 150], "VR3.w"),
  ...run("JPb1", "JC2", "R7", [740, 480], "JN1"),
  ...run("JC1", "C2", "JM1", "C3", "JC2"),
  ...run("JM1", "VR1.w"),
  ...run("JN2", "VR1.cw"),
  ...run("VR1.ccw", "C4", "GC4"),
  ...run("JN3", "R8", "VR2.cw"),
  ...run("VR2.ccw", "JL1", "C5", "GC5"),
  ...run("VR2.w", "JL2", [1140, 340], "JL1"),
  ...run("JN4", "R9", "JL2"),
  ...run("VR3.ccw", "GVR3"),
  ...run("VR3.cw", [1320, 80], "JMX", "C13", "JG3", "V3.G"),
  // Channel 2
  ...run("JPa2", "R19", "JN5", "C9", "JQ", "C10", "JW", "JW2", [1060, 760], "VR6.w"),
  ...run("JPb2", "R20", [620, 1030], "JN5"),
  ...run("JQ", "JQ2", "C11", [820, 860], "JQ3"),
  ...run("JQ2", "VR4.w"),
  ...run("VR4.ccw", "JQ3", "C12", "GC12"),
  ...run("JQ2", "VR5.w"),
  ...run("VR5.cw", [930, 690], "JW2"),
  ...run("VR6.ccw", "GVR6"),
  ...run("VR6.cw", [1170, 630], "R21", [1400, 630], "JMX"),
  // Phase splitter
  ...run("JG3", "R10", "JST", "R11", "GR11"),
  ...run("V3.K", "R12", "JS2"),
  ...run("JST", "JS2", "JS3", "C15", [2030, M], [2030, 600], "JSh", "JG7", "V7.G1"),
  ...run("V3.P", [1680, 0], "JPP", "JPP2", "C14", "JSg", "JG6", "V6.G1"),
  ...run("NR13", "R13", "JPP"),
  // Compressor
  ...run("JS3", "C16", "R22", "JSa", "JRa", [1760, 1280], "V5A.G"),
  ...run("JPP2", "C17", "R23", "JSb", "JRb", [1870, 880], "V4A.G"),
  ...run("JSa", "S2a", "GS2a"),
  ...run("JSb", "S2b", "GS2b"),
  ...run("JRa", "R24", "GR24"),
  ...run("JRb", "R25", "GR25"),
  ...run("V4A.K", "JKc", "V5A.K"),
  ...run("JKc", "JKl", "R26", "GR26"),
  ...run("JKl", [1910, 1080], "C18", "GC18"),
  ...run("JKc", "JKd"),
  ...run("V4A.P", [2060, 810], "JP4", "C19", "JD4", "V4C.k"),
  ...run("V5A.P", [2060, 1350], "JP5", "C20", "JD5", "V5C.k"),
  ...run("JP4", "R27", "JBc", "R28", "JP5"),
  ...run("JBc", "NBc"),
  ...run("JD4", "V4B", "JKd"),
  ...run("JD5", "V5B", "JKd"),
  ...run("V4C.a", "JX4", "JX5", "C21", "GC21"),
  ...run("V5C.a", "JX5"),
  ...run("JX4", [2500, 740], [2190, 740], [2190, M], "JC"),
  // Driver
  ...run("JSg", "S1A.A"),
  ...run("S1A.A2", "JSj", "JSh"),
  ...run("S1A.A1", [2120, 270], "JSj"),
  ...run("JG6", "R29", "JC", "R30", "JG7"),
  ...run("JC", "R31", "JGm", "R32", "JK6"),
  ...run("JGm", "GGm"),
  ...run("V6.K", "JK6", "V7.K"),
  ...run("V6.G2", [2530, -10], "JSC", [2530, 610], "V7.G2"),
  ...run("JSC", "R33", "JB4", "NB4"),
  ...run("V6.P", [2470, -70], "JP6", "C22", "JG8", "R38", "V8.G1"),
  ...run("V7.P", [2470, 670], "JP7", "C23", "JG9", "R39", "V9.G1"),
  ...run("JP6", "R34", "JB4", "R35", "JP7"),
  // Power stage
  ...run("JG8", "R36", "JBS", "R37", "JG9"),
  ...run("JBS", "NBS"),
  ...run("V8.K", "JK8", "V9.K"),
  ...run("JK8", "GK8"),
  ...run("V8.G2", [3140, -80], "JS8", [3140, 680], "V9.G2"),
  ...run("JS8", "NS8"),
  ...run("V8.P", [3060, -140], [3330, -140], [3330, M - 20], "T2.P1"),
  ...run("V9.P", [3060, 740], [3330, 740], [3330, M + 20], "T2.P2"),
  ...run("T2.CT", "NCT"),
  ...run("T2.S1", "JSP", "J1.T"),
  ...run("JSP", [3590, M + 130], "J2.T"),
  ...run("T2.S2", "JSW", "JSS", "J1.S"),
  ...run("J1.SW", [3500, M - 30], "JSW"),
  ...run("JSS", "JSS2", "GSS"),
  ...run("JSS2", "J2.S"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "S1B.A"),
  ...run("S1B.A2", "JS1", "T1.P1"),
  ...run("S1B.A3", [520, Y + 10], "JS1"),
  ...run("AC.N", [200, Y + 10], [200, Y + 80], "F1", [620, Y + 80], [620, Y + 10], "T1.P2"),
  // Rectifier, filters and regulator
  ...run("T1.R1", [940, Y - 120], "V11.F1"),
  ...run("T1.R2", "JR", "V11.F2"),
  ...run("T1.HV1", [850, Y - 70], [850, F - 100], [970, F - 100], "V11.P2"),
  ...run("T1.HV2", [880, Y - 10], [880, F - 80], [930, F - 80], "V11.P1"),
  ...run("T1.HVCT", "GCT"),
  ...run("JR", [1010, Y - 100], [1010, F], "JF0", "L1", "JF1", "JD1", "JD4p", [1550, F], [1550, F + 90], "V10.G2"),
  ...run("JD4p", "V10.P"),
  ...run("JD1", "R40", "JD2", "R41", "GR41"),
  ...run("JD2", "JD3", "V10.G1"),
  ...run("JD3", "C26", "GC26"),
  ...run("V10.K", [1490, F + 170], [1590, F + 170], [1590, F], "JF2", "R42", "JF3", "R43", "JF4"),
  ...run("JF0", "C24", "GC24"),
  ...run("NF1", "JF1", "C25", "GC25"),
  ...run("NF2", "JF2", "C27", "GC27"),
  ...run("NF3", "JF3", "C28", "GC28"),
  ...run("NF4", "JF4", "C29", "GC29"),
  // Heaters and bias
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", [790, Y + 40], [790, Y + 50], "NHCT"),
  ...run("T1.H2", [790, Y + 60], [790, Y + 80], "NHb"),
  ...run("T1.X1", [790, Y + 90], [790, Y + 110], "NX1"),
  ...run("T1.X2", [780, Y + 110], [780, Y + 140], "NX2"),
  ...run("NLa", "LP1", "NLb"),
  ...run("T1.HVT", [1000, Y - 30], [1000, Y + 90], "D1.k"),
  ...run("D1.a", "JB1", "R44", "JB2", "JB3", "NB0"),
  ...run("JB1", "~C30", "GC30"),
  ...run("JB2", "~C31", "GC31"),
  ...run("JB3", "R45", "GR45"),
];

const schematic: Schematic = {
  title: "Gibson GA-200 Rhythm King",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 40, width: 100, text: "Channel 1" },
    { id: "a0b", x: 20, y: 590, width: 100, text: "Channel 2" },
    { id: "a0c", x: 1900, y: 780, width: 100, text: "Compressor" },
    { id: "a1", x: 2640, y: 1000, width: 900, text: "Heaters (HTR a and HTR b): 12AX7 and 12AY7 pins 4 and 5 to one side, 9 to the other; 6SK7, 6550 pins 2 and 7; 6BJ8 as its data sheet shows. Their center tap sits on the bias supply, about -33V, which cuts hum. V10's heater has its own winding (X1, X2), because its cathode is at 300V." },
    { id: "a2", x: 2640, y: 1110, width: 900, text: "Voltages: measured to the chassis with an 11 megohm V.T.V.M. Each 6BJ8 (V4, V5) holds one triode and two diodes, drawn apart here." },
    { id: "a3", x: 2640, y: 1200, width: 900, text: "The preamp (V1 to V5, the controls, the switches and the pilot lamp) and the main amp are separate chassis, joined by two multi-pin plugs: signal, supply, control voltage and ground on one, heaters and mains on the other. The plugs are left out here." },
    { id: "a4", x: 2640, y: 1310, width: 900, text: "The sheet numbers only the tubes, S1, S2, J1 and J2. All other part numbers, the tube pin numbers, the supply labels and the control names are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-200-rhythm-king",
  name: "GA-200 Rhythm King",
  maker: "Gibson",
  family: "GA-200",
  code: "GA-200",
  era: "50s GA series",
  summary:
    "A big two-channel amp with a built-in compressor: a pair of 6550s on 570V, a 6V6 that regulates their screens, and two 6SK7 drivers that turn themselves down when a pair of 6BJ8s senses loud playing. Each of the four inputs has its own 12AX7 half.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page factory schematic titled only \"GA 200\"; it has no date, and the 50s are our guess. The lettering is thick and several values are filled in. Check first: R33 (150K); R40 and R41 (100K, filled in); R45 (3.3K); C6 (.0005) and C10 (.001); C4 (.02); R32 (220Ω); V2's plate (120V), V4's (100V) and V5's (110V). V3's grid voltage and the rectifier's AC voltage (470V RMS on the GA-400's sheet) are unreadable and left out. V3 is read as a 12AY7, V4 and V5 as 6BJ8s. S1 is drawn with its positions unnamed: Off, Standby and On are read from its contacts. Gibson's clearer GA-400 sheet, which has the same power amp, compressor and switch, was used to check those contacts and R33, R40, R41 and R45; it shows the same values. The sheet doesn't name the tone and volume controls or S2, and gives no tube pin numbers (the standard ones are used, none for the 6BJ8), cap polarities, fuse value or diode type. It has tube location sketches but no wiring layout.",
  sources: [{ file: "Amps1/Gibson/GA/GA-200 Rhythm King.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 60–70W (not on the sheet)",
    preamp: "2 × 12AX7, 12AY7 (phase splitter), 2 × 6BJ8 (compressor), 2 × 6SK7 (driver), 6V6 (regulator)",
    powerTubes: "2 × 6550 (push-pull, fixed bias)",
    rectifier: "GZ34",
    bias: "fixed",
    controls: "Each channel: Treble, Bass, Volume. Compressor switch, Off-Standby-On switch",
    speaker: "4Ω (size not on the sheet)",
    difficulty: 5,
    buildHours: "45–70",
    approxCost: "$1,100–1,700",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "GZ34",
    bias: "fixed",
    powerTube: "6550",
    powerTubeCount: 2,
    board: "tagstrip",
    unloadedBPlus: "over 600V",
    extraSteps: [
      {
        title: "High supply voltage",
        body: "B+1 is 570V with the amp running and higher while the tubes warm up, which is more than a single 500V or 600V electrolytic can take. Stack two caps in series for C24 and C25, each with a 220K 2W resistor across it.",
        warning: "570V is more dangerous than most guitar amps. Drain the caps and measure before touching anything.",
      },
      {
        title: "Heater windings",
        body: "The main heater winding's center tap goes to the bias supply, not to ground: don't also ground the heaters, or the power tubes lose their bias. V10's heater needs its own winding, because its cathode sits at 300V.",
      },
      {
        title: "Compressor",
        body: "Match V6 and V7: any difference between the two 6SK7s comes out as a thump when the compressor acts.",
      },
    ],
    finalNotes: "To test the compressor, measure the joint of R29 and R30 with a high-impedance meter: it should go negative when you play hard.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6550",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalPlate: "570V",
    typicalGridBias: "-33V",
  }),
  mods: [
    {
      title: "Slower release",
      body: "Changing C21 to .1 makes the compressor take twice as long to let go, for a smoother, more even sustain.",
      patch: { changeParts: [{ id: "C21", set: { value: ".1", role: "Smooths the compressor's control voltage, now with about twice the release time." } }] },
    },
    {
      title: "Separate the channels more",
      body: "The channel 1 volume control connects straight to the mix point, so turning it down also turns channel 2 down. A 220K resistor in series, like R21 on channel 2, keeps them apart. Channel 1 gets a little quieter.",
      patch: {
        removeWires: [{ a: "VR3.cw", b: "JMX.j" }],
        addParts: [{ id: "mod-R1", kind: "resistor", x: 1320, y: 60, rot: 90, ref: "R46", value: "220K", role: "Mixes channel 1 with channel 2." }],
        addWires: [
          { id: "mod-w1", a: "VR3.cw", b: "mod-R1.2" },
          { id: "mod-w2", a: "mod-R1.1", b: "JMX.j", via: [[1400, 30]] },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 6,
    noval: 5,
    knobs: 6,
    extra: [
      { item: "Input jacks, switched", qty: 4 },
      { item: "Speaker jacks (one shorting)", qty: 2 },
      { item: "3-position, 2-pole mains and standby switch", qty: 1 },
      { item: "2-pole compressor switch", qty: 1 },
      { item: "Multi-pin plugs and sockets, to join the two chassis", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
