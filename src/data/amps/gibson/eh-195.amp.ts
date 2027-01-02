/**
 * Gibson EH-195: only its vibrato circuit, transcribed from a one-page hand sketch, Amps1/Gibson/EH/EH-195.pdf.
 * The rest of the amp isn't in the source.
 *
 * The sketch numbers no parts: every reference designator is ours. It writes thousands as "M" (100M = 100K).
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

const parts: Part[] = [
  /* ---- Oscillator ---- */
  nl("NB", 400, 50, 270, "B+", "+110V"),
  jn("JB", 400, 80),
  c("resistor", "R1", 400, 140, 90, "50K", "V1 plate load (50M on the sketch)."),
  jn("JP", 400, 210),
  c("pentode", "V1", 400, 300, 0, "6SJ7", "Vibrato oscillator (phase shift): makes a slow wave at its plate.", { pinNums: { P: "8", G1: "4", G2: "6", K: "5" }, voltages: { P: "57V", G2: "36V", K: ".8V" } }),
  c("resistor", "R2", 520, 140, 90, "10K", "Upper half of the screen's voltage divider. The sketch prints \"10M\" (10K), but the voltages on it fit 100K better."),
  jn("JS", 520, 290),
  c("resistor", "R3", 520, 350, 90, "10K", "Lower half of the screen's voltage divider. The sketch prints \"10M\" (10K), but the voltages on it fit 100K better."),
  gnd("GR3", 520, 400),
  c("resistor", "R4", 400, 400, 90, "500", "V1 cathode resistor."),
  gnd("GR4", 400, 450),

  /* ---- Phase-shift network ---- */
  c("capacitor", "C1", 250, 210, 0, ".15µF", "First cap of the phase-shift network."),
  jn("JA", 40, 300),
  c("resistor", "R5", 40, 360, 90, "100K", "First phase-shift resistor (100M on the sketch)."),
  gnd("GR5", 40, 410),
  c("capacitor", "C2", 110, 300, 0, ".05µF", "Second cap of the phase-shift network."),
  jn("JN", 180, 300),
  c("resistor", "R6", 180, 360, 90, "50K", "Sets the fastest vibrato speed, in series with VR1 (50M on the sketch, its first digit written over)."),
  c("pot", "VR1", 200, 450, 270, "1 MEG", "Speed control, wired as a variable resistor with one end left open. The sketch doesn't name it.", { panel: "Speed" }),
  gnd("GVR1", 200, 500),
  c("capacitor", "C3", 250, 300, 0, ".01µF", "Third cap of the phase-shift network."),
  jn("JG", 320, 300),
  c("resistor", "R7", 320, 360, 90, "1.5 MEG", "V1 grid leak and last phase-shift resistor."),
  gnd("GR7", 320, 410),

  /* ---- Diode and output ---- */
  jn("JD", 640, 210),
  c("triode", "V2", 720, 300, 0, "6C5", "Used as a diode, with its grid tied to its plate: passes the oscillator's peaks on to C4.", { pinNums: { P: "3", G: "5", K: "8" } }),
  c("resistor", "R8", 720, 400, 90, "100K", "With C4 it smooths the vibrato wave (100M on the sketch)."),
  jn("JX", 720, 460),
  c("capacitor", "C4", 720, 520, 90, ".1µF", "Smoothing cap to ground."),
  gnd("GC4", 720, 570),
  nl("NOUT", 800, 460, 0, "To suppressor of 2nd 6J7", "+27V"),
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
  // Oscillator
  ...run("NB", "JB", "R1", "JP", "V1.P"),
  ...run("JB", [520, 80], "R2", "JS", "R3", "GR3"),
  ...run("V1.G2", "JS"),
  ...run("V1.K", "R4", "GR4"),
  // Phase-shift network
  ...run("JP", "~C1", [40, 210], "JA", "C2", "JN", "C3", "JG", "V1.G1"),
  ...run("JA", "R5", "GR5"),
  ...run("JN", "R6", "VR1.w"),
  ...run("VR1.cw", "GVR1"),
  ...run("JG", "R7", "GR7"),
  // Diode and output
  ...run("JP", "JD", [720, 210], "V2.P"),
  ...run("JD", [640, 300], "V2.G"),
  ...run("V2.K", "R8", "JX", "C4", "GC4"),
  ...run("JX", "NOUT"),
];

const schematic: Schematic = {
  title: "Gibson EH-195 vibrato circuit",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 980, y: 90, width: 480, text: "Only the vibrato circuit: the sketch doesn't show the rest of the amp. The output varies the gain of an amplifying tube, the second 6J7, through its suppressor grid." },
    { id: "a2", x: 980, y: 180, width: 480, text: "The sketch shows no ground symbol. The line that R3 to R5, VR1, R7 and C4 share is read as ground." },
    { id: "a3", x: 980, y: 250, width: 480, text: "Pin numbers aren't on the sketch: these are the standard ones. It doesn't show V1's own suppressor (pin 3), which normally goes to the cathode or ground." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-eh-195",
  name: "EH-195 Vibrato Circuit",
  maker: "Gibson",
  family: "EH",
  code: "EH-195",
  era: "40s EH series",
  summary:
    "Not a whole amp: just the vibrato circuit of Gibson's EH-195, from a hand sketch. A 6SJ7 oscillator makes a slow wave, a 6C5 wired as a diode passes its peaks on, and the result goes to the suppressor grid of a 6J7 in the amp, which turns that tube's gain up and down. The sketch also shows a simpler version with one tube, included here as a mod.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page hand sketch marked \"EH195\", with no date. It shows only the vibrato circuit, and nothing of the amp around it. Check first: the line taken as ground, which the sketch never marks; R2 and R3, which read as 10M (10K) but fit the sketch's own voltages better at 100K; and V1's plate voltage, read as 57V (it could be 47V). The three crosses on the sketch are read as the points that change in the one-tube version drawn beside it. The speed control isn't named. The sketch gives no pin numbers, and the era is ours. There is no layout.",
  sources: [{ file: "Amps1/Gibson/EH/EH-195.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "None (part of an amp)",
    preamp: "6SJ7 (oscillator), 6C5 (used as a diode)",
    powerTubes: "Not in the source",
    rectifier: "Not in the source",
    bias: "cathode",
    controls: "Vibrato speed (unnamed on the sketch)",
    speaker: "Not in the source",
    difficulty: 2,
    buildHours: "2–4",
    approxCost: "$40–80",
  },
  buildGuide: [
    {
      title: "Read the safety page first",
      body: "This circuit goes inside a tube amp. Discharge the amp's filter caps and check that they are empty before you work on it.",
      warning: "Tube amps hold several hundred volts, even after they're unplugged. That can kill you.",
    },
    {
      title: "What it connects to",
      body: "It needs about 110V DC, taken from the amp's supply through a dropping resistor and its own filter cap, 6.3V for the heaters (pins 2 and 7 on both tubes), and a preamp pentode with its suppressor grid on a pin of its own, such as a 6J7. That suppressor normally goes to the cathode or ground: disconnect it, and run it to this circuit's output.",
    },
    {
      title: "Build the oscillator",
      body: "Wire V1 and its phase-shift network as drawn, with V1's suppressor (pin 3) to its cathode. Keep the wiring away from the amp's input stage so it doesn't tick into the signal.",
    },
    {
      title: "Add the diode and output",
      body: "Tie the 6C5's grid and plate together, and run R8 and C4 from its cathode to the output as drawn.",
    },
    {
      title: "Check the voltages",
      body: "Power the amp up through a light-bulb limiter and compare V1's plate, screen and cathode with the schematic. Measured with a slow meter, the output should swing gently around 27V. If it sits still, the oscillator isn't running: try a fresh 6SJ7, then check C1 to C3. If the screen reads far from 36V, try 100K for R2 and R3.",
    },
  ],
  biasing: {
    method: "cathode",
    tube: "6SJ7",
    summary: "There is no output stage here and nothing to adjust: R4 sets the oscillator's current. You only check the voltages.",
    steps: ["Measure DC volts at V1: about 57V on the plate (pin 8), 36V on the screen (pin 6) and .8V on the cathode (pin 5).", "Measure the output: about 27V, or 8V for the one-tube version."],
  },
  mods: [
    {
      title: "One-tube version (from the sketch)",
      body: "The sketch shows this change beside the main circuit: leave out the 6C5 and R8, and feed the output from V1's plate through 500K instead. The output then sits at about 8V.",
      patch: {
        removeParts: ["V2", "R8"],
        changeParts: [{ id: "NOUT", set: { voltages: { net: "+8V" } } }],
        addParts: [c("resistor", "mod-1t-R", 720, 340, 90, "500K", "Feeds the vibrato wave straight from V1's plate. With C4 it smooths it.", { ref: "R9" })],
        addWires: [
          { id: "mod-1t-w1", a: "JD.j", b: "mod-1t-R.1", via: [[720, 210]] },
          { id: "mod-1t-w2", a: "mod-1t-R.2", b: "JX.j" },
        ],
      },
    },
  ],
  extraBom: [
    { item: "Octal tube socket", qty: 2 },
    { item: "Tag strip", qty: 1 },
    { item: "Knob", qty: 1 },
  ],
  schematic,
};

export default entry;
