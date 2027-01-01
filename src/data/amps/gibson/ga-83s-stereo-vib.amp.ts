/**
 * Gibson GA-83S Stereo-Vib: transcribed from the two factory sheets Amps1/Gibson/GA/GA-83s StereoVib [preamp].pdf and [power-amp].pdf.
 * They are the two chassis of one amp, joined by an "audio" plug and a "power" plug. The sheets number only the tubes; every other
 * reference designator is ours.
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
const flip = { mirror: true }; // with rot 180: upside down; with rot 270 on a pot: wiper left, hot lug on top
const aPins = { P: "1", G: "2", K: "3" }; // both halves: 12AX7, 12AU7, 6CG7
const bPins = { P: "6", G: "7", K: "8" };
const v8 = { pinNums: { P: "7", G1: "2", G2: "9", K: "3" }, voltages: { P: "308V", G2: "315V", K: "10.8V" } };

interface Channel {
  n: number;
  /** Row of the preamp grids */
  y: number;
  /** First resistor and first cap of the channel; the rest follow in signal order */
  r0: number;
  c0: number;
  h: "A" | "B";
  pins: Record<string, string>;
  mixer: string;
  tubes: [string, string];
  /** The tremolo signals the two halves of the mixer get */
  tap: [string, string];
  out: string;
}
const ch1: Channel = { n: 1, y: 300, r0: 1, c0: 1, h: "A", pins: aPins, mixer: "V5", tubes: ["V8", "V9"], tap: ["A", "B"], out: ".047" };
const ch2: Channel = { n: 2, y: 1300, r0: 33, c0: 22, h: "B", pins: bPins, mixer: "V6", tubes: ["V10", "V11"], tap: ["C", "D"], out: ".022" };

const channel = ({ n, y, r0, c0, h, pins, mixer, tubes, tap, out }: Channel): Part[] => {
  const ch = `channel ${n}`;
  const id = (s: string) => `${s}_${n}`;
  const r = (i: number) => `R${r0 + i}`;
  const k = (i: number) => `C${c0 + i}`;
  const m = y + 170; // middle row of the power stage
  return [
    // Input stage
    c("jacksw", `J${n}`, 70, y, 0, `Ch. ${n}`, `Input, ${ch}. With no plug in, the jack grounds the grid. The sheet doesn't name the inputs.`, { panel: "" }),
    gnd(id("GJs"), 130, y - 20, 270),
    gnd(id("GJ"), 100, y + 50),
    jn(id("JI"), 180, y),
    c("resistor", r(0), 180, y + 60, 90, "1M", "Grid leak."),
    gnd(id("GR0"), 180, y + 110),
    c("triode", `V1${h}`, 300, y, 0, "12AX7", `Input stage, ${ch}.`, { pinNums: pins, voltages: { P: "157V", K: "1.8V" } }),
    jn(id("JK1"), 300, y + 60),
    c("resistor", r(1), 300, y + 110, 90, "4.7K", "V1 cathode resistor."),
    gnd(id("GR1"), 300, y + 160),
    c("ecap", k(0), 380, y + 110, 90, "20", "V1 cathode bypass."),
    gnd(id("GC0"), 380, y + 160),
    jn(id("JP1"), 380, y - 70),
    c("resistor", r(2), 380, y - 120, 90, "220K", "V1 plate load."),
    nl(id("NP1"), 380, y - 160, 270, "B+4"),
    c("capacitor", k(1), 450, y - 70, 0, ".022", "Coupling cap from V1."),
    jn(id("JN0"), 520, y - 70),
    // Tone and volume
    jn(id("JN"), 570, y - 70),
    c("capacitor", k(2), 660, y - 70, 0, "330pF", "Tone network: passes the highs to the treble control."),
    c("pot", `VR${3 * n - 2}`, 770, y - 70, 180, "2M linear", `Treble control, ${ch} (the sheet doesn't name it): one way it lets the highs through, the other way it takes them to ground.`, { ...flip, panel: "Treble" }),
    c("capacitor", k(3), 850, y - 70, 0, ".005", "Tone network: takes the highs to ground."),
    gnd(id("GTr"), 890, y - 70, 270),
    c("resistor", r(3), 620, y, 0, "100K", "Tone network."),
    jn(id("JX"), 670, y),
    jn(id("JX2"), 670, y + 40),
    c("pot", `VR${3 * n - 1}`, 710, y, 180, "2M reverse audio", `Bass control, ${ch} (the sheet doesn't name it): puts more or less resistance in the way of the lows.`, { panel: "Bass" }),
    c("capacitor", k(4), 670, y + 90, 90, ".01", "Tone network: takes the highs and mids to ground, leaving the lows for the bass control."),
    gnd(id("GX"), 670, y + 140),
    jn(id("JO"), 770, y),
    jn(id("JV"), 830, y),
    c("pot", `VR${3 * n}`, 830, y + 60, 90, "500K audio", `Volume control, ${ch} (the sheet doesn't name it).`, { panel: "Volume" }),
    gnd(id("GV"), 830, y + 110),
    c("capacitor", k(5), 880, y, 0, "500pF", "Bright cap: keeps the highs when the volume is turned down."),
    jn(id("JG3"), 930, y),
    // Second stage
    c("triode", `V3${h}`, 1000, y, 0, "12AX7", `Second stage, ${ch}.`, { pinNums: pins, voltages: { P: "105V", K: "1.05V" } }),
    jn(id("JK3"), 1000, y + 60),
    c("resistor", r(4), 1000, y + 110, 90, "2.2K", "V3 cathode resistor."),
    gnd(id("GR4"), 1000, y + 160),
    c("ecap", k(6), 1080, y + 110, 90, "20", "V3 cathode bypass."),
    gnd(id("GC6"), 1080, y + 160),
    jn(id("JP3"), 1080, y - 70),
    c("resistor", r(5), 1080, y - 120, 90, "220K", "V3 plate load."),
    nl(id("NP3"), 1080, y - 160, 270, "B+3"),
    c("capacitor", k(7), 1150, y - 70, 0, ".047", `Coupling cap from V3, to the main amp chassis through pin ${n === 1 ? 4 : 2} of the audio plug.`),
    // Phase splitter of the vibrato
    jn(id("JG4"), 1240, y),
    c("resistor", r(6), 1240, y + 60, 90, "1M", "V4 grid leak, returned to the top of the 22K cathode load."),
    c("triode", `V4${h}`, 1320, y, 0, "12AU7", `Vibrato driver, ${ch}: gives the phase-shift networks the signal in both phases, from its plate and its cathode.`, { pinNums: pins, voltages: { P: "165V", G: ".75V", K: "49V" } }),
    c("resistor", r(7), 1320, y + 80, 90, "2.2K", "V4 bias resistor."),
    jn(id("JT0"), 1320, y + 130),
    c("resistor", r(8), 1320, y + 190, 90, "22K", "V4 cathode load, equal to the plate load."),
    gnd(id("GR8"), 1320, y + 240),
    jn(id("JPl"), 1400, y - 70),
    c("resistor", r(9), 1400, y - 120, 90, "22K", "V4 plate load."),
    nl(id("NP4"), 1400, y - 160, 270, "B+3"),
    // Phase-shift network A
    jn(id("JPa"), 1580, y - 70),
    c("capacitor", k(8), 1580, y - 20, 90, "500pF", "First phase-shift network."),
    c("resistor", r(10), 1580, y + 60, 90, "68K", "First phase-shift network."),
    jn(id("JT1"), 1420, y + 130),
    c("resistor", r(11), 1420, y + 180, 90, "390K", "First phase-shift network."),
    jn(id("JT2"), 1500, y + 130),
    c("capacitor", k(9), 1500, y + 180, 90, "100pF", "First phase-shift network."),
    jn(id("JX1"), 1420, y + 230),
    jn(id("JX2a"), 1500, y + 230),
    jn(id("JX3"), 1580, y + 230),
    c("resistor", r(12), 1420, y + 280, 90, "150K", "First phase-shift network."),
    gnd(id("GR12"), 1420, y + 330),
    c("capacitor", k(10), 1500, y + 280, 90, "200pF", "First phase-shift network."),
    gnd(id("GC10"), 1500, y + 330),
    c("capacitor", k(14), 1960, y - 150, 0, ".047", `Coupling cap from the first network to ${mixer}A.`),
    // Phase-shift network B
    c("capacitor", k(11), 1860, y - 20, 90, ".0022", "Second phase-shift network."),
    c("resistor", r(13), 1860, y + 60, 90, "68K", "Second phase-shift network."),
    jn(id("JT3"), 1710, y + 130),
    c("capacitor", k(12), 1710, y + 180, 90, "500pF", "Second phase-shift network."),
    c("resistor", r(14), 1790, y + 180, 90, "390K", "Second phase-shift network."),
    jn(id("JY2"), 1790, y + 230),
    jn(id("JY1"), 1710, y + 230),
    jn(id("JY3"), 1860, y + 230),
    c("capacitor", k(13), 1710, y + 280, 90, "750pF", "Second phase-shift network."),
    gnd(id("GC13"), 1710, y + 330),
    c("resistor", r(15), 1790, y + 280, 90, "150K", "Second phase-shift network."),
    gnd(id("GR15"), 1790, y + 330),
    c("capacitor", k(15), 1960, y + 230, 0, ".047", `Coupling cap from the second network to ${mixer}B.`),
    // Mixer
    jn(id("JGA"), 2080, y - 150),
    c("resistor", r(16), 2080, y - 100, 90, "510K", `Brings the tremolo signal to ${mixer}A's grid.`),
    jn(id("JTA"), 2080, y - 50),
    nl(id("NTA"), 2050, y - 50, 180, tap[0]),
    c("resistor", r(17), 2080, y, 90, "1M", "Grid leak."),
    jn(id("JGN"), 2080, y + 40),
    gnd(id("GGN"), 2050, y + 40, 90),
    c("resistor", r(18), 2080, y + 80, 90, "1M", "Grid leak."),
    jn(id("JTB"), 2080, y + 130),
    nl(id("NTB"), 2050, y + 130, 180, tap[1]),
    c("resistor", r(19), 2080, y + 180, 90, "510K", `Brings the tremolo signal to ${mixer}B's grid.`),
    jn(id("JGB"), 2080, y + 230),
    c("triode", `${mixer}A`, 2240, y - 150, 0, "6CG7", `Vibrato mixer, ${ch}: the tremolo signal turns this half down while it turns the other up, so the output's phase swings back and forth. That makes the pitch waver.`, { pinNums: aPins, voltages: { P: "190V", K: "8.2V" } }),
    c("triode", `${mixer}B`, 2240, y + 230, 180, "6CG7", `Vibrato mixer, ${ch}: the other half.`, { ...flip, pinNums: bPins, voltages: { P: "190V", K: "8.2V" } }),
    jn(id("JK5"), 2240, y + 40),
    c("resistor", r(20), 2170, y + 90, 90, "3.3K", `${mixer} cathode resistor, shared by both halves.`),
    gnd(id("GR20"), 2170, y + 140),
    c("ecap", k(16), 2310, y + 90, 90, "20", `${mixer} cathode bypass.`),
    gnd(id("GC16"), 2310, y + 140),
    jn(id("JPA"), 2430, y - 220),
    jn(id("JPB"), 2430, y + 300),
    c("resistor", r(21), 2430, y - 90, 90, "47K", `${mixer}A plate load.`),
    jn(id("JB2"), 2430, y + 40),
    nl(id("NB2"), 2400, y + 40, 180, "B+2"),
    c("resistor", r(22), 2430, y + 170, 90, "47K", `${mixer}B plate load.`),
    c("resistor", r(23), 2510, y - 90, 90, "100K", "Mixes the two halves of the vibrato."),
    jn(id("JM"), 2510, y + 40),
    c("resistor", r(24), 2510, y + 170, 90, "100K", "Mixes the two halves of the vibrato."),
    c("capacitor", k(17), 2580, y + 40, 0, ".01", "Filter ahead of the phase inverter: with the parts after it, it holds back the lows and the tremolo's thump."),
    jn(id("JHP"), 2640, y + 40),
    c("resistor", r(25), 2640, y + 90, 90, "330K", "Filter ahead of the phase inverter."),
    gnd(id("GR25"), 2640, y + 140),
    c("capacitor", k(18), 2710, y + 40, 0, ".001", "Coupling cap to the phase inverter: small, so it trims the lows."),
    // Phase inverter
    jn(id("JG7"), 2770, y + 40),
    c("resistor", r(26), 2770, y + 100, 90, "220K", "V7 grid leak, returned to the top of the 47K cathode load."),
    c("triode", `V7${h}`, 2860, y + 40, 0, "6CG7", `Phase inverter, ${ch} (split load, or cathodyne): equal and opposite signals from its plate and cathode.`, { pinNums: pins, voltages: { P: "175V", G: "33V", K: "80V" } }),
    c("resistor", r(27), 2860, y + 120, 90, "2.2K", "V7 bias resistor."),
    jn(id("JT7"), 2860, m),
    c("resistor", r(28), 2860, y + 230, 90, "47K", "V7 cathode load, equal to the plate load."),
    gnd(id("GR28"), 2860, y + 280),
    jn(id("JP7"), 2950, y - 30),
    c("resistor", r(29), 2950, y - 80, 90, "47K", "V7 plate load."),
    nl(id("NP7"), 2950, y - 120, 270, "B+2"),
    c("capacitor", k(19), 3050, y - 30, 0, out, `Coupling cap to ${tubes[0]}.`),
    c("capacitor", k(20), 3050, y + 370, 0, out, `Coupling cap to ${tubes[1]}.`),
    // Power stage
    jn(id("JW"), 3140, y - 30),
    jn(id("JZ"), 3140, y + 370),
    c("resistor", r(30), 3140, y + 70, 90, "470K", `${tubes[0]} grid leak.`),
    jn(id("JMI"), 3140, m),
    gnd(id("GMI"), 3110, m, 90),
    c("resistor", r(31), 3140, y + 270, 90, "470K", `${tubes[1]} grid leak.`),
    c("pentode", tubes[0], 3370, y - 30, 0, "6BQ5", `One of two push-pull power tubes, ${ch}, cathode biased.`, v8),
    c("pentode", tubes[1], 3370, y + 370, 180, "6BQ5", `One of two push-pull power tubes, ${ch}, cathode biased.`, { ...flip, ...v8 }),
    jn(id("JK8"), 3370, m),
    jn(id("JK8b"), 3300, m),
    jn(id("JSC"), 3480, m),
    jn(id("JSD"), 3530, m),
    nl(id("NB1"), 3530, m - 30, 270, "B+1"),
    c("xfmr", `T${n + 1}`, 3660, m, 0, "Output", `Output transformer, ${ch}. The sheet gives no part number, impedances or lead colors.`, { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
    gnd(id("GSG"), 3730, m + 40),
    jn(id("JSP"), 3770, m - 10),
    c("speaker", `SPK${3 * n - 2}`, 3990, m + 10, 0, "Stereo", `One of channel ${n}'s two speakers, in series. The sheet gives no size or impedance.`),
    c("speaker", `SPK${3 * n - 1}`, 3990, m + 90, 0, "Stereo", `One of channel ${n}'s two speakers, in series.`),
    gnd(id("GSP"), 3960, m + 140),
  ];
};

const yt = 2130; // tremolo oscillator
const ys = 2170; // supply
const parts: Part[] = [
  ...channel(ch1),
  ...channel(ch2),

  /* ---- Inputs that feed both channels ---- */
  c("jacksw", "J3", 70, 670, 0, "Both", "Input that feeds both channels. With no plug in, the jack grounds the grid. The sheet doesn't name the inputs.", { panel: "" }),
  gnd("GJ3s", 130, 650, 270),
  gnd("GJ3", 100, 720),
  jn("JI3", 180, 670),
  c("resistor", "R65", 180, 730, 90, "1M", "Grid leak."),
  gnd("GR65", 180, 780),
  c("triode", "V2A", 300, 670, 0, "12AX7", "Input stage for both channels.", { pinNums: aPins, voltages: { P: "117V", K: "1.05V" } }),
  c("jacksw", "J4", 70, 870, 0, "Both", "Input that feeds both channels. With no plug in, the jack grounds the grid.", { panel: "" }),
  gnd("GJ4s", 130, 850, 270),
  gnd("GJ4", 100, 920),
  jn("JI4", 180, 870),
  c("resistor", "R66", 180, 930, 90, "1M", "Grid leak."),
  gnd("GR66", 180, 980),
  c("triode", "V2B", 300, 870, 180, "12AX7", "Input stage for both channels.", { ...flip, pinNums: bPins, voltages: { P: "117V", K: "1.05V" } }),
  jn("JK2", 300, 770),
  jn("JK2b", 380, 770),
  c("resistor", "R67", 380, 820, 90, "1000Ω", "V2 cathode resistor, shared by both halves."),
  gnd("GR67", 380, 870),
  c("ecap", "C43", 460, 820, 90, "20", "V2 cathode bypass."),
  gnd("GC43", 460, 870),
  jn("JP2a", 420, 600),
  c("resistor", "R68", 420, 550, 90, "220K", "V2A plate load."),
  nl("NR68", 420, 510, 270, "B+4"),
  c("resistor", "R70", 500, 600, 0, "100K", "Mixes the two inputs."),
  jn("JP2b", 420, 940),
  c("resistor", "R69", 420, 990, 90, "220K", "V2B plate load."),
  nl("NR69", 420, 1030, 90, "B+4"),
  c("resistor", "R71", 500, 940, 0, "100K", "Mixes the two inputs."),
  jn("JMX", 560, 770),
  c("capacitor", "C44", 620, 770, 0, ".022", "Coupling cap from V2."),
  jn("JMY", 690, 770),
  c("resistor", "R72", 690, 660, 90, "100K", "Mixes these inputs into channel 1."),
  c("resistor", "R73", 690, 880, 90, "100K", "Mixes these inputs into channel 2."),

  /* ---- Shared power tube cathode parts ---- */
  c("ecap", "C45", 3230, 520, 90, "50", "Power tube cathode bypass, for all four tubes."),
  gnd("GC45", 3230, 570),
  c("resistor", "R74", 3230, 1520, 90, "65Ω", "Cathode resistor shared by all four power tubes.", { rating: "10W" }),
  gnd("GR74", 3230, 1570),

  /* ---- Mono speaker and its switch ---- */
  c("mswitch", "SW4", 3900, 950, 0, "Mono speaker", "Speaker switch: one way, the two channels' outputs are joined and also drive the middle speaker; the other way, that speaker is off and shorted. The sheet doesn't name its positions.", { ...flip, poles: 2, throws: 2, panel: "" }),
  gnd("GSW4", 3830, 960, 90),
  jn("JMS", 3970, 950),
  c("speaker", "SPK3", 4080, 970, 0, "Mon.", "The middle speaker, for mono. The sheet gives no size or impedance."),
  gnd("GSPK3", 4050, 1020),

  /* ---- Tremolo oscillator ---- */
  c("triode", "V12A", 1500, yt, 0, "12AX7", "Tremolo oscillator: runs the vibrato in both channels.", { pinNums: aPins, voltages: { P: "195V", K: "1.7V" } }),
  jn("JK12", 1500, yt + 60),
  c("resistor", "R80", 1500, yt + 110, 90, "4.7K", "V12A cathode resistor."),
  gnd("GR80", 1500, yt + 160),
  c("ecap", "C49", 1580, yt + 110, 90, "20", "V12A cathode bypass."),
  gnd("GC49", 1580, yt + 160),
  jn("JP12", 1570, yt - 70),
  jn("JP12b", 1570, yt - 140),
  c("resistor", "R75", 1570, yt - 190, 90, "220K", "V12A plate load."),
  jn("JF12", 1570, yt - 250),
  c("ecap", "C50", 1480, yt - 200, 90, "10", "Filter cap for V12A."),
  gnd("GC50", 1480, yt - 150),
  c("resistor", "R76", 1650, yt - 250, 0, "47K", "Supply filter resistor for V12A."),
  nl("NR76", 1700, yt - 250, 0, "B+1"),
  c("capacitor", "C46", 1680, yt - 70, 0, ".047", "Tremolo phase-shift network."),
  jn("JF1", 1760, yt - 70),
  c("resistor", "R77", 1760, yt - 10, 90, "47K", "Tremolo phase-shift network: sets the highest speed."),
  c("pot", "VR8", 1760, yt + 90, 90, "500K reverse audio", "Frequency control: the tremolo's speed. In the preamp chassis, through pin 1 of the audio plug.", { panel: "Frequency" }),
  jn("JFR", 1760, yt + 140),
  c("switch", "SW3", 1760, yt + 190, 90, "Foot switch", "Foot switch: open, it stops the vibrato.", { panel: "" }),
  gnd("GSW3", 1760, yt + 240),
  c("capacitor", "C47", 1830, yt - 70, 0, ".047", "Tremolo phase-shift network."),
  jn("JF2", 1900, yt - 70),
  c("resistor", "R78", 1900, yt - 10, 90, "240K", "Tremolo phase-shift network."),
  gnd("GR78", 1900, yt + 40),
  c("capacitor", "C48", 1970, yt - 70, 0, ".047", "Tremolo phase-shift network."),
  jn("JF3", 2040, yt - 70),
  c("resistor", "R79", 2040, yt - 10, 90, "510K", "V12A grid leak."),
  gnd("GR79", 2040, yt + 40),
  c("capacitor", "C51", 2170, yt - 140, 0, ".1", "Coupling cap from the tremolo oscillator."),
  c("resistor", "R81", 2240, yt - 70, 90, "750K", "With the depth control, sets how much tremolo signal goes on."),
  jn("JQ", 2240, yt),
  c("pot", "VR7", 2240, yt + 70, 90, "1M", "Depth control: how strong the vibrato is. In the preamp chassis, through pin 5 of the audio plug.", { ...flip, panel: "Depth" }),
  jn("JDP", 2240, yt + 120),
  gnd("GDP", 2240, yt + 140),
  jn("JQ2", 2330, yt),
  c("capacitor", "C52", 2330, yt + 60, 90, ".047", "Rounds off the tremolo signal."),
  gnd("GC52", 2330, yt + 110),
  c("capacitor", "C53", 2400, yt, 0, ".047", "Coupling cap to V12B."),
  jn("JG12", 2460, yt),
  c("resistor", "R82", 2460, yt + 60, 90, "1M", "V12B grid leak, returned to the top of the 47K cathode load."),
  c("triode", "V12B", 2550, yt, 0, "12AX7", "Tremolo phase splitter: sends the mixers the tremolo signal in opposite phases, so one half turns up as the other turns down.", { pinNums: bPins, voltages: { P: "250V", K: "27V" } }),
  c("resistor", "R83", 2550, yt + 80, 90, "3.3K", "V12B bias resistor."),
  jn("JT12", 2550, yt + 130),
  c("resistor", "R84", 2550, yt + 190, 90, "47K", "V12B cathode load."),
  gnd("GR84", 2550, yt + 240),
  c("capacitor", "C55", 2640, yt + 130, 0, ".047", "Coupling cap to points A and D."),
  jn("JAD", 2700, yt + 130),
  nl("NA", 2700, yt + 110, 270, "A"),
  nl("ND", 2700, yt + 150, 90, "D"),
  jn("JP12c", 2550, yt - 70),
  c("capacitor", "C54", 2640, yt - 70, 0, ".047", "Coupling cap to points B and C."),
  jn("JBC", 2700, yt - 70),
  nl("NB", 2700, yt - 90, 270, "B"),
  nl("NC", 2700, yt - 50, 90, "C"),
  c("resistor", "R85", 2550, yt - 120, 90, "47K", "V12B plate load."),
  jn("JF12b", 2550, yt - 170),
  c("ecap", "C56", 2460, yt - 120, 90, "10", "Filter cap for V12B."),
  gnd("GC56", 2460, yt - 70),
  c("resistor", "R86", 2550, yt - 220, 90, "47K", "Supply filter resistor for V12B."),
  nl("NR86", 2550, yt - 260, 270, "B+1"),

  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 2880, ys, 0, "110-120V AC", "The sheet shows a 2-prong cord. Fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 2870, ys + 50),
  jn("JNA", 2990, ys + 10),
  c("fuse", "F1", 2960, ys - 10, 0, "3A", "Mains fuse."),
  c("switch", "SW1", 3070, ys - 10, 0, "On-off", "Mains switch.", { panel: "" }),
  jn("JFA", 3140, ys - 10),
  c("spdt", "SW2", 3100, ys + 130, 0, "Polarity", "Polarity switch: connects C63 to one side of the mains or the other.", { ...flip, panel: "" }),
  c("capacitor", "C63", 3200, ys + 130, 0, ".02", "Mains to chassis noise cap (a \"death cap\"). Leave it out of any build."),
  gnd("GC63", 3250, ys + 130, 270),
  c("xfmr", "T1", 3360, ys, 0, "Power", "Power transformer: 110-120V primary, with a grounded shield; HV secondary (310V each side) with a grounded center tap; 5V winding for the rectifier; 6.3V winding with a grounded center tap. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "310V" }, { side: "R", pins: ["R1", "R2"], label: "5V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  gnd("GCT", 3420, ys - 60, 270),
  gnd("GHCT", 3420, ys + 60, 270),
  nl("NHa", 3470, ys + 40, 0, "HTR a"),
  nl("NHb", 3470, ys + 80, 0, "HTR b"),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V13", 3620, ys - 130, 0, "GZ34", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" }, voltages: { F2: "322V" } }),
  jn("JRC", 3630, ys - 50),
  jn("JF0", 3730, ys - 50),
  c("ecap", "C57", 3730, ys + 10, 90, "20", "First filter (reservoir) cap."),
  gnd("GC57", 3730, ys + 60),
  c("choke", "L1", 3820, ys - 50, 0, "3H", "Filter choke."),
  jn("JFb", 3910, ys - 50),
  nl("NF1", 3910, ys - 80, 270, "B+1", "315V"),
  c("ecap", "C58", 3910, ys + 10, 90, "20", "Filter cap for the power tubes' plates and screens."),
  gnd("GC58", 3910, ys + 60),
  c("resistor", "R87", 4000, ys - 50, 0, "3.3K", "Dropping resistor to the mixers and phase inverters.", { rating: "1W" }),
  jn("JFc", 4090, ys - 50),
  nl("NF2", 4090, ys - 80, 270, "B+2"),
  c("ecap", "C59", 4090, ys + 10, 90, "10", "Filter cap for V5, V6 and V7."),
  gnd("GC59", 4090, ys + 60),
  c("resistor", "R88", 4180, ys - 50, 0, "4.7K", "Dropping resistor to V4 and the preamp chassis.", { rating: "1W" }),
  jn("JFd", 4270, ys - 50),
  nl("NF3", 4270, ys - 80, 270, "B+3"),
  c("ecap", "C60", 4270, ys + 10, 90, "10", "Filter cap for V4, in the main amp chassis."),
  gnd("GC60", 4270, ys + 60),
  jn("JFe", 4350, ys - 50),
  c("ecap", "C61", 4350, ys + 10, 90, "10", "Filter cap for V3, in the preamp chassis."),
  gnd("GC61", 4350, ys + 60),
  c("resistor", "R89", 4430, ys - 50, 0, "4.7K", "Dropping resistor to V1 and V2, in the preamp chassis."),
  jn("JFf", 4520, ys - 50),
  nl("NF4", 4520, ys - 80, 270, "B+4"),
  c("ecap", "C62", 4520, ys + 10, 90, "10", "Filter cap for V1 and V2."),
  gnd("GC62", 4520, ys + 60),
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

const channelWires = ({ n, y, r0, c0, h, mixer, tubes }: Channel): Wire[] => {
  const id = (s: string) => `${s}_${n}`;
  const r = (i: number) => `R${r0 + i}`;
  const k = (i: number) => `C${c0 + i}`;
  const m = y + 170;
  const [tr, ba, vo] = [`VR${3 * n - 2}`, `VR${3 * n - 1}`, `VR${3 * n}`];
  return [
    ...run(`J${n}.T`, id("JI"), `V1${h}.G`),
    ...run(`J${n}.SW`, id("GJs")),
    ...run(`J${n}.S`, id("GJ")),
    ...run(id("JI"), r(0), id("GR0")),
    ...run(`V1${h}.K`, id("JK1"), r(1), id("GR1")),
    ...run(id("JK1"), [380, y + 60], k(0), id("GC0")),
    ...run(`V1${h}.P`, [300, y - 70], id("JP1"), k(1), id("JN0"), id("JN"), k(2), `${tr}.cw`),
    ...run(id("NP1"), r(2), id("JP1")),
    ...run(`${tr}.ccw`, k(3), id("GTr")),
    ...run(id("JN"), [570, y], r(3), id("JX"), `${ba}.ccw`),
    ...run(`${ba}.w`, [710, y + 40], id("JX2"), id("JX")),
    ...run(id("JX2"), k(4), id("GX")),
    ...run(`${ba}.cw`, id("JO"), id("JV"), k(5), id("JG3"), `V3${h}.G`),
    ...run(`${tr}.w`, id("JO")),
    ...run(id("JV"), `${vo}.cw`),
    ...run(`${vo}.ccw`, id("GV")),
    ...run(`${vo}.w`, [930, y + 60], id("JG3")),
    ...run(`V3${h}.K`, id("JK3"), r(4), id("GR4")),
    ...run(id("JK3"), [1080, y + 60], k(6), id("GC6")),
    ...run(`V3${h}.P`, [1000, y - 70], id("JP3"), k(7), [1210, y - 70], [1210, y], id("JG4"), `V4${h}.G`),
    ...run(id("NP3"), r(5), id("JP3")),
    ...run(id("JG4"), r(6), [1240, y + 130], id("JT0")),
    ...run(`V4${h}.K`, r(7), id("JT0"), r(8), id("GR8")),
    ...run(`V4${h}.P`, [1320, y - 70], id("JPl"), id("JPa"), [1860, y - 70], k(11), r(13), id("JY3")),
    ...run(id("NP4"), r(9), id("JPl")),
    ...run(id("JPa"), k(8), r(10), id("JX3")),
    ...run(id("JT0"), id("JT1"), id("JT2"), id("JT3"), [1790, y + 130], r(14), id("JY2"), r(15), id("GR15")),
    ...run(id("JT1"), r(11), id("JX1"), r(12), id("GR12")),
    ...run(id("JT2"), k(9), id("JX2a"), k(10), id("GC10")),
    ...run(id("JX1"), id("JX2a"), id("JX3"), [1650, y + 230], [1650, y - 150], k(14), id("JGA"), `${mixer}A.G`),
    ...run(id("JT3"), k(12), id("JY1"), k(13), id("GC13")),
    ...run(id("JY1"), id("JY2"), id("JY3"), k(15), id("JGB"), `${mixer}B.G`),
    ...run(id("JGA"), r(16), id("JTA"), r(17), id("JGN"), r(18), id("JTB"), r(19), id("JGB")),
    ...run(id("JTA"), id("NTA")),
    ...run(id("JTB"), id("NTB")),
    ...run(id("JGN"), id("GGN")),
    ...run(`${mixer}A.K`, id("JK5"), `${mixer}B.K`),
    ...run(id("JK5"), [2170, y + 40], r(20), id("GR20")),
    ...run(id("JK5"), [2310, y + 40], k(16), id("GC16")),
    ...run(`${mixer}A.P`, [2240, y - 220], id("JPA"), [2510, y - 220], r(23), id("JM"), r(24), [2510, y + 300], id("JPB")),
    ...run(`${mixer}B.P`, [2240, y + 300], id("JPB")),
    ...run(id("JPA"), r(21), id("JB2"), r(22), id("JPB")),
    ...run(id("JB2"), id("NB2")),
    ...run(id("JM"), k(17), id("JHP"), k(18), id("JG7"), `V7${h}.G`),
    ...run(id("JHP"), r(25), id("GR25")),
    ...run(id("JG7"), r(26), [2770, m], id("JT7")),
    ...run(`V7${h}.K`, r(27), id("JT7"), r(28), id("GR28")),
    ...run(`V7${h}.P`, [2860, y - 30], id("JP7"), k(19), id("JW"), `${tubes[0]}.G1`),
    ...run(id("NP7"), r(29), id("JP7")),
    ...run(id("JT7"), [2950, m], [2950, y + 370], k(20), id("JZ"), `${tubes[1]}.G1`),
    ...run(id("JW"), r(30), id("JMI"), r(31), id("JZ")),
    ...run(id("JMI"), id("GMI")),
    ...run(`${tubes[0]}.K`, id("JK8"), `${tubes[1]}.K`),
    ...run(id("JK8"), id("JK8b")),
    ...run(`${tubes[0]}.G2`, [3480, y - 40], id("JSC"), id("JSD"), `T${n + 1}.CT`),
    ...run(`${tubes[1]}.G2`, [3480, y + 380], id("JSC")),
    ...run(id("JSD"), id("NB1")),
    ...run(`${tubes[0]}.P`, [3370, y - 90], [3590, y - 90], [3590, m - 20], `T${n + 1}.P1`),
    ...run(`${tubes[1]}.P`, [3370, y + 430], [3590, y + 430], [3590, m + 20], `T${n + 1}.P2`),
    ...run(`T${n + 1}.S1`, id("JSP"), `SPK${3 * n - 2}.+`),
    ...run(`T${n + 1}.S2`, [3730, m + 10], id("GSG")),
    ...run(`SPK${3 * n - 2}.-`, `SPK${3 * n - 1}.+`),
    ...run(`SPK${3 * n - 1}.-`, id("GSP")),
  ];
};

const wires: Wire[] = [
  ...channelWires(ch1),
  ...channelWires(ch2),
  // Inputs that feed both channels
  ...run("J3.T", "JI3", "V2A.G"),
  ...run("J3.SW", "GJ3s"),
  ...run("J3.S", "GJ3"),
  ...run("JI3", "R65", "GR65"),
  ...run("J4.T", "JI4", "V2B.G"),
  ...run("J4.SW", "GJ4s"),
  ...run("J4.S", "GJ4"),
  ...run("JI4", "R66", "GR66"),
  ...run("V2A.K", "JK2", "V2B.K"),
  ...run("JK2", "JK2b", "R67", "GR67"),
  ...run("JK2b", [460, 770], "C43", "GC43"),
  ...run("V2A.P", [300, 600], "JP2a", "R70", [560, 600], "JMX"),
  ...run("NR68", "R68", "JP2a"),
  ...run("V2B.P", [300, 940], "JP2b", "R71", [560, 940], "JMX"),
  ...run("JP2b", "R69", "NR69"),
  ...run("JMX", "C44", "JMY"),
  ...run("JN0_1", [520, 490], [690, 490], "R72", "JMY"),
  ...run("JMY", "R73", [690, 1060], [520, 1060], "JN0_2"),
  // Shared cathode parts
  ...run("JK8b_1", "JK8b_2"),
  ...run("JK8b_1", [3230, 470], "C45", "GC45"),
  ...run("JK8b_2", [3230, 1470], "R74", "GR74"),
  // Mono speaker and its switch
  ...run("JSP_1", [3770, 940], "SW4.A1"),
  ...run("SW4.A2", "GSW4"),
  ...run("JSP_2", [3770, 990], "SW4.B1"),
  ...run("SW4.A", "JMS", "SPK3.+"),
  ...run("SW4.B", [3970, 1000], "JMS"),
  ...run("SPK3.-", "GSPK3"),
  // Tremolo oscillator
  ...run("V12A.P", [1500, yt - 70], "JP12", "C46", "JF1", "C47", "JF2", "C48", "JF3", [2110, yt - 70], [2110, yt + 290], [1400, yt + 290], [1400, yt], "V12A.G"),
  ...run("V12A.K", "JK12", "R80", "GR80"),
  ...run("JK12", [1580, yt + 60], "C49", "GC49"),
  ...run("JP12", "JP12b", "~R75", "JF12", "R76", "NR76"),
  ...run("JF12", [1480, yt - 250], "C50", "GC50"),
  ...run("JF1", "R77", "VR8.cw"),
  ...run("VR8.ccw", "JFR", "SW3", "GSW3"),
  ...run("VR8.w", [1800, yt + 90], [1800, yt + 140], "JFR"),
  ...run("JF2", "R78", "GR78"),
  ...run("JF3", "R79", "GR79"),
  ...run("JP12b", "C51", [2240, yt - 140], "R81", "JQ", "JQ2", "C53", "JG12", "V12B.G"),
  ...run("JQ", "VR7.ccw"),
  ...run("VR7.cw", "JDP", "GDP"),
  ...run("VR7.w", [2280, yt + 70], [2280, yt + 120], "JDP"),
  ...run("JQ2", "C52", "GC52"),
  ...run("JG12", "R82", [2460, yt + 130], "JT12"),
  ...run("V12B.K", "R83", "JT12", "R84", "GR84"),
  ...run("JT12", "C55", "JAD", "NA"),
  ...run("JAD", "ND"),
  ...run("V12B.P", "JP12c", "C54", "JBC", "NB"),
  ...run("JBC", "NC"),
  ...run("JP12c", "~R85", "JF12b", "~R86", "NR86"),
  ...run("JF12b", [2460, yt - 170], "C56", "GC56"),
  // Mains and power transformer
  ...run("AC.E", "GAC"),
  ...run("AC.L", "F1", "SW1", "JFA", "T1.P1"),
  ...run("AC.N", "JNA", "T1.P2"),
  ...run("JFA", [3140, ys + 70], [3040, ys + 70], [3040, ys + 120], "SW2.A"),
  ...run("JNA", [2990, ys + 140], "SW2.B"),
  ...run("SW2.C", "C63", "GC63"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H1", "NHa"),
  ...run("T1.H2", "NHb"),
  ...run("T1.HV1", [3460, ys - 80], [3460, ys - 230], [3640, ys - 230], "V13.P2"),
  ...run("T1.HV2", [3490, ys - 40], [3490, ys - 210], [3600, ys - 210], "V13.P1"),
  ...run("T1.R1", [3610, ys - 10], "V13.F1"),
  ...run("T1.R2", [3630, ys + 10], "JRC", "V13.F2"),
  // Filter string
  ...run("JRC", "JF0", "L1", "JFb", "R87", "JFc", "R88", "JFd", "JFe", "R89", "JFf"),
  ...run("JF0", "C57", "GC57"),
  ...run("NF1", "JFb", "C58", "GC58"),
  ...run("NF2", "JFc", "C59", "GC59"),
  ...run("NF3", "JFd", "C60", "GC60"),
  ...run("JFe", "C61", "GC61"),
  ...run("NF4", "JFf", "C62", "GC62"),
];

const schematic: Schematic = {
  title: "Gibson GA-83S Stereo-Vib",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 190, width: 100, text: "Channel 1" },
    { id: "a0b", x: 20, y: 1190, width: 100, text: "Channel 2" },
    { id: "a0c", x: 20, y: 560, width: 160, text: "Inputs to both channels" },
    { id: "a0d", x: 1300, y: 1840, width: 200, text: "Tremolo oscillator" },
    { id: "a1", x: 3730, y: 2310, width: 700, text: "Heaters (HTR a and HTR b): 12AX7 and 12AU7 pins 4 and 5 to one side, 9 to the other; 6CG7 and 6BQ5 pins 4 and 5. Voltages are from the sheets' charts, measured with a 20,000 ohms per volt meter." },
    { id: "a2", x: 3730, y: 2390, width: 700, text: "The preamp (V1, V2, V3, the controls, switches, fuse and cord) and the main amp are separate chassis. An audio plug and a power plug join them; they are left out here." },
    { id: "a3", x: 3730, y: 2460, width: 700, text: "The sheets number only the tubes. The other part numbers and supply labels are ours; the letters A to D are the sheet's." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-83s-stereo-vib",
  name: "GA-83S Stereo-Vib",
  maker: "Gibson",
  family: "GA-83",
  code: "GA-83S",
  years: "around 1960",
  era: "60s GA series",
  summary:
    "A stereo amp with true pitch vibrato in both channels. Each channel splits its signal into two phase-shift networks, and a 6CG7 swings between them in time with the tremolo oscillator. Two inputs have a channel each and two more feed both. Each channel has treble, bass and volume, a split-load inverter, a pair of 6BQ5s and two speakers, and a switch brings in a fifth speaker for mono.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from two factory sheets, the preamp and the main amp (titled \"GA-83S Stereo-Vib\"), which are two chassis of the same amp: their plug wiring, tube numbers and tube charts match. Both are clear. Check first: C41 and C42 (.022), written over an earlier value and read from the last digit (channel 1 has .047); R78 (240K, a loosely written 4); V3's plate voltage (105V), written over. In channel 1's volume control the sheet has an older wiring struck through; the corrected wiring, the same as channel 2's, is used. The .01 caps in the tone networks (C5 and C26) meet the bass control just beside its wiper: they are drawn here as joined to the wiper, but the sheet may mean a fixed tap on the control, as the GA-85's sheet shows more clearly. C26's ground lead fades out before it reaches ground. The mono speaker's switch isn't labeled. The sheets don't name the inputs or the tone and volume controls: those names and the years are ours. There are no speaker or output transformer details.",
  sources: [
    { file: "Amps1/Gibson/GA/GA-83s StereoVib [preamp].pdf", pages: "1", contains: ["schematic", "voltages"] },
    { file: "Amps1/Gibson/GA/GA-83s StereoVib [power-amp].pdf", pages: "1", contains: ["schematic", "voltages"] },
  ],
  specs: {
    power: "≈ 2 × 12W (not on the sheets)",
    preamp: "3 × 12AX7, 12AU7 (vibrato drivers), 2 × 6CG7 (vibrato mixers), 6CG7 (phase inverters), 12AX7 (tremolo)",
    powerTubes: "4 × 6BQ5 (two push-pull pairs, cathode bias)",
    rectifier: "GZ34",
    bias: "cathode",
    controls: "Each channel: Treble, Bass, Volume. Vibrato: Depth, Frequency. On-off, Polarity and mono speaker switches",
    speaker: "5 speakers: 2 per channel and 1 for mono (sizes not on the sheets)",
    difficulty: 5,
    buildHours: "50–70",
    approxCost: "$1,000–1,400",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "GZ34",
    bias: "cathode",
    powerTube: "6BQ5",
    powerTubeCount: 4,
    board: "tagstrip",
    tremolo: "other",
    deathCap: true,
    extraSteps: [
      {
        title: "Two output stages",
        body: "Each channel has its own output transformer and speakers. Keep speakers connected to both whenever the amp is on, even when you use only one channel.",
      },
      {
        title: "Vibrato networks",
        body: "Each channel's two phase-shift networks (between V4 and the 6CG7 mixer) work best when their values are close to the drawing, and the same in both channels. Measure the resistors and caps before fitting them. The points marked A, B, C and D take the tremolo signal: A and D get one phase, B and C the other.",
      },
      {
        title: "Split-load inverters",
        body: "In each channel the 47K plate and cathode loads (R29 and R30, R61 and R62) must match, because the two power tubes get their signals from them. Measure and pair them before fitting.",
      },
    ],
    finalNotes: "The two channels are nearly the same, so you can compare their voltages with each other.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6BQ5",
    tubeCount: 4,
    platePin: "7",
    cathodePin: "3",
    cathodeResistor: 65,
    typicalPlate: "308V",
    typicalCathode: "10.8V",
  }),
  mods: [
    {
      title: "Remove the polarity switch and cap",
      body: "C63 connects the mains to the chassis. If it fails, it can put mains voltage on your guitar strings. With a grounded cord it does nothing useful: leave it and its switch out.",
      patch: { removeParts: ["C63", "GC63", "SW2"] },
    },
    {
      title: "Fuller lows",
      body: "C19 and C40 (.001) hold back the lows ahead of the phase inverters. .005 in both gives a fuller sound. If the vibrato then thumps, go back to .001.",
      patch: {
        changeParts: [
          { id: "C19", set: { value: ".005", role: "Coupling cap to the phase inverter, now large enough to pass more lows." } },
          { id: "C40", set: { value: ".005", role: "Coupling cap to the phase inverter, now large enough to pass more lows." } },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    noval: 12,
    octal: 1,
    knobs: 8,
    footswitch: true,
    extra: [
      { item: "Input jacks, switched", qty: 4 },
      { item: "5-pin audio plug and socket", qty: 1 },
      { item: "8-pin (octal) power plug and socket", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
