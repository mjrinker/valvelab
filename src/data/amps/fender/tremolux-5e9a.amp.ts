/**
 * Fender Tremolux 5E9-A: transcribed from the original Fender schematic (D-EE, page 1) of
 * Amps1/Fender/Tremolux/5E9-A NPTw1.pdf. Tube pins and voltages are from the layout (page 2).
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
    p("resistor", `${c}R1`, 150, oy + 50, 90, { ref: `R${n}`, value: "1 MEG", rating: "1/2W", role: "Input grid-leak." }),
    gnd(`${c}G4`, 150, oy + 100),
    p("resistor", `${c}R2`, 210, oy, 0, { ref: `R${n + 1}`, value: "68K", rating: "1/2W", role: "Input 1 mixing resistor." }),
    p("resistor", `${c}R3`, 210, oy + 120, 0, { ref: `R${n + 2}`, value: "68K", rating: "1/2W", role: "Input 2 mixing resistor." }),
    jn(`${c}JG`, 270, oy + 50),
    V(tube, 340, oy + 50, "12AY7", `${who}, gain stage. Its cathode resistor is shared with the other channel.`, pins, { P: "+150V", K: "+2.4V" }),
    jn(`${c}JP`, 340, oy - 20),
    p("resistor", `${c}R4`, 340, oy - 60, 90, { ref: `R${n + 3}`, value: "100K", rating: "1/2W", role: "Plate load." }),
    nl(`${c}NB`, 340, oy - 110, 270, "B+3", "+290V"),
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

channel("a", "Upper", "Upper channel (the one with the tone control's treble cap)", 1, 170, "V1b", "6,7,8");
channel("b", "Lower", "Lower channel", 5, 480, "V1a", "1,2,3");

/* ---- Shared cathode, volumes and tone ---- */
parts.push(
  jn("JK1", 340, 600),
  R("R9", 340, 650, 90, "820", "Cathode resistor shared by both halves of the 12AY7."),
  gnd("G9", 340, 700),
  jn("JK1b", 420, 600),
  E("C9", 420, 650, 90, "25µF", "25V", "Bypass for the shared cathode resistor."),
  gnd("G10", 420, 700),
  p("pot", "VR1", 640, 150, 270, { ref: "VR1", value: "1 MEG", role: "Volume control, upper channel. The signal enters on the wiper; the outer lug is the mixed output." }),
  gnd("G11", 610, 100),
  C("C10", 520, 210, 90, ".0005µF", "mica", "Treble cap from this channel's volume wiper to the tone control."),
  p("pot", "VR3", 580, 290, 90, { ref: "VR3", value: "1 MEG", role: "Tone control: its wiper joins the mixed volume outputs; one end goes through .0005 to the upper channel, the other through .005 to ground." }),
  C("C11", 580, 360, 90, ".005µF", "600V", "Tone control cap to ground."),
  gnd("G12", 580, 410),
  p("pot", "VR2", 640, 460, 270, { ref: "VR2", value: "1 MEG", role: "Volume control, lower channel, wired like the other one." }),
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

/* ---- Paraphase phase inverter (V2) ---- */
parts.push(
  V("V2a", 840, 290, "12AX7", "Second gain stage; also drives the upper 6V6GT.", "1,2,3", { P: "+230V", K: "+2.4V" }),
  jn("JK2", 840, 400),
  R("R10", 840, 450, 90, "1500", "Cathode resistor shared by both halves of V2. The tremolo signal is injected here through the depth control."),
  gnd("G14", 840, 500),
  E("C12", 770, 450, 90, "25µF", "25V", "Bypass for the shared cathode resistor."),
  gnd("G15", 770, 500),
  V("V2b", 840, 640, "12AX7", "Phase inverter: amplifies a small part of the upper 6V6GT's drive to feed the lower one.", "6,7,8", { P: "+230V", K: "+2.4V" }),
  jn("JK2b", 930, 710),
  jn("JCu", 970, 250),
  C("C13", 970, 430, 90, ".0001µF", "", "Between the two plates: tames the extreme highs (100 MMF on the layout)."),
  jn("JCl", 970, 600),
  jn("JPu", 1060, 250),
  R("R11", 1060, 330, 90, "220K", "V2a plate load."),
  jn("JB3p", 1060, 430),
  nl("NB3p", 1090, 430, 0, "B+3", "+290V"),
  R("R12", 1060, 520, 90, "220K", "V2b plate load."),
  jn("JPl", 1060, 600),
  C("C14", 1260, 250, 0, ".02µF", "400V", "Coupling cap to the upper 6V6GT."),
  C("C15", 1260, 600, 0, ".02µF", "400V", "Coupling cap to the lower 6V6GT."),
  jn("JG4", 1360, 250),
  R("R13", 1360, 300, 90, "220K", "Upper 6V6GT grid resistor; its lower end drives the phase inverter."),
  jn("JN", 1360, 360),
  R("R14", 1360, 410, 90, "6800", "Bottom of the divider that feeds the phase inverter's grid."),
  jn("JGR", 1360, 460),
  gnd("G16", 1310, 470),
  R("R15", 1360, 520, 90, "220K", "Lower 6V6GT grid resistor."),
  jn("JG5", 1360, 600),
);
wires.push(
  w("JM.j", "V2a.G"),
  w("V2a.K", "JK2.j"),
  w("JK2.j", "R10.1"),
  w("R10.2", "G14.g"),
  w("JK2.j", "C12.+", { route: "hv" }),
  w("C12.-", "G15.g"),
  w("JK2.j", "JK2b.j", { route: "hv" }),
  w("V2b.K", "JK2b.j", { route: "vh" }),
  w("V2a.P", "JCu.j"),
  w("JCu.j", "JPu.j"),
  w("JCu.j", "C13.1"),
  w("C13.2", "JCl.j"),
  w("V2b.P", "JCl.j"),
  w("JCl.j", "JPl.j"),
  w("JPu.j", "R11.1"),
  w("R11.2", "JB3p.j"),
  w("JB3p.j", "NB3p.n"),
  w("JB3p.j", "R12.1"),
  w("R12.2", "JPl.j"),
  w("JPu.j", "C14.1"),
  w("JPl.j", "C15.1"),
  w("C14.2", "JG4.j"),
  w("C15.2", "JG5.j"),
  w("JG4.j", "R13.1"),
  w("R13.2", "JN.j"),
  w("JN.j", "R14.1"),
  w("R14.2", "JGR.j"),
  w("JGR.j", "G16.g", { route: "hv" }),
  w("JGR.j", "R15.1"),
  w("R15.2", "JG5.j"),
  w("JN.j", "V2b.G", { via: [[1200, 360], [1200, 750], [730, 750], [730, 640]] }),
);

/* ---- Output stage (2 x 6V6GT) ---- */
const PINS = { P: "3", G1: "5", G2: "4", K: "8" };
parts.push(
  p("pentode", "V4", 1520, 250, 0, { ref: "V4", value: "6V6GT", role: "Push-pull output tube, cathode bias shared with V5.", pinNums: PINS, voltages: { K: "+23.5V" } }),
  p("pentode", "V5", 1520, 600, 180, { ref: "V5", value: "6V6GT", mirror: true, role: "Push-pull output tube, cathode bias shared with V4.", pinNums: PINS }),
  jn("JK4", 1520, 400),
  R("R16", 1590, 460, 90, "250", "Cathode resistor shared by both 6V6GTs.", "5W"),
  jn("JK4b", 1590, 400),
  gnd("G17", 1590, 510),
  E("C16", 1670, 460, 90, "25µF", "25V", "Bypass for the output tubes' cathode resistor."),
  gnd("G18", 1670, 510),
  jn("JSc", 1770, 610),
  nl("NB2s", 1770, 730, 90, "B+2", "+370V"),
);
wires.push(
  w("JG4.j", "V4.G1"),
  w("JG5.j", "V5.G1"),
  w("V4.K", "JK4.j"),
  w("V5.K", "JK4.j"),
  w("JK4.j", "JK4b.j"),
  w("JK4b.j", "R16.1"),
  w("R16.2", "G17.g"),
  w("JK4b.j", "C16.+", { route: "hv" }),
  w("C16.-", "G18.g"),
  w("V4.G2", "JSc.j", { route: "hv" }),
  w("V5.G2", "JSc.j"),
  w("JSc.j", "NB2s.n"),
  w("V4.P", "OT.P1", { via: [[1520, 170], [1920, 170], [1920, 410]] }),
  w("V5.P", "OT.P2", { via: [[1520, 680], [1920, 680], [1920, 450]] }),
);

/* ---- Output transformer and speaker ---- */
parts.push(
  p("xfmr", "OT", 2010, 430, 0, {
    ref: "OT",
    value: "Output transformer",
    role: "Push-pull output transformer (no part number printed).",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Sec." },
    ],
  }),
  nl("NB1o", 1890, 430, 180, "B+1", "+395V"),
  gnd("G20", 2080, 470),
  jn("JS1", 2120, 420),
  p("jacksw", "J5", 2190, 420, 0, { ref: "J5", value: "Spkr.", mirror: true, role: "Speaker jack; its switch shorts the output with no plug, as drawn." }),
  gnd("G21", 2160, 470),
  p("speaker", "SPK", 2250, 550, 0, { ref: "SPK", value: "Speaker", role: "Speaker, plugged into the speaker jack (size and impedance not printed)." }),
  gnd("G22", 2180, 600),
);
wires.push(
  w("OT.CT", "NB1o.n"),
  w("OT.S2", "G20.g", { route: "hv" }),
  w("OT.S1", "JS1.j"),
  w("JS1.j", "J5.T"),
  w("J5.SW", "J5.S", { via: [[2140, 400], [2140, 440]] }),
  w("J5.S", "G21.g"),
  w("JS1.j", "SPK.+", { route: "vh" }),
  w("SPK.-", "G22.g", { route: "hv" }),
);

/* ---- Tremolo oscillator and cathode follower (12AX7, V3) ---- */
parts.push(
  p("jack", "J6", 80, 830, 0, { ref: "J6", value: "Tremolo jack", role: "Footswitch jack: the pedal grounds the middle of the phase-shift network and stops the tremolo." }),
  gnd("G30", 110, 870),
  jn("JTJ", 320, 830),
  R("R20", 400, 830, 0, "10 MEG", "Puts a small positive voltage on the footswitch jack (+25V with the footswitch open), which kicks the oscillator into starting."),
  nl("NB3t", 460, 830, 0, "B+3", "+290V"),
  jn("JS", 180, 960),
  C("C20", 250, 960, 0, ".01µF", "600V", "Phase-shift cap."),
  jn("JTn", 320, 960),
  C("C21", 390, 960, 0, ".01µF", "600V", "Phase-shift cap to the oscillator grid."),
  jn("JU", 460, 960),
  C("C22", 420, 900, 0, ".02µF", "600V", "Phase-shift cap from the oscillator plate."),
  p("switch", "SW2", 180, 1020, 90, { ref: "SW2", value: "Osc. switch", panel: "Tremolo off", role: "Switch on the speed control: opens the speed control's leg of the network to stop the oscillator. Early models have it on the depth control." }),
  p("pot", "VR4", 180, 1110, 90, { ref: "VR4", value: "2 MEG", role: "Speed control: part of the first phase-shift leg." }),
  gnd("G31", 180, 1160),
  R("R21", 250, 1110, 0, "220K", "From the speed control's wiper to ground: sets the fastest speed."),
  gnd("G32", 300, 1130),
  R("R22", 320, 1020, 90, "1 MEG", "Phase-shift resistor."),
  gnd("G33", 320, 1070),
  R("R23", 460, 1020, 90, "1 MEG", "Phase-shift and oscillator grid resistor."),
  gnd("G34", 460, 1070),
  V("V3b", 610, 1080, "12AX7", "Tremolo oscillator.", "6,7,8", { P: "+235V", K: "+2.1V" }),
  jn("JO", 610, 960),
  jn("JK3", 610, 1140),
  R("R24", 610, 1190, 90, "3300", "Oscillator cathode resistor."),
  gnd("G35", 610, 1240),
  E("C23", 540, 1190, 90, "25µF", "25V", "Oscillator cathode bypass."),
  gnd("G36", 540, 1240),
  jn("JO2", 690, 960),
  R("R25", 750, 960, 0, "220K", "Oscillator plate load (on the socket)."),
  jn("JB2t", 830, 960),
  nl("NB2t", 830, 910, 270, "B+2", "+370V"),
  V("V3a", 830, 1080, "12AX7", "Cathode follower: sends the oscillator's signal to the depth control.", "1,2,3", { K: "+205V" }),
  jn("JKF", 830, 1150),
  p("pot", "VR5", 830, 1220, 90, { ref: "VR5", value: "250K", role: "Depth control: from the cathode follower to V2's cathodes, wired as a variable resistor." }),
  R("R26", 910, 1190, 90, "100K", "Between the depth control's top end and its wiper."),
);
wires.push(
  w("J6.T", "JTJ.j"),
  w("J6.S", "G30.g"),
  w("JTJ.j", "R20.1"),
  w("R20.2", "NB3t.n"),
  w("JTJ.j", "JTn.j"),
  w("JS.j", "C20.1"),
  w("C20.2", "JTn.j"),
  w("JTn.j", "C21.1"),
  w("C21.2", "JU.j"),
  w("JTn.j", "R22.1"),
  w("R22.2", "G33.g"),
  w("JU.j", "R23.1"),
  w("R23.2", "G34.g"),
  w("JS.j", "SW2.1"),
  w("SW2.2", "VR4.cw"),
  w("VR4.ccw", "G31.g"),
  w("VR4.w", "R21.1"),
  w("R21.2", "G32.g", { route: "hv" }),
  w("JS.j", "C22.1", { route: "vh" }),
  w("C22.2", "JO.j", { route: "hv" }),
  w("JU.j", "V3b.G", { via: [[530, 960], [530, 1080]] }),
  w("V3b.P", "JO.j"),
  w("V3b.K", "JK3.j"),
  w("JK3.j", "R24.1"),
  w("R24.2", "G35.g"),
  w("JK3.j", "C23.+", { route: "hv" }),
  w("C23.-", "G36.g"),
  w("JO.j", "JO2.j"),
  w("JO2.j", "R25.1"),
  w("R25.2", "JB2t.j"),
  w("JB2t.j", "NB2t.n"),
  w("JB2t.j", "V3a.P"),
  w("JO2.j", "V3a.G", { route: "vh" }),
  w("V3a.K", "JKF.j"),
  w("JKF.j", "VR5.cw"),
  w("JKF.j", "R26.1", { route: "hv" }),
  w("R26.2", "VR5.w"),
  w("VR5.ccw", "JK2b.j", { via: [[830, 1290], [1000, 1290], [1000, 790], [930, 790]] }),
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
    value: "Power trans.",
    role: "Power transformer (no part number printed): 5V rectifier winding, center-tapped HV winding and a 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G42", 1960, 1020),
  gnd("G43", 1900, 1030),
  p("lamp", "PL1", 1930, 1110, 0, { ref: "PL1", value: "Pilot light", role: "Pilot light on the 6.3V heater winding." }),
  gnd("G44", 1970, 1130),
  p("rectifier", "V6", 2110, 950, 180, { ref: "V6", value: "5U4GA", role: "Full-wave rectifier; B+ is taken from the filament.", pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  jn("JR", 2120, 890),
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
  w("PT.HV1", "V6.P2", { via: [[2070, 940], [2070, 1010], [2090, 1010]] }),
  w("PT.HV2", "V6.P1", { via: [[2050, 980], [2050, 1030], [2130, 1030]] }),
  w("PT.HVCT", "G42.g", { route: "hv" }),
  w("PT.H1", "G43.g", { route: "hv" }),
  w("PT.H2", "PL1.1", { via: [[1870, 1030], [1870, 1110]] }),
  w("PL1.2", "G44.g", { route: "hv" }),
);

/* ---- Filter string ---- */
parts.push(
  jn("JB1", 2210, 890),
  nl("NB1", 2210, 850, 270, "B+1", "+395V"),
  E("C31", 2210, 940, 90, "16µF", "450V", "Reservoir cap."),
  gnd("G45", 2210, 990),
  R("R30", 2300, 890, 0, "2500", "Dropping resistor to B+2 (screens and tremolo)."),
  jn("JB2", 2380, 890),
  nl("NB2", 2380, 850, 270, "B+2", "+370V"),
  E("C32", 2380, 940, 90, "16µF", "450V", "B+2 filter cap."),
  gnd("G46", 2380, 990),
  R("R31", 2470, 890, 0, "22K", "Dropping resistor to B+3 (preamp and phase inverter)."),
  jn("JB3", 2550, 890),
  nl("NB3", 2550, 850, 270, "B+3", "+290V"),
  E("C33", 2550, 940, 90, "16µF", "450V", "B+3 filter cap."),
  gnd("G47", 2550, 990),
);
wires.push(
  w("JR.j", "JB1.j"),
  w("JB1.j", "R30.1"),
  w("R30.2", "JB2.j"),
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
  title: "Fender Tremolux 5E9-A",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 40, y: 0, width: 900, text: "Voltages are from the layout, read to ground with an electronic voltmeter, ±20%; the schematic prints none. The oscillator's cathode reads +2.1V with the depth control at minimum and +4.5V at maximum. The tremolo jack reads +25V with the footswitch open." },
    { id: "a2", x: 1720, y: 1220, width: 700, text: "6.3V heater winding: one side grounded, the other to all heaters and the pilot light (12AY7 and 12AX7 pins 4+5, with pin 9 grounded; 6V6GT pin 7, with pin 2 grounded)." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-tremolux-5e9a",
  name: "Tremolux 5E9-A",
  maker: "Fender",
  family: "Tremolux",
  code: "5E9-A",
  era: "Tweed",
  summary:
    "The tweed Tremolux: a 12AY7 preamp with two channels sharing one tone control, a 12AX7 paraphase phase inverter, cathode-biased 6V6GTs, and tremolo from a 12AX7 oscillator and cathode follower that modulates the phase inverter's cathodes through the depth control.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's Tremolux 5E9-A schematic (page 1, D-EE), with voltages and tube pins from the layout (page 2). The layout is not transcribed yet, so this entry has no layout. The two pages disagree on the rectifier: the schematic says 5Y3GT, but the layout says 5U4GA and adds the note \"Model 5E9 uses 5Y3GT instead of 5U4GA\", so 5U4GA is used. The layout rates the .02µF coupling caps at 600V, the schematic at 400V (used here). Voltages that are hard to read on the layout: B+1 (read as +395V, could be +375V), the 6V6GT cathodes (+23.5V) and the tremolo jack (+25V). The channels are not named on the drawing. The pilot light is only on the layout. Speaker size and impedance are not printed. Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Tremolux/5E9-A NPTw1.pdf", pages: "1", contains: ["schematic"] },
    { file: "Amps1/Fender/Tremolux/5E9-A NPTw1.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 15W",
    preamp: "1 × 12AY7 (channels), 1 × 12AX7 (phase inverter), 1 × 12AX7 (tremolo)",
    powerTubes: "2 × 6V6GT (push-pull, cathode bias)",
    rectifier: "5U4GA",
    bias: "cathode",
    controls: "Two Volumes, Tone, Speed, Depth",
    speaker: "One speaker (impedance not printed); match the OT secondary",
    difficulty: 3,
    buildHours: "30–45",
    approxCost: "$700–1100",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5U4GA",
    bias: "cathode",
    powerTube: "6V6GT",
    powerTubeCount: 2,
    board: "eyelet",
    deathCap: true,
    extraSteps: [
      { title: "Tremolo", body: "V3b oscillates at a few cycles per second and V3a sends the signal through the depth control to the cathodes of the phase inverter tube. The switch on the speed control, or the footswitch, stops it." },
    ],
    finalNotes: "Omit the .05µF line-to-chassis cap with a 3-prong cord.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 250, sharedCathodeResistor: true, typicalCathode: "+23.5V",
    typicalPlate: "about +395V",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord, bond earth to the chassis, and remove the .05µF line-to-chassis cap (C30). This is a safety upgrade, not a tone mod: do it on every build.", patch: { removeParts: ["C30", "G41"] } },
    { title: "5E9 rectifier (5Y3GT)", body: "Fender's layout note says the earlier Model 5E9 uses a 5Y3GT instead of the 5U4GA. It drops more voltage, for a lower B+ and more sag, and draws 2A of heater current instead of 3A.", patch: { changeParts: [{ id: "V6", set: { value: "5Y3GT" } }] } },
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
    ],
  }),
  schematic,
};

export default entry;
