/**
 * Gibson GAV-1 vibrato unit: transcribed from the one-page factory schematic Amps1/Gibson/GA/GAV-1.pdf.
 * The sheet numbers only the tube halves (V1 to V6); every other reference designator is ours.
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
const flip = { mirror: true }; // with rot 180: upside down; with rot 90 on a pot: wiper right, cw lug at the bottom
const a = { P: "1", G: "2", K: "3" };
const b = { P: "6", G: "7", K: "8" };

const S = 380; // V3's cathode line
const N = 540; // phase network outputs
const L = 860; // oscillator line
const F = 1130; // filter string
const Y = 1280; // power transformer

const parts: Part[] = [
  /* ---- Input ---- */
  c("jack", "P1", 70, 200, 0, "To inst.", "Plug for the instrument, on the remote control box. The signal goes to the main unit through a shielded 15 ft cable.", { panel: "" }),
  gnd("GP1", 100, 250),
  jn("JG1", 210, 200),
  c("resistor", "R1", 210, 260, 90, "1M", "V1 grid leak."),
  gnd("GR1", 210, 310),
  c("triode", "V1", 340, 200, 0, "12AX7", "Gain stage.", { pinNums: a, voltages: { P: "80V", K: "0.9V" } }),
  jn("JK1", 340, 260),
  c("resistor", "R2", 340, 310, 90, "4.7K", "V1 cathode resistor."),
  gnd("GR2", 340, 350),
  c("ecap", "C1", 270, 310, 90, "20", "V1 cathode bypass."),
  gnd("GC1", 270, 350),
  jn("JP1", 440, 120),
  c("resistor", "R3", 440, 60, 90, "100K", "V1 plate load."),
  nl("NR3", 440, 10, 270, "B+3"),
  c("capacitor", "C2", 520, 120, 0, ".01", "Coupling cap to V3."),

  /* ---- Phase splitter ---- */
  jn("JG3", 600, 200),
  c("resistor", "R4", 600, 290, 90, "1M", "V3 grid leak."),
  c("triode", "V3", 740, 200, 0, "12AU7", "Splits the signal in two, with opposite phases at its plate and cathode, for the two phase shift networks.", { pinNums: a, voltages: { P: "76V", K: "25V" } }),
  c("resistor", "R5", 740, 290, 90, "2.2K", "Sets V3's bias."),
  jn("JS0", 600, S),
  jn("JS1", 740, S),
  c("resistor", "R6", 600, 450, 90, "22K", "V3 cathode load, equal to the plate load."),
  gnd("GR6", 600, 500),
  jn("JP3a", 840, 120),
  c("resistor", "R7", 840, 60, 90, "22K", "V3 plate load."),
  nl("NR7", 840, 10, 270, "B+3"),
  jn("JP3b", 1090, 120),

  /* ---- First phase shift network ---- */
  jn("JSa", 860, S),
  c("resistor", "R8", 860, 460, 90, "390K", "First phase shift network."),
  jn("JN1a", 860, N),
  c("resistor", "R9", 860, 620, 90, "150K", "First phase shift network."),
  gnd("GR9", 860, 670),
  jn("JSb", 950, S),
  c("capacitor", "C3", 950, 460, 90, ".0001", "First phase shift network. The value is faint on the sheet."),
  jn("JN1b", 950, N),
  c("capacitor", "C4", 950, 620, 90, "?", "First phase shift network. The value is unreadable on the sheet."),
  gnd("GC4", 950, 670),
  c("capacitor", "C5", 1180, 120, 0, ".0005", "First phase shift network, from V3's plate."),
  c("resistor", "R10", 1270, 120, 0, "68K", "First phase shift network, from V3's plate."),
  jn("JN1c", 1340, 120),
  c("capacitor", "C6", 1420, 120, 0, ".1", "Coupling cap to V5."),

  /* ---- Second phase shift network ---- */
  c("capacitor", "C7", 1090, 180, 90, ".002", "Second phase shift network, from V3's plate."),
  c("resistor", "R11", 1090, 290, 90, "68K", "Second phase shift network, from V3's plate."),
  jn("JSc", 1180, S),
  c("resistor", "R12", 1180, 460, 90, "390K", "Second phase shift network."),
  jn("JN2a", 1180, N),
  c("resistor", "R13", 1180, 620, 90, "150K", "Second phase shift network."),
  gnd("GR13", 1180, 670),
  c("capacitor", "C8", 1270, 460, 90, ".0005", "Second phase shift network. The value is smudged on the sheet."),
  jn("JN2b", 1270, N),
  c("capacitor", "C9", 1270, 620, 90, ".00075", "Second phase shift network. The value is smudged on the sheet."),
  gnd("GC9", 1270, 670),
  c("capacitor", "C10", 1400, N, 0, ".1", "Coupling cap to V6."),

  /* ---- Mixing stage ---- */
  jn("JG5", 1500, 120),
  c("resistor", "R14", 1500, 180, 90, "470K", "Feeds the vibrato signal to V5's grid."),
  jn("JA", 1500, 230),
  c("resistor", "R15", 1500, 280, 90, "1M", "V5 grid leak."),
  jn("JGc", 1500, 330),
  gnd("GGc", 1470, 330, 90),
  c("resistor", "R16", 1500, 380, 90, "1M", "V6 grid leak."),
  jn("JB", 1500, 430),
  c("resistor", "R17", 1500, 480, 90, "470K", "Feeds the vibrato signal to V6's grid."),
  jn("JG6", 1500, N),
  c("triode", "V5", 1740, 120, 0, "12AU7", "Mixing stage, first half. The vibrato signal turns V5 up while it turns V6 down, so the output slides from one phase to the other and back: that bends the pitch.", { pinNums: a, voltages: { P: "45V", K: "2.7V" } }),
  c("triode", "V6", 1740, N, 180, "12AU7", "Mixing stage, second half.", { ...flip, pinNums: b, voltages: { P: "45V", K: "2.7V" } }),
  jn("JK5", 1740, 330),
  jn("JK5b", 1690, 330),
  c("resistor", "R18", 1690, 380, 90, "2.2K", "Cathode resistor shared by V5 and V6."),
  gnd("GR18", 1690, 420),
  c("ecap", "C11", 1630, 380, 90, "20", "V5 and V6 cathode bypass."),
  gnd("GC11", 1630, 420),
  c("resistor", "R19", 1840, 190, 90, "15K", "Mixes V5's output with V6's."),
  jn("JO", 1840, 330),
  c("resistor", "R20", 1840, 460, 90, "15K", "Mixes V6's output with V5's."),
  jn("JO2", 1930, 330),
  c("resistor", "R21", 1930, 430, 90, "47K", "Plate load shared by V5 and V6."),
  nl("NR21", 1930, 490, 90, "B+2"),

  /* ---- Output ---- */
  c("capacitor", "C12", 2000, 330, 0, ".03", "Output filter: three caps and two resistors that keep the throb of the vibrato signal out of the amp."),
  jn("JF1o", 2070, 330),
  c("resistor", "R22", 2070, 400, 90, "100K", "Output filter."),
  gnd("GR22", 2070, 450),
  c("capacitor", "C13", 2140, 330, 0, ".03", "Output filter."),
  jn("JF2o", 2210, 330),
  c("resistor", "R23", 2210, 400, 90, "100K", "Output filter."),
  gnd("GR23", 2210, 450),
  c("capacitor", "C14", 2280, 330, 0, ".03", "Output filter."),
  c("resistor", "R24", 2360, 330, 0, "100K", "With R25, brings the signal back down to guitar level."),
  jn("JOu", 2430, 330),
  c("resistor", "R25", 2430, 400, 90, "6.8K", "With R24, brings the signal back down to guitar level."),
  gnd("GR25", 2430, 450),
  c("jack", "J1", 2570, 330, 0, "Output", "Output jack: to the amp's input.", { ...flip, panel: "" }),
  gnd("GJ1", 2540, 380),

  /* ---- Vibrato oscillator ---- */
  jn("JGo", 340, L),
  c("resistor", "R26", 340, L + 60, 90, "?", "V2 grid leak. The sheet gives no value."),
  gnd("GR26", 340, L + 100),
  c("capacitor", "C15", 410, L, 0, ".01", "Phase shift network of the oscillator: sets the vibrato speed."),
  jn("JY", 480, L),
  c("resistor", "R27", 480, L - 60, 90, "22K", "Limits how fast the vibrato can go."),
  c("pot", "VR2", 480, L - 150, 90, "500K", "Frequency (vibrato speed) control, wired as a variable resistor. It is in the remote control box.", { ...flip, panel: "Freq." }),
  jn("JSw", 480, L - 200),
  c("switch", "SW1", 480, L - 250, 90, "Vibrato on", "On-off switch in the remote control box. Open, it stops the oscillator.", { panel: "" }),
  gnd("GSW1", 480, L - 290, 180),
  c("capacitor", "C16", 550, L, 0, ".03", "Phase shift network of the oscillator."),
  jn("JXo", 620, L),
  c("resistor", "R28", 620, L + 60, 90, "56K", "Phase shift network of the oscillator."),
  gnd("GR28", 620, L + 100),
  c("capacitor", "C17", 690, L, 0, "?", "Phase shift network of the oscillator. The sheet's value has faded out."),
  jn("JPo", 760, L),
  c("triode", "V2", 760, L + 100, 0, "12AX7", "Vibrato oscillator.", { pinNums: b, voltages: { P: "82V" } }),
  gnd("GV2", 760, L + 160),
  jn("JPo2", 850, L),
  c("resistor", "R29", 850, L + 60, 90, "100K", "V2 plate load."),
  nl("NR29", 850, L + 110, 90, "B+1"),
  c("capacitor", "C18", 930, L, 0, ".1", "Coupling cap from the oscillator."),
  c("resistor", "R30", 1010, L, 0, "750K", "With VR1, sets how much vibrato signal reaches V4."),
  jn("JZ", 1090, L),
  c("capacitor", "C19", 1090, L + 60, 90, ".05", "Rounds off the vibrato signal."),
  gnd("GC19", 1090, L + 100),
  c("pot", "VR1", 1090, L - 80, 90, "1M", "Intensity control, wired as a variable resistor to ground: the higher its resistance, the deeper the vibrato. It is in the remote control box.", { panel: "Intensity" }),
  jn("JI", 1090, L - 120),
  gnd("GI", 1090, L - 130, 180),
  c("triode", "V4", 1220, L, 0, "12AU7", "Splits the vibrato signal in two, with opposite phases at its plate and cathode, for V5 and V6.", { pinNums: b, voltages: { P: "112V", K: "7.4V" } }),
  jn("JK4", 1220, L + 60),
  c("resistor", "R31", 1220, L + 110, 90, "22K", "V4 cathode load, equal to the plate load."),
  gnd("GR31", 1220, L + 150),
  jn("JP4", 1370, L - 80),
  c("resistor", "R32", 1370, L - 140, 90, "22K", "V4 plate load."),
  nl("NR32", 1370, L - 190, 270, "B+4"),
  c("capacitor", "C20", 1460, L - 160, 90, ".1", "Takes the vibrato signal from V4's plate to V6."),
  c("capacitor", "C21", 1580, L - 160, 90, ".1", "Takes the vibrato signal from V4's cathode to V5."),

  /* ---- Mains ---- */
  c("acin", "AC", 120, Y, 0, "117V AC", "AC cord, 50-60 cycles, drawn with two wires: fit a 3-prong cord with its earth on the chassis, as drawn here."),
  gnd("GAC", 110, Y + 50),
  c("fuse", "F1", 320, Y - 10, 0, "Fuse", "Mains fuse, drawn without a value."),
  c("switch", "SW2", 320, Y + 80, 0, "Power", "Mains switch.", { panel: "" }),
  c("xfmr", "T1", 720, Y, 0, "Power", "Power transformer, with a grounded shield: 117V primary, 117V secondary and 6.3V heater winding with a grounded center tap. The sheet gives no part number or lead colors.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "117V" }, { side: "R", pins: ["HV1", "HV2"], label: "117V" }, { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" }] }),
  nl("NHa", 800, Y, 0, "HTR a"),
  gnd("GHCT", 790, Y + 20, 270),
  nl("NHb", 800, Y + 40, 0, "HTR b"),
  nl("NLa", 1100, Y + 120, 180, "HTR a"),
  c("lamp", "LP1", 1150, Y + 120, 0, "Pilot", "Pilot lamp."),
  nl("NLb", 1200, Y + 120, 0, "HTR b"),

  /* ---- Rectifier and filters ---- */
  jn("JA1", 940, Y - 50),
  jn("JA2", 1030, Y - 50),
  c("diode", "D1", 940, Y - 100, 270, "Selenium", "Bridge rectifier: the sheet's sketch calls it a selenium rectifier and gives no type."),
  c("diode", "D2", 1030, Y - 100, 270, "Selenium", "Bridge rectifier."),
  c("diode", "D3", 940, Y, 270, "Selenium", "Bridge rectifier."),
  c("diode", "D4", 1030, Y, 270, "Selenium", "Bridge rectifier."),
  jn("JBr", 1030, F),
  jn("JBg", 980, Y + 40),
  gnd("GBr", 980, Y + 50),
  jn("JF0", 1140, F),
  c("ecap", "C22", 1140, F + 60, 90, "40", "First filter (reservoir) cap, at 150V."),
  gnd("GC22", 1140, F + 110),
  c("resistor", "R33", 1220, F, 0, "10K", "Dropping resistor."),
  jn("JF1", 1300, F),
  nl("NF1", 1300, F - 30, 270, "B+1", "+125V"),
  c("ecap", "C23", 1300, F + 60, 90, "40", "Second filter cap. It feeds the oscillator."),
  gnd("GC23", 1300, F + 110),
  c("resistor", "R34", 1390, F, 0, "4.7K", "Dropping resistor to V5 and V6."),
  jn("JF2", 1480, F),
  nl("NF2", 1480, F - 30, 270, "B+2", "+108V"),
  c("ecap", "C24", 1480, F + 60, 90, "20", "Filter cap for V5 and V6."),
  gnd("GC24", 1480, F + 110),
  c("resistor", "R35", 1570, F, 0, "?", "Dropping resistor to V1 and V3. The sheet gives no value."),
  jn("JF3", 1660, F),
  nl("NF3", 1660, F - 30, 270, "B+3", "+100V"),
  c("ecap", "C25", 1660, F + 60, 90, "20", "Filter cap for V1 and V3."),
  gnd("GC25", 1660, F + 110),
  nl("NF1b", 1800, F, 180, "B+1"),
  c("resistor", "R36", 1870, F, 0, "4.7K", "Dropping resistor to V4."),
  jn("JF4", 1960, F),
  nl("NF4", 1960, F - 30, 270, "B+4", "+119V"),
  c("ecap", "C26", 1960, F + 60, 90, "40", "Filter cap for V4."),
  gnd("GC26", 1960, F + 110),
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
  // Input
  ...run("P1.T", "JG1", "V1.G"),
  ...run("P1.S", "GP1"),
  ...run("JG1", "R1", "GR1"),
  ...run("V1.K", "JK1", "R2", "GR2"),
  ...run("JK1", [270, 260], "C1", "GC1"),
  ...run("V1.P", [340, 120], "JP1", "C2", [600, 120], "JG3", "V3.G"),
  ...run("NR3", "R3", "JP1"),
  // Phase splitter
  ...run("JG3", "R4", "JS0", "R6", "GR6"),
  ...run("V3.K", "R5", "JS1"),
  ...run("JS0", "JS1", "JSa", "JSb", "JSc", [1270, S], "C8", "JN2b", "C9", "GC9"),
  ...run("V3.P", [740, 120], "JP3a", "JP3b", "C5", "R10", "JN1c", "C6", "JG5", "V5.G"),
  ...run("NR7", "R7", "JP3a"),
  // Phase shift networks
  ...run("JSa", "R8", "JN1a", "R9", "GR9"),
  ...run("JSb", "C3", "JN1b", "C4", "GC4"),
  ...run("JN1a", "JN1b", [1030, N], [1030, 230], [1340, 230], "JN1c"),
  ...run("JP3b", "C7", "R11", [1090, N], "JN2a", "JN2b", "C10", "JG6", "V6.G"),
  ...run("JSc", "R12", "JN2a", "R13", "GR13"),
  // Mixing stage
  ...run("JG5", "R14", "JA", "R15", "JGc", "R16", "JB", "R17", "JG6"),
  ...run("JGc", "GGc"),
  ...run("JA", [1580, 230], "C21", [1580, L + 60], "JK4"),
  ...run("JB", [1460, 430], "C20", [1460, L - 80], "JP4"),
  ...run("V5.K", "JK5", "V6.K"),
  ...run("JK5", "JK5b", "R18", "GR18"),
  ...run("JK5b", [1630, 330], "C11", "GC11"),
  ...run("V5.P", [1740, 50], [1840, 50], "R19", "JO", "R20", [1840, 610], [1740, 610], "V6.P"),
  ...run("JO", "JO2", "R21", "NR21"),
  // Output
  ...run("JO2", "C12", "JF1o", "C13", "JF2o", "C14", "R24", "JOu", "J1.T"),
  ...run("JF1o", "R22", "GR22"),
  ...run("JF2o", "R23", "GR23"),
  ...run("JOu", "R25", "GR25"),
  ...run("J1.S", "GJ1"),
  // Oscillator
  ...run("V2.P", "JPo", "~C17", "JXo", "~C16", "JY", "~C15", "JGo", [290, L], [290, L + 140], [700, L + 140], [700, L + 100], "V2.G"),
  ...run("JGo", "R26", "GR26"),
  ...run("JXo", "R28", "GR28"),
  ...run("JY", "~R27", "VR2.cw"),
  ...run("VR2.ccw", "JSw", "~SW1", "GSW1"),
  ...run("VR2.w", [530, L - 150], [530, L - 200], "JSw"),
  ...run("V2.K", "GV2"),
  ...run("JPo", "JPo2", "C18", "R30", "JZ", "V4.G"),
  ...run("JPo2", "R29", "NR29"),
  ...run("JZ", "C19", "GC19"),
  ...run("JZ", "VR1.ccw"),
  ...run("VR1.cw", "JI", "GI"),
  ...run("VR1.w", [1140, L - 80], [1140, L - 120], "JI"),
  ...run("V4.K", "JK4", "R31", "GR31"),
  ...run("V4.P", [1220, L - 80], "JP4"),
  ...run("NR32", "R32", "JP4"),
  // Mains
  ...run("AC.E", "GAC"),
  ...run("AC.L", "F1", "T1.P1"),
  ...run("AC.N", [200, Y + 10], [200, Y + 80], "SW2", [620, Y + 80], [620, Y + 10], "T1.P2"),
  // Rectifier and filters
  ...run("T1.HV1", "JA1", "D1", [940, F], "JBr", "JF0", "R33", "JF1", "R34", "JF2", "R35", "JF3"),
  ...run("JA2", "D2", "JBr"),
  ...run("T1.HV2", [880, Y - 30], [880, Y + 90], [1110, Y + 90], [1110, Y - 50], "JA2"),
  ...run("D3.k", "JA1"),
  ...run("D4.k", "JA2"),
  ...run("D3.a", [940, Y + 40], "JBg", [1030, Y + 40], "D4.a"),
  ...run("JBg", "GBr"),
  ...run("JF0", "C22", "GC22"),
  ...[1, 2, 3].flatMap((i) => run(`NF${i}`, `JF${i}`, `C${22 + i}`, `GC${22 + i}`)),
  ...run("NF1b", "R36", "JF4", "C26", "GC26"),
  ...run("NF4", "JF4"),
  // Heaters
  ...run("T1.H1", "NHa"),
  ...run("T1.HCT", "GHCT"),
  ...run("T1.H2", "NHb"),
  ...run("NLa", "LP1", "NLb"),
];

const schematic: Schematic = {
  title: "Gibson GAV-1",
  parts,
  wires,
  annotations: [
    { id: "a0", x: 20, y: 640, width: 300, text: "The instrument plug, VR1, VR2 and SW1 are in a remote control box, on a 15 ft cable." },
    { id: "a1", x: 1720, y: 760, width: 700, text: "Heaters (HTR a and HTR b): 12AX7 and 12AU7 pins 4 and 5 to one side, 9 to the other. The winding's center tap is grounded. V1 and V2 share a 12AX7; V3 and V4, and V5 and V6, each share a 12AU7." },
    { id: "a2", x: 1720, y: 860, width: 700, text: "Voltages: to the chassis with a 20,000 ohms per volt meter, vibrato off, 117V AC line." },
    { id: "a3", x: 1720, y: 940, width: 700, text: "The sheet numbers only the tube halves, V1 to V6. All other part numbers, the supply labels and the tube pin numbers are ours." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-gav-1",
  name: "GAV-1 Vibrato Unit",
  maker: "Gibson",
  family: "GAV-1",
  code: "GAV-1",
  era: "50s GA series",
  summary:
    "A stand-alone tube vibrato, not an amp: it goes between the guitar and any amp's input. It makes two copies of the signal with different phase shifts and slides from one to the other and back, which bends the pitch. The Intensity and Frequency controls are in a remote box on a 15 ft cable.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page schematic titled only \"GAV-1\"; it has no date or product name, so \"Vibrato Unit\" and the 50s are ours. It is a worn, low-resolution copy. Four values are missing or unreadable and shown as \"?\": R26, R35, C4 and C17. Check first: C3 (.0001, faint), C8 (.0005) and C9 (.00075, could be .0075), all smudged; C16 (.03, its first digits are smudged, could be .05); R29 (100K, could be 120K); R6 and R7 (22K). R28 (56K) is drawn with its leads faded out and is read as going from the joint of C16 and C17 to ground. R8's and R12's first digits are written over (390K). The fuse and the selenium rectifier have no type. There is no wiring layout, only a sketch of where the parts sit.",
  sources: [{ file: "Amps1/Gibson/GA/GAV-1.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "None (an effect unit: guitar-level output)",
    preamp: "12AX7, 2 × 12AU7",
    powerTubes: "None",
    rectifier: "Solid-state (selenium bridge)",
    bias: "cathode",
    controls: "Intensity, Freq., vibrato on-off (all in the remote control box), power switch",
    speaker: "None: the output goes to an amplifier's input",
    difficulty: 3,
    buildHours: "12–20",
    approxCost: "$150–300",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "tubes",
    powerTubeCount: 1,
    board: "tagstrip",
    unloadedBPlus: "≈ 165V",
    extraSteps: [
      {
        title: "Fill in the missing values first",
        body: "The sheet has no readable value for R26, R35, C4 and C17. Find a clearer copy or an original unit before ordering parts: C4 and C17 set how the vibrato sounds and how fast it goes.",
      },
      {
        title: "Silicon instead of selenium",
        body: "Use four 1N4007 diodes in place of the selenium rectifier. They drop less voltage, so check the supply at C22 and raise R33 if it is much over 150V.",
      },
      {
        title: "Match V5 and V6",
        body: "Any difference between the two halves of this 12AU7 lets the vibrato signal through as a throb. R19 and R20 should match too.",
      },
    ],
  }).flatMap((s) => {
    if (s.title === "Output transformer and speaker") return [];
    if (s.title === "First power-up (staged)")
      return [{ ...s, body: "Use a light-bulb limiter. 1) No tubes: check for 6.3V AC at the heater pins, then for DC at C22 to C26. All read higher than the schematic with no tubes fitted. 2) Power off, drain the caps, fit the tubes and compare voltages with the schematic (±10–20%)." }];
    if (s.title === "Check the bias and play")
      return [{ ...s, title: "Check the voltages and play", body: "Follow the Biasing tab. Then plug in a guitar, take the output to an amp, and turn up Intensity with the vibrato switched on." }];
    return [s];
  }),
  biasing: {
    method: "cathode",
    summary: "There is no output stage and nothing to adjust: cathode resistors set each tube's current. You only check the voltages.",
    steps: [
      "Switch the vibrato off and measure DC volts at each cathode: 0.9V at V1, 25V at V3, 7.4V at V4 and 2.7V at V5 and V6.",
      "Check the plates: 80V at V1, 82V at V2, 76V at V3, 112V at V4 and 45V at V5 and V6. A plate at the full supply voltage means that the tube isn't conducting.",
    ],
    tube: "12AU7",
  },
  mods: [
    {
      title: "Louder output",
      body: "Changing R25 to 22K roughly triples the output level, for amps that need a stronger signal or if the unit sounds quieter than the guitar alone.",
      patch: { changeParts: [{ id: "R25", set: { value: "22K", role: "With R24, sets the output level, now about three times as strong." } }] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    noval: 3,
    knobs: 2,
    extra: [
      { item: "Output jack", qty: 1 },
      { item: "Guitar plug", qty: 1 },
      { item: "Remote control box", qty: 1 },
      { item: "15 ft cable: one shielded wire and two plain wires", qty: 1 },
    ],
  }).filter((x) => !x.item.startsWith("Speaker cabinet")),
  schematic,
};

export default entry;
