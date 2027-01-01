/**
 * Gibson GA-90: transcribed from the one-page factory schematic Amps1/Gibson/GA/GA-90.pdf, dated 18 August 1953.
 * The sheet numbers only the two transformers; every other reference designator is ours.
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
const s9 = { pinNums: { P: "8", G1: "1", G2: "7", K: "3" } };
const beam = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } };
const sn7a = { pinNums: { P: "2", G: "1", K: "3" } };
const sn7b = { pinNums: { P: "5", G: "4", K: "6" } };

interface Channel {
  n: number;
  y: number;
  /** First resistor and first cap; the rest follow in signal order */
  r0: number;
  c0: number;
  /** Jack switch resistors, leak, cathode, screen, plate */
  v: [string, string, string, string, string];
}
const ch1: Channel = { n: 1, y: 300, r0: 1, c0: 1, v: ["1M", "2.2M", "2.7K", "2.2M", "510K"] };
const ch2: Channel = { n: 2, y: 950, r0: 11, c0: 6, v: ["100K", "510K", "1K", "510K", "100K"] };

const input = (n: number, i: number, y: number, r: string, rs: string, vs: string): Part[] => {
  const j = `J${2 * n - 2 + i}`;
  return [
    c("jacksw", j, 70, y, 0, `In ${i}`, `Input ${i}, channel ${n}. With no plug in, the jack connects to ${rs}.`, { panel: "" }),
    gnd(`G${j}`, 100, y + 50),
    c("resistor", r, 300, y, 0, "100K", `Input ${i} mixing resistor.`),
    c("resistor", rs, 230, y - 80, 0, vs, `Keeps the empty input ${i} from going straight to ground.${n === 1 ? " The Lo Gain switch shorts it." : " It makes a divider with the two 100K resistors, so each input gives up some level."}`),
    gnd(`G${rs}`, 330, y - 80, 270),
    ...(n === 1
      ? [
          jn(`JC${i}`, 160, y - 80),
          jn(`JD${i}`, 290, y - 80),
          c("switch", i === 1 ? "SW2a" : "SW2b", 230, y - 135, 0, "Lo gain", `Lo Gain switch, section ${i}: closed, it grounds input ${i} when nothing is plugged in there, which halves the other input's signal.`, { link: "sw2", panel: "" }),
        ]
      : []),
  ];
};

const channel = ({ n, y, r0, c0, v }: Channel): Part[] => {
  const ch = `channel ${n}`;
  const id = (s: string) => `${s}_${n}`;
  const r = (i: number) => `R${r0 + i}`;
  const k = (i: number) => `C${c0 + i}`;
  return [
    ...input(n, 1, y, r(0), r(1), v[0]),
    ...input(n, 2, y + 260, r(2), r(3), v[0]),
    jn(id("JG"), 400, y),
    jn(id("JG2"), 400, y + 260),
    c("resistor", r(4), 400, y + 310, 90, v[1], "Grid leak."),
    gnd(id("GR4"), 400, y + 360),
    c("pentode", `V${n}`, 560, y, 0, "5879", `Input stage, ${ch}. Its suppressor grid (pin 9) ties to the cathode.`, s9),
    jn(id("JK"), 560, y + 60),
    c("resistor", r(5), 560, y + 110, 90, v[2], `V${n} cathode resistor.`),
    gnd(id("GR5"), 560, y + 160),
    c("ecap", k(0), 480, y + 110, 90, "20", `V${n} cathode bypass.`),
    gnd(id("GC0"), 480, y + 160),
    jn(id("JS"), 660, y - 10),
    c("capacitor", k(1), 660, y + 50, 90, ".1", `V${n} screen bypass.`),
    gnd(id("GC1"), 660, y + 100),
    c("resistor", r(6), 660, y - 130, 90, v[3], `V${n} screen supply.`),
    jn(id("JP"), 560, y - 80),
    c("resistor", r(7), 560, y - 130, 90, v[4], `V${n} plate load.`),
    jn(id("JR"), 560, y - 180),
    nl(id("NR"), 560, y - 200, 270, "B+4"),
    c("capacitor", k(2), 730, y - 80, 0, ".02", `Coupling cap from V${n}.`),
    // Tone control: two sections on one shaft
    jn(id("JN"), 800, y - 80),
    c("pot", `VR${2 * n - 1}a`, 900, y - 80, 180, "1M dual", `Tone control, ${ch} (the sheet doesn't name it), first section. Turned to the treble end, the signal has to go through the 250pF cap, which blocks the lows.`, { link: `tone${n}`, panel: "Tone" }),
    c("capacitor", k(3), 900, y - 160, 0, "250pF", "Tone control: passes only the highs."),
    jn(id("JW"), 900, y - 30),
    c("pot", `VR${2 * n - 1}b`, 900, y + 20, 0, "1M dual", `Tone control, ${ch}, second section: turns from the cap, which takes the highs to ground, to the choke, which takes the lows.`, { ...flip, link: `tone${n}`, panel: "" }),
    c("capacitor", k(4), 820, y + 70, 90, ".005", "Tone control: takes the highs to ground at the bass end."),
    gnd(id("GC4"), 820, y + 120),
    c("choke", `L${n}`, 980, y + 70, 90, "15H", "Tone choke: takes the lows to ground at the treble end."),
    gnd(id("GL"), 980, y + 120),
    c("pot", `VR${2 * n}`, 1070, y + 20, 90, "250K", `Volume control, ${ch} (the sheet doesn't name it).`, { panel: "Volume" }),
    gnd(id("GV"), 1070, y + 70),
    // Mixer
    c("triode", `V3${n === 1 ? "A" : "B"}`, 1200, y + 20, 0, "12AU7", `Cathode follower, ${ch}: a strong, low-impedance output that keeps the two channels from affecting each other.`, { pinNums: n === 1 ? { P: "1", G: "2", K: "3" } : { P: "6", G: "7", K: "8" } }),
    nl(id("NV3"), 1200, y - 50, 270, "B+4"),
    jn(id("JK3"), 1200, y + 80),
    c("resistor", r(8), 1200, y + 130, 90, "10K", "V3 cathode resistor."),
    gnd(id("GR8"), 1200, y + 180),
    c("resistor", r(9), 1270, y + 80, 0, "20K", "Mixes the two channels."),
  ];
};

const T = 490; // top row of the power stage
const B = 1070; // bottom row
const M = 780; // middle
const yt = 1560; // supply
const names = ["Off", "Standby", "On"];
const parts: Part[] = [
  ...channel(ch1),
  ...channel(ch2),

  /* ---- First stages of the main amp ---- */
  jn("JMX", 1330, 700),
  c("capacitor", "C11", 1390, 700, 0, ".25", "Coupling cap from the preamp. The signal goes to the main amp through a shielded cable and a 3-pin plug."),
  jn("JG4", 1450, 700),
  c("resistor", "R21", 1450, 760, 90, "100K", "V4A grid leak."),
  gnd("GR21", 1450, 810),
  c("triode", "V4A", 1540, 700, 0, "6SN7", "First stage of the main amp. The feedback from the speakers comes in at its cathode.", sn7a),
  jn("JK4", 1540, 760),
  c("resistor", "R22", 1540, 810, 90, "470Ω", "V4A cathode resistor."),
  gnd("GR22", 1540, 860),
  jn("JP4", 1650, 630),
  c("resistor", "R23", 1650, 570, 90, "47K", "V4A plate load."),
  jn("JD4", 1650, 520),
  c("resistor", "R24", 1650, 470, 90, "22K", "Supply filter resistor for V4A."),
  nl("NR24", 1650, 420, 270, "B+3"),
  c("ecap", "C12", 1710, 520, 0, "20", "Filter cap for V4A."),
  gnd("GC12", 1750, 520, 270),
  c("triode", "V4B", 1790, 630, 0, "6SN7", "Phase inverter (split load, or cathodyne): equal and opposite signals from its plate and cathode. V4A's plate sets its grid voltage directly.", sn7b),
  jn("JKB", 1790, 690),
  c("resistor", "R25", 1790, 740, 90, "24K", "V4B cathode load, equal to the plate load."),
  gnd("GR25", 1790, 790),
  jn("JPB", 1860, 560),
  c("resistor", "R26", 1860, 510, 90, "24K", "V4B plate load."),
  nl("NR26", 1860, 470, 270, "B+3"),
  c("capacitor", "C13", 1940, 560, 0, ".1", "Coupling cap to V5A."),
  c("capacitor", "C14", 1940, 1000, 0, ".1", "Coupling cap to V5B."),

  /* ---- Driver ---- */
  jn("JX5", 2010, 560),
  jn("JY5", 2010, 1000),
  c("resistor", "R27", 2010, 660, 90, "510K", "V5A grid leak."),
  jn("JM5", 2010, M),
  gnd("GM5", 1980, M, 90),
  c("resistor", "R28", 2010, 900, 90, "510K", "V5B grid leak."),
  c("triode", "V5A", 2130, 560, 0, "6SN7", "Push-pull driver for the power tubes.", sn7a),
  c("triode", "V5B", 2130, 1000, 180, "6SN7", "Push-pull driver for the power tubes, the other half.", { ...flip, ...sn7b }),
  jn("JK5", 2130, M),
  jn("JK5b", 2190, M),
  c("resistor", "R29", 2190, M + 50, 90, "560Ω", "Cathode resistor shared by both halves of V5."),
  gnd("GR29", 2190, M + 100),
  c("capacitor", "C15", 2260, M + 50, 90, ".005", "Cathode bypass for the highest highs."),
  gnd("GC15", 2260, M + 100),
  jn("JPA5", 2340, T),
  jn("JPB5", 2340, B),
  c("resistor", "R30", 2340, 640, 90, "47K", "V5A plate load."),
  jn("JB2", 2340, M),
  nl("NB2", 2370, M, 0, "B+2"),
  c("resistor", "R31", 2340, 920, 90, "47K", "V5B plate load."),
  c("capacitor", "C16", 2430, T, 0, ".1", "Coupling cap to V6."),
  c("capacitor", "C17", 2430, B, 0, ".1", "Coupling cap to V7."),

  /* ---- Power stage ---- */
  jn("JX6", 2520, T),
  jn("JY6", 2520, B),
  c("resistor", "R32", 2520, 640, 90, "220K", "V6 grid leak."),
  jn("JM6", 2520, M),
  gnd("GM6", 2490, M, 90),
  c("resistor", "R33", 2520, 920, 90, "220K", "V7 grid leak."),
  c("pentode", "V6", 2760, T, 0, "6L6GA", "One of two push-pull power tubes, cathode biased.", beam),
  c("pentode", "V7", 2760, B, 180, "6L6GA", "One of two push-pull power tubes, cathode biased.", { ...flip, ...beam }),
  jn("JK6", 2760, M),
  jn("JK6b", 2690, M),
  c("resistor", "R34", 2690, M + 50, 90, "150Ω", "Cathode resistor shared by the two power tubes."),
  gnd("GR34", 2690, M + 100),
  jn("JK6c", 2610, M),
  c("ecap", "C18", 2610, M + 50, 90, "50", "Power tube cathode bypass."),
  gnd("GC18", 2610, M + 100),
  nl("NHK", 2610, M - 30, 270, "HTR CT"),
  c("resistor", "R35", 2800, M, 0, "25K", "From the screens to the cathodes: with R36 it sets the screen voltage and keeps it steady."),
  jn("JSC", 2850, M),
  jn("JSC2", 2930, M),
  c("ecap", "C19", 2930, M + 50, 90, "10", "Filter cap for the power tubes' screens."),
  gnd("GC19", 2930, M + 100),
  c("resistor", "R36", 3000, M, 0, "2.5K", "Dropping resistor to the power tubes' screens."),
  jn("JCT", 3070, M),
  nl("NCT", 3070, M - 30, 270, "B+1"),
  c("xfmr", "T2", 3190, M, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors. The speakers add up to about 5.3Ω.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),

  /* ---- Speakers and feedback ---- */
  jn("JO", 3300, 640),
  ...[0, 1, 2].flatMap((i) => [
    c("speaker", `SPK${i + 1}`, 3430 + 150 * i, 700, 0, "8Ω", "One of six speakers: three pairs in parallel. The sheet gives no size."),
    c("speaker", `SPK${i + 4}`, 3430 + 150 * i, 850, 0, "8Ω", "One of six speakers: three pairs in parallel."),
    jn(`JSM${i}`, 3400 + 150 * i, 770),
  ]),
  jn("JST0", 3400, 640),
  jn("JST1", 3550, 640),
  jn("JSB0", 3400, 920),
  jn("JSB1", 3550, 920),
  jn("JSG", 3300, 920),
  gnd("GSG", 3300, 950),
  jn("JN1", 2850, 340),
  jn("JN2", 2970, 340),
  c("resistor", "R37", 2910, 340, 0, "24K", "Negative feedback from the speakers to V4A's cathode: lowers distortion and tightens the sound."),
  c("capacitor", "C20", 2910, 270, 0, "10pF", "Keeps the feedback stable at high frequencies."),

  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 1300, yt - 10, 0, "117V AC", "AC cord, 50-60 cycles. Its third wire is a loose ground clip: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 1290, yt + 40),
  c("mswitch", "SW1b", 1480, yt - 20, 0, "Off-Standby-On", "Mains switch, on in Standby and On. It is on the preamp chassis.", { link: "sw1", poles: 1, throws: 3, throwNames: names, panel: "" }),
  jn("JS2", 1580, yt - 20),
  c("fuse", "F1", 1500, yt + 60, 0, "Fuse", "Mains fuse, drawn without a value."),
  c("xfmr", "T1", 1800, yt, 0, "Power", "Power transformer, with a grounded shield: primary; HV secondary, its center tap grounded through the standby switch; 5V winding for the rectifier; 6.3V winding whose center tap sits on the power tubes' cathodes. The sheet gives no part number, HV or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "117V" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["R1", "R2"], label: "Rect." }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  c("mswitch", "SW1a", 1740, yt - 210, 0, "Off-Standby-On", "Second section of the mains switch: it grounds the HV center tap only in On, so there is no high voltage in Standby.", { ...flip, link: "sw1", poles: 1, throws: 3, throwNames: names, panel: "" }),
  gnd("GSW1", 1680, yt - 190, 90),
  jn("JLa", 1980, yt + 30),
  jn("JLb", 1980, yt + 90),
  c("lamp", "LP1", 1980, yt + 60, 90, "Pilot", "Pilot lamp, on the preamp chassis."),
  nl("NHa", 2050, yt + 30, 0, "HTR a"),
  nl("NHb", 2050, yt + 90, 0, "HTR b"),
  nl("NHCT", 1870, yt + 60, 0, "HTR CT"),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V8", 2060, yt - 130, 0, "5V4G", "Rectifier tube.", { pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  jn("JRC", 2070, yt - 50),
  jn("JF1", 2180, yt - 50),
  nl("NF1", 2180, yt - 80, 270, "B+1"),
  c("ecap", "C21", 2180, yt + 10, 90, "40", "First filter (reservoir) cap. It also feeds the power tubes' plates and screens."),
  gnd("GC21", 2180, yt + 60),
  c("resistor", "R38", 2270, yt - 50, 0, "5K", "Dropping resistor to the driver."),
  jn("JF2", 2360, yt - 50),
  nl("NF2", 2360, yt - 80, 270, "B+2"),
  c("ecap", "C22", 2360, yt + 10, 90, "20", "Filter cap for V5."),
  gnd("GC22", 2360, yt + 60),
  c("resistor", "R39", 2450, yt - 50, 0, "22K", "Dropping resistor to V4."),
  jn("JF3", 2540, yt - 50),
  nl("NF3", 2540, yt - 80, 270, "B+3"),
  c("ecap", "C23", 2540, yt + 10, 90, "10", "Filter cap for V4."),
  gnd("GC23", 2540, yt + 60),
  nl("NF2b", 2660, yt - 50, 180, "B+2"),
  c("resistor", "R40", 2730, yt - 50, 0, "10K", "Dropping resistor to the preamp. The supply goes to the preamp chassis through the signal cable's 3-pin plug."),
  jn("JF4", 2820, yt - 50),
  nl("NF4", 2820, yt - 80, 270, "B+4"),
  c("ecap", "C24", 2820, yt + 10, 90, "35", "Filter cap for V1, V2 and V3, on the preamp chassis."),
  gnd("GC24", 2820, yt + 60),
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

const inputWires = (n: number, i: number, y: number, r: string, rs: string): Wire[] => {
  const j = `J${2 * n - 2 + i}`;
  return [
    ...run(`${j}.T`, r, `${i === 1 ? "JG" : "JG2"}_${n}`),
    ...run(`${j}.S`, `G${j}`),
    ...(n === 1
      ? [
          ...run(`${j}.SW`, [130, y - 20], [130, y - 80], `JC${i}`, rs, `JD${i}`, `G${rs}`),
          ...run(`JC${i}`, [160, y - 135], i === 1 ? "SW2a" : "SW2b", [290, y - 135], `JD${i}`),
        ]
      : run(`${j}.SW`, [130, y - 20], [130, y - 80], rs, `G${rs}`)),
  ];
};

const channelWires = ({ n, y, r0, c0 }: Channel): Wire[] => {
  const id = (s: string) => `${s}_${n}`;
  const r = (i: number) => `R${r0 + i}`;
  const k = (i: number) => `C${c0 + i}`;
  const [ta, tb, vo, v3] = [`VR${2 * n - 1}a`, `VR${2 * n - 1}b`, `VR${2 * n}`, n === 1 ? "V3A" : "V3B"];
  return [
    ...inputWires(n, 1, y, r(0), r(1)),
    ...inputWires(n, 2, y + 260, r(2), r(3)),
    ...run(id("JG"), `V${n}.G1`),
    ...run(id("JG"), id("JG2"), r(4), id("GR4")),
    ...run(`V${n}.K`, id("JK"), r(5), id("GR5")),
    ...run(id("JK"), [480, y + 60], k(0), id("GC0")),
    ...run(`V${n}.G2`, id("JS"), k(1), id("GC1")),
    ...run(id("JR"), [660, y - 180], r(6), id("JS")),
    ...run(id("NR"), id("JR"), r(7), id("JP"), `V${n}.P`),
    ...run(id("JP"), k(2), id("JN"), `${ta}.ccw`),
    ...run(id("JN"), [800, y - 160], k(3), [960, y - 160], [960, y - 80], `${ta}.cw`),
    ...run(`${ta}.w`, id("JW"), `${tb}.w`),
    ...run(`${tb}.ccw`, [820, y + 20], k(4), id("GC4")),
    ...run(`${tb}.cw`, [980, y + 20], `L${n}`, id("GL")),
    ...run(id("JW"), [1070, y - 30], `${vo}.cw`),
    ...run(`${vo}.ccw`, id("GV")),
    ...run(`${vo}.w`, `${v3}.G`),
    ...run(id("NV3"), `${v3}.P`),
    ...run(`${v3}.K`, id("JK3"), r(8), id("GR8")),
    ...run(id("JK3"), r(9), [1330, y + 80], "JMX"),
  ];
};

const wires: Wire[] = [
  ...channelWires(ch1),
  ...channelWires(ch2),
  // First stages of the main amp
  ...run("JMX", "C11", "JG4", "V4A.G"),
  ...run("JG4", "R21", "GR21"),
  ...run("V4A.K", "JK4", "R22", "GR22"),
  ...run("V4A.P", [1540, 630], "JP4", "V4B.G"),
  ...run("NR24", "R24", "JD4", "R23", "JP4"),
  ...run("JD4", "C12", "GC12"),
  ...run("V4B.K", "JKB", "R25", "GR25"),
  ...run("V4B.P", [1790, 560], "JPB", "C13", "JX5", "V5A.G"),
  ...run("NR26", "R26", "JPB"),
  ...run("JKB", [1860, 690], [1860, 1000], "C14", "JY5", "V5B.G"),
  // Driver
  ...run("JX5", "R27", "JM5", "R28", "JY5"),
  ...run("JM5", "GM5"),
  ...run("V5A.K", "JK5", "V5B.K"),
  ...run("JK5", "JK5b", "R29", "GR29"),
  ...run("JK5b", [2260, M], "C15", "GC15"),
  ...run("V5A.P", [2130, T], "JPA5", "C16", "JX6", "V6.G1"),
  ...run("V5B.P", [2130, B], "JPB5", "C17", "JY6", "V7.G1"),
  ...run("JPA5", "R30", "JB2", "R31", "JPB5"),
  ...run("JB2", "NB2"),
  // Power stage
  ...run("JX6", "R32", "JM6", "R33", "JY6"),
  ...run("JM6", "GM6"),
  ...run("V6.K", "JK6", "V7.K"),
  ...run("JK6", "JK6b", "JK6c"),
  ...run("JK6b", "R34", "GR34"),
  ...run("JK6c", "C18", "GC18"),
  ...run("NHK", "JK6c"),
  ...run("JK6", "R35", "JSC", "JSC2", "R36", "JCT", "T2.CT"),
  ...run("JSC2", "C19", "GC19"),
  ...run("V6.G2", [2850, T - 10], "JSC"),
  ...run("V7.G2", [2850, B + 10], "JSC"),
  ...run("JCT", "NCT"),
  ...run("V6.P", [2760, T - 60], [3110, T - 60], [3110, M - 20], "T2.P1"),
  ...run("V7.P", [2760, B + 60], [3110, B + 60], [3110, M + 20], "T2.P2"),
  // Speakers and feedback
  ...run("T2.S1", [3300, M - 10], "JO", "JST0", "JST1", [3700, 640], "SPK3.+"),
  ...run("JST0", "SPK1.+"),
  ...run("JST1", "SPK2.+"),
  ...[0, 1, 2].flatMap((i) => run(`SPK${i + 1}.-`, `JSM${i}`, `SPK${i + 4}.+`)),
  ...run("JSM0", "JSM1", "JSM2"),
  ...run("T2.S2", [3300, M + 10], "JSG", "JSB0", "JSB1", [3700, 920], "SPK6.-"),
  ...run("SPK4.-", "JSB0"),
  ...run("SPK5.-", "JSB1"),
  ...run("JSG", "GSG"),
  ...run("JO", [3300, 340], "JN2", "~R37", "JN1", [1615, 340], [1615, 760], "JK4"),
  ...run("JN2", [2970, 270], "~C20", [2850, 270], "JN1"),
  // Mains and power transformer
  ...run("AC.E", "GAC"),
  ...run("AC.L", "SW1b.A"),
  ...run("SW1b.A2", "JS2", [1640, yt - 20], [1640, yt - 10], "T1.P1"),
  ...run("SW1b.A3", [1580, yt], "JS2"),
  ...run("AC.N", [1350, yt], [1350, yt + 60], "F1", [1700, yt + 60], [1700, yt + 10], "T1.P2"),
  ...run("T1.HVCT", [1870, yt - 60], [1870, yt - 210], "SW1a.A"),
  ...run("SW1a.A3", "GSW1"),
  ...run("T1.HCT", "NHCT"),
  ...run("T1.H1", [1940, yt + 40], [1940, yt + 30], "JLa", "NHa"),
  ...run("T1.H2", [1940, yt + 80], [1940, yt + 90], "JLb", "NHb"),
  ...run("JLa", "LP1", "JLb"),
  ...run("T1.HV1", [1900, yt - 80], [1900, yt - 230], [2080, yt - 230], "V8.P2"),
  ...run("T1.HV2", [1930, yt - 40], [1930, yt - 210], [2040, yt - 210], "V8.P1"),
  ...run("T1.R1", [2050, yt - 10], "V8.F1"),
  ...run("T1.R2", [2070, yt + 10], "JRC", "V8.F2"),
  // Filter string
  ...run("JRC", "JF1", "R38", "JF2", "R39", "JF3"),
  ...run("NF1", "JF1", "C21", "GC21"),
  ...run("NF2", "JF2", "C22", "GC22"),
  ...run("NF3", "JF3", "C23", "GC23"),
  ...run("NF2b", "R40", "JF4"),
  ...run("NF4", "JF4", "C24", "GC24"),
];

const schematic: Schematic = {
  title: "Gibson GA-90",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 110, width: 100, text: "Channel 1" },
    { id: "a0b", x: 20, y: 830, width: 100, text: "Channel 2" },
    { id: "a1", x: 2960, y: 1430, width: 640, text: "Heaters (HTR a and HTR b): 5879 pins 4 and 5; 12AU7 pins 4 and 5 to one side, 9 to the other; 6SN7 pins 7 and 8; 6L6GA pins 2 and 7. Their center tap (HTR CT) sits on the power tubes' cathodes, which cuts hum." },
    { id: "a2", x: 2960, y: 1540, width: 640, text: "The preamp (V1 to V3, the controls, the mains switch and the pilot lamp) and the main amp are separate chassis, joined by a 3-pin and a 6-pin plug. The plugs are left out here." },
    { id: "a3", x: 2960, y: 1630, width: 640, text: "The sheet numbers only the two transformers. All other part and tube numbers, the supply labels, the names Tone and Volume and the tube pin numbers are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-90",
  name: "GA-90",
  maker: "Gibson",
  family: "GA-90",
  code: "GA-90",
  years: "1953",
  era: "50s GA series",
  summary:
    "A 1953 high-fidelity amp with six speakers. Each channel has a 5879 pentode, a single Tone control that works with a choke, and a cathode follower. The main amp, on its own chassis, has a split-load inverter, a push-pull 6SN7 driver, a pair of 6L6GAs and feedback from the speakers.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page factory schematic dated 18 Aug 53. Most values are clear. Check first: R5 (2.2M, smudged, could be 2.3M or 3.3M); C16, printed 1 with no decimal point, entered as .1 like C17; R35 (25K), which is drawn from the power tubes' cathodes to their screens. The fuse is drawn without a value. The sheet numbers only T1 and T2, and gives no voltages, tube pin numbers (the standard ones are used), names for the tone and volume controls, or transformer details; its tube sketch shows a fourth, unnamed tube on the preamp that isn't in the schematic.",
  sources: [{ file: "Amps1/Gibson/GA/GA-90.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 25W (not on the sheet)",
    preamp: "2 × 5879, 12AU7 (mixer), 2 × 6SN7 (inverter and driver)",
    powerTubes: "2 × 6L6GA (push-pull, cathode bias)",
    rectifier: "5V4G",
    bias: "cathode",
    controls: "Each channel: Tone, Volume. Lo Gain switch (channel 1), Off-Standby-On switch",
    speaker: "6 × 8Ω (size not on the sheet)",
    difficulty: 4,
    buildHours: "35–50",
    approxCost: "$800–1,200",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5V4G",
    bias: "cathode",
    powerTube: "6L6GA",
    powerTubeCount: 2,
    board: "tagstrip",
    extraSteps: [
      {
        title: "Speakers",
        body: "The six 8Ω speakers are three in parallel, in series with another three in parallel, which comes to about 5.3Ω. Wire them all the same way round, so the cones move together.",
      },
      {
        title: "Split-load inverter",
        body: "The 24K plate and cathode loads (R25 and R26) must match, because the driver gets its two signals from them. Measure and pair them before fitting.",
      },
      {
        title: "Feedback",
        body: "If the amp squeals when you first switch it on, the feedback is the wrong way round: switch off and swap the output transformer's two plate leads.",
      },
    ],
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6L6GA",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 150,
    sharedCathodeResistor: true,
  }),
  mods: [
    {
      title: "Less feedback",
      body: "Doubling R37 to 47K halves the feedback, for a looser sound that breaks up sooner.",
      patch: { changeParts: [{ id: "R37", set: { value: "47K", role: "Negative feedback from the speakers to V4A's cathode, now about half as much." } }] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    noval: 3,
    octal: 5,
    knobs: 4,
    extra: [
      { item: "Input jacks, switched", qty: 4 },
      { item: "3-position, 2-pole mains and standby switch (rated for mains and the high voltage)", qty: 1 },
      { item: "2-pole Lo Gain switch", qty: 1 },
      { item: "3-pin and 6-pin plugs and sockets, to join the two chassis", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
