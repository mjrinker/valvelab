/**
 * Fender Tremolux 5G9: transcribed from the original Fender schematic (B-EI, page 1) of
 * Amps1/Fender/Tremolux/5G9 NPTw2.pdf, voltages as printed. Tube pins are from the layout (page 2).
 *
 * Fender drawings have no reference designators; ours are assigned here.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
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

const V = (id: string, x: number, y: number, value: string, role: string, pins: string, voltages: Record<string, string>, flip = false) => {
  const [P, G, K] = pins.split(",");
  return p("triode", id, x, y, flip ? 180 : 0, { ref: id, value, role, pinNums: { P, G, K }, voltages, ...(flip ? { mirror: true } : {}) });
};

const parts: Part[] = [];

const wires: Wire[] = [];

/** One input channel: two jacks, grid resistors and a 12AY7 half. `c` prefixes the part ids. */
function channel(c: string, name: string, who: string, n: number, oy: number, tube: string, pins: string) {
  parts.push(
    p("jacksw", `${c}J1`, 60, oy, 0, { ref: `${name} 1`, value: "Input 1", role: `${who}, input 1. Its switch contact grounds the input when nothing is plugged in.` }),
    p("jacksw", `${c}J2`, 60, oy + 120, 0, { ref: `${name} 2`, value: "Input 2", role: `${who}, input 2. With nothing plugged in, its switch contact joins it to input 1's tip.` }),
    gnd(`${c}G1`, 100, oy - 20),
    gnd(`${c}G2`, 100, oy + 40),
    gnd(`${c}G3`, 100, oy + 160),
    jn(`${c}JT1`, 120, oy),
    jn(`${c}JT2`, 150, oy),
    p("resistor", `${c}R1`, 150, oy + 50, 90, { ref: `R${n}`, value: "1M", rating: "1/2W", role: "Input grid-leak." }),
    gnd(`${c}G4`, 150, oy + 100),
    p("resistor", `${c}R2`, 210, oy, 0, { ref: `R${n + 1}`, value: "68K", rating: "1/2W", role: "Input 1 mixing resistor." }),
    p("resistor", `${c}R3`, 210, oy + 120, 0, { ref: `R${n + 2}`, value: "68K", rating: "1/2W", role: "Input 2 mixing resistor." }),
    jn(`${c}JG`, 270, oy + 50),
    V(tube, 340, oy + 50, "12AY7", `${who}, gain stage. Its cathode resistor is shared with the other channel.`, pins, { P: "+175V", K: "+2.5V" }),
    jn(`${c}JP`, 340, oy - 20),
    p("resistor", `${c}R4`, 340, oy - 60, 90, { ref: `R${n + 3}`, value: "100K", rating: "1/2W", role: "Plate load." }),
    nl(`${c}NB`, 340, oy - 110, 270, "B+3", "+310V"),
    p("capacitor", `${c}C1`, 470, oy - 20, 0, { ref: `C${n}`, value: ".1µF", rating: "400V", role: "Coupling cap to the volume control's wiper." }),
    jn(`${c}JV`, 520, oy - 20),
  );
  wires.push(
    w(`${c}J1.T`, `${c}JT1.j`),
    w(`${c}JT1.j`, `${c}JT2.j`),
    w(`${c}JT2.j`, `${c}R2.1`),
    w(`${c}JT2.j`, `${c}R1.1`),
    w(`${c}R1.2`, `${c}G4.g`),
    w(`${c}J1.SW`, `${c}G1.g`),
    w(`${c}J1.S`, `${c}G2.g`),
    w(`${c}J2.T`, `${c}R3.1`),
    w(`${c}J2.SW`, `${c}JT1.j`, { route: "hv" }),
    w(`${c}J2.S`, `${c}G3.g`),
    w(`${c}R2.2`, `${c}JG.j`),
    w(`${c}R3.2`, `${c}JG.j`),
    w(`${c}JG.j`, `${tube}.G`),
    w(`${tube}.P`, `${c}JP.j`),
    w(`${c}JP.j`, `${c}R4.2`),
    w(`${c}R4.1`, `${c}NB.n`),
    w(`${c}JP.j`, `${c}C1.1`),
    w(`${c}C1.2`, `${c}JV.j`),
  );
}

channel("a", "Inst.", "Instrument channel", 1, 170, "V1b", "6,7,8");
channel("b", "Mic.", "Microphone channel", 5, 480, "V1a", "1,2,3");

/* ---- Shared cathode, volumes and tone ---- */
parts.push(
  jn("JK1", 340, 600),
  R("R9", 340, 650, 90, "820", "Cathode resistor shared by both halves of the 12AY7."),
  gnd("G9", 340, 700),
  jn("JK1b", 420, 600),
  E("C9", 420, 650, 90, "25µF", "25V", "Bypass for the shared cathode resistor."),
  gnd("G10", 420, 700),
  p("pot", "VR1", 640, 150, 270, { ref: "VR1", value: "1M", panel: "Inst. Vol.", role: "Volume control, instrument channel. The signal enters on the wiper; the outer lug is the mixed output." }),
  gnd("G11", 610, 100),
  C("C10", 520, 210, 90, ".0005µF", "400V", "Treble cap from this channel's volume wiper to the tone control."),
  p("pot", "VR3", 580, 290, 90, { ref: "VR3", value: "1M", role: "Tone control: its wiper joins the mixed volume outputs; one end goes through .0005 to the instrument channel, the other through .005 to ground." }),
  C("C11", 580, 360, 90, ".005µF", "400V", "Tone control cap to ground."),
  gnd("G12", 580, 410),
  p("pot", "VR2", 640, 460, 270, { ref: "VR2", value: "1M", panel: "Mic. Vol.", role: "Volume control, microphone channel, wired like the other one." }),
  gnd("G13", 610, 430),
  jn("JM", 730, 290),
);
wires.push(
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R9.1"),
  w("R9.2", "G9.g"),
  w("JK1.j", "JK1b.j"),
  w("JK1b.j", "C9.+"),
  w("C9.-", "G10.g"),
  w("V1b.K", "JK1b.j", { via: [[340, 280], [420, 280]] }),
  w("aJV.j", "VR1.w"),
  w("VR1.ccw", "G11.g", { via: [[640, 90], [610, 90]] }),
  w("aJV.j", "C10.1"),
  w("C10.2", "VR3.cw", { route: "vh" }),
  w("VR3.ccw", "C11.1"),
  w("C11.2", "G12.g"),
  w("VR3.w", "JM.j"),
  w("VR1.cw", "JM.j", { via: [[640, 200], [730, 200]] }),
  w("bJV.j", "VR2.w"),
  w("VR2.ccw", "G13.g", { via: [[640, 420], [610, 420]] }),
  w("VR2.cw", "JM.j", { via: [[640, 510], [730, 510]] }),
);

/* ---- Long-tailed-pair phase inverter (V2) ---- */
parts.push(
  C("C12", 840, 290, 0, ".02µF", "400V", "Coupling cap into the phase inverter."),
  jn("JGu", 900, 290),
  R("R10", 900, 370, 90, "1M", "Phase-inverter grid resistor."),
  jn("JT", 900, 430),
  R("R11", 900, 490, 90, "1M", "Phase-inverter grid resistor."),
  jn("JGl", 900, 550),
  V("V2a", 980, 290, "12AX7", "Long-tailed-pair phase inverter, driven half.", "1,2,3", { P: "+210V", K: "+27V" }),
  V("V2b", 980, 550, "12AX7", "Long-tailed-pair phase inverter, other half.", "6,7,8", { P: "+200V", K: "+27V" }),
  R("R12", 990, 430, 0, "470", "Phase-inverter cathode resistor (sets the grid bias)."),
  jn("JC", 1060, 430),
  R("R13", 830, 430, 0, "10K", "Phase-inverter tail resistor."),
  jn("JF", 770, 550),
  C("C13", 830, 550, 0, ".1µF", "200V", "Grounds the lower grid for AC."),
  gnd("G14", 770, 590),
  jn("JPu", 1120, 250),
  R("R14", 1120, 310, 90, "82K", "Phase-inverter plate load, driven half.", "1/2W 5%"),
  jn("JB3p", 1120, 380),
  nl("NB3p", 1150, 380, 0, "B+3", "+310V"),
  R("R15", 1120, 450, 90, "100K", "Phase-inverter plate load, other half.", "1/2W 5%"),
  jn("JPl", 1120, 510),
  C("C14", 1200, 250, 0, ".02µF", "400V", "Coupling cap to the upper 6V6GT."),
  C("C15", 1200, 510, 0, ".02µF", "400V", "Coupling cap to the lower 6V6GT."),
  jn("JG4", 1310, 250),
  R("R16", 1310, 310, 90, "220K", "Upper 6V6GT grid resistor, to the depth control's wiper (bias plus tremolo)."),
  jn("JN", 1310, 380),
  R("R17", 1310, 450, 90, "220K", "Lower 6V6GT grid resistor, to the depth control's wiper."),
  jn("JG5", 1310, 510),
);
wires.push(
  w("JM.j", "C12.1"),
  w("C12.2", "JGu.j"),
  w("JGu.j", "V2a.G"),
  w("JGu.j", "R10.1"),
  w("R10.2", "JT.j"),
  w("JT.j", "R11.1"),
  w("R11.2", "JGl.j"),
  w("JGl.j", "V2b.G"),
  w("JT.j", "R12.1"),
  w("R12.2", "JC.j"),
  w("V2a.K", "JC.j", { via: [[980, 350], [1060, 350]] }),
  w("V2b.K", "JC.j", { via: [[980, 610], [1060, 610]] }),
  w("JT.j", "R13.2"),
  w("R13.1", "JF.j", { route: "hv" }),
  w("JGl.j", "C13.2"),
  w("C13.1", "JF.j"),
  w("JF.j", "G14.g"),
  w("V2a.P", "JPu.j"),
  w("JPu.j", "R14.1"),
  w("R14.2", "JB3p.j"),
  w("JB3p.j", "NB3p.n"),
  w("JB3p.j", "R15.1"),
  w("R15.2", "JPl.j"),
  w("V2b.P", "JPl.j"),
  w("JPu.j", "C14.1"),
  w("JPl.j", "C15.1"),
  w("C14.2", "JG4.j"),
  w("C15.2", "JG5.j"),
  w("JG4.j", "R16.1"),
  w("R16.2", "JN.j"),
  w("JN.j", "R17.1"),
  w("R17.2", "JG5.j"),
);

/* ---- Output stage (2 x 6V6GT) ---- */
const PINS = { P: "3", G1: "5", G2: "4", K: "8" };
parts.push(
  p("pentode", "V4", 1480, 250, 0, { ref: "V4", value: "6V6GT", role: "Push-pull output tube, fixed bias, cathode grounded.", pinNums: PINS }),
  p("pentode", "V5", 1480, 510, 180, { ref: "V5", value: "6V6GT", mirror: true, role: "Push-pull output tube, fixed bias, cathode grounded.", pinNums: PINS }),
  jn("JK4", 1480, 380),
  gnd("G15", 1520, 400),
  R("R18", 1590, 240, 0, "470", "Screen resistor (on the socket).", "1W"),
  R("R19", 1590, 520, 0, "470", "Screen resistor (on the socket).", "1W"),
  jn("JSc", 1650, 380),
  nl("NB2s", 1630, 380, 180, "B+2", "+368V"),
);
wires.push(
  w("JG4.j", "V4.G1"),
  w("JG5.j", "V5.G1"),
  w("V4.K", "JK4.j"),
  w("V5.K", "JK4.j"),
  w("JK4.j", "G15.g", { route: "hv" }),
  w("V4.G2", "R18.1"),
  w("V5.G2", "R19.1"),
  w("R18.2", "JSc.j", { route: "hv" }),
  w("R19.2", "JSc.j", { route: "hv" }),
  w("JSc.j", "NB2s.n"),
  w("V4.P", "OT.P1", { via: [[1480, 170], [1800, 170], [1800, 360]] }),
  w("V5.P", "OT.P2", { via: [[1480, 590], [1800, 590], [1800, 400]] }),
);

/* ---- Output transformer and speaker ---- */
parts.push(
  p("xfmr", "OT", 1890, 380, 0, {
    ref: "OT",
    value: "108",
    role: "Push-pull output transformer (Fender 108).",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Sec." },
    ],
  }),
  nl("NB1o", 1770, 380, 180, "B+1", "+370V"),
  gnd("G20", 1960, 420),
  jn("JS1", 2000, 370),
  p("jacksw", "J5", 2070, 370, 0, { ref: "J5", value: "Spkr.", mirror: true, role: "Speaker jack; its switch shorts the output with no plug, as drawn." }),
  gnd("G21", 2040, 420),
  p("speaker", "SPK", 2130, 500, 0, { ref: "SPK", value: "Speaker", role: "Speaker, plugged into the speaker jack (size and impedance not printed)." }),
  gnd("G22", 2060, 550),
);
wires.push(
  w("OT.CT", "NB1o.n"),
  w("OT.S2", "G20.g", { route: "hv" }),
  w("OT.S1", "JS1.j"),
  w("JS1.j", "J5.T"),
  w("J5.SW", "J5.S", { via: [[2020, 350], [2020, 390]] }),
  w("J5.S", "G21.g"),
  w("JS1.j", "SPK.+", { route: "vh" }),
  w("SPK.-", "G22.g", { route: "hv" }),
);

/* ---- Tremolo oscillator and cathode follower (12AX7, V3) ---- */
parts.push(
  p("jack", "J6", 80, 830, 0, { ref: "J6", value: "Tremolo jack", role: "Footswitch jack: the pedal grounds the middle of the phase-shift network and stops the tremolo." }),
  gnd("G30", 110, 870),
  jn("JS", 180, 960),
  C("C20", 250, 960, 0, ".01µF", "400V", "Phase-shift cap."),
  jn("JTn", 320, 960),
  C("C21", 390, 960, 0, ".01µF", "400V", "Phase-shift cap to the oscillator grid."),
  jn("JU", 460, 960),
  C("C22", 420, 900, 0, ".03µF", "400V", "Phase-shift cap from the oscillator plate."),
  p("pot", "VR4", 180, 1050, 90, { ref: "VR4", value: "2M", role: "Speed control: part of the first phase-shift leg." }),
  gnd("G31", 180, 1100),
  R("R21", 250, 1050, 0, "100K", "From the speed control's wiper to ground: sets the fastest speed."),
  gnd("G32", 290, 1070),
  R("R22", 320, 1020, 90, "1M", "Phase-shift resistor, returned to the oscillator's cathode."),
  R("R23", 460, 1020, 90, "1M", "Phase-shift and oscillator grid resistor."),
  gnd("G34", 460, 1070),
  V("V3a", 610, 1080, "12AX7", "Tremolo oscillator.", "1,2,3", { P: "+270V", K: "+1.7V" }),
  jn("JO", 610, 960),
  jn("JK3", 610, 1140),
  R("R24", 610, 1190, 90, "1500", "Oscillator cathode resistor."),
  gnd("G35", 610, 1240),
  jn("JK3b", 540, 1140),
  E("C23", 540, 1190, 90, "25µF", "25V", "Oscillator cathode bypass."),
  gnd("G36", 540, 1240),
  jn("JO2", 690, 960),
  R("R25", 750, 960, 0, "100K", "Oscillator plate load (on the socket)."),
  jn("JB2t", 830, 960),
  nl("NB2t", 830, 910, 270, "B+2", "+368V"),
  V("V3b", 830, 1080, "12AX7", "Cathode follower: sends the oscillator's signal to the depth control.", "6,7,8", { K: "+260V" }),
  jn("JKF", 830, 1150),
  R("R26", 830, 1200, 90, "220K", "Cathode follower load resistor."),
  gnd("G37", 830, 1250),
  C("C24", 910, 1150, 0, ".1µF", "400V", "Couples the tremolo signal to the depth control."),
  R("R27", 1000, 1150, 0, "1M", "Series resistor into the depth control."),
  p("pot", "VR5", 1080, 1210, 90, { ref: "VR5", value: "250K", role: "Depth control: tremolo signal at the top, the -28V bias at the bottom, wiper to the 6V6GT grid resistors." }),
);
wires.push(
  w("J6.T", "JTn.j", { route: "hv" }),
  w("J6.S", "G30.g"),
  w("JS.j", "C20.1"),
  w("C20.2", "JTn.j"),
  w("JTn.j", "C21.1"),
  w("C21.2", "JU.j"),
  w("JTn.j", "R22.1"),
  w("R22.2", "JK3b.j", { route: "vh" }),
  w("JU.j", "R23.1"),
  w("R23.2", "G34.g"),
  w("JS.j", "VR4.cw"),
  w("VR4.ccw", "G31.g"),
  w("VR4.w", "R21.1"),
  w("R21.2", "G32.g", { route: "hv" }),
  w("JS.j", "C22.1", { route: "vh" }),
  w("C22.2", "JO.j", { route: "hv" }),
  w("JU.j", "V3a.G", { via: [[530, 960], [530, 1080]] }),
  w("V3a.P", "JO.j"),
  w("V3a.K", "JK3.j"),
  w("JK3.j", "R24.1"),
  w("R24.2", "G35.g"),
  w("JK3.j", "JK3b.j"),
  w("JK3b.j", "C23.+"),
  w("C23.-", "G36.g"),
  w("JO.j", "JO2.j"),
  w("JO2.j", "R25.1"),
  w("R25.2", "JB2t.j"),
  w("JB2t.j", "NB2t.n"),
  w("JB2t.j", "V3b.P"),
  w("JO2.j", "V3b.G", { route: "vh" }),
  w("V3b.K", "JKF.j"),
  w("JKF.j", "R26.1"),
  w("R26.2", "G37.g"),
  w("JKF.j", "C24.1"),
  w("C24.2", "R27.1"),
  w("R27.2", "VR5.cw", { route: "hv" }),
  w("VR5.w", "JN.j", { via: [[1260, 1210], [1260, 380]] }),
  w("VR5.ccw", "JB28.j"),
);

/* ---- Bias supply ---- */
parts.push(
  jn("JB28", 1080, 1310),
  R("R28", 990, 1310, 0, "56K", "Bottom of the bias divider."),
  gnd("G38", 930, 1330),
  E("C25", 1080, 1360, 270, "8µF", "150V", "Second bias filter cap (+ end to ground); -28V here."),
  gnd("G39", 1080, 1410),
  R("R29", 1180, 1310, 0, "82K", "Bias divider and filter resistor."),
  jn("JB69", 1270, 1310),
  E("C26", 1270, 1360, 270, "8µF", "150V", "First bias filter cap (+ end to ground); -69V here."),
  gnd("G40", 1270, 1410),
  p("diode", "D1", 1360, 1310, 0, { ref: "D1", value: "Selenium", role: "Bias rectifier (\"Sel. rect.\" on the layout), + end toward the bias tap." }),
);
wires.push(
  w("JB28.j", "R28.2"),
  w("R28.1", "G38.g", { route: "hv" }),
  w("JB28.j", "C25.-"),
  w("C25.+", "G39.g"),
  w("JB28.j", "R29.1"),
  w("R29.2", "JB69.j"),
  w("JB69.j", "C26.-"),
  w("C26.+", "G40.g"),
  w("JB69.j", "D1.a"),
  w("D1.k", "PT.BT", { via: [[2000, 1310], [2000, 950]] }),
);

/* ---- Mains, power transformer, rectifier ---- */
parts.push(
  p("block", "AC", 1400, 960, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  p("switch", "SW1", 1560, 890, 0, { ref: "SW1", value: "AC switch", role: "Power switch." }),
  p("fuse", "F1", 1560, 1030, 0, { ref: "F1", value: "2A", role: "Mains fuse." }),
  jn("JF1", 1630, 1030),
  C("C30", 1630, 1090, 90, ".05µF", "600V", "Line-to-chassis \"death cap\": leave it out of a modern build with a grounded cord."),
  gnd("G41", 1630, 1140),
  p("xfmr", "PT", 1770, 960, 0, {
    ref: "PT",
    value: "8160",
    role: "Power transformer (Fender 8160): 5V rectifier winding, 300V AC each side of the grounded center tap with a bias tap, and a 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["HV1", "BT", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G42", 1960, 1030),
  gnd("G43", 1900, 1040),
  p("lamp", "PL1", 1930, 1110, 0, { ref: "PL1", value: "Pilot light", role: "Pilot light on the 6.3V heater winding." }),
  gnd("G44", 1970, 1130),
  p("rectifier", "V6", 2110, 940, 180, { ref: "V6", value: "5U4GB", role: "Full-wave rectifier; B+ is taken from the filament.", pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  jn("JR", 2120, 880),
);
wires.push(
  w("AC.L", "SW1.1", { via: [[1490, 950], [1490, 890]] }),
  w("AC.N", "F1.1", { via: [[1490, 970], [1490, 1030]] }),
  w("SW1.2", "PT.P1", { via: [[1680, 890], [1680, 950]] }),
  w("F1.2", "JF1.j"),
  w("JF1.j", "C30.1"),
  w("C30.2", "G41.g"),
  w("JF1.j", "PT.P2", { via: [[1680, 1030], [1680, 970]] }),
  w("PT.F1", "JR.j"),
  w("PT.F2", "V6.F2"),
  w("V6.F1", "JR.j"),
  w("PT.HV1", "V6.P2", { via: [[2070, 930], [2070, 1000], [2090, 1000]] }),
  w("PT.HV2", "V6.P1", { via: [[2050, 990], [2050, 1020], [2130, 1020]] }),
  w("PT.HVCT", "G42.g", { route: "hv" }),
  w("PT.H1", "G43.g", { route: "hv" }),
  w("PT.H2", "PL1.1", { via: [[1870, 1040], [1870, 1110]] }),
  w("PL1.2", "G44.g", { route: "hv" }),
);

/* ---- Filter string (caps in the "condenser box" on the back of the chassis) ---- */
parts.push(
  jn("JB0", 2210, 880),
  E("C34", 2210, 930, 90, "20µF", "500V", "Reservoir cap, one of two in parallel."),
  gnd("G48", 2210, 980),
  jn("JB1", 2300, 880),
  nl("NB1", 2300, 840, 270, "B+1", "+370V"),
  E("C31", 2300, 930, 90, "20µF", "500V", "Reservoir cap, one of two in parallel."),
  gnd("G45", 2300, 980),
  p("choke", "L1", 2380, 880, 0, { ref: "L1", value: "14684", role: "Filter choke (Fender 14684) feeding the screens and the tremolo." }),
  jn("JB2", 2460, 880),
  nl("NB2", 2460, 840, 270, "B+2", "+368V"),
  E("C32", 2460, 930, 90, "20µF", "500V", "B+2 filter cap."),
  gnd("G46", 2460, 980),
  R("R31", 2550, 880, 0, "10K", "Dropping resistor to B+3 (preamp and phase inverter).", "1W"),
  jn("JB3", 2630, 880),
  nl("NB3", 2630, 840, 270, "B+3", "+310V"),
  E("C33", 2630, 930, 90, "20µF", "500V", "B+3 filter cap."),
  gnd("G47", 2630, 980),
);
wires.push(
  w("JR.j", "JB0.j"),
  w("JB0.j", "C34.+"),
  w("C34.-", "G48.g"),
  w("JB0.j", "JB1.j"),
  w("JB1.j", "L1.1"),
  w("L1.2", "JB2.j"),
  w("JB1.j", "NB1.n"),
  w("JB1.j", "C31.+"),
  w("C31.-", "G45.g"),
  w("JB2.j", "NB2.n"),
  w("JB2.j", "C32.+"),
  w("C32.-", "G46.g"),
  w("JB2.j", "R31.1"),
  w("R31.2", "JB3.j"),
  w("JB3.j", "NB3.n"),
  w("JB3.j", "C33.+"),
  w("C33.-", "G47.g"),
);

const schematic: Schematic = {
  title: "Fender Tremolux 5G9",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 40, y: 0, width: 900, text: "Fender notes: voltages read to ground with an electronic voltmeter, ±20%. All resistors 1/2W 10% unless specified. Late 5E9-A models are similar to this one. The phase inverter's tail node (between the 1M grid resistors) reads +25.5V, and the 6V6GT grids read -27.5V." },
    { id: "a2", x: 1720, y: 1360, width: 700, text: "6.3V heater winding: one side grounded, the other to all heaters and the pilot light (12AY7 and 12AX7 pins 4+5, with pin 9 grounded; 6V6GT pin 7, with pin 2 grounded)." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-tremolux-5g9",
  name: "Tremolux 5G9",
  maker: "Fender",
  family: "Tremolux",
  code: "5G9",
  era: "Tweed",
  summary:
    "The last tweed-era Tremolux: a 12AY7 preamp with Instrument and Microphone channels sharing one tone control, a 12AX7 long-tailed-pair phase inverter, fixed-bias 6V6GTs, a 5U4GB with a choke, and bias tremolo from a 12AX7 oscillator and cathode follower through the depth control.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's Tremolux 5G9 schematic (page 1, B-EI), cross-checked against the layout (page 2). The layout is not transcribed yet, so this entry has no layout. The bias rectifier has no type number: the layout calls it \"Sel. rect.\" (selenium). The follower's cathode voltage (+260V) and the oscillator's plate voltage (+270V) match on both pages. Which 12AY7 half serves which channel is read from the layout, where the wires cross. The pilot light is only on the layout. Speaker size and impedance are not printed. Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Tremolux/5G9 NPTw2.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] },
    { file: "Amps1/Fender/Tremolux/5G9 NPTw2.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 20W",
    preamp: "1 × 12AY7 (channels), 1 × 12AX7 (phase inverter), 1 × 12AX7 (tremolo)",
    powerTubes: "2 × 6V6GT (push-pull, fixed bias)",
    rectifier: "5U4GB",
    bias: "fixed",
    controls: "Inst. Volume, Mic. Volume, Tone, Speed, Depth",
    speaker: "One speaker (impedance not printed); match the OT secondary",
    difficulty: 3,
    buildHours: "30–45",
    approxCost: "$700–1100",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5U4GB",
    bias: "fixed",
    powerTube: "6V6GT",
    powerTubeCount: 2,
    board: "eyelet",
    deathCap: true,
    extraSteps: [
      { title: "Bias supply first", body: "Wire and test the bias supply (PT bias tap → selenium rectifier → 8µF, 82K, second 8µF with 56K to ground) before fitting the 6V6GTs: confirm about -69V at the first cap and -28V at the second and at both 6V6GT grids. The grids get their bias through the depth control." },
      { title: "Tremolo", body: "V3a oscillates at a few cycles per second and V3b sends the signal through .1µF and 1M to the depth control, which adds it to the 6V6GT bias." },
    ],
    finalNotes: "Omit the .05µF line-to-chassis cap with a 3-prong cord.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalGridBias: "-27.5V",
    typicalPlate: "about +370V",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord, bond earth to the chassis, and remove the .05µF line-to-chassis cap (C30). This is a safety upgrade, not a tone mod: do it on every build.", patch: { removeParts: ["C30", "G41"] } },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    noval: 3,
    octal: 3,
    knobs: 5,
    footswitch: true,
    extra: [
      { item: "Switched input jacks", qty: 4 },
      { item: "Tremolo footswitch jack", qty: 1 },
      { item: "Bias rectifier", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
