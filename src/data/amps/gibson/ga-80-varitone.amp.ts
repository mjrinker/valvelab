/**
 * Gibson GA-80 Vari-Tone: transcribed from the one-page factory schematic Amps1/Gibson/GA/GA-80 Varitone.pdf,
 * a very low-resolution scan. The sheet numbers only the tubes; every other reference designator and the supply letters are ours.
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
const a7 = { P: "1", G: "2", K: "3" }; // 12AX7 halves
const b7 = { P: "6", G: "7", K: "8" };
const s9 = { P: "8", G1: "1", G2: "7", K: "3" };
const v6 = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "420V", G2: "360V", K: "30V" } };
const vt = { poles: 1, throws: 6, throwNames: ["1", "2", "3", "4", "5", "Tone"], link: "vt" };

/** Inputs and first stage of a channel; j, r and k are the first part numbers */
const channel = (n: number, y: number, j: number, r: number, k: number, half: string, pinNums: Record<string, string>, load: string): Part[] => [
  c("jacksw", `J${j}`, 60, y, 0, "Input 1", `Channel ${n} input 1. Its switch grounds the tip with no plug.`),
  c("jacksw", `J${j + 1}`, 60, y + 160, 0, "Input 2", `Channel ${n} input 2. With no plug, its switch joins the tip to R${r + 2}, which is then the grid leak for input 1.`),
  gnd(`GJ${j}`, 90, y + 40),
  gnd(`GSW${j}`, 120, y - 20, 180),
  gnd(`GJ${j + 1}`, 90, y + 200),
  c("resistor", `R${r}`, 250, y, 0, "56K", "Input 1 grid stopper and mixing resistor."),
  c("resistor", `R${r + 1}`, 250, y + 160, 0, "56K", "Input 2 grid stopper and mixing resistor."),
  c("resistor", `R${r + 2}`, 170, y + 90, 90, "1M", "Grid leak, through input 2's switch."),
  gnd(`GRa${n}`, 170, y + 50, 180),
  jn(`JG${n}`, 340, y),
  c("triode", `V1${half}`, 460, y, 0, "12AX7", `Channel ${n} input stage.`, { pinNums, voltages: { P: "127V", K: ".9V" } }),
  jn(`JK${n}`, 460, y + 60),
  c("resistor", `R${r + 3}`, 460, y + 110, 90, "1.5K", `V1${half} cathode resistor.`),
  gnd(`GRk${n}`, 460, y + 160),
  c("ecap", `C${k}`, 540, y + 110, 90, "20", `V1${half} cathode bypass.`),
  gnd(`GCk${n}`, 540, y + 160),
  jn(`JP${n}`, 540, y - 70),
  c("resistor", `R${r + 4}`, 540, y - 130, 90, load, `V1${half} plate load.`),
  nl(`NP${n}`, 540, y - 170, 270, "D"),
  c("capacitor", `C${k + 1}`, 620, y - 70, 0, ".022", `Channel ${n} coupling cap.`),
];
const half2M = "Half of the 2M Tone pot. The sheet draws one 2M pot with a fixed center tap; its two halves are drawn here as two 1M sections on one shaft.";

const parts: Part[] = [
  ...channel(1, 200, 1, 1, 1, "A", a7, "220K"),
  ...channel(2, 760, 3, 6, 3, "B", b7, "100K"),

  /* ---- Channel 1: Tone, Volume and pentode stage ---- */
  jn("JN1", 690, 130),
  c("capacitor", "C5", 820, 50, 0, "330pF", "Tone network: passes the highs."),
  c("pot", "VR1a", 760, 130, 0, "1M", half2M, { ...flip, panel: "Tone 1", link: "vr1" }),
  jn("JT1", 820, 130),
  c("pot", "VR1b", 880, 130, 0, "1M", half2M, { ...flip, panel: "", link: "vr1" }),
  c("capacitor", "C6", 820, 220, 90, ".01", "Tone network: takes the mids and highs to ground from the Tone pot's center tap."),
  gnd("GC6", 820, 270),
  jn("JO1", 960, 130),
  c("pot", "VR2", 1030, 200, 90, "1M", "Volume control, channel 1.", { panel: "Volume 1" }),
  gnd("GVR2", 1030, 250),
  c("pentode", "V2", 1180, 200, 0, "5879", "Channel 1 pentode stage. Its suppressor grid (pin 9) ties to the cathode.", { pinNums: s9, voltages: { P: "150V", G2: "20V", K: "1.10V" } }),
  jn("JK3", 1180, 260),
  c("resistor", "R11", 1180, 310, 90, "3.3K", "V2 cathode resistor."),
  gnd("GR11", 1180, 360),
  c("ecap", "C7", 1100, 310, 90, "20", "V2 cathode bypass."),
  gnd("GC7", 1100, 360),
  jn("JS2", 1270, 190),
  c("capacitor", "C8", 1270, 260, 90, ".047", "V2 screen bypass."),
  gnd("GC8", 1270, 310),
  c("resistor", "R12", 1270, 60, 90, "4.7M", "V2 screen resistor."),
  jn("JP3", 1180, 130),
  c("resistor", "R13", 1180, 60, 90, "470K", "V2 plate load."),
  jn("JD1", 1270, 10),
  nl("NC1", 1270, -10, 270, "C"),
  c("capacitor", "C9", 1360, 130, 0, ".01", "Channel 1's coupling cap to the mixing point."),
  c("resistor", "R14", 1450, 130, 0, "100K", "Channel 1's mixing resistor."),
  jn("JE", 1510, 200),
  c("resistor", "R15", 1510, 270, 90, "100K", "Channel 2's mixing resistor."),
  c("capacitor", "C10", 1510, 360, 90, ".0047", "One of two coupling caps in series from channel 2."),
  jn("JM1", 1510, 410),
  c("resistor", "R16", 1580, 410, 0, "1M", "To ground from between the coupling caps."),
  c("capacitor", "C11", 1510, 470, 90, ".0047", "One of two coupling caps in series from channel 2."),
  jn("JM2", 1510, 520),
  c("resistor", "R17", 1580, 520, 0, "1M", "To ground from between the coupling caps."),
  jn("JGm", 1630, 520),
  gnd("GR17", 1630, 550),
  c("capacitor", "C12", 1590, 200, 0, ".002", "Coupling cap to the phase inverter: small, so it trims the lows."),

  /* ---- Phase inverter ---- */
  jn("JG4", 1660, 200),
  c("resistor", "R18", 1660, 270, 90, "470K", "V4A grid leak, returned to the top of R20."),
  c("triode", "V4A", 1770, 200, 0, "12AX7", "Phase inverter (split load, or cathodyne): equal and opposite signals from its plate and cathode.", { pinNums: a7, voltages: { P: "255V", K: "46V" } }),
  c("resistor", "R19", 1770, 280, 90, "1.5K", "V4A bias resistor."),
  jn("JTL", 1770, 330),
  c("resistor", "R20", 1770, 390, 90, "47K", "V4A cathode load, equal to the plate load."),
  gnd("GR20", 1770, 440),
  jn("JP4", 1860, 130),
  c("resistor", "R21", 1860, 70, 90, "47K", "V4A plate load."),
  nl("NC2", 1860, 30, 270, "C"),
  c("capacitor", "C13", 1950, 130, 0, ".022", "Coupling cap to V5."),
  c("capacitor", "C14", 1950, 570, 0, ".022", "Coupling cap to V6."),

  /* ---- Output stage ---- */
  jn("JX", 2040, 130),
  jn("JY", 2040, 570),
  c("resistor", "R22", 2040, 230, 90, "470K", "V5 grid leak."),
  jn("JGM", 2040, 350),
  gnd("GGM", 2000, 350, 90),
  c("resistor", "R23", 2040, 470, 90, "470K", "V6 grid leak."),
  c("pentode", "V5", 2320, 130, 0, "6L6GB", "One of two push-pull power tubes, cathode biased.", v6),
  c("pentode", "V6", 2320, 570, 180, "6L6GB", "One of two push-pull power tubes, cathode biased.", { ...flip, ...v6 }),
  jn("JK5", 2320, 350),
  jn("JK5b", 2250, 350),
  c("resistor", "R24", 2250, 410, 90, "250Ω", "Cathode resistor shared by V5 and V6."),
  gnd("GR24", 2250, 460),
  jn("JK5c", 2170, 350),
  nl("NHK", 2170, 320, 270, "HTR CT"),
  c("ecap", "C15", 2170, 410, 90, "50", "Bypasses R24."),
  gnd("GC15", 2170, 460),
  c("resistor", "R25", 2390, 350, 0, "25K", "Loads the screen supply, which keeps the screens' voltage steadier."),
  jn("JS5", 2460, 350),
  nl("NB5", 2490, 350, 0, "B"),
  c("xfmr", "T2", 2680, 350, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  nl("NA5", 2590, 350, 180, "A"),
  jn("JSG", 2770, 380),
  gnd("GSG", 2770, 400),
  c("speaker", "SPK", 2860, 360, 0, "P15P", "Internal speaker, a 15-inch Jensen. The last letter of its number is hard to read."),

  /* ---- Channel 2: Vari-Tone switch, Tone and Volume ---- */
  c("mswitch", "SW1A", 750, 790, 0, "Vari-Tone", "Vari-Tone selector, signal section. Positions 1 to 5 connect the notch filter, a choke and one of five caps; the last one connects the Tone control instead. The sheet draws it as six two-pole switches in a chain.", { ...vt, panel: "" }),
  jn("JV0", 830, 700),
  jn("JV1", 830, 740),
  jn("JV2", 830, 760),
  jn("JV3", 830, 780),
  jn("JV4", 830, 800),
  c("choke", "L2", 920, 700, 0, "15 HY", "Vari-Tone choke: with the selected cap it makes a notch, a cut around one frequency."),
  jn("JC1", 1000, 700),
  jn("JC2", 1000, 750),
  jn("JC3", 1000, 800),
  jn("JC4", 1000, 850),
  c("capacitor", "C16", 1060, 700, 0, "?", "Vari-Tone cap, position 1. No readable value on the sheet."),
  c("capacitor", "C17", 1060, 750, 0, "?", "Vari-Tone cap, position 2. No readable value on the sheet."),
  c("capacitor", "C18", 1060, 800, 0, "?", "Vari-Tone cap, position 3. No readable value on the sheet."),
  c("capacitor", "C19", 1060, 850, 0, "?", "Vari-Tone cap, position 4. No readable value on the sheet."),
  c("capacitor", "C20", 1060, 900, 0, "?", "Vari-Tone cap, position 5. No readable value on the sheet."),
  c("capacitor", "C21", 1060, 950, 0, ".01", "Tone network: takes the mids and highs to ground from the Tone pot's center tap."),
  c("mswitch", "SW1B", 1230, 830, 0, "Vari-Tone", "Vari-Tone selector, ground section: grounds the cap for the selected position.", { ...vt, ...flip, panel: "" }),
  gnd("GVT", 1280, 830, 270),
  jn("JN2", 790, 1050),
  c("capacitor", "C22", 1010, 1000, 0, "330pF", "Tone network: passes the highs. Its value is unreadable here; it is taken to be the same as channel 1's C5."),
  c("pot", "VR3a", 860, 1050, 0, "1M", half2M, { ...flip, panel: "Tone 2", link: "vr3" }),
  jn("JT2", 920, 1050),
  c("pot", "VR3b", 980, 1050, 0, "1M", half2M, { ...flip, panel: "", link: "vr3" }),
  jn("JO2", 1070, 1050),
  jn("JO3", 1340, 640),
  c("pot", "VR4", 1430, 760, 90, "1M", "Volume control, channel 2.", { panel: "Volume 2" }),
  gnd("GVR4", 1430, 810),

  /* ---- Channel 2 pentode stage ---- */
  c("pentode", "V3", 1580, 760, 0, "5879", "Channel 2 pentode stage. Its suppressor grid (pin 9) ties to the cathode. The tremolo works on its screen.", { pinNums: s9, voltages: { P: "240V", G2: "20V", K: "1.35V" } }),
  jn("JK4", 1580, 820),
  c("resistor", "R26", 1580, 870, 90, "4.7K", "V3 cathode resistor."),
  gnd("GR26", 1580, 920),
  c("ecap", "C23", 1500, 870, 90, "20", "V3 cathode bypass."),
  gnd("GC23", 1500, 920),
  jn("JP5", 1580, 690),
  c("resistor", "R27", 1580, 630, 90, "220K", "V3 plate load."),
  nl("NC3", 1580, 590, 270, "C"),
  jn("JS3", 1680, 750),
  c("resistor", "R28", 1680, 670, 90, "6.8M", "V3 screen resistor."),
  nl("NC4", 1680, 630, 270, "C"),
  c("capacitor", "C24", 1470, 600, 90, ".0047", "Channel 2's coupling cap to the mixing point."),
  c("capacitor", "C25", 1680, 830, 90, ".047", "V3 screen bypass."),
  gnd("GC25", 1680, 880),
  jn("JS4", 1760, 750),
  c("capacitor", "C26", 1760, 830, 90, ".1", "Takes the tremolo signal to V3's screen."),
  c("resistor", "R29", 1840, 900, 0, "750K", "In series with the tremolo signal."),

  /* ---- Tremolo ---- */
  c("pot", "VR5", 1960, 900, 270, "250K", "Depth control for the tremolo, which works on channel 2 only.", { mirror: true, panel: "Depth" }),
  jn("JD5", 1960, 820),
  c("resistor", "R30", 1960, 760, 90, "330K", "Feeds the tremolo oscillator."),
  nl("NC5", 1960, 720, 270, "C"),
  c("ecap", "C27", 2050, 870, 90, "10", "Filter cap for the tremolo oscillator."),
  gnd("GC27", 2050, 920),
  jn("JPo", 1960, 1000),
  c("triode", "V4B", 1960, 1080, 0, "12AX7", "Tremolo oscillator.", { pinNums: b7, voltages: { P: "65V", K: ".4V" } }),
  jn("JK6", 1960, 1140),
  c("resistor", "R31", 1960, 1190, 90, "?", "V4B cathode resistor. The sheet gives no value."),
  gnd("GR31", 1960, 1240),
  c("ecap", "C28", 2040, 1190, 90, "20", "V4B cathode bypass."),
  gnd("GC28", 2040, 1240),
  c("capacitor", "C29", 2060, 1000, 0, ".033", "Tremolo phase-shift network."),
  jn("JF1", 2150, 1000),
  c("resistor", "R32", 2150, 1060, 90, "68K", "Tremolo phase-shift network: sets the highest speed."),
  c("pot", "VR6", 2150, 1150, 0, "500K", "Rate control: the tremolo's speed. One end is not connected.", { ...flip, panel: "Rate" }),
  c("switch", "SW2", 2220, 1210, 90, "Tremolo off", "Tremolo foot switch: open, it stops the tremolo.", { panel: "" }),
  gnd("GSW2", 2220, 1260),
  c("capacitor", "C30", 2230, 1000, 0, ".01", "Tremolo phase-shift network."),
  jn("JF2", 2310, 1000),
  c("resistor", "R33", 2310, 1070, 90, "560K", "Tremolo phase-shift network."),
  gnd("GR33", 2310, 1120),
  c("capacitor", "C31", 2390, 1000, 0, ".01", "Tremolo phase-shift network."),
  jn("JF3", 2470, 1000),
  c("resistor", "R34", 2470, 1070, 90, "2.2M", "V4B grid leak."),
  gnd("GR34", 2470, 1120),

  /* ---- Mains and power transformer ---- */
  c("acin", "AC", 700, 1560, 0, "117V AC", "3-prong AC cord. The plug also has a loose ground clip."),
  gnd("GAC", 690, 1610),
  c("switch", "SW3", 850, 1480, 0, "On-Off", "Mains switch.", { panel: "" }),
  c("fuse", "F1", 850, 1640, 0, "3A", "Mains fuse."),
  jn("JL", 910, 1480),
  jn("JN", 940, 1640),
  c("spdt", "SW4", 940, 1740, 0, "Polarity", "Polarity switch: connects C32 to one side of the mains or the other.", { ...flip, panel: "" }),
  c("capacitor", "C32", 1040, 1740, 0, ".01", "Mains to chassis noise cap (a \"death cap\"). Leave it out of any build."),
  gnd("GC32", 1090, 1740, 270),
  c("xfmr", "T1", 1180, 1560, 0, "Power", "Power transformer: primary with a shield; 5V rectifier winding; HV secondary (360V AC each side) with a grounded center tap; heater winding whose center tap goes to the power tubes' cathodes. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["F1", "F2"], label: "5V" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "360V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  gnd("GCT", 1260, 1550, 270),
  nl("NHa", 1280, 1600, 0, "HTR a"),
  nl("NHct", 1280, 1620, 0, "HTR CT"),
  nl("NHb", 1280, 1640, 0, "HTR b"),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V7", 1440, 1460, 180, "GZ-34", "Full-wave rectifier. Its cathode is tied to pin 8.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" }, voltages: { F1: "438V" } }),
  jn("JR", 1450, 1380),
  jn("JF0", 1560, 1380),
  c("ecap", "C33", 1560, 1440, 90, "20", "First filter (reservoir) cap."),
  gnd("GC33", 1560, 1490),
  c("choke", "L1", 1650, 1380, 0, "3 HY", "Filter choke."),
  jn("JNA", 1740, 1380),
  nl("NSA", 1740, 1350, 270, "A"),
  c("ecap", "C34", 1740, 1440, 90, "20", "Node A filter cap (output transformer)."),
  gnd("GC34", 1740, 1490),
  jn("JNA2", 1830, 1380),
  c("resistor", "R35", 1920, 1380, 0, "4K", "Dropping resistor from node A to node B."),
  jn("JNB", 2010, 1380),
  nl("NSB", 2010, 1350, 270, "B"),
  c("ecap", "C35", 2010, 1440, 90, "10", "Node B filter cap (power tube screens)."),
  gnd("GC35", 2010, 1490),
  c("resistor", "R36", 1920, 1580, 0, "33K", "Dropping resistor from node A to node C."),
  jn("JNC", 2010, 1580),
  nl("NSC", 2010, 1550, 270, "C"),
  c("ecap", "C36", 2010, 1640, 90, "10", "Node C filter cap (V2, V3 and V4)."),
  gnd("GC36", 2010, 1690),
  c("resistor", "R37", 2100, 1580, 0, "47K", "Dropping resistor from node C to node D."),
  jn("JND", 2190, 1580),
  nl("NSD", 2190, 1550, 270, "D"),
  c("ecap", "C37", 2190, 1640, 90, "10", "Node D filter cap (V1)."),
  gnd("GC37", 2190, 1690),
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

const channelWires = (n: number, y: number, j: number, r: number, k: number, half: string): Wire[] => [
  ...run(`J${j}.T`, `R${r}`, `JG${n}`, `V1${half}.G`),
  ...run(`J${j}.S`, `GJ${j}`),
  ...run(`J${j}.SW`, `GSW${j}`),
  ...run(`J${j + 1}.S`, `GJ${j + 1}`),
  ...run(`J${j + 1}.T`, `R${r + 1}`, [340, y + 160], `JG${n}`),
  ...run(`J${j + 1}.SW`, [170, y + 140], `~R${r + 2}`, `GRa${n}`),
  ...run(`V1${half}.K`, `JK${n}`, `R${r + 3}`, `GRk${n}`),
  ...run(`JK${n}`, [540, y + 60], `C${k}`, `GCk${n}`),
  ...run(`V1${half}.P`, [460, y - 70], `JP${n}`, `C${k + 1}`),
  ...run(`NP${n}`, `R${r + 4}`, `JP${n}`),
];

const wires: Wire[] = [
  ...channelWires(1, 200, 1, 1, 1, "A"),
  ...channelWires(2, 760, 3, 6, 3, "B"),
  // Channel 1: Tone, Volume and pentode stage
  ...run("C2.2", "JN1", "VR1a.ccw"),
  ...run("VR1a.w", [760, 90], [720, 90], [720, 130], "VR1a.ccw"),
  ...run("VR1a.cw", "JT1", "VR1b.ccw"),
  ...run("VR1b.w", [880, 90], [840, 90], [840, 130], "VR1b.ccw"),
  ...run("VR1b.cw", "JO1", [1030, 130], "VR2.cw"),
  ...run("JN1", [690, 50], "C5", [960, 50], "JO1"),
  ...run("JT1", "C6", "GC6"),
  ...run("VR2.ccw", "GVR2"),
  ...run("VR2.w", "V2.G1"),
  ...run("V2.K", "JK3", "R11", "GR11"),
  ...run("JK3", [1100, 260], "C7", "GC7"),
  ...run("V2.G2", "JS2", "C8", "GC8"),
  ...run("JS2", "~R12", "JD1", "NC1"),
  ...run("V2.P", "JP3", "C9", "R14", [1510, 130], "JE", "C12", "JG4", "V4A.G"),
  ...run("JP3", "~R13", [1180, 10], "JD1"),
  ...run("JE", "R15", "C10", "JM1", "C11", "JM2"),
  ...run("JM1", "R16", [1630, 410], "JGm", "GR17"),
  ...run("JM2", "R17", "JGm"),
  // Phase inverter
  ...run("JG4", "R18", [1660, 330], "JTL"),
  ...run("V4A.K", "R19", "JTL", "R20", "GR20"),
  ...run("V4A.P", [1770, 130], "JP4", "C13", "JX", "V5.G1"),
  ...run("NC2", "R21", "JP4"),
  ...run("JTL", [1860, 330], [1860, 570], "C14", "JY", "V6.G1"),
  // Output stage
  ...run("JX", "R22", "JGM", "R23", "JY"),
  ...run("JGM", "GGM"),
  ...run("V5.K", "JK5", "V6.K"),
  ...run("JK5", "JK5b", "R24", "GR24"),
  ...run("JK5b", "JK5c", "C15", "GC15"),
  ...run("JK5c", "NHK"),
  ...run("JK5", "R25", "JS5", "NB5"),
  ...run("V5.G2", [2460, 120], "JS5"),
  ...run("V6.G2", [2460, 580], "JS5"),
  ...run("NA5", "T2.CT"),
  ...run("V5.P", [2320, 60], [2610, 60], [2610, 330], "T2.P1"),
  ...run("V6.P", [2320, 640], [2610, 640], [2610, 370], "T2.P2"),
  ...run("T2.S1", "SPK.+"),
  ...run("T2.S2", [2770, 360], "JSG", "SPK.-"),
  ...run("JSG", "GSG"),
  // Channel 2: Vari-Tone switch, Tone and Volume
  ...run("C4.2", [690, 690], [690, 790], "SW1A.A"),
  ...run("SW1A.A1", "JV1"),
  ...run("SW1A.A2", "JV2"),
  ...run("SW1A.A3", "JV3"),
  ...run("SW1A.A4", "JV4"),
  ...run("SW1A.A5", [830, 820], "JV4", "JV3", "JV2", "JV1", "JV0", [830, 640], "JO3", [1430, 640], "VR4.cw"),
  ...run("JV0", "L2", "JC1", "C16", [1180, 700], [1180, 780], "SW1B.A1"),
  ...run("JC1", "JC2", "JC3", "JC4", [1000, 900], "C20", [1160, 900], [1160, 860], "SW1B.A5"),
  ...run("JC2", "C17", [1160, 750], [1160, 800], "SW1B.A2"),
  ...run("JC3", "C18", [1140, 800], [1140, 820], "SW1B.A3"),
  ...run("JC4", "C19", [1140, 850], [1140, 840], "SW1B.A4"),
  ...run("JT2", [920, 950], "C21", [1180, 950], [1180, 880], "SW1B.A6"),
  ...run("SW1B.A", "GVT"),
  ...run("SW1A.A6", [790, 840], "JN2", "VR3a.ccw"),
  ...run("VR3a.w", [860, 1020], [820, 1020], [820, 1050], "VR3a.ccw"),
  ...run("VR3a.cw", "JT2", "VR3b.ccw"),
  ...run("VR3b.w", [980, 1020], [940, 1020], [940, 1050], "VR3b.ccw"),
  ...run("VR3b.cw", "JO2", [1340, 1050], "JO3"),
  ...run("JN2", [790, 1000], "C22", [1070, 1000], "JO2"),
  ...run("VR4.ccw", "GVR4"),
  // Channel 2 pentode stage
  ...run("VR4.w", "V3.G1"),
  ...run("V3.K", "JK4", "R26", "GR26"),
  ...run("JK4", [1500, 820], "C23", "GC23"),
  ...run("V3.P", "JP5", [1470, 690], "~C24", [1470, 520], "JM2"),
  ...run("NC3", "R27", "JP5"),
  ...run("V3.G2", "JS3", "C25", "GC25"),
  ...run("NC4", "R28", "JS3", "JS4", "C26", [1760, 900], "R29", "VR5.w"),
  // Tremolo
  ...run("NC5", "R30", "JD5", "VR5.cw"),
  ...run("JD5", [2050, 820], "C27", "GC27"),
  ...run("VR5.ccw", "JPo", "V4B.P"),
  ...run("V4B.K", "JK6", "R31", "GR31"),
  ...run("JK6", [2040, 1140], "C28", "GC28"),
  ...run("JPo", "C29", "JF1", "C30", "JF2", "C31", "JF3", "R34", "GR34"),
  ...run("JF1", "R32", "VR6.w"),
  ...run("VR6.cw", [2220, 1150], "SW2", "GSW2"),
  ...run("JF2", "R33", "GR33"),
  ...run("JF3", [2540, 1000], [2540, 1310], [1870, 1310], [1870, 1080], "V4B.G"),
  // Mains and power transformer
  ...run("AC.E", "GAC"),
  ...run("AC.L", [760, 1550], [760, 1480], "SW3", "JL", [1050, 1480], [1050, 1550], "T1.P1"),
  ...run("AC.N", [760, 1570], [760, 1640], "F1", "JN", [1050, 1640], [1050, 1570], "T1.P2"),
  ...run("JL", "SW4.A"),
  ...run("JN", [940, 1690], [880, 1690], [880, 1750], "SW4.B"),
  ...run("SW4.C", "C32", "GC32"),
  ...run("T1.HVCT", "GCT"),
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", "NHct"),
  ...run("T1.H2", "NHb"),
  // Rectifier and filter string
  ...run("T1.HV1", [1420, 1530], "V7.P2"),
  ...run("T1.HV2", [1460, 1570], "V7.P1"),
  ...run("T1.F1", [1280, 1480], [1280, 1380], "JR"),
  ...run("T1.F2", [1310, 1500], [1310, 1400], [1430, 1400], "V7.F2"),
  ...run("V7.F1", "JR", "JF0", "L1", "JNA", "JNA2", "R35", "JNB"),
  ...run("JF0", "C33", "GC33"),
  ...run("NSA", "JNA", "C34", "GC34"),
  ...run("NSB", "JNB", "C35", "GC35"),
  ...run("JNA2", [1830, 1580], "R36", "JNC", "R37", "JND"),
  ...run("NSC", "JNC", "C36", "GC36"),
  ...run("NSD", "JND", "C37", "GC37"),
];

const schematic: Schematic = {
  title: "Gibson GA-80 Vari-Tone",
  parts,
  wires,
  annotations: [
    { id: "a0a", x: 20, y: 80, width: 100, text: "Channel 1" },
    { id: "a0b", x: 20, y: 670, width: 100, text: "Channel 2" },
    { id: "a0c", x: 2160, y: 940, width: 100, text: "Tremolo" },
    { id: "a1", x: 2320, y: 1400, width: 560, text: "HTR a and HTR b go to every tube heater except V7: 12AX7 pins 4 and 5 together, and 9; 5879 pins 4 and 5; 6L6GB pins 2 and 7. The winding's center tap sits on the power tubes' cathodes." },
    { id: "a2", x: 2320, y: 1500, width: 560, text: "Vari-Tone: positions 1 to 5 put a choke and one of five caps across channel 2's signal, each cutting around a different frequency. The Tone position connects a Tone control like channel 1's." },
    { id: "a3", x: 2320, y: 1600, width: 560, text: "The sheet numbers only the tubes. The other part numbers, supply letters and tube pin numbers are ours. Voltages are from its table, measured with a 20,000 ohm per volt meter." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-80-varitone",
  name: "GA-80 Vari-Tone",
  maker: "Gibson",
  family: "GA-80",
  code: "GA-80",
  years: "around 1959–1961",
  era: "60s GA series",
  summary:
    "A two-channel amp whose second channel has Gibson's Vari-Tone: a selector that puts a choke and one of five caps across the signal to cut around five different frequencies, or switches to a normal Tone control. Each channel has a 5879 pentode, the tremolo works on channel 2, and a cathode-biased pair of 6L6GBs drives a 15-inch Jensen.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a very low-resolution scan titled only \"GA-80\", with a Vari-Tone logo. Check first: the Vari-Tone's five caps C16 to C20 have no readable value and are shown as \"?\", as is R31. The tangle of switches there was traced as a two-pole, six-position selector, and its own Tone control as a copy of channel 1's. Each Tone control is read as a 2M pot with a fixed center tap and its wiper tied to one end; it is drawn as two linked 1M sections, which match it only at the ends of its travel. Doubtful values: R10 (100K as printed, but V1B's 127V suggests 220K, like R5), R28 (6.8M), R12 (4.7M), R26 (4.7K), R33 (560K), VR6 (500K), and the plate voltages of V2 (150V), V3 (240V) and V4B (65V). The speaker number is read as P15P. The years are an estimate.",
  sources: [{ file: "Amps1/Gibson/GA/GA-80 Varitone.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 25W (not on the sheet)",
    preamp: "2 × 12AX7, 2 × 5879",
    powerTubes: "2 × 6L6GB (push-pull, cathode bias)",
    rectifier: "GZ34",
    bias: "cathode",
    controls: "Channel 1: Tone, Volume. Channel 2: Vari-Tone selector, Tone, Volume. Tremolo: Depth, Rate. On-Off and Polarity switches",
    speaker: "1 × 15\" Jensen P15P (as read)",
    difficulty: 4,
    buildHours: "25–40",
    approxCost: "$700–1,000",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "GZ34",
    bias: "cathode",
    powerTube: "6L6GB",
    powerTubeCount: 2,
    board: "tagstrip",
    tremolo: "other",
    deathCap: true,
    extraSteps: [
      {
        title: "Heater center tap goes to the power tubes' cathodes",
        body: "The heater winding's center tap connects to the top of R24, not to ground. Don't also ground it: that would short out the cathode resistor and the power tubes would run far too hot.",
      },
      {
        title: "The Tone controls",
        body: "The original pots are 2M with a fixed center tap, which are hard to find. A dual 1M pot wired as drawn (VR1a and VR1b, VR3a and VR3b) covers the same range.",
      },
      {
        title: "Vari-Tone caps",
        body: "The sheet's values for C16 to C20 can't be read. Work them out by ear with a 15H choke: larger caps move the notch lower. Trying five values from about .001 to .22 covers the range.",
      },
      {
        title: "The part with no value",
        body: "V4B's cathode resistor R31 has no value on the sheet. Start with 1.5K to 3.3K and choose one that starts the tremolo reliably.",
      },
    ],
    finalNotes: "There is no negative feedback loop in this amp.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6L6GB",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 250,
    typicalPlate: "420V",
    typicalCathode: "30V",
  }),
  mods: [
    {
      title: "Remove the polarity switch and cap",
      body: "C32 connects the mains to the chassis. If it fails, it can put mains voltage on your guitar strings. With a grounded cord it does nothing useful: leave it and its switch out.",
      patch: { removeParts: ["C32", "GC32", "SW4"] },
    },
    {
      title: "Fuller lows",
      body: "C12 (.002) holds back the lows ahead of the phase inverter. A .01 in its place gives both channels a fuller sound.",
      patch: { changeParts: [{ id: "C12", set: { value: ".01", role: "Coupling cap to the phase inverter, now large enough to pass the lows." } }] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 3,
    noval: 4,
    knobs: 7,
    footswitch: true,
    extra: [
      { item: "Input jacks, switched", qty: 4 },
      { item: "Switch, 2 poles, 6 positions (Vari-Tone)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
