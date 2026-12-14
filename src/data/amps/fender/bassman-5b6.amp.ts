/**
 * Fender Bassman 5B6 (TV-front) — transcribed from the original Fender schematic
 * (page 1, with the remote control-panel wiring) and parts layout (page 2) of
 * Amps1/Fender/Bassman/5B6 WPTw.pdf.
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 * Layout positions are page inches measured off page 2 rendered at 100 dpi; the
 * control panel (drawn on page 1) is placed below the chassis.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { Layout, LayoutWire, WireColor } from "@/lib/layout/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

/* ======================= Schematic ======================= */

let wn = 0;
const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({ id, kind, x, y, rot, ...extra });
const w = (a: string, b: string, extra: Partial<Wire> = {}): Wire => ({ id: `w${++wn}`, a, b, ...extra });
const gnd = (id: string, x: number, y: number) => p("ground", id, x, y, 0);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string, voltage?: string) =>
  p("netlabel", id, x, y, rot, { label, voltages: voltage ? { net: voltage } : undefined });
const R = (id: string, x: number, y: number, rot: Rotation, value: string, role: string, rating = "1/2W") => p("resistor", id, x, y, rot, { ref: id, value, rating, role });
const C = (id: string, x: number, y: number, rot: Rotation, value: string, rating: string, role: string) => p("capacitor", id, x, y, rot, { ref: id, value, rating, role });
const E = (id: string, x: number, y: number, rot: Rotation, value: string, rating: string, role: string) => p("ecap", id, x, y, rot, { ref: id, value, rating, role });

const parts: Part[] = [
  /* ---- Inputs (on the remote control panel) and V1 ---- */
  p("jacksw", "J1", 60, 200, 0, { ref: "J1", value: "Input 1", role: "Input 1 (control panel). Its switch contact grounds the grid with no plug inserted." }),
  gnd("G1", 120, 250),
  gnd("G2", 90, 250),
  jn("JT1", 160, 200),
  R("R1", 160, 250, 90, "2 MEG", "Input 1 grid-leak resistor (on the control panel)."),
  gnd("G3", 160, 300),
  p("jacksw", "J2", 60, 480, 0, { ref: "J2", value: "Input 2", role: "Input 2 (control panel)." }),
  gnd("G4", 120, 530),
  gnd("G5", 90, 530),
  jn("JT2", 160, 480),
  R("R2", 160, 530, 90, "2 MEG", "Input 2 grid-leak resistor (on the control panel)."),
  gnd("G6", 160, 580),
  p("triode", "V1a", 300, 200, 0, { ref: "V1a", value: "6SC7", role: "Input 1 gain stage. The two 6SC7 triodes share the cathode and their plates are tied together.", pinNums: { P: "5", G: "4", K: "6" }, voltages: { P: "+160V", K: "+2.1V" } }),
  p("triode", "V1b", 300, 480, 0, { ref: "V1b", value: "6SC7", role: "Input 2 gain stage (common cathode and plate with V1a).", pinNums: { P: "2", G: "3", K: "6" }, voltages: { P: "+160V", K: "+2.1V" } }),
  jn("JK1", 300, 270),
  R("R3", 300, 310, 90, "2500", "Common cathode resistor."),
  gnd("G7", 300, 360),
  jn("JK1b", 360, 270),
  E("C1", 360, 310, 90, "250µF", "6V", "Common cathode bypass."),
  gnd("G8", 360, 360),
  nl("NK1", 360, 250, 270, "V1 K"),
  nl("NK2", 300, 550, 90, "V1 K"),
  jn("JP1", 300, 130),
  jn("JP2", 400, 130),
  R("R4", 400, 80, 90, "250K", "Common plate load (value from the layout; not marked on the schematic)."),
  nl("NB3a", 400, 30, 270, "B+3", "+300V"),
  jn("JP3", 460, 130),
  C("C2", 520, 130, 0, ".1µF", "600V", "Coupling cap to the volume control."),
  p("pot", "VR1", 580, 190, 90, { ref: "VR1", value: "1 MEG", role: "Volume (control panel)." }),
  gnd("G9", 580, 250),
  C("C3", 460, 200, 90, ".1µF", "600V", "Tone cap: with the tone pot, a variable treble cut across the plate."),
  p("pot", "VR2", 460, 290, 90, { ref: "VR2", value: "¼ MEG", role: "Tone control (control panel): rheostat from the .1µF cap to ground." }),
  gnd("G10", 460, 350),
  gnd("G11", 500, 320),

  /* ---- V2: 6SL7GT paraphase inverter ---- */
  p("triode", "V2a", 700, 190, 0, { ref: "V2a", value: "6SL7GT", role: "Voltage amplifier and first half of the paraphase inverter; feedback enters at its cathode.", pinNums: { P: "5", G: "4", K: "6" }, voltages: { P: "+180V", K: "+2.6V" } }),
  jn("JK2", 700, 260),
  R("R5", 700, 300, 90, "5000", "V2a cathode resistor, returned to the feedback divider."),
  jn("JK2b", 760, 260),
  E("C4", 760, 300, 90, "25µF", "25V", "V2a cathode bypass, to the feedback divider."),
  jn("JFB", 700, 360),
  jn("JFB2", 760, 360),
  nl("NFB1", 670, 360, 180, "FB"),
  jn("JP4", 700, 110),
  R("R6", 700, 70, 90, "250K", "V2a plate load."),
  nl("NB3b", 700, 25, 270, "B+3", "+300V"),
  C("C5", 800, 110, 0, ".1µF", "600V", "Coupling cap to the upper 5881."),
  jn("JG4", 900, 110),
  R("R9", 900, 170, 90, "250K", "Upper 5881 grid-leak (upper part of the divider)."),
  jn("JPI", 900, 230),
  nl("NPI1", 930, 230, 0, "PI G"),
  R("R10", 900, 280, 90, "6800", "Bottom of the upper grid-leak divider: its tap drives the V2b grid (paraphase)."),
  gnd("G12", 900, 330),
  p("triode", "V2b", 700, 600, 0, { ref: "V2b", value: "6SL7GT", role: "Inverting half of the paraphase: grid fed from the tap on the upper 5881 grid leak.", pinNums: { P: "2", G: "1", K: "3" }, voltages: { P: "+180V", K: "+2.6V" } }),
  nl("NPI2", 630, 600, 180, "PI G"),
  R("R7", 700, 680, 90, "5000", "V2b cathode resistor."),
  gnd("G13", 700, 730),
  E("C6", 760, 680, 90, "25µF", "25V", "V2b cathode bypass."),
  gnd("G14", 760, 730),
  jn("JP5", 700, 540),
  R("R8", 700, 500, 90, "250K", "V2b plate load."),
  nl("NB3c", 700, 440, 270, "B+3", "+300V"),
  C("C7", 800, 540, 0, ".1µF", "600V", "Coupling cap to the lower 5881."),
  jn("JG5", 900, 540),
  R("R11", 900, 600, 90, "250K", "Lower 5881 grid-leak."),
  gnd("G15", 900, 650),

  /* ---- Power stage (cathode bias) ---- */
  p("pentode", "V4", 980, 110, 0, { ref: "V4", value: "5881", role: "Push-pull power tube, cathode biased (shared 250Ω).", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+390V", G2: "+320V", K: "+27V" } }),
  p("pentode", "V5", 980, 540, 0, { ref: "V5", value: "5881", role: "Push-pull power tube, cathode biased (shared 250Ω).", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+390V", G2: "+320V", K: "+27V" } }),
  nl("NB2a", 1050, 100, 0, "B+2", "+320V"),
  nl("NB2b", 1050, 530, 0, "B+2", "+320V"),
  jn("JKP", 1060, 320),
  R("R12", 1060, 370, 90, "250", "Shared cathode bias resistor for the 5881s.", "10W"),
  gnd("G16", 1060, 420),
  E("C8", 1010, 370, 90, "25µF", "25V", "Bypass across the 250Ω cathode resistor."),
  gnd("G17", 1010, 420),
  p("xfmr", "OT", 1220, 320, 0, {
    ref: "OT",
    value: "Bassman OT",
    role: "Push-pull output transformer; center tap to B+1.",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Sec." },
    ],
  }),
  nl("NB1a", 1140, 320, 180, "B+1", "+400V"),
  gnd("G18", 1270, 360),
  jn("JS", 1340, 310),
  p("jack", "J3", 1340, 230, 90, { ref: "J3", value: "Speaker jack", role: "Speaker jack (one 15\" speaker on the original)." }),
  gnd("G19", 1320, 290),
  R("R13", 1340, 370, 90, "6800", "Feedback divider, top."),
  jn("JD", 1340, 430),
  nl("NFB2", 1370, 430, 0, "FB"),
  R("R14", 1340, 480, 90, "25", "Feedback divider, bottom (25Ω to ground): the V2a cathode returns here."),
  gnd("G20", 1340, 530),

  /* ---- Mains ---- */
  p("block", "AC", 60, 880, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  jn("JSW", 220, 820),
  C("C9", 220, 860, 90, ".05µF", "600V", "Line-to-chassis \"death cap\" at the switch. Leave it out of a modern build with a grounded cord."),
  gnd("G21", 220, 900),
  p("switch", "SW1", 280, 820, 0, { ref: "SW1", value: "Switch", role: "Power switch." }),
  p("fuse", "F1", 280, 920, 0, { ref: "F1", value: "2 AMP", role: "Mains fuse." }),

  /* ---- Power transformer, rectifier, filters ---- */
  p("xfmr", "PT", 420, 860, 0, {
    ref: "PT",
    value: "Bassman PT",
    role: "Power transformer: 117V primary; HV winding with grounded center tap; 5V rectifier winding; 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "117V" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G22", 500, 810),
  p("rectifier", "V6", 600, 810, 270, { ref: "V6", value: "5U4G", role: "Full-wave rectifier; B+ is taken from the filament.", pinNums: { P1: "6", P2: "4", F1: "2", F2: "8" } }),
  jn("JR", 680, 800),
  gnd("G23", 500, 910),
  p("lamp", "PL1", 540, 950, 90, { ref: "PL1", value: "Pilot lite", role: "Pilot light on the 6.3V winding." }),
  gnd("G24", 540, 1000),
  jn("JB1", 760, 800),
  nl("NB1b", 760, 770, 270, "B+1", "+400V"),
  E("C10", 760, 840, 90, "16µF", "450V", "First filter cap (B+1)."),
  gnd("G25", 760, 890),
  jn("JB1b", 820, 800),
  E("C11", 820, 840, 90, "16µF", "450V", "Second B+1 filter cap."),
  gnd("G26", 820, 890),
  R("R15", 890, 800, 0, "10K", "Dropping resistor to the screen supply (B+2)."),
  jn("JB2", 960, 800),
  nl("NB2c", 960, 770, 270, "B+2", "+320V"),
  E("C12", 960, 840, 90, "16µF", "450V", "B+2 filter cap."),
  gnd("G27", 960, 890),
  R("R16", 1030, 800, 0, "10K", "Dropping resistor to the preamp supply (B+3)."),
  jn("JB3", 1100, 800),
  nl("NB3d", 1100, 770, 270, "B+3", "+300V"),
  E("C13", 1100, 840, 90, "16µF", "450V", "B+3 filter cap."),
  gnd("G28", 1100, 890),
];

wn = 0;
const wires: Wire[] = [
  // inputs
  w("J1.T", "JT1.j"),
  w("J1.SW", "G1.g", { via: [[120, 180]] }),
  w("J1.S", "G2.g"),
  w("JT1.j", "R1.1"),
  w("R1.2", "G3.g"),
  w("JT1.j", "V1a.G"),
  w("J2.T", "JT2.j"),
  w("J2.SW", "G4.g", { via: [[120, 460]] }),
  w("J2.S", "G5.g"),
  w("JT2.j", "R2.1"),
  w("R2.2", "G6.g"),
  w("JT2.j", "V1b.G"),
  // V1 common cathode
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R3.1"),
  w("R3.2", "G7.g"),
  w("JK1.j", "JK1b.j"),
  w("JK1b.j", "C1.+"),
  w("C1.-", "G8.g"),
  w("JK1b.j", "NK1.n"),
  w("V1b.K", "NK2.n"),
  // V1 plates (tied), volume and tone
  w("V1a.P", "JP1.j"),
  w("JP1.j", "JP2.j"),
  w("V1b.P", "JP2.j", { via: [[300, 420], [400, 420]] }),
  w("JP2.j", "R4.2"),
  w("R4.1", "NB3a.n"),
  w("JP2.j", "JP3.j"),
  w("JP3.j", "C2.1"),
  w("C2.2", "VR1.cw"),
  w("VR1.ccw", "G9.g"),
  w("JP3.j", "C3.1"),
  w("C3.2", "VR2.cw"),
  w("VR2.ccw", "G10.g"),
  w("VR2.w", "G11.g", { via: [[500, 290]] }),
  // V2a
  w("VR1.w", "V2a.G"),
  w("V2a.K", "JK2.j"),
  w("JK2.j", "R5.1"),
  w("JK2.j", "JK2b.j"),
  w("JK2b.j", "C4.+"),
  w("R5.2", "JFB.j"),
  w("C4.-", "JFB2.j"),
  w("JFB.j", "JFB2.j"),
  w("JFB.j", "NFB1.n"),
  w("V2a.P", "JP4.j"),
  w("JP4.j", "R6.2"),
  w("R6.1", "NB3b.n"),
  w("JP4.j", "C5.1"),
  w("C5.2", "JG4.j"),
  w("JG4.j", "R9.1"),
  w("R9.2", "JPI.j"),
  w("JPI.j", "R10.1"),
  w("R10.2", "G12.g"),
  w("JPI.j", "NPI1.n"),
  // V2b
  w("NPI2.n", "V2b.G"),
  w("V2b.K", "R7.1"),
  w("R7.1", "C6.+", { route: "vh" }),
  w("R7.2", "G13.g"),
  w("C6.-", "G14.g"),
  w("V2b.P", "JP5.j"),
  w("JP5.j", "R8.2"),
  w("R8.1", "NB3c.n"),
  w("JP5.j", "C7.1"),
  w("C7.2", "JG5.j"),
  w("JG5.j", "R11.1"),
  w("R11.2", "G15.g"),
  // power tubes
  w("JG4.j", "V4.G1"),
  w("JG5.j", "V5.G1"),
  w("V4.G2", "NB2a.n", { via: [[1020, 100]] }),
  w("V5.G2", "NB2b.n", { via: [[1020, 530]] }),
  w("V4.K", "JKP.j", { via: [[980, 180], [1060, 180]] }),
  w("V5.K", "JKP.j", { via: [[980, 610], [1100, 610], [1100, 320]] }),
  w("JKP.j", "R12.1"),
  w("R12.2", "G16.g"),
  w("JKP.j", "C8.+", { via: [[1010, 320]] }),
  w("C8.-", "G17.g"),
  w("V4.P", "OT.P1", { via: [[980, 40], [1150, 40], [1150, 300]] }),
  w("V5.P", "OT.P2", { via: [[980, 470], [1150, 470], [1150, 340]] }),
  w("OT.CT", "NB1a.n"),
  w("OT.S2", "G18.g", { via: [[1270, 330]] }),
  w("OT.S1", "JS.j"),
  w("JS.j", "J3.T"),
  w("J3.S", "G19.g"),
  w("JS.j", "R13.1"),
  w("R13.2", "JD.j"),
  w("JD.j", "R14.1"),
  w("R14.2", "G20.g"),
  w("JD.j", "NFB2.n"),
  // mains
  w("AC.L", "JSW.j", { route: "vh" }),
  w("JSW.j", "C9.1"),
  w("C9.2", "G21.g"),
  w("JSW.j", "SW1.1"),
  w("AC.N", "F1.1", { route: "vh" }),
  w("SW1.2", "PT.P1"),
  w("F1.2", "PT.P2"),
  // rectifier, heaters
  w("PT.HV1", "V6.P2"),
  w("PT.HV2", "V6.P1"),
  w("PT.HVCT", "G22.g", { via: [[500, 800]] }),
  w("PT.F1", "V6.F1", { via: [[660, 840], [660, 820]] }),
  w("PT.F2", "JR.j", { via: [[680, 860]] }),
  w("JR.j", "V6.F2"),
  w("PT.H1", "G23.g", { via: [[500, 890]] }),
  w("PT.H2", "PL1.1", { via: [[540, 910]] }),
  w("PL1.2", "G24.g"),
  // filters
  w("JR.j", "JB1.j"),
  w("JB1.j", "NB1b.n"),
  w("JB1.j", "C10.+"),
  w("C10.-", "G25.g"),
  w("JB1.j", "JB1b.j"),
  w("JB1b.j", "C11.+"),
  w("C11.-", "G26.g"),
  w("JB1b.j", "R15.1"),
  w("R15.2", "JB2.j"),
  w("JB2.j", "NB2c.n"),
  w("JB2.j", "C12.+"),
  w("C12.-", "G27.g"),
  w("JB2.j", "R16.1"),
  w("R16.2", "JB3.j"),
  w("JB3.j", "NB3d.n"),
  w("JB3.j", "C13.+"),
  w("C13.-", "G28.g"),
];

const schematic: Schematic = {
  title: "Fender Bassman 5B6",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 120, y: 620, width: 460, text: "Inputs, 2 MEG grid leaks, volume and tone are on a separate control panel, cabled to the chassis through an octal plug: pin 1 input 2, pin 2 input 1, pin 3 volume wiper, pin 4 volume (from the .1µF), pin 5 tone, pin 8 ground to the cable shield (pin assignments read off the drawing; uncertain)." },
    { id: "a2", x: 600, y: 960, width: 520, text: "The schematic shows no voltages: voltages here are from the layout page. 6.3V winding (one side grounded) feeds all filaments and the pilot lite: 6SC7/6SL7GT pins 7+8, 5881 pins 2+7." },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });

const SOCK: Record<string, { x: number; y: number; rot: number; n: 8 | 9 }> = {
  V6: { x: 4.35, y: 5.1, rot: 200, n: 8 },
  V1: { x: 9.25, y: 5.35, rot: 15, n: 8 },
  V2: { x: 11.55, y: 5.35, rot: 15, n: 8 },
  V4: { x: 14.05, y: 5.35, rot: 15, n: 8 },
  V5: { x: 16.85, y: 5.35, rot: 15, n: 8 },
};
const r2 = (v: number) => Math.round(v * 100) / 100;
function exits(ref: string, dir: "up" | "down"): [number, number][] {
  const [id, pin] = ref.split(".");
  const s = SOCK[id];
  if (!s) return [];
  const a = (((s.n === 8 ? (Number(pin) - 0.5) * 45 : Number(pin) * 36) + s.rot) * Math.PI) / 180;
  const p: [number, number] = [r2(s.x + 0.85 * Math.sin(a)), r2(s.y - 0.85 * Math.cos(a))];
  if (dir === "down" && p[1] < s.y + 0.8) return [p, [p[0], r2(s.y + 0.9)]];
  if (dir === "up" && p[1] > s.y - 0.8) return [p, [p[0], r2(s.y - 0.9)]];
  return [p];
}
/** Sockets sit above the board here: board wires leave downward, heater wires run above. */
function routeSockets(ws: LayoutWire[]): LayoutWire[] {
  return ws.map((w) => {
    const ia = w.a.split(".")[0];
    const ib = w.b.split(".")[0];
    if (ia === ib || (!SOCK[ia] && !SOCK[ib])) return w;
    const dir = (SOCK[ia] && SOCK[ib]) || ["GV1", "PL"].includes(ia) || ["GV1", "PL"].includes(ib) ? "up" : "down";
    return { ...w, via: [...exits(w.a, dir), ...(w.via ?? []), ...exits(w.b, dir).reverse()] };
  });
}

/** Eyelet board: one column per part, eyelets at the top (y 6.75) and bottom (y 9.55). */
const cols: [string, number][] = [
  ["c1", 4.45], ["c2", 5.4], ["c3", 6.35], ["c4", 7.35], ["c5", 8.15], ["c6", 8.65], ["c7", 9.25], ["c8", 9.95],
  ["c9", 10.45], ["c10", 10.75], ["c11", 11.3], ["c12", 11.85], ["c13", 12.35], ["c14", 12.65], ["c15", 12.95],
  ["c16", 13.65], ["c17", 14.25], ["c18", 14.55], ["c19", 15.05], ["c20", 15.6], ["c21", 16.1],
];
const MB: Record<string, [number, number]> = {};
for (const [n, x] of cols) {
  MB[`t${n}`] = [x, 6.75];
  MB[`b${n}`] = [x, 9.55];
}

const layout: Layout = {
  title: "Fender 5B6 parts layout",
  source: { kind: "manufacturer", maker: "Fender", reference: "Fender \"Bassman\" Amplifier Parts Layout (Amps1/Fender/Bassman/5B6 WPTw.pdf, page 2); control panel from page 1" },
  notToScale: true,
  chassis: {
    x: 0.45,
    y: 1.9,
    w: 18.1,
    h: 10.85,
    rearLabel: "Top of drawing",
    frontLabel: "Bottom of drawing",
    folds: [{ y: 4.15 }, { y: 10.45 }],
    panels: [
      { x: 8.0, y: 2.6, label: "Chassis side" },
      { x: 2.2, y: 9.9, label: "Chassis pan" },
      { x: 5.5, y: 11.6, label: "Chassis side" },
    ],
  },
  boards: [{ id: "MB", kind: "eyelet", label: "Eyelet board", rect: [3.95, 6.5, 12.7, 3.4], terminals: MB }],
  fixtures: [
    { id: "V6", kind: "octal", label: "5U4G", ...SOCK.V6, part: "V6", pinMap: { "2": "V6.F1", "4": "V6.P2", "6": "V6.P1", "8": "V6.F2" } },
    { id: "V1", kind: "octal", label: "6SC7", ...SOCK.V1, part: "V1a", pinMap: { "5": "V1a.P", "4": "V1a.G", "6": "V1a.K", "2": "V1b.P", "3": "V1b.G" } },
    { id: "V2", kind: "octal", label: "6SL7GT", ...SOCK.V2, part: "V2a", pinMap: { "5": "V2a.P", "4": "V2a.G", "6": "V2a.K", "2": "V2b.P", "1": "V2b.G", "3": "V2b.K" } },
    { id: "V4", kind: "octal", label: "5881", ...SOCK.V4, part: "V4", pinMap: { "3": "V4.P", "4": "V4.G2", "5": "V4.G1", "8": "V4.K" } },
    { id: "V5", kind: "octal", label: "5881", ...SOCK.V5, part: "V5", pinMap: { "3": "V5.P", "4": "V5.G2", "5": "V5.G1", "8": "V5.K" } },
    {
      id: "PT",
      kind: "transformer",
      label: "Power trans.",
      shape: "circle",
      x: 2.15,
      y: 6.8,
      w: 1.1,
      part: "PT",
      leads: [
        { name: "blk1", color: "black", label: "black (primary)", at: [0.0, -0.7] },
        { name: "blk2", color: "black", label: "black (primary)", at: [0.2, -0.68] },
        { name: "grn1", color: "green", label: "green (6.3V)", at: [0.4, -0.6] },
        { name: "red1", color: "red", label: "red (HV)", at: [0.6, -0.4] },
        { name: "yel1", color: "yellow", label: "yellow (5V)", at: [0.68, -0.2] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [0.7, 0.0] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.68, 0.2] },
        { name: "grn2", color: "green", label: "green (6.3V, grounded side)", at: [-0.3, 0.65] },
        { name: "redyel", color: "redyellow", label: "red + yellow (HV center tap)", at: [0.2, 0.68] },
      ],
      pinMap: { blk1: "PT.P2", blk2: "PT.P1", grn1: "PT.H2", grn2: "PT.H1", red1: "PT.HV1", red2: "PT.HV2", yel1: "PT.F1", yel2: "PT.F2", redyel: "PT.HVCT" },
    },
    {
      id: "OT",
      kind: "transformer",
      label: "Out. trans.",
      shape: "circle",
      x: 17.75,
      y: 8.5,
      w: 0.7,
      part: "OT",
      leads: [
        { name: "blue", color: "blue", label: "blue (plate)", at: [-0.4, -0.35] },
        { name: "red", color: "red", label: "red (center tap)", at: [-0.25, -0.45] },
        { name: "brown", color: "brown", label: "brown (plate)", at: [0.0, -0.5] },
        { name: "black", color: "black", label: "black (secondary)", at: [-0.1, 0.5] },
        { name: "green", color: "green", label: "green (secondary)", at: [0.1, 0.5] },
      ],
      pinMap: { blue: "OT.P1", red: "OT.CT", brown: "OT.P2", black: "OT.S2", green: "OT.S1" },
    },
    { id: "SJ", kind: "generic", label: "Spkr. jack", x: 17.65, y: 12.25, w: 0.3, h: 0.5, part: "J3", terminals: { tip: [0.05, -0.55], sleeve: [0.3, -0.4] }, pinMap: { tip: "J3.T", sleeve: "J3.S" } },
    { id: "ACL", kind: "generic", label: "A.C. line", shape: "circle", x: 1.45, y: 3.45, w: 0.65, part: "AC", terminals: { a: [0.3, -0.15], b: [0.35, 0.15] }, pinMap: { a: "AC.L", b: "AC.N" }, note: "Black and white leads." },
    { id: "FU", kind: "generic", label: "2 AMP fuse", shape: "circle", x: 2.85, y: 3.55, w: 0.7, part: "F1", terminals: { a: [-0.35, 0.1], b: [0.0, 0.35] }, pinMap: { a: "F1.1", b: "F1.2" } },
    { id: "ACS", kind: "generic", label: "A.C. switch", x: 4.4, y: 2.85, w: 0.4, h: 0.6, part: "SW1", terminals: { a: [-0.15, 0.3], b: [0.15, 0.3] }, pinMap: { a: "SW1.1", b: "SW1.2" } },
    { id: "PL", kind: "generic", label: "Pilot lite", shape: "circle", x: 6.95, y: 2.95, w: 0.65, part: "PL1", terminals: { a: [0.0, 0.35], b: [0.25, 0.25] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "CPS", kind: "octal", label: "Control-panel socket", x: 10.2, y: 11.65, rot: 247.5, pinMap: {}, note: "Mates with the control panel's octal plug." },
    { id: "jFB", kind: "joint", label: "", x: 15.85, y: 11.25, pinMap: {} },
    { id: "jK", kind: "joint", label: "common cathode", x: 8.45, y: 6.35, part: "V1b", pinMap: { j: "V1b.K" }, note: "The 6SC7's single cathode (pin 6) serves both triodes." },
    // remote control panel (drawn on page 1), placed below the chassis
    { id: "TONE", kind: "generic", label: "Tone ¼ MEG (control panel)", shape: "circle", x: 1.15, y: 14.0, w: 0.8, part: "VR2", terminals: { "1": [-0.1, 0.32], "3": [0.4, 0.2], "2": [0.4, -0.15] }, pinMap: { "1": "VR2.ccw", "2": "VR2.w", "3": "VR2.cw" } },
    { id: "VOL", kind: "generic", label: "Vol. 1 MEG (control panel)", shape: "circle", x: 3.0, y: 13.95, w: 0.8, part: "VR1", terminals: { "1": [0.42, -0.15], "2": [0.45, 0.2], "3": [-0.05, 0.32] }, pinMap: { "1": "VR1.ccw", "2": "VR1.w", "3": "VR1.cw" } },
    { id: "J1", kind: "generic", label: "Input 1 (control panel)", x: 5.45, y: 13.75, w: 0.3, h: 0.5, part: "J1", terminals: { tip: [-0.05, 0.45], sw: [0.1, 0.0], sleeve: [0.35, 0.0] }, pinMap: { tip: "J1.T", sw: "J1.SW", sleeve: "J1.S" } },
    { id: "J2", kind: "generic", label: "Input 2 (control panel)", x: 6.95, y: 13.75, w: 0.3, h: 0.5, part: "J2", terminals: { tip: [-0.05, 0.45], sw: [0.1, 0.0], sleeve: [0.35, 0.0] }, pinMap: { tip: "J2.T", sw: "J2.SW", sleeve: "J2.S" } },
    { id: "GCP", kind: "groundlug", label: "Panel ground (to cable shield)", x: 4.3, y: 13.8, pinMap: {} },
    // chassis grounds
    { id: "GAC", kind: "groundlug", label: "Ground (.1 cap)", x: 1.0, y: 2.35, pinMap: {} },
    { id: "GPT", kind: "groundlug", label: "Ground (PT)", x: 2.7, y: 11.15, pinMap: {} },
    { id: "GB1", kind: "groundlug", label: "Ground (board)", x: 4.45, y: 10.75, pinMap: {} },
    { id: "GB2", kind: "groundlug", label: "Ground (board)", x: 8.5, y: 10.75, pinMap: {} },
    { id: "GB3", kind: "groundlug", label: "Ground (board)", x: 12.4, y: 10.1, pinMap: {} },
    { id: "GB4", kind: "groundlug", label: "Ground (board)", x: 16.2, y: 10.1, pinMap: {} },
    { id: "GV1", kind: "groundlug", label: "Ground (heater)", x: 10.05, y: 4.7, pinMap: {} },
    { id: "GFB", kind: "groundlug", label: "Ground (25Ω)", x: 14.2, y: 11.25, pinMap: {} },
    { id: "GSJ", kind: "groundlug", label: "Ground (speaker jack)", x: 18.0, y: 11.7, pinMap: {} },
    { id: "GCS", kind: "groundlug", label: "Ground (socket pin 8)", x: 9.0, y: 12.3, pinMap: {} },
  ],
  placements: [
    // filters
    { part: "C10", leads: { "+": "MB.tc1", "-": "MB.bc1" } },
    { part: "C11", leads: { "+": "MB.tc2", "-": "MB.bc2" } },
    { part: "C12", leads: { "+": "MB.tc3", "-": "MB.bc3" } },
    { part: "C13", leads: { "+": "MB.tc4", "-": "MB.bc4" } },
    { part: "R15", leads: { "1": "MB.tc2", "2": "MB.tc3" } },
    { part: "R16", leads: { "1": "MB.tc3", "2": "MB.tc4" } },
    // V1
    { part: "C1", leads: { "+": "MB.tc5", "-": "MB.bc5" } },
    { part: "R3", leads: { "1": "MB.tc6", "2": "MB.bc6" } },
    { part: "C2", leads: { "1": "MB.tc7", "2": "MB.bc7" } },
    { part: "C3", leads: { "1": "MB.tc8", "2": "MB.bc8" } },
    { part: "R4", leads: { "2": "MB.tc9", "1": "MB.bc9" } },
    // V2
    { part: "R5", leads: { "1": "MB.tc10", "2": "MB.bc10" } },
    { part: "C4", leads: { "+": "MB.tc11", "-": "MB.bc11" } },
    { part: "C6", leads: { "+": "MB.tc12", "-": "MB.bc12" } },
    { part: "R7", leads: { "1": "MB.tc13", "2": "MB.bc13" } },
    { part: "R10", leads: { "1": "MB.tc14", "2": "MB.bc14" } },
    { part: "R9", leads: { "1": "MB.tc15", "2": "MB.bc15" } },
    { part: "C5", leads: { "1": "MB.tc16", "2": "MB.bc16" } },
    { part: "R6", leads: { "1": "MB.tc17", "2": "MB.bc17" } },
    { part: "R8", leads: { "1": "MB.tc18", "2": "MB.bc18" } },
    { part: "C7", leads: { "1": "MB.tc19", "2": "MB.bc19" } },
    { part: "R12", leads: { "1": "MB.tc20", "2": "MB.bc20" } },
    { part: "C8", leads: { "+": "MB.tc21", "-": "MB.bc21" } },
    { part: "R11", leads: { "1": "MB.bc19", "2": "MB.bc21" } },
    // off-board
    { part: "R14", leads: { "2": "GFB.g", "1": "jFB.j" } },
    { part: "R13", leads: { "2": "jFB.j", "1": "SJ.tip" } },
    { part: "C9", leads: { "1": "ACS.a", "2": "GAC.g" } },
    { part: "R1", leads: { "1": "J1.tip", "2": "GCP.g" } },
    { part: "R2", leads: { "1": "J2.tip", "2": "GCP.g" } },
  ],
  wires: routeSockets([
    // mains
    lw("ACL.a", "ACS.a", "black", { via: [[3.6, 2.9]] }),
    lw("ACL.b", "FU.a", "white"),
    lw("FU.b", "PT.blk1", "black"),
    lw("ACS.b", "PT.blk2", "black"),
    // heaters (one side grounded)
    lw("PT.grn2", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PT.grn1", "PL.a", "green", { via: [[3.4, 4.2]] }),
    lw("PL.b", "GV1.g", "bare"),
    lw("PL.a", "V1.7", "green"),
    lw("V1.7", "V2.7", "green"),
    lw("V2.7", "V4.7", "green"),
    lw("V4.7", "V5.7", "green"),
    lw("V1.8", "GV1.g", "bare"),
    lw("V2.8", "GV1.g", "bare", { via: [[11.2, 4.4], [10.05, 4.4]] }),
    lw("V4.2", "GV1.g", "bare", { via: [[13.6, 4.3], [10.05, 4.3]] }),
    lw("V5.2", "GV1.g", "bare", { via: [[16.4, 4.25], [10.05, 4.25]] }),
    // rectifier
    lw("PT.red1", "V6.4", "red"),
    lw("PT.red2", "V6.6", "red"),
    lw("PT.yel1", "V6.2", "yellow"),
    lw("PT.yel2", "V6.8", "yellow"),
    lw("V6.8", "MB.tc1", "red", { note: "B+ from the 5U4G filament." }),
    // board: B+ and ground buses
    lw("MB.tc1", "MB.tc2", "bare", { note: "Under the board." }),
    lw("MB.bc1", "MB.bc2", "bare"),
    lw("MB.bc2", "MB.bc3", "bare"),
    lw("MB.bc3", "MB.bc4", "bare"),
    lw("MB.bc4", "MB.bc5", "bare"),
    lw("MB.bc5", "MB.bc6", "bare"),
    lw("MB.bc1", "GB1.g", "black"),
    lw("MB.bc6", "GB2.g", "black"),
    lw("MB.bc6", "MB.bc12", "bare", { via: [[8.65, 9.75], [11.85, 9.75]], note: "Ground bus, under the board." }),
    lw("MB.bc12", "MB.bc13", "bare"),
    lw("MB.bc13", "MB.bc14", "bare"),
    lw("MB.bc13", "GB3.g", "black"),
    lw("MB.bc14", "MB.bc20", "bare", { via: [[12.65, 9.8], [15.6, 9.8]] }),
    lw("MB.bc20", "MB.bc21", "bare"),
    lw("MB.bc21", "GB4.g", "black"),
    lw("MB.tc5", "MB.tc6", "bare"),
    lw("MB.tc7", "MB.tc8", "bare"),
    lw("MB.tc7", "MB.tc9", "bare", { via: [[9.25, 6.6], [10.45, 6.6]] }),
    lw("MB.tc4", "MB.bc9", "red", { via: [[7.6, 6.75], [7.75, 9.25], [10.45, 9.25]], note: "+300V to the plate loads, under the board." }),
    lw("MB.bc9", "MB.tc17", "red", { via: [[10.6, 9.3], [14.0, 9.3], [14.25, 7.0]] }),
    lw("MB.tc17", "MB.tc18", "bare"),
    lw("MB.tc10", "MB.tc11", "bare"),
    lw("MB.bc10", "MB.bc11", "bare"),
    lw("MB.tc12", "MB.tc13", "bare"),
    lw("MB.tc14", "MB.bc15", "bare", { via: [[12.8, 9.0]] }),
    lw("MB.tc15", "MB.bc16", "bare", { via: [[13.3, 9.3]] }),
    lw("MB.bc17", "MB.tc16", "bare", { via: [[14.1, 8.9], [13.8, 6.95]] }),
    lw("MB.bc18", "MB.tc19", "bare", { via: [[14.7, 8.9], [14.9, 6.95]] }),
    lw("MB.tc20", "MB.tc21", "bare"),
    // V1 (6SC7)
    lw("V1.6", "MB.tc5", "yellow"),
    lw("jK.j", "V1.6", "bare"),
    lw("V1.5", "MB.tc7", "yellow"),
    lw("V1.2", "MB.tc7", "yellow"),
    // V2 (6SL7GT)
    lw("V2.6", "MB.tc10", "yellow"),
    lw("V2.3", "MB.tc12", "yellow"),
    lw("V2.5", "MB.tc16", "yellow"),
    lw("V2.2", "MB.tc19", "yellow"),
    lw("V2.1", "MB.tc14", "yellow"),
    // 5881s
    lw("MB.bc16", "V4.5", "yellow"),
    lw("MB.bc19", "V5.5", "yellow", { via: [[15.3, 9.2], [15.3, 6.6]] }),
    lw("V4.8", "MB.tc20", "yellow"),
    lw("V5.8", "MB.tc20", "yellow", { note: "+27V cathodes." }),
    lw("MB.tc3", "V4.4", "red", { note: "+320V screens." }),
    lw("V4.4", "V5.4", "red", { via: [[14.3, 4.35], [16.4, 4.35]] }),
    lw("OT.blue", "V4.3", "blue"),
    lw("OT.brown", "V5.3", "brown"),
    lw("OT.red", "MB.tc1", "red", { via: [[16.0, 6.2], [4.6, 6.2]], note: "+400V to the OT center tap." }),
    // output and feedback
    lw("OT.green", "SJ.tip", "green"),
    lw("OT.black", "GSJ.g", "black"),
    lw("SJ.sleeve", "GSJ.g", "bare"),
    lw("jFB.j", "MB.bc10", "yellow", { via: [[11.0, 10.5]], note: "Feedback from the 25Ω/6800 divider." }),
    // control-panel socket (octal plug on the cable from the control panel)
    lw("MB.bc8", "CPS.5", "yellow", { via: [[11.0, 10.9], [11.0, 11.65]], note: "Tone." }),
    lw("MB.bc7", "CPS.4", "yellow", { via: [[10.8, 10.6]], note: "Volume (from the .1µF)." }),
    lw("V2.4", "CPS.3", "yellow", { via: [[10.65, 6.2], [10.7, 10.4]], note: "Volume wiper to the 6SL7GT grid." }),
    lw("V1.4", "CPS.2", "yellow", { via: [[9.6, 6.3], [9.6, 10.6]], note: "Input 1 to the 6SC7 grid." }),
    lw("V1.3", "CPS.1", "yellow", { via: [[9.3, 6.4], [9.3, 10.9]], note: "Input 2 to the 6SC7 grid." }),
    lw("CPS.8", "GCS.g", "bare"),
    // control panel
    lw("TONE.3", "CPS.5", "yellow", { style: "shielded", via: [[1.85, 14.2], [1.85, 13.15], [11.6, 13.15], [11.6, 11.65]], note: "Cable to the control panel (octal plug)." }),
    lw("TONE.2", "GCP.g", "bare"),
    lw("TONE.1", "GCP.g", "bare", { via: [[1.0, 14.6], [4.3, 14.6]], note: "Unused end tied to ground with the wiper (the drawing leaves it free)." }),
    lw("VOL.3", "CPS.4", "yellow", { style: "shielded", via: [[2.95, 13.05], [11.4, 13.05], [11.4, 11.15], [10.75, 11.15]] }),
    lw("VOL.2", "CPS.3", "yellow", { style: "shielded", via: [[3.75, 14.15], [3.75, 12.95], [9.1, 12.95], [9.1, 10.9], [10.2, 10.9]] }),
    lw("VOL.1", "GCP.g", "bare"),
    lw("J1.tip", "CPS.2", "yellow", { style: "shielded", via: [[5.4, 12.85], [9.3, 12.85], [9.3, 11.15], [9.7, 11.15]] }),
    lw("J2.tip", "CPS.1", "yellow", { style: "shielded", via: [[6.9, 12.75], [9.5, 12.75], [9.5, 11.65]] }),
    lw("J1.sw", "GCP.g", "bare"),
    lw("J1.sleeve", "GCP.g", "bare"),
    lw("J2.sw", "GCP.g", "bare"),
    lw("J2.sleeve", "GCP.g", "bare"),
    lw("GCP.g", "CPS.8", "bare", { note: "Panel ground to the cable shield, socket pin 8." }),
  ]),
  notes: [
    { x: 0.6, y: 15.0, w: 10, text: "Factory drawing: not to scale. The control panel below the chassis is drawn on page 1 and connects through an octal plug and cable. Under-board runs and wire routes simplified; eyelet positions approximate." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-bassman-5b6",
  name: "Bassman 5B6",
  maker: "Fender",
  family: "Bassman",
  code: "5B6",
  years: "1952–1954",
  era: "TV-front tweed",
  summary:
    "The original Fender Bassman: a 6SC7 input stage (two inputs, shared plate), a 6SL7GT paraphase inverter, two cathode-biased 5881s on a 5U4G, and a single 15\" speaker. The volume and tone controls and the inputs are on a separate control panel cabled to the chassis with an octal plug.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's original 5B6 schematic and parts layout. The schematic marks no voltages and doesn't print the 6SC7 plate-load value: 250K is taken from the layout, as are all voltages. The line cap is .05-600 on the schematic but \".1 MFD. 600 Volts\" on the layout (schematic value used). The tone pot's unused end is drawn free; it's tied to ground here. Octal tube pin numbers for the 6SC7 halves (grids 3/4, plates 2/5) and the control-cable plug pin assignments are read from a low-resolution drawing and are uncertain. Board eyelets are modeled one column per part with simplified under-board jumpers. Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Bassman/5B6 WPTw.pdf", pages: "1", contains: ["schematic", "notes"] },
    { file: "Amps1/Fender/Bassman/5B6 WPTw.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 26W",
    preamp: "1 × 6SC7, 1 × 6SL7GT",
    powerTubes: "2 × 5881 (push-pull, cathode bias)",
    rectifier: "5U4G",
    bias: "cathode",
    controls: "Volume, Tone (on a remote control panel)",
    speaker: "1 × 15\" (original); match the OT secondary",
    difficulty: 3,
    buildHours: "20–35",
    approxCost: "$700–1200",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5U4G",
    bias: "cathode",
    powerTube: "5881",
    powerTubeCount: 2,
    board: "eyelet",
    deathCap: true,
    extraSteps: [
      {
        title: "Control panel and cable",
        body: "The inputs, volume and tone live on a separate panel wired to an octal plug. Use shielded cable for the input and volume leads and bond the shield to pin 8 (ground) at both ends. Confirm each plug pin against the drawing before you power up.",
      },
      {
        title: "Paraphase inverter",
        body: "The 6SL7GT's second half is driven from a tap on the upper 5881's grid leak (250K over 6800 to ground). The feedback returns from a 6800/25Ω divider on the speaker output to the bottom of the first half's cathode resistor.",
      },
    ],
    finalNotes: "One side of the 6.3V winding is grounded (no center tap) on the 5B6.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "5881",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 250,
    sharedCathodeResistor: true,
    typicalCathode: "+27V",
    typicalPlate: "about +390V",
  }),
  mods: [
    { title: "Grounded cord, no line cap", body: "Fit a 3-prong cord, bond earth to the chassis, and remove the .05µF line-to-ground cap (C9). A safety upgrade for every build." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 6,
    knobs: 2,
    extra: [
      { item: "Remote control panel with octal plug and shielded cable", qty: 1 },
      { item: "Switched input jacks", qty: 2 },
      { item: "Speaker jack", qty: 1 },
      { item: "250Ω 10W resistor", qty: 1 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
