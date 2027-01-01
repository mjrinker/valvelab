/**
 * Gibson GA-78: transcribed from the one-page factory schematic Amps1/Gibson/GA/GA-78.pdf, a grainy low-resolution scan.
 * The sheet numbers only the tubes; every other reference designator is ours. The supply labels are its voltages.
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
const v5 = { pinNums: { P: "7", G1: "2", G2: "9", K: "3" }, voltages: { P: "322V", G2: "324V", K: "13V" } };

interface Channel {
  n: number;
  y: number;
  /** Grid stoppers ×2, leak, stereo mixing, cathode, plate, tone ×2, V2 cathode, V2 plate, inverter: leak, bias, cathode, plate, power tube leaks ×2, cathode, stoppers ×2 */
  r: number[];
  /** Cathode, coupling, tone ×2, V2 cathode, coupling to inverter, coupling ×2, power tube cathode */
  k: number[];
  half: Record<string, string>;
  h: string;
  tubes: [string, string];
}
const ch1: Channel = { n: 1, y: 200, r: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], k: [1, 2, 3, 4, 5, 6, 7, 8, 9], half: a6, h: "A", tubes: ["V4", "V5"] };
const ch2: Channel = { n: 2, y: 900, r: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36], k: [10, 11, 12, 13, 14, 15, 16, 17, 18], half: b6, h: "B", tubes: ["V7", "V8"] };

const channel = ({ n, y, r, k, half, h, tubes }: Channel): Part[] => {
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
    c("resistor", `R${r[0]}`, 250, y, 0, "51K", "Input 1 grid stopper and mixing resistor."),
    c("resistor", `R${r[1]}`, 250, y + 140, 0, "51K", "Input 2 grid stopper and mixing resistor."),
    c("resistor", `R${r[3]}`, 250, ry, 0, "220K", "Mixing resistor from the Stereo input."),
    jn(id("JG"), 340, y),
    n === 1 ? jn(id("JH"), 340, y + 140) : jn(id("JH"), 340, y - 100),
    jn(id("JL"), 400, y),
    c("resistor", `R${r[2]}`, 400, y + 60, 90, "1M", "Grid leak."),
    gnd(id("GRg"), 400, y + 110),
    c("triode", `V1${h}`, 500, y, 0, "6EU7", `Input stage, ${ch}.`, { pinNums: half, voltages: { P: "185V", K: "1.4V" } }),
    jn(id("JK"), 500, y + 60),
    c("resistor", `R${r[4]}`, 500, y + 110, 90, "2.2K", "V1 cathode resistor."),
    gnd(id("GRk"), 500, y + 160),
    c("ecap", `C${k[0]}`, 580, y + 110, 90, "20", "V1 cathode bypass."),
    gnd(id("GCk"), 580, y + 160),
    jn(id("JP"), 580, y - 70),
    c("resistor", `R${r[5]}`, 580, y - 120, 90, "100K", "V1 plate load."),
    nl(id("NP"), 580, y - 160, 270, "+247V"),
    c("capacitor", `C${k[1]}`, 650, y - 70, 0, ".02", "Coupling cap from V1."),
    // Tone and volume
    jn(id("JN"), 710, y - 70),
    c("capacitor", `C${k[2]}`, 830, y - 130, 0, "250pF", "Tone network: passes the highs."),
    c("resistor", `R${r[6]}`, 770, y - 70, 0, "150K", "Tone network."),
    jn(id("JT"), 830, y - 70),
    c("resistor", `R${r[7]}`, 890, y - 70, 0, "150K", "Tone network."),
    jn(id("JO"), 970, y - 70),
    jn(id("JO2"), 970, y - 130),
    jn(id("JTw"), 830, y),
    c("capacitor", `C${k[3]}`, 830, y + 70, 90, ".01", "Tone network: takes the highs and mids to ground."),
    gnd(id("GT"), 830, y + 120),
    c("pot", `VR${2 * n - 1}`, 970, y, 270, "2M reverse audio", `Tone control, ${ch}: one way it shorts out the second 150K resistor, the other way it takes the network's middle to ground.`, { ...flip, panel: "Tone" }),
    gnd(id("GVT"), 970, y + 60),
    c("jack", `J${5 + n}`, 1100, y - 190, 0, "Phono", `Phono jack, ${ch}: joins the signal just ahead of the volume control.`, { ...flip, panel: "" }),
    gnd(id("GPH"), 1070, y - 150),
    c("pot", `VR${2 * n}`, 1080, y, 90, "1M audio", `Volume control, ${ch}.`, { panel: "Volume" }),
    gnd(id("GVV"), 1080, y + 60),
    // Second stage and inverter
    c("triode", `V2${h}`, 1200, y, 0, "6EU7", `Second stage, ${ch}.`, { pinNums: half, voltages: { P: "180V", K: "1.45V" } }),
    jn(id("JK2"), 1200, y + 60),
    c("resistor", `R${r[8]}`, 1200, y + 110, 90, "2.2K", "V2 cathode resistor."),
    gnd(id("GRk2"), 1200, y + 160),
    c("ecap", `C${k[4]}`, 1280, y + 110, 90, "20", "V2 cathode bypass."),
    gnd(id("GCk2"), 1280, y + 160),
    jn(id("JP2"), 1280, y - 70),
    c("resistor", `R${r[9]}`, 1280, y - 120, 90, "100K", "V2 plate load."),
    nl(id("NP2"), 1280, y - 160, 270, "+247V"),
    c("capacitor", `C${k[5]}`, 1360, y - 70, 0, "500pF", "Coupling cap to the phase inverter: small, so it trims the lows."),
    jn(id("JM"), 1440, y - 70),
    jn(id("JGa"), 1440, y),
    jn(id("JGb"), 1500, y),
    c("resistor", `R${r[10]}`, 1500, y + 60, 90, "470K", "V6 grid leak, returned to the top of the 47K cathode load."),
    c("triode", `V6${h}`, 1600, y, 0, "6EU7", `Phase inverter, ${ch} (split load, or cathodyne): equal and opposite signals from its plate and cathode.`, { pinNums: half, voltages: { P: "225V", G: "28V", K: "47V" } }),
    c("resistor", `R${r[11]}`, 1600, y + 80, 90, "1.5K", "V6 bias resistor."),
    jn(id("JTL"), 1600, y + 130),
    c("resistor", `R${r[12]}`, 1600, y + 190, 90, "47K", "V6 cathode load, equal to the plate load."),
    gnd(id("GRl"), 1600, y + 240),
    jn(id("JP6"), 1690, y - 70),
    c("resistor", `R${r[13]}`, 1690, y - 120, 90, "47K", "V6 plate load."),
    nl(id("NP6"), 1690, y - 160, 270, "+275V"),
    c("capacitor", `C${k[6]}`, 1790, y - 70, 0, ".02", `Coupling cap to ${tubes[0]}.`),
    c("capacitor", `C${k[7]}`, 1790, y + 330, 0, ".02", `Coupling cap to ${tubes[1]}.`),
    // Power stage
    jn(id("JX"), 1880, y - 70),
    jn(id("JY"), 1880, y + 330),
    c("resistor", `R${r[14]}`, 1880, y + 30, 90, "220K", `${tubes[0]} grid leak.`),
    jn(id("JMI"), 1880, y + 130),
    c("resistor", `R${r[15]}`, 1880, y + 230, 90, "220K", `${tubes[1]} grid leak.`),
    c("pentode", tubes[0], 2110, y - 70, 0, "6BQ5", `One of two push-pull power tubes, ${ch}, cathode biased.`, v5),
    c("pentode", tubes[1], 2110, y + 330, 180, "6BQ5", `One of two push-pull power tubes, ${ch}, cathode biased.`, { ...flip, ...v5 }),
    jn(id("JK5"), 2110, y + 130),
    jn(id("JK5b"), 2060, y + 130),
    c("resistor", `R${r[16]}`, 2060, y + 180, 90, "200Ω", "Cathode resistor shared by the two power tubes."),
    gnd(id("GRp"), 2060, y + 230),
    c("ecap", `C${k[8]}`, 1980, y + 180, 90, "20", "Power tube cathode bypass."),
    gnd(id("GCp"), 1980, y + 230),
    jn(id("JSC"), 2220, y + 130),
    jn(id("JSD"), 2270, y + 130),
    nl(id("NB"), 2270, y + 100, 270, "+324V"),
    c("xfmr", `T${n + 1}`, 2400, y + 130, 0, "Output", `Output transformer, ${ch}. The sheet gives no part number, impedances or lead colors.`, { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
    jn(id("JSG"), 2500, y + 140),
    gnd(id("GSG"), 2500, y + 170),
  ];
};

const parts: Part[] = [
  ...channel(ch1),
  ...channel(ch2),
  c("resistor", "R18", 1990, 130, 0, "1.5K", "V4 grid stopper. Channel 2 has none."),
  c("resistor", "R19", 1990, 530, 0, "1.5K", "V5 grid stopper. Channel 2 has none."),
  gnd("GMI2", 1840, 1030, 90),
  c("jacksw", "J8", 2620, 320, 0, "Ext.", "External speaker jack, channel 1. A plug here disconnects the internal speaker.", { ...flip, panel: "" }),
  c("speaker", "SPK1", 2620, 180, 0, "Speaker", "Channel 1 speaker. The sheet gives no size or impedance."),
  gnd("GSP1", 2590, 220),
  c("speaker", "SPK2", 2590, 1030, 0, "Speaker", "Channel 2 speaker. The sheet gives no size or impedance."),

  /* ---- Stereo input and Stereo-Mono switch ---- */
  c("block", "J5", 60, 560, 0, "Stereo", "Stereo input jack: one contact feeds channel 1, the other channel 2. The sheet doesn't say which is the plug's tip.", { blockPins: [{ name: "a", side: "R", label: "ch 1" }, { name: "b", side: "R", label: "ch 2" }, { name: "S", side: "R", label: "sleeve" }] }),
  gnd("GJ5", 110, 620),
  jn("JS1", 160, 440),
  jn("JS1b", 160, 540),
  c("switch", "J5Sa", 230, 540, 0, "On J5", "Switch contact on the Stereo jack: closed with no plug, it grounds channel 1's side.", { panel: "" }),
  gnd("GJ5a", 280, 540, 270),
  jn("JS2", 140, 620),
  jn("JS3", 140, 740),
  c("switch", "J5Sb", 230, 620, 0, "On J5", "Switch contact on the Stereo jack: closed with no plug, it grounds channel 2's side.", { panel: "" }),
  gnd("GJ5b", 280, 620, 270),
  c("switch", "SW2", 1440, 500, 90, "Mono", "Stereo-Mono switch: closed, it joins the two channels at the phase inverters' grids, so both play through both speakers.", { panel: "Stereo-Mono" }),

  /* ---- Tremolo ---- */
  c("triode", "V3", 1200, 1500, 0, "6EU7", "Tremolo oscillator. It works on channel 1 only. The tube's other half isn't used.", { pinNums: b6, voltages: { P: "122V", K: ".85V" } }),
  jn("JP3", 1200, 1390),
  jn("JP3b", 1290, 1390),
  c("resistor", "R37", 1290, 1330, 90, "270K", "V3 plate load."),
  nl("NP3", 1290, 1290, 270, "+275V"),
  c("capacitor", "C23", 1380, 1390, 0, ".03", "Coupling cap from the tremolo oscillator."),
  c("pot", "VR5", 1480, 1470, 90, "250K reverse audio", "Depth control for the tremolo. It works on the bias of V4 and V5.", { panel: "Depth" }),
  gnd("GVR5", 1480, 1520),
  c("capacitor", "C19", 670, 1500, 0, ".03", "Tremolo phase-shift network."),
  jn("JF1", 760, 1500),
  c("resistor", "R38", 760, 1560, 90, "22K", "Tremolo phase-shift network: sets the highest speed. The value is smudged."),
  c("pot", "VR6", 760, 1650, 0, "500K reverse audio", "Frequency control: the tremolo's speed. One end is not connected.", { panel: "Freq" }),
  c("switch", "SW3", 650, 1710, 90, "Tremolo off", "Foot switch: open, it stops the tremolo.", { panel: "" }),
  gnd("GSW3", 650, 1760),
  c("capacitor", "C20", 850, 1500, 0, ".02", "Tremolo phase-shift network."),
  jn("JF2", 940, 1500),
  c("resistor", "R39", 940, 1570, 90, "510K", "Tremolo phase-shift network."),
  gnd("GR39", 940, 1620),
  c("capacitor", "C21", 1020, 1500, 0, ".02", "Tremolo phase-shift network."),
  jn("JF3", 1100, 1500),
  c("resistor", "R40", 1100, 1570, 90, "1.3M", "V3 grid leak."),
  gnd("GR40", 1100, 1620),
  jn("JK3", 1200, 1560),
  c("resistor", "R41", 1200, 1610, 90, "1K", "V3 cathode resistor."),
  gnd("GR41", 1200, 1660),
  c("ecap", "C22", 1280, 1610, 90, "20", "V3 cathode bypass."),
  gnd("GC22", 1280, 1660),

  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 1800, 1650, 0, "110-125V AC", "3-prong AC cord, 50-60 cycles. The plug also has a loose ground clip."),
  gnd("GAC", 1790, 1700),
  jn("JNA", 1890, 1660),
  c("fuse", "F1", 1940, 1640, 0, "2A", "Mains fuse."),
  jn("JFA", 2000, 1640),
  c("switch", "SW1", 2080, 1640, 0, "Off-On", "Mains switch.", { panel: "" }),
  c("spdt", "SW4", 2010, 1780, 0, "Polarity", "Polarity switch: connects C24 to one side of the mains or the other.", { ...flip, panel: "" }),
  c("capacitor", "C24", 2110, 1780, 0, ".022", "Mains to chassis noise cap (a \"death cap\"). Leave it out of any build."),
  gnd("GC24", 2160, 1780, 270),
  c("xfmr", "T1", 2280, 1650, 0, "Power", "Power transformer, on the separate power supply chassis: primary; HV secondary (260V each side) with a grounded center tap; heater winding with a grounded center tap. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "260V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  gnd("GCT", 2350, 1610, 270),
  gnd("GHCT", 2350, 1680, 270),
  nl("NHa", 2390, 1660, 0, "HTR a"),
  nl("NHb", 2390, 1700, 0, "HTR b"),

  /* ---- Rectifier and filter string ---- */
  c("resistor", "R42", 2430, 1500, 0, "10Ω", "Limits the rectifier's charging current."),
  c("resistor", "R43", 2430, 1630, 0, "10Ω", "Limits the rectifier's charging current."),
  c("diode", "D1", 2520, 1500, 0, "Diode", "One of four rectifier diodes, two in series on each side. The sheet gives no type."),
  c("diode", "D2", 2610, 1500, 0, "Diode", "One of four rectifier diodes, two in series on each side."),
  c("diode", "D3", 2520, 1630, 0, "Diode", "One of four rectifier diodes, two in series on each side."),
  c("diode", "D4", 2610, 1630, 0, "Diode", "One of four rectifier diodes, two in series on each side."),
  jn("JD", 2680, 1500),
  jn("JF0", 2750, 1500),
  c("ecap", "C25", 2750, 1560, 90, "20", "First filter (reservoir) cap. The sheet gives 335V here."),
  gnd("GC25", 2750, 1610),
  c("choke", "L1", 2840, 1500, 0, "Choke", "Filter choke. The sheet gives no value."),
  jn("JFb", 2930, 1500),
  nl("NF1", 2930, 1470, 270, "+324V"),
  c("ecap", "C26", 2930, 1560, 90, "20", "Filter cap for the power tubes' plates and screens."),
  gnd("GC26", 2930, 1610),
  c("resistor", "R44", 3020, 1500, 0, "10K", "Dropping resistor from 324V to 275V."),
  jn("JFc", 3110, 1500),
  nl("NF2", 3110, 1470, 270, "+275V"),
  c("ecap", "C27", 3110, 1560, 90, "20", "Filter cap for the phase inverters and tremolo."),
  gnd("GC27", 3110, 1610),
  c("resistor", "R45", 3200, 1500, 0, "10K", "Dropping resistor from 275V to 247V."),
  jn("JFd", 3290, 1500),
  nl("NF3", 3290, 1470, 270, "+247V"),
  c("ecap", "C28", 3290, 1560, 90, "20", "Filter cap for V1 and V2."),
  gnd("GC28", 3290, 1610),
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
  const stop = (q: string) => (n === 1 ? [q] : []);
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
    ...run(`V1${h}.P`, [500, y - 70], id("JP"), `C${k[1]}`, id("JN"), `R${r[6]}`, id("JT"), `R${r[7]}`, id("JO"), [1080, y - 70], `VR${2 * n}.cw`),
    ...run(id("NP"), `R${r[5]}`, id("JP")),
    ...run(id("JN"), [710, y - 130], `C${k[2]}`, id("JO2"), id("JO"), `VR${2 * n - 1}.cw`),
    ...run(id("JO2"), [970, y - 190], `J${5 + n}.T`),
    ...run(`J${5 + n}.S`, id("GPH")),
    ...run(id("JT"), id("JTw"), `C${k[3]}`, id("GT")),
    ...run(id("JTw"), `VR${2 * n - 1}.w`),
    ...run(`VR${2 * n - 1}.ccw`, id("GVT")),
    ...run(`VR${2 * n}.ccw`, id("GVV")),
    ...run(`VR${2 * n}.w`, `V2${h}.G`),
    ...run(`V2${h}.K`, id("JK2"), `R${r[8]}`, id("GRk2")),
    ...run(id("JK2"), [1280, y + 60], `C${k[4]}`, id("GCk2")),
    ...run(`V2${h}.P`, [1200, y - 70], id("JP2"), `C${k[5]}`, id("JM"), id("JGa"), id("JGb"), `V6${h}.G`),
    ...run(id("NP2"), `R${r[9]}`, id("JP2")),
    ...run(id("JGb"), `R${r[10]}`, [1500, y + 130], id("JTL")),
    ...run(`V6${h}.K`, `R${r[11]}`, id("JTL"), `R${r[12]}`, id("GRl")),
    ...run(`V6${h}.P`, [1600, y - 70], id("JP6"), `C${k[6]}`, id("JX"), ...stop("R18"), `${tubes[0]}.G1`),
    ...run(id("NP6"), `R${r[13]}`, id("JP6")),
    ...run(id("JTL"), [1690, y + 130], [1690, y + 330], `C${k[7]}`, id("JY"), ...stop("R19"), `${tubes[1]}.G1`),
    ...run(id("JX"), `R${r[14]}`, id("JMI"), `R${r[15]}`, id("JY")),
    ...run(`${tubes[0]}.K`, id("JK5"), `${tubes[1]}.K`),
    ...run(id("JK5"), id("JK5b"), `R${r[16]}`, id("GRp")),
    ...run(id("JK5b"), [1980, y + 130], `C${k[8]}`, id("GCp")),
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
  ...run("T2.S1", "J8.T"),
  ...run("J8.S", "JSG_1"),
  ...run("J8.SW", [2540, 300], [2540, 160], "SPK1.+"),
  ...run("SPK1.-", "GSP1"),
  ...run("T3.S1", [2530, 1020], [2530, 1010], "SPK2.+"),
  ...run("JSG_2", [2530, 1040], [2530, 1050], "SPK2.-"),
  ...run("JMI_2", "GMI2"),
  // Stereo input and Stereo-Mono switch
  ...run("JS1", "JS1b", "J5.a"),
  ...run("JS1b", "J5Sa", "GJ5a"),
  ...run("J5.b", [140, 560], "JS2", "JS3"),
  ...run("JS2", "J5Sb", "GJ5b"),
  ...run("J5.S", "GJ5"),
  ...run("JGa_1", "SW2", "JM_2"),
  // Tremolo
  ...run("V3.P", "JP3", "JP3b", "C23", [1480, 1390], "VR5.cw"),
  ...run("NP3", "R37", "JP3b"),
  ...run("VR5.ccw", "GVR5"),
  ...run("VR5.w", [1730, 1470], [1730, 330], "JMI_1"),
  ...run("JP3", [600, 1390], [600, 1500], "C19", "JF1", "C20", "JF2", "C21", "JF3", "V3.G"),
  ...run("JF1", "R38", "VR6.w"),
  ...run("VR6.cw", [650, 1650], "SW3", "GSW3"),
  ...run("JF2", "R39", "GR39"),
  ...run("JF3", "R40", "GR40"),
  ...run("V3.K", "JK3", "R41", "GR41"),
  ...run("JK3", [1280, 1560], "C22", "GC22"),
  // Mains and power transformer
  ...run("AC.E", "GAC"),
  ...run("AC.L", "F1", "JFA", "SW1", "T1.P1"),
  ...run("AC.N", "JNA", "T1.P2"),
  ...run("JFA", [2000, 1720], [1940, 1720], [1940, 1770], "SW4.A"),
  ...run("JNA", [1890, 1790], "SW4.B"),
  ...run("SW4.C", "C24", "GC24"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H1", "NHa"),
  ...run("T1.H2", "NHb"),
  // Rectifier and filter string
  ...run("T1.HV1", [2360, 1590], [2360, 1500], "R42", "D1", "D2", "JD", "JF0", "L1", "JFb", "R44", "JFc", "R45", "JFd"),
  ...run("T1.HV2", "R43", "D3", "D4", [2680, 1630], "JD"),
  ...run("JF0", "C25", "GC25"),
  ...run("NF1", "JFb", "C26", "GC26"),
  ...run("NF2", "JFc", "C27", "GC27"),
  ...run("NF3", "JFd", "C28", "GC28"),
];

const schematic: Schematic = {
  title: "Gibson GA-78",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 90, width: 100, text: "Channel 1" },
    { id: "a0b", x: 20, y: 830, width: 100, text: "Channel 2" },
    { id: "a0c", x: 820, y: 1360, width: 100, text: "Tremolo" },
    { id: "a1", x: 2720, y: 1720, width: 600, text: "Heaters (HTR a and HTR b): 6EU7 pins 1 and 2, 6BQ5 pins 4 and 5. Voltages are from the sheet's chart, measured with a VTVM." },
    { id: "a2", x: 2720, y: 1790, width: 600, text: "T1, the rectifier, L1, C25 and C26 sit on a separate power supply chassis, joined to the amp by an 8-pin plug and socket. The plugs are left out here." },
    { id: "a3", x: 2720, y: 1860, width: 600, text: "The sheet numbers only the tubes. The other part numbers and the names Tone and Volume are ours; the supply labels are the sheet's voltages." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-78",
  name: "GA-78",
  maker: "Gibson",
  family: "GA-78",
  code: "GA-78",
  years: "around 1960",
  era: "60s GA series",
  summary:
    "A stereo combo: two complete amps in one, each with two 6EU7 stages, a Tone and a Volume control, a split-load inverter and a cathode-biased pair of 6BQ5s with its own speaker. A stereo input feeds both channels, a Stereo-Mono switch joins them, and phono jacks let a record player in. The tremolo works on channel 1 only.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page factory schematic, a grainy low-resolution scan. Check first: R38 (22K, too smudged to be sure) and R40 (1.3M, could be 1.5M); R39 is smudged here and read as 510K, which Gibson's GA-79 sheet, a cleaner print of the same drawing, shows clearly; R31 (1.5K, could be 1.3K) is read to match channel 1's R12. The lines joining R15 and R16 to the tremolo, and R11 to V6A's cathode resistors, are partly faded. The chart gives V6's grids as 28V against cathodes at 47V: a meter loads the grid, which explains it. The input jacks are read as having separate switch contacts that lead to the Stereo jack, and which of its contacts is the tip isn't clear. The control names Tone and Volume and the years are ours. The sheet has no speaker or transformer details.",
  sources: [{ file: "Amps1/Gibson/GA/GA-78.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 2 × 12W (not on the sheet)",
    preamp: "4 × 6EU7",
    powerTubes: "4 × 6BQ5 (two push-pull pairs, cathode bias)",
    rectifier: "Solid state",
    bias: "cathode",
    controls: "Each channel: Tone, Volume. Tremolo: Depth, Freq. Stereo-Mono, Off-On and Polarity switches",
    speaker: "2 speakers, one per channel (size not on the sheet), external speaker jack on channel 1",
    difficulty: 4,
    buildHours: "30–45",
    approxCost: "$800–1,100",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "6BQ5",
    powerTubeCount: 4,
    board: "tagstrip",
    tremolo: "bias",
    deathCap: true,
    extraSteps: [
      {
        title: "Two output stages",
        body: "Each channel has its own output transformer and speaker. Keep a speaker connected to both whenever the amp is on, even when you use only one channel.",
      },
      {
        title: "Split-load inverters",
        body: "In each channel the 47K plate and cathode loads (R13 and R14, R32 and R33) must match, because the two power tubes get their signals from them. Measure and pair them before fitting.",
      },
    ],
    finalNotes: "The two channels are the same apart from the tremolo, V4 and V5's grid stoppers and the external speaker jack, so you can compare their voltages with each other.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6BQ5",
    tubeCount: 2,
    platePin: "7",
    cathodePin: "3",
    cathodeResistor: 200,
    typicalPlate: "322V",
    typicalCathode: "13V",
  }),
  mods: [
    {
      title: "Remove the polarity switch and cap",
      body: "C24 connects the mains to the chassis. If it fails, it can put mains voltage on your guitar strings. With a grounded cord it does nothing useful: leave it and its switch out.",
      patch: { removeParts: ["C24", "GC24", "SW4"] },
    },
    {
      title: "Fuller lows",
      body: "C6 and C15 (500pF) hold back the lows ahead of the phase inverters. 5000pF (.005) in both gives a fuller sound.",
      patch: {
        changeParts: [
          { id: "C6", set: { value: ".005", role: "Coupling cap to the phase inverter, now large enough to pass the lows." } },
          { id: "C15", set: { value: ".005", role: "Coupling cap to the phase inverter, now large enough to pass the lows." } },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    noval: 8,
    knobs: 6,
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
