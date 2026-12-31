/**
 * Gibson GA-75 Recording, 1960s version: transcribed from the one-page factory schematic
 * Amps1/Gibson/GA/GA-75 Recording [60s].pdf. The sheet is titled only "GA-75".
 * Part numbers are the sheet's; the supply labels are its voltages.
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
const v6 = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "468V", G1: "-50V", G2: "469V" } };
const s1 = { poles: 1, throws: 4, throwNames: ["On", "On", "Standby", "Off"], link: "s1", panel: "" };

/** The two channels are the same circuit. y is the row of the tube's grid; r and k list the sheet's part numbers. */
const channel = (n: number, y: number, r: number[], k: number[], tube: string, pinNums: Record<string, string>): Part[] => {
  const ch = `Channel ${n}`;
  const id = (s: string) => `${s}_${n}`;
  return [
    c("jack", `J${2 * n - 1}`, 70, y, 0, `${ch}, 1`, `${ch} input 1 (J1 on the sheet).`),
    c("jack", `J${2 * n}`, 70, y + 140, 0, `${ch}, 2`, `${ch} input 2 (J2 on the sheet).`),
    c("switch", `J${2 * n - 1}S`, 250, y - 100, 0, `On J${2 * n - 1}`, "Separate switch contact on the jack: closed with no plug, open with one. In series with the other jack's, it grounds the grid only when both are empty.", { panel: "" }),
    c("switch", `J${2 * n}S`, 160, y + 50, 90, `On J${2 * n}`, "Separate switch contact on the jack: closed with no plug, open with one.", { panel: "" }),
    gnd(id("GJa"), 100, y + 40),
    gnd(id("GJb"), 100, y + 180),
    gnd(id("GJS"), 160, y + 90),
    c("resistor", `R${r[0]}`, 230, y, 0, "68K", "Input 1 grid stopper."),
    c("resistor", `R${r[1]}`, 340, y + 70, 90, "68K", "Input 2 grid stopper."),
    jn(id("JG"), 340, y),
    jn(id("JH"), 340, y + 140),
    c("resistor", `R${r[2]}`, 340, y + 200, 90, "1M", "Grid leak."),
    gnd(id("GRg"), 340, y + 250),
    c("triode", tube, 460, y, 0, "6EU7", `${ch} input stage.`, { pinNums, voltages: { P: "223V", K: "1.55V" } }),
    jn(id("JK"), 460, y + 60),
    c("resistor", `R${r[3]}`, 460, y + 110, 90, "1.2K", `${tube} cathode resistor.`),
    gnd(id("GRk"), 460, y + 160),
    c("ecap", `C${k[0]}`, 540, y + 110, 90, "20", `${tube} cathode bypass.`),
    gnd(id("GCk"), 540, y + 160),
    jn(id("JP"), 540, y - 70),
    c("resistor", `R${r[4]}`, 540, y - 120, 90, "100K", `${tube} plate load.`),
    nl(id("NP"), 540, y - 160, 270, "+370V"),
    c("capacitor", `C${k[1]}`, 610, y - 70, 0, ".047", `Coupling cap from ${tube}.`),
    c("pot", `R${r[5]}`, 700, y, 90, "500K audio", `Loudness control, ${ch.toLowerCase()}: the volume.`, { panel: "Loudness" }),
    gnd(id("GL"), 700, y + 50),
    jn(id("JT"), 890, y - 70),
    c("resistor", `R${r[6]}`, 890, y - 20, 90, "47K", "Tone network: feeds the bass control."),
    jn(id("JN1"), 890, y + 30),
    c("capacitor", `C${k[2]}`, 890, y + 70, 90, ".0022", "Bass control cap, upper."),
    jn(id("JM"), 890, y + 110),
    c("capacitor", `C${k[3]}`, 890, y + 150, 90, ".022", "Bass control cap, lower."),
    jn(id("JN2"), 890, y + 190),
    c("resistor", `R${r[8]}`, 890, y + 230, 90, "10K", "Tone network: sets how far the bass can be cut."),
    jn(id("JB"), 890, y + 280),
    gnd(id("GT"), 890, y + 300),
    c("pot", `R${r[7]}`, 800, y + 110, 90, "1M audio", "Bass control.", { panel: "Bass" }),
    c("resistor", `R${r[9]}`, 960, y + 110, 0, "100K", "Tone network: keeps the bass and treble controls apart."),
    jn(id("JTR"), 1020, y + 110),
    c("capacitor", `C${k[4]}`, 980, y - 70, 0, "250pF", "Treble control cap."),
    c("pot", `R${r[10]}`, 1080, y + 110, 270, "1M audio", "Treble control.", { ...flip, panel: "Treble" }),
    c("capacitor", `C${k[5]}`, 980, y + 280, 0, ".0022", "Takes the highs to ground at the treble control's low end."),
  ];
};
const R1 = [1, 2, 3, 4, 5, 6, 8, 7, 9, 10, 11];
const K1 = [1, 2, 3, 4, 5, 6];
const R2 = [32, 33, 34, 35, 36, 37, 39, 38, 40, 41, 42];
const K2 = [15, 16, 17, 18, 19, 20];

const parts: Part[] = [
  ...channel(1, 200, R1, K1, "V1B", { P: "7", G: "8", K: "9" }),
  ...channel(2, 760, R2, K2, "V1A", { P: "6", G: "5", K: "4" }),

  /* ---- Channel mixer ---- */
  c("triode", "V2A", 1220, 200, 0, "6EU7", "Second stage, channel 1.", { pinNums: { P: "6", G: "5", K: "4" }, voltages: { P: "228V", K: "1.57V" } }),
  c("triode", "V2B", 1220, 760, 180, "6EU7", "Second stage, channel 2.", { ...flip, pinNums: { P: "7", G: "8", K: "9" }, voltages: { P: "228V" } }),
  jn("JK2", 1220, 420),
  jn("JK2b", 1180, 420),
  c("resistor", "R12", 1180, 480, 90, "680Ω", "Cathode resistor shared by both halves of V2."),
  gnd("GR12", 1180, 530),
  c("ecap", "C7", 1120, 480, 90, "20", "V2 cathode bypass."),
  gnd("GC7", 1120, 530),
  jn("JP2A", 1330, 130),
  jn("JP2B", 1330, 830),
  c("resistor", "R13", 1330, 300, 90, "100K", "V2A plate load."),
  c("resistor", "R43", 1330, 660, 90, "100K", "V2B plate load."),
  jn("J370", 1330, 480),
  nl("N370", 1300, 480, 180, "+370V"),
  c("resistor", "R14", 1430, 300, 90, "100K", "Mixing resistor, channel 1."),
  c("resistor", "R15", 1430, 660, 90, "100K", "Mixing resistor, channel 2."),
  jn("JMX", 1430, 480),
  jn("JMX2", 1510, 480),
  c("capacitor", "C9", 1510, 540, 90, "150pF", "Rolls off the very highest highs."),
  gnd("GC9", 1510, 590),
  c("capacitor", "C8", 1510, 360, 90, ".0047", "Coupling cap to the phase inverter."),

  /* ---- Phase inverter and driver ---- */
  jn("JG3", 1590, 200),
  c("resistor", "R16", 1590, 270, 90, "470K", "V3 grid leak, returned to the top of R18."),
  c("triode", "V3", 1700, 200, 0, "6C4", "Phase inverter (split load, or cathodyne): equal and opposite signals from its plate and cathode.", { pinNums: { P: "5", G: "6", K: "7" }, voltages: { P: "234V", G: "155V", K: "162V" } }),
  c("resistor", "R17", 1700, 290, 90, "2.2K", "V3 bias resistor."),
  jn("JTL", 1700, 340),
  c("resistor", "R18", 1700, 400, 90, "100K", "V3 cathode load, equal to the plate load. The sheet gives 158V at its top."),
  gnd("GR18", 1700, 450),
  jn("JP3", 1780, 130),
  c("resistor", "R19", 1780, 80, 90, "100K", "V3 plate load."),
  nl("N399", 1780, 40, 270, "+399V"),
  c("capacitor", "C11", 1860, 130, 0, ".022", "Coupling cap to V4B."),
  c("capacitor", "C12", 1860, 570, 0, ".022", "Coupling cap to V4A."),
  jn("JG4B", 1940, 130),
  jn("JG4A", 1940, 570),
  c("resistor", "R20", 1940, 230, 90, "220K", "V4B grid leak."),
  jn("JGN", 1940, 340),
  gnd("GGN", 1900, 340, 90),
  c("resistor", "R21", 1940, 400, 90, "47K", "Lower part of V4A's grid leak: its signal goes to the Monitor jack."),
  jn("JMO", 1940, 460),
  c("resistor", "R22", 1940, 510, 90, "180K", "Upper part of V4A's grid leak."),
  c("resistor", "R23", 2010, 340, 0, "2.2K", "V4 cathode resistor, shared and unbypassed."),
  c("triode", "V4B", 2090, 130, 0, "6FQ7", "Driver for V5.", { pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "224V", K: "9.1V" } }),
  c("triode", "V4A", 2090, 570, 180, "6FQ7", "Driver for V6.", { ...flip, pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "224V", K: "9.1V" } }),
  jn("JK4", 2090, 340),
  jn("JP4B", 2190, 60),
  jn("JP4A", 2190, 640),
  c("resistor", "R24", 2190, 180, 90, "100K", "V4B plate load."),
  c("resistor", "R25", 2190, 520, 90, "100K", "V4A plate load."),
  jn("J431", 2190, 340),
  nl("N431", 2220, 340, 0, "+431V"),
  c("capacitor", "C13", 2290, 60, 0, ".047", "Coupling cap to V5."),
  c("capacitor", "C14", 2290, 640, 0, ".047", "Coupling cap to V6."),
  c("jack", "J5", 2980, 740, 0, "Monitor", "Monitor jack: a low-level copy of the signal at the driver, for another amp or a recorder.", { ...flip, panel: "Monitor" }),
  gnd("GJ5", 2950, 790),

  /* ---- Output stage ---- */
  jn("JG5", 2380, 60),
  jn("JG6", 2380, 640),
  c("resistor", "R26", 2380, 180, 90, "100K", "V5 grid leak, returned to the bias supply."),
  c("resistor", "R27", 2380, 520, 90, "100K", "V6 grid leak, returned to the bias supply."),
  jn("JBI", 2380, 340),
  nl("NBI", 2410, 340, 0, "-50V"),
  c("resistor", "R28", 2460, 60, 0, "1K", "V5 grid stopper."),
  c("resistor", "R29", 2460, 640, 0, "1K", "V6 grid stopper."),
  c("pentode", "V5", 2610, 130, 0, "6L6GC", "One of two push-pull output tubes, fixed bias.", v6),
  c("pentode", "V6", 2610, 570, 180, "6L6GC", "One of two push-pull output tubes, fixed bias.", { ...flip, ...v6 }),
  jn("JK5", 2610, 340),
  gnd("GK5", 2570, 340, 90),
  c("resistor", "R30", 2720, 120, 0, "470Ω", "V5 screen resistor."),
  c("resistor", "R31", 2720, 580, 0, "470Ω", "V6 screen resistor."),
  jn("JSC", 2790, 340),
  jn("JSD", 2840, 340),
  nl("N469", 2840, 310, 270, "+469V"),
  c("xfmr", "T2", 2970, 340, 0, "TF-300-01", "Output transformer.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "16Ω" }] }),
  c("speaker", "SP2", 3150, 270, 0, "10\", 8Ω", "Speaker S-20005, in series with SP3 for 16Ω in all."),
  c("speaker", "SP3", 3150, 390, 0, "10\", 8Ω", "Speaker S-20005, in series with SP2 for 16Ω in all."),
  jn("JSP", 3030, 410),
  gnd("GSP", 3030, 440),

  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 1560, 1200, 0, "110-125V AC", "3-prong AC cord, 50-60 cycles. The plug also has a loose ground clip."),
  gnd("GAC", 1550, 1260),
  c("fuse", "F1", 1690, 960, 0, "2A slow", "Mains fuse, 2 amp slow-blow."),
  c("mswitch", "S1A", 1790, 960, 0, "SW-78", "Power section of the 4-position switch: off, standby, on, on.", { ...s1, ref: "SW1A", panel: "Power" }),
  jn("JH1", 1870, 930),
  jn("JH2", 1870, 950),
  jn("JH3", 1870, 970),
  jn("JH4", 1870, 1070),
  jn("JH5", 1870, 1250),
  c("mswitch", "S1B", 1980, 1080, 0, "SW-78", "Section of the power switch: connects C29 to one side of the mains or the other in the two on positions.", { ...s1, ref: "SW1B", mirror: true }),
  c("capacitor", "C29", 2070, 1080, 0, ".022", "Mains to chassis noise cap (a \"death cap\"). Leave it out of any build."),
  gnd("GC29", 2120, 1080, 270),
  jn("JN1", 1900, 1050),
  jn("JN0", 1900, 1210),
  c("mswitch", "S1C", 1980, 1340, 0, "SW-78", "Section of the power switch: picks the pilot light.", { ...s1, ref: "SW1C" }),
  jn("JI1", 2040, 1310),
  c("lamp", "NE1", 2110, 1310, 0, "Neon", "Pilot light with its own resistor: lit in the on positions."),
  c("lamp", "NE2", 2110, 1390, 0, "Neon", "Pilot light with its own resistor: lit in standby."),
  jn("JI2", 2170, 1310),
  c("xfmr", "T1", 2290, 1150, 0, "TF-77PS", "Power transformer: primary with a grounded shield; 700V center-tapped HV secondary with a tap for the bias supply; heater winding with a grounded center tap.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "L", pins: ["SH"], label: "Shield" }, { side: "R", pins: ["HV1", "BT", "HVCT", "HV2"], label: "700V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  gnd("GSH", 2240, 1180),
  gnd("GCT", 2370, 1120, 270),
  gnd("GHCT", 2370, 1190, 270),
  nl("NHa", 2410, 1170, 0, "HTR a"),
  nl("NHb", 2410, 1210, 0, "HTR b"),

  /* ---- Rectifier and filter string ---- */
  c("diode", "D1", 2430, 980, 0, "DI-57", "Rectifier diode, 1200 PIV, 250 mA."),
  c("diode", "D2", 2430, 1140, 0, "DI-57", "Rectifier diode, 1200 PIV, 250 mA."),
  jn("JD", 2500, 980),
  jn("JF0", 2590, 980),
  c("ecap", "C27A", 2590, 1040, 90, "20", "First filter (reservoir) cap. The sheet gives 473V here."),
  gnd("GC27A", 2590, 1090),
  c("choke", "L1", 2680, 980, 0, "TF-3021H", "Filter choke."),
  jn("JF1", 2770, 980),
  nl("NF1", 2770, 950, 270, "+469V"),
  c("ecap", "C27B", 2770, 1040, 90, "20", "Filter cap for the output tubes' plates and screens."),
  gnd("GC27B", 2770, 1090),
  c("resistor", "R46", 2860, 980, 0, "4K", "Dropping resistor to the driver supply."),
  jn("JSW", 2930, 980),
  c("capacitor", "C24", 3020, 880, 0, ".02", "Across SW1D: quiets the switch."),
  c("mswitch", "S1D", 3010, 990, 0, "SW-78", "Section of the power switch: feeds the driver and preamp in the two on positions. In standby the output tubes keep their high voltage.", { ...s1, ref: "SW1D" }),
  jn("JSE", 3070, 980),
  jn("JSF", 3120, 980),
  jn("JF2", 3190, 980),
  nl("NF2", 3190, 950, 270, "+431V"),
  c("ecap", "C21A", 3190, 1040, 90, "20", "Driver supply filter cap."),
  gnd("GC21A", 3190, 1090),
  c("resistor", "R45", 3280, 980, 0, "4.7K", "Dropping resistor to the phase inverter supply."),
  jn("JF3", 3370, 980),
  nl("NF3", 3370, 950, 270, "+399V"),
  c("ecap", "C21B", 3370, 1040, 90, "10", "Phase inverter supply filter cap."),
  gnd("GC21B", 3370, 1090),
  c("resistor", "R44", 3460, 980, 0, "4.7K", "Dropping resistor to the preamp supply."),
  jn("JF4", 3550, 980),
  nl("NF4", 3550, 950, 270, "+370V"),
  c("ecap", "C21C", 3550, 1040, 90, "10", "Preamp supply filter cap."),
  gnd("GC21C", 3550, 1090),

  /* ---- Bias supply ---- */
  c("diode", "D3", 2610, 1230, 180, "DI-69A", "Bias rectifier, 200 PIV, 250 mA."),
  jn("JB9", 2700, 1230),
  c("ecap", "C26", 2700, 1290, 270, "10", "First bias filter cap: + goes to ground. The sheet gives -68V here."),
  gnd("GC26", 2700, 1340),
  c("resistor", "R48", 2790, 1230, 0, "7.5K", "Bias filter resistor."),
  jn("JB8", 2880, 1230),
  c("ecap", "C25", 2880, 1290, 270, "10", "Second bias filter cap: + goes to ground."),
  gnd("GC25", 2880, 1340),
  jn("JB7", 2970, 1230),
  c("resistor", "R47", 2970, 1290, 90, "22K", "Bias supply load."),
  gnd("GR47", 2970, 1340),
  nl("NBS", 3000, 1230, 0, "-50V"),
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

const channelWires = (n: number, y: number, r: number[], k: number[], tube: string, out: string): Wire[] => {
  const [ja, jb] = [`J${2 * n - 1}`, `J${2 * n}`];
  const id = (s: string) => `${s}_${n}`;
  return [
    ...run(`${ja}.T`, `R${r[0]}`, id("JG"), `${tube}.G`),
    ...run(`${ja}.S`, id("GJa")),
    ...run(`${jb}.T`, id("JH"), `~R${r[1]}`, id("JG")),
    ...run(`${jb}.S`, id("GJb")),
    ...run(id("JH"), `R${r[2]}`, id("GRg")),
    ...run(id("JG"), [340, y - 100], `~${ja}S`, [160, y - 100], `${jb}S`, id("GJS")),
    ...run(`${tube}.K`, id("JK"), `R${r[3]}`, id("GRk")),
    ...run(id("JK"), [540, y + 60], `C${k[0]}`, id("GCk")),
    ...run(`${tube}.P`, [460, y - 70], id("JP"), `C${k[1]}`, [700, y - 70], `R${r[5]}.cw`),
    ...run(id("NP"), `R${r[4]}`, id("JP")),
    ...run(`R${r[5]}.ccw`, id("GL")),
    ...run(`R${r[5]}.w`, [760, y], [760, y - 70], id("JT"), `C${k[4]}`, [1080, y - 70], `R${r[10]}.cw`),
    ...run(id("JT"), `R${r[6]}`, id("JN1"), `C${k[2]}`, id("JM"), `C${k[3]}`, id("JN2"), `R${r[8]}`, id("JB"), id("GT")),
    ...run(id("JN1"), [800, y + 30], `R${r[7]}.cw`),
    ...run(id("JN2"), [800, y + 190], `R${r[7]}.ccw`),
    ...run(`R${r[7]}.w`, id("JM"), `R${r[9]}`, id("JTR"), `R${r[10]}.w`),
    ...run(`R${r[10]}.ccw`, [1080, y + 280], `~C${k[5]}`, id("JB")),
    ...run(id("JTR"), [1020, y], out),
  ];
};

const wires: Wire[] = [
  ...channelWires(1, 200, R1, K1, "V1B", "V2A.G"),
  ...channelWires(2, 760, R2, K2, "V1A", "V2B.G"),
  // Channel mixer
  ...run("V2A.K", "JK2", "V2B.K"),
  ...run("JK2", "JK2b", "R12", "GR12"),
  ...run("JK2b", [1120, 420], "C7", "GC7"),
  ...run("V2A.P", [1220, 130], "JP2A", "R13", "J370", "R43", "JP2B"),
  ...run("V2B.P", [1220, 830], "JP2B"),
  ...run("N370", "J370"),
  ...run("JP2A", [1430, 130], "R14", "JMX", "R15", [1430, 830], "JP2B"),
  ...run("JMX", "JMX2", "C9", "GC9"),
  ...run("JMX2", "~C8", [1510, 200], "JG3", "V3.G"),
  // Phase inverter and driver
  ...run("JG3", "R16", [1590, 340], "JTL"),
  ...run("V3.K", "R17", "JTL", "R18", "GR18"),
  ...run("V3.P", [1700, 130], "JP3", "C11", "JG4B", "V4B.G"),
  ...run("N399", "R19", "JP3"),
  ...run("JTL", [1780, 340], [1780, 570], "C12", "JG4A", "V4A.G"),
  ...run("JG4B", "R20", "JGN", "R21", "JMO", "R22", "JG4A"),
  ...run("GGN", "JGN", "R23", "JK4"),
  ...run("V4B.K", "JK4", "V4A.K"),
  ...run("JMO", [1910, 460], [1910, 740], "J5.T"),
  ...run("J5.S", "GJ5"),
  ...run("V4B.P", [2090, 60], "JP4B", "C13", "JG5", "R28", [2520, 60], [2520, 130], "V5.G1"),
  ...run("V4A.P", [2090, 640], "JP4A", "C14", "JG6", "R29", [2520, 640], [2520, 570], "V6.G1"),
  ...run("JP4B", "R24", "J431", "R25", "JP4A"),
  ...run("J431", "N431"),
  // Output stage
  ...run("JG5", "R26", "JBI", "R27", "JG6"),
  ...run("JBI", "NBI"),
  ...run("V5.K", "JK5", "V6.K"),
  ...run("JK5", "GK5"),
  ...run("V5.G2", "R30", [2790, 120], "JSC"),
  ...run("V6.G2", "R31", [2790, 580], "JSC"),
  ...run("JSC", "JSD", "T2.CT"),
  ...run("JSD", "N469"),
  ...run("V5.P", [2610, 40], [2900, 40], [2900, 320], "T2.P1"),
  ...run("V6.P", [2610, 660], [2900, 660], [2900, 360], "T2.P2"),
  ...run("T2.S1", [3080, 330], [3080, 250], "SP2.+"),
  ...run("SP2.-", "SP3.+"),
  ...run("T2.S2", [3030, 350], "JSP", "SP3.-"),
  ...run("JSP", "GSP"),
  // Mains and power transformer
  ...run("AC.E", "GAC"),
  ...run("AC.L", [1620, 1190], [1620, 960], "F1", "S1A.A"),
  ...run("S1A.A1", "JH1", "JH2", "JH3", "JH4", "JH5"),
  ...run("S1A.A2", "JH2"),
  ...run("S1A.A3", "JH3"),
  ...run("JH1", [2200, 930], [2200, 1110], "T1.P1"),
  ...run("AC.N", "JN0", [2200, 1210], [2200, 1130], "T1.P2"),
  ...run("JN0", "JN1", "S1B.A1"),
  ...run("JH4", "S1B.A2"),
  ...run("S1B.A", "C29", "GC29"),
  ...run("JN0", [1900, 1340], "S1C.A"),
  ...run("S1C.A1", "JI1", "NE1", "JI2"),
  ...run("S1C.A2", [2040, 1330], "JI1"),
  ...run("S1C.A3", [2030, 1350], [2030, 1390], "NE2", [2170, 1390], "JI2"),
  ...run("JI2", [2170, 1250], "JH5"),
  ...run("T1.SH", "GSH"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H1", "NHa"),
  ...run("T1.H2", "NHb"),
  // Rectifier and filter string
  ...run("T1.HV1", [2370, 1080], [2370, 980], "D1", "JD", "JF0", "L1", "JF1", "R46", "JSW"),
  ...run("T1.HV2", "D2", [2500, 1140], "JD"),
  ...run("JF0", "C27A", "GC27A"),
  ...run("NF1", "JF1", "C27B", "GC27B"),
  ...run("JSW", [2950, 980], [2950, 990], "S1D.A"),
  ...run("JSW", [2930, 880], "C24", [3120, 880], "JSF"),
  ...run("S1D.A2", "JSE", "JSF", "JF2", "R45", "JF3", "R44", "JF4"),
  ...run("S1D.A1", [3070, 960], "JSE"),
  ...run("NF2", "JF2", "C21A", "GC21A"),
  ...run("NF3", "JF3", "C21B", "GC21B"),
  ...run("NF4", "JF4", "C21C", "GC21C"),
  // Bias supply
  ...run("T1.BT", [2530, 1100], [2530, 1230], "~D3", "JB9", "R48", "JB8", "JB7", "NBS"),
  ...run("JB9", "~C26", "GC26"),
  ...run("JB8", "~C25", "GC25"),
  ...run("JB7", "R47", "GR47"),
];

const schematic: Schematic = {
  title: "Gibson GA-75 (1960s)",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 60, width: 140, text: "Channel I" },
    { id: "a0b", x: 20, y: 620, width: 140, text: "Channel II" },
    { id: "a1", x: 3130, y: 1220, width: 560, text: "Heaters (HTR a and HTR b; the sheet only marks them \"Heaters\"): 6EU7 pins 1 and 2, 6C4 pins 3 and 4, 6FQ7 pins 4 and 5, 6L6GC pins 2 and 7." },
    { id: "a2", x: 3130, y: 1300, width: 560, text: "The speakers are the GA-75's two 10-inch 8Ω units. The sheet also draws the GA-75-L, with a single 15-inch 16Ω speaker (SP1, D-130)." },
    { id: "a3", x: 3130, y: 1380, width: 560, text: "The sheet calls each channel's jacks J1 and J2: here channel II's are J3 and J4, and the Monitor jack is J5. Supply labels are the sheet's voltages." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-75-recording-60s",
  name: "GA-75 Recording (1960s)",
  maker: "Gibson",
  family: "GA-75",
  code: "GA-75",
  years: "mid 1960s",
  era: "60s GA series",
  summary:
    "A clean two-channel amp with no effects: each channel has Loudness, Bass and Treble, and they meet in a split-load 6C4 inverter, a push-pull 6FQ7 driver and two fixed-bias 6L6GCs at 468V. Diodes rectify it, and there's a Monitor jack for a recorder. It came with two 10-inch speakers, or as the GA-75-L with one 15-inch.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Gibson's one-page schematic, titled only GA-75; \"Recording\" and \"60s\" come from the file name. It is a photocopy with some faded lines. Check first: the Bass and Treble pots, marked \"1M A\" (audio) on the drawing but \"1 meg linear\" in the parts list; V1A's cathode voltage, whose first digit is missing (read as 1.55V, like V1B's); and D3's number, read as DI-69A. The input jacks are read as having separate switch contacts, in series, with no ground wire visible on channel II's first jack. The caps carry no unit or voltage ratings. The two input jacks' names, the output impedance (16Ω, from the speakers) and the years are ours or estimates. There is no layout, only a chassis placement sketch.",
  sources: [{ file: "Amps1/Gibson/GA/GA-75 Recording [60s].pdf", pages: "1", contains: ["schematic", "voltages", "parts-list"] }],
  specs: {
    power: "≈ 50W (not on the sheet)",
    preamp: "2 × 6EU7, 1 × 6C4, 1 × 6FQ7",
    powerTubes: "2 × 6L6GC (push-pull, fixed bias)",
    rectifier: "Solid state",
    bias: "fixed",
    controls: "Each channel: Loudness, Bass, Treble. Power switch with standby and two on positions",
    speaker: "2 × 10\", 8Ω each, in series (GA-75-L: 1 × 15\", 16Ω), Monitor jack",
    difficulty: 4,
    buildHours: "25–40",
    approxCost: "$700–1,100",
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
        title: "Check the bias supply first",
        body: "Before fitting the 6L6GCs, power up and check for about -50V at the junction of R26 and R27. C25 and C26 go in with + to ground. Without this voltage the output tubes run away.",
      },
      {
        title: "Split-load inverter",
        body: "R18 and R19 (100K each) must match, because the two halves of the signal come from them. Measure and pair them before fitting. V3's cathode sits at about 160V, so use a 6C4 with a heater-to-cathode rating to suit.",
      },
      {
        title: "Standby",
        body: "SW1D cuts only the driver and preamp supplies: in standby the output tubes still have about 470V on them.",
      },
    ],
    finalNotes: "There is no negative feedback loop in this amp.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalPlate: "468V",
    typicalGridBias: "-50V",
  }),
  mods: [
    {
      title: "Remove the death cap",
      body: "C29 connects the mains to the chassis. If it fails, it can put mains voltage on your guitar strings. With a grounded cord it does nothing useful: leave it out.",
      patch: { removeParts: ["C29", "GC29"] },
    },
    {
      title: "GA-75-L speaker",
      body: "The GA-75-L has one 15-inch 16Ω speaker instead of the two 10s in series. The rest of the circuit is the same.",
      patch: {
        removeParts: ["SP2", "SP3"],
        addParts: [c("speaker", "mod-SP1", 3150, 330, 0, "15\", 16Ω", "The GA-75-L's speaker, D-130.", { ref: "SP1" })],
        addWires: [
          { id: "mod-sp1", a: "T2.S1", b: "mod-SP1.+", via: [[3080, 330], [3080, 310]] },
          { id: "mod-sp2", a: "JSP.j", b: "mod-SP1.-", via: [[3100, 410], [3100, 350]] },
        ],
      },
    },
    {
      title: "Adjustable bias",
      body: "The bias is fixed by R47 and R48. A 25K trimmer wired as a variable resistor in series with a 10K resistor in place of R47 lets you set the output tubes' idle current. Measure it with 1Ω resistors from each cathode to ground.",
      patch: {
        removeParts: ["GR47"],
        changeParts: [{ id: "R47", set: { value: "10K" } }],
        addParts: [
          { id: "mod-trim", kind: "pot", x: 2970, y: 1380, rot: 90, ref: "VRB", value: "25K trimmer", role: "Bias adjustment: more resistance gives more negative bias and less idle current.", panel: "" },
          { id: "mod-gnd", kind: "ground", x: 2970, y: 1440, rot: 0 },
        ],
        addWires: [
          { id: "mod-w1", a: "R47.2", b: "mod-trim.cw" },
          { id: "mod-w2", a: "mod-trim.ccw", b: "mod-gnd.g" },
          { id: "mod-w3", a: "mod-trim.w", b: "mod-gnd.g", via: [[3010, 1380], [3010, 1440]] },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 2,
    noval: 3,
    mini7: 1,
    knobs: 6,
    extra: [
      { item: "Input jack with a separate (insulated) switch contact", qty: 4 },
      { item: "Monitor jack", qty: 1 },
      { item: "Switch, 4 poles, 4 positions", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
