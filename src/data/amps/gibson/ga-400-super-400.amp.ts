/**
 * Gibson GA-400 Super 400: transcribed from the one-page factory schematic Amps1/Gibson/GA/GA-400 Super 400.pdf.
 * The sheet numbers only the tubes (V1 to V12), the switches S1 and S2 and the speaker jacks J1 and J2;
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
const Y = 2070; // power transformer
const F = 1920; // filter string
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
const ch2: Channel = { n: 2, y: 700, j: 5, r: 10, k: "C8", vp: "110V", vk: "0.85V" };
const ch3: Channel = { n: 3, y: 1250, j: 7, r: 18, k: "C12", vp: "105V", vk: "0.9V" };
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

/** Channels 2 and 3: mixing, tone controls and volume. Caps: coupling, bass, across the treble control (or none), treble. */
const tone = ({ n, y }: Channel, vr: string, r: number, k: number, v: string[]): Part[] => {
  const [treble, bass, volume] = [vr, `VR${+vr.slice(2) + 1}`, `VR${+vr.slice(2) + 2}`];
  const ck = [`C${k}`, `C${k + 1}`, `C${k + 2}`, `C${v[2] ? k + 3 : k + 2}`];
  return [
    c("resistor", `R${r}`, 550, y - 70, 0, "100K", "Mixes input 1 into the channel."),
    c("resistor", `R${r + 1}`, 550, y + 330, 0, "100K", "Mixes input 2 into the channel."),
    jn(`JN5${n}`, 620, y - 70),
    c("capacitor", ck[0], 700, y - 70, 0, v[0], "Coupling cap to the tone controls."),
    jn(`JQ${n}`, 820, y - 70),
    c("capacitor", ck[1], 960, y - 70, 0, v[1], "Bass control: blocks the lows unless the Bass control shorts it."),
    jn(`JQ2${n}`, 820, y + 60),
    c("pot", treble, 730, y + 60, 90, "1M audio", `Treble control, channel ${n} (the sheet doesn't name it), wired as a variable resistor: the lower its resistance, the more highs go to ground. One end isn't connected.`),
    ...(v[2] ? [c("capacitor", ck[2], 820, y + 110, 90, v[2], "Takes the highest highs around the Treble control."), jn(`JQ3${n}`, 730, y + 160)] : []),
    c("capacitor", ck[3], 730, y + 210, 90, v[3], "Treble control: takes the highs to ground."),
    gnd(`G${ck[3]}`, 730, y + 250),
    c("pot", bass, 930, y + 60, 270, "2M linear", `Bass control, channel ${n} (the sheet doesn't name it), wired as a variable resistor across ${ck[1]}. One end isn't connected.`, flip),
    jn(`JW${n}`, 1060, y - 70),
    jn(`JW2${n}`, 1060, y - 10),
    c("pot", volume, 1170, y + 60, 270, "1M linear", `Volume control, channel ${n} (the sheet doesn't name it). The signal goes in at its wiper.`, flip),
    gnd(`G${volume}`, 1170, y + 110),
    c("resistor", `R${r + 2}`, 1270, y - 70, 0, "220K", `Mixes channel ${n} with the others.`),
  ];
};

const parts: Part[] = [
  ...inputs(ch1),
  ...inputs(ch2),
  ...inputs(ch3),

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
  jn("JMY", 1400, 630),

  /* ---- Channels 2 and 3 tone and volume ---- */
  ...tone(ch2, "VR4", 15, 9, [".02", ".0005", "", ".005"]),
  ...tone(ch3, "VR7", 23, 13, [".05", ".001", ".00025", ".01"]),

  /* ---- Mixer stage ---- */
  c("triode", "V4A", 1500, 80, 0, "12AY7", "Mixer stage: amplifies all three channels together.", { pinNums: ta, voltages: { P: "137V", G: "0V", K: "3.2V" } }),
  c("resistor", "R26", 1500, 170, 90, "3.3K", "V4A cathode resistor, not bypassed."),
  gnd("GR26", 1500, 210),
  c("resistor", "R27", 1580, 20, 0, "100K", "Part of V4A's plate load. The output is taken below it, which cuts the signal to about a third."),
  jn("JP4a", 1660, 20),
  c("resistor", "R28", 1660, -40, 90, "47K", "The rest of V4A's plate load."),
  nl("NR28", 1660, -90, 270, "B+5"),

  /* ---- Phase splitter ---- */
  c("capacitor", "C17", 1780, 80, 0, ".01", "Coupling cap to the phase splitter."),
  jn("JG3", 1860, 80),
  c("resistor", "R29", 1860, 200, 90, "470K", "V4B grid leak."),
  jn("JST", 1860, M),
  c("resistor", "R30", 1860, 370, 90, "22K", "V4B cathode load, equal to the plate load. The sheet gives 42V at its top."),
  gnd("GR30", 1860, 420),
  c("triode", "V4B", 2000, 80, 0, "12AY7", "Phase splitter (split load, or cathodyne): equal and opposite signals from its plate and cathode. Its plate and cathode loads are equal.", { pinNums: tb, voltages: { P: "210V", G: "62V", K: "64V" } }),
  c("resistor", "R31", 2000, 200, 90, "470Ω", "Sets V4B's bias."),
  jn("JS2", 2000, M),
  jn("JPP", 2120, 0),
  c("resistor", "R32", 2120, -60, 90, "22K", "V4B plate load."),
  nl("NR32", 2120, -110, 270, "B+4"),
  jn("JPP2", 2190, 0),
  jn("JS3", 2080, M),
  c("capacitor", "C18", 2280, 0, 0, ".05", "Coupling cap to V7."),
  c("capacitor", "C19", 2280, M, 0, ".05", "Coupling cap to V8."),

  /* ---- Compressor drive ---- */
  c("capacitor", "C20", 2080, 420, 90, ".05", "Sends the cathode signal to the compressor."),
  c("capacitor", "C21", 2190, 420, 90, ".05", "Sends the plate signal to the compressor."),
  c("resistor", "R33", 2080, 520, 90, "910K", "With R35, cuts the signal to the compressor to about a tenth."),
  c("resistor", "R34", 2190, 520, 90, "910K", "With R36, cuts the signal to the compressor to about a tenth."),
  jn("JSa", 2080, 620),
  jn("JSb", 2190, 620),
  c("switch", "S2a", 2010, 620, 180, "Compressor off", "Compressor switch (S2), first section: closed, it grounds V6's grid, which turns the compressor off.", { link: "s2", panel: "" }),
  gnd("GS2a", 1960, 620, 90),
  c("switch", "S2b", 2260, 620, 0, "Compressor off", "Compressor switch (S2), second section: closed, it grounds V5's grid.", { link: "s2", panel: "" }),
  gnd("GS2b", 2310, 620, 270),
  jn("JRa", 2080, 710),
  jn("JRb", 2190, 710),
  c("resistor", "R35", 2010, 710, 180, "100K", "V6 grid leak."),
  gnd("GR35", 1960, 710, 90),
  c("resistor", "R36", 2260, 710, 0, "100K", "V5 grid leak."),
  gnd("GR36", 2310, 710, 270),

  /* ---- Compressor ---- */
  c("triode", "V5A", 2380, 880, 0, "6BJ8", "Compressor amplifier, one phase. V5's two diodes are drawn beside it.", { voltages: { P: "110V", G: "0V", K: "4.9V" } }),
  c("triode", "V6A", 2380, 1280, 180, "6BJ8", "Compressor amplifier, the other phase. V6's two diodes are drawn beside it.", { ...flip, voltages: { P: "110V", G: "0V", K: "4.9V" } }),
  jn("JKc", 2380, 1080),
  jn("JKl", 2310, 1080),
  c("resistor", "R37", 2310, 1130, 90, "1.5K", "Cathode resistor shared by V5 and V6. Its voltage also holds back the first diode of each tube, so quiet notes aren't compressed."),
  gnd("GR37", 2310, 1180),
  c("ecap", "C22", 2230, 1130, 90, "20", "Bypass for the compressor's cathodes."),
  gnd("GC22", 2230, 1180),
  jn("JP4", 2490, 810),
  c("resistor", "R38", 2490, 940, 90, "100K", "V5 plate load."),
  jn("JBc", 2490, 1030),
  nl("NBc", 2520, 1030, 0, "B+4"),
  c("resistor", "R39", 2490, 1220, 90, "100K", "V6 plate load."),
  jn("JP5", 2490, 1350),
  c("capacitor", "C23", 2570, 810, 0, ".05", "Feeds V5's amplified signal to its diodes."),
  c("capacitor", "C24", 2570, 1350, 0, ".05", "Feeds V6's amplified signal to its diodes."),
  jn("JD4", 2650, 810),
  jn("JD5", 2650, 1350),
  c("diode", "V5B", 2650, 920, 90, "6BJ8", "V5's first diode. It charges C23 on positive peaks."),
  c("diode", "V6B", 2650, 1240, 270, "6BJ8", "V6's first diode. It charges C24 on positive peaks."),
  jn("JKd", 2650, 1080),
  c("diode", "V5C", 2730, 810, 180, "6BJ8", "V5's second diode: passes the negative voltage to the driver tubes' grids."),
  c("diode", "V6C", 2730, 1350, 180, "6BJ8", "V6's second diode: passes the negative voltage to the driver tubes' grids."),
  jn("JX4", 2820, 810),
  jn("JX5", 2820, 1350),
  c("capacitor", "C25", 2820, 1410, 90, ".05", "Smooths the compressor's control voltage. With R42 it sets how long the compressor takes to let go."),
  gnd("GC25", 2820, 1460),

  /* ---- Driver ---- */
  jn("JSg", 2420, 0),
  c("mswitch", "S1A", 2420, 200, 90, "Off-Stby-On", "Mains and standby switch (S1), first section: in Off and Standby it joins the two driver grids, so their signals cancel and the amp is silent.", { link: "s1", poles: 1, throws: 3, throwNames: names, panel: "" }),
  jn("JSj", 2420, 270),
  jn("JSh", 2420, 600),
  jn("JG6", 2560, 0),
  c("resistor", "R40", 2560, 120, 90, "220K", "V7 grid leak. It returns to the compressor's control voltage instead of ground."),
  jn("JC", 2560, M),
  c("resistor", "R41", 2560, 480, 90, "220K", "V8 grid leak, also to the control voltage."),
  jn("JG7", 2560, 600),
  c("resistor", "R42", 2630, M, 0, "2.2M", "Lets the control voltage drain away slowly."),
  jn("JGm", 2680, M),
  gnd("GGm", 2680, M + 20),
  c("resistor", "R43", 2730, M, 0, "220Ω", "Cathode resistor shared by V7 and V8."),
  jn("JK6", 2790, M),
  c("pentode", "V7", 2790, 0, 0, "6SK7", "Push-pull driver. The more negative its grid, the less it amplifies: that is how the compressor works. Its suppressor grid (pin 3) goes to ground.", sk7),
  c("pentode", "V8", 2790, 600, 180, "6SK7", "Push-pull driver, the other half. Its suppressor grid (pin 3) goes to ground.", { ...flip, ...sk7 }),
  jn("JSC", 2850, M),
  c("resistor", "R44", 2910, M, 0, "150K", "Screen supply for V7 and V8."),
  jn("JB4", 2990, M),
  nl("NB4", 3020, M, 0, "B+4"),
  jn("JP6", 2990, -70),
  c("resistor", "R45", 2990, 100, 90, "47K", "V7 plate load."),
  c("resistor", "R46", 2990, 500, 90, "47K", "V8 plate load."),
  jn("JP7", 2990, 670),
  c("capacitor", "C26", 3070, -70, 0, ".05", "Coupling cap to V9."),
  c("capacitor", "C27", 3070, 670, 0, ".05", "Coupling cap to V10."),

  /* ---- Power stage ---- */
  jn("JG8", 3150, -70),
  c("resistor", "R47", 3150, 100, 90, "47K", "V9 grid leak, to the bias supply."),
  jn("JBS", 3150, M),
  nl("NBS", 3180, M, 0, "Bias"),
  c("resistor", "R48", 3150, 500, 90, "47K", "V10 grid leak, to the bias supply."),
  jn("JG9", 3150, 670),
  c("resistor", "R49", 3240, -70, 0, "1K", "V9 grid stopper."),
  c("resistor", "R50", 3240, 670, 0, "1K", "V10 grid stopper."),
  c("pentode", "V9", 3380, -70, 0, "6550", "One of two push-pull power tubes, fixed bias.", pwr),
  c("pentode", "V10", 3380, 670, 180, "6550", "One of two push-pull power tubes, fixed bias.", { ...flip, ...pwr }),
  jn("JK8", 3380, M),
  gnd("GK8", 3350, M, 90),
  jn("JS8", 3460, M),
  nl("NS8", 3490, M, 0, "B+3"),
  c("xfmr", "T2", 3720, M, 0, "Output", "Output transformer: 5000Ω primary, 4Ω secondary. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "5000Ω" }, { side: "R", pins: ["S1", "S2"], label: "4Ω" }] }),
  nl("NCT", 3640, M, 180, "B+1"),
  c("jacksw", "J1", 3980, M - 10, 0, "Speaker", "First speaker jack. With no plug in, it shorts the output, which protects the output transformer.", { ...flip, panel: "" }),
  c("jack", "J2", 3980, M + 130, 0, "Ext. speaker", "Second speaker jack, in parallel with J1. Use J1 first: its contact shorts both until it has a plug in it.", { ...flip, panel: "" }),
  jn("JSW", 3820, M + 10),
  jn("JSS", 3860, M + 10),
  jn("JSS2", 3860, M + 150),
  gnd("GSS", 3860, M + 180),
  jn("JSP", 3910, M - 10),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y, 0, "117V AC", "AC cord, 50-60 cycles, drawn with two wires: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 50),
  c("mswitch", "S1B", 430, Y - 10, 0, "Off-Stby-On", "Mains and standby switch (S1), second section: mains on in Standby and On. It is on the preamp chassis.", { link: "s1", poles: 1, throws: 3, throwNames: names, panel: "" }),
  jn("JS1", 520, Y - 10),
  c("fuse", "F1", 430, Y + 80, 0, "Fuse", "Mains fuse, drawn without a value."),
  c("xfmr", "T1", 720, Y, 0, "Power", "Power transformer, with a grounded shield: primary; 5V rectifier winding; HV secondary with a grounded center tap and a tap for the bias supply; 6.3V winding with its center tap on the bias supply; a separate winding (X) for V11's heater. The sheet gives no part number, HV or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "117V" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["HV1", "HVCT", "HVT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }, { side: "R", pins: ["X1", "X2"], label: "X" }] }),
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
  c("rectifier", "V12", 950, F - 30, 0, "GZ34", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" }, voltages: { P2: "470V AC", F2: "580V" } }),
  jn("JR", 960, Y - 100),
  jn("JF0", 1060, F),
  c("ecap", "C28", 1060, F + 50, 90, "20", "First filter (reservoir) cap."),
  gnd("GC28", 1060, F + 100),
  c("choke", "L1", 1140, F, 0, "3H", "Filter choke."),
  jn("JF1", 1220, F),
  nl("NF1", 1220, F - 30, 270, "B+1", "+570V"),
  c("ecap", "C29", 1220, F + 50, 90, "20", "Second filter cap. It feeds the power tubes' plates."),
  gnd("GC29", 1220, F + 100),
  jn("JD1", 1320, F),
  c("resistor", "R51", 1320, F + 50, 90, "100K", "With R52, halves the supply to set V11's grid voltage."),
  jn("JD2", 1320, F + 100),
  c("resistor", "R52", 1320, F + 150, 90, "100K", "With R51, sets V11's grid voltage."),
  gnd("GR52", 1320, F + 200),
  jn("JD3", 1390, F + 100),
  c("ecap", "C30", 1390, F + 150, 90, "10", "Keeps V11's grid voltage steady."),
  gnd("GC30", 1390, F + 200),
  c("pentode", "V11", 1490, F + 100, 0, "6V6", "Voltage regulator for the power tubes' screens and everything before them: its cathode follows its grid, at about 300V. Its heater has its own winding (X).", { pinNums: beam, voltages: { P: "570V", G1: "285V", G2: "570V", K: "300V" } }),
  jn("JD4p", 1490, F),
  jn("JF2", 1640, F),
  nl("NF2", 1640, F - 30, 270, "B+3", "+300V"),
  c("ecap", "C31", 1640, F + 50, 90, "10", "Filter cap for the power tubes' screens."),
  gnd("GC31", 1640, F + 100),
  c("resistor", "R53", 1730, F, 0, "2.7K", "Dropping resistor to the driver, phase splitter and compressor."),
  jn("JF3", 1820, F),
  nl("NF3", 1820, F - 30, 270, "B+4", "+265V"),
  c("ecap", "C32", 1820, F + 50, 90, "20", "Filter cap for V4B to V8."),
  gnd("GC32", 1820, F + 100),
  c("resistor", "R54", 1910, F, 0, "4.7K", "Dropping resistor to V1, V2, V3 and V4A."),
  jn("JF4", 2000, F),
  nl("NF4", 2000, F - 30, 270, "B+5"),
  c("ecap", "C33", 2000, F + 50, 90, "16", "Filter cap for V1, V2, V3 and V4A."),
  gnd("GC33", 2000, F + 100),

  /* ---- Bias supply ---- */
  c("diode", "D1", 1070, Y + 90, 180, "Diode", "Bias rectifier: makes the negative voltage. The sheet gives no type."),
  jn("JB1", 1160, Y + 90),
  c("ecap", "C34", 1160, Y + 140, 270, "10", "First bias filter cap. The sheet marks no polarity: + goes to ground, because the voltage is negative."),
  gnd("GC34", 1160, Y + 180),
  c("resistor", "R55", 1240, Y + 90, 0, "470Ω", "Bias filter resistor."),
  jn("JB2", 1320, Y + 90),
  c("ecap", "C35", 1320, Y + 140, 270, "50", "Second bias filter cap, + to ground."),
  gnd("GC35", 1320, Y + 180),
  jn("JB3", 1410, Y + 90),
  c("resistor", "R56", 1410, Y + 140, 90, "3.3K", "Bias supply load: sets the bias voltage."),
  gnd("GR56", 1410, Y + 180),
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

const toneWires = ({ n, y }: Channel, vr: string, r: number, k: number, extra: boolean): Wire[] => {
  const [treble, bass, volume] = [vr, `VR${+vr.slice(2) + 1}`, `VR${+vr.slice(2) + 2}`];
  const last = `C${extra ? k + 3 : k + 2}`;
  return [
    ...run(`JPa${n}`, `R${r}`, `JN5${n}`, `C${k}`, `JQ${n}`, `C${k + 1}`, `JW${n}`, `JW2${n}`, [1060, y + 60], `${volume}.w`),
    ...run(`JPb${n}`, `R${r + 1}`, [620, y + 330], `JN5${n}`),
    ...run(`JQ${n}`, `JQ2${n}`, `${treble}.w`),
    ...run(`JQ2${n}`, `${bass}.w`),
    ...(extra ? [...run(`JQ2${n}`, `C${k + 2}`, [820, y + 160], `JQ3${n}`), ...run(`${treble}.ccw`, `JQ3${n}`, last, `G${last}`)] : run(`${treble}.ccw`, last, `G${last}`)),
    ...run(`${bass}.cw`, [930, y - 10], `JW2${n}`),
    ...run(`${volume}.ccw`, `G${volume}`),
    ...run(`${volume}.cw`, [1170, y - 70], `R${r + 2}`, n === 2 ? "JMY" : [1400, y - 70], ...(n === 2 ? [] : ["JMY"])),
  ];
};

const wires: Wire[] = [
  ...inputWires(ch1),
  ...inputWires(ch2),
  ...inputWires(ch3),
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
  ...run("VR3.cw", [1320, 80], "JMX"),
  // Channels 2 and 3, and the mixer stage
  ...toneWires(ch2, "VR4", 15, 9, false),
  ...toneWires(ch3, "VR7", 23, 13, true),
  ...run("JMY", "JMX", "V4A.G"),
  ...run("V4A.K", "R26", "GR26"),
  ...run("V4A.P", [1500, 20], "R27", "JP4a", [1720, 20], [1720, 80], "C17"),
  ...run("NR28", "R28", "JP4a"),
  // Phase splitter
  ...run("C17", "JG3", "V4B.G"),
  ...run("JG3", "R29", "JST", "R30", "GR30"),
  ...run("V4B.K", "R31", "JS2"),
  ...run("JST", "JS2", "JS3", "C19", [2350, M], [2350, 600], "JSh", "JG7", "V8.G1"),
  ...run("V4B.P", [2000, 0], "JPP", "JPP2", "C18", "JSg", "JG6", "V7.G1"),
  ...run("NR32", "R32", "JPP"),
  // Compressor
  ...run("JS3", "C20", "R33", "JSa", "JRa", [2080, 1280], "V6A.G"),
  ...run("JPP2", "C21", "R34", "JSb", "JRb", [2190, 880], "V5A.G"),
  ...run("JSa", "S2a", "GS2a"),
  ...run("JSb", "S2b", "GS2b"),
  ...run("JRa", "R35", "GR35"),
  ...run("JRb", "R36", "GR36"),
  ...run("V5A.K", "JKc", "V6A.K"),
  ...run("JKc", "JKl", "R37", "GR37"),
  ...run("JKl", [2230, 1080], "C22", "GC22"),
  ...run("JKc", "JKd"),
  ...run("V5A.P", [2380, 810], "JP4", "C23", "JD4", "V5C.k"),
  ...run("V6A.P", [2380, 1350], "JP5", "C24", "JD5", "V6C.k"),
  ...run("JP4", "R38", "JBc", "R39", "JP5"),
  ...run("JBc", "NBc"),
  ...run("JD4", "V5B", "JKd"),
  ...run("JD5", "V6B", "JKd"),
  ...run("V5C.a", "JX4", "JX5", "C25", "GC25"),
  ...run("V6C.a", "JX5"),
  ...run("JX4", [2820, 740], [2510, 740], [2510, M], "JC"),
  // Driver
  ...run("JSg", "S1A.A"),
  ...run("S1A.A2", "JSj", "JSh"),
  ...run("S1A.A1", [2440, 270], "JSj"),
  ...run("JG6", "R40", "JC", "R41", "JG7"),
  ...run("JC", "R42", "JGm", "R43", "JK6"),
  ...run("JGm", "GGm"),
  ...run("V7.K", "JK6", "V8.K"),
  ...run("V7.G2", [2850, -10], "JSC", [2850, 610], "V8.G2"),
  ...run("JSC", "R44", "JB4", "NB4"),
  ...run("V7.P", [2790, -70], "JP6", "C26", "JG8", "R49", "V9.G1"),
  ...run("V8.P", [2790, 670], "JP7", "C27", "JG9", "R50", "V10.G1"),
  ...run("JP6", "R45", "JB4", "R46", "JP7"),
  // Power stage
  ...run("JG8", "R47", "JBS", "R48", "JG9"),
  ...run("JBS", "NBS"),
  ...run("V9.K", "JK8", "V10.K"),
  ...run("JK8", "GK8"),
  ...run("V9.G2", [3460, -80], "JS8", [3460, 680], "V10.G2"),
  ...run("JS8", "NS8"),
  ...run("V9.P", [3380, -140], [3650, -140], [3650, M - 20], "T2.P1"),
  ...run("V10.P", [3380, 740], [3650, 740], [3650, M + 20], "T2.P2"),
  ...run("T2.CT", "NCT"),
  ...run("T2.S1", "JSP", "J1.T"),
  ...run("JSP", [3910, M + 130], "J2.T"),
  ...run("T2.S2", "JSW", "JSS", "J1.S"),
  ...run("J1.SW", [3820, M - 30], "JSW"),
  ...run("JSS", "JSS2", "GSS"),
  ...run("JSS2", "J2.S"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "S1B.A"),
  ...run("S1B.A2", "JS1", "T1.P1"),
  ...run("S1B.A3", [520, Y + 10], "JS1"),
  ...run("AC.N", [200, Y + 10], [200, Y + 80], "F1", [620, Y + 80], [620, Y + 10], "T1.P2"),
  // Rectifier, filters and regulator
  ...run("T1.R1", [940, Y - 120], "V12.F1"),
  ...run("T1.R2", "JR", "V12.F2"),
  ...run("T1.HV1", [850, Y - 70], [850, F - 100], [970, F - 100], "V12.P2"),
  ...run("T1.HV2", [880, Y - 10], [880, F - 80], [930, F - 80], "V12.P1"),
  ...run("T1.HVCT", "GCT"),
  ...run("JR", [1010, Y - 100], [1010, F], "JF0", "L1", "JF1", "JD1", "JD4p", [1550, F], [1550, F + 90], "V11.G2"),
  ...run("JD4p", "V11.P"),
  ...run("JD1", "R51", "JD2", "R52", "GR52"),
  ...run("JD2", "JD3", "V11.G1"),
  ...run("JD3", "C30", "GC30"),
  ...run("V11.K", [1490, F + 170], [1590, F + 170], [1590, F], "JF2", "R53", "JF3", "R54", "JF4"),
  ...run("JF0", "C28", "GC28"),
  ...run("NF1", "JF1", "C29", "GC29"),
  ...run("NF2", "JF2", "C31", "GC31"),
  ...run("NF3", "JF3", "C32", "GC32"),
  ...run("NF4", "JF4", "C33", "GC33"),
  // Heaters and bias
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", [790, Y + 40], [790, Y + 50], "NHCT"),
  ...run("T1.H2", [790, Y + 60], [790, Y + 80], "NHb"),
  ...run("T1.X1", [790, Y + 90], [790, Y + 110], "NX1"),
  ...run("T1.X2", [780, Y + 110], [780, Y + 140], "NX2"),
  ...run("NLa", "LP1", "NLb"),
  ...run("T1.HVT", [1000, Y - 30], [1000, Y + 90], "D1.k"),
  ...run("D1.a", "JB1", "R55", "JB2", "JB3", "NB0"),
  ...run("JB1", "~C34", "GC34"),
  ...run("JB2", "~C35", "GC35"),
  ...run("JB3", "R56", "GR56"),
];

const schematic: Schematic = {
  title: "Gibson GA-400 Super 400",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 40, width: 100, text: "Channel 1" },
    { id: "a0b", x: 20, y: 590, width: 100, text: "Channel 2" },
    { id: "a0d", x: 20, y: 1140, width: 100, text: "Channel 3" },
    { id: "a0c", x: 2220, y: 780, width: 100, text: "Compressor" },
    { id: "a1", x: 2960, y: 1000, width: 900, text: "Heaters (HTR a and HTR b): 12AX7 and 12AY7 pins 4 and 5 to one side, 9 to the other; 6SK7, 6550 pins 2 and 7; 6BJ8 as its data sheet shows. Their center tap sits on the bias supply, about -33V, which cuts hum. V11's heater has its own winding (X1, X2), because its cathode is at 300V." },
    { id: "a2", x: 2960, y: 1110, width: 900, text: "Voltages: measured to the chassis with an 11 megohm V.T.V.M. Each 6BJ8 (V5, V6) holds one triode and two diodes, drawn apart here." },
    { id: "a3", x: 2960, y: 1200, width: 900, text: "The preamp (V1 to V6, the controls, the switches and the pilot lamp) and the main amp are separate chassis, joined by two multi-pin plugs: signal, supply, control voltage and ground on one, heaters and mains on the other. The plugs are left out here." },
    { id: "a4", x: 2960, y: 1310, width: 900, text: "The sheet numbers only the tubes, S1, S2, J1 and J2. All other part numbers, the tube pin numbers, the supply labels and the control names are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-400-super-400",
  name: "GA-400 Super 400",
  maker: "Gibson",
  family: "GA-400",
  code: "GA-400",
  era: "50s GA series",
  summary:
    "The GA-200 with a third channel and a mixer stage. Six inputs, each with its own 12AX7 half, feed a compressor (two 6BJ8s turning down two 6SK7 drivers) and a pair of 6550s on 570V, with a 6V6 regulating their screens.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page factory schematic titled only \"GA-400\"; it has no date, and the 50s are our guess. It is a low-resolution scan, faint in places. Check first: R30 (22K, smudged); R26 (3.3K); R25 (220K, could be 270K); VR3 (1M linear, faint); C15 (.00025), whose lower end fades out and is read as joining the .01 cap as on the GA-200; V2's and V3's cathode voltages (.85V and .9V). The chart gives V4B's grid as 62V at the top of R29 and 42V at its bottom (the marks beside R29 on the sheet). S1 is drawn with its positions unnamed: Off, Standby and On are read from its contacts. The sheet doesn't name the tone and volume controls or S2, and gives no tube pin numbers (the standard ones are used, none for the 6BJ8), cap polarities, fuse value or diode type. It has tube location sketches but no wiring layout.",
  sources: [{ file: "Amps1/Gibson/GA/GA-400 Super 400.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 60–70W (not on the sheet)",
    preamp: "3 × 12AX7, 12AY7 (mixer and phase splitter), 2 × 6BJ8 (compressor), 2 × 6SK7 (driver), 6V6 (regulator)",
    powerTubes: "2 × 6550 (push-pull, fixed bias)",
    rectifier: "GZ34",
    bias: "fixed",
    controls: "Each channel: Treble, Bass, Volume. Compressor switch, Off-Standby-On switch",
    speaker: "4Ω (size not on the sheet)",
    difficulty: 5,
    buildHours: "50–75",
    approxCost: "$1,200–1,800",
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
        body: "B+1 is 570V with the amp running and higher while the tubes warm up, which is more than a single 500V or 600V electrolytic can take. Stack two caps in series for C28 and C29, each with a 220K 2W resistor across it.",
        warning: "570V is more dangerous than most guitar amps. Drain the caps and measure before touching anything.",
      },
      {
        title: "Heater windings",
        body: "The main heater winding's center tap goes to the bias supply, not to ground: don't also ground the heaters, or the power tubes lose their bias. V11's heater needs its own winding, because its cathode sits at 300V.",
      },
      {
        title: "Compressor",
        body: "Match V7 and V8: any difference between the two 6SK7s comes out as a thump when the compressor acts.",
      },
    ],
    finalNotes: "To test the compressor, measure the joint of R40 and R41 with a high-impedance meter: it should go negative when you play hard.",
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
      body: "Changing C25 to .1 makes the compressor take twice as long to let go, for a smoother, more even sustain.",
      patch: { changeParts: [{ id: "C25", set: { value: ".1", role: "Smooths the compressor's control voltage, now with about twice the release time." } }] },
    },
    {
      title: "More gain from the mixer",
      body: "A 22µF cap across R26 roughly doubles the mixer stage's gain, for more volume and earlier breakup.",
      patch: {
        addParts: [
          { id: "mod-C1", kind: "ecap", x: 1570, y: 170, rot: 90, ref: "C36", value: "22µF", rating: "25V", role: "Added V4A cathode bypass: more gain." },
          { id: "mod-G1", kind: "ground", x: 1570, y: 210, rot: 0 },
        ],
        addWires: [
          { id: "mod-w1", a: "V4A.K", b: "mod-C1.+", via: [[1570, 120]] },
          { id: "mod-w2", a: "mod-C1.-", b: "mod-G1.g" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 6,
    noval: 6,
    knobs: 9,
    extra: [
      { item: "Input jacks, switched", qty: 6 },
      { item: "Speaker jacks (one shorting)", qty: 2 },
      { item: "3-position, 2-pole mains and standby switch", qty: 1 },
      { item: "2-pole compressor switch", qty: 1 },
      { item: "Multi-pin plugs and sockets, to join the two chassis", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
