/**
 * Fender Concert 6G12: transcribed from the original Fender schematic (page 1) of
 * Amps1/Fender/Concert/6G12 Brown1.pdf, voltages as printed.
 *
 * Fender drawings have no reference designators; ours are assigned here.
 * The drawing is laid out netlist-style: most connections go through net labels named after the node.
 * The document's layout page (page 2) is not transcribed yet: see verificationNote.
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


/* ================= Vibrato channel ================= */
p("jacksw", "J1", 60, 160, 0, { ref: "J1", value: "Vibrato 1", role: "Vibrato input 1 (high gain): 68K to the grid, 1M to ground. Its switch grounds the input with no plug." });
p("jacksw", "J2", 60, 300, 0, { ref: "J2", value: "Vibrato 2", role: "Vibrato input 2 (lower gain): 68K to the grid. With no plug its switch ties it to input 1." });
L("J1.T", "V in1");
G("J1.S");
G("J1.SW");
L("J2.T", "V in2");
L("J2.SW", "V in1");
G("J2.S");
p("resistor", "R1", 200, 220, 90, { ref: "R1", value: "1M", role: "Vibrato input 1 grid-leak to ground." });
L("R1.1", "V in1");
G("R1.2");
p("resistor", "R2", 300, 120, 0, { ref: "R2", value: "68K", role: "Vibrato input 1 grid resistor." });
L("R2.1", "V in1");
L("R2.2", "V1a G");
p("resistor", "R3", 300, 300, 0, { ref: "R3", value: "68K", role: "Vibrato input 2 grid resistor." });
L("R3.1", "V in2");
L("R3.2", "V1a G");
p("triode", "V1a", 470, 200, 0, { ref: "V1a", value: "7025", role: "Vibrato channel first gain stage. Its cathode is shared with the other channel's first stage (circled C on the drawing).", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+170V", K: "+1.4V" } });
L("V1a.G", "V1a G");
L("V1a.P", "V1a P");
L("V1a.K", "K1K");
p("resistor", "R5", 730, 200, 90, { ref: "R5", value: "100K", role: "V1a plate load." });
L("R5.1", "B+4", "+250V");
L("R5.2", "V1a P");
p("capacitor", "C2", 840, 120, 0, { ref: "C2", value: ".05µF", role: "Coupling cap to the tone stack." });
L("C2.1", "V1a P");
L("C2.2", "V t");
p("capacitor", "C3", 1000, 120, 0, { ref: "C3", value: "250 MMF", role: "Treble cap (printed 250 MM)." });
L("C3.1", "V t");
L("C3.2", "V tr");
p("resistor", "R6", 1000, 280, 0, { ref: "R6", value: "100K", role: "Tone stack slope resistor." });
L("R6.1", "V t");
L("R6.2", "V m");
p("pot", "VR1", 1160, 120, 0, { ref: "VR1", value: "250K-L", role: "Treble control (vibrato channel, 250K linear)." });
L("VR1.cw", "V tr");
L("VR1.ccw", "V m");
L("VR1.w", "V vol");
p("pot", "VR2", 1160, 280, 0, { ref: "VR2", value: "250K-A", role: "Bass control (vibrato channel, 250K audio): bottom end grounded, wiper to the .01µF / 10K junction." });
L("VR2.cw", "V m");
G("VR2.ccw");
L("VR2.w", "V n");
p("capacitor", "C4", 1290, 280, 90, { ref: "C4", value: ".01µF", role: "Bass cap, from the top of the bass pot to its wiper." });
L("C4.1", "V m");
L("C4.2", "V n");
p("resistor", "R7", 1370, 280, 90, { ref: "R7", value: "10K", role: "From the bass pot's wiper to ground." });
L("R7.1", "V n");
G("R7.2");
p("pot", "VR3", 1330, 120, 0, { ref: "VR3", value: "500K-L", role: "Volume control (vibrato channel, 500K linear)." });
L("VR3.cw", "V vol");
G("VR3.ccw");
L("VR3.w", "V2a G");
p("capacitor", "C5", 1470, 90, 0, { ref: "C5", value: "47 MMF", role: "Bright cap across the top of the volume pot and its wiper (printed 47 MM)." });
L("C5.1", "V vol");
L("C5.2", "V2a G");
p("triode", "V2a", 1560, 220, 0, { ref: "V2a", value: "7025", role: "Vibrato channel second gain stage; its cathode is shared with the other channel's second stage (circled D on the drawing).", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+160V", K: "+1.1V" } });
L("V2a.G", "V2a G");
L("V2a.P", "V2a P");
L("V2a.K", "K2K");
p("resistor", "R8", 1660, 220, 90, { ref: "R8", value: "100K", role: "V2a plate load, upper part." });
L("R8.1", "V2a P");
L("R8.2", "V tap2");
p("resistor", "R9", 1740, 220, 90, { ref: "R9", value: "6800", role: "V2a plate load, lower part: the signal for the vibrato mixer is taken above it." });
L("R9.1", "V tap2");
L("R9.2", "B+4", "+250V");
p("capacitor", "C7", 1740, 90, 0, { ref: "C7", value: ".05µF", role: "Coupling cap to the vibrato mixer's band-splitting network." });
L("C7.1", "V tap2");
L("C7.2", "SIG");

/* ================= Normal channel ================= */
p("jacksw", "J3", 60, 500, 0, { ref: "J3", value: "Normal 1", role: "Normal input 1 (high gain): 68K to the grid, 1M to ground. Its switch grounds the input with no plug." });
p("jacksw", "J4", 60, 640, 0, { ref: "J4", value: "Normal 2", role: "Normal input 2 (lower gain): 68K to the grid. With no plug its switch ties it to input 1." });
L("J3.T", "N in1");
G("J3.S");
G("J3.SW");
L("J4.T", "N in2");
L("J4.SW", "N in1");
G("J4.S");
p("resistor", "R21", 200, 560, 90, { ref: "R21", value: "1M", role: "Normal input 1 grid-leak to ground." });
L("R21.1", "N in1");
G("R21.2");
p("resistor", "R22", 300, 460, 0, { ref: "R22", value: "68K", role: "Normal input 1 grid resistor." });
L("R22.1", "N in1");
L("R22.2", "V1b G");
p("resistor", "R23", 300, 640, 0, { ref: "R23", value: "68K", role: "Normal input 2 grid resistor." });
L("R23.1", "N in2");
L("R23.2", "V1b G");
p("triode", "V1b", 470, 540, 0, { ref: "V1b", value: "7025", role: "Normal channel first gain stage. Its cathode is shared with the other channel's first stage (circled C on the drawing).", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+170V", K: "+1.4V" } });
L("V1b.G", "V1b G");
L("V1b.P", "V1b P");
L("V1b.K", "K1K");
p("resistor", "R24", 580, 620, 90, { ref: "R24", value: "820", role: "Shared cathode resistor for V1a and V1b (circled C)." });
L("R24.1", "K1K");
G("R24.2");
p("ecap", "C21", 650, 620, 90, { ref: "C21", value: "25µF", role: "Cathode bypass (printed 25-25).", rating: "25V" });
L("C21.+", "K1K");
G("C21.-");
p("resistor", "R25", 730, 540, 90, { ref: "R25", value: "100K", role: "V1b plate load." });
L("R25.1", "B+4", "+250V");
L("R25.2", "V1b P");
p("capacitor", "C22", 840, 460, 0, { ref: "C22", value: ".05µF", role: "Coupling cap to the tone stack." });
L("C22.1", "V1b P");
L("C22.2", "N t");
p("capacitor", "C23", 1000, 460, 0, { ref: "C23", value: "250 MMF", role: "Treble cap (printed 250 MM)." });
L("C23.1", "N t");
L("C23.2", "N tr");
p("resistor", "R26", 1000, 620, 0, { ref: "R26", value: "100K", role: "Tone stack slope resistor." });
L("R26.1", "N t");
L("R26.2", "N m");
p("pot", "VR4", 1160, 460, 0, { ref: "VR4", value: "250K-L", role: "Treble control (normal channel, 250K linear)." });
L("VR4.cw", "N tr");
L("VR4.ccw", "N m");
L("VR4.w", "N vol");
p("pot", "VR5", 1160, 620, 0, { ref: "VR5", value: "250K-A", role: "Bass control (normal channel, 250K audio): bottom end grounded, wiper to the .01µF / 10K junction." });
L("VR5.cw", "N m");
G("VR5.ccw");
L("VR5.w", "N n");
p("capacitor", "C24", 1290, 620, 90, { ref: "C24", value: ".01µF", role: "Bass cap, from the top of the bass pot to its wiper." });
L("C24.1", "N m");
L("C24.2", "N n");
p("resistor", "R27", 1370, 620, 90, { ref: "R27", value: "10K", role: "From the bass pot's wiper to ground." });
L("R27.1", "N n");
G("R27.2");
p("pot", "VR6", 1330, 460, 0, { ref: "VR6", value: "500K-L", role: "Volume control (normal channel, 500K linear)." });
L("VR6.cw", "N vol");
G("VR6.ccw");
L("VR6.w", "V2b G");
p("triode", "V2b", 1560, 560, 0, { ref: "V2b", value: "7025", role: "Normal channel second gain stage; its cathode is shared with the other channel's second stage (circled D on the drawing).", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+120V", K: "+1.1V" } });
L("V2b.G", "V2b G");
L("V2b.P", "V2b P");
L("V2b.K", "K2K");
p("resistor", "R28", 1660, 560, 90, { ref: "R28", value: "220K", role: "V2b plate load." });
L("R28.1", "B+4", "+250V");
L("R28.2", "V2b P");
p("capacitor", "C26", 1760, 480, 0, { ref: "C26", value: ".05µF", role: "Normal channel output coupling cap." });
L("C26.1", "V2b P");
L("C26.2", "N out");
p("resistor", "R29", 1760, 640, 0, { ref: "R29", value: "1M", role: "Normal channel mixing resistor into the phase inverter input." });
L("R29.1", "N out");
L("R29.2", "MIX");
p("resistor", "R30", 1560, 740, 90, { ref: "R30", value: "820", role: "Shared cathode resistor for V2a and V2b (node D)." });
L("R30.1", "K2K");
G("R30.2");
p("ecap", "C27", 1630, 740, 90, { ref: "C27", value: "25µF", role: "Bypass for the shared node-D cathode resistor.", rating: "25V" });
L("C27.+", "K2K");
G("C27.-");

/* ================= Vibrato oscillator ================= */
p("jack", "J5", 60, 960, 0, { ref: "J5", value: "Vibrato pedal", role: "Vibrato pedal jack: the footswitch grounds the phase-shift line and stops the oscillator." });
L("J5.T", "OSC a");
G("J5.S");
p("switch", "FS1", 80, 1100, 0, { ref: "FS1", value: "Vibrato pedal", role: "Footswitch in the vibrato pedal (dashed on the drawing), across the pedal jack." });
L("FS1.1", "OSC a");
G("FS1.2");
p("triode", "V3a", 300, 1020, 0, { ref: "V3a", value: "7025", role: "Vibrato phase-shift oscillator.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+180V", K: "+1.3V" } });
L("V3a.G", "OSC g");
L("V3a.P", "OSC P");
L("V3a.K", "V3a K");
p("capacitor", "C41", 430, 1020, 90, { ref: "C41", value: ".01µF", role: "Phase-shift cap into the oscillator grid." });
L("C41.1", "OSC a");
L("C41.2", "OSC g");
p("resistor", "R41", 520, 1020, 90, { ref: "R41", value: "1M", role: "Oscillator grid resistor to ground." });
L("R41.1", "OSC g");
G("R41.2");
p("resistor", "R42", 610, 1020, 90, { ref: "R42", value: "1M", role: "Phase-shift resistor, returned to the oscillator cathode." });
L("R42.1", "OSC a");
L("R42.2", "V3a K");
p("resistor", "R43", 700, 1020, 90, { ref: "R43", value: "4700", role: "Oscillator cathode resistor." });
L("R43.1", "V3a K");
G("R43.2");
p("ecap", "C42", 790, 1020, 90, { ref: "C42", value: "25µF", role: "Oscillator cathode bypass.", rating: "25V" });
L("C42.+", "V3a K");
G("C42.-");
p("capacitor", "C43", 880, 1020, 90, { ref: "C43", value: ".01µF", role: "Phase-shift cap." });
L("C43.1", "OSC a");
L("C43.2", "OSC b");
p("capacitor", "C44", 970, 1020, 90, { ref: "C44", value: ".02µF", role: "Phase-shift cap from the oscillator plate." });
L("C44.1", "OSC P");
L("C44.2", "OSC b");
p("pot", "VR7", 1120, 1020, 0, { ref: "VR7", value: "4M-RA", role: "Speed control (4M reverse audio), drawn as a variable resistor." });
L("VR7.cw", "OSC b");
L("VR7.ccw", "SPD");
L("VR7.w", "SPD");
p("resistor", "R44", 1240, 1020, 90, { ref: "R44", value: "100K", role: "In series with the speed control to ground." });
L("R44.1", "SPD");
G("R44.2");
p("capacitor", "C45", 1330, 1020, 90, { ref: "C45", value: ".03µF", role: "Oscillator plate to ground: smooths the waveform." });
L("C45.1", "OSC P");
G("C45.2");
p("resistor", "R45", 1420, 1020, 90, { ref: "R45", value: "470K", role: "Oscillator plate load." });
L("R45.1", "B+6", "+275V");
L("R45.2", "OSC P");
p("triode", "V3b", 300, 1240, 0, { ref: "V3b", value: "7025", role: "Inverts the oscillator signal for the other mixer grid.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+180V", K: "+1.5V" } });
L("V3b.G", "INV G");
L("V3b.P", "INV P");
L("V3b.K", "V3b K");
p("resistor", "R46", 430, 1240, 90, { ref: "R46", value: "1500", role: "V3b cathode resistor." });
L("R46.1", "V3b K");
G("R46.2");
p("ecap", "C46", 520, 1240, 90, { ref: "C46", value: "25µF", role: "V3b cathode bypass.", rating: "25V" });
L("C46.+", "V3b K");
G("C46.-");
p("resistor", "R47", 610, 1240, 90, { ref: "R47", value: "100K", role: "V3b plate load." });
L("R47.1", "B+6", "+275V");
L("R47.2", "INV P");
p("capacitor", "C47", 700, 1240, 90, { ref: "C47", value: ".001µF", role: "From V3b's plate back to its grid." });
L("C47.1", "INV P");
L("C47.2", "INV G");
p("capacitor", "C48", 790, 1240, 90, { ref: "C48", value: ".25µF", role: "V3b plate to ground." });
L("C48.1", "INV P");
G("C48.2");
p("resistor", "R48", 880, 1240, 90, { ref: "R48", value: "4.7M", role: "From the oscillator plate towards the intensity control." });
L("R48.1", "OSC P");
L("R48.2", "LFO a");
p("capacitor", "C49", 970, 1240, 90, { ref: "C49", value: ".005µF", role: "Couples the oscillator to the intensity control." });
L("C49.1", "LFO a");
L("C49.2", "LFO b");
p("capacitor", "C50", 1060, 1240, 90, { ref: "C50", value: ".1µF", role: "Smooths the waveform ahead of the intensity control (printed .1-200).", rating: "200V" });
L("C50.1", "LFO b");
G("C50.2");
p("pot", "VR8", 1220, 1240, 0, { ref: "VR8", value: "10M-L", role: "Intensity control (10M linear)." });
L("VR8.cw", "LFO b");
G("VR8.ccw");
L("VR8.w", "INT");
p("capacitor", "C51", 1340, 1240, 90, { ref: "C51", value: ".05µF", role: "Smooths the waveform at the intensity wiper (printed .05-200).", rating: "200V" });
L("C51.1", "INT");
G("C51.2");

/* ================= Mixer grid networks ================= */
p("resistor", "R49", 130, 1460, 90, { ref: "R49", value: "1M", role: "From the intensity wiper to the upper mixer grid." });
L("R49.1", "INT");
L("R49.2", "MA G");
p("resistor", "R50", 230, 1460, 90, { ref: "R50", value: "1M", role: "Upper mixer grid to the inverter's grid." });
L("R50.1", "MA G");
L("R50.2", "INV G");
p("resistor", "R51", 330, 1460, 90, { ref: "R51", value: "1M", role: "Inverter grid to ground." });
L("R51.1", "INV G");
G("R51.2");
p("capacitor", "C52", 430, 1460, 90, { ref: "C52", value: ".05µF", role: "Inverter grid to ground (printed .05-200).", rating: "200V" });
L("C52.1", "INV G");
G("C52.2");
p("resistor", "R52", 530, 1460, 90, { ref: "R52", value: "1M", role: "Lower mixer grid to the inverter's grid." });
L("R52.1", "MB G");
L("R52.2", "INV G");
p("capacitor", "C53", 630, 1460, 90, { ref: "C53", value: ".05µF", role: "Couples the inverted oscillator signal to the mixer." });
L("C53.1", "INV P");
L("C53.2", "LF2");
p("resistor", "R53", 730, 1460, 90, { ref: "R53", value: "1M", role: "Into the lower mixer grid." });
L("R53.1", "LF2");
L("R53.2", "MB G");
p("resistor", "R54", 830, 1460, 90, { ref: "R54", value: "470K", role: "High-pass network for the upper mixer grid." });
L("R54.1", "SIG");
L("R54.2", "HP");
p("capacitor", "C54", 930, 1460, 90, { ref: "C54", value: ".01µF", role: "Channel signal to the upper mixer grid." });
L("C54.1", "HP");
L("C54.2", "MA G");
p("capacitor", "C55", 1030, 1460, 90, { ref: "C55", value: ".005µF", role: "From the 470K / .01µF junction to ground." });
L("C55.1", "HP");
G("C55.2");
p("resistor", "R55", 1130, 1460, 90, { ref: "R55", value: "220K", role: "Low-pass network for the lower mixer grid." });
L("R55.1", "SIG");
L("R55.2", "LP");
p("resistor", "R56", 1230, 1460, 90, { ref: "R56", value: "220K", role: "Low-pass network to ground." });
L("R56.1", "LP");
G("R56.2");
p("capacitor", "C56", 1330, 1460, 90, { ref: "C56", value: "250 MMF", role: "Channel signal to the lower mixer grid (printed 250 MM)." });
L("C56.1", "LP");
L("C56.2", "MB G");

/* ================= Vibrato mixer ================= */
p("triode", "V4a", 2060, 220, 0, { ref: "V4a", value: "7025", role: "Vibrato mixer, highs side: the oscillator varies this half's gain against the other half's.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+320V", K: "+3.3V" } });
L("V4a.G", "MA G");
L("V4a.P", "MA P");
L("V4a.K", "MX K");
p("triode", "V4b", 2060, 480, 0, { ref: "V4b", value: "7025", role: "Vibrato mixer, lows side.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+320V", K: "+3.3V" } });
L("V4b.G", "MB G");
L("V4b.P", "MB P");
L("V4b.K", "MX K");
p("resistor", "R61", 2160, 220, 90, { ref: "R61", value: "100K", role: "Mixer plate load." });
L("R61.1", "B+5", "+350V");
L("R61.2", "MA P");
p("resistor", "R62", 2160, 480, 90, { ref: "R62", value: "100K", role: "Mixer plate load." });
L("R62.1", "B+5", "+350V");
L("R62.2", "MB P");
p("resistor", "R63", 2250, 220, 90, { ref: "R63", value: "470K", role: "Mixes the upper mixer plate into the phase inverter input." });
L("R63.1", "MA P");
L("R63.2", "MIX");
p("resistor", "R64", 2250, 480, 90, { ref: "R64", value: "470K", role: "Mixes the lower mixer plate into the phase inverter input." });
L("R64.1", "MB P");
L("R64.2", "MIX");
p("resistor", "R65", 2060, 680, 90, { ref: "R65", value: "4700", role: "Shared cathode resistor for the mixer." });
L("R65.1", "MX K");
G("R65.2");
p("ecap", "C61", 2150, 680, 90, { ref: "C61", value: "2µF", role: "Mixer cathode bypass (printed 2-25).", rating: "25V" });
L("C61.+", "MX K");
G("C61.-");

/* ================= Phase inverter ================= */
p("capacitor", "C62", 2440, 200, 0, { ref: "C62", value: ".001µF", role: "Coupling cap into the phase inverter." });
L("C62.1", "MIX");
L("C62.2", "PI G1");
p("triode", "V5a", 2620, 200, 0, { ref: "V5a", value: "7025", role: "Long-tail phase inverter, driven half.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+315V" } });
L("V5a.G", "PI G1");
L("V5a.P", "PI P1");
L("V5a.K", "PI K");
p("triode", "V5b", 2620, 440, 0, { ref: "V5b", value: "7025", role: "Long-tail phase inverter, other half.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+310V" } });
L("V5b.G", "PI G2");
L("V5b.P", "PI P2");
L("V5b.K", "PI K");
p("resistor", "R66", 2460, 320, 90, { ref: "R66", value: "1M", role: "PI grid resistor to the tail node." });
L("R66.1", "PI G1");
L("R66.2", "PI T");
p("resistor", "R67", 2460, 540, 90, { ref: "R67", value: "1M", role: "PI grid resistor to the tail node." });
L("R67.1", "PI G2");
L("R67.2", "PI T");
p("resistor", "R68", 2560, 640, 0, { ref: "R68", value: "820", role: "PI bias resistor: tail node to the cathodes." });
L("R68.1", "PI T");
L("R68.2", "PI K");
p("resistor", "R69", 2380, 720, 0, { ref: "R69", value: "6800", role: "Tail resistor to the feedback node." });
L("R69.1", "PI T");
L("R69.2", "FB");
p("capacitor", "C63", 2360, 440, 90, { ref: "C63", value: ".1µF", role: "Couples the second PI grid to the feedback node (printed .1-200).", rating: "200V" });
L("C63.1", "PI G2");
L("C63.2", "FB");
p("resistor", "R70", 2560, 800, 90, { ref: "R70", value: "1500", role: "Feedback node to ground." });
L("R70.1", "FB");
G("R70.2");
p("resistor", "R71", 2720, 720, 0, { ref: "R71", value: "6800", role: "Negative feedback from the speaker output." });
L("R71.1", "FB");
L("R71.2", "SPKR");
p("pot", "VR9", 2700, 840, 0, { ref: "VR9", value: "5K-L", role: "Presence control, a variable resistor in series with .1µF from the feedback node to ground." });
L("VR9.cw", "FB");
L("VR9.ccw", "PRES");
L("VR9.w", "PRES");
p("capacitor", "C64", 2840, 860, 90, { ref: "C64", value: ".1µF", role: "Presence cap.", rating: "200V" });
L("C64.1", "PRES");
G("C64.2");
p("resistor", "R72", 2740, 120, 90, { ref: "R72", value: "82K", role: "PI plate load, driven half.", rating: "5%" });
L("R72.1", "B+3", "+430V");
L("R72.2", "PI P1");
p("resistor", "R73", 2740, 360, 90, { ref: "R73", value: "100K", role: "PI plate load, other half.", rating: "5%" });
L("R73.1", "B+3", "+430V");
L("R73.2", "PI P2");
p("capacitor", "C65", 2740, 560, 90, { ref: "C65", value: "47 MMF", role: "Between the phase inverter plates (printed 47 MM)." });
L("C65.1", "PI P1");
L("C65.2", "PI P2");
p("capacitor", "C66", 2860, 200, 0, { ref: "C66", value: ".05µF", role: "Coupling cap to the upper output tube." });
L("C66.1", "PI P1");
L("C66.2", "OG1");
p("capacitor", "C67", 2860, 440, 0, { ref: "C67", value: ".05µF", role: "Coupling cap to the lower output tube." });
L("C67.1", "PI P2");
L("C67.2", "OG2");
p("resistor", "R74", 2980, 300, 90, { ref: "R74", value: "220K", role: "Upper output tube's grid resistor, returned to the bias supply.", rating: "5%" });
L("R74.1", "OG1");
L("R74.2", "BIAS", "-55V");
p("resistor", "R75", 2980, 540, 90, { ref: "R75", value: "220K", role: "Lower output tube's grid resistor, returned to the bias supply.", rating: "5%" });
L("R75.1", "OG2");
L("R75.2", "BIAS", "-55V");

/* ================= Output stage ================= */
p("pentode", "V6", 3160, 200, 0, { ref: "V6", value: "6L6GC", role: "Push-pull output tube, fixed bias, cathode grounded.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+456V" } });
L("V6.G1", "OG1");
L("V6.P", "OT P1");
G("V6.K");
L("V6.G2", "V6 G2");
p("pentode", "V7", 3160, 440, 0, { ref: "V7", value: "6L6GC", role: "Push-pull output tube, fixed bias, cathode grounded.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+456V" } });
L("V7.G1", "OG2");
L("V7.P", "OT P2");
G("V7.K");
L("V7.G2", "V7 G2");
p("resistor", "R76", 3330, 130, 90, { ref: "R76", value: "470", role: "Screen resistor. The schematic prints 470K; the layout page says 470, which is used here.", rating: "1W" });
L("R76.1", "B+2", "+458V");
L("R76.2", "V6 G2");
p("resistor", "R77", 3330, 390, 90, { ref: "R77", value: "470", role: "Screen resistor. The schematic prints 470K; the layout page says 470, which is used here.", rating: "1W" });
L("R77.1", "B+2", "+458V");
L("R77.2", "V7 G2");
p("xfmr", "OT", 3520, 320, 0, {
  ref: "TR2", value: "45249", role: "Output transformer (Fender 45249).",
  windings: [
    { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
    { side: "R", pins: ["S1", "S2"], label: "Secondary" },
  ],
});
p("netlabel", "NB1", 3450, 300, 180, { label: "OT P1" });
w("OT.P1", "NB1.n");
p("netlabel", "NB2", 3450, 320, 180, { label: "B+1" });
w("OT.CT", "NB2.n");
p("netlabel", "NB3", 3450, 340, 180, { label: "OT P2" });
w("OT.P2", "NB3.n");
p("netlabel", "NB4", 3590, 310, 0, { label: "SPKR" });
w("OT.S1", "NB4.n");
p("ground", "GB5", 3590, 330, 0);
w("OT.S2", "GB5.g");
p("jack", "J6", 3680, 180, 0, { ref: "J6", value: "Speaker 1", role: "Speaker connection, all four in parallel." });
L("J6.T", "SPKR");
G("J6.S");
p("speaker", "SPK1", 3900, 180, 0, { ref: "SPK1", value: "Speaker", role: "One of the four speakers, wired in parallel." });
p("netlabel", "NB6", 3850, 160, 180, { label: "SPKR" });
w("SPK1.+", "NB6.n");
p("ground", "GB7", 3850, 200, 0);
w("SPK1.-", "GB7.g");
p("jack", "J7", 3680, 320, 0, { ref: "J7", value: "Speaker 2", role: "Speaker connection, all four in parallel." });
L("J7.T", "SPKR");
G("J7.S");
p("speaker", "SPK2", 3900, 320, 0, { ref: "SPK2", value: "Speaker", role: "One of the four speakers, wired in parallel." });
p("netlabel", "NB8", 3850, 300, 180, { label: "SPKR" });
w("SPK2.+", "NB8.n");
p("ground", "GB9", 3850, 340, 0);
w("SPK2.-", "GB9.g");
p("jack", "J8", 3680, 460, 0, { ref: "J8", value: "Speaker 3", role: "Speaker connection, all four in parallel." });
L("J8.T", "SPKR");
G("J8.S");
p("speaker", "SPK3", 3900, 460, 0, { ref: "SPK3", value: "Speaker", role: "One of the four speakers, wired in parallel." });
p("netlabel", "NB10", 3850, 440, 180, { label: "SPKR" });
w("SPK3.+", "NB10.n");
p("ground", "GB11", 3850, 480, 0);
w("SPK3.-", "GB11.g");
p("jack", "J9", 3680, 600, 0, { ref: "J9", value: "Speaker 4", role: "Speaker connection, all four in parallel." });
L("J9.T", "SPKR");
G("J9.S");
p("speaker", "SPK4", 3900, 600, 0, { ref: "SPK4", value: "Speaker", role: "One of the four speakers, wired in parallel." });
p("netlabel", "NB12", 3850, 580, 180, { label: "SPKR" });
w("SPK4.+", "NB12.n");
p("ground", "GB13", 3850, 620, 0);
w("SPK4.-", "GB13.g");

/* ================= Bias supply ================= */
p("diode", "D1", 1920, 1240, 90, { ref: "D1", value: "Rectifier", role: "Bias rectifier for the negative supply, cathode to the bias tap on the HV winding." });
L("D1.a", "BIAS raw");
L("D1.k", "BIAS AC");
p("ecap", "C68", 2010, 1240, 270, { ref: "C68", value: "8µF", role: "First bias filter cap, positive end to ground.", rating: "150V" });
G("C68.+");
L("C68.-", "BIAS raw");
p("resistor", "R78", 2110, 1240, 90, { ref: "R78", value: "10K", role: "Bias supply series resistor." });
L("R78.1", "BIAS raw");
L("R78.2", "BIAS", "-55V");
p("ecap", "C69", 2200, 1240, 270, { ref: "C69", value: "8µF", role: "Second bias filter cap, positive end to ground.", rating: "150V" });
G("C69.+");
L("C69.-", "BIAS");
p("resistor", "R79", 2300, 1240, 90, { ref: "R79", value: "56K", role: "Bias load resistor to ground." });
L("R79.1", "BIAS", "-55V");
p("ground", "BIASGND", 2300, 1290, 0);
w("R79.2", "BIASGND.g");

/* ================= Mains and power supply ================= */
p("block", "AC", 2460, 1240, 0, { ref: "AC", value: "2-prong plug", role: "Original 2-prong AC cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", blockPins: [{ name: "L", side: "R", label: "line" }, { name: "N", side: "R", label: "neutral" }] });
p("netlabel", "NB14", 2580, 1230, 0, { label: "AC L" });
w("AC.L", "NB14.n");
p("netlabel", "NB15", 2580, 1250, 0, { label: "AC N" });
w("AC.N", "NB15.n");
p("spdt", "GS", 2440, 1420, 0, { ref: "SW3", value: "Ground switch", role: "Ground (polarity) switch: puts the .05µF cap from either side of the mains to the chassis. Omit it with a grounded cord." });
L("GS.A", "AC L");
L("GS.B", "AC N");
L("GS.C", "GS");
p("capacitor", "C70", 2440, 1540, 0, { ref: "C70", value: ".05µF", role: "Ground-switch \"death cap\": leave it out of a modern build with a grounded cord.", rating: "600V" });
L("C70.1", "GS");
G("C70.2");
p("switch", "SW1", 2700, 1240, 0, { ref: "SW1", value: "AC switch", role: "Power switch." });
L("SW1.1", "AC L");
L("SW1.2", "PRI1");
p("fuse", "F1", 2700, 1400, 0, { ref: "F1", value: "3 AMP", role: "Mains fuse." });
L("F1.1", "AC N");
L("F1.2", "PRI2");
p("xfmr", "PT", 2920, 1400, 0, {
  ref: "TR1", value: "67233", role: "Power transformer TR1 (Fender 67233): HV winding with grounded center tap and bias tap; 6.3V heater winding with grounded center tap.",
  windings: [
    { side: "L", pins: ["P1", "P2"], label: "Primary" },
    { side: "R", pins: ["HV1", "BT", "HVCT", "HV2"], label: "HV" },
    { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
  ],
});
p("netlabel", "NB16", 2850, 1390, 180, { label: "PRI1" });
w("PT.P1", "NB16.n");
p("netlabel", "NB17", 2850, 1410, 180, { label: "PRI2" });
w("PT.P2", "NB17.n");
p("netlabel", "NB18", 2990, 1330, 0, { label: "HV1" });
w("PT.HV1", "NB18.n");
p("netlabel", "NB19", 2990, 1350, 0, { label: "BIAS AC" });
w("PT.BT", "NB19.n");
p("ground", "GB20", 3000, 1370, 0);
w("PT.HVCT", "GB20.g");
p("netlabel", "NB21", 2990, 1390, 0, { label: "HV2" });
w("PT.HV2", "NB21.n");
p("netlabel", "NB22", 2990, 1420, 0, { label: "H1" });
w("PT.H1", "NB22.n");
p("ground", "GB23", 3000, 1440, 0);
w("PT.HCT", "GB23.g");
p("netlabel", "NB24", 2990, 1460, 0, { label: "H2" });
w("PT.H2", "NB24.n");
p("diode", "D2", 3160, 1240, 0, { ref: "D2", value: "Rectifier", role: "One of three series silicon rectifiers on the upper end of the HV winding." });
p("diode", "D3", 3230, 1240, 0, { ref: "D3", value: "Rectifier", role: "One of three series silicon rectifiers on the upper end of the HV winding." });
p("diode", "D4", 3300, 1240, 0, { ref: "D4", value: "Rectifier", role: "One of three series silicon rectifiers on the upper end of the HV winding." });
p("diode", "D5", 3160, 1360, 0, { ref: "D5", value: "Rectifier", role: "One of three series silicon rectifiers on the lower end of the HV winding." });
p("diode", "D6", 3230, 1360, 0, { ref: "D6", value: "Rectifier", role: "One of three series silicon rectifiers on the lower end of the HV winding." });
p("diode", "D7", 3300, 1360, 0, { ref: "D7", value: "Rectifier", role: "One of three series silicon rectifiers on the lower end of the HV winding." });
L("D2.a", "HV1");
w("D2.k", "D3.a");
w("D3.k", "D4.a");
L("D4.k", "B+0");
L("D5.a", "HV2");
w("D5.k", "D6.a");
w("D6.k", "D7.a");
L("D7.k", "B+0");
p("lamp", "PL1", 3200, 1500, 0, { ref: "PL1", value: "Pilot light", role: "Pilot light on the 6.3V winding." });
L("PL1.1", "H1");
L("PL1.2", "H2");
p("ecap", "C71", 3460, 1300, 90, { ref: "C71", value: "20µF", role: "First filter cap (one of two in parallel, ahead of the standby switch).", rating: "600V" });
L("C71.+", "B+0");
G("C71.-");
p("ecap", "C72", 3550, 1300, 90, { ref: "C72", value: "20µF", role: "First filter cap (second of the pair).", rating: "600V" });
L("C72.+", "B+0");
G("C72.-");
p("switch", "SW2", 3500, 1460, 0, { ref: "SW2", value: "Standby", role: "Standby switch between the rectifier and the rest of the supply." });
L("SW2.1", "B+0");
L("SW2.2", "B+1");
p("choke", "CH", 3700, 1460, 0, { ref: "CH", value: "125C1A", role: "Filter choke (Fender 125C1A)." });
L("CH.1", "B+1");
L("CH.2", "B+2", "+458V");
p("ecap", "C73", 3650, 1300, 90, { ref: "C73", value: "20µF", role: "Screen supply filter cap.", rating: "600V" });
L("C73.+", "B+2", "+458V");
G("C73.-");
p("resistor", "R80", 3900, 1460, 0, { ref: "R80", value: "4700", role: "Dropping resistor to the phase inverter supply.", rating: "1W" });
L("R80.1", "B+2", "+458V");
L("R80.2", "B+3", "+430V");
p("ecap", "C74", 3760, 1300, 90, { ref: "C74", value: "20µF", role: "Phase inverter supply filter cap.", rating: "600V" });
L("C74.+", "B+3", "+430V");
G("C74.-");
p("resistor", "R81", 4100, 1460, 0, { ref: "R81", value: "56K", role: "Dropping resistor to the preamp supply.", rating: "1W" });
L("R81.1", "B+3", "+430V");
L("R81.2", "B+4", "+250V");
p("ecap", "C75", 3870, 1300, 90, { ref: "C75", value: "20µF", role: "Preamp supply filter cap.", rating: "600V" });
L("C75.+", "B+4", "+250V");
G("C75.-");
p("resistor", "R82", 3700, 1580, 0, { ref: "R82", value: "56K", role: "Dropping resistor to the vibrato mixer supply.", rating: "1W" });
L("R82.1", "B+2", "+458V");
L("R82.2", "B+5", "+350V");
p("ecap", "C76", 3980, 1300, 90, { ref: "C76", value: "20µF", role: "Vibrato mixer supply filter cap.", rating: "600V" });
L("C76.+", "B+5", "+350V");
G("C76.-");
p("resistor", "R83", 3900, 1580, 0, { ref: "R83", value: "56K", role: "Dropping resistor to the vibrato oscillator supply.", rating: "1W" });
L("R83.1", "B+5", "+350V");
L("R83.2", "B+6", "+275V");
p("ecap", "C77", 4090, 1300, 90, { ref: "C77", value: "20µF", role: "Vibrato oscillator supply filter cap.", rating: "600V" });
L("C77.+", "B+6", "+275V");
G("C77.-");

const schematic: Schematic = {
  title: "Fender Concert 6G12",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 40, y: 0, width: 900, text: "Voltages as printed by Fender: read to ground with an electronic voltmeter, ±20%. All resistors 1/2W and all caps at least 400V unless marked. Nodes on the drawing: circled A = B+4, B = B+2, C = shared first-stage cathodes, D = shared second-stage cathodes; B+4, B+5 and B+6 voltages come from the layout page." },
    { id: "a2", x: 2820, y: 1640, width: 600, text: "6.3V heater winding (center tap grounded): to all heaters and the pilot light. 7025: pins 4+5 to one side, pin 9 to the other; 6L6GC: pins 2 and 7." },
  ],
};

const entry: AmpEntry = {
  slug: "fender-concert-6g12",
  name: "Concert 6G12",
  maker: "Fender",
  family: "Concert",
  code: "6G12",
  era: "Brown",
  summary:
    "The first brown Concert: two channels with treble, bass and volume, an early harmonic vibrato that shifts the signal between a high-passed and a low-passed path, a long-tail phase inverter with presence, and two fixed-bias 6L6GCs on a silicon rectifier.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's 6G12 schematic (page 1). The layout page (page 2) is not transcribed yet, so this entry has no layout. Low-resolution scan. The schematic prints the 6L6GC screen resistors as 470K 1W; the layout page says 470 1W, and 470 is used here because 470K would starve the screens. The channels are not named on either page: the one feeding the vibrato mixer is called Vibrato here, the other Normal. The .05µF-200 below the intensity pot is read as going from ground to the inverter's grid node, together with the 1M to ground. The B+4 (+250V), B+5 (+350V) and B+6 (+275V) voltages are read from the layout page. The mixer's cathode bypass is read as 2µF (2-25 on both pages). The schematic has no pin numbers: the ones shown follow common practice. The rectifiers have no type number printed. Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Concert/6G12 Brown1.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] },
    { file: "Amps1/Fender/Concert/6G12 Brown1.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 40W",
    preamp: "5 × 7025 (channels, vibrato oscillator, vibrato mixer, phase inverter)",
    powerTubes: "2 × 6L6GC (push-pull, fixed bias)",
    rectifier: "Silicon (3 + 3 diodes in series)",
    bias: "fixed",
    controls: "Vibrato: volume, treble, bass, speed, intensity · Normal: volume, treble, bass · Presence",
    speaker: "Four speakers in parallel; match the OT secondary",
    difficulty: 5,
    buildHours: "40–55",
    approxCost: "$900–1500",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 2,
    board: "eyelet",
    standby: true,
    tremolo: "other",
    deathCap: true,
    extraSteps: [
      {
        title: "Bias supply first",
        body: "Wire the bias rectifier (a 1N4007 works), the 10K/56K network and the two 8µF/150V caps (+ ends to ground), and confirm about -55V at the 220K grid resistors before the output tubes go in.",
        warning: "With no bias voltage the output tubes run away: always confirm the negative bias before installing them.",
      },
      {
        title: "Harmonic vibrato",
        body: "The vibrato channel's signal splits into a high-passed path to one mixer grid and a low-passed path to the other. The oscillator drives the two grids in opposite phase, so the sound swings between highs and lows. Test the amp through the Normal channel first, then check the oscillator and the mixer.",
      },
    ],
    finalNotes: "Feedback runs from the speaker output through 6800 to the feedback node. If the amp squeals at turn-on, swap the OT primary leads.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalGridBias: "-55V",
    typicalPlate: "+456V",
  }),
  mods: [
    { title: "Grounded cord, no ground switch", body: "Fit a 3-prong cord, bond earth to the chassis, and remove the ground switch and its .05µF cap (C70). A safety upgrade for every build." },
    {
      title: "Adjustable bias",
      body: "Replace the 56K bias load (R79) with a 39K resistor in series with a 25K pot wired as a variable resistor, so the idle current can be set. Start at full resistance (most negative bias).",
      patch: {
        removeParts: ["BIASGND"],
        changeParts: [{ id: "R79", set: { value: "39K" } }],
        addParts: [
          { id: "mod-VR1", kind: "pot", x: 2300, y: 1360, rot: 90, ref: "VR10", value: "25K", role: "Bias adjust trim pot, wired as a variable resistor." },
          { id: "mod-G1", kind: "ground", x: 2300, y: 1420, rot: 0 },
        ],
        addWires: [
          { id: "mod-w1", a: "R79.2", b: "mod-VR1.cw" },
          { id: "mod-w2", a: "mod-VR1.ccw", b: "mod-G1.g" },
          { id: "mod-w3", a: "mod-VR1.w", b: "mod-VR1.ccw", route: "hv" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 2,
    noval: 5,
    knobs: 9,
    footswitch: true,
    extra: [
      { item: "Switched input jacks", qty: 4 },
      { item: "Pedal jack", qty: 1 },
      { item: "Ground switch (SPDT, center off)", qty: 1 },
      { item: "Standby switch (SPST)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
