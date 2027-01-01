/**
 * Gibson GA-79RVT Multi-Purpose: transcribed from the one-page factory owner's sheet Amps1/Gibson/GA/GA-79rvt Multi-Purpose.pdf.
 * The sheet numbers only the tubes; every other reference designator is ours.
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
const a6 = { P: "6", G: "5", K: "4" }; // 6EU7 halves
const b6 = { P: "7", G: "8", K: "9" };
const v5 = { pinNums: { P: "7", G1: "2", G2: "9", K: "3" }, voltages: { P: "317V", G2: "322V", K: "13V" } };

interface Channel {
  n: number;
  y: number;
  /** Grid stoppers ×2, leak, stereo mixing, cathode, plate, tone, V2 cathode, V2 plate, inverter: leak, bias, cathode, plate, power tube leaks ×2, cathode, stoppers ×2 */
  r: number[];
  /** Cathode, coupling, tone ×3, V2 cathode, coupling to inverter, coupling ×2, power tube cathode */
  k: number[];
  half: Record<string, string>;
  h: string;
  inv: Record<string, string>;
  tubes: [string, string];
  vol: string;
}
const seq = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);
const ch1: Channel = { n: 1, y: 760, r: seq(1, 18), k: seq(1, 10), half: a6, h: "A", inv: { P: "1", G: "2", K: "3" }, tubes: ["V9", "V8"], vol: "2M audio" };
const ch2: Channel = { n: 2, y: 1460, r: seq(19, 18), k: seq(11, 10), half: b6, h: "B", inv: { P: "6", G: "7", K: "8" }, tubes: ["V5", "V6"], vol: "1M audio" };

const channel = ({ n, y, r, k, half, h, inv, tubes, vol }: Channel): Part[] => {
  const ch = `channel ${n}`;
  const id = (s: string) => `${s}_${n}`;
  const ry = n === 1 ? y + 240 : y - 160; // the stereo mixing resistor's row
  return [
    c("jack", `J${2 * n - 1}`, 70, y, 0, "Input 1", `Input 1, ${ch}.`),
    c("jack", `J${2 * n}`, 70, y + 140, 0, "Input 2", `Input 2, ${ch}.`),
    gnd(id("GJa"), 100, y + 40),
    gnd(id("GJb"), 100, y + 180),
    c("switch", `J${2 * n - 1}S`, 250, y - 100, 0, `On J${2 * n - 1}`, "Separate switch contact on the jack: closed with no plug, open with one. In series with the other jack's, it joins the grid to the Stereo input when both are empty.", { panel: "" }),
    c("switch", `J${2 * n}S`, 160, y + 50, 90, `On J${2 * n}`, "Separate switch contact on the jack: closed with no plug, open with one.", { panel: "" }),
    c("resistor", `R${r[0]}`, 250, y, 0, "100K", "Input 1 grid stopper and mixing resistor."),
    c("resistor", `R${r[1]}`, 250, y + 140, 0, "100K", "Input 2 grid stopper and mixing resistor."),
    c("resistor", `R${r[3]}`, 250, ry, 0, "220K", "Mixing resistor from the Stereo input."),
    jn(id("JG"), 340, y),
    n === 1 ? jn(id("JH"), 340, y + 140) : jn(id("JH"), 340, y - 100),
    jn(id("JL"), 400, y),
    c("resistor", `R${r[2]}`, 400, y + 60, 90, "1M", "Grid leak."),
    gnd(id("GRg"), 400, y + 110),
    c("triode", `V1${h}`, 500, y, 0, "6EU7", `Input stage, ${ch}.`, { pinNums: half, voltages: { P: "175V", K: "1.4V" } }),
    jn(id("JK"), 500, y + 60),
    c("resistor", `R${r[4]}`, 500, y + 110, 90, "2.2K", "V1 cathode resistor."),
    gnd(id("GRk"), 500, y + 160),
    c("ecap", `C${k[0]}`, 580, y + 110, 90, "20", "V1 cathode bypass."),
    gnd(id("GCk"), 580, y + 160),
    jn(id("JP"), 580, y - 70),
    c("resistor", `R${r[5]}`, 580, y - 120, 90, "100K", "V1 plate load."),
    nl(id("NP"), 580, y - 160, 270, "B+3"),
    c("capacitor", `C${k[1]}`, 650, y - 70, 0, ".02", "Coupling cap from V1."),
    // Tone and volume
    jn(id("JN"), 710, y - 70),
    jn(id("JN2"), 710, y),
    c("capacitor", `C${k[2]}`, 780, y - 70, 0, "330pF", "Tone network: passes the highs to the treble control."),
    c("pot", `VR${3 * n - 2}`, 860, y - 70, 180, "2M audio", `Treble control, ${ch} (the sheet doesn't name it): one way it lets the highs through, the other way it takes them to ground.`, { ...flip, panel: "Treble" }),
    c("capacitor", `C${k[4]}`, 930, y - 70, 0, ".005", "Tone network: takes the highs to ground."),
    gnd(id("GTr"), 970, y - 70, 270),
    c("pot", `VR${3 * n - 1}`, 780, y, 180, "2M reverse audio", `Bass control, ${ch} (the sheet doesn't name it): moves the 150K resistor and its cap between the two ends of the tone network.`, { panel: "Bass" }),
    c("resistor", `R${r[6]}`, 740, y + 70, 0, "150K", "Tone network."),
    jn(id("JB"), 780, y + 70),
    c("capacitor", `C${k[3]}`, 780, y + 120, 90, ".01", "Tone network: takes the highs and mids to ground."),
    gnd(id("GB"), 780, y + 170),
    jn(id("JO"), 860, y),
    jn(id("JO2"), 960, y),
    c("jack", `J${5 + n}`, 880, y + 90, 0, "Phono", `Phono jack, ${ch} (drawn but not named on the sheet): joins the signal just ahead of the volume control.`, { panel: "" }),
    gnd(id("GPH"), 910, y + 130),
    c("pot", `VR${3 * n}`, 1080, y, 90, vol, `Volume control, ${ch}.`, { panel: "Volume" }),
    gnd(id("GVV"), 1080, y + 60),
    // Second stage and inverter
    c("triode", `V2${h}`, 1200, y, 0, "6EU7", `Second stage, ${ch}.`, { pinNums: half, voltages: { P: "175V", K: "1.4V" } }),
    c("resistor", `R${r[7]}`, 1200, y + 110, 90, "2.2K", "V2 cathode resistor."),
    gnd(id("GRk2"), 1200, y + 160),
    jn(id("JP2"), 1280, y - 70),
    c("resistor", `R${r[8]}`, 1280, y - 120, 90, "100K", "V2 plate load."),
    nl(id("NP2"), 1280, y - 160, 270, "B+3"),
    c("capacitor", `C${k[6]}`, 1360, y - 70, 0, "500pF", "Coupling cap to the phase inverter: small, so it trims the lows."),
    jn(id("JM"), 1440, y - 70),
    jn(id("JGa"), 1440, y),
    jn(id("JGb"), 1500, y),
    c("resistor", `R${r[9]}`, 1500, y + 60, 90, "470K", "V7 grid leak, returned to the top of the 47K cathode load."),
    c("triode", `V7${h}`, 1600, y, 0, "12AU7A", `Phase inverter, ${ch} (split load, or cathodyne): equal and opposite signals from its plate and cathode.`, { pinNums: inv, voltages: { P: "166V", G: "90V", K: "97V" } }),
    c("resistor", `R${r[10]}`, 1600, y + 80, 90, "1.5K", "V7 bias resistor."),
    jn(id("JTL"), 1600, y + 130),
    c("resistor", `R${r[11]}`, 1600, y + 190, 90, "47K", "V7 cathode load, equal to the plate load."),
    gnd(id("GRl"), 1600, y + 240),
    jn(id("JP6"), 1690, y - 70),
    c("resistor", `R${r[12]}`, 1690, y - 120, 90, "47K", "V7 plate load."),
    nl(id("NP6"), 1690, y - 160, 270, "B+2"),
    c("capacitor", `C${k[7]}`, 1790, y - 70, 0, ".02", `Coupling cap to ${tubes[0]}.`),
    c("capacitor", `C${k[8]}`, 1790, y + 330, 0, ".02", `Coupling cap to ${tubes[1]}.`),
    // Power stage
    jn(id("JX"), 1880, y - 70),
    jn(id("JY"), 1880, y + 330),
    c("resistor", `R${r[13]}`, 1880, y + 30, 90, "220K", `${tubes[0]} grid leak.`),
    jn(id("JMI"), 1880, y + 130),
    c("resistor", `R${r[14]}`, 1880, y + 230, 90, "220K", `${tubes[1]} grid leak.`),
    c("resistor", `R${r[16]}`, 1990, y - 70, 0, "1.5K", `${tubes[0]} grid stopper.`),
    c("resistor", `R${r[17]}`, 1990, y + 330, 0, "1.5K", `${tubes[1]} grid stopper.`),
    c("pentode", tubes[0], 2110, y - 70, 0, "6BQ5", `One of two push-pull power tubes, ${ch}, cathode biased.`, v5),
    c("pentode", tubes[1], 2110, y + 330, 180, "6BQ5", `One of two push-pull power tubes, ${ch}, cathode biased.`, { ...flip, ...v5 }),
    jn(id("JK5"), 2110, y + 130),
    jn(id("JK5b"), 2060, y + 130),
    c("resistor", `R${r[15]}`, 2060, y + 180, 90, "200Ω", "Cathode resistor shared by the two power tubes."),
    gnd(id("GRp"), 2060, y + 230),
    c("ecap", `C${k[9]}`, 1980, y + 180, 90, "20", "Power tube cathode bypass."),
    gnd(id("GCp"), 1980, y + 230),
    jn(id("JSC"), 2220, y + 130),
    jn(id("JSD"), 2270, y + 130),
    nl(id("NB"), 2270, y + 100, 270, "B+1"),
    c("xfmr", `T${n + 1}`, 2400, y + 130, 0, "Output", `Output transformer, ${ch}. The sheet gives no part number, impedances or lead colors.`, { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
    jn(id("JSG"), 2500, y + 140),
    gnd(id("GSG"), 2500, y + 170),
  ];
};
/** V2's cathode bypass */
const bypass2 = (x: number, y: number, n: number, cap: number): Part[] => [
  jn(`JK2_${n}`, 1200, y + 60),
  c("ecap", `C${cap}`, x, y + 110, 90, "20", "V2A cathode bypass. V2B has none."),
  gnd(`GCk2_${n}`, x, y + 160),
];

const parts: Part[] = [
  ...channel(ch1),
  ...channel(ch2),
  ...bypass2(1280, 760, 1, 6),
  gnd("GMI2", 1840, 1590, 90),
  c("jacksw", "J8", 2620, 880, 0, "Ext.", "External speaker jack, channel 1. A plug here disconnects the internal speaker.", { ...flip, panel: "" }),
  c("speaker", "SPK1", 2620, 740, 0, "Speaker", "Channel 1 speaker. The sheet gives no size or impedance."),
  gnd("GSP1", 2590, 780),
  c("speaker", "SPK2", 2590, 1590, 0, "Speaker", "Channel 2 speaker. The sheet gives no size or impedance."),

  /* ---- Stereo input and Stereo-Mono switch ---- */
  c("block", "J5", 60, 1120, 0, "Stereo", "Stereo input jack: one contact feeds channel 1, the other channel 2. The sheet doesn't say which is the plug's tip.", { blockPins: [{ name: "a", side: "R", label: "ch 1" }, { name: "b", side: "R", label: "ch 2" }, { name: "S", side: "R", label: "sleeve" }] }),
  gnd("GJ5", 110, 1180),
  jn("JS1", 160, 1000),
  jn("JS1b", 160, 1100),
  c("switch", "J5Sa", 230, 1100, 0, "On J5", "Switch contact on the Stereo jack: closed with no plug, it grounds channel 1's side.", { panel: "" }),
  gnd("GJ5a", 280, 1100, 270),
  jn("JS2", 140, 1180),
  jn("JS3", 140, 1300),
  c("switch", "J5Sb", 230, 1180, 0, "On J5", "Switch contact on the Stereo jack: closed with no plug, it grounds channel 2's side.", { panel: "" }),
  gnd("GJ5b", 280, 1180, 270),
  c("switch", "SW2", 1440, 1060, 90, "Mono", "Stereo-Mono switch: closed, it joins the two channels at the phase inverters' grids, so both play through both speakers.", { panel: "Stereo-Mono" }),

  /* ---- Reverb (channel 1's signal) ---- */
  jn("JRS", 1000, 730),
  c("pot", "VR7", 400, 500, 0, "2M audio", "Reverb control (the sheet doesn't name it): how much of channel 1's signal goes to the reverb.", { ...flip, panel: "Reverb" }),
  gnd("GVR7", 350, 500, 90),
  c("triode", "V3A", 500, 200, 0, "6EU7", "Reverb driver, first stage. The tube's other half is the tremolo oscillator.", { pinNums: a6, voltages: { P: "175V", K: "1.4V" } }),
  jn("JK3", 500, 260),
  c("resistor", "R37", 500, 310, 90, "2.2K", "V3 cathode resistor."),
  gnd("GR37", 500, 360),
  c("capacitor", "C21", 580, 310, 90, ".22", "V3 cathode bypass: too small to pass the lows, so the reverb gets less of them."),
  gnd("GC21", 580, 360),
  jn("JP3", 600, 130),
  c("resistor", "R38", 600, 80, 90, "100K", "V3 plate load."),
  nl("NP3", 600, 40, 270, "B+3"),
  c("capacitor", "C22", 680, 130, 0, ".01", "Coupling cap to the reverb driver."),
  jn("JG4", 760, 200),
  c("resistor", "R39", 760, 260, 90, "470K", "V4A grid leak."),
  gnd("GR39", 760, 310),
  c("triode", "V4A", 860, 200, 0, "7199", "Reverb driver (the 7199's triode): drives the reverb unit through T4.", { pinNums: { P: "1", G: "9", K: "8" }, voltages: { P: "245V", K: "9V" } }),
  c("resistor", "R40", 860, 290, 90, "1K", "V4A cathode resistor."),
  gnd("GR40", 860, 340),
  nl("NT4", 930, 210, 90, "B+2"),
  c("xfmr", "T4", 1000, 140, 0, "Reverb", "Reverb drive transformer. The sheet gives no part number.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Pri." }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  c("block", "RV", 1150, 140, 0, "Reverb unit", "Spring reverb unit. The sheet gives no part number.", { blockPins: [{ name: "in1", side: "L", label: "in" }, { name: "in2", side: "L", label: "in" }, { name: "out", side: "R", label: "out" }, { name: "G", side: "R", label: "gnd" }] }),
  gnd("GRV", 1260, 180),
  jn("JR1", 1290, 130),
  c("switch", "SW3", 1290, 80, 90, "Foot switch", "Foot switch: closed, it grounds the reverb unit's output, so the reverb stops.", { panel: "" }),
  gnd("GSW3", 1260, 30, 90),
  jn("JR2", 1350, 130),
  c("resistor", "R41", 1350, 190, 90, "100K", "V4B grid leak."),
  gnd("GR41", 1350, 240),
  jn("JR3", 1420, 130),
  c("capacitor", "C23", 1420, 190, 90, ".001", "Takes the highest highs off the reverb."),
  gnd("GC23", 1420, 240),
  c("pentode", "V4B", 1590, 200, 0, "7199", "Reverb recovery (the 7199's pentode): makes up for the loss in the reverb unit.", { pinNums: { P: "2", G1: "7", G2: "3", K: "6" }, voltages: { P: "109V", G2: "30V", K: ".8V" } }),
  jn("JK4", 1590, 260),
  c("resistor", "R42", 1590, 310, 90, "2.2K", "V4B cathode resistor."),
  gnd("GR42", 1590, 360),
  c("ecap", "C24", 1510, 310, 90, "20", "V4B cathode bypass."),
  gnd("GC24", 1510, 360),
  jn("JP4", 1590, 110),
  c("resistor", "R44", 1710, 110, 0, "470K", "V4B plate load."),
  jn("JS2b", 1670, 190),
  c("resistor", "R43", 1730, 190, 0, "1.5M", "V4B screen supply."),
  c("capacitor", "C25", 1670, 250, 90, ".047", "V4B screen bypass."),
  gnd("GC25", 1670, 300),
  jn("JS3b", 1800, 190),
  nl("NS3", 1800, 220, 90, "B+3"),
  c("capacitor", "C26", 1440, 580, 90, "500pF", "Mixes the reverb into channel 1, ahead of the phase inverter."),

  /* ---- Tremolo (channel 1's power tubes) ---- */
  c("triode", "V3B", 2170, 200, 0, "6EU7", "Tremolo oscillator. It works on channel 1 only.", { pinNums: b6, voltages: { P: "120V", K: ".75V" } }),
  jn("JT", 2170, 100),
  jn("JTb", 2010, 100),
  c("resistor", "R47", 2010, 50, 90, "270K", "V3B plate load."),
  nl("NR47", 2010, 10, 270, "B+2"),
  c("capacitor", "C36", 2010, 170, 90, ".03", "Coupling cap from the tremolo oscillator."),
  c("pot", "VR8", 2010, 260, 90, "250K reverse audio", "Depth control for the tremolo (the sheet doesn't name it). It works on the bias of V9 and V8.", { panel: "Depth" }),
  gnd("GVR8", 2010, 310),
  jn("JK3B", 2170, 260),
  c("resistor", "R51", 2170, 310, 90, "1K", "V3B cathode resistor."),
  gnd("GR51", 2170, 360),
  c("ecap", "C35", 2240, 310, 90, "20", "V3B cathode bypass."),
  gnd("GC35", 2240, 360),
  c("capacitor", "C32", 2270, 100, 0, ".03", "Tremolo phase-shift network."),
  jn("JF1", 2340, 100),
  c("resistor", "R48", 2340, 150, 90, "68K", "Tremolo phase-shift network: sets the highest speed."),
  c("pot", "VR9", 2340, 240, 0, "500K reverse audio", "Speed control for the tremolo (the sheet doesn't name it). One end is not connected.", { ...flip, panel: "Speed" }),
  c("switch", "SW5", 2430, 290, 90, "Foot switch", "Foot switch: open, it stops the tremolo.", { panel: "" }),
  gnd("GSW5", 2430, 340),
  c("capacitor", "C33", 2410, 100, 0, ".02", "Tremolo phase-shift network."),
  jn("JF2", 2490, 100),
  c("resistor", "R49", 2490, 160, 90, "510K", "Tremolo phase-shift network."),
  gnd("GR49", 2490, 210),
  c("capacitor", "C34", 2560, 100, 0, ".02", "Tremolo phase-shift network."),
  jn("JF3", 2640, 100),
  c("resistor", "R50", 2640, 160, 90, "1.3M", "V3B grid leak."),
  gnd("GR50", 2640, 210),


  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 1400, 2210, 0, "110-125V AC", "3-prong AC cord, 50-60 cycles. The plug also has a loose ground clip."),
  gnd("GAC", 1390, 2260),
  jn("JNA", 1490, 2220),
  c("fuse", "F1", 1540, 2200, 0, "2A", "Mains fuse."),
  jn("JFA", 1600, 2200),
  c("switch", "SW1", 1680, 2200, 0, "Off-On", "Mains switch.", { panel: "" }),
  c("spdt", "SW4", 1610, 2340, 0, "Polarity", "Polarity switch: connects C27 to one side of the mains or the other.", { ...flip, panel: "" }),
  c("capacitor", "C27", 1710, 2340, 0, ".022", "Mains to chassis noise cap (a \"death cap\"). Leave it out of any build."),
  gnd("GC27", 1760, 2340, 270),
  c("xfmr", "T1", 1880, 2210, 0, "Power", "Power transformer, on the separate power supply chassis: primary; HV secondary (260V each side) with a grounded center tap; heater winding with a grounded center tap. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "260V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  gnd("GCT", 1950, 2170, 270),
  gnd("GHCT", 1950, 2240, 270),
  nl("NHa", 1990, 2220, 0, "HTR a"),
  nl("NHb", 1990, 2260, 0, "HTR b"),

  /* ---- Rectifier and filter string ---- */
  c("diode", "D1", 2050, 2060, 0, "Diode", "One of four rectifier diodes, two in series on each side. The sheet gives no type."),
  c("diode", "D2", 2140, 2060, 0, "Diode", "One of four rectifier diodes, two in series on each side."),
  c("diode", "D3", 2050, 2190, 0, "Diode", "One of four rectifier diodes, two in series on each side."),
  c("diode", "D4", 2140, 2190, 0, "Diode", "One of four rectifier diodes, two in series on each side."),
  jn("JD", 2210, 2060),
  jn("JF0", 2280, 2060),
  c("ecap", "C28", 2280, 2120, 90, "20", "First filter (reservoir) cap."),
  gnd("GC28", 2280, 2170),
  c("choke", "L1", 2370, 2060, 0, "Choke", "Filter choke. The sheet gives no value."),
  jn("JFb", 2460, 2060),
  nl("NF1", 2460, 2030, 270, "B+1", "322V"),
  c("ecap", "C29", 2460, 2120, 90, "20", "Filter cap for the power tubes' plates and screens."),
  gnd("GC29", 2460, 2170),
  c("resistor", "R45", 2550, 2060, 0, "3.9K", "Dropping resistor to the phase inverters.", { rating: "2W" }),
  jn("JFc", 2640, 2060),
  nl("NF2", 2640, 2030, 270, "B+2"),
  c("ecap", "C30", 2640, 2120, 90, "20", "Filter cap for the phase inverters, V4A and the tremolo."),
  gnd("GC30", 2640, 2170),
  c("resistor", "R46", 2730, 2060, 0, "4.7K", "Dropping resistor to the preamp tubes."),
  jn("JFd", 2820, 2060),
  nl("NF3", 2820, 2030, 270, "B+3"),
  c("ecap", "C31", 2820, 2120, 90, "20", "Filter cap for V1, V2, V3A and V4B."),
  gnd("GC31", 2820, 2170),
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

const channelWires = ({ n, y, r, k, h, tubes }: Channel): Wire[] => {
  const id = (s: string) => `${s}_${n}`;
  const [ja, jb] = [`J${2 * n - 1}`, `J${2 * n}`];
  const [tr, ba, vo] = [`VR${3 * n - 2}`, `VR${3 * n - 1}`, `VR${3 * n}`];
  return [
    ...run(`${ja}.T`, `R${r[0]}`, id("JG"), id("JL"), `V1${h}.G`),
    ...run(`${ja}.S`, id("GJa")),
    ...run(`${jb}.S`, id("GJb")),
    ...(n === 1
      ? [...run(`${jb}.T`, `R${r[1]}`, id("JH"), id("JG")), ...run(id("JG"), [340, y - 100], `~${ja}S`, [160, y - 100], `${jb}S`, "JS1"), ...run("JS1", `R${r[3]}`, [340, y + 240], id("JH"))]
      : [...run(`${jb}.T`, `R${r[1]}`, [340, y + 140], id("JG")), ...run(id("JG"), id("JH"), `~${ja}S`, [160, y - 100], `${jb}S`, [140, y + 80], "JS3"), ...run("JS3", `R${r[3]}`, [340, y - 160], id("JH"))]),
    ...run(id("JL"), `R${r[2]}`, id("GRg")),
    ...run(`V1${h}.K`, id("JK"), `R${r[4]}`, id("GRk")),
    ...run(id("JK"), [580, y + 60], `C${k[0]}`, id("GCk")),
    ...run(`V1${h}.P`, [500, y - 70], id("JP"), `C${k[1]}`, id("JN"), `C${k[2]}`, `${tr}.cw`),
    ...run(id("NP"), `R${r[5]}`, id("JP")),
    ...run(`${tr}.ccw`, `C${k[4]}`, id("GTr")),
    ...run(id("JN"), id("JN2"), `${ba}.ccw`),
    ...run(id("JN2"), `R${r[6]}`, id("JB"), `C${k[3]}`, id("GB")),
    ...run(`${ba}.w`, id("JB")),
    ...run(`${ba}.cw`, id("JO"), id("JO2")),
    ...run(`${tr}.w`, id("JO")),
    ...run(id("JO2"), [960, y + 90], `J${5 + n}.T`),
    ...run(`J${5 + n}.S`, id("GPH")),
    ...run(`${vo}.ccw`, id("GVV")),
    ...run(`${vo}.w`, `V2${h}.G`),
    ...run(`R${r[7]}`, id("GRk2")),
    ...run(`V2${h}.P`, [1200, y - 70], id("JP2"), `C${k[6]}`, id("JM"), id("JGa"), id("JGb"), `V7${h}.G`),
    ...run(id("NP2"), `R${r[8]}`, id("JP2")),
    ...run(id("JGb"), `R${r[9]}`, [1500, y + 130], id("JTL")),
    ...run(`V7${h}.K`, `R${r[10]}`, id("JTL"), `R${r[11]}`, id("GRl")),
    ...run(`V7${h}.P`, [1600, y - 70], id("JP6"), `C${k[7]}`, id("JX"), `R${r[16]}`, `${tubes[0]}.G1`),
    ...run(id("NP6"), `R${r[12]}`, id("JP6")),
    ...run(id("JTL"), [1690, y + 130], [1690, y + 330], `C${k[8]}`, id("JY"), `R${r[17]}`, `${tubes[1]}.G1`),
    ...run(id("JX"), `R${r[13]}`, id("JMI"), `R${r[14]}`, id("JY")),
    ...run(`${tubes[0]}.K`, id("JK5"), `${tubes[1]}.K`),
    ...run(id("JK5"), id("JK5b"), `R${r[15]}`, id("GRp")),
    ...run(id("JK5b"), [1980, y + 130], `C${k[9]}`, id("GCp")),
    ...run(`${tubes[0]}.G2`, [2220, y - 80], id("JSC"), id("JSD"), `T${n + 1}.CT`),
    ...run(`${tubes[1]}.G2`, [2220, y + 340], id("JSC")),
    ...run(id("JSD"), id("NB")),
    ...run(`${tubes[0]}.P`, [2110, y - 130], [2330, y - 130], [2330, y + 110], `T${n + 1}.P1`),
    ...run(`${tubes[1]}.P`, [2110, y + 390], [2330, y + 390], [2330, y + 150], `T${n + 1}.P2`),
    ...run(`T${n + 1}.S2`, id("JSG"), id("GSG")),
  ];
};

const wires: Wire[] = [
  ...channelWires(ch1),
  ...channelWires(ch2),
  ...run("JO2_1", [1000, 760], "JRS", "VR3.cw"),
  ...run("JO2_2", [1000, 1460], [1000, 1430], "VR6.cw"),
  ...run("V2A.K", "JK2_1", "R8"),
  ...run("JK2_1", [1280, 820], "C6", "GCk2_1"),
  ...run("V2B.K", "R26"),
  ...run("T2.S1", "J8.T"),
  ...run("J8.S", "JSG_1"),
  ...run("J8.SW", [2540, 860], [2540, 720], "SPK1.+"),
  ...run("SPK1.-", "GSP1"),
  ...run("T3.S1", [2530, 1580], [2530, 1570], "SPK2.+"),
  ...run("JSG_2", [2530, 1600], [2530, 1610], "SPK2.-"),
  ...run("JMI_2", "GMI2"),
  // Stereo input and Stereo-Mono switch
  ...run("JS1", "JS1b", "J5.a"),
  ...run("JS1b", "J5Sa", "GJ5a"),
  ...run("J5.b", [140, 1120], "JS2", "JS3"),
  ...run("JS2", "J5Sb", "GJ5b"),
  ...run("J5.S", "GJ5"),
  ...run("JGa_1", "SW2", "JM_2"),
  // Reverb
  ...run("JRS", [1000, 500], "VR7.cw"),
  ...run("VR7.ccw", "GVR7"),
  ...run("VR7.w", [400, 200], "V3A.G"),
  ...run("V3A.K", "JK3", "R37", "GR37"),
  ...run("JK3", [580, 260], "C21", "GC21"),
  ...run("V3A.P", [500, 130], "JP3", "C22", [760, 130], "JG4", "V4A.G"),
  ...run("NP3", "R38", "JP3"),
  ...run("JG4", "R39", "GR39"),
  ...run("V4A.K", "R40", "GR40"),
  ...run("V4A.P", [860, 130], "T4.P1"),
  ...run("T4.P2", [930, 150], "NT4"),
  ...run("T4.S1", "RV.in1"),
  ...run("T4.S2", "RV.in2"),
  ...run("RV.out", "JR1", "JR2", "JR3", [1500, 130], [1500, 200], "V4B.G1"),
  ...run("RV.G", [1260, 150], "GRV"),
  ...run("JR1", "~SW3", [1290, 30], "GSW3"),
  ...run("JR2", "R41", "GR41"),
  ...run("JR3", "C23", "GC23"),
  ...run("V4B.K", "JK4", "R42", "GR42"),
  ...run("JK4", [1510, 260], "C24", "GC24"),
  ...run("V4B.P", "JP4", "R44", [1800, 110], "JS3b", "NS3"),
  ...run("V4B.G2", "JS2b", "R43", "JS3b"),
  ...run("JS2b", "C25", "GC25"),
  ...run("JP4", [1590, 40], [1870, 40], [1870, 480], [1440, 480], "C26", "JM_1"),
  // Tremolo
  ...run("V3B.P", "JT", "C32", "JF1", "C33", "JF2", "C34", "JF3", [2710, 100], [2710, 430], [2090, 430], [2090, 200], "V3B.G"),
  ...run("JT", "JTb", "C36", "VR8.cw"),
  ...run("NR47", "R47", "JTb"),
  ...run("VR8.ccw", "GVR8"),
  ...run("VR8.w", [2050, 260], [2050, 490], [1940, 490], [1940, 890], "JMI_1"),
  ...run("V3B.K", "JK3B", "R51", "GR51"),
  ...run("JK3B", [2240, 260], "C35", "GC35"),
  ...run("JF1", "R48", "VR9.w"),
  ...run("VR9.cw", [2430, 240], "SW5", "GSW5"),
  ...run("JF2", "R49", "GR49"),
  ...run("JF3", "R50", "GR50"),
  // Mains and power transformer
  ...run("AC.E", "GAC"),
  ...run("AC.L", "F1", "JFA", "SW1", "T1.P1"),
  ...run("AC.N", "JNA", "T1.P2"),
  ...run("JFA", [1600, 2280], [1540, 2280], [1540, 2330], "SW4.A"),
  ...run("JNA", [1490, 2350], "SW4.B"),
  ...run("SW4.C", "C27", "GC27"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H1", "NHa"),
  ...run("T1.H2", "NHb"),
  // Rectifier and filter string
  ...run("T1.HV1", [1960, 2150], [1960, 2060], "D1", "D2", "JD", "JF0", "L1", "JFb", "R45", "JFc", "R46", "JFd"),
  ...run("T1.HV2", "D3", "D4", [2210, 2190], "JD"),
  ...run("JF0", "C28", "GC28"),
  ...run("NF1", "JFb", "C29", "GC29"),
  ...run("NF2", "JFc", "C30", "GC30"),
  ...run("NF3", "JFd", "C31", "GC31"),
];

const schematic: Schematic = {
  title: "Gibson GA-79RVT Multi-Purpose",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 650, width: 100, text: "Channel 1" },
    { id: "a0b", x: 20, y: 1390, width: 100, text: "Channel 2" },
    { id: "a0c", x: 380, y: 60, width: 100, text: "Reverb" },
    { id: "a0d", x: 2080, y: 60, width: 60, text: "Tremolo" },
    { id: "a1", x: 2280, y: 2260, width: 600, text: "Heaters (HTR a and HTR b): 6EU7 pins 1 and 2; 7199, 6BQ5 pins 4 and 5; 12AU7A pins 4, 5 and 9. Voltages are from the sheet's chart, measured with a VTVM." },
    { id: "a2", x: 2280, y: 2330, width: 600, text: "T1, the rectifier, L1, C28 and C29 sit on a separate power supply chassis, joined to the amp by an 8-pin plug and socket. The plugs are left out here." },
    { id: "a3", x: 2280, y: 2400, width: 600, text: "The sheet numbers only the tubes. The other part numbers, the control names and the supply labels are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-79rvt-multi-purpose",
  name: "GA-79RVT Multi-Purpose",
  maker: "Gibson",
  family: "GA-79",
  code: "GA-79RVT",
  years: "1962",
  era: "60s GA series",
  summary:
    "A stereo combo with reverb and tremolo: two complete 15W amps in one, each with two 6EU7 stages, treble, bass and volume controls, a split-load 12AU7A inverter and a cathode-biased pair of 6BQ5s with its own speaker. A Stereo-Monaural switch joins them for 30W. The reverb and the tremolo work on channel 1.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page factory sheet (schematic, voltage chart and operating notes), a low-resolution scan. The sheet calls the amp \"Stereo-Reverb.-Tremolo GA-79RVT\"; \"Multi-Purpose\" is from the file name. Check first: R48 (68K), R50 (1.3M, could be 1.5M), and the 7199's voltages on pin 2 (109V, written over) and pin 6 (.8V, smudged). The tremolo's plate line is drawn straight across V9's grid line with no dot; it is read as a crossing, because a connection there would put the oscillator's plate voltage on the grid. The bass control's wiper is read as joining the 150K resistor and the .01 cap. The cap could instead go to a fixed tap on the control, beside the wiper: the GA-85's sheet shows one more clearly. The input jacks are read as having separate switch contacts that lead to the Stereo jack. The sheet doesn't name the controls or the phono jacks: those names are ours. The year is from the sheet's print code (2-62). It has no speaker, transformer or reverb unit details.",
  sources: [{ file: "Amps1/Gibson/GA/GA-79rvt Multi-Purpose.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "2 × 15W",
    preamp: "3 × 6EU7, 7199 (reverb), 12AU7A (phase inverters)",
    powerTubes: "4 × 6BQ5 (two push-pull pairs, cathode bias)",
    rectifier: "Solid state",
    bias: "cathode",
    controls: "Each channel: Treble, Bass, Volume. Channel 1: Reverb, tremolo Depth and Speed. Stereo-Monaural, Off-On and Polarity switches",
    speaker: "2 speakers, one per channel (size not on the sheet), external speaker jack on channel 1",
    difficulty: 5,
    buildHours: "40–55",
    approxCost: "$900–1,250",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "6BQ5",
    powerTubeCount: 4,
    board: "tagstrip",
    reverb: true,
    tremolo: "bias",
    deathCap: true,
    extraSteps: [
      {
        title: "Two output stages",
        body: "Each channel has its own output transformer and speaker. Keep a speaker connected to both whenever the amp is on, even when you use only one channel.",
      },
      {
        title: "Split-load inverters",
        body: "In each channel the 47K plate and cathode loads (R12 and R13, R30 and R31) must match, because the two power tubes get their signals from them. Measure and pair them before fitting.",
      },
    ],
    finalNotes: "The two channels are nearly the same, so you can compare their voltages with each other.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6BQ5",
    tubeCount: 2,
    platePin: "7",
    cathodePin: "3",
    cathodeResistor: 200,
    typicalPlate: "317V",
    typicalCathode: "13V",
  }),
  mods: [
    {
      title: "Remove the polarity switch and cap",
      body: "C27 connects the mains to the chassis. If it fails, it can put mains voltage on your guitar strings. With a grounded cord it does nothing useful: leave it and its switch out.",
      patch: { removeParts: ["C27", "GC27", "SW4"] },
    },
    {
      title: "Fuller lows",
      body: "C7 and C17 (500pF) hold back the lows ahead of the phase inverters. 5000pF (.005) in both gives a fuller sound.",
      patch: {
        changeParts: [
          { id: "C7", set: { value: ".005", role: "Coupling cap to the phase inverter, now large enough to pass the lows." } },
          { id: "C17", set: { value: ".005", role: "Coupling cap to the phase inverter, now large enough to pass the lows." } },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    noval: 9,
    knobs: 9,
    footswitch: true,
    extra: [
      { item: "Input jack with a separate (insulated) switch contact", qty: 4 },
      { item: "Stereo jack with two switch contacts", qty: 1 },
      { item: "Phono jacks", qty: 2 },
      { item: "Speaker jack, switched", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
