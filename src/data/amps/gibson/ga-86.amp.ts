/**
 * Gibson GA-86 Ensemble: transcribed from the one-page factory schematic Amps1/Gibson/GA/GA-86.pdf, dated 6 May 1960.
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
const seq = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);
const aPins = { P: "1", G: "2", K: "3" };
const bPins = { P: "6", G: "7", K: "8" };

interface Channel {
  n: number;
  y: number;
  /** Input 220K ×2, leak, cathode, plate, tone ×2, mixing */
  r: number[];
  /** Cathode, coupling, tone ×3 */
  k: number[];
  h: "A" | "B";
  pins: Record<string, string>;
}
const ch1: Channel = { n: 1, y: 300, r: seq(1, 8), k: seq(1, 5), h: "A", pins: aPins };
const ch2: Channel = { n: 2, y: 900, r: seq(9, 8), k: seq(6, 5), h: "B", pins: bPins };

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
    c("triode", `V1${h}`, 500, y, 0, "12AX7", `Input stage, ${ch}.`, { pinNums: pins, voltages: { P: "140V", K: "1.2V" } }),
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
    c("resistor", `R${r[5]}`, 800, y - 70, 0, "270K", "Tone network."),
    c("pot", `VR${3 * n - 2}`, 1000, y - 70, 180, "500K", `Treble control, ${ch} (the sheet doesn't name it): one way it lets the highs through, the other way it takes them to ground.`, { ...flip, panel: "Treble" }),
    c("capacitor", `C${k[3]}`, 1090, y - 70, 0, ".0033", "Tone network: takes the highs to ground."),
    gnd(id("GTr"), 1130, y - 70, 270),
    c("capacitor", `C${k[2]}`, 830, y, 0, ".002", "Tone network: passes the highs."),
    jn(id("JM"), 1000, y),
    c("capacitor", `C${k[4]}`, 1070, y, 0, ".001", "Tone network: passes the highs when the bass control is turned down."),
    jn(id("JV"), 1130, y),
    c("pot", `VR${3 * n - 1}`, 1000, y + 60, 90, "1M", `Bass control, ${ch} (the sheet doesn't name it).`, { panel: "Bass" }),
    c("resistor", `R${r[6]}`, 1000, y + 130, 90, "100K", "Tone network: limits how far the bass control can turn down."),
    gnd(id("GBs"), 1000, y + 180),
    c("pot", `VR${3 * n}`, 1220, y + 60, 90, "1M", `Volume control, ${ch} (the sheet doesn't name it).`, { panel: "Volume" }),
    gnd(id("GV"), 1220, y + 110),
    c("resistor", `R${r[7]}`, 1310, y + 60, 0, "270K", "Mixes the two channels."),
  ];
};

const M = 430; // middle row of the power stage
const parts: Part[] = [
  ...channel(ch1),
  ...channel(ch2),
  /* ---- Second stage ---- */
  jn("JMX", 1370, 300),
  jn("JMXb", 1370, 360),
  c("triode", "V2A", 1440, 300, 0, "12AX7", "Second stage, for both channels.", { pinNums: aPins, voltages: { P: "135V", K: "1.2V" } }),
  jn("JK2", 1440, 360),
  c("resistor", "R17", 1440, 410, 90, "3.3K", "V2A cathode resistor. The feedback from the output comes in here, so it has no bypass cap."),
  gnd("GR17", 1440, 460),
  jn("JP2", 1560, 230),
  c("resistor", "R18", 1560, 180, 90, "470K", "V2A plate load."),
  nl("NR18", 1560, 140, 270, "B+3"),
  c("capacitor", "C11", 1680, 230, 0, ".01", "Coupling cap to the phase inverter."),

  /* ---- Phase inverter ---- */
  jn("JG2", 1780, 300),
  c("resistor", "R20", 1780, 370, 90, "470K", "V2B grid leak, returned to the top of the 51K cathode load."),
  c("triode", "V2B", 1880, 300, 0, "12AX7", "Phase inverter (split load, or cathodyne): equal and opposite signals from its plate and cathode.", { pinNums: bPins, voltages: { P: "255V", G: "55V", K: "57V" } }),
  c("resistor", "R21", 1880, 400, 90, "1K", "V2B bias resistor."),
  jn("JTL", 1880, 450),
  c("resistor", "R22", 1880, 510, 90, "51K", "V2B cathode load, equal to the plate load."),
  gnd("GR22", 1880, 560),
  jn("JP2c", 1970, 230),
  c("resistor", "R23", 1970, 180, 90, "51K", "V2B plate load."),
  nl("NR23", 1970, 140, 270, "B+3"),
  c("capacitor", "C12", 2100, 230, 0, ".05", "Coupling cap to V3."),
  c("capacitor", "C13", 2100, 630, 0, ".05", "Coupling cap to V4."),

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
  c("pentode", "V3", 2640, 230, 0, "5881", "One of two push-pull power tubes, cathode biased.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "400V", G2: "340V", K: "22.5V" } }),
  c("pentode", "V4", 2640, 630, 180, "5881", "One of two push-pull power tubes, cathode biased.", { ...flip, pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "400V", G2: "340V", K: "22.5V" } }),
  jn("JK3", 2640, M),
  jn("JK3b", 2580, M),
  c("resistor", "R26", 2580, M + 50, 90, "2.7K", "Power tube cathode resistor. It carries only a little of their current: most of it flows through the heaters of V1 and V2."),
  gnd("GR26", 2580, M + 100),
  jn("JK3c", 2500, M),
  c("ecap", "C14", 2500, M + 50, 90, "50", "Power tube cathode bypass."),
  gnd("GC14", 2500, M + 100),
  c("block", "H2", 2330, 760, 0, "heater", "V2's heater, in series with V1's. The power tubes' cathode current heats them with DC, which keeps hum out.", { ref: "V2", blockPins: [{ name: "4", side: "L" }, { name: "5", side: "R" }] }),
  c("block", "H1", 2170, 760, 0, "heater", "V1's heater, in series with V2's.", { ref: "V1", blockPins: [{ name: "4", side: "L" }, { name: "5", side: "R" }] }),
  gnd("GH1", 2080, 790),
  jn("JSC", 2750, M),
  nl("NB2", 2800, M, 0, "B+2"),
  nl("NB1", 2920, M, 180, "B+1"),
  c("xfmr", "T2", 3010, M, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  jn("JSEC", 3080, M - 10),
  c("jacksw", "J5", 3200, M - 10, 0, "Spkr.", "Speaker jack. With no plug in, it shorts the output, which protects the output transformer. The sheet shows no speaker.", { ...flip, panel: "" }),
  gnd("GJ5", 3140, M - 30, 90),
  jn("JSG", 3100, M + 10),
  gnd("GSG", 3100, M + 50),
  c("resistor", "R19", 2100, 60, 0, "470K", "Negative feedback from the output transformer to V2A's cathode: lowers distortion and tightens the sound."),

  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 1380, 1510, 0, "AC mains", "3-wire AC cord; the plug also has a loose ground clip. The sheet gives no voltage."),
  gnd("GAC", 1370, 1560),
  jn("JLp", 1440, 1500),
  jn("JNp", 1420, 1570),
  jn("JL", 1470, 1500),
  c("spdt", "SW2", 1510, 1680, 0, "Polarity", "Polarity switch (not named on the sheet): connects C20 to one side of the mains or the other.", { ...flip, panel: "" }),
  c("capacitor", "C20", 1610, 1680, 0, ".02", "Mains to chassis noise cap (a \"death cap\"). Leave it out of any build."),
  gnd("GC20", 1660, 1680, 270),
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
  c("rectifier", "V6", 2110, 1380, 0, "GZ34", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" }, voltages: { F2: "420V" } }),
  jn("JRC", 2120, 1460),
  jn("JF0", 2220, 1460),
  c("ecap", "C15", 2220, 1520, 90, "20", "First filter (reservoir) cap."),
  gnd("GC15", 2220, 1570),
  c("choke", "L1", 2310, 1460, 0, "3H", "Filter choke."),
  jn("JF1", 2400, 1460),
  nl("NF1", 2400, 1430, 270, "B+1", "415V"),
  c("ecap", "C16", 2400, 1520, 90, "20", "Filter cap for the output transformer's center tap."),
  gnd("GC16", 2400, 1570),
  jn("JDV", 2480, 1460),
  c("resistor", "R27", 2480, 1500, 90, "22K", "With R28, sets V5's grid voltage."),
  jn("JDG", 2480, 1540),
  c("resistor", "R28", 2480, 1590, 90, "100K", "With R27, sets V5's grid voltage."),
  gnd("GR28", 2480, 1640),
  c("pentode", "V5", 2580, 1540, 0, "5V6", "Voltage regulator: a cathode follower that holds the screen supply steady at about 340V. The 5V6 is a 6V6 with a 5V heater, so it shares the rectifier's heater winding.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { G1: "340V", K: "340V" } }),
  jn("JP5", 2580, 1460),
  jn("JF2", 2700, 1620),
  nl("NF2", 2700, 1590, 270, "B+2", "340V"),
  c("ecap", "C17", 2700, 1680, 90, "10", "Filter cap for the power tubes' screens."),
  gnd("GC17", 2700, 1730),
  c("resistor", "R29", 2790, 1620, 0, "4.7K", "Dropping resistor to V2."),
  jn("JF3", 2880, 1620),
  nl("NF3", 2880, 1590, 270, "B+3"),
  c("ecap", "C18", 2880, 1680, 90, "20", "Filter cap for V2."),
  gnd("GC18", 2880, 1730),
  c("resistor", "R30", 2970, 1620, 0, "4.7K", "Dropping resistor to V1."),
  jn("JF4", 3060, 1620),
  nl("NF4", 3060, 1590, 270, "B+4"),
  c("ecap", "C19", 3060, 1680, 90, "10", "Filter cap for V1."),
  gnd("GC19", 3060, 1730),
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
  const [tr, ba, vo] = [`VR${3 * n - 2}`, `VR${3 * n - 1}`, `VR${3 * n}`];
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
    ...run(`V1${h}.P`, [500, y - 70], id("JP"), `C${k[1]}`, id("JN"), `R${r[5]}`, `${tr}.cw`),
    ...run(id("NP"), `R${r[4]}`, id("JP")),
    ...run(`${tr}.ccw`, `C${k[3]}`, id("GTr")),
    ...run(id("JN"), [720, y], `C${k[2]}`, id("JM"), `C${k[4]}`, id("JV"), [1220, y], `${vo}.cw`),
    ...run(`${tr}.w`, id("JM"), `${ba}.cw`),
    ...run(`${ba}.w`, [1130, y + 60], id("JV")),
    ...run(`${ba}.ccw`, `R${r[6]}`, id("GBs")),
    ...run(`${vo}.ccw`, id("GV")),
    ...run(`${vo}.w`, `R${r[7]}`),
  ];
};

const wires: Wire[] = [
  ...channelWires(ch1),
  ...channelWires(ch2),
  ...run("R8.2", "JMXb", "JMX", "V2A.G"),
  ...run("R16.2", [1370, 960], "JMXb"),
  // Second stage and feedback
  ...run("V2A.K", "JK2", "R17", "GR17"),
  ...run("JK2", [1510, 360], [1510, 60], "R19", [3080, 60], "JSEC"),
  ...run("V2A.P", [1440, 230], "JP2", "C11", [1740, 230], [1740, 300], "JG2", "V2B.G"),
  ...run("NR18", "R18", "JP2"),
  // Phase inverter
  ...run("JG2", "R20", [1780, 450], "JTL"),
  ...run("V2B.K", "R21", "JTL", "R22", "GR22"),
  ...run("V2B.P", [1880, 230], "JP2c", "C12", "JX", "JSb", "V3.G1"),
  ...run("NR23", "R23", "JP2c"),
  ...run("JTL", [2020, 450], [2020, 630], "C13", "JY", "JSa", "V4.G1"),
  // Power stage
  ...run("JX", "R24", "JMI", "R25", "JY"),
  ...run("JMI", "GMI"),
  ...run("JSa", [2290, M], "SW1b.A"),
  ...run("SW1b.A1", "JSc", "JSb"),
  ...run("SW1b.A2", [2400, M], "JSc"),
  ...run("V3.K", "JK3", "V4.K"),
  ...run("JK3", "JK3b", "JK3c"),
  ...run("JK3b", "R26", "GR26"),
  ...run("JK3c", "C14", "GC14"),
  ...run("JK3c", [2450, M], [2450, 760], "H2.5"),
  ...run("H2.4", "H1.5"),
  ...run("H1.4", [2080, 760], "GH1"),
  ...run("V3.G2", [2750, 220], "JSC", "NB2"),
  ...run("V4.G2", [2750, 640], "JSC"),
  ...run("NB1", "T2.CT"),
  ...run("V3.P", [2640, 170], [2940, 170], [2940, M - 20], "T2.P1"),
  ...run("V4.P", [2640, 690], [2940, 690], [2940, M + 20], "T2.P2"),
  ...run("T2.S1", "JSEC", "J5.T"),
  ...run("J5.SW", "GJ5"),
  ...run("T2.S2", "JSG", "J5.S"),
  ...run("JSG", "GSG"),
  // Mains and power transformer
  ...run("AC.E", "GAC"),
  ...run("AC.L", "JLp", "JL", "SW1a.A2"),
  ...run("JL", [1470, 1520], "SW1a.A3"),
  ...run("SW1a.A", "T1.P1"),
  ...run("AC.N", [1420, 1520], "JNp", "F1", [1720, 1570], [1720, 1520], "T1.P2"),
  ...run("JLp", [1440, 1670], "SW2.A"),
  ...run("JNp", [1420, 1690], "SW2.B"),
  ...run("SW2.C", "C20", "GC20"),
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
  ...run("JF0", "C15", "GC15"),
  ...run("NF1", "JF1", "C16", "GC16"),
  ...run("JDV", "R27", "JDG", "R28", "GR28"),
  ...run("JDG", "V5.G1"),
  ...run("V5.P", "JP5"),
  ...run("V5.K", [2580, 1620], "JF2", "R29", "JF3", "R30", "JF4"),
  ...run("NF2", "JF2", "C17", "GC17"),
  ...run("NF3", "JF3", "C18", "GC18"),
  ...run("NF4", "JF4", "C19", "GC19"),
];

const schematic: Schematic = {
  title: "Gibson GA-86 Ensemble",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 200, width: 100, text: "Channel I" },
    { id: "a0b", x: 20, y: 800, width: 100, text: "Channel II" },
    { id: "a0c", x: 2620, y: 1400, width: 160, text: "Screen supply regulator" },
    { id: "a1", x: 200, y: 1440, width: 700, text: "Heaters: V3 and V4 (5881) from HTR a and HTR b. V5 (5V6) shares the 5V winding with the rectifier V6. V1 and V2 (12AX7, pins 4 and 5) are in series with the power tubes' cathodes, drawn beside the power stage." },
    { id: "a2", x: 200, y: 1530, width: 700, text: "The sheet numbers only the tubes. The other part numbers, the control names, the supply labels and the tube pin numbers (apart from V1 and V2's heaters) are ours. Voltages were measured with a 20,000 ohms per volt meter." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-86",
  name: "GA-86 Ensemble",
  maker: "Gibson",
  family: "GA-86",
  code: "GA-86",
  years: "1960",
  era: "60s GA series",
  summary:
    "The Ensemble, a two-channel amp built on the same ideas as the GA-85: a 5V6 regulates the supply for the power tubes' screens and the preamp, and the cathode current of the two 5881s heats the preamp tubes with DC to keep hum out. Each channel has treble, bass and volume, and feedback from the output tightens the sound.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page factory schematic dated 6 May 60, drawn with a thick pen so small figures fill in. Check first: R8 (channel 1's mixing resistor, unreadable but for a 7; entered as 270K like channel 2's R16); C18 (20, could be 80); R17 (3.3K, could be 2.3K); V5's type, written over in the chart (read as 5V6, because its heater is on the 5V winding). V2A's grid line crosses the feedback line without joining it, going by the break drawn there. The Off-Stby-On switch has two sections; the second is read as joining the power tubes' grids in Off and Standby. The fuse is drawn without a value. The sheet doesn't name the tone and volume controls, and gives no tube pin numbers other than V1 and V2's heater pins: those names and the standard pin numbers are ours.",
  sources: [{ file: "Amps1/Gibson/GA/GA-86.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 30W (not on the sheet)",
    preamp: "2 × 12AX7, 5V6 (voltage regulator)",
    powerTubes: "2 × 5881 (push-pull, cathode bias)",
    rectifier: "GZ34",
    bias: "cathode",
    controls: "Each channel: Treble, Bass, Volume. Off-Stby-On and Polarity switches",
    speaker: "External, through a speaker jack (impedance not on the sheet)",
    difficulty: 4,
    buildHours: "30–45",
    approxCost: "$650–950",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "GZ34",
    bias: "cathode",
    powerTube: "5881",
    powerTubeCount: 2,
    board: "tagstrip",
    deathCap: true,
    extraSteps: [
      {
        title: "Heaters in the cathode circuit",
        body: "V1 and V2's heaters are in series between the power tubes' cathodes and ground. The amp only works with V1, V2, V3 and V4 all in their sockets, and V1 and V2 warm up after the power tubes do. If either one is missing, the power tubes' cathode voltage climbs and C14 can fail, so never switch on without them.",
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
    typicalPlate: "400V",
    typicalCathode: "22.5V",
    }),
    steps: [
      "Warm the amp up for a few minutes with the speaker connected and the volume down. V1 and V2 must be in their sockets.",
      "Measure DC volts from the 5881 cathodes (pin 8) to ground. Typical: 22.5V.",
      "Measure DC volts from each 5881 plate (pin 3) to ground. Typical: 400V.",
      "Don't work out the current from the 2.7K cathode resistor: most of it flows through the heaters of V1 and V2. Measure each tube's current with a bias probe, or from the DC voltage across each half of the output transformer's primary divided by that half's resistance.",
      "Plate dissipation ≈ (plate voltage − cathode voltage) × plate current. Check it with the calculator below.",
      "V1 and V2's heaters need about 150mA between them, so the pair of 5881s has to draw close to that.",
    ],
  },
  mods: [
    {
      title: "Remove the polarity switch and cap",
      body: "C20 connects the mains to the chassis. If it fails, it can put mains voltage on your guitar strings. With a grounded cord it does nothing useful: leave it and its switch out.",
      patch: { removeParts: ["C20", "GC20", "SW2"] },
    },
    {
      title: "More gain from the second stage",
      body: "Leaving out R19 removes the feedback, for more gain and a rougher sound.",
      patch: { removeParts: ["R19"] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    noval: 2,
    octal: 4,
    knobs: 6,
    extra: [
      { item: "Input jack, switched", qty: 2 },
      { item: "Input jack with a separate (insulated) switch contact", qty: 2 },
      { item: "Speaker jack, switched", qty: 1 },
      { item: "3-position, 2-pole mains and standby switch (mains rated)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
