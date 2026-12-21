/**
 * Fender Deluxe AB763 (blackface Deluxe, no reverb) — transcribed from the original
 * Fender schematic (page 1) of Amps1/Fender/Deluxe/AB763 BF2.pdf, voltages as printed.
 *
 * Fender drawings have no reference designators; ours are assigned in signal order
 * (kept in step with the Deluxe Reverb AB763 entry, so some numbers are skipped).
 * Most connections go through net labels named after the node. The layout page
 * (page 2) is not transcribed yet: see verificationNote.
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
const DV = "+230V"; // node B on this drawing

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
p("triode", "V1a", 470, 200, 0, { ref: "V1a", value: "7025", role: "Normal channel first gain stage.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+170V", K: "+1.6V" } });
L("V1a.G", "V1a G"); L("V1a.P", "V1a P"); L("V1a.K", "V1a K");
p("resistor", "R4", 580, 280, 90, { ref: "R4", value: "1500", role: "V1a cathode resistor." });
L("R4.1", "V1a K"); G("R4.2");
p("ecap", "C1", 650, 280, 90, { ref: "C1", value: "25µF", rating: "25V", role: "V1a cathode bypass (printed 25-25)." });
L("C1.+", "V1a K"); G("C1.-");
p("resistor", "R5", 720, 200, 90, { ref: "R5", value: "100K", role: "V1a plate load from node B (+230V)." });
L("R5.1", D, DV); L("R5.2", "V1a P");
p("capacitor", "C2", 820, 120, 0, { ref: "C2", value: ".00025µF", role: "Treble cap (250pF): plate to the top of the treble pot." });
L("C2.1", "V1a P"); L("C2.2", "N tr");
p("resistor", "R6", 820, 280, 0, { ref: "R6", value: "100K", role: "Tone stack slope resistor." });
L("R6.1", "V1a P"); L("R6.2", "N x");
p("capacitor", "C3", 990, 120, 0, { ref: "C3", value: ".1µF", role: "Tone stack: to the bottom of the treble pot / top of the bass pot." });
L("C3.1", "N x"); L("C3.2", "N tb");
p("capacitor", "C4", 990, 280, 0, { ref: "C4", value: ".047µF", role: "Tone stack: to the bottom of the bass pot." });
L("C4.1", "N x"); L("C4.2", "N bb");
p("pot", "VR1", 1160, 120, 0, { ref: "VR1", value: "250K-A", role: "Treble control (250K-A): top from the 250pF, bottom to the bass pot, wiper to the volume." });
L("VR1.cw", "N tr"); L("VR1.ccw", "N tb"); L("VR1.w", "N vol");
p("pot", "VR2", 1160, 280, 0, { ref: "VR2", value: "250K-A", role: "Bass control (250K-A), wired as a variable resistor (wiper to the bottom end)." });
L("VR2.cw", "N tb"); L("VR2.ccw", "N bb"); L("VR2.w", "N bb");
p("resistor", "R7", 1330, 280, 90, { ref: "R7", value: "6800", role: "Tone stack resistor to ground." });
L("R7.1", "N bb"); G("R7.2");
p("pot", "VR3", 1330, 120, 0, { ref: "VR3", value: "1M-A", role: "Volume control (1M-A): top from the treble wiper, bottom grounded, wiper to V1b's grid." });
L("VR3.cw", "N vol"); G("VR3.ccw"); L("VR3.w", "V1b G");
p("triode", "V1b", 1500, 200, 0, { ref: "V1b", value: "7025", role: "Normal channel second gain stage; its cathode shares the boxed-C 820/25µF network with V2b.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+170V", K: "+1.6V" } });
L("V1b.G", "V1b G"); L("V1b.P", "V1b P"); L("V1b.K", "C");
p("resistor", "R8", 1600, 200, 90, { ref: "R8", value: "100K", role: "V1b plate load from node B (+230V)." });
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
p("triode", "V2a", 470, 500, 0, { ref: "V2a", value: "7025", role: "Vibrato channel first gain stage.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+170V", K: "+1.6V" } });
L("V2a.G", "V2a G"); L("V2a.P", "V2a P"); L("V2a.K", "V2a K");
p("resistor", "R13", 580, 580, 90, { ref: "R13", value: "1500", role: "V2a cathode resistor." });
L("R13.1", "V2a K"); G("R13.2");
p("ecap", "C6", 650, 580, 90, { ref: "C6", value: "25µF", rating: "25V", role: "V2a cathode bypass (printed 25-25)." });
L("C6.+", "V2a K"); G("C6.-");
p("resistor", "R14", 720, 500, 90, { ref: "R14", value: "100K", role: "V2a plate load from node B (+230V)." });
L("R14.1", D, DV); L("R14.2", "V2a P");
p("capacitor", "C7", 820, 420, 0, { ref: "C7", value: ".00025µF", role: "Treble cap (250pF)." });
L("C7.1", "V2a P"); L("C7.2", "V tr");
p("resistor", "R15", 820, 580, 0, { ref: "R15", value: "100K", role: "Tone stack slope resistor." });
L("R15.1", "V2a P"); L("R15.2", "V x");
p("capacitor", "C8", 990, 420, 0, { ref: "C8", value: ".1µF", role: "Tone stack: to the treble/bass pot junction." });
L("C8.1", "V x"); L("C8.2", "V tb");
p("capacitor", "C9", 990, 580, 0, { ref: "C9", value: ".047µF", role: "Tone stack: to the bottom of the bass pot." });
L("C9.1", "V x"); L("C9.2", "V bb");
p("pot", "VR4", 1160, 420, 0, { ref: "VR4", value: "250K-A", role: "Treble control (250K-A)." });
L("VR4.cw", "V tr"); L("VR4.ccw", "V tb"); L("VR4.w", "V vol");
p("pot", "VR5", 1160, 580, 0, { ref: "VR5", value: "250K-A", role: "Bass control (250K-A), wiper tied to its bottom end." });
L("VR5.cw", "V tb"); L("VR5.ccw", "V bb"); L("VR5.w", "V bb");
p("resistor", "R16", 1330, 580, 90, { ref: "R16", value: "6800", role: "Tone stack resistor to ground." });
L("R16.1", "V bb"); G("R16.2");
p("pot", "VR6", 1330, 420, 0, { ref: "VR6", value: "1M-A", role: "Volume control (1M-A), wiper to V2b's grid." });
L("VR6.cw", "V vol"); G("VR6.ccw"); L("VR6.w", "V2b G");
p("capacitor", "C10", 1330, 340, 0, { ref: "C10", value: "47pF", role: "Bright cap across the top of the volume pot and its wiper (vibrato channel only)." });
L("C10.1", "V vol"); L("C10.2", "V2b G");
p("triode", "V2b", 1500, 500, 0, { ref: "V2b", value: "7025", role: "Vibrato channel second gain stage; its cathode is node C, shared with V1b.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+170V", K: "+1.6V" } });
L("V2b.G", "V2b G"); L("V2b.P", "V2b P"); L("V2b.K", "C");
p("resistor", "R18", 1600, 660, 90, { ref: "R18", value: "820", role: "Shared cathode resistor for V1b and V2b (node C)." });
L("R18.1", "C", "+1.6V"); G("R18.2");
p("ecap", "C11", 1670, 660, 90, { ref: "C11", value: "25µF", rating: "25V", role: "Bypass for the shared node-A cathode resistor." });
L("C11.+", "C"); G("C11.-");
p("resistor", "R17", 1600, 500, 90, { ref: "R17", value: "100K", role: "V2b plate load from node B (+230V)." });
L("R17.1", D, DV); L("R17.2", "V2b P");
p("capacitor", "C12", 1700, 420, 0, { ref: "C12", value: ".1µF", role: "Vibrato channel output cap to the vibrato node." });
L("C12.1", "V2b P"); L("C12.2", "VIB");

p("resistor", "R22", 1840, 420, 0, { ref: "R22", value: "220K", role: "From the vibrato node to the phase inverter input: the optocoupler shunts the vibrato signal here, ahead of this resistor, so the Normal channel has no vibrato." });
L("R22.1", "VIB"); L("R22.2", "PI in");

/* ================= Phase inverter ================= */
p("capacitor", "C19", 2440, 200, 0, { ref: "C19", value: ".001µF", role: "Coupling cap into the phase inverter." });
L("C19.1", "PI in"); L("C19.2", "V3a G");
p("triode", "V3a", 2620, 200, 0, { ref: "V3a", value: "12AT7", role: "Long-tail phase inverter, driven half.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+180V", K: "+90V" } });
p("triode", "V3b", 2620, 440, 0, { ref: "V3b", value: "12AT7", role: "Long-tail phase inverter, grid AC-coupled to the feedback node.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+180V", K: "+90V" } });
L("V3a.G", "V3a G"); L("V3a.P", "V3a P"); L("V3a.K", "PI K");
L("V3b.G", "V3b G"); L("V3b.P", "V3b P"); L("V3b.K", "PI K");
p("resistor", "R29", 2460, 320, 90, { ref: "R29", value: "1M", role: "PI grid resistor (driven side) to the tail tap." });
L("R29.1", "V3a G"); L("R29.2", "PI T", "+88.5V");
p("resistor", "R30", 2460, 540, 90, { ref: "R30", value: "1M", role: "PI grid resistor (other side) to the tail tap." });
L("R30.1", "V3b G"); L("R30.2", "PI T");
p("resistor", "R32", 2560, 640, 0, { ref: "R32", value: "470", role: "PI bias resistor: tail tap to the cathodes." });
L("R32.1", "PI T"); L("R32.2", "PI K");
p("resistor", "R31", 2380, 720, 0, { ref: "R31", value: "22K", role: "Tail resistor: tail tap to the feedback node." });
L("R31.1", "PI T"); L("R31.2", "FB");
p("capacitor", "C20", 2380, 440, 90, { ref: "C20", value: ".1µF", rating: "200V", role: "Couples the second PI grid to the feedback node (printed .1-200)." });
L("C20.1", "V3b G"); L("C20.2", "FB");
p("resistor", "R33", 2560, 800, 90, { ref: "R33", value: "47", role: "Feedback node to ground (bottom of the tail)." });
L("R33.1", "FB"); G("R33.2");
p("resistor", "R34", 2700, 720, 0, { ref: "R34", value: "820", role: "Negative feedback from the speaker output to the feedback node." });
L("R34.1", "FB"); L("R34.2", "SPKR");
p("resistor", "R35", 2740, 120, 90, { ref: "R35", value: "82K", rating: "5%", role: "PI plate load (driven side) from the +340V node." });
L("R35.1", "B+3", "+340V"); L("R35.2", "V3a P");
p("resistor", "R36", 2740, 360, 90, { ref: "R36", value: "100K", rating: "5%", role: "PI plate load (other side) from the +340V node." });
L("R36.1", "B+3", "+340V"); L("R36.2", "V3b P");
p("capacitor", "C21", 2860, 200, 0, { ref: "C21", value: ".1µF", role: "Coupling cap to V5." });
L("C21.1", "V3a P"); L("C21.2", "V5 g");
p("capacitor", "C22", 2860, 440, 0, { ref: "C22", value: ".1µF", role: "Coupling cap to V6." });
L("C22.1", "V3b P"); L("C22.2", "V6 g");
p("resistor", "R37", 2980, 290, 90, { ref: "R37", value: "220K", rating: "5%", role: "V5 grid resistor, returned to the -35V bias line." });
L("R37.1", "V5 g"); L("R37.2", "BIAS", "-35V");
p("resistor", "R38", 2980, 540, 90, { ref: "R38", value: "220K", rating: "5%", role: "V6 grid resistor, returned to the -35V bias line." });
L("R38.1", "V6 g"); L("R38.2", "BIAS", "-35V");
p("resistor", "R39", 3100, 200, 0, { ref: "R39", value: "1500", role: "V5 grid stopper." });
L("R39.1", "V5 g", undefined, 20, "NR39a"); L("R39.2", "V5 G1", undefined, 20, "NR39b");
p("resistor", "R40", 3100, 440, 0, { ref: "R40", value: "1500", role: "V6 grid stopper." });
L("R40.1", "V6 g", undefined, 20, "NR40a"); L("R40.2", "V6 G1", undefined, 20, "NR40b");

/* ================= Output stage ================= */
p("pentode", "V5", 3300, 200, 0, { ref: "V5", value: "6V6GT", role: "Push-pull output tube, fixed bias.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+410V", G2: "+405V" } });
p("pentode", "V6", 3300, 440, 0, { ref: "V6", value: "6V6GT", role: "Push-pull output tube, fixed bias.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+410V", G2: "+405V" } });
L("V5.G1", "V5 G1", undefined, 20, "NV7G"); L("V5.P", "OT P1"); G("V5.K"); L("V5.G2", "V5 G2");
L("V6.G1", "V6 G1", undefined, 20, "NV8G"); L("V6.P", "OT P2"); G("V6.K"); L("V6.G2", "V6 G2");
p("resistor", "R41", 3460, 120, 90, { ref: "R41", value: "470", rating: "1W", role: "V5 screen resistor from node A." });
L("R41.1", "B+2"); L("R41.2", "V5 G2");
p("resistor", "R42", 3460, 380, 90, { ref: "R42", value: "470", rating: "1W", role: "V6 screen resistor from node A." });
L("R42.1", "B+2"); L("R42.2", "V6 G2");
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
p("speaker", "SPK", 3960, 480, 0, { ref: "SPK", value: "Speaker", role: "Speaker, plugged into the speaker jack." });

/* ================= Vibrato oscillator and optocoupler ================= */
p("triode", "V4a", 300, 1320, 0, { ref: "V4a", value: "12AX7", role: "Vibrato phase-shift oscillator.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+250V", K: "+2.2V" } });
L("V4a.G", "OSC c"); L("V4a.P", "OSC P"); L("V4a.K", "V4a K");
p("resistor", "R43", 300, 1460, 90, { ref: "R43", value: "2700", role: "Oscillator cathode resistor." });
L("R43.1", "V4a K"); G("R43.2");
p("ecap", "C23", 370, 1460, 90, { ref: "C23", value: "25µF", rating: "25V", role: "Oscillator cathode bypass." });
L("C23.+", "V4a K"); G("C23.-");
p("resistor", "R44", 420, 1240, 90, { ref: "R44", value: "220K", role: "Oscillator plate load from node A." });
L("R44.1", "B+2"); L("R44.2", "OSC P");
p("capacitor", "C24", 540, 1240, 90, { ref: "C24", value: ".02µF", role: "First phase-shift cap." });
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
L("R48.1", "OSC d"); L("R48.2", "BIAS raw", "-55V");
p("jack", "J8", 500, 1520, 0, { ref: "J8", value: "Vibrato pedal", role: "Vibrato pedal jack: the footswitch grounds the pedal node to stop the oscillator." });
L("J8.T", "OSC d"); G("J8.S");
p("switch", "FS2", 520, 1660, 0, { ref: "FS2", value: "Vibrato pedal", role: "Footswitch in the vibrato pedal (dashed on the drawing), across the pedal jack." });
L("FS2.1", "OSC d"); G("FS2.2");
p("triode", "V4b", 980, 1320, 0, { ref: "V4b", value: "12AX7", role: "Neon-lamp driver; grid fed from the oscillator's phase-shift node b.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+340V", K: "+17.0V" } });
L("V4b.G", "OSC b", undefined, 20, "NV6bG"); L("V4b.P", "LAMP"); L("V4b.K", "V4b K");
p("resistor", "R49", 980, 1460, 90, { ref: "R49", value: "100K", role: "Lamp driver cathode resistor." });
L("R49.1", "V4b K"); G("R49.2");
p("ecap", "C27", 1050, 1460, 90, { ref: "C27", value: "25µF", rating: "25V", role: "Lamp driver cathode bypass." });
L("C27.+", "V4b K"); G("C27.-");
p("resistor", "R50", 1100, 1240, 90, { ref: "R50", value: "10M", role: "From the driver plate to node A." });
L("R50.1", "B+2"); L("R50.2", "LAMP");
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
p("resistor", "R51", 1200, 1460, 90, { ref: "R51", value: "100K", role: "Neon lamp series resistor to node A." });
L("R51.1", "LAMP R"); L("R51.2", "B+2");
p("pot", "VR9", 1560, 1320, 0, { ref: "VR9", value: "50K-RA", role: "Intensity control (50K reverse audio): top from the vibrato node, bottom grounded, wiper to the LDR." });
L("VR9.cw", "VIB"); G("VR9.ccw"); L("VR9.w", "INT w");

/* ================= Bias supply ================= */
p("resistor", "R52", 1800, 1240, 90, { ref: "R52", value: "470", rating: "1W", role: "Bias supply feed from one end of the HV winding." });
L("R52.1", "HV1"); L("R52.2", "BIAS d");
p("diode", "D1", 1800, 1380, 90, { ref: "D1", value: "Bias rectifier", role: "Half-wave bias rectifier, cathode to the HV winding for a negative supply." });
L("D1.k", "BIAS d"); L("D1.a", "BIAS raw");
p("ecap", "C28", 1900, 1380, 270, { ref: "C28", value: "25µF", rating: "50V", role: "Bias filter cap (printed 25-50): positive end to ground." });
G("C28.+"); L("C28.-", "BIAS raw");
p("pot", "VR10", 2060, 1380, 0, { ref: "VR10", value: "10K-L", role: "Bias adjust (10K-L): one end on the negative supply, the other through 10K to ground; the wiper is the -35V bias line." });
L("VR10.cw", "BIAS raw"); L("VR10.ccw", "BIAS lo"); L("VR10.w", "BIAS", "-35V");
p("resistor", "R53", 2200, 1460, 90, { ref: "R53", value: "10K", role: "Bias pot to ground." });
L("R53.1", "BIAS lo"); G("R53.2");

/* ================= Mains and power supply ================= */
p("block", "AC", 2400, 1240, 0, {
  ref: "AC",
  value: "2-prong plug",
  role: "Original 2-prong AC cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.",
  blockPins: [
    { name: "L", side: "R", label: "line" },
    { name: "N", side: "R", label: "neutral" },
  ],
});
p("netlabel", "NAC1", 2520, 1230, 0, { label: "AC L" });
p("netlabel", "NAC2", 2520, 1250, 0, { label: "AC N" });
w("AC.L", "NAC1.n");
w("AC.N", "NAC2.n");
p("block", "REC", 2400, 1400, 0, { ref: "REC", value: "AC receptacle", role: "Unswitched AC outlet, wired across the incoming line.", blockPins: [{ name: "L", side: "R", label: "line" }, { name: "N", side: "R", label: "neutral" }] });
p("netlabel", "NRC1", 2520, 1390, 0, { label: "AC L" });
p("netlabel", "NRC2", 2520, 1410, 0, { label: "AC N" });
w("REC.L", "NRC1.n");
w("REC.N", "NRC2.n");
p("spdt", "SW2", 2620, 1540, 0, { ref: "SW2", value: "Ground switch", role: "Ground switch: connects the .047 cap to one side of the mains or the other. Omit with a grounded cord." });
L("SW2.A", "AC L"); L("SW2.B", "AC N"); L("SW2.C", "GS");
p("capacitor", "C29", 2500, 1640, 0, { ref: "C29", value: ".047µF", rating: "600V", role: "Line-to-chassis \"death cap\" on the ground switch: leave it out of a modern build with a grounded cord." });
L("C29.2", "GS"); G("C29.1");
p("switch", "SW1", 2620, 1240, 0, { ref: "SW1", value: "AC switch", role: "Power switch." });
L("SW1.1", "AC L"); L("SW1.2", "PRI1");
p("fuse", "F1", 2620, 1400, 0, { ref: "F1", value: "1 AMP slo-blo", role: "Mains fuse, 1A slow-blow." });
L("F1.1", "AC N"); L("F1.2", "PRI2");
p("xfmr", "PT", 2900, 1400, 0, {
  ref: "TR1",
  value: "125P23B",
  role: "Power transformer TR1 (Fender 125P23B; 125P33A on export models): 5V rectifier winding, 325-0-325V AC HV winding with grounded center tap, 6.3V heater winding.",
  windings: [
    { side: "L", pins: ["P1", "P2"], label: "Primary" },
    { side: "R", pins: ["F1", "F2"], label: "5V" },
    { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "325-0-325V AC" },
    { side: "R", pins: ["H1", "H2"], label: "6.3V" },
  ],
});
p("netlabel", "NPT1", 2830, 1390, 180, { label: "PRI1" });
p("netlabel", "NPT2", 2830, 1410, 180, { label: "PRI2" });
w("PT.P1", "NPT1.n");
w("PT.P2", "NPT2.n");
p("rectifier", "V7", 3200, 1300, 180, { ref: "V7", value: "GZ34", role: "Full-wave rectifier; B+ from the filament/cathode (pin 8).", pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } });
L("V7.P1", "HV2"); L("V7.P2", "HV1"); L("V7.F1", "B+0", "+420V"); L("V7.F2", "FIL");
p("lamp", "PL1", 3200, 1560, 0, { ref: "PL1", value: "Pilot light", role: "Pilot light on the 6.3V winding." });
L("PL1.1", "H1"); L("PL1.2", "H2");

p("ecap", "C30", 3420, 1300, 90, { ref: "C30", value: "16µF", rating: "450V", role: "First filter cap at the rectifier, ahead of the standby switch." });
L("C30.+", "B+0"); G("C30.-");
p("switch", "SW3", 3420, 1460, 0, { ref: "SW3", value: "Standby", role: "Standby switch between the rectifier/first filter caps and the OT center tap." });
L("SW3.1", "B+0"); L("SW3.2", "B+1", "+420V");
p("choke", "TR2", 3620, 1460, 0, { ref: "TR2", value: "125C3A", role: "Filter choke TR2 (Fender 125C3A): from the OT center-tap node to node A." });
L("TR2.1", "B+1", "+420V"); L("TR2.2", "B+2");
p("ecap", "C32", 3780, 1300, 90, { ref: "C32", value: "16µF", rating: "450V", role: "Node A filter cap (after the choke): screens and vibrato." });
L("C32.+", "B+2"); G("C32.-");
p("resistor", "R54", 3780, 1460, 0, { ref: "R54", value: "10K", role: "Dropping resistor to the phase inverter supply." });
L("R54.1", "B+2"); L("R54.2", "B+3", "+340V");
p("ecap", "C33", 3940, 1300, 90, { ref: "C33", value: "16µF", rating: "450V", role: "Phase inverter supply filter cap (+340V)." });
L("C33.+", "B+3", "+340V"); G("C33.-");
p("resistor", "R55", 3940, 1460, 0, { ref: "R55", value: "27K", role: "Dropping resistor to the preamp supply (node B, +230V)." });
L("R55.1", "B+3"); L("R55.2", D, DV);
p("ecap", "C34", 4100, 1300, 90, { ref: "C34", value: "16µF", rating: "450V", role: "Node B filter cap: all preamp plates (+230V)." });
L("C34.+", D, DV); G("C34.-");

/* PT secondary labels */
p("netlabel", "NPT3", 2970, 1330, 0, { label: "FIL" });
p("netlabel", "NPT4", 2970, 1350, 0, { label: "B+0" });
p("netlabel", "NPT5", 2970, 1380, 0, { label: "HV1" });
p("ground", "GPT", 2970, 1400, 0);
p("netlabel", "NPT6", 2970, 1420, 0, { label: "HV2" });
p("netlabel", "NPT7", 2970, 1450, 0, { label: "H1" });
p("netlabel", "NPT8", 2970, 1470, 0, { label: "H2" });

const schematic: Schematic = {
  title: "Fender Deluxe AB763",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 40, y: 0, width: 900, text: "Voltages as printed on Fender's schematic: read to ground with an electronic voltmeter, ±20%. All resistors 1/2W 10% and all caps at least 400V unless marked. Boxed letters on the drawing: C = V1b/V2b shared cathode; A = node after the choke (B+2), B = preamp node (B+4, +230V)." },
    { id: "a2", x: 2400, y: 1720, width: 700, text: "6.3V heater winding: \"to all 6.3V heaters and pilot light\". 12AX7/12AT7/7025: pins 4+5 to one side, pin 9 to the other; 6V6GT pins 2 and 7." },
  ],
};

/* PT pins: label wiring done after the part list so the helper offsets stay simple */
w("PT.F1", "NPT3.n");
w("PT.F2", "NPT4.n");
w("PT.HV1", "NPT5.n");
w("PT.HVCT", "GPT.g");
w("PT.HV2", "NPT6.n");
w("PT.H1", "NPT7.n");
w("PT.H2", "NPT8.n");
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
  slug: "fender-deluxe-ab763",
  name: "Deluxe AB763",
  maker: "Fender",
  family: "Deluxe",
  code: "AB763",
  years: "1963–1966",
  era: "Blackface",
  summary:
    "The blackface Deluxe without reverb: Normal and Vibrato channels with treble, bass and volume each, optocoupler vibrato from a 12AX7 oscillator, a 12AT7 long-tail phase inverter and two fixed-bias 6V6GTs on a GZ34. The Deluxe Reverb's circuit minus the reverb and mixer stages.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's AB763 Deluxe schematic (page 1). The layout page (page 2) is not transcribed yet: the entry has no layout. The drawing has no tube pin numbers: the ones shown are typical assignments, not read from the source. Read as drawn and worth checking: the Vibrato channel's .1µF output goes to the vibrato node (intensity pot top) and then through 220K to the PI input, where the Normal channel's .047/220K also lands; the 2.2M from the oscillator's pedal node returns to the -55V bias node (ahead of the 10K-L pot); the lamp driver's grid is fed from the oscillator's phase-shift node. Supply nodes: one 16µF at the rectifier ahead of the standby switch, +420V at the OT center tap, choke to node A (screens, vibrato; no voltage printed), 10K to +340V (PI), 27K to node B (+230V, preamp). The PT heater winding is drawn with three leads; only two are shown here. The earlier AA763 Deluxe (AA763 BF1.pdf) is the same circuit with a few values changed; it is the \"AA763 version\" mod here rather than a separate entry (its layout page is not transcribed either). Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Deluxe/AB763 BF2.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] },
    { file: "Amps1/Fender/Deluxe/AB763 BF2.pdf", pages: "2", contains: ["layout", "voltages"] },
    { file: "Amps1/Fender/Deluxe/AA763 BF1.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] },
    { file: "Amps1/Fender/Deluxe/AA763 BF1.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 20W",
    preamp: "2 × 7025 (channels), 1 × 12AX7 (vibrato), 1 × 12AT7 (phase inverter)",
    powerTubes: "2 × 6V6GT (push-pull, fixed bias)",
    rectifier: "GZ34",
    bias: "fixed",
    controls: "Normal: volume, treble, bass · Vibrato: volume, treble, bass, speed, intensity",
    speaker: "12\" (original); extension speaker jack",
    difficulty: 4,
    buildHours: "30–45",
    approxCost: "$700–1100",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "GZ34",
    bias: "fixed",
    powerTube: "6V6GT",
    powerTubeCount: 2,
    board: "eyelet",
    tremolo: "opto",
    deathCap: true,
    extraSteps: [
      {
        title: "Bias supply",
        body: "The bias comes from one end of the HV winding through 470Ω 1W and a diode, filtered by 25µF/50V (positive end to ground), about -55V. The 10K-L pot with a 10K to ground sets the -35V on the 220K grid resistors. Check for negative voltage at both 6V6 grids (pin 5) before fitting the output tubes.",
        warning: "With no bias voltage the 6V6s run away: always confirm the negative bias before installing power tubes.",
      },
      {
        title: "Vibrato",
        body: "The neon lamp is driven by the second 12AX7 half; its LDR shunts the Vibrato channel's signal to ground through the intensity pot, ahead of the 220K into the phase inverter, so the Normal channel has no vibrato.",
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
    typicalPlate: "+410V",
    typicalGridBias: "-35V",
  }),
  mods: [
    {
      title: "AA763 version (earlier circuit)",
      body: "Fender's earlier AA763 Deluxe drawing differs from the AB763 only in these values: .033µF (not .047) at the bottom of both bass pots, 27K (not 22K) PI tail resistor, 100K 5% on both PI plates (not 82K on the driven side), no 1500Ω grid stoppers on the 6V6s, and the neon-lamp driver's grid taken straight from the oscillator plate with a 56K cathode resistor (+5.0V) instead of 100K (+17.0V). Switch this on to see the AA763 circuit.",
      patch: {
        removeParts: ["R39", "R40", "NR39a", "NR39b", "NR40a", "NR40b"],
        changeParts: [
          { id: "C4", set: { value: ".033µF" } },
          { id: "C9", set: { value: ".033µF" } },
          { id: "R31", set: { value: "27K" } },
          { id: "R35", set: { value: "100K" } },
          { id: "NV7G", set: { label: "V5 g" } },
          { id: "NV8G", set: { label: "V6 g" } },
          { id: "NV6bG", set: { label: "OSC P" } },
          { id: "R49", set: { value: "56K" } },
          { id: "V4b", set: { voltages: { P: "+340V", K: "+5.0V" } } },
        ],
      },
    },
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the ground switch and its .047µF cap (C29). This is a safety upgrade: do it on every build." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 3,
    noval: 4,
    knobs: 8,
    footswitch: true,
    extra: [
      { item: "Switched input jacks", qty: 4 },
      { item: "Shorting speaker jack + extension speaker jack", qty: 2 },
      { item: "Vibrato pedal jack", qty: 1 },
      { item: "Filter choke 125C3A", qty: 1 },
      { item: "Vibrato optocoupler (neon/LDR)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
