/**
 * Gibson GA-85: transcribed from the one-page factory schematic Amps1/Gibson/GA/GA-85.pdf.
 * The sheet numbers the tubes and input jacks; every other reference designator is ours.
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
const seq = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);
const aPins = { P: "1", G: "2", K: "3" };
const bPins = { P: "6", G: "7", K: "8" };

interface Channel {
  n: number;
  y: number;
  /** Input 220K ×2, leak, cathode, plate, tone ×2, mixing */
  r: number[];
  /** Cathode, coupling, tone ×2 */
  k: number[];
  h: "A" | "B";
  pins: Record<string, string>;
}
const ch1: Channel = { n: 1, y: 300, r: seq(1, 8), k: seq(1, 4), h: "A", pins: aPins };
const ch2: Channel = { n: 2, y: 900, r: seq(9, 8), k: seq(7, 4), h: "B", pins: bPins };

const channel = ({ n, y, r, k, h, pins }: Channel): Part[] => {
  const ch = `channel ${n}`;
  const id = (s: string) => `${s}_${n}`;
  const [ja, jb] = [`J${2 * n - 1}`, `J${2 * n}`];
  return [
    c("jacksw", ja, 70, y, 0, "In 1", `First input, ${ch}. With no plug in, the jack grounds it.`, { panel: "" }),
    gnd(id("GJs"), 130, y - 20, 270),
    gnd(id("GJa"), 100, y + 50),
    c("jack", jb, 70, y + 150, 0, "In 2", `Second input, ${ch}.`, { panel: "" }),
    gnd(id("GJb"), 100, y + 200),
    jn(id("JI"), 190, y),
    c("resistor", `R${r[0]}`, 300, y, 0, "220K", "Input 1 mixing resistor. Shorted out by the switch on the other jack when that jack is empty."),
    c("switch", `${jb}S`, 300, y + 80, 0, `On ${jb}`, `Separate (insulated) switch contact on ${jb}: closed with no plug, open with one.`, { panel: "" }),
    c("resistor", `R${r[1]}`, 300, y + 150, 0, "220K", "Input 2 mixing resistor."),
    jn(id("JG"), 400, y),
    jn(id("JGb"), 400, y + 80),
    jn(id("JGc"), 400, y + 150),
    c("resistor", `R${r[2]}`, 400, y + 200, 90, "2.2M", "Grid leak."),
    gnd(id("GR2"), 400, y + 250),
    c("triode", `V1${h}`, 500, y, 0, "12AX7", `Input stage, ${ch}.`, { pinNums: pins, voltages: { P: "150V", K: "1.28V" } }),
    jn(id("JK"), 500, y + 60),
    c("resistor", `R${r[3]}`, 500, y + 110, 90, "3.3K", "V1 cathode resistor."),
    gnd(id("GR3"), 500, y + 160),
    c("ecap", `C${k[0]}`, 580, y + 110, 90, "20", "V1 cathode bypass."),
    gnd(id("GC0"), 580, y + 160),
    jn(id("JP"), 580, y - 70),
    c("resistor", `R${r[4]}`, 580, y - 120, 90, "470K", "V1 plate load."),
    nl(id("NP"), 580, y - 160, 270, "B+4"),
    c("capacitor", `C${k[1]}`, 650, y - 70, 0, ".05", "Coupling cap from V1."),
    jn(id("JN"), 720, y - 70),
    c("capacitor", `C${k[2]}`, 900, y - 70, 0, "330pF", n === 1 ? "Tone network: passes the highs to the treble control." : "Tone network: passes the highs."),
    c("resistor", `R${r[5]}`, 770, y, 0, "150K", "Tone network."),
    jn(id("JX"), 820, y),
    c("pot", `VR${n === 1 ? 2 : 4}`, 880, y, 180, "1.8M", `Bass control, ${ch} (the sheet doesn't name it). The sheet draws it and the 200K beside it as one control with a fixed tap, 2M in all.`, { panel: "Bass" }),
    jn(id("JT"), 940, y),
    c("capacitor", `C${k[3]}`, 940, y + 60, 90, ".01", "Tone network: takes the highs and mids to ground, leaving the lows."),
    gnd(id("GT"), 940, y + 110),
    c("resistor", `R${r[6]}`, 1000, y, 0, "200K", "The short end of the tapped bass control, drawn here as a resistor. On the real control the wiper can travel over this part too."),
    jn(id("JO"), 1060, y),
    c("pot", `VR${n === 1 ? 3 : 5}`, 1190, y + 60, 270, "2M linear", `Volume control, ${ch} (the sheet doesn't name it). The signal goes in at its wiper.`, { ...flip, panel: "Volume" }),
    gnd(id("GV"), 1190, y + 110),
    c("resistor", `R${r[7]}`, 1260, y, 0, "100K", "Mixes the two channels."),
  ];
};

const M = 430; // middle row of the power stage
const parts: Part[] = [
  ...channel(ch1),
  ...channel(ch2),
  c("pot", "VR1", 1060, 230, 180, "2M linear", "Treble control, channel 1 (the sheet doesn't name it): one way it lets the highs through, the other way it takes them to ground. Channel 2 has none.", { ...flip, panel: "Treble" }),
  c("capacitor", "C5", 1140, 230, 0, ".005", "Tone network: takes the highs to ground."),
  gnd("GC5", 1180, 230, 270),
  c("capacitor", "C6", 1120, 300, 0, "500pF", "Bright cap: keeps the highs when the volume is turned down."),
  jn("JVT", 1190, 300),

  /* ---- Second stage and monitor jack ---- */
  jn("JMX", 1340, 300),
  c("triode", "V2A", 1440, 300, 0, "12AX7", "Second stage, for both channels.", { pinNums: aPins, voltages: { P: "138V", K: "1.3V" } }),
  jn("JK2", 1440, 360),
  c("resistor", "R17", 1440, 410, 90, "3.3K", "V2A cathode resistor."),
  gnd("GR17", 1440, 460),
  c("ecap", "C11", 1520, 410, 90, "20", "V2A cathode bypass."),
  gnd("GC11", 1520, 460),
  jn("JP2", 1530, 230),
  c("resistor", "R18", 1530, 180, 90, "470K", "V2A plate load."),
  nl("NR18", 1530, 140, 270, "B+3"),
  jn("JP2b", 1610, 230),
  c("capacitor", "C12", 1610, 170, 90, ".047", "Coupling cap to the monitor jack."),
  c("resistor", "R19", 1680, 110, 0, "220K", "Keeps whatever is plugged into the monitor jack from loading V2A."),
  c("jack", "J5", 1790, 110, 0, "Monitor", "Monitor jack: takes the preamp's signal to another amp or a recorder.", { ...flip, panel: "" }),
  gnd("GJ5", 1750, 150),
  c("capacitor", "C13", 1680, 230, 0, ".01", "Coupling cap to the phase inverter."),

  /* ---- Phase inverter ---- */
  jn("JG2", 1780, 300),
  c("resistor", "R20", 1780, 370, 90, "470K", "V2B grid leak, returned to the top of the 51K cathode load."),
  c("triode", "V2B", 1880, 300, 0, "12AX7", "Phase inverter (split load, or cathodyne): equal and opposite signals from its plate and cathode.", { pinNums: bPins, voltages: { P: "265V", G: "67V", K: "69V" } }),
  jn("JK2B", 1880, 350),
  c("resistor", "R21", 1880, 400, 90, "1K", "V2B bias resistor."),
  c("ecap", "C14", 1960, 400, 90, "20", "V2B bias bypass."),
  jn("JTL", 1880, 450),
  jn("JTL2", 1960, 450),
  c("resistor", "R22", 1880, 510, 90, "51K", "V2B cathode load, equal to the plate load."),
  gnd("GR22", 1880, 560),
  jn("JP2c", 1970, 230),
  c("resistor", "R23", 1970, 180, 90, "51K", "V2B plate load."),
  nl("NR23", 1970, 140, 270, "B+3"),
  c("capacitor", "C15", 2100, 230, 0, ".047", "Coupling cap to V3."),
  c("capacitor", "C16", 2100, 630, 0, ".047", "Coupling cap to V4."),

  /* ---- Power stage ---- */
  jn("JX", 2200, 230),
  jn("JY", 2200, 630),
  c("resistor", "R24", 2200, 330, 90, "220K", "V3 grid leak."),
  jn("JMI", 2200, M),
  gnd("GMI", 2170, M, 90),
  c("resistor", "R25", 2200, 530, 90, "220K", "V4 grid leak."),
  jn("JSa", 2290, 630),
  jn("JSb", 2400, 230),
  jn("JSc", 2400, M - 20),
  c("mswitch", "SW1b", 2340, M, 0, "Off-Stdby-On", "Second section of the mains switch: in Off and Standby it joins the power tubes' grids, which cancels the signal.", { ref: "SW1b", link: "sw1", poles: 1, throws: 3, throwNames: ["Off", "Stdby", "On"], panel: "" }),
  c("pentode", "V3", 2640, 230, 0, "5881", "One of two push-pull power tubes, cathode biased.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "405V", G2: "350V", K: "22.5V" } }),
  c("pentode", "V4", 2640, 630, 180, "5881", "One of two push-pull power tubes, cathode biased.", { ...flip, pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "406V", G2: "350V", K: "22.5V" } }),
  jn("JK3", 2640, M),
  jn("JK3b", 2580, M),
  c("resistor", "R26", 2580, M + 50, 90, "2.7K", "Power tube cathode resistor. It carries only a little of their current: most of it flows through the heaters of V1 and V2."),
  gnd("GR26", 2580, M + 100),
  jn("JK3c", 2500, M),
  c("ecap", "C17", 2500, M + 50, 90, "50", "Power tube cathode bypass."),
  gnd("GC17", 2500, M + 100),
  c("block", "H2", 2330, 760, 0, "heater", "V2's heater, in series with V1's. The power tubes' cathode current heats them with DC, which keeps hum out.", { ref: "V2", blockPins: [{ name: "4", side: "L" }, { name: "5", side: "R" }] }),
  c("block", "H1", 2170, 760, 0, "heater", "V1's heater, in series with V2's.", { ref: "V1", blockPins: [{ name: "4", side: "L" }, { name: "5", side: "R" }] }),
  gnd("GH1", 2080, 790),
  jn("JSC", 2750, M),
  nl("NB2", 2800, M, 0, "B+2"),
  nl("NB1", 2920, M, 180, "B+1"),
  c("xfmr", "T2", 3010, M, 0, "Output", "Output transformer. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "8Ω" }] }),
  c("speaker", "SPK1", 3180, M + 10, 0, "8Ω", "The sheet gives no size."),
  jn("JSG", 3090, M + 30),
  gnd("GSG", 3090, M + 60),

  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 1380, 1510, 0, "AC mains", "The sheet shows a 2-wire cord and no voltage. Fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 1370, 1560),
  jn("JL", 1450, 1500),
  c("mswitch", "SW1a", 1550, 1500, 0, "Off-Stdby-On", "Mains switch. Its second section, by the power tubes, mutes the amp in Standby.", { ...flip, ref: "SW1a", link: "sw1", poles: 1, throws: 3, throwNames: ["Off", "Stdby", "On"], panel: "" }),
  c("fuse", "F1", 1550, 1570, 0, "Fuse", "Mains fuse, drawn without a value."),
  c("xfmr", "T1", 1850, 1510, 0, "Power", "Power transformer, with a grounded shield: primary; 5V winding for the rectifier and V5; HV secondary with a grounded center tap; 6.3V winding with a grounded center tap. The sheet gives no part number, voltages or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["R1", "R2"], label: "5V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" }] }),
  gnd("GCT", 1910, 1450, 270),
  gnd("GHCT", 1910, 1570, 270),
  jn("JLa", 2020, 1540),
  jn("JLb", 2020, 1600),
  c("lamp", "LP1", 2020, 1570, 90, "Pilot", "Pilot lamp."),
  nl("NHa", 2100, 1540, 0, "HTR a"),
  nl("NHb", 2100, 1600, 0, "HTR b"),

  /* ---- Rectifier, filters and screen regulator ---- */
  c("rectifier", "V6", 2110, 1380, 0, "5V4G", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" }, voltages: { F2: "420V" } }),
  jn("JRC", 2120, 1460),
  jn("JF0", 2220, 1460),
  c("ecap", "C18", 2220, 1520, 90, "20", "First filter (reservoir) cap."),
  gnd("GC18", 2220, 1570),
  c("choke", "L1", 2310, 1460, 0, "3H", "Filter choke."),
  jn("JF1", 2400, 1460),
  nl("NF1", 2400, 1430, 270, "B+1", "418V"),
  c("ecap", "C19", 2400, 1520, 90, "20", "Filter cap for the output transformer's center tap."),
  gnd("GC19", 2400, 1570),
  jn("JDV", 2480, 1460),
  c("resistor", "R27", 2480, 1500, 90, "22K", "With R28, sets V5's grid voltage."),
  jn("JDG", 2480, 1540),
  c("resistor", "R28", 2480, 1590, 90, "100K", "With R27, sets V5's grid voltage."),
  gnd("GR28", 2480, 1640),
  c("pentode", "V5", 2580, 1540, 0, "5V6", "Voltage regulator: a cathode follower that holds the screen supply steady at about 350V. The 5V6 is a 6V6 with a 5V heater, so it shares the rectifier's heater winding.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { G1: "345V", K: "350V" } }),
  jn("JP5", 2580, 1460),
  jn("JF2", 2700, 1620),
  nl("NF2", 2700, 1590, 270, "B+2", "350V"),
  c("ecap", "C20", 2700, 1680, 90, "10", "Filter cap for the power tubes' screens."),
  gnd("GC20", 2700, 1730),
  c("resistor", "R29", 2790, 1620, 0, "4.7K", "Dropping resistor from 350V to 330V."),
  jn("JF3", 2880, 1620),
  nl("NF3", 2880, 1590, 270, "B+3", "330V"),
  c("ecap", "C21", 2880, 1680, 90, "20", "Filter cap for V2."),
  gnd("GC21", 2880, 1730),
  c("resistor", "R30", 2970, 1620, 0, "4.7K", "Dropping resistor from 330V to 325V."),
  jn("JF4", 3060, 1620),
  nl("NF4", 3060, 1590, 270, "B+4", "325V"),
  c("ecap", "C22", 3060, 1680, 90, "10", "Filter cap for V1."),
  gnd("GC22", 3060, 1730),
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

const channelWires = ({ n, y, r, k, h }: Channel): Wire[] => {
  const id = (s: string) => `${s}_${n}`;
  const [ja, jb] = [`J${2 * n - 1}`, `J${2 * n}`];
  const [ba, vo] = n === 1 ? ["VR2", "VR3"] : ["VR4", "VR5"];
  return [
    ...run(`${ja}.T`, id("JI"), `R${r[0]}`, id("JG"), `V1${h}.G`),
    ...run(`${ja}.SW`, id("GJs")),
    ...run(`${ja}.S`, id("GJa")),
    ...run(`${jb}.S`, id("GJb")),
    ...run(id("JI"), [190, y + 80], `${jb}S`, id("JGb"), id("JG")),
    ...run(`${jb}.T`, `R${r[1]}`, id("JGc"), id("JGb")),
    ...run(id("JGc"), `R${r[2]}`, id("GR2")),
    ...run(`V1${h}.K`, id("JK"), `R${r[3]}`, id("GR3")),
    ...run(id("JK"), [580, y + 60], `C${k[0]}`, id("GC0")),
    ...run(`V1${h}.P`, [500, y - 70], id("JP"), `C${k[1]}`, id("JN"), `C${k[2]}`),
    ...run(id("NP"), `R${r[4]}`, id("JP")),
    ...run(id("JN"), [720, y], `R${r[5]}`, id("JX"), `${ba}.ccw`),
    ...run(`${ba}.w`, [880, y + 40], [820, y + 40], id("JX")),
    ...run(`${ba}.cw`, id("JT"), `R${r[6]}`, id("JO")),
    ...run(id("JT"), `C${k[3]}`, id("GT")),
    ...run(id("JO"), [1060, y + 60], `${vo}.w`),
    ...run(`${vo}.ccw`, id("GV")),
  ];
};

const wires: Wire[] = [
  ...channelWires(ch1),
  ...channelWires(ch2),
  ...run("C3.2", "VR1.cw"),
  ...run("VR1.ccw", "C5", "GC5"),
  ...run("VR1.w", "JO_1", "C6", "JVT", "R8", "JMX", "V2A.G"),
  ...run("JVT", "VR3.cw"),
  ...run("C9.2", [1060, 830], "JO_2"),
  ...run("VR5.cw", [1190, 900], "R16", [1340, 900], "JMX"),
  // Second stage and monitor jack
  ...run("V2A.K", "JK2", "R17", "GR17"),
  ...run("JK2", [1520, 360], "C11", "GC11"),
  ...run("V2A.P", [1440, 230], "JP2", "JP2b", "C13", [1740, 230], [1740, 300], "JG2", "V2B.G"),
  ...run("NR18", "R18", "JP2"),
  ...run("JP2b", "~C12", [1610, 110], "R19", "J5.T"),
  ...run("J5.S", [1750, 130], "GJ5"),
  // Phase inverter
  ...run("JG2", "R20", [1780, 450], "JTL"),
  ...run("V2B.K", "JK2B", "R21", "JTL", "R22", "GR22"),
  ...run("JK2B", [1960, 350], "C14", "JTL2"),
  ...run("V2B.P", [1880, 230], "JP2c", "C15", "JX", "JSb", "V3.G1"),
  ...run("NR23", "R23", "JP2c"),
  ...run("JTL", "JTL2", [2020, 450], [2020, 630], "C16", "JY", "JSa", "V4.G1"),
  // Power stage
  ...run("JX", "R24", "JMI", "R25", "JY"),
  ...run("JMI", "GMI"),
  ...run("JSa", [2290, M], "SW1b.A"),
  ...run("SW1b.A1", "JSc", "JSb"),
  ...run("SW1b.A2", [2400, M], "JSc"),
  ...run("V3.K", "JK3", "V4.K"),
  ...run("JK3", "JK3b", "JK3c"),
  ...run("JK3b", "R26", "GR26"),
  ...run("JK3c", "C17", "GC17"),
  ...run("JK3c", [2450, M], [2450, 760], "H2.5"),
  ...run("H2.4", "H1.5"),
  ...run("H1.4", [2080, 760], "GH1"),
  ...run("V3.G2", [2750, 220], "JSC", "NB2"),
  ...run("V4.G2", [2750, 640], "JSC"),
  ...run("NB1", "T2.CT"),
  ...run("V3.P", [2640, 170], [2940, 170], [2940, M - 20], "T2.P1"),
  ...run("V4.P", [2640, 690], [2940, 690], [2940, M + 20], "T2.P2"),
  ...run("T2.S1", "SPK1.+"),
  ...run("T2.S2", [3090, M + 10], "JSG", "GSG"),
  ...run("JSG", "SPK1.-"),
  // Mains and power transformer
  ...run("AC.E", "GAC"),
  ...run("AC.L", "JL", "SW1a.A2"),
  ...run("JL", [1450, 1520], "SW1a.A3"),
  ...run("SW1a.A", "T1.P1"),
  ...run("AC.N", [1420, 1520], [1420, 1570], "F1", [1720, 1570], [1720, 1520], "T1.P2"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H1", [1970, 1550], [1970, 1540], "JLa", "NHa"),
  ...run("T1.H2", [1970, 1590], [1970, 1600], "JLb", "NHb"),
  ...run("JLa", "LP1", "JLb"),
  ...run("T1.HV1", [1950, 1430], [1950, 1280], [2130, 1280], "V6.P2"),
  ...run("T1.HV2", [1980, 1470], [1980, 1300], [2090, 1300], "V6.P1"),
  ...run("T1.R1", [2100, 1500], "V6.F1"),
  ...run("T1.R2", [2120, 1520], "JRC", "V6.F2"),
  // Filters and screen regulator
  ...run("JRC", "JF0", "L1", "JF1", "JDV", "JP5", [2640, 1460], [2640, 1530], "V5.G2"),
  ...run("JF0", "C18", "GC18"),
  ...run("NF1", "JF1", "C19", "GC19"),
  ...run("JDV", "R27", "JDG", "R28", "GR28"),
  ...run("JDG", "V5.G1"),
  ...run("V5.P", "JP5"),
  ...run("V5.K", [2580, 1620], "JF2", "R29", "JF3", "R30", "JF4"),
  ...run("NF2", "JF2", "C20", "GC20"),
  ...run("NF3", "JF3", "C21", "GC21"),
  ...run("NF4", "JF4", "C22", "GC22"),
];

const schematic: Schematic = {
  title: "Gibson GA-85",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 200, width: 100, text: "Channel I" },
    { id: "a0b", x: 20, y: 800, width: 100, text: "Channel II" },
    { id: "a0c", x: 2620, y: 1400, width: 160, text: "Screen supply regulator" },
    { id: "a1", x: 200, y: 1440, width: 700, text: "Heaters: V3 and V4 (5881) from HTR a and HTR b. V5 (5V6) shares the 5V winding with the rectifier V6. V1 and V2 (12AX7, pins 4 and 5) are in series with the power tubes' cathodes, drawn beside the power stage." },
    { id: "a2", x: 200, y: 1530, width: 700, text: "Each bass control (VR2, VR4) and the 200K beside it are one 2M control with a fixed tap at the .01 cap." },
    { id: "a3", x: 200, y: 1590, width: 700, text: "The sheet numbers the tubes and the input jacks. The other part numbers, the tone and volume names, the supply labels and the tube pin numbers (apart from V1 and V2's heaters) are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-85",
  name: "GA-85",
  maker: "Gibson",
  family: "GA-85",
  code: "GA-85",
  years: "around 1957-58",
  era: "50s GA series",
  summary:
    "A two-channel amp with a pair of 5881s and two unusual ideas. A 5V6 works as a voltage regulator for the power tubes' screens and the preamp, and the power tubes' cathode current heats the two preamp tubes with DC to keep hum out. Channel 1 has treble, bass and volume, channel 2 bass and volume, and a monitor jack takes the preamp signal to another amp.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page factory schematic. Most values are clear. Check first: the 20 on C21 and the 10s on C20 and C22 (small figures), and V3's screen voltage (smudged, read as 350V like V4's). The sheet marks each bass control 1.8M and 200K on either side of a fixed tap with the .01 cap; it is entered as a 1.8M pot and a 200K resistor, because there is no tapped pot symbol. The three-position Off-Stdby-On switch has two sections; the second is read as joining the power tubes' grids in Off and Standby. The fuse is drawn without a value. The sheet doesn't name the tone and volume controls, and gives no tube pin numbers other than V1 and V2's heater pins: those names, the standard pin numbers and the years are ours.",
  sources: [{ file: "Amps1/Gibson/GA/GA-85.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 30W (not on the sheet)",
    preamp: "2 × 12AX7, 5V6 (voltage regulator)",
    powerTubes: "2 × 5881 (push-pull, cathode bias)",
    rectifier: "5V4G",
    bias: "cathode",
    controls: "Channel 1: Treble, Bass, Volume. Channel 2: Bass, Volume. Off-Stdby-On switch",
    speaker: "8Ω (size not on the sheet)",
    difficulty: 4,
    buildHours: "30–45",
    approxCost: "$700–1,000",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5V4G",
    bias: "cathode",
    powerTube: "5881",
    powerTubeCount: 2,
    board: "tagstrip",
    extraSteps: [
      {
        title: "Heaters in the cathode circuit",
        body: "V1 and V2's heaters are in series between the power tubes' cathodes and ground. The amp only works with V1, V2, V3 and V4 all in their sockets, and V1 and V2 warm up after the power tubes do. If either one is missing, the power tubes' cathode voltage climbs and C17 can fail, so never switch on without them.",
      },
      {
        title: "Regulator heater",
        body: "V5's heater shares the rectifier's 5V winding, which sits at the full B+ voltage. Use wire rated 600V for it and keep it away from the chassis and the 6.3V wiring. A 6V6 is not a direct swap: its heater needs 6.3V.",
      },
    ],
  }),
  biasing: {
    ...standardBiasing({
    method: "cathode",
    tube: "5881",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    sharedCathodeResistor: true,
    typicalPlate: "405V",
    typicalCathode: "22.5V",
    }),
    steps: [
      "Warm the amp up for a few minutes with the speaker connected and the volume down. V1 and V2 must be in their sockets.",
      "Measure DC volts from the 5881 cathodes (pin 8) to ground. Typical: 22.5V.",
      "Measure DC volts from each 5881 plate (pin 3) to ground. Typical: 405V.",
      "Don't work out the current from the 2.7K cathode resistor: most of it flows through the heaters of V1 and V2. Measure each tube's current with a bias probe, or from the DC voltage across each half of the output transformer's primary divided by that half's resistance.",
      "Plate dissipation ≈ (plate voltage − cathode voltage) × plate current. Check it with the calculator below.",
      "V1 and V2's heaters need about 150mA between them, so the pair of 5881s has to draw close to that.",
    ],
  },
  mods: [
    {
      title: "Bright cap for channel 2",
      body: "Channel 1 has a 500pF cap across its volume control to keep the highs when it is turned down. The same cap on channel 2's volume control brightens it at low settings.",
      patch: {
        addParts: [{ id: "mod-C6b", kind: "capacitor", x: 1120, y: 900, rot: 0, ref: "C6b", value: "500pF", role: "Bright cap for channel 2." }, { id: "mod-JVT2", kind: "junction", x: 1190, y: 900, rot: 0 }],
        removeWires: [{ a: "VR5.cw", b: "R16.1" }],
        addWires: [
          { id: "mod-w1", a: "JO_2.j", b: "mod-C6b.1" },
          { id: "mod-w2", a: "mod-C6b.2", b: "mod-JVT2.j" },
          { id: "mod-w3", a: "mod-JVT2.j", b: "R16.1" },
          { id: "mod-w4", a: "mod-JVT2.j", b: "VR5.cw" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    noval: 2,
    octal: 4,
    knobs: 5,
    extra: [
      { item: "Input jack, switched", qty: 2 },
      { item: "Input jack with a separate (insulated) switch contact", qty: 2 },
      { item: "Monitor jack", qty: 1 },
      { item: "3-position, 2-pole mains and standby switch (mains rated)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
