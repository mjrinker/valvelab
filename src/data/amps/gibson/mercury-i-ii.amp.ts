/**
 * Gibson Mercury I and II: transcribed from the one-page schematic
 * Amps1/Gibson/Medalist/Mercury I,II.pdf. Part numbers are the sheet's own.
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
/** With rot 270: clockwise end on top, wiper on the left */
const wiperLeft = { mirror: true };
const firstHalf = { P: "7", G: "8", K: "9" }; // 6EU7
const secondHalf = { P: "6", G: "5", K: "4" };
const power = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "461V", G2: "461V" } };
const powerRole = "One of two push-pull power tubes, fixed bias.";

/** What differs between the two channels, which share one drawing. `s` ends each of a channel's own part ids */
interface Channel {
  s: string; y: number; name: string; v: string;
  j: [string, string]; pins: [typeof firstHalf, typeof firstHalf];
  r: { in1: string; in2: string; leak: string; k: string; p: string; loud: string; f1: string; f2: string; f3: string; mid: string; treb: string; k2: string; p2: string; mix: string };
  c: { k: string; cc: string; bass: string; f: string; mid: string; treb: string; k2: string };
  kVal: string; trebVal: string; mixVal: string; volts: [string, string, string, string];
}
const channel = ({ s, y, name, v, j, pins, r, c: k, kVal, trebVal, mixVal, volts }: Channel): Part[] => [
  c("switch", `J1S${s}`, 210, y - 100, 0, `On ${j[0]}`, `Switch on ${name}'s upper jack: opens when a plug goes in. With both jacks empty, the two switches ground the input.`, { ref: `${j[0]}S`, panel: "" }),
  c("switch", `J2S${s}`, 120, y - 100, 0, `On ${j[1]}`, `Switch on ${name}'s lower jack: opens when a plug goes in.`, { ref: `${j[1]}S`, panel: "" }),
  gnd(`G1${s}`, 70, y - 100, 90),
  c("jack", `JU${s}`, 60, y, 0, name, `${name}, input jack 1.`, { ref: j[0] }),
  gnd(`G2${s}`, 90, y + 50),
  c("jack", `JD${s}`, 60, y + 120, 0, name, `${name}, input jack 2.`, { ref: j[1] }),
  gnd(`G3${s}`, 90, y + 170),
  c("resistor", r.in1, 200, y, 0, "68K", "Input resistor for jack 1."),
  jn(`JL${s}`, 140, y + 120),
  c("resistor", r.in2, 200, y + 120, 0, "68K", "Input resistor for jack 2."),
  c("resistor", r.leak, 140, y + 190, 90, "1M", `Input load resistor and ${v}A's grid leak, on jack 2.`),
  gnd(`G4${s}`, 140, y + 240),
  jn(`JA${s}`, 270, y),
  c("triode", `${v}A`, 380, y, 0, "6EU7", `${name}, first gain stage.`, { pinNums: pins[0], voltages: { P: volts[0], K: volts[1] } }),
  jn(`JK${s}`, 380, y + 60),
  c("resistor", r.k, 380, y + 120, 90, kVal, `${v}A cathode bias resistor.`),
  gnd(`G5${s}`, 380, y + 170),
  c("ecap", k.k, 450, y + 120, 90, "20µF", `${v}A cathode bypass cap.`),
  gnd(`G6${s}`, 450, y + 170),
  nl(`N1${s}`, 380, y - 180, 270, "310V"),
  c("resistor", r.p, 380, y - 130, 90, "100K", `${v}A plate load.`),
  jn(`JP${s}`, 380, y - 70),
  c("capacitor", k.cc, 460, y - 70, 0, ".02µF", "Coupling cap to the tone controls."),
  jn(`Ja${s}`, 540, y - 70),
  c("capacitor", k.bass, 600, y - 70, 0, ".001µF", "Passes only the mids and highs; the bass control lets the bass past it."),
  jn(`Jb${s}`, 660, y - 70),
  c("pot", r.loud, 760, y, 90, "250K", `Volume control, ${name.toLowerCase()} (audio taper).`, { panel: "Volume" }),
  gnd(`G8${s}`, 760, y + 50),
  jn(`JW${s}`, 830, y),
  c("resistor", r.f1, 880, y, 0, "150K", `With ${r.f2}, ${k.f} and ${k.mid}, a mid-cut filter.`),
  jn(`Jm${s}`, 930, y),
  c("resistor", r.f2, 980, y, 0, "150K", "Part of the mid-cut filter."),
  jn(`Jx${s}`, 1030, y),
  c("capacitor", k.f, 930, y - 60, 0, "500pF", "Part of the mid-cut filter: lets the highs past."),
  c("capacitor", k.mid, 930, y + 60, 90, ".01µF", "Part of the mid-cut filter."),
  c("pot", r.mid, 980, y + 130, 270, "50K", `Mid-tone control, ${name.toLowerCase()}: a variable resistor that lifts the mid cut as it is turned up.`, { panel: "Mid", ...wiperLeft }),
  gnd(`G9${s}`, 980, y + 180),
  c("resistor", r.f3, 1080, y, 0, "100K", `In series with ${v}B's grid: gives the treble control something to work against.`),
  jn(`Jg${s}`, 1140, y),
  c("pot", r.treb, 1140, y + 80, 90, "1M", `Treble control, ${name.toLowerCase()}: feeds ${v}B's highs back to its grid. Turned down, more comes back and the highs cancel.`, { panel: "Treble", mirror: true }),
  gnd(`G10${s}`, 1140, y + 130),
  c("capacitor", k.treb, 1230, y - 90, 0, trebVal, "Treble feedback cap, from plate to grid through the treble control."),
  c("triode", `${v}B`, 1290, y, 0, "6EU7", `${name}, second gain stage.`, { pinNums: pins[1], voltages: { P: volts[2], K: volts[3] } }),
  jn(`JK2${s}`, 1290, y + 60),
  c("resistor", r.k2, 1290, y + 120, 90, "1.5K", `${v}B cathode bias resistor.`),
  gnd(`G11${s}`, 1290, y + 170),
  c("capacitor", k.k2, 1360, y + 120, 90, ".1µF", `${v}B cathode bypass: a small value, so it boosts the mids and highs more than the bass.`),
  gnd(`G12${s}`, 1360, y + 170),
  jn(`JP2${s}`, 1290, y - 90),
  c("resistor", r.p2, 1290, y - 140, 90, "100K", `${v}B plate load.`),
  nl(`N2${s}`, 1290, y - 190, 270, "310V"),
  c("resistor", r.mix, 1390, y - 90, 0, mixVal, `${name} mixing resistor.`),
];

const ch2: Channel = {
  s: "b", y: 200, name: "Channel 2", v: "V6", j: ["J3", "J4"], pins: [secondHalf, firstHalf],
  r: { in1: "R28", in2: "R29", leak: "R30", k: "R31", p: "R32", loud: "R35", f1: "R36", f2: "R37", f3: "R38", mid: "R39", treb: "R40", k2: "R41", p2: "R42", mix: "R18" },
  c: { k: "C13", cc: "C14", bass: "C15", f: "C16", mid: "C17", treb: "C19", k2: "C18" },
  kVal: "1.5K", trebVal: "100pF", mixVal: "220K", volts: ["200V", "1.4V", "205V", "1.6V"],
};
const ch1: Channel = {
  s: "a", y: 720, name: "Channel 1", v: "V1", j: ["J1", "J2"], pins: [firstHalf, secondHalf],
  r: { in1: "R1", in2: "R2", leak: "R3", k: "R4", p: "R5", loud: "R9", f1: "R10", f2: "R11", f3: "R12", mid: "R13", treb: "R15", k2: "R14", p2: "R16", mix: "R17" },
  c: { k: "C1", cc: "C2", bass: "C3", f: "C4", mid: "C5", treb: "C7", k2: "C6" },
  kVal: "1.2K", trebVal: "750pF", mixVal: "100K", volts: ["198V", "1.3V", "207V", "1.55V"],
};
const bassRole = (n: string, cap: string) => `Bass control, ${n}: a variable path around ${cap}. Unusually large at 10 MEG (reversed audio taper).`;

const parts: Part[] = [
  ...channel(ch2),
  c("pot", "R33", 660, 250, 270, "10M", bassRole("channel 2", "C15"), { panel: "Bass", ...wiperLeft }),
  c("resistor", "R34", 660, 330, 90, "100K", "Below the bass control."),
  gnd("GR34", 660, 380),
  ...channel(ch1),
  c("resistor", "R6", 660, 700, 90, "47K", "Above the bass control."),
  c("pot", "R7", 660, 790, 270, "10M", bassRole("channel 1", "C3"), { panel: "Bass", ...wiperLeft }),
  c("resistor", "R8", 660, 870, 90, "47K", "Below the bass control."),
  gnd("GR8", 660, 920),

  /* ---- Mixing ---- */
  jn("JMX", 1470, 200),
  jn("JMX1", 1470, 630),
  c("capacitor", "C8", 1470, 700, 90, "250pF", "Takes the very highest frequencies to ground after the channels mix."),
  gnd("GC8", 1470, 750),

  /* ---- Phase inverter and driver ---- */
  c("capacitor", "C20", 1540, 200, 0, ".005µF", "Coupling cap to the phase inverter."),
  jn("JG3", 1610, 200),
  c("resistor", "R43", 1610, 280, 90, "470K", "V3B grid leak, returned to the cathode divider for bias."),
  c("triode", "V3B", 1700, 200, 0, "6EU7", "Phase inverter (cathodyne): equal and opposite signals at its plate and cathode.", { pinNums: firstHalf, voltages: { P: "259V", K: "56V" } }),
  c("resistor", "R44", 1700, 290, 90, "3.3K", "V3B cathode bias resistor."),
  jn("JT", 1700, 350),
  c("resistor", "R45", 1700, 410, 90, "100K", "V3B cathode load: 54V at its top."),
  gnd("GR45", 1700, 460),
  jn("JP3", 1700, 130),
  c("resistor", "R46", 1700, 70, 90, "100K", "V3B plate load."),
  nl("N3B", 1700, 20, 270, "310V"),
  c("capacitor", "C21", 1790, 130, 0, ".02µF", "Coupling cap to V4A."),
  c("capacitor", "C22", 1800, 470, 0, ".02µF", "Coupling cap to V4B."),
  jn("JG4", 1860, 130),
  jn("JG5", 1860, 470),
  c("resistor", "R48", 1860, 210, 90, "220K", "V4A grid-leak resistor."),
  jn("JG0", 1860, 300),
  gnd("GJG", 1830, 300, 90),
  c("resistor", "R47", 1860, 390, 90, "220K", "V4B grid-leak resistor."),
  c("triode", "V4A", 1970, 130, 0, "6FQ7", "Driver for V7, one half of a push-pull pair.", { pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "163V", K: "6.6V" } }),
  c("triode", "V4B", 1970, 470, 180, "6FQ7", "Driver for V8, one half of a push-pull pair.", { ...flip, pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "163V" } }),
  c("resistor", "R49", 1910, 300, 0, "2.2K", "Cathode bias resistor shared by V4A and V4B."),
  jn("JK4", 1970, 300),
  jn("JP4", 2070, 60),
  jn("JP5", 2070, 540),
  c("resistor", "R51", 2070, 180, 90, "100K", "V4A plate load."),
  jn("JPM", 2070, 300),
  nl("NPM", 2100, 300, 0, "330V"),
  c("resistor", "R50", 2070, 420, 90, "100K", "V4B plate load."),
  c("capacitor", "C23", 2150, 60, 0, ".047µF", "Coupling cap to V7."),
  c("capacitor", "C24", 2150, 540, 0, ".047µF", "Coupling cap to V8."),

  /* ---- Power stage ---- */
  jn("JGA", 2220, 60),
  jn("JGB", 2220, 540),
  c("resistor", "R53", 2220, 180, 90, "100K", "V7 grid-leak resistor, to the bias supply."),
  jn("JBI", 2220, 300),
  nl("NBI", 2250, 300, 0, "-51V"),
  c("resistor", "R52", 2220, 420, 90, "100K", "V8 grid-leak resistor, to the bias supply."),
  c("resistor", "R54", 2290, 60, 0, "1K", "V7 grid stopper."),
  c("resistor", "R55", 2290, 540, 0, "1K", "V8 grid stopper."),
  c("pentode", "V7", 2410, 60, 0, "6L6GC", powerRole, power),
  c("pentode", "V8", 2410, 540, 180, "6L6GC", powerRole, { ...flip, ...power }),
  jn("JKK", 2410, 300),
  gnd("GKK", 2380, 300, 90),
  c("resistor", "R56", 2510, 180, 90, "470", "V7 screen resistor."),
  jn("JSC", 2510, 300),
  c("resistor", "R57", 2510, 420, 90, "470", "V8 screen resistor."),
  jn("JSC2", 2570, 300),
  nl("NSC", 2570, 270, 270, "B+"),
  c("xfmr", "T2", 2710, 300, 0, "Output", "Output transformer, Gibson TF-300-01 (last digits smudged), for a 16Ω cabinet. The sheet gives no lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "16Ω" }] }),
  jn("JSG", 2810, 310),
  gnd("GT2", 2810, 350),
  jn("JSW", 2850, 310),
  c("jacksw", "J5", 2910, 290, 0, "Out", "Speaker jack. With no plug in, its switch shorts the output transformer, which protects it.", { mirror: true }),

  /* ---- Mercury I cabinet ---- */
  c("block", "PL2", 2700, 500, 0, "Plug", "The Mercury I cabinet's plug: goes into J5.", { ref: "PL1", blockPins: [{ name: "T", side: "R", label: "tip" }, { name: "S", side: "R", label: "slv" }] }),
  c("speaker", "SP3", 3010, 450, 0, "12\" 8Ω", "Mercury I: 12\" speaker, 8Ω, in series with the other one. Gibson S-7414."),
  c("speaker", "SP4", 3010, 560, 0, "12\" 8Ω", "Mercury I: 12\" speaker, 8Ω, in series with the other one. Gibson S-7414."),

  /* ---- Mercury II cabinet ---- */
  c("block", "PL1", 2700, 760, 0, "Plug", "The Mercury II cabinet's plug: goes into J5.", { blockPins: [{ name: "T", side: "R", label: "tip" }, { name: "S", side: "R", label: "slv" }] }),
  jn("JS1", 2920, 640),
  c("choke", "L2", 2920, 690, 90, "3.7mH", "Crossover coil: keeps the highs out of the 15\" speaker. The sheet gives it no number."),
  jn("JS2", 2920, 750),
  c("capacitor", "C31", 2850, 810, 90, "30µF", "Crossover cap: takes the remaining highs around the 15\" speaker. Non-polar."),
  jn("JS3", 2850, 880),
  c("speaker", "SP1", 3010, 770, 0, "15\" 16Ω", "Mercury II: 15\" speaker, 16Ω, for the lows. Gibson S-0128."),
  jn("JS4", 2970, 880),
  c("capacitor", "C32", 3170, 690, 90, "16µF", "Crossover cap: keeps the lows out of the 10\" speaker. Non-polar."),
  jn("JS5", 3170, 750),
  c("choke", "L3", 3170, 820, 90, "3.7mH", "Crossover coil: takes the remaining lows around the 10\" speaker. The sheet gives it no number."),
  jn("JS6", 3170, 880),
  c("speaker", "SP2", 3290, 770, 0, "10\" 16Ω", "Mercury II: 10\" speaker, 16Ω, for the highs. Gibson S-12198."),

  /* ---- Tremolo ---- */
  jn("JOP", 130, 1200),
  c("resistor", "R21", 130, 1280, 90, "390K", "Tremolo oscillator: phase-shift resistor."),
  gnd("GR21", 130, 1330),
  c("capacitor", "C10", 200, 1200, 0, ".022µF", "Tremolo oscillator: phase-shift cap."),
  jn("JOQ", 270, 1200),
  c("resistor", "R20", 270, 1290, 90, "150K", "Sets the fastest tremolo speed."),
  c("pot", "R22", 270, 1400, 0, "1.5M", "Frequency control: the tremolo's speed (reversed audio taper).", { panel: "Frequency", mirror: true }),
  c("switch", "S2", 380, 1400, 0, "Foot pedal", "Foot pedal: closed, the tremolo runs.", { panel: "" }),
  gnd("GSW2", 430, 1400, 270),
  c("capacitor", "C9", 340, 1200, 0, ".01µF", "Tremolo oscillator: phase-shift cap."),
  jn("JOG", 410, 1200),
  c("resistor", "R19", 410, 1280, 90, "4.7M", "V3A grid-leak resistor."),
  gnd("GR19", 410, 1330),
  c("capacitor", "C11", 330, 1110, 0, ".022µF", "Tremolo oscillator: phase-shift cap, from V3A's plate."),
  c("triode", "V3A", 520, 1200, 0, "6EU7", "Tremolo oscillator.", { pinNums: secondHalf, voltages: { P: "105V" } }),
  gnd("GV3A", 520, 1260),
  jn("JOT", 520, 1110),
  jn("JOT2", 630, 1110),
  c("resistor", "R23", 630, 1180, 90, "150K", "V3A plate load."),
  nl("N3A", 630, 1230, 90, "150V (reg)"),
  c("capacitor", "C12", 700, 1110, 0, ".022µF", "Coupling cap to the depth control."),
  c("resistor", "R24", 790, 1110, 0, "2.2M", "In series with the depth control."),
  c("pot", "R25", 860, 1180, 90, "250K", "Depth control (reversed audio taper): how much tremolo signal reaches the lamp driver.", { panel: "Depth" }),
  gnd("GR25", 860, 1230),
  c("triode", "V2", 980, 1180, 0, "6C4", "Lamp driver: lights the lamp in R27.", { pinNums: { P: "1", G: "6", K: "7" }, voltages: { P: "144V", K: "3V" } }),
  c("pot", "R26", 1030, 1290, 270, "500", "LDR gain control: sets the lamp driver's current. The sheet adds \"200 ohm min.\"", { panel: "" }),
  gnd("GR26", 1030, 1340),
  c("block", "R27", 970, 990, 0, "LDR", "Tremolo photocell: a light-dependent resistor and a lamp in one case, Gibson RE-LDR-8430G. As the lamp lights, it shunts channel 1's signal to ground.", { blockPins: [{ name: "a", side: "L", label: "LDR" }, { name: "l1", side: "L", label: "lamp" }, { name: "b", side: "R", label: "LDR" }, { name: "l2", side: "R", label: "lamp" }] }),
  gnd("GR27", 1060, 980, 270),
  nl("NLP", 1090, 1040, 90, "150V (reg)"),

  /* ---- Mains ---- */
  c("acin", "AC", 1230, 1100, 0, "117V", "Mains plug, 117V, 50-60 cycles. The ground wire ends in a clip at the plug; use a 3-prong plug instead."),
  gnd("GAC", 1220, 1160),
  c("fuse", "F1", 1400, 1090, 0, "3A", "Mains fuse."),
  c("mswitch", "S1A", 1490, 1090, 0, "Power", "Power, standby and polarity switch, section A: switches the mains. Positions: off, standby, on, on.", { poles: 1, throws: 4, throwNames: ["Off", "Stby", "On", "On"], link: "s1", panel: "" }),
  jn("JH1", 1560, 1080),
  jn("JH2", 1560, 1100),
  jn("JH3", 1560, 1120),
  c("mswitch", "S1B", 1490, 1210, 0, "Polarity", "Power, standby and polarity switch, section B: connects C26 to one side of the line or the other.", { poles: 1, throws: 4, throwNames: ["Off", "Stby", "On", "On"], link: "s1", panel: "" }),
  c("capacitor", "C26", 1430, 1270, 90, ".022µF", "Line to chassis: a \"death cap\". If it shorts with the ground pin defeated, the chassis is live. Leave it out of any build."),
  gnd("GC26", 1430, 1320),
  jn("JN2", 1540, 1420),
  jn("JY", 1610, 1020),
  jn("JR", 1690, 1020),
  c("lamp", "NE1", 1610, 1110, 90, "S", "Neon lamp with a built-in resistor, marked \"S\": lights on standby."),
  c("lamp", "NE2", 1690, 1110, 90, "R", "Neon lamp with a built-in resistor, marked \"R\" (run, or red): lights when the amp is on."),
  jn("JR2", 1650, 1340),
  c("mswitch", "S1C", 1730, 1330, 0, "Lamps", "Power, standby and polarity switch, section C: picks the standby or the run lamp.", { poles: 1, throws: 4, throwNames: ["Off", "Stby", "On", "On"], link: "s1", mirror: true, panel: "" }),
  jn("JN3", 1780, 1420),

  /* ---- Power supply ---- */
  c("xfmr", "T1", 1890, 1130, 0, "Power", "Power transformer: HV secondary with a grounded center tap and a tap for the bias, and a heater winding with a grounded center tap. Gibson TF-77P-5 (last digit smudged). The sheet gives no AC voltages.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "TAP", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GHV", 1950, 1100, 270),
  gnd("GHT", 1950, 1170, 270),
  c("block", "HT", 2080, 1230, 0, "Heaters", "Heaters of V1 to V4 and V6 to V8. The sheet prints no voltage; these tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  c("diode", "D2", 2040, 1020, 0, "1200 PIV", "HV rectifier: 1200 PIV, 250mA, Gibson DI-57."),
  c("diode", "D1", 2040, 1080, 0, "1200 PIV", "HV rectifier: 1200 PIV, 250mA, Gibson DI-57."),
  jn("JD", 2100, 1020),
  c("diode", "D3", 1970, 920, 90, "200 PIV", "Bias rectifier: 200 PIV, 450mA (rating smudged), Gibson DI-69A."),
  jn("JB1", 1970, 850),
  c("ecap", "C27", 1900, 910, 270, "10µF", "First bias filter cap, at -68V. Its + lead goes to ground."),
  gnd("GC27", 1900, 960),
  c("resistor", "R61", 2040, 850, 0, "7.5K", "Bias filter resistor."),
  jn("JB2", 2110, 850),
  c("ecap", "C28", 2110, 910, 270, "10µF", "Second bias filter cap. Its + lead goes to ground."),
  gnd("GC28", 2110, 960),
  jn("JB3", 2190, 850),
  c("resistor", "R62", 2190, 910, 90, "22K", "With R61, sets the bias voltage."),
  gnd("GR62", 2190, 960),
  nl("NB", 2230, 850, 0, "-51V"),
  jn("JC1", 2150, 1020),
  c("ecap", "C29A", 2150, 1090, 90, "20µF", "First filter cap, at 468V."),
  gnd("GC29A", 2150, 1140),
  c("choke", "L1", 2230, 1020, 0, "Choke", "Filter choke, Gibson TF-3021H. The sheet gives no inductance."),
  jn("JC2", 2310, 1020),
  nl("NC2", 2310, 990, 270, "B+"),
  c("ecap", "C29B", 2310, 1090, 90, "20µF", "Filter cap for the output stage."),
  gnd("GC29B", 2310, 1140),
  c("resistor", "R58", 2390, 1020, 0, "4K", "Dropping resistor to the driver's supply."),
  jn("JC3", 2450, 1020),
  c("capacitor", "C25", 2530, 1020, 0, ".02µF", "Across the standby contacts: quiets the switch."),
  c("mswitch", "S1D", 2530, 910, 0, "Standby", "Power, standby and polarity switch, section D: on standby it cuts the supply to all but the power tubes.", { poles: 1, throws: 4, throwNames: ["Off", "Stby", "On", "On"], link: "s1", panel: "" }),
  jn("JSD", 2610, 940),
  jn("JC4", 2610, 1020),
  jn("JC5", 2690, 1020),
  nl("NC5", 2690, 990, 270, "330V"),
  c("ecap", "C30A", 2690, 1090, 90, "20µF", "Filter cap for the driver's supply."),
  gnd("GC30A", 2690, 1140),
  jn("JC6", 2770, 1020),
  c("resistor", "R60", 2850, 1020, 0, "7.5K", "Feeds the regulator tube."),
  jn("JC7", 2920, 1020),
  nl("NC7", 2920, 990, 270, "150V (reg)"),
  c("block", "V5", 3010, 1110, 0, "OA2", "Gas regulator tube: holds the tremolo's supply at a steady 150V. Pin 1 is the anode, pin 2 the cathode.", { blockPins: [{ name: "A", side: "L", label: "1" }, { name: "K", side: "L", label: "2" }] }),
  gnd("GV5", 2950, 1150),
  c("resistor", "R59", 2850, 1220, 0, "4.7K", "Dropping resistor to the preamp's supply."),
  jn("JC8", 2920, 1220),
  c("ecap", "C30B", 2920, 1290, 90, "20µF", "Filter cap for the preamp's supply."),
  gnd("GC30B", 2920, 1340),
  nl("NC8", 2960, 1220, 0, "310V"),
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

/** One channel's wiring; its bass control, which differs, is wired separately */
const channelWires = ({ s, y, v, r, c: k }: Channel): Wire[] => [
  ...run(`JU${s}.T`, r.in1, `JA${s}`, `${v}A.G`),
  ...run(`JU${s}.S`, `G2${s}`),
  ...run(`JD${s}.T`, `JL${s}`, r.in2, [270, y + 120], `JA${s}`),
  ...run(`JD${s}.S`, `G3${s}`),
  ...run(`JL${s}`, r.leak, `G4${s}`),
  ...run(`JA${s}`, [270, y - 100], `~J1S${s}`, `~J2S${s}`, `G1${s}`),
  ...run(`${v}A.K`, `JK${s}`, r.k, `G5${s}`),
  ...run(`JK${s}`, [450, y + 60], k.k, `G6${s}`),
  ...run(`N1${s}`, r.p, `JP${s}`, `${v}A.P`),
  ...run(`JP${s}`, k.cc, `Ja${s}`, k.bass, `Jb${s}`, [760, y - 70], `${r.loud}.cw`),
  ...run(`${r.loud}.ccw`, `G8${s}`),
  ...run(`${r.loud}.w`, `JW${s}`, r.f1, `Jm${s}`, r.f2, `Jx${s}`, r.f3, `Jg${s}`, `${v}B.G`),
  ...run(`JW${s}`, [830, y - 60], k.f, [1030, y - 60], `Jx${s}`),
  ...run(`Jm${s}`, k.mid, [930, y + 130], `${r.mid}.w`),
  ...run(`${r.mid}.ccw`, `G9${s}`),
  ...run(`Jg${s}`, `${r.treb}.ccw`),
  ...run(`${r.treb}.cw`, `G10${s}`),
  ...run(`${r.treb}.w`, [1190, y + 80], [1190, y - 90], k.treb, `JP2${s}`, `${v}B.P`),
  ...run(`N2${s}`, r.p2, `JP2${s}`, r.mix),
  ...run(`${v}B.K`, `JK2${s}`, r.k2, `G11${s}`),
  ...run(`JK2${s}`, [1360, y + 60], k.k2, `G12${s}`),
];

const wires: Wire[] = [
  ...channelWires(ch2),
  ...run("Jbb", "R33.cw"),
  ...run("R33.w", [540, 250], "Jab"),
  ...run("R33.ccw", "R34", "GR34"),
  ...channelWires(ch1),
  ...run("Jba", "R6", "R7.cw"),
  ...run("R7.w", [540, 790], "Jaa"),
  ...run("R7.ccw", "R8", "GR8"),
  // Mixing
  ...run("R18.2", [1470, 110], "JMX", "JMX1", "C8", "GC8"),
  ...run("R17.2", "JMX1"),
  // Phase inverter and driver
  ...run("JMX", "C20", "JG3", "V3B.G"),
  ...run("JG3", "R43", [1610, 350], "JT"),
  ...run("V3B.K", "R44", "JT", "R45", "GR45"),
  ...run("N3B", "R46", "JP3", "V3B.P"),
  ...run("JP3", "C21", "JG4", "V4A.G"),
  ...run("JT", [1760, 350], [1760, 470], "C22", "JG5", "V4B.G"),
  ...run("JG4", "R48", "JG0", "R47", "JG5"),
  ...run("JG0", "GJG"),
  ...run("JG0", "R49", "JK4"),
  ...run("V4A.K", "JK4", "V4B.K"),
  ...run("V4A.P", [1970, 60], "JP4", "C23", "JGA", "R54", "V7.G1"),
  ...run("V4B.P", [1970, 540], "JP5", "C24", "JGB", "R55", "V8.G1"),
  ...run("JP4", "R51", "JPM", "R50", "JP5"),
  ...run("JPM", "NPM"),
  // Power stage
  ...run("JGA", "R53", "JBI", "R52", "JGB"),
  ...run("JBI", "NBI"),
  ...run("V7.K", "JKK", "V8.K"),
  ...run("JKK", "GKK"),
  ...run("V7.G2", [2510, 50], "R56", "JSC", "R57", [2510, 550], "V8.G2"),
  ...run("JSC", "JSC2", "T2.CT"),
  ...run("JSC2", "NSC"),
  ...run("V7.P", [2410, -20], [2630, -20], [2630, 280], "T2.P1"),
  ...run("V8.P", [2410, 620], [2630, 620], [2630, 320], "T2.P2"),
  ...run("T2.S1", "J5.T"),
  ...run("T2.S2", "JSG", "JSW", "J5.S"),
  ...run("J5.SW", [2850, 270], "JSW"),
  ...run("JSG", "GT2"),
  // Mercury I cabinet
  ...run("PL2.T", [2780, 490], [2780, 430], "SP3.+"),
  ...run("SP3.-", "SP4.+"),
  ...run("SP4.-", [2780, 580], [2780, 510], "PL2.S"),
  // Mercury II cabinet
  ...run("PL1.T", [2780, 750], [2780, 640], "JS1", "L2", "JS2", "SP1.+"),
  ...run("JS2", [2850, 750], "C31", "JS3"),
  ...run("JS1", [3170, 640], "C32", "JS5", "L3", "JS6"),
  ...run("JS5", "SP2.+"),
  ...run("PL1.S", [2780, 770], [2780, 880], "JS3", "JS4", "JS6", [3240, 880], [3240, 790], "SP2.-"),
  ...run("SP1.-", [2970, 790], "JS4"),
  // Tremolo
  ...run("JOP", "R21", "GR21"),
  ...run("JOP", "C10", "JOQ", "C9", "JOG", "V3A.G"),
  ...run("JOP", [130, 1110], "C11", "JOT", "V3A.P"),
  ...run("JOQ", "R20", "R22.w"),
  ...run("R22.cw", "S2", "GSW2"),
  ...run("JOG", "R19", "GR19"),
  ...run("V3A.K", "GV3A"),
  ...run("JOT", "JOT2", "C12", "R24", [860, 1110], "R25.cw"),
  ...run("JOT2", "R23", "N3A"),
  ...run("R25.ccw", "GR25"),
  ...run("R25.w", "V2.G"),
  ...run("V2.K", [980, 1290], "R26.w"),
  ...run("R26.cw", "GR26"),
  ...run("JWa", [830, 980], "R27.a"),
  ...run("R27.l1", [880, 1000], [880, 1060], [980, 1060], "V2.P"),
  ...run("R27.b", "GR27"),
  ...run("R27.l2", [1090, 1000], "NLP"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "F1", "S1A.A"),
  ...run("AC.N", [1290, 1110], [1290, 1420], "JN2", "JN3", [1810, 1420], [1810, 1140], "T1.P2"),
  ...run("S1A.A2", "JH1"),
  ...run("S1A.A3", "JH2"),
  ...run("S1A.A4", "JH3"),
  ...run("JH3", "JH2", "JH1", [1560, 1020], "JY", "JR", [1810, 1020], [1810, 1120], "T1.P1"),
  ...run("JH3", [1560, 1240], "S1B.A4"),
  ...run("S1B.A3", [1540, 1220], "JN2"),
  ...run("S1B.A", [1430, 1210], "C26", "GC26"),
  ...run("JY", "NE1", [1610, 1320], "S1C.A2"),
  ...run("JR", "NE2", [1690, 1180], [1650, 1180], "JR2", "S1C.A3"),
  ...run("JR2", [1650, 1360], "S1C.A4"),
  ...run("S1C.A", [1780, 1330], "JN3"),
  // Power supply
  ...run("T1.HVCT", "GHV"),
  ...run("T1.HCT", "GHT"),
  ...run("T1.H1", [1990, 1150], [1990, 1220], "HT.a"),
  ...run("T1.H2", [1960, 1190], [1960, 1240], "HT.b"),
  ...run("T1.HV1", [1950, 1060], [1950, 1020], "D2", "JD"),
  ...run("T1.HV2", [1990, 1120], [1990, 1080], "D1", [2100, 1080], "JD"),
  ...run("T1.TAP", [1970, 1080], "D3.k"),
  ...run("D3.a", "JB1", "R61", "JB2", "JB3", "NB"),
  ...run("JB1", [1900, 850], "~C27", "GC27"),
  ...run("JB2", "~C28", "GC28"),
  ...run("JB3", "R62", "GR62"),
  ...run("JD", "JC1", "L1", "JC2", "R58", "JC3", "C25", "JC4", "JC5", "JC6", "R60", "JC7"),
  ...run("JC1", "C29A", "GC29A"),
  ...run("NC2", "JC2", "C29B", "GC29B"),
  ...run("JC3", [2450, 910], "S1D.A"),
  ...run("S1D.A3", [2610, 920], "JSD"),
  ...run("S1D.A4", "JSD", "JC4"),
  ...run("NC5", "JC5", "C30A", "GC30A"),
  ...run("NC7", "JC7", [2920, 1100], "V5.A"),
  ...run("V5.K", "GV5"),
  ...run("JC6", [2770, 1220], "R59", "JC8", "C30B", "GC30B"),
  ...run("JC8", "NC8"),
];

const schematic: Schematic = {
  title: "Gibson Mercury I and II",
  parts,
  wires,
  annotations: [
    { id: "a3", x: 2680, y: 400, width: 200, text: "Mercury I cabinet" },
    { id: "a4", x: 2660, y: 640, width: 110, text: "Mercury II cabinet" },
    { id: "a1", x: 1950, y: 1400, width: 620, text: "Heaters: 6EU7 pins 1 and 2; 6FQ7 pins 4 and 5; 6C4 pins 3 and 4; 6L6GC pins 2 and 7. The sheet only says HTRS; these are the standard pins." },
    { id: "a2", x: 2680, y: 1400, width: 560, text: "The head and the speaker cabinet are separate, and only one cabinet is used: its plug goes into J5. S1A to S1D are four sections of one switch." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-mercury-i-ii",
  name: "Mercury I and II",
  maker: "Gibson",
  family: "Medalist",
  code: "Mercury I, II",
  years: "Mid 1960s",
  era: "60s",
  summary:
    "A two-channel piggyback amp with fixed-bias 6L6GCs and no reverb or negative feedback. One head came with two cabinets: two 12\" speakers made it a Mercury I, a 15\" and a 10\" with a crossover made it a Mercury II. Each channel has volume, bass, mid and treble, with the treble working by feedback around the second stage. Channel 1 has a photocell tremolo. The Mercury Medalist is a close later relative.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a small, rough scan with its own part numbers. Check first: C7 (only \"50pf\" is clear) is given as 750pF, and R21 (the middle digit is smudged) as 390K, both with help from the Mercury Medalist sheet, which has the same circuit there. Also smudged: R62 (read as 22K, which suits the printed -51V), R44 (3.3K), C20 (.005) and V3B's plate voltage (259V). The drawing shows no link to S1A's standby contact; it is joined to the two on contacts here, or the standby lamp could never light. The sheet gives no value for the choke and no numbers for the crossover parts, lamps, fuse and plug (ours here). The crossover caps show no units (read as µF). Years are not on the sheet. There is no layout, only a tube placement chart.",
  sources: [{ file: "Amps1/Gibson/Medalist/Mercury I,II.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 50W (not on the sheet)",
    preamp: "3 × 6EU7, 1 × 6FQ7 (driver), 1 × 6C4 (tremolo); OA2 regulator",
    powerTubes: "2 × 6L6GC (push-pull, fixed bias)",
    rectifier: "Solid-state (two diodes)",
    bias: "fixed",
    controls: "Each channel: Volume, Bass, Mid, Treble. Tremolo (channel 1): Depth, Frequency. Off/standby/on power switch, tremolo foot pedal",
    speaker: "Mercury I: 2 × 12\" (8Ω each, in series). Mercury II: 1 × 15\" and 1 × 10\" (16Ω each, with a crossover)",
    difficulty: 4,
    buildHours: "30–45",
    approxCost: "$800–1200",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 2,
    deathCap: true,
    standby: true,
    board: "turret",
    extraSteps: [
      {
        title: "Tremolo photocell",
        body: "R27 needs a lamp that suits V2's small current. Set R26 so the lamp just glows with the depth control at zero, then check that the tremolo swings evenly.",
      },
      {
        title: "Simplify the power switch",
        body: "S1 is a four-pole, four-position switch. With a grounded cord, C26 and section B aren't needed: use a plain power switch and a separate standby switch across C25.",
        warning: "C26 connects the mains to the chassis. Don't fit it.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalPlate: "461V",
    typicalGridBias: "-51V",
  }),
  mods: [
    {
      title: "Adjustable bias",
      body: "The bias is set by R61 and R62, with no adjustment. Replace R62 with a 15K resistor and a 25K trimmer wired as a variable resistor, and start with the trimmer at full resistance, which is the coldest setting.",
    },
    {
      title: "Cathode sense resistors",
      body: "Lift each 6L6GC's cathode from ground and add a 1Ω, 1W resistor, so you can read its current as millivolts when you set the bias.",
    },
  ],
  extraBom: standardHardware({
    board: "turret",
    noval: 4,
    octal: 2,
    knobs: 10,
    extra: [
      { item: "7-pin miniature sockets (6C4, OA2)", qty: 2 },
      { item: "Input jacks with an isolated switch", qty: 4 },
      { item: "Speaker jack, plug and cable", qty: 1 },
      { item: "Tremolo footswitch + cable", qty: 1 },
      { item: "Neon lamps with built-in resistors", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
