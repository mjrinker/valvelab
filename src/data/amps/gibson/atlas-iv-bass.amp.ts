/**
 * Gibson Atlas IV: transcribed from the owner's sheet Amps1/Gibson/Bass/Atlas IV Bass.pdf
 * (schematic, parts list, tube placement chart) and a clearer copy of the same drawing, Amps1/Gibson/Medalist/Atlas Medalist.pdf. Part numbers and tube pins are the sheet's.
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
const flip = { mirror: true }; // with rot 180: upside down
const eu1 = { P: "7", G: "8", K: "9" }; // 6EU7, one half
const eu2 = { P: "6", G: "5", K: "4" }; // 6EU7, other half
const l6 = { P: "3", G1: "5", G2: "4", K: "8" };
const s1 = { poles: 1, throws: 4, link: "s1", throwNames: ["Off", "Standby", "On (A)", "On (B)"] };
const bass = { ...flip, link: "r8" };

const parts: Part[] = [
  /* ---- Inputs and first stage ---- */
  c("jacksw", "J1", 70, -100, 0, "Input 1", "First input jack. With no plug in, its contact grounds the input.", { panel: "" }),
  jn("JJ1", 130, -80),
  gnd("GJ1", 130, -60),
  c("jacksw", "J2", 70, 60, 0, "Input 2", "Second input jack. With no plug in, its contact grounds the input.", { panel: "" }),
  jn("JJ2", 130, 80),
  gnd("GJ2", 130, 100),
  c("resistor", "R1", 220, -100, 0, "100K", "Input 1 mixing resistor."),
  c("resistor", "R3", 220, 60, 0, "100K", "Input 2 mixing resistor."),
  jn("JM", 300, 60),
  jn("JM2", 300, -20),
  c("resistor", "R2", 300, 130, 90, "1M", "V1A grid leak."),
  gnd("GR2", 300, 180),
  c("capacitor", "C2", 370, -20, 0, "50PF", "From V1A's plate back to its grid: takes off the very highest frequencies."),
  c("triode", "V1A", 440, 60, 0, "6EU7", "First stage.", { pinNums: eu1, voltages: { P: "+195V", K: "+1.4V" } }),
  jn("JP1a", 440, -20),
  jn("JK1", 440, 140),
  c("resistor", "R4", 440, 200, 90, "1.5K", "V1A cathode resistor."),
  gnd("GR4", 440, 250),
  c("ecap", "C1", 370, 200, 90, "20", "V1A cathode bypass."),
  gnd("GC1", 370, 250),
  jn("JP1", 530, -60),
  c("resistor", "R5", 530, 10, 90, "100K", "V1A plate load."),
  nl("NR5", 530, 60, 90, "B+3"),
  c("capacitor", "C3", 610, -60, 0, ".047", "Coupling cap to the bass control network."),

  /* ---- Bass control network ---- */
  jn("JT1", 700, -60),
  c("resistor", "R6", 860, -130, 0, "3M", "Across the bass network: lets a little of everything through."),
  c("capacitor", "C4", 780, -60, 0, ".0047", "Bass network: passes the highs."),
  jn("JT2", 860, -60),
  c("capacitor", "C5", 940, -60, 0, ".0047", "Bass network: passes the highs."),
  jn("JT3", 1020, -60),
  c("resistor", "R7", 860, 10, 90, "150K", "Bass network: with R8B, takes some of the highs and mids to ground."),
  c("pot", "R8A", 700, 110, 270, "1M linear", "Bass tone control, first of three sections on one shaft. As its resistance goes down, more lows pass through R9 and R10. One end isn't connected.", { ...bass }),
  c("pot", "R8B", 860, 110, 270, "500K linear", "Bass tone control, middle section.", { ...bass, panel: "" }),
  gnd("GR8B", 810, 140),
  c("pot", "R8C", 1020, 110, 270, "1M linear", "Bass tone control, third section.", { ...bass, panel: "" }),
  c("resistor", "R9", 720, 220, 0, "330K", "Bass network: with R10 and C6, passes only the lows."),
  jn("JC6", 800, 220),
  c("resistor", "R10", 880, 220, 0, "330K", "Bass network: with R9 and C6, passes only the lows."),
  c("capacitor", "C6", 800, 280, 90, ".01", "Bass network: takes the highs and mids in the low-frequency path to ground."),
  gnd("GC6", 800, 320),

  /* ---- Volume and second stage ---- */
  c("pot", "R11", 1190, 60, 90, "500K audio", "Volume control."),
  gnd("GR11", 1190, 110),
  c("triode", "V1B", 1330, 60, 0, "6EU7", "Second stage.", { pinNums: eu2, voltages: { P: "+190V", K: "+1.4V" } }),
  c("resistor", "R12", 1330, 170, 90, "1.5K", "V1B cathode resistor, not bypassed."),
  gnd("GR12", 1330, 220),
  jn("JP2", 1420, -60),
  c("resistor", "R13", 1420, 10, 90, "100K", "V1B plate load."),
  nl("NR13", 1420, 60, 90, "B+3"),
  c("capacitor", "C7", 1500, -60, 0, ".0022", "Coupling cap to the treble control network."),

  /* ---- Treble control ---- */
  jn("JC7", 1580, -60),
  c("capacitor", "C8", 1720, -130, 0, "100PF", "Lets the highest frequencies past the treble control."),
  c("resistor", "R14", 1650, -60, 0, "100K", "Treble network."),
  jn("JR14", 1720, -60),
  c("resistor", "R15", 1790, -60, 0, "100K", "Treble network."),
  jn("JR15", 1860, -60),
  c("capacitor", "C9", 1720, 10, 90, ".022", "Treble network: takes highs to ground through R16."),
  c("pot", "R16", 1720, 90, 0, "50K audio", "Treble control. As its resistance goes up, fewer highs are lost. One end isn't connected.", { mirror: true }),
  gnd("GR16", 1670, 110),

  /* ---- Phase inverter ---- */
  jn("JG2", 1860, 60),
  c("resistor", "R17", 1860, 140, 90, "470K", "V2 grid leak. The value is faint on the sheet."),
  c("triode", "V2", 1970, 60, 0, "6C4", "Phase inverter (cathodyne): equal and opposite signals come off its plate and its cathode.", { pinNums: { P: "1", G: "6", K: "7" }, voltages: { P: "+180V", K: "+105V" } }),
  c("resistor", "R18", 1970, 160, 90, "2.2K", "V2 bias resistor."),
  jn("JK2", 1970, 220),
  c("resistor", "R19", 1970, 290, 90, "56K", "V2 cathode load. The sheet gives +100V at its top."),
  gnd("GR19", 1970, 340),
  jn("JP3", 2060, -60),
  c("resistor", "R20", 2060, 10, 90, "56K", "V2 plate load."),
  nl("NR20", 2060, 60, 90, "B+3"),
  c("capacitor", "C10", 2150, -60, 0, ".022", "Coupling cap to V3A."),
  c("capacitor", "C11", 2150, 340, 0, ".022", "Coupling cap to V3B."),

  /* ---- Driver stage ---- */
  jn("JG3", 2240, -60),
  c("resistor", "R22", 2240, 30, 90, "220K", "V3A grid leak."),
  jn("JGm", 2240, 140),
  gnd("GGm", 2220, 140, 90),
  c("resistor", "R21", 2240, 250, 90, "220K", "V3B grid leak."),
  jn("JG3b", 2240, 340),
  c("resistor", "R23", 2310, 140, 0, "680Ω", "Cathode resistor shared by both halves of V3."),
  jn("JK3", 2380, 140),
  c("triode", "V3A", 2380, -60, 0, "6EU7", "Driver for V4.", { pinNums: eu2, voltages: { P: "+186V", K: "+1.5V" } }),
  c("triode", "V3B", 2380, 340, 180, "6EU7", "Driver for V5.", { ...flip, pinNums: eu1, voltages: { P: "+186V" } }),
  jn("JP4", 2480, -140),
  c("resistor", "R25", 2480, -20, 90, "100K", "V3A plate load."),
  jn("JB2", 2480, 140),
  nl("NB2", 2500, 140, 0, "B+2"),
  c("resistor", "R24", 2480, 300, 90, "100K", "V3B plate load."),
  jn("JP5", 2480, 420),
  c("capacitor", "C12", 2580, -140, 0, ".047", "Coupling cap to V4."),
  c("capacitor", "C13", 2580, 420, 0, ".047", "Coupling cap to V5."),

  /* ---- Power stage ---- */
  jn("JG4", 2680, -140),
  c("resistor", "R27", 2680, -20, 90, "100K", "V4 grid leak, to the bias supply."),
  jn("JBm", 2680, 140),
  nl("NBm", 2660, 140, 180, "BIAS"),
  c("resistor", "R26", 2680, 300, 90, "100K", "V5 grid leak, to the bias supply."),
  jn("JG5", 2680, 420),
  c("resistor", "R28", 2760, -140, 0, "1.5K", "V4 grid stopper."),
  c("resistor", "R29", 2760, 420, 0, "1.5K", "V5 grid stopper."),
  c("pentode", "V4", 2880, -140, 0, "6L6", "One of two push-pull power tubes, fixed bias.", { pinNums: l6, voltages: { P: "+464V", G2: "+466V" } }),
  c("pentode", "V5", 2880, 420, 180, "6L6", "One of two push-pull power tubes, fixed bias.", { ...flip, pinNums: l6, voltages: { P: "+464V", G2: "+466V" } }),
  jn("JK4", 2880, 140),
  gnd("GK4", 2850, 140, 90),
  c("resistor", "R30", 3020, -60, 0, "470Ω", "V4 screen resistor."),
  c("resistor", "R31", 3020, 340, 0, "470Ω", "V5 screen resistor."),
  jn("JS", 3080, 140),
  jn("JB1", 3130, 140),
  nl("NB1", 3130, 110, 270, "B+1"),
  jn("JP6", 3190, -220),
  c("capacitor", "C14", 3290, -220, 0, ".047", "From V4's plate to ground: softens the highs and damps the output transformer."),
  gnd("GC14", 3350, -190),
  jn("JP7", 3190, 500),
  c("capacitor", "C15", 3290, 500, 0, ".047", "From V5's plate to ground."),
  gnd("GC15", 3350, 530),
  c("xfmr", "T2", 3280, 140, 0, "TF-472-O", "Output transformer. The sheet gives no primary impedance or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "16Ω" }] }),
  jn("JSP", 3390, 130),
  jn("JSG", 3430, 150),
  jn("JSS", 3460, 150),
  c("jacksw", "J3", 3550, 130, 0, "Spkr", "Speaker jack. With no plug in, its contact shorts the output, which protects the output transformer.", { ...flip, panel: "" }),
  jn("JSG2", 3430, 290),
  gnd("GSG", 3430, 320),
  c("speaker", "SPK", 3550, 270, 0, "15\" 16Ω", "15-inch speaker, 16 ohm, 40 cycle (Gibson S-0127), in its own cabinet. Its cable plugs into J3."),

  /* ---- Mains ---- */
  c("acin", "AC", 120, 1070, 0, "117V AC", "3-prong AC cord, 50–60 cycles. The plug also has a loose ground clip."),
  gnd("GAC", 110, 1120),
  jn("JN1", 200, 1080),
  jn("JL1", 240, 1060),
  c("fuse", "F2", 320, 960, 0, "3A", "Fuse for the convenience outlet. The sheet doesn't number the fuses."),
  c("block", "X1", 470, 970, 0, "Outlet", "Convenience outlet: mains for another device. It is live even with the amp switched off.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),
  c("fuse", "F1", 320, 1060, 0, "2A SB", "Mains fuse, slow-blow. The sheet doesn't number the fuses, and its text calls for a 3-ampere type 3AG."),
  c("mswitch", "S1A", 460, 1060, 0, "Power", "Power section of the 4-pole, 4-position switch (off, standby, on with either polarity). The sheet draws it in the off position.", { ...s1, panel: "Power" }),
  jn("JH1", 540, 1050),
  jn("JH2", 540, 1070),
  jn("JH3", 540, 1090),
  jn("JH4", 540, 1230),
  jn("JN2", 600, 1150),
  jn("JN3", 930, 1150),
  c("mswitch", "S1B", 700, 1220, 0, "Polarity", "Section of the power switch: connects C18 to one side of the mains or the other in the two on positions.", { ...s1, mirror: true, panel: "" }),
  c("capacitor", "C18", 800, 1220, 0, ".022", "Polarity cap from one side of the mains to the chassis (a \"death cap\"): leave it out of a modern build."),
  gnd("GC18", 850, 1240),
  c("mswitch", "S1C", 700, 1380, 0, "Pilot", "Section of the power switch: picks the pilot light.", { ...s1, panel: "" }),
  c("lamp", "PL1", 840, 1330, 0, "Yellow", "Standby light, a mains-voltage neon lamp with its own resistor. The sheet marks it Y."),
  jn("JL", 770, 1390),
  c("lamp", "PL2", 840, 1390, 0, "Red", "On light, a mains-voltage neon lamp with its own resistor. The sheet marks it R."),
  jn("JLX", 930, 1330),
  c("xfmr", "T1", 1100, 1090, 0, "TF-77P-S", "Power transformer: primary with a grounded shield; HV secondary with a grounded center tap and a tap for the bias supply; heater winding with a grounded center tap. The sheet gives no voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "L", pins: ["SH"], label: "Shield" }, { side: "R", pins: ["HV1", "BT", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GSH", 1020, 1100, 90),
  gnd("GCT", 1170, 1060, 270),
  nl("NHa", 1170, 1110, 0, "HTR a"),
  gnd("GHCT", 1170, 1130, 270),
  nl("NHb", 1170, 1150, 0, "HTR b"),

  /* ---- High voltage ---- */
  c("diode", "D2", 1240, 960, 0, "DI-57", "HV rectifier diode, 1200 PIV, 250 MA."),
  c("diode", "D1", 1240, 1080, 0, "DI-57", "HV rectifier diode, 1200 PIV, 250 MA."),
  jn("JD", 1340, 960),
  jn("JF0", 1400, 960),
  c("ecap", "C19A", 1400, 1020, 90, "20", "First filter (reservoir) cap. The sheet gives +470V here."),
  gnd("GC19A", 1400, 1070),
  c("choke", "L1", 1490, 960, 0, "3 hy", "Filter choke, Gibson TF-3021H."),
  jn("JF1", 1580, 960),
  nl("NF1", 1580, 930, 270, "B+1", "+467V"),
  c("ecap", "C19B", 1580, 1020, 90, "20", "Second filter cap. It feeds the power tubes."),
  gnd("GC19B", 1580, 1070),
  c("resistor", "R32", 1680, 960, 0, "27K", "Dropping resistor to the preamp."),
  jn("JX", 1770, 970),
  c("mswitch", "S1D", 1850, 960, 0, "Standby", "Section of the power switch: in standby it cuts the high voltage to the preamp and inverter tubes. The power tubes keep theirs.", { ...s1, mirror: true, panel: "" }),
  c("capacitor", "C21", 1850, 850, 0, ".022", "Across the standby contacts, to quiet the switch's pop."),
  jn("JY", 1930, 960),
  jn("JF2", 2000, 960),
  nl("NF2", 2000, 930, 270, "B+2", "+318V"),
  c("ecap", "C20A", 2000, 1020, 90, "20", "Filter cap for V3."),
  gnd("GC20A", 2000, 1070),
  c("resistor", "R33", 2100, 960, 0, "10K", "Dropping resistor to V1 and V2."),
  jn("JF3", 2200, 960),
  nl("NF3", 2200, 930, 270, "B+3", "+283V"),
  c("ecap", "C20B", 2200, 1020, 90, "20", "Filter cap for V1 and V2."),
  gnd("GC20B", 2200, 1070),

  /* ---- Bias supply ---- */
  c("diode", "D3", 1400, 1260, 180, "DI-69A", "Bias rectifier diode, 200 PIV, 150 MA."),
  jn("JB8", 1480, 1260),
  c("ecap", "C17", 1480, 1320, 270, "10", "First bias filter cap. The supply is negative, so its + end goes to ground. The sheet gives -68V here."),
  gnd("GC17", 1480, 1370),
  c("resistor", "R35", 1570, 1260, 0, "7.5K", "Bias filter resistor."),
  jn("JB7", 1660, 1260),
  c("ecap", "C16", 1660, 1320, 270, "10", "Second bias filter cap. Its + end goes to ground."),
  gnd("GC16", 1660, 1370),
  jn("JB6", 1750, 1260),
  c("resistor", "R34", 1750, 1320, 90, "22K", "Sets the bias voltage with R35."),
  gnd("GR34", 1750, 1370),
  nl("NB6", 1810, 1260, 0, "BIAS", "-51V"),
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
  // Inputs and first stage
  ...run("J1.SW", [130, -120], "JJ1", "GJ1"),
  ...run("J1.S", "JJ1"),
  ...run("J1.T", "R1", [300, -100], "JM2", "JM", "V1A.G"),
  ...run("J2.SW", [130, 40], "JJ2", "GJ2"),
  ...run("J2.S", "JJ2"),
  ...run("J2.T", "R3", "JM", "R2", "GR2"),
  ...run("JM2", "C2", "JP1a"),
  ...run("V1A.K", "JK1", "R4", "GR4"),
  ...run("JK1", [370, 140], "C1", "GC1"),
  ...run("V1A.P", "JP1a", [440, -60], "JP1", "C3", "JT1", "C4", "JT2", "C5", "JT3", [1190, -60], "R11.cw"),
  ...run("JP1", "R5", "NR5"),
  // Bass control network
  ...run("JT1", [700, -130], "R6", [1020, -130], "JT3"),
  ...run("JT1", "R8A.cw"),
  ...run("R8A.w", [640, 110], [640, 220], "R9", "JC6", "R10", [960, 220], [960, 110], "R8C.w"),
  ...run("JT3", "R8C.cw"),
  ...run("JT2", "R7", "R8B.cw"),
  ...run("R8B.w", [810, 110], "GR8B"),
  ...run("JC6", "C6", "GC6"),
  // Volume and second stage
  ...run("R11.ccw", "GR11"),
  ...run("R11.w", "V1B.G"),
  ...run("V1B.K", "R12", "GR12"),
  ...run("V1B.P", [1330, -60], "JP2", "C7", "JC7", "R14", "JR14", "R15", "JR15", "JG2", "V2.G"),
  ...run("JP2", "R13", "NR13"),
  // Treble control
  ...run("JC7", [1580, -130], "C8", [1860, -130], "JR15"),
  ...run("JR14", "C9", "R16.w"),
  ...run("R16.ccw", [1670, 90], "GR16"),
  // Phase inverter
  ...run("JG2", "R17", [1860, 220], "JK2"),
  ...run("V2.K", "R18", "JK2", "R19", "GR19"),
  ...run("V2.P", [1970, -60], "JP3", "C10", "JG3", "V3A.G"),
  ...run("JP3", "R20", "NR20"),
  ...run("JK2", [2060, 220], [2060, 340], "C11", "JG3b", "V3B.G"),
  // Driver stage
  ...run("JG3", "R22", "JGm", "R21", "JG3b"),
  ...run("JGm", "GGm"),
  ...run("JGm", "R23", "JK3"),
  ...run("V3A.K", "JK3", "V3B.K"),
  ...run("V3A.P", [2380, -140], "JP4", "C12", "JG4", "R28", "V4.G1"),
  ...run("V3B.P", [2380, 420], "JP5", "C13", "JG5", "R29", "V5.G1"),
  ...run("JP4", "R25", "JB2", "R24", "JP5"),
  ...run("JB2", "NB2"),
  // Power stage
  ...run("JG4", "R27", "JBm", "R26", "JG5"),
  ...run("NBm", "JBm"),
  ...run("V4.K", "JK4", "V5.K"),
  ...run("JK4", "GK4"),
  ...run("V4.G2", [2960, -150], [2960, -60], "R30", [3080, -60], "JS"),
  ...run("V5.G2", [2960, 430], [2960, 340], "R31", [3080, 340], "JS"),
  ...run("JS", "JB1", "T2.CT"),
  ...run("NB1", "JB1"),
  ...run("V4.P", [2880, -220], "JP6", "C14", [3350, -220], "GC14"),
  ...run("V5.P", [2880, 500], "JP7", "C15", [3350, 500], "GC15"),
  ...run("JP6", [3190, 120], "T2.P1"),
  ...run("JP7", [3190, 160], "T2.P2"),
  ...run("T2.S1", "JSP", "J3.T"),
  ...run("T2.S2", "JSG", "JSS", "J3.S"),
  ...run("J3.SW", [3460, 110], "JSS"),
  ...run("JSP", [3390, 250], "SPK.+"),
  ...run("JSG", "JSG2", "SPK.-"),
  ...run("JSG2", "GSG"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "JL1", "F1", "S1A.A"),
  ...run("JL1", [240, 960], "F2", "X1.a"),
  ...run("JN1", [200, 1010], [380, 1010], [380, 980], "X1.b"),
  ...run("AC.N", "JN1", [200, 1150], "JN2", "JN3", [980, 1150], [980, 1070], "T1.P2"),
  ...run("S1A.A2", "JH1", "JH2", "JH3", "JH4", "S1B.A3"),
  ...run("S1A.A3", "JH2"),
  ...run("S1A.A4", "JH3"),
  ...run("JH1", "T1.P1"),
  ...run("JN2", [600, 1250], "S1B.A4"),
  ...run("S1B.A", "C18", [850, 1220], "GC18"),
  ...run("JH4", [540, 1380], "S1C.A"),
  ...run("S1C.A2", [750, 1370], [750, 1330], "PL1", "JLX", "JN3"),
  ...run("S1C.A3", "JL", "PL2", [930, 1390], "JLX"),
  ...run("S1C.A4", [770, 1410], "JL"),
  ...run("T1.SH", "GSH"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H2", "NHb"),
  // High voltage
  ...run("T1.HV1", [1180, 1020], [1180, 960], "D2", "JD", "JF0", "L1", "JF1", "R32", [1750, 960], [1750, 970], "JX", "S1D.A3"),
  ...run("T1.HV2", "D1", [1340, 1080], "JD"),
  ...run("JX", [1770, 990], "S1D.A4"),
  ...run("JX", [1770, 850], "C21", [1930, 850], "JY"),
  ...run("S1D.A", "JY", "JF2", "R33", "JF3"),
  ...run("JF0", "C19A", "GC19A"),
  ...run("NF1", "JF1", "C19B", "GC19B"),
  ...run("NF2", "JF2", "C20A", "GC20A"),
  ...run("NF3", "JF3", "C20B", "GC20B"),
  // Bias supply
  ...run("T1.BT", [1300, 1040], [1300, 1260], "~D3", "JB8", "R35", "JB7", "JB6", "NB6"),
  ...run("JB8", "~C17", "GC17"),
  ...run("JB7", "~C16", "GC16"),
  ...run("JB6", "R34", "GR34"),
];

const schematic: Schematic = {
  title: "Gibson Atlas IV",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 2440, y: 900, width: 700, text: "DC voltages to chassis with a V.T.V.M. Capacitors in MFD except where noted." },
    { id: "a1", x: 2440, y: 970, width: 700, text: "Heaters (HTR a and HTR b): 6EU7 pins 1 and 2; 6C4 pins 3 and 4; 6L6 pins 2 and 7. Those pin numbers aren't on the sheet." },
    { id: "a2", x: 2440, y: 1060, width: 700, text: "The switch S1 is drawn in the off position. Its position names, the supply labels and the numbers of the fuses, outlet, lamps and speaker are ours; every other part number is the sheet's." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-atlas-iv-bass",
  name: "Atlas IV Bass / Atlas Medalist",
  maker: "Gibson",
  family: "Atlas",
  code: "Atlas IV",
  years: "1960s",
  era: "60s Atlas series",
  summary:
    "A piggyback bass head with its own 15-inch speaker cabinet. Two inputs share one channel with Volume, Bass and Treble controls. The Bass control is a triple pot in a T-shaped filter. A 6C4 splits the phase, a 6EU7 drives it on, and a pair of fixed-bias 6L6s makes the power from a solid-state rectifier.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page Gibson owner's sheet titled \"Atlas IV\", with a parts list and a tube placement chart; it has no date, and the 1960s are our guess from its tubes. The scan is small and some digits are broken. A larger scan titled \"Atlas Medalist\" is the same drawing with the same values and a new title, so it is a second source here and not an amp of its own. It corrected R9 and R10, which were first read as 390K and are 330K, and confirmed V2 as a 6C4. Check first: R17 (470K); R2 (1M) and R6 (3M); R7 (150K); and the positions of the switch S1. The drawing marks the mains fuse 2A SB and the outlet's fuse 3A, while the text below says the amp's fuse is a type 3AG of three amperes. The electrolytics' polarity isn't marked. The speaker is drawn in its own cabinet with a cable, and is shown connected here. Which end of each tone pot is clockwise is our choice. The sheet gives no output power.",
  sources: [
    { file: "Amps1/Gibson/Bass/Atlas IV Bass.pdf", pages: "1", contains: ["schematic", "voltages", "parts-list"] },
    { file: "Amps1/Gibson/Medalist/Atlas Medalist.pdf", pages: "1", contains: ["schematic", "voltages", "parts-list"] },
  ],
  specs: {
    power: "≈ 50W (not on the sheet)",
    preamp: "2 × 6EU7, 6C4 (inverter)",
    powerTubes: "2 × 6L6 (push-pull, fixed bias)",
    rectifier: "Solid state",
    bias: "fixed",
    controls: "Volume, Bass, Treble, Off-Standby-On switch with two polarities",
    speaker: "1 × 15\", 16Ω, in a separate cabinet",
    difficulty: 3,
    buildHours: "20–30",
    approxCost: "$500–900",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 2,
    board: "tagstrip",
    standby: true,
    deathCap: true,
    extraSteps: [
      {
        title: "Standby and the convenience outlet",
        body: "Standby cuts the high voltage to V1, V2 and V3 only. The power tubes' plates and screens stay at full voltage, and the convenience outlet is live even with the amp off.",
        warning: "Unplug the amp and drain the filter caps before you work on it: neither Off nor Standby makes the whole chassis safe.",
      },
      {
        title: "Bias filter caps",
        body: "The bias supply is negative, so the + leads of C16 and C17 go to ground.",
        warning: "An electrolytic fitted backwards can burst.",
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
    typicalPlate: "464V",
    typicalGridBias: "-51V",
  }),
  mods: [
    {
      title: "Adjustable bias",
      body: "Put a 25K linear pot, wired as a variable resistor, in series with a 10K resistor in place of R34. That lets you set the 6L6s' idle current. Start with the pot at its highest resistance, which gives the most negative bias.",
      patch: {
        removeParts: ["R34", "GR34"],
        addParts: [
          { id: "mod-R1", kind: "resistor", x: 1750, y: 1320, rot: 90, ref: "R36", value: "10K", role: "Keeps the bias from going too low." },
          { id: "mod-VR1", kind: "pot", x: 1750, y: 1410, rot: 90, ref: "VR1", value: "25K linear", role: "Bias adjustment, inside the chassis." },
          { id: "mod-G1", kind: "ground", x: 1750, y: 1470, rot: 0 },
          { id: "mod-J1", kind: "junction", x: 1750, y: 1450, rot: 0 },
        ],
        addWires: [
          { id: "mod-w1", a: "JB6.j", b: "mod-R1.1" },
          { id: "mod-w2", a: "mod-R1.2", b: "mod-VR1.cw" },
          { id: "mod-w3", a: "mod-VR1.ccw", b: "mod-J1.j" },
          { id: "mod-w4", a: "mod-J1.j", b: "mod-G1.g" },
          { id: "mod-w5", a: "mod-VR1.w", b: "mod-J1.j", via: [[1790, 1410], [1790, 1450]] },
        ],
      },
    },
    {
      title: "Remove the polarity cap",
      body: "With a grounded 3-prong cord, C18 does nothing useful, and if it shorts it puts mains voltage on the chassis. Take it out.",
      patch: { removeParts: ["C18", "GC18"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 2,
    noval: 2,
    mini7: 1,
    knobs: 3,
    capCan: true,
    extra: [
      { item: "Input jacks, switched", qty: 2 },
      { item: "Speaker jack, switched", qty: 1 },
      { item: "4-pole, 4-position power switch", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
