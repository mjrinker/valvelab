/**
 * Fender Deluxe Reverb, silverface with volume boost (Fender drawing 014641, dated 10-6-77),
 * transcribed from Amps1/Fender/Deluxe/SF.pdf (schematic only), voltages as printed.
 *
 * Fender drawings have no reference designators for the small parts; ours are assigned in signal
 * order. The drawing is laid out netlist-style: most connections go through net labels named after
 * the node (the source's boxed A-E nodes keep their letters).
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

const parts: Part[] = [];
const wires: Wire[] = [];
const byId = new Map<string, Part>();
let wn = 0;
let ln = 0;

const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => {
  const part: Part = { id, kind, x, y, rot, ...extra };
  parts.push(part);
  byId.set(id, part);
  return part;
};
const w = (a: string, b: string, extra: Partial<Wire> = {}) => wires.push({ id: `w${++wn}`, a, b, ...extra });

/* pin offsets (rot 0) for the symbols used with auto-placed labels */
const OFF: Record<string, Record<string, [number, number]>> = {
  resistor: { "1": [-30, 0], "2": [30, 0] },
  capacitor: { "1": [-30, 0], "2": [30, 0] },
  ecap: { "+": [-30, 0], "-": [30, 0] },
  pot: { cw: [-30, 0], ccw: [30, 0], w: [0, -20] },
  diode: { a: [-30, 0], k: [30, 0] },
  triode: { P: [0, -40], G: [-40, 0], K: [0, 40] },
  pentode: { P: [0, -40], G1: [-40, 0], G2: [40, -10], K: [0, 40] },
  rectifier: { P1: [-20, -40], P2: [20, -40], F1: [-10, 40], F2: [10, 40] },
  jack: { T: [30, 0], S: [30, 20] },
  jacksw: { T: [30, 0], S: [30, 20], SW: [30, -20] },
  switch: { "1": [-30, 0], "2": [30, 0] },
  fuse: { "1": [-30, 0], "2": [30, 0] },
  lamp: { "1": [-30, 0], "2": [30, 0] },
  choke: { "1": [-30, 0], "2": [30, 0] },
  spdt: { C: [-30, 0], A: [30, -10], B: [30, 10] },
};
const rotv = (dx: number, dy: number, rot: Rotation): [number, number] =>
  rot === 90 ? [-dy, dx] : rot === 180 ? [-dx, -dy] : rot === 270 ? [dy, -dx] : [dx, dy];

/** pin position and outward direction */
function pinAt(ref: string): { x: number; y: number; dx: number; dy: number } {
  const [id, pin] = ref.split(".");
  const part = byId.get(id)!;
  const [ox, oy] = rotv(...OFF[part.kind][pin], part.rot);
  const horiz = Math.abs(ox) >= Math.abs(oy);
  return { x: part.x + ox, y: part.y + oy, dx: horiz ? Math.sign(ox) : 0, dy: horiz ? 0 : Math.sign(oy) };
}
/** net label just outside a pin */
function L(ref: string, label: string, voltage?: string, dist = 20, nid?: string) {
  const a = pinAt(ref);
  const rot: Rotation = a.dx > 0 ? 0 : a.dx < 0 ? 180 : a.dy > 0 ? 90 : 270;
  const id = nid ?? `N${++ln}`;
  p("netlabel", id, a.x + a.dx * dist, a.y + a.dy * dist, rot, { label, voltages: voltage ? { net: voltage } : undefined });
  w(ref, `${id}.n`);
}
/** ground just outside a pin */
function G(ref: string, dist = 20) {
  const a = pinAt(ref);
  const id = `G${++ln}`;
  p("ground", id, a.x + a.dx * dist, a.y + a.dy * dist, 0);
  w(ref, `${id}.g`);
}

const D = "B+4";
const DV = undefined; // node D: no voltage printed

/* ================= Normal channel ================= */
p("jacksw", "J1", 60, 160, 0, { ref: "J1", value: "Normal 1", role: "Normal input 1 (high gain): 68K to the grid, 1M to ground. Its switch grounds the input with no plug." });
p("jacksw", "J2", 60, 300, 0, { ref: "J2", value: "Normal 2", role: "Normal input 2 (lower gain): 68K to the grid. With no plug in input 2 its switch ties it to input 1." });
L("J1.T", "N in1"); G("J1.S"); G("J1.SW");
L("J2.T", "N in2"); L("J2.SW", "N in1"); G("J2.S");
p("resistor", "R1", 200, 220, 90, { ref: "R1", value: "1M", role: "Normal input 1 grid-leak to ground." });
L("R1.1", "N in1"); G("R1.2");
p("resistor", "R2", 300, 120, 0, { ref: "R2", value: "68K", role: "Normal input 1 grid resistor." });
L("R2.1", "N in1"); L("R2.2", "V1a G");
p("resistor", "R3", 300, 300, 0, { ref: "R3", value: "68K", role: "Normal input 2 grid resistor." });
L("R3.1", "N in2"); L("R3.2", "V1a G");
p("triode", "V1a", 470, 200, 0, { ref: "V1a", value: "7025", role: "Normal channel first gain stage.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+180V", K: "+1.3V" } });
L("V1a.G", "V1a G"); L("V1a.P", "V1a P"); L("V1a.K", "V1a K");
p("resistor", "R4", 580, 280, 90, { ref: "R4", value: "1500", role: "V1a cathode resistor." });
L("R4.1", "V1a K"); G("R4.2");
p("ecap", "C1", 650, 280, 90, { ref: "C1", value: "25µF", rating: "25V", role: "V1a cathode bypass (printed 25-25)." });
L("C1.+", "V1a K"); G("C1.-");
p("resistor", "R5", 720, 200, 90, { ref: "R5", value: "100K", rating: "1W", role: "V1a plate load from node D." });
L("R5.1", D, DV); L("R5.2", "V1a P");
p("capacitor", "C2", 820, 120, 0, { ref: "C2", value: "250pF", role: "Treble cap: plate to the top of the treble pot." });
L("C2.1", "V1a P"); L("C2.2", "N tr");
p("resistor", "R6", 820, 280, 0, { ref: "R6", value: "100K", role: "Tone stack slope resistor." });
L("R6.1", "V1a P"); L("R6.2", "N x");
p("capacitor", "C3", 990, 120, 0, { ref: "C3", value: ".1µF", role: "Tone stack: to the bottom of the treble pot / top of the bass pot." });
L("C3.1", "N x"); L("C3.2", "N tb");
p("capacitor", "C4", 990, 280, 0, { ref: "C4", value: ".047µF", role: "Tone stack: to the bottom of the bass pot." });
L("C4.1", "N x"); L("C4.2", "N bb");
p("pot", "VR1", 1160, 120, 0, { ref: "VR1", value: "250K-J", role: "Treble control (250K, J taper): top from the 250pF, bottom to the bass pot, wiper to the volume." });
L("VR1.cw", "N tr"); L("VR1.ccw", "N tb"); L("VR1.w", "N vol");
p("pot", "VR2", 1160, 280, 0, { ref: "VR2", value: "250K-J", role: "Bass control (250K, J taper), wired as a variable resistor (wiper to the bottom end)." });
L("VR2.cw", "N tb"); L("VR2.ccw", "N bb"); L("VR2.w", "N bb");
p("resistor", "R7", 1330, 280, 90, { ref: "R7", value: "6800", role: "Tone stack resistor to ground." });
L("R7.1", "N bb"); G("R7.2");
p("pot", "VR3", 1330, 120, 0, { ref: "VR3", value: "999K", role: "Volume control (printed 999K HD): top from the treble wiper, bottom grounded, wiper to V1b's grid." });
L("VR3.cw", "N vol"); G("VR3.ccw"); L("VR3.w", "V1b G");
p("triode", "V1b", 1500, 200, 0, { ref: "V1b", value: "7025", role: "Normal channel second gain stage; its cathode shares the boxed-A 820/25µF network with V2b.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+180V", K: "+1.3V" } });
L("V1b.G", "V1b G"); L("V1b.P", "V1b P"); L("V1b.K", "A");
p("resistor", "R8", 1600, 200, 90, { ref: "R8", value: "100K", rating: "1W", role: "V1b plate load from node D." });
L("R8.1", D, DV); L("R8.2", "V1b P");
p("capacitor", "C5", 1700, 120, 0, { ref: "C5", value: ".047µF", role: "Normal channel output coupling cap." });
L("C5.1", "V1b P"); L("C5.2", "N out");
p("resistor", "R9", 1700, 280, 0, { ref: "R9", value: "220K", role: "Normal channel mixing resistor into the phase inverter input." });
L("R9.1", "N out"); L("R9.2", "PI in");

/* ================= Vibrato channel ================= */
p("jacksw", "J3", 60, 460, 0, { ref: "J3", value: "Vibrato 1", role: "Vibrato input 1 (high gain), wired like the Normal input 1." });
p("jacksw", "J4", 60, 600, 0, { ref: "J4", value: "Vibrato 2", role: "Vibrato input 2 (lower gain), wired like the Normal input 2." });
L("J3.T", "V in1"); G("J3.S"); G("J3.SW");
L("J4.T", "V in2"); L("J4.SW", "V in1"); G("J4.S");
p("resistor", "R10", 200, 520, 90, { ref: "R10", value: "1M", role: "Vibrato input 1 grid-leak to ground." });
L("R10.1", "V in1"); G("R10.2");
p("resistor", "R11", 300, 420, 0, { ref: "R11", value: "68K", role: "Vibrato input 1 grid resistor." });
L("R11.1", "V in1"); L("R11.2", "V2a G");
p("resistor", "R12", 300, 600, 0, { ref: "R12", value: "68K", role: "Vibrato input 2 grid resistor." });
L("R12.1", "V in2"); L("R12.2", "V2a G");
p("triode", "V2a", 470, 500, 0, { ref: "V2a", value: "7025", role: "Vibrato channel first gain stage.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+170V", K: "+1.3V" } });
L("V2a.G", "V2a G"); L("V2a.P", "V2a P"); L("V2a.K", "V2a K");
p("resistor", "R13", 580, 580, 90, { ref: "R13", value: "1500", role: "V2a cathode resistor." });
L("R13.1", "V2a K"); G("R13.2");
p("ecap", "C6", 650, 580, 90, { ref: "C6", value: "25µF", rating: "25V", role: "V2a cathode bypass (printed 25-25)." });
L("C6.+", "V2a K"); G("C6.-");
p("resistor", "R14", 720, 500, 90, { ref: "R14", value: "100K", rating: "1W", role: "V2a plate load from node D." });
L("R14.1", D, DV); L("R14.2", "V2a P");
p("capacitor", "C7", 820, 420, 0, { ref: "C7", value: "250pF", role: "Treble cap." });
L("C7.1", "V2a P"); L("C7.2", "V tr");
p("resistor", "R15", 820, 580, 0, { ref: "R15", value: "100K", role: "Tone stack slope resistor." });
L("R15.1", "V2a P"); L("R15.2", "V x");
p("capacitor", "C8", 990, 420, 0, { ref: "C8", value: ".1µF", role: "Tone stack: to the treble/bass pot junction." });
L("C8.1", "V x"); L("C8.2", "V tb");
p("capacitor", "C9", 990, 580, 0, { ref: "C9", value: ".047µF", role: "Tone stack: to the bottom of the bass pot." });
L("C9.1", "V x"); L("C9.2", "V bb");
p("pot", "VR4", 1160, 420, 0, { ref: "VR4", value: "250K-J", role: "Treble control (250K, J taper)." });
L("VR4.cw", "V tr"); L("VR4.ccw", "V tb"); L("VR4.w", "V vol");
p("pot", "VR5", 1160, 580, 0, { ref: "VR5", value: "250K-J", role: "Bass control (250K, J taper), wiper tied to its bottom end." });
L("VR5.cw", "V tb"); L("VR5.ccw", "V bb"); L("VR5.w", "V bb");
p("resistor", "R16", 1330, 580, 90, { ref: "R16", value: "6800", role: "Tone stack resistor to ground." });
L("R16.1", "V bb"); G("R16.2");
p("pot", "VR6", 1330, 420, 0, { ref: "VR6", value: "999K", role: "Volume control (printed 999K HD), wiper to V2b's grid. The push/pull boost switch (SW4) carries this pot's part number, 014031." });
L("VR6.cw", "V vol"); G("VR6.ccw"); L("VR6.w", "V2b G");
p("capacitor", "C10", 1480, 380, 0, { ref: "C10", value: "47pF", role: "Bright cap across the top of the volume pot and its wiper (vibrato channel only)." });
L("C10.1", "V vol"); L("C10.2", "V2b G");
p("triode", "V2b", 1500, 500, 0, { ref: "V2b", value: "7025", role: "Vibrato channel second gain stage; its cathode is node A, shared with V1b.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+170V", K: "+1.3V" } });
L("V2b.G", "V2b G"); L("V2b.P", "V2b P"); L("V2b.K", "A");
p("resistor", "R18", 1600, 660, 90, { ref: "R18", value: "820", role: "Shared cathode resistor for V1b and V2b (node A)." });
L("R18.1", "A", "+1.3V"); G("R18.2");
p("ecap", "C11", 1670, 660, 90, { ref: "C11", value: "25µF", rating: "25V", role: "Bypass for the shared node-A cathode resistor." });
L("C11.+", "A"); G("C11.-");
p("resistor", "R17", 1600, 500, 90, { ref: "R17", value: "100K", rating: "1W", role: "V2b plate load from node D." });
L("R17.1", D, DV); L("R17.2", "V2b P");
p("capacitor", "C12", 1700, 420, 0, { ref: "C12", value: ".022µF", role: "Vibrato channel output cap: feeds both the dry path (3.3M/10pF) and the reverb driver (500pF)." });
L("C12.1", "V2b P"); L("C12.2", "DRY");

/* ================= Reverb ================= */
p("capacitor", "C17", 140, 820, 0, { ref: "C17", value: "500pF", role: "Feeds the vibrato channel signal to the reverb driver." });
L("C17.1", "DRY"); L("C17.2", "V3 G");
p("resistor", "R27", 240, 900, 90, { ref: "R27", value: "1M", role: "Reverb driver grid resistor." });
L("R27.1", "V3 G"); G("R27.2");
p("triode", "V3a", 380, 880, 0, { ref: "V3a", value: "12AT7", role: "Reverb driver, first half (both halves in parallel).", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+410V", K: "+6.0V" } });
p("triode", "V3b", 520, 880, 0, { ref: "V3b", value: "12AT7", role: "Reverb driver, second half, in parallel with V3a.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+410V", K: "+6.0V" } });
L("V3a.G", "V3 G"); L("V3b.G", "V3 G"); L("V3a.P", "V3 P"); L("V3b.P", "V3 P"); L("V3a.K", "V3 K"); L("V3b.K", "V3 K");
p("resistor", "R28", 620, 980, 90, { ref: "R28", value: "680", role: "Reverb driver cathode resistor." });
L("R28.1", "V3 K"); G("R28.2");
p("xfmr", "TR4", 800, 860, 0, {
  ref: "TR4",
  value: "125A20B",
  role: "Reverb driver transformer TR4 (Fender 125A20B): 12AT7 plates to one end of the primary, node B at the other; the secondary drives the reverb unit input.",
  windings: [
    { side: "L", pins: ["P", "B"], label: "Primary" },
    { side: "R", pins: ["S1", "S2"], label: "Secondary" },
  ],
});
p("netlabel", "NTR4P", 730, 850, 180, { label: "V3 P" });
p("netlabel", "NTR4B", 730, 870, 180, { label: "B+2", voltages: { net: "+415V" } });
p("netlabel", "NTR4S", 870, 850, 0, { label: "REV in" });
p("ground", "GTR4", 870, 870, 0);
w("TR4.P", "NTR4P.n");
w("TR4.B", "NTR4B.n");
w("TR4.S1", "NTR4S.n");
w("TR4.S2", "GTR4.g");
p("switch", "SW4", 800, 960, 0, { ref: "SW4", value: "Boost", role: "Push/pull volume boost switch (014031): feeds the reverb driver transformer's output into the mixer grid through the 220K/1K divider. Closed = boost on." });
L("SW4.1", "REV in"); L("SW4.2", "BOOST");
p("block", "REV", 1040, 880, 0, { ref: "REV", value: "Reverb unit", role: "Reverb tank (dashed on the drawing), connected by shielded cables: input from TR4, output to the recovery grid.", blockPins: [{ name: "in", side: "L", label: "input" }, { name: "out", side: "R", label: "output" }] });
p("netlabel", "NREVi", 940, 880, 180, { label: "REV in" });
p("netlabel", "NREVo", 1140, 880, 0, { label: "V4a G" });
p("triode", "V4a", 1300, 880, 0, { ref: "V4a", value: "7025", role: "Reverb recovery stage (half of the 7025); its cathode shares node E with the mixer V4b.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+170V", K: "+1.3V" } });
L("V4a.G", "V4a G"); L("V4a.P", "V4a P"); L("V4a.K", "E");
p("resistor", "R23", 1200, 980, 90, { ref: "R23", value: "220K", role: "Recovery grid resistor to ground." });
L("R23.1", "V4a G"); G("R23.2");
p("capacitor", "C18", 1130, 980, 90, { ref: "C18", value: "2000pF", role: "Across the recovery grid resistor: trims the reverb's highs." });
L("C18.1", "V4a G"); G("C18.2");
p("jack", "J5", 1060, 1040, 0, { ref: "J5", value: "Reverb pedal", role: "Reverb pedal jack: the footswitch grounds the recovery grid to kill the reverb." });
L("J5.T", "V4a G"); G("J5.S");
p("switch", "FS1", 960, 1100, 0, { ref: "FS1", value: "Reverb pedal", role: "Footswitch in the reverb pedal (dashed on the drawing), across the pedal jack." });
L("FS1.1", "V4a G"); G("FS1.2");
p("resistor", "R24", 1400, 880, 90, { ref: "R24", value: "100K", rating: "1W", role: "Recovery plate load from node D." });
L("R24.1", D, DV); L("R24.2", "V4a P");
p("capacitor", "C15", 1500, 800, 0, { ref: "C15", value: ".003µF", role: "Recovery output cap to the reverb control." });
L("C15.1", "V4a P"); L("C15.2", "REV pot");
p("pot", "VR7", 1500, 960, 0, { ref: "VR7", value: "100K-L", role: "Reverb control (100K-L): top from the .003, bottom grounded, wiper through 470K to the mixer grid." });
L("VR7.cw", "REV pot"); G("VR7.ccw"); L("VR7.w", "REV mix");
p("resistor", "R25", 1660, 880, 90, { ref: "R25", value: "470K", role: "Reverb mixing resistor into the mixer grid." });
L("R25.1", "MIX"); L("R25.2", "REV mix");
p("resistor", "R26", 1300, 1080, 90, { ref: "R26", value: "820", role: "Shared cathode resistor for V4a and V4b (node E)." });
L("R26.1", "E", "+1.3V"); G("R26.2");
p("ecap", "C16", 1370, 1080, 90, { ref: "C16", value: "25µF", rating: "25V", role: "Bypass for the shared node-E cathode resistor." });
L("C16.+", "E"); G("C16.-");

/* ================= Mixer ================= */
p("resistor", "R19", 1840, 420, 90, { ref: "R19", value: "3.3M", role: "Dry vibrato-channel signal into the mixer grid." });
L("R19.1", "MIX"); L("R19.2", "DRY");
p("capacitor", "C13", 1910, 420, 90, { ref: "C13", value: "10pF", role: "Across the 3.3M (treble path)." });
L("C13.1", "MIX"); L("C13.2", "DRY");
p("resistor", "R20", 1840, 600, 90, { ref: "R20", value: "220K", role: "Mixer grid resistor: to ground through the 1K, where the boost signal is injected." });
L("R20.1", "MIX"); L("R20.2", "BOOST");
p("resistor", "R56", 1840, 740, 90, { ref: "R56", value: "1K", role: "Bottom of the mixer grid resistor to ground: the boost signal is developed here." });
L("R56.1", "BOOST"); G("R56.2");
p("triode", "V4b", 2040, 500, 0, { ref: "V4b", value: "7025", role: "Mixer stage: dry vibrato channel plus reverb; cathode at node E.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+180V", K: "+1.3V" } });
L("V4b.G", "MIX"); L("V4b.P", "V4b P"); L("V4b.K", "E");
p("resistor", "R21", 2140, 500, 90, { ref: "R21", value: "100K", rating: "1W", role: "Mixer plate load from node D." });
L("R21.1", D, DV); L("R21.2", "V4b P");
p("capacitor", "C14", 2240, 420, 0, { ref: "C14", value: ".1µF", role: "Mixer output cap to the vibrato node." });
L("C14.1", "V4b P"); L("C14.2", "VIB");
p("resistor", "R22", 2240, 580, 0, { ref: "R22", value: "220K", role: "From the vibrato node to the phase inverter input: the optocoupler shunts the reverb/vibrato signal here, ahead of this resistor, so the Normal channel has no vibrato." });
L("R22.1", "VIB"); L("R22.2", "PI in");

/* ================= Phase inverter ================= */
p("capacitor", "C19", 2440, 200, 0, { ref: "C19", value: ".01µF", role: "Coupling cap into the phase inverter." });
L("C19.1", "PI in"); L("C19.2", "V5a G");
p("triode", "V5a", 2620, 200, 0, { ref: "V5a", value: "12AT7", role: "Long-tail phase inverter, driven half.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+190V", K: "+90V" } });
p("triode", "V5b", 2620, 440, 0, { ref: "V5b", value: "12AT7", role: "Long-tail phase inverter, grid AC-coupled to the feedback node.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+180V", K: "+90V" } });
L("V5a.G", "V5a G"); L("V5a.P", "V5a P"); L("V5a.K", "PI K");
L("V5b.G", "V5b G"); L("V5b.P", "V5b P"); L("V5b.K", "PI K");
p("resistor", "R29", 2460, 320, 90, { ref: "R29", value: "330K", role: "PI grid resistor (driven side) to the tail tap." });
L("R29.1", "V5a G"); L("R29.2", "PI T", "+75.5V");
p("resistor", "R30", 2460, 540, 90, { ref: "R30", value: "330K", role: "PI grid resistor (other side) to the tail tap." });
L("R30.1", "V5b G"); L("R30.2", "PI T");
p("resistor", "R32", 2560, 640, 0, { ref: "R32", value: "680", role: "PI bias resistor: tail tap to the cathodes." });
L("R32.1", "PI T"); L("R32.2", "PI K");
p("resistor", "R31", 2380, 720, 0, { ref: "R31", value: "22K", role: "Tail resistor: tail tap to the feedback node." });
L("R31.1", "PI T"); L("R31.2", "FB");
p("capacitor", "C20", 2380, 440, 90, { ref: "C20", value: ".1µF", rating: "200V", role: "Couples the second PI grid to the feedback node (printed .1-200)." });
L("C20.1", "V5b G"); L("C20.2", "FB");
p("resistor", "R33", 2560, 800, 90, { ref: "R33", value: "47", role: "Feedback node to ground (bottom of the tail)." });
L("R33.1", "FB"); G("R33.2");
p("resistor", "R34", 2700, 720, 0, { ref: "R34", value: "820", role: "Negative feedback from the speaker output to the feedback node." });
L("R34.1", "FB"); L("R34.2", "SPKR");
p("resistor", "R35", 2740, 120, 90, { ref: "R35", value: "82K", role: "PI plate load (driven side) from node C." });
L("R35.1", "B+3", "+375V"); L("R35.2", "V5a P");
p("resistor", "R36", 2740, 360, 90, { ref: "R36", value: "100K", role: "PI plate load (other side) from node C." });
L("R36.1", "B+3", "+375V"); L("R36.2", "V5b P");
p("capacitor", "C21", 2860, 200, 0, { ref: "C21", value: ".1µF", role: "Coupling cap to V7." });
L("C21.1", "V5a P"); L("C21.2", "V7 g");
p("capacitor", "C22", 2860, 440, 0, { ref: "C22", value: ".1µF", role: "Coupling cap to V8." });
L("C22.1", "V5b P"); L("C22.2", "V8 g");
p("resistor", "R37", 2980, 290, 90, { ref: "R37", value: "220K", role: "V7 grid resistor, returned to the -35V bias line." });
L("R37.1", "V7 g"); L("R37.2", "BIAS", "-35V");
p("resistor", "R38", 2980, 540, 90, { ref: "R38", value: "220K", role: "V8 grid resistor, returned to the -35V bias line." });
L("R38.1", "V8 g"); L("R38.2", "BIAS", "-35V");
p("resistor", "R39", 3100, 200, 0, { ref: "R39", value: "1500", role: "V7 grid stopper." });
L("R39.1", "V7 g", undefined, 20, "NR39a"); L("R39.2", "V7 G1", undefined, 20, "NR39b");
p("resistor", "R40", 3100, 440, 0, { ref: "R40", value: "1500", role: "V8 grid stopper." });
L("R40.1", "V8 g", undefined, 20, "NR40a"); L("R40.2", "V8 G1", undefined, 20, "NR40b");

p("capacitor", "C35", 3150, 640, 90, { ref: "C35", value: "1200pF", role: "V7 grid to ground (after the grid stopper): keeps the output stage stable." });
L("C35.1", "V7 G1"); G("C35.2");
p("capacitor", "C36", 3260, 640, 90, { ref: "C36", value: "1200pF", role: "V8 grid to ground (after the grid stopper)." });
L("C36.1", "V8 G1"); G("C36.2");

/* ================= Output stage ================= */
p("pentode", "V7", 3300, 200, 0, { ref: "V7", value: "6V6GT", role: "Push-pull output tube, fixed bias.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+415V", G2: "+415V" } });
p("pentode", "V8", 3300, 440, 0, { ref: "V8", value: "6V6GT", role: "Push-pull output tube, fixed bias.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+415V", G2: "+415V" } });
L("V7.G1", "V7 G1", undefined, 20, "NV7G"); L("V7.P", "OT P1"); G("V7.K"); L("V7.G2", "V7 G2");
L("V8.G1", "V8 G1", undefined, 20, "NV8G"); L("V8.P", "OT P2"); G("V8.K"); L("V8.G2", "V8 G2");
p("resistor", "R41", 3460, 120, 90, { ref: "R41", value: "470", rating: "1W", role: "V7 screen resistor from node B." });
L("R41.1", "B+2", "+415V"); L("R41.2", "V7 G2");
p("resistor", "R42", 3460, 380, 90, { ref: "R42", value: "470", rating: "1W", role: "V8 screen resistor from node B." });
L("R42.1", "B+2", "+415V"); L("R42.2", "V8 G2");
p("xfmr", "OT", 3640, 320, 0, {
  ref: "TR3",
  value: "125A1A",
  rating: "push-pull",
  role: "Output transformer TR3 (Fender 125A1A).",
  windings: [
    { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
    { side: "R", pins: ["S1", "S2"], label: "Secondary" },
  ],
});
p("netlabel", "NOT1", 3570, 300, 180, { label: "OT P1" });
p("netlabel", "NOT2", 3570, 320, 180, { label: "B+1", voltages: { net: "+420V" } });
p("netlabel", "NOT3", 3570, 340, 180, { label: "OT P2" });
p("netlabel", "NOT4", 3710, 310, 0, { label: "SPKR" });
p("ground", "GOT", 3710, 330, 0);
p("jacksw", "J6", 3780, 480, 0, { ref: "J6", value: "Speaker", role: "Main speaker jack; its switch shorts the OT secondary with no plug (drawn as a shorting jack)." });
L("J6.T", "SPKR"); G("J6.S"); G("J6.SW");
p("jack", "J7", 3780, 620, 0, { ref: "J7", value: "Ext. spkr", role: "Extension speaker jack, in parallel." });
L("J7.T", "SPKR"); G("J7.S");
p("speaker", "SPK", 3960, 480, 0, { ref: "SPK", value: "8Ω", role: "8Ω speaker, plugged into the speaker jack." });

/* ================= Vibrato oscillator and optocoupler ================= */
p("triode", "V6a", 300, 1320, 0, { ref: "V6a", value: "7025", role: "Vibrato phase-shift oscillator.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+270V", K: "+2.1V" } });
L("V6a.G", "OSC c"); L("V6a.P", "OSC P"); L("V6a.K", "V6a K");
p("resistor", "R43", 300, 1460, 90, { ref: "R43", value: "2700", role: "Oscillator cathode resistor." });
L("R43.1", "V6a K"); G("R43.2");
p("ecap", "C23", 370, 1460, 90, { ref: "C23", value: "25µF", rating: "25V", role: "Oscillator cathode bypass." });
L("C23.+", "V6a K"); G("C23.-");
p("resistor", "R44", 420, 1240, 90, { ref: "R44", value: "220K", role: "Oscillator plate load from node B." });
L("R44.1", "B+2", "+415V"); L("R44.2", "OSC P");
p("capacitor", "C24", 540, 1240, 90, { ref: "C24", value: ".022µF", role: "First phase-shift cap." });
L("C24.1", "OSC a"); L("C24.2", "OSC P");
p("pot", "VR8", 660, 1240, 0, { ref: "VR8", value: "3M-RA", role: "Speed control (3M reverse audio), drawn as a rheostat in series with 100K to ground (unused end tied to the wiper here)." });
L("VR8.cw", "OSC a"); L("VR8.w", "SPD"); L("VR8.ccw", "SPD");
p("resistor", "R45", 780, 1300, 90, { ref: "R45", value: "100K", role: "In series with the speed control to ground." });
L("R45.1", "SPD"); G("R45.2");
p("capacitor", "C25", 140, 1160, 0, { ref: "C25", value: ".01µF", role: "Second phase-shift cap." });
L("C25.1", "OSC b"); L("C25.2", "OSC a");
p("capacitor", "C26", 120, 1320, 90, { ref: "C26", value: ".01µF", role: "Third phase-shift cap, to the oscillator grid." });
L("C26.1", "OSC b"); L("C26.2", "OSC c");
p("resistor", "R46", 140, 1520, 0, { ref: "R46", value: "1M", role: "Phase-shift resistor from node b to the pedal node." });
L("R46.1", "OSC d"); L("R46.2", "OSC b");
p("resistor", "R47", 140, 1620, 0, { ref: "R47", value: "1M", role: "Oscillator grid resistor to the pedal node." });
L("R47.1", "OSC d"); L("R47.2", "OSC c");
p("resistor", "R48", 360, 1640, 90, { ref: "R48", value: "2.2M", role: "From the pedal node to the bias supply's negative node, as drawn." });
L("R48.1", "OSC d"); L("R48.2", "BIAS raw");
p("jack", "J8", 500, 1520, 0, { ref: "J8", value: "Vibrato pedal", role: "Vibrato pedal jack: the footswitch grounds the pedal node to stop the oscillator." });
L("J8.T", "OSC d"); G("J8.S");
p("switch", "FS2", 520, 1660, 0, { ref: "FS2", value: "Vibrato pedal", role: "Footswitch in the vibrato pedal (dashed on the drawing), across the pedal jack." });
L("FS2.1", "OSC d"); G("FS2.2");
p("triode", "V6b", 980, 1320, 0, { ref: "V6b", value: "7025", role: "Neon-lamp driver; grid fed from the oscillator's phase-shift node b.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+345V", K: "+17.0V" } });
L("V6b.G", "OSC b", undefined, 20, "NV6bG"); L("V6b.P", "LAMP"); L("V6b.K", "V6b K");
p("resistor", "R49", 980, 1460, 90, { ref: "R49", value: "100K", role: "Lamp driver cathode resistor." });
L("R49.1", "V6b K"); G("R49.2");
p("ecap", "C27", 1050, 1460, 90, { ref: "C27", value: "5µF", rating: "50V", role: "Lamp driver cathode bypass (printed 5-50)." });
L("C27.+", "V6b K"); G("C27.-");
p("resistor", "R50", 1100, 1240, 90, { ref: "R50", value: "10M", role: "From the driver plate to node B." });
L("R50.1", "B+2", "+415V"); L("R50.2", "LAMP");
p("block", "OPTO", 1300, 1320, 0, {
  ref: "OPTO",
  value: "neon/LDR",
  role: "Vibrato optocoupler (\"roach\"): neon lamp from the driver plate, through 100K to node B; the light-dependent resistor runs from ground to the intensity wiper.",
  blockPins: [
    { name: "neon+", side: "L", label: "neon" },
    { name: "neon-", side: "L", label: "neon" },
    { name: "LDR1", side: "R", label: "LDR" },
    { name: "LDR2", side: "R", label: "LDR" },
  ],
});
p("netlabel", "NOP1", 1220, 1310, 180, { label: "LAMP" });
p("netlabel", "NOP2", 1220, 1330, 180, { label: "LAMP R" });
p("ground", "GOP", 1460, 1310, 0);
p("netlabel", "NOP4", 1430, 1370, 90, { label: "INT w" });
p("resistor", "R51", 1200, 1460, 90, { ref: "R51", value: "100K", role: "Neon lamp series resistor to node B." });
L("R51.1", "LAMP R"); L("R51.2", "B+2", "+415V");
p("pot", "VR9", 1560, 1320, 0, { ref: "VR9", value: "50K-RA", role: "Intensity control (50K reverse audio): top from the vibrato node, bottom grounded, wiper to the LDR." });
L("VR9.cw", "VIB"); G("VR9.ccw"); L("VR9.w", "INT w");

/* ================= Bias supply ================= */
p("resistor", "R52", 1800, 1240, 90, { ref: "R52", value: "470", rating: "1W", role: "Bias supply feed from the tap on the HV winding." });
L("R52.1", "BIAS tap"); L("R52.2", "BIAS d");
p("diode", "D1", 1800, 1380, 90, { ref: "D1", value: "Bias rectifier", role: "Half-wave bias rectifier, cathode towards the HV winding tap for a negative supply." });
L("D1.k", "BIAS d"); L("D1.a", "BIAS raw");
p("ecap", "C28", 1900, 1380, 270, { ref: "C28", value: "80µF", rating: "75V", role: "Bias filter cap (printed 80 / 75): positive end to ground." });
G("C28.+"); L("C28.-", "BIAS raw");
p("pot", "VR10", 2060, 1380, 0, { ref: "VR10", value: "10K-L", role: "Bias adjust (10K-L): one end on the negative supply, the other through 10K to ground; the wiper is the -35V bias line." });
L("VR10.cw", "BIAS raw"); L("VR10.ccw", "BIAS lo"); L("VR10.w", "BIAS", "-35V");
p("resistor", "R53", 2200, 1460, 90, { ref: "R53", value: "10K", role: "Bias pot to ground." });
L("R53.1", "BIAS lo"); G("R53.2");

/* ================= Mains and power supply ================= */
p("acin", "AC", 2400, 1240, 0, { ref: "AC", value: "120V 60Hz", role: "3-prong AC cord as drawn: white (neutral), black (line), green (earth) to the chassis." });
p("netlabel", "NAC1", 2460, 1230, 0, { label: "AC L" });
p("netlabel", "NAC2", 2460, 1250, 0, { label: "AC N" });
p("ground", "GAC", 2390, 1300, 0);
w("AC.L", "NAC1.n");
w("AC.N", "NAC2.n");
w("AC.E", "GAC.g");
p("block", "REC", 2400, 1420, 0, { ref: "REC", value: "AC receptacle", role: "Unswitched 3-prong AC outlet, wired across the incoming line.", blockPins: [{ name: "L", side: "R", label: "line" }, { name: "N", side: "R", label: "neutral" }, { name: "E", side: "R", label: "earth" }] });
p("netlabel", "NRC1", 2520, 1400, 0, { label: "AC L" });
p("netlabel", "NRC2", 2520, 1420, 0, { label: "AC N" });
p("ground", "GRC", 2500, 1450, 0);
w("REC.L", "NRC1.n");
w("REC.N", "NRC2.n");
w("REC.E", "GRC.g");
p("spdt", "SW2", 2620, 1540, 0, { ref: "SW2", value: "Ground switch", role: "Ground switch: connects the .047 cap to one side of the mains or the other. Omit with a grounded cord." });
L("SW2.A", "AC L"); L("SW2.B", "AC N"); L("SW2.C", "GS");
p("capacitor", "C29", 2500, 1640, 0, { ref: "C29", value: ".047µF", rating: "125VAC", role: "Line-to-chassis \"death cap\" on the ground switch: leave it out of a modern build with a grounded cord." });
L("C29.2", "GS"); G("C29.1");
p("switch", "SW1", 2700, 1160, 0, { ref: "SW1", value: "AC switch", role: "Power switch, in the line side after the fuse and thermal protector." });
L("SW1.1", "TP out"); L("SW1.2", "PRI1");
p("switch", "TP1", 2680, 1280, 0, { ref: "TP1", value: "010873", role: "CSA thermal protector (010873), normally closed. Note 4 on the drawing: used in some versions only." });
L("TP1.1", "FUSED"); L("TP1.2", "TP out");
p("fuse", "F1", 2680, 1400, 0, { ref: "F1", value: "2 AMP slo-blo", role: "Mains fuse, 2A slow-blow, in the black (line) lead." });
L("F1.1", "AC L"); L("F1.2", "FUSED");
p("xfmr", "PT", 2900, 1400, 0, {
  ref: "TR1",
  value: "125P23B",
  role: "Power transformer TR1 (Fender 125P23B; 125P33A on export models): 5V rectifier winding, 330-0-330V AC HV winding with grounded center tap and a bias tap, 6.3V heater winding.",
  windings: [
    { side: "L", pins: ["P1", "P2"], label: "Primary" },
    { side: "R", pins: ["F1", "F2"], label: "5V" },
    { side: "R", pins: ["HV1", "BT", "HVCT", "HV2"], label: "330-0-330V AC" },
    { side: "R", pins: ["H1", "H2"], label: "6.3V" },
  ],
});
p("netlabel", "NPT1", 2830, 1390, 180, { label: "PRI1" });
p("netlabel", "NPT2", 2830, 1410, 180, { label: "AC N" });
w("PT.P1", "NPT1.n");
w("PT.P2", "NPT2.n");
p("rectifier", "V9", 3200, 1300, 180, { ref: "V9", value: "5U4GB", role: "Full-wave rectifier; B+ from the filament (pin 8).", pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } });
L("V9.P1", "HV1"); L("V9.P2", "HV2"); L("V9.F1", "B+0"); L("V9.F2", "FIL");
p("lamp", "PL1", 3200, 1560, 0, { ref: "PL1", value: "Pilot light", role: "Pilot light on the 6.3V winding." });
L("PL1.1", "H1"); L("PL1.2", "H2");

p("ecap", "C30", 3420, 1300, 90, { ref: "C30", value: "16µF", rating: "450V", role: "First filter cap (one of two in parallel, after the standby switch)." });
L("C30.+", "B+1"); G("C30.-");
p("ecap", "C31", 3490, 1300, 90, { ref: "C31", value: "16µF", rating: "450V", role: "First filter cap (second of the parallel pair)." });
L("C31.+", "B+1"); G("C31.-");
p("switch", "SW3", 3420, 1460, 0, { ref: "SW3", value: "Standby", role: "Standby switch between the rectifier and the first filter caps / OT center tap." });
L("SW3.1", "B+0"); L("SW3.2", "B+1", "+420V");
p("choke", "TR2", 3620, 1460, 0, { ref: "TR2", value: "125C3A", role: "Filter choke TR2 (Fender 125C3A): from the OT center-tap node to node B." });
L("TR2.1", "B+1", "+420V"); L("TR2.2", "B+2", "+415V");
p("ecap", "C32", 3780, 1300, 90, { ref: "C32", value: "16µF", rating: "450V", role: "Node B filter cap: screens, reverb driver, vibrato." });
L("C32.+", "B+2", "+415V"); G("C32.-");
p("resistor", "R54", 3780, 1460, 0, { ref: "R54", value: "2.2K", rating: "1W", role: "Dropping resistor to node C." });
L("R54.1", "B+2"); L("R54.2", "B+3", "+375V");
p("ecap", "C33", 3940, 1300, 90, { ref: "C33", value: "16µF", rating: "450V", role: "Node C filter cap: phase inverter." });
L("C33.+", "B+3", "+375V"); G("C33.-");
p("resistor", "R55", 3940, 1460, 0, { ref: "R55", value: "10K", rating: "1W", role: "Dropping resistor to node D." });
L("R55.1", "B+3"); L("R55.2", D, DV);
p("ecap", "C34", 4100, 1300, 90, { ref: "C34", value: "16µF", rating: "450V", role: "Node D filter cap: all preamp plates." });
L("C34.+", D, DV); G("C34.-");

/* PT secondary labels */
p("netlabel", "NPT3", 2970, 1320, 0, { label: "B+0" });
p("netlabel", "NPT4", 2970, 1340, 0, { label: "FIL" });
p("netlabel", "NPT5", 2970, 1370, 0, { label: "HV1" });
p("netlabel", "NPTB", 2970, 1390, 0, { label: "BIAS tap" });
p("ground", "GPT", 2970, 1410, 0);
p("netlabel", "NPT6", 2970, 1430, 0, { label: "HV2" });
p("netlabel", "NPT7", 2970, 1460, 0, { label: "H1" });
p("netlabel", "NPT8", 2970, 1480, 0, { label: "H2" });
p("resistor", "R57", 3100, 1660, 90, { ref: "R57", value: "100", role: "Heater lead to ground (artificial center tap)." });
L("R57.1", "H1"); G("R57.2");
p("resistor", "R58", 3240, 1660, 90, { ref: "R58", value: "100", role: "Heater lead to ground (artificial center tap)." });
L("R58.1", "H2"); G("R58.2");

const schematic: Schematic = {
  title: "Fender Deluxe Reverb (1977, volume boost)",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 40, y: 0, width: 900, text: "Voltages as printed on Fender's schematic: read to ground with an electronic voltmeter, ±10%. All resistors 1/2W 10% and all caps at least 400V unless marked. Boxed letters on the drawing: A = V1b/V2b shared cathode, E = V4a/V4b shared cathode, B/C/D = supply nodes (B+2 +415V, B+3 +375V, B+4 = node D, no voltage printed)." },
    { id: "a2", x: 2400, y: 1790, width: 700, text: "6.3V heater winding: \"to all 6.3V heaters and pilot light\". 12AX7/12AT7/7025: pins 4+5 to one side, pin 9 to the other; 6V6GT pins 2 and 7." },
  ],
};

/* PT pins: label wiring done after the part list so the helper offsets stay simple */
w("PT.F1", "NPT3.n");
w("PT.F2", "NPT4.n");
w("PT.HV1", "NPT5.n");
w("PT.BT", "NPTB.n");
w("PT.HVCT", "GPT.g");
w("PT.HV2", "NPT6.n");
w("PT.H1", "NPT7.n");
w("PT.H2", "NPT8.n");
w("REV.in", "NREVi.n");
w("REV.out", "NREVo.n");
w("OPTO.neon+", "NOP1.n");
w("OPTO.neon-", "NOP2.n");
w("OPTO.LDR1", "GOP.g");
w("OPTO.LDR2", "NOP4.n", { via: [[1430, 1330]] });
w("OT.P1", "NOT1.n");
w("OT.CT", "NOT2.n");
w("OT.P2", "NOT3.n");
w("OT.S1", "NOT4.n");
w("OT.S2", "GOT.g");
p("netlabel", "NSPK", 3910, 460, 180, { label: "SPKR" });
p("ground", "GSPK", 3910, 500, 0);
w("SPK.+", "NSPK.n");
w("SPK.-", "GSPK.g");

const entry: AmpEntry = {
  slug: "fender-deluxe-reverb-sf",
  name: "Deluxe Reverb (1977, volume boost)",
  maker: "Fender",
  family: "Deluxe Reverb",
  code: "SF",
  years: "1977",
  era: "Silverface",
  summary:
    "The late-70s silverface Deluxe Reverb with a push/pull volume boost. The two channels, spring reverb, optocoupler vibrato and pair of fixed-bias 6V6GTs follow the blackface amp, with a 5U4GB rectifier, 1200pF caps on the output grids, a larger phase inverter input cap and a boost switch that feeds the reverb driver's output back into the mixer grid.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender drawing 014641 (dated 10-6-77), a low-resolution scan with no layout page. Uncertain readings: the phase inverter's bias resistor, partly erased, read as 680; the reverb driver's cathode resistor read as 680 (its 0 is broken); the voltage at the phase inverter's tail tap read as +75.5V; the volume pots are printed \"999K HD\" and the bass caps .047µF. The two 1200pF output grid caps sit after the 1500 grid stoppers, as drawn. The boost switch is drawn from the reverb transformer's secondary to the junction of the mixer's 220K and 1K; its part number (014031) is also printed by the vibrato channel's volume pot, so it is read as that pot's push/pull switch. The bias supply is drawn from its own tap on the high-voltage winding. The heater winding is drawn with a third, unconnected lead, not shown here. The thermal protector (010873) is \"used in some versions\" and is drawn here as a closed switch. Pin numbers are printed only for the rectifier: the others are the standard ones for each tube, not read from the source. No voltage is printed for node D. Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Deluxe/SF.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] },
  ],
  specs: {
    power: "≈ 22W",
    preamp: "2 × 7025 (channels), 1 × 7025 (reverb recovery + mixer), 1 × 12AT7 (reverb driver), 1 × 7025 (vibrato), 1 × 12AT7 (phase inverter)",
    powerTubes: "2 × 6V6GT (push-pull, fixed bias)",
    rectifier: "5U4GB",
    bias: "fixed",
    controls: "Normal: volume, treble, bass · Vibrato: volume (pull for boost), treble, bass, reverb, speed, intensity",
    speaker: "8Ω; extension speaker jack",
    difficulty: 4,
    buildHours: "35–50",
    approxCost: "$800–1300",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5U4GB",
    bias: "fixed",
    powerTube: "6V6GT",
    powerTubeCount: 2,
    board: "eyelet",
    reverb: true,
    tremolo: "opto",
    deathCap: true,
    extraSteps: [
      {
        title: "Bias supply",
        body: "The bias comes from the bias tap on the HV winding through 470Ω 1W and a diode, filtered by 80µF/75V (positive end to ground). The 10K-L pot with a 10K to ground sets the -35V on the 220K grid resistors. Check for negative voltage at both 6V6 grids (pin 5) before fitting the output tubes.",
        warning: "With no bias voltage the 6V6s run away: always confirm the negative bias before installing power tubes.",
      },
      {
        title: "Reverb and vibrato",
        body: "The 12AT7 driver's halves are in parallel into TR4; keep the shielded tank cables apart. The recovery stage feeds the reverb pot, mixed with the dry signal at V4b's grid. The vibrato's neon lamp is driven by the second 12AX7 half; its LDR shunts the reverb/vibrato signal to ground through the intensity pot, ahead of the 220K into the phase inverter.",
      },
    ],
    finalNotes: "Feedback runs from the speaker output through 820Ω to the 47Ω at the bottom of the PI tail. If the amp squeals at turn-on, swap the OT primary leads.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    adjust: "pot",
    typicalPlate: "+415V",
    typicalGridBias: "-35V",
  }),
  mods: [
    {
      title: "Remove the output grid caps",
      body: "Remove the two 1200pF caps (C35, C36) from the 6V6 grids to ground, as in the blackface AB763. They roll off highs and tame oscillation; if the amp squeals or runs hot without them, put them back and look at the lead dress first.",
      patch: { removeParts: ["C35", "C36"] },
    },
    { title: "No death cap", body: "The amp already has a 3-prong cord. Omit the ground switch (SW2) and its .047µF cap (C29): this is a safety upgrade, do it on every build." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 3,
    noval: 6,
    knobs: 9,
    footswitch: true,
    extra: [
      { item: "Switched input jacks", qty: 4 },
      { item: "Shorting speaker jack + extension speaker jack", qty: 2 },
      { item: "Pedal jack", qty: 1 },
      { item: "RCA jacks (reverb send/return)", qty: 2 },
      { item: "Reverb tank", qty: 1 },
      { item: "Reverb transformer 125A20B", qty: 1 },
      { item: "Filter choke 125C3A", qty: 1 },
      { item: "Vibrato optocoupler (neon/LDR)", qty: 1 },
      { item: "Push/pull switch on the vibrato volume pot (boost)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
