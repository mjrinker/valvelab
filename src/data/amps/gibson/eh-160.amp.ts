/**
 * Gibson EH-160: transcribed from the one-page schematic Amps1/Gibson/EH/EH-160.pdf.
 *
 * An AC/DC amp with no power transformer. The sheet gives every part of one value the same number
 * (three R5s, two C2s…): we add a letter to tell them apart. Tube numbers are ours.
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

const flip = { mirror: true }; // with rot 180: upside down, plate at the bottom
const c5 = { pinNums: { P: "3", G: "5", K: "8" } };
const power = { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } };
const powerRole = (mate: string) => `One of four power tubes, in two parallel pairs working push-pull. This one is paired with ${mate}. Its screen runs at the full plate supply voltage.`;
const hot = "Circuit ground is wired straight to one side of the wall outlet.";
/** The four rectifier tubes: id and x position */
const rects: [string, number][] = [["V8", 420], ["V9", 560], ["V10", 700], ["V11", 840]];

const parts: Part[] = [
  /* ---- Input 1 ---- */
  c("jacksw", "J1", 70, 120, 0, "Input 1", "First input. Its switch grounds the tip with no plug. " + hot),
  gnd("GJ1s", 130, 100, 270),
  gnd("GJ1", 100, 170),
  c("pot", "R6A", 250, 160, 90, "500,000", "Volume control for input 1.", { panel: "Volume 1" }),
  gnd("GR6A", 250, 210),
  c("triode", "V1", 470, 160, 0, "6C5", "First stage for input 1. It shares its plate load and cathode resistor with V2, which mixes the two.", c5),

  /* ---- Inputs 2 and 3 ---- */
  c("jacksw", "J2", 70, 360, 0, "Input 2", "Second input. Its switch grounds the tip with no plug. " + hot),
  gnd("GJ2s", 130, 340, 270),
  gnd("GJ2", 100, 410),
  jn("JJ", 160, 360),
  c("jack", "J3", 70, 480, 0, "Input 3", "Third input, wired in parallel with the second. As drawn, input 2's switch grounds this one too unless a plug is in input 2. " + hot),
  gnd("GJ3", 100, 530),
  c("pot", "R6B", 250, 420, 90, "500,000", "Volume control for inputs 2 and 3.", { panel: "Volume 2" }),
  gnd("GR6B", 250, 470),
  c("triode", "V2", 470, 420, 0, "6C5", "First stage for inputs 2 and 3, sharing its plate load and cathode resistor with V1.", c5),
  jn("JK2", 470, 490),
  c("resistor", "R5A", 470, 540, 90, "5,000", "Cathode resistor shared by V1 and V2. Its first digit is smudged in the parts list: 5,000 as read, possibly 1,000.", { rating: "1W" }),
  gnd("GR5A", 470, 590),
  jn("JK2b", 560, 490),
  c("ecap", "C2A", 560, 540, 90, "10µF", "V1 and V2 cathode bypass.", { rating: "25V" }),
  gnd("GC2A", 560, 590),

  /* ---- Tone switch and driver ---- */
  jn("JN", 640, 350),
  c("resistor", "R2", 640, 430, 90, "1500", "Plate load shared by V1 and V2. The parts list prints 1500, which is very low for this job: 15,000 may be meant.", { rating: "1W" }),
  jn("JN2", 690, 350),
  c("switch", "S2", 750, 270, 0, "Tone", "Tone switch: closed, it brings in C4A and lets the lows through. The sheet doesn't name it."),
  c("capacitor", "C4A", 850, 300, 90, ".1µF", "Full-range coupling cap, in use with the tone switch closed.", { rating: "400V" }),
  c("capacitor", "C1", 760, 350, 0, ".00075µF", "Small mica coupling cap (750pF): passes only the highs.", { rating: "400V" }),
  jn("JG", 850, 350),
  c("resistor", "R1", 850, 420, 90, ".5 MEG", "V3 grid-leak resistor.", { rating: "1W" }),
  gnd("GR1", 850, 470),
  c("triode", "V3", 1010, 350, 0, "6C5", "Driver: feeds the power tubes through the transformer T1.", c5),
  jn("JK3", 1010, 410),
  c("resistor", "R3", 1010, 460, 90, "3000", "V3 cathode resistor.", { rating: "1W" }),
  gnd("GR3", 1010, 510),
  jn("JK3b", 1080, 410),
  c("ecap", "C2B", 1080, 460, 90, "10µF", "V3 cathode bypass.", { rating: "25V" }),
  gnd("GC2B", 1080, 510),
  jn("JP3", 1170, 270),
  c("resistor", "R4", 1170, 340, 90, "100,000", "V3 plate load.", { rating: "1W" }),
  c("capacitor", "C3", 1240, 270, 0, ".05µF", "Coupling cap to the driver transformer: keeps the plate current out of it.", { rating: "400V" }),
  c("xfmr", "T1", 1370, 350, 0, "Driver", "Driver transformer: gives the two sides of the output stage opposite signals, so no inverter tube is needed. The sheet gives no part number or ratio.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "SCT", "S2"], label: "Sec." }] }),

  /* ---- Bias battery and output stage ---- */
  jn("JS1", 1520, 210),
  c("capacitor", "C7A", 1520, 280, 90, ".001µF", "Rolls off the extreme highs of V4 and V6's side.", { rating: "400V" }),
  jn("JCT", 1520, 350),
  c("capacitor", "C7B", 1520, 420, 90, ".001µF", "Rolls off the extreme highs of V5 and V7's side.", { rating: "400V" }),
  jn("JS2", 1520, 490),
  c("block", "BT", 1680, 350, 0, "22½V C battery", "Battery that biases the output tubes' grids 22½ volts below ground. It plugs in through the speaker plug.", { blockPins: [{ name: "neg", side: "L", label: "−" }, { name: "pos", side: "R", label: "+" }] }),
  jn("JBG", 1780, 350),
  gnd("GBG", 1780, 380),
  jn("JKK", 1880, 350),
  jn("JR5", 1600, 210),
  c("resistor", "R5B", 1600, 140, 90, "5,000", "V6 grid stopper. Its first digit is smudged in the parts list: 5,000 as read, possibly 1,000.", { rating: "1W" }),
  jn("JR6", 1600, 490),
  c("resistor", "R5C", 1600, 560, 90, "5,000", "V7 grid stopper. Its first digit is smudged in the parts list: 5,000 as read, possibly 1,000.", { rating: "1W" }),
  c("pentode", "V4", 1880, 210, 0, "25B6", powerRole("V6"), power),
  c("pentode", "V5", 1880, 490, 180, "25B6", powerRole("V7"), { ...flip, ...power }),
  c("pentode", "V6", 2100, 60, 0, "25B6", powerRole("V4"), power),
  gnd("GV6", 2100, 120),
  c("pentode", "V7", 2100, 640, 180, "25B6", powerRole("V5"), { ...flip, ...power }),
  gnd("GV7", 2100, 580, 180),
  jn("JPa", 2100, -20),
  jn("JPb", 2100, 720),
  jn("JSa", 2220, 200),
  jn("JSC", 2220, 350),
  jn("JSb", 2220, 500),
  jn("JSd", 2220, 650),

  /* ---- Output transformer and speaker ---- */
  c("xfmr", "T2", 2410, 350, 0, "Output", "Output transformer, with a tapped secondary. The sheet gives no part number or impedances.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "TAP", "S2"], label: "Sec." }] }),
  c("spdt", "J4b", 2580, 340, 0, "J4 contacts", "Contacts on the extra-speaker jack J4. With nothing plugged in, the speaker runs from the whole secondary; a plug pushes it over to the tap, which suits two speakers in parallel. Read from a small drawing.", flip),
  jn("JSPa", 2670, 340),
  jn("JSPb", 2620, 390),
  c("speaker", "SPK", 2780, 370, 0, "Field coil", "Field-coil speaker. Its field L1 runs from the rectifiers. The sheet gives no size or voice coil impedance."),
  c("jack", "J4", 2780, 490, 0, "Ext. speaker", "Extra-speaker jack, in parallel with the amp's own speaker. The sheet doesn't name it.", flip),

  /* ---- Preamp supply ---- */
  jn("JB1", 1170, 700),
  jn("JB2", 1250, 700),
  c("ecap", "C6B", 1250, 760, 90, "24µF", "Filter cap for V1 to V3.", { rating: "200V" }),
  gnd("GC6B", 1250, 810),
  c("choke", "L3", 1360, 700, 0, "Choke", "Second filter choke, for V1 to V3. The sheet gives no value."),

  /* ---- Mains ---- */
  c("block", "AC", 80, 1230, 0, "AC plug", "2-prong plug for 110 volts AC or DC. One prong is circuit ground, so the jacks' sleeves are connected to the wall outlet. Never use this amp without an isolation transformer.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  gnd("GN", 160, 1270),
  c("switch", "S1", 160, 1130, 90, "On-off", "Power switch."),
  c("fuse", "F1", 160, 1050, 90, "?", "Mains fuse. The sheet draws only a circle with a wavy line in this lead, with no name or value: read as a fuse."),
  jn("JM1", 160, 1000),
  c("resistor", "R8", 160, 930, 90, "100", "Series resistor for 220V mains, on a plug that fits the voltage socket.", { rating: "100W" }),
  c("switch", "S3", 260, 930, 90, "110V", "The voltage socket: on 110V it's bridged, as shown by the closed link; for 220V the plug with R8 goes in its place."),
  jn("JM2", 260, 830),
  jn("JM3", 320, 830),
  jn("JM4", 320, 960),

  /* ---- Rectifiers ---- */
  ...rects.flatMap(([id, x]) => [
    c("rectifier", id, x, 890, 0, "25Z5", "One of four rectifier tubes, all in parallel: they pass only the positive half of the mains. The sheet prints no pin numbers: these are the 25Z5's standard ones.", { cathode: true, pinNums: { P1: "5", P2: "2", K: "3,4", F1: "1", F2: "6" } }),
    jn(`JA${id}`, x - 20, 830),
    ...(id === "V11" ? [] : [jn(`JB${id}`, x + 20, 830)]),
    ...(id === "V8" ? [] : [jn(`JC${id}`, x - 40, 1010)]),
  ]),

  /* ---- Heater strings ---- */
  c("block", "H1", 1020, 1200, 0, "6C5 heater", "Heater of one of the three 6C5s, last in the first string, after the four 25Z5s.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "R", label: "" }] }),
  gnd("GH1", 1100, 1230),
  c("block", "H2", 460, 1200, 0, "V4–V7 heaters", "Heaters of the four 25B6s in series, first in the second string.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "R", label: "" }] }),
  c("block", "H3", 630, 1200, 0, "6C5 heaters", "Heaters of the other two 6C5s in series, last in the second string.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "R", label: "" }] }),
  jn("JHG", 720, 1200),
  gnd("GHG", 720, 1230),
  c("capacitor", "C4B", 720, 1130, 90, ".1µF", "The only direct connection between circuit ground and the chassis, as the sheet notes.", { rating: "400V" }),
  c("block", "CH", 820, 1100, 0, "Chassis", "The metal chassis, kept apart from circuit ground.", { blockPins: [{ name: "c", side: "L", label: "" }] }),

  /* ---- Field coil and main filter ---- */
  jn("JF", 1250, 890),
  c("choke", "L1", 1250, 960, 90, "Spk. field", "The speaker's field coil, fed straight from the rectifiers rather than used as a filter choke. Its resistance is smudged: 750 as read.", { rating: "750Ω" }),
  jn("JFb", 1250, 1020),
  c("resistor", "R7", 1250, 1080, 90, "200", "In parallel with the pilot lamp, carrying part of the field's current.", { rating: "10W" }),
  c("lamp", "PL1", 1350, 1080, 90, "6V", "Pilot lamp, 6 volts, 150mA (smudged), lit by the field coil's current."),
  jn("JFg", 1250, 1140),
  gnd("GF", 1250, 1160),
  jn("JC5", 1440, 890),
  c("ecap", "C5", 1440, 960, 90, "48µF", "First filter cap.", { rating: "200V" }),
  gnd("GC5", 1440, 1010),
  c("choke", "L2", 1540, 890, 0, "Choke", "Main filter choke. The sheet gives no value."),
  jn("JB3", 1640, 890),
  c("ecap", "C6A", 1640, 960, 90, "24µF", "Second filter cap, for the output stage.", { rating: "200V" }),
  gnd("GC6A", 1640, 1010),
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
  // Inputs
  ...run("J1.T", [250, 120], "R6A.cw"),
  ...run("J1.SW", "GJ1s"),
  ...run("J1.S", "GJ1"),
  ...run("R6A.ccw", "GR6A"),
  ...run("R6A.w", "V1.G"),
  ...run("J2.T", "JJ", [250, 360], "R6B.cw"),
  ...run("J2.SW", "GJ2s"),
  ...run("J2.S", "GJ2"),
  ...run("J3.T", [160, 480], "JJ"),
  ...run("J3.S", "GJ3"),
  ...run("R6B.ccw", "GR6B"),
  ...run("R6B.w", "V2.G"),
  ...run("V2.K", "JK2", "R5A", "GR5A"),
  ...run("JK2", "JK2b", "C2A", "GC2A"),
  ...run("V1.K", [470, 240], [560, 240], "JK2b"),
  ...run("V1.P", [470, 80], [640, 80], "JN"),
  ...run("V2.P", [470, 350], "JN", "R2", [640, 700], "JB1"),
  // Tone switch and driver
  ...run("JN", "JN2", "C1", "JG", "V3.G"),
  ...run("JN2", [690, 270], "S2", [850, 270], "C4A", "JG"),
  ...run("JG", "R1", "GR1"),
  ...run("V3.K", "JK3", "R3", "GR3"),
  ...run("JK3", "JK3b", "C2B", "GC2B"),
  ...run("JK3b", [1300, 410], [1300, 360], "T1.P2"),
  ...run("V3.P", [1010, 270], "JP3", "C3", [1300, 270], [1300, 340], "T1.P1"),
  ...run("JP3", "R4", "JB1"),
  // Bias and output stage
  ...run("T1.S1", [1460, 330], [1460, 210], "JS1", "JR5", "V4.G1"),
  ...run("T1.S2", [1460, 370], [1460, 490], "JS2", "JR6", "V5.G1"),
  ...run("T1.SCT", "JCT", "BT.neg"),
  ...run("JS1", "C7A", "JCT", "C7B", "JS2"),
  ...run("BT.pos", "JBG", "JKK"),
  ...run("JBG", "GBG"),
  ...run("V4.K", "JKK", "V5.K"),
  ...run("JR5", "~R5B", [1600, 60], "V6.G1"),
  ...run("JR6", "R5C", [1600, 640], "V7.G1"),
  ...run("V6.K", "GV6"),
  ...run("V7.K", "GV7"),
  ...run("V4.P", [1880, -20], "JPa", "V6.P"),
  ...run("JPa", [2320, -20], [2320, 330], "T2.P1"),
  ...run("V5.P", [1880, 720], "JPb", "V7.P"),
  ...run("JPb", [2320, 720], [2320, 370], "T2.P2"),
  ...run("V6.G2", [2220, 50], "JSa", "JSC", "JSb", "JSd", [2220, 890], "JB3"),
  ...run("V4.G2", "JSa"),
  ...run("V5.G2", "JSb"),
  ...run("V7.G2", "JSd"),
  ...run("JSC", "T2.CT"),
  // Speaker
  ...run("T2.S1", "J4b.A"),
  ...run("T2.TAP", "J4b.B"),
  ...run("J4b.C", "JSPa", [2670, 350], "SPK.+"),
  ...run("JSPa", [2670, 490], "J4.T"),
  ...run("T2.S2", [2490, 370], [2490, 390], "JSPb", "SPK.-"),
  ...run("JSPb", [2620, 510], "J4.S"),
  // Preamp supply
  ...run("JB1", "JB2", "L3", [1640, 700], "JB3"),
  ...run("JB2", "C6B", "GC6B"),
  // Mains
  ...run("AC.L", [160, 1220], "S1.2"),
  ...run("AC.N", [160, 1240], "GN"),
  ...run("S1.1", "F1.2"),
  ...run("F1.1", "JM1", "R8.2"),
  ...run("R8.1", [160, 830], "JM2"),
  ...run("JM1", [260, 1000], "S3.2"),
  ...run("S3.1", "JM2", "JM3", "JAV8", "JBV8", "JAV9", "JBV9", "JAV10", "JBV10", "JAV11", [860, 830], "V11.P2"),
  // Rectifiers
  ...rects.flatMap(([id]) => [...run(`JA${id}`, `${id}.P1`), ...(id === "V11" ? [] : run(`JB${id}`, `${id}.P2`))]),
  ...run("V8.K", [380, 1010], "JCV9", "JCV10", "JCV11", [960, 1010], [960, 890], "JF"),
  ...run("V9.K", "JCV9"),
  ...run("V10.K", "JCV10"),
  ...run("V11.K", "JCV11"),
  // Heater strings
  ...run("JM3", "JM4", [410, 960], "V8.F1"),
  ...run("V8.F2", [430, 960], [550, 960], "V9.F1"),
  ...run("V9.F2", [570, 960], [690, 960], "V10.F1"),
  ...run("V10.F2", [710, 960], [830, 960], "V11.F1"),
  ...run("V11.F2", [850, 960], [920, 960], [920, 1200], "H1.a"),
  ...run("H1.b", [1100, 1200], "GH1"),
  ...run("JM4", [320, 1200], "H2.a"),
  ...run("H2.b", "H3.a"),
  ...run("H3.b", "JHG", "GHG"),
  ...run("JHG", "~C4B", "CH.c"),
  // Field coil and main filter
  ...run("JF", "L1", "JFb", "R7", "JFg", "GF"),
  ...run("JFb", [1350, 1020], "PL1", [1350, 1140], "JFg"),
  ...run("JF", "JC5", "L2", "JB3"),
  ...run("JC5", "C5", "GC5"),
  ...run("JB3", "C6A", "GC6A"),
];

const schematic: Schematic = {
  title: "Gibson EH-160",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 2290, y: 800, width: 540, text: "DANGER: there is no power transformer. Circuit ground, the jacks and a guitar's strings are connected straight to the wall outlet. Never use it without an isolation transformer." },
    { id: "a2", x: 2290, y: 900, width: 540, text: "The sheet gives parts of the same value the same number: the letters A, B and C are ours, and so are the tube, transformer, choke, switch and jack numbers." },
    { id: "a3", x: 2290, y: 990, width: 540, text: "The tubes' pin numbers aren't on the sheet: these are the standard ones. Heaters: 6C5 and 25B6 pins 2 and 7; 25Z5 pins 1 and 6." },
    { id: "a4", x: 2290, y: 1070, width: 540, text: "The 6-pin speaker plug carries the C battery's two leads, the voice coil and the field coil." },
  ],
};

const guide = standardBuildGuide({
  rectifier: "tube",
  rectifierTube: "25Z5s",
  bias: "fixed",
  powerTube: "25B6",
  powerTubeCount: 4,
  board: "tagstrip",
  extraSteps: [
    {
      title: "Bias battery",
      body: "The output tubes get their bias from a 22½V battery, positive to circuit ground. Fit it before the output tubes ever get plate voltage, and check its voltage every few months: a flat one lets the tubes overheat. Two small 12V batteries in series come close to the original.",
    },
    {
      title: "Field coil or a substitute",
      body: "The speaker's field is fed straight from the rectifiers and isn't part of the filter, so the amp also works with a permanent-magnet speaker and no field coil. The pilot lamp is in series with the field: give it its own supply, or leave it out.",
      warning: "The field coil's leads are connected to the mains. Insulate them well.",
    },
  ],
});
/** The usual steps assume a power transformer: these replace them */
const own: Record<string, AmpEntry["buildGuide"][number]> = {
  "Wire the mains and safety earth": {
    title: "Mains through an isolation transformer",
    body: "As drawn, one prong of the plug is circuit ground: the jack sleeves and the strings of a guitar plugged in are live whenever the plug is the wrong way round. Put a 120V isolation transformer (300VA or more) between the wall and the amp, inside the same enclosure, with a 3-prong cord, a fuse and the switch on its wall side. Bond the cord's earth to the chassis, and ground the circuit to the chassis on the transformer's amp side. C4B is then not needed.",
    warning: "Never run this amp straight from the wall, not even to test it. A live guitar string can kill. If you own an original, have a technician fit the transformer before you touch a guitar plugged into it.",
  },
  Heaters: {
    title: "Heater strings",
    body: "The heaters aren't in parallel: they're in two series strings across the mains, like old holiday lights. The first is the four 25Z5s and one 6C5, the second the four 25B6s and the other two 6C5s. If one tube's heater fails, its whole string goes out. Use only tubes with 0.3A heaters, and never pull a tube with the amp on.",
  },
  "Rectifier and power supply": {
    title: "Rectifiers and power supply",
    body: "Wire all the 25Z5 plates together to the mains lead and all their cathodes together: that is B+. Build the filter string as drawn, each electrolytic's + lead toward B+. Fit a bleeder resistor across the first filter cap, which makes draining safer.",
    warning: "A reversed electrolytic can vent or explode at power-up. Check every one.",
  },
  "First power-up (staged)": {
    title: "First power-up (staged)",
    body: "Use the isolation transformer and a light-bulb limiter. The heaters are in series, so the amp can't be tested with some tubes missing. 1) With the power off, check that each heater string isn't open, and that the bias battery's voltage reaches the output tubes' grids, negative to ground. 2) Fit all tubes, connect the speaker, switch on and watch that every tube's heater glows. 3) Measure B+: from 110V AC expect somewhere under 150V DC. If anything glows red other than the heaters, switch off at once.",
  },
};

const entry: AmpEntry = {
  slug: "gibson-eh-160",
  name: "EH-160",
  maker: "Gibson",
  family: "EH",
  code: "EH-160",
  years: "Late 1930s",
  era: "30s EH series",
  summary:
    "Gibson's AC/DC version of its electric Hawaiian amps, for places wired for direct current. It has no power transformer: eleven tubes run straight from a 110-volt outlet, with their heaters in two series strings. Two mixed volume channels, a tone switch and a transformer driver feed four 25B6s, biased by a 22½-volt battery. One side of the mains is circuit ground, so an original is dangerous to play without an isolation transformer.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page schematic, \"Gibson Model EH-160\", with a parts list and no date (the years are ours). The scan is very small (573 × 408 pixels). Check first: R5 (read as 5,000, its first digit is smudged and could be a 1; the sheet uses it three times); R2 (1500 as printed, very low for a plate load, maybe 15,000 in the amp); the field coil (read as 750 ohms) and the pilot lamp's current (read as 150mA). The sheet shows input 2's contact grounding the tip with no plug, which would also silence input 3, joined to it. J4, the extra-speaker jack, and its two contacts are read from a few pixels. The circle in the mains lead is read as a fuse. The sheet draws the voltage socket with R8 dashed in: it is shown here as a link across R8. It doesn't say which 6C5 is in which heater string. Electrolytics' polarity isn't marked. There are no voltages, pin numbers (the standard ones are used), or transformer and choke details. There is no layout.",
  sources: [{ file: "Amps1/Gibson/EH/EH-160.pdf", pages: "1", contains: ["schematic", "parts-list"] }],
  specs: {
    power: "≈ 10W (not on the sheet)",
    preamp: "3 × 6C5 (one is the driver)",
    powerTubes: "4 × 25B6 (parallel push-pull, battery bias)",
    rectifier: "4 × 25Z5 in parallel (half-wave, straight from the mains)",
    bias: "fixed",
    controls: "Two volumes, tone switch, power switch",
    speaker: "Field coil (size not on the sheet)",
    difficulty: 5,
    buildHours: "20–35",
    approxCost: "$500–900",
  },
  buildGuide: guide.map((s) => own[s.title] ?? s),
  biasing: {
    ...standardBiasing({ method: "fixed", tube: "25B6", tubeCount: 4, platePin: "3", cathodePin: "8", typicalGridBias: "−22½V" }),
    steps: [
      "The bias is a 22½V battery, so there is nothing to adjust: it only has to be fresh. Work on this amp only through an isolation transformer.",
      "With the amp off, measure from each 25B6 grid (pin 5) to circuit ground: about −22½V. No bias voltage means runaway current: don't switch on.",
      "With the amp on and warm, a 1Ω 1W resistor between each cathode (pin 8) and ground reads that tube's current: 1mV for each mA.",
      "Plate dissipation ≈ plate voltage × plate current. Compare it with the 25B6's rating on its data sheet, and check that the four tubes draw about the same.",
      "If the current is too high with a fresh battery, suspect a worn tube or a leaky coupling cap C3.",
    ],
  },
  mods: [
    {
      title: "Isolation transformer",
      body: "Feed the amp through a 120V isolation transformer of 300VA or more, earth the chassis and use a 3-prong cord. This isn't a tone mod: nobody should play the amp without it. It also lets you connect circuit ground to the chassis, which cuts hum.",
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    octal: 7,
    knobs: 2,
    extra: [
      { item: "6-pin tube socket (25Z5)", qty: 4 },
      { item: "120V isolation transformer, 300VA or more (not in the original)", qty: 1 },
      { item: "Input jacks, insulated from the chassis (two of them switched)", qty: 3 },
      { item: "Extra-speaker jack with two contacts", qty: 1 },
      { item: "6-pin speaker plug and socket", qty: 1 },
      { item: "Tone switch and power switch (SPST)", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
