/**
 * Fender Bassman 5E6 — transcribed from the original Fender schematic (page 1) and
 * layout drawing (page 2) of Amps1/Fender/Bassman/5E6 NPTw1.pdf.
 * Layout coordinates are measured on page 2 rendered at 45 dpi (this scan is about 2.2× the size of the other Bassman drawings).
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 * Layout positions are page inches measured off page 2 rendered at 100 dpi.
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
  /* ---- Inputs and V1 ---- */
  p("jack", "J1", 60, 200, 0, { ref: "J1", value: "Input 1", role: "Input to V1a (the channel with the bright cap)." }),
  gnd("G1", 90, 250),
  jn("JT1", 140, 200),
  R("R1", 140, 250, 90, "1 MEG", "Input 1 grid-leak resistor."),
  gnd("G2", 140, 300),
  p("triode", "V1a", 330, 200, 0, { ref: "V1a", value: "12AY7", role: "First gain stage, input 1.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+120V", K: "+2V" } }),
  jn("JK1", 330, 270),
  R("R3", 330, 310, 90, "820", "Cathode resistor shared by both halves of V1."),
  gnd("G5", 330, 360),
  jn("JK1b", 390, 270),
  E("C1", 390, 310, 90, "250µF", "6V", "V1 cathode bypass (shared)."),
  gnd("G6", 390, 360),
  nl("NK1", 390, 250, 270, "V1 K"),
  jn("JP1", 330, 140),
  R("R4", 330, 100, 90, "100K", "V1a plate load."),
  nl("NB4a", 330, 40, 270, "B+4", "+235V"),
  C("C2", 400, 140, 0, ".02µF", "600V", "V1a coupling cap to volume 1."),
  jn("JV1", 480, 140),
  p("pot", "VR1", 480, 200, 90, { ref: "VR1", value: "1 MEG", role: "Volume, input 1 channel." }),
  gnd("G7", 480, 260),
  C("C3", 520, 140, 0, ".0001µF", "mica", "Bright cap (100 MMF) across volume 1."),
  jn("JW1", 550, 200),
  R("R5", 550, 250, 90, "270K", "Mixing resistor, channel 1."),
  jn("JM", 550, 350),
  jn("JM2", 580, 350),

  p("jack", "J2", 60, 560, 0, { ref: "J2", value: "Input 2", role: "Input to V1b." }),
  gnd("G3", 90, 610),
  jn("JT2", 140, 560),
  R("R2", 140, 610, 90, "1 MEG", "Input 2 grid-leak resistor."),
  gnd("G4", 140, 660),
  p("triode", "V1b", 330, 560, 0, { ref: "V1b", value: "12AY7", role: "First gain stage, input 2.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+120V", K: "+2V" } }),
  nl("NK2", 330, 630, 90, "V1 K"),
  jn("JP2", 330, 500),
  R("R6", 330, 460, 90, "100K", "V1b plate load."),
  nl("NB4b", 330, 410, 270, "B+4", "+235V"),
  C("C4", 400, 500, 0, ".02µF", "600V", "V1b coupling cap to volume 2."),
  p("pot", "VR2", 480, 560, 90, { ref: "VR2", value: "1 MEG", role: "Volume, input 2 channel." }),
  gnd("G8", 480, 620),
  R("R7", 550, 450, 90, "270K", "Mixing resistor, channel 2."),

  /* ---- V2: gain stage + cathode follower ---- */
  p("triode", "V2a", 640, 350, 0, { ref: "V2a", value: "12AY7", role: "Second gain stage; plate drives the cathode follower directly.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { K: "+1.8V" } }),
  R("R8", 640, 430, 90, "1500", "V2a cathode resistor."),
  gnd("G9", 640, 480),
  E("C5", 690, 430, 90, "25µF", "25V", "V2a cathode bypass."),
  gnd("G10", 690, 480),
  jn("JP3", 640, 280),
  R("R9", 640, 220, 90, "100K", "V2a plate load, from the V2b plate (B+4). Mounted on the socket."),
  jn("JB4a", 740, 170),
  nl("NB4c", 740, 130, 270, "B+4", "+235V"),
  p("triode", "V2b", 740, 280, 0, { ref: "V2b", value: "12AY7", role: "Cathode follower driving the tone controls.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+235V", K: "+112V" } }),
  jn("JCF", 740, 350),
  R("R10", 740, 400, 90, "100K", "Cathode-follower load."),
  gnd("G11", 740, 450),
  R("R11", 580, 420, 90, "10 MEG", "From the tone network back to the V2a grid."),
  nl("NTN1", 580, 480, 90, "TONE"),

  /* ---- Tone network ---- */
  jn("JTc", 820, 350),
  C("C6", 820, 300, 90, ".1µF", "200V", "Cathode follower to the bass network."),
  jn("JTa", 820, 90),
  nl("NTN2", 790, 90, 180, "TONE"),
  jn("JTb", 860, 90),
  R("R12", 860, 130, 90, "220K", "Tone network to ground."),
  gnd("G12", 860, 180),
  R("R13", 930, 90, 0, "220K", "Series resistor to the bass control."),
  jn("JB", 990, 90),
  jn("JBb", 990, 130),
  p("pot", "VR4", 1040, 130, 270, { ref: "VR4", value: "1 MEG", role: "Bass control: one end grounded, the other end joined to the treble control's far end and to ground through .005µF; wiper on the bass network." }),
  gnd("G13", 1040, 80),
  nl("NTB1", 1040, 180, 90, "TB"),
  R("R14", 990, 300, 90, "220K", "From the bass network to the treble wiper / phase-inverter grid."),
  C("C7", 820, 410, 90, ".00025µF", "mica", "Treble cap (250pF) from the cathode follower to the treble control."),
  p("pot", "VR3", 900, 470, 0, { ref: "VR3", value: "1 MEG", role: "Treble control; its wiper is the phase-inverter input." }),
  C("C23", 900, 560, 0, "47 MMF", "mica", "47pF drawn on the treble pot in the layout only (not on the schematic)."),
  jn("JX", 960, 470),
  nl("NTB2", 980, 470, 0, "TB"),
  C("C9", 960, 500, 90, ".005µF", "600V", "Shared by the far ends of the bass and treble controls, to ground."),
  gnd("G14", 960, 550),
  jn("JMd", 990, 420),

  /* ---- Phase inverter: gain stage + split-load (cathodyne) ---- */
  p("triode", "V3a", 1100, 420, 0, { ref: "V3a", value: "12AX7", role: "Gain stage before the phase splitter; the negative feedback enters at its cathode.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+210V" } }),
  R("R15", 1100, 500, 90, "1500", "V3a cathode resistor (unbypassed; feedback node)."),
  gnd("G16", 1100, 550),
  nl("NFB1", 1070, 470, 180, "FB"),
  jn("JP3a", 1100, 340),
  R("R17", 1100, 290, 90, "100K", "V3a plate load."),
  nl("NB3a", 1100, 230, 270, "B+3", "+300V"),
  C("C10", 1170, 340, 0, ".02µF", "600V", "Coupling cap to the phase-splitter grid."),
  jn("JG3b", 1230, 340),
  p("triode", "V3b", 1310, 340, 0, { ref: "V3b", value: "12AX7", role: "Split-load (cathodyne) phase inverter: plate and cathode give opposite-phase outputs.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+250V", K: "+80V" } }),
  R("R18", 1230, 400, 90, "1 MEG", "Phase-splitter grid-leak, returned to the bottom of the cathode resistor."),
  jn("JK4", 1310, 400),
  R("R19", 1310, 440, 90, "1500", "Phase-splitter cathode bias resistor."),
  jn("JKn", 1310, 490),
  R("R20", 1310, 530, 90, "56K", "Phase-splitter cathode load."),
  gnd("G17", 1310, 580),
  jn("JP4", 1310, 260),
  R("R21", 1310, 210, 90, "56K", "Phase-splitter plate load."),
  nl("NB3b", 1310, 150, 270, "B+3", "+300V"),
  C("C12", 1400, 260, 0, ".1µF", "400V", "Plate-side output to the upper 6L6G."),
  C("C11", 1400, 560, 0, ".1µF", "200V", "Cathode-side output to the lower 6L6G."),
  jn("JG5", 1460, 260),
  jn("JG6", 1460, 560),
  R("R25", 1460, 330, 90, "220K", "Upper 6L6G grid-leak, to the bias supply."),
  R("R26", 1460, 490, 90, "220K", "Lower 6L6G grid-leak, to the bias supply."),
  jn("JBi", 1460, 410),
  nl("NBIAS1", 1500, 410, 0, "BIAS", "-32V"),
  R("R23", 1500, 260, 0, "1500", "Grid stopper, upper 6L6G (on the socket)."),
  R("R24", 1500, 560, 0, "1500", "Grid stopper, lower 6L6G (on the socket)."),

  /* ---- Power stage ---- */
  p("pentode", "V4", 1580, 260, 0, { ref: "V4", value: "6L6G", role: "Push-pull power tube, fixed bias, cathode grounded; screen straight to B+2.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { G2: "+385V", G1: "-32V" } }),
  p("pentode", "V5", 1580, 560, 0, { ref: "V5", value: "6L6G", role: "Push-pull power tube, fixed bias, cathode grounded; screen straight to B+2.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { G2: "+385V", G1: "-32V" } }),
  gnd("G18", 1580, 330),
  gnd("G19", 1580, 630),
  nl("NB2a", 1620, 220, 270, "B+2", "+385V"),
  nl("NB2b", 1620, 580, 90, "B+2", "+385V"),
  p("xfmr", "OT", 1760, 410, 0, {
    ref: "OT",
    value: "Bassman OT",
    role: "Push-pull output transformer; center tap to B+2 with the screens.",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Sec." },
    ],
  }),
  nl("NB2c", 1680, 410, 180, "B+2", "+385V"),
  gnd("G20", 1820, 450),
  jn("JS", 1840, 400),
  R("R16", 1840, 470, 90, "20K", "Negative feedback resistor from the speaker output to the V3a cathode."),
  jn("JF", 1840, 530),
  nl("NFB2", 1810, 530, 180, "FB"),
  p("pot", "VR5", 1840, 590, 90, { ref: "VR5", value: "5K", role: "Presence: rheostat (one end tied to the wiper, per the layout) from the feedback node to ground through .1µF." }),
  C("C13", 1900, 620, 90, ".1µF", "200V", "Presence cap to ground."),
  gnd("G21", 1900, 670),
  p("jacksw", "J3", 1960, 400, 180, { ref: "J3", value: "Speaker jack", role: "Speaker jack (four 10\" speakers in parallel). Its switch contact grounds the output with no plug inserted." }),
  gnd("G22", 1930, 460),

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
  jn("JL", 230, 820),
  jn("JN", 210, 920),
  p("switch", "SW1", 280, 820, 0, { ref: "SW1", value: "AC switch", role: "Power switch." }),
  p("fuse", "F1", 280, 920, 0, { ref: "F1", value: "3 AMP", role: "Mains fuse." }),
  p("spdt", "GS", 130, 990, 0, { ref: "GS", value: "Ground switch", role: "Ground (polarity) switch: puts the .05µF cap from either side of the mains to the chassis. Omit it in a build with a grounded cord." }),
  C("C22", 100, 1040, 90, ".05µF", "600V", "Ground-switch \"death cap\": leave it out of a modern build with a grounded cord."),
  gnd("G25", 100, 1090),

  /* ---- Power transformer, rectifiers, bias ---- */
  p("xfmr", "PT", 420, 860, 0, {
    ref: "PT",
    value: "Bassman PT",
    role: "Power transformer: 117V primary; HV winding with grounded center tap and a bias tap; 6.3V heater winding with grounded center tap; 5V rectifier winding.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "117V" },
      { side: "R", pins: ["HV1", "BT", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
    ],
  }),
  gnd("G26", 495, 815),
  p("rectifier", "V6", 680, 800, 270, { ref: "V6", value: "5U4GA", role: "Full-wave rectifier, in parallel with V7; B+ is taken from the filament.", pinNums: { P1: "6", P2: "4", F1: "8", F2: "2" } }),
  p("rectifier", "V7", 680, 900, 270, { ref: "V7", value: "5U4GA", role: "Second full-wave rectifier in parallel with V6.", pinNums: { P1: "6", P2: "4", F1: "8", F2: "2" } }),
  nl("NR1", 490, 960, 0, "B+0"),
  nl("NR2", 490, 980, 0, "5V"),
  nl("NR3", 750, 810, 0, "B+0"),
  nl("NR4", 750, 790, 0, "5V"),
  nl("NR5", 750, 910, 0, "B+0"),
  nl("NR6", 750, 890, 0, "5V"),
  R("R27", 530, 640, 0, "6800", "Bias supply series resistor from the PT bias tap. Printed 6800; a handwritten note on both pages says \"Change to 3300\" (the 5E6-A value)."),
  p("diode", "D1", 590, 640, 180, { ref: "D1", value: "Sel. rect.", role: "Selenium rectifier for the negative bias supply (+ end toward the PT)." }),
  jn("JBa", 650, 640),
  E("C14", 650, 670, 270, "100µF", "25V", "Bias filter cap (+ to ground)."),
  gnd("G27", 650, 720),
  R("R28", 710, 670, 90, "56K", "Bias load resistor to ground."),
  gnd("G28", 710, 720),
  nl("NBIAS2", 650, 610, 270, "BIAS", "-32V"),
  p("lamp", "PL1", 540, 900, 90, { ref: "PL1", value: "Pilot lite", role: "Pilot light on the 6.3V winding." }),
  gnd("G29", 515, 910),

  /* ---- Standby and filter string ---- */
  nl("NR7", 850, 790, 180, "B+0"),
  jn("JSB", 880, 790),
  C("C16", 880, 830, 90, ".05µF", "600V", "Cap from the rectifier output to ground, ahead of the standby switch."),
  gnd("G31", 880, 880),
  p("switch", "SW2", 940, 790, 0, { ref: "SW2", value: "Standby", role: "Standby switch in the B+ line." }),
  jn("JB1", 1000, 790),
  E("C17", 1000, 830, 90, "16µF", "450V", "B+1 filter cap."),
  gnd("G32", 1000, 880),
  p("choke", "CH1", 1070, 790, 0, { ref: "CH1", value: "Choke", role: "Filter choke from B+1 to B+2 (plates via the OT center tap, and screens)." }),
  jn("JB2", 1140, 790),
  nl("NB2d", 1140, 760, 270, "B+2", "+385V"),
  E("C18", 1140, 830, 90, "16µF", "450V", "B+2 filter cap."),
  gnd("G33", 1140, 880),
  jn("JB2q", 1200, 790),
  E("C19", 1200, 830, 90, "16µF", "450V", "B+2 filter cap (second)."),
  gnd("G34", 1200, 880),
  R("R29", 1270, 790, 0, "10K", "Dropping resistor to B+3 (phase inverter)."),
  jn("JB3", 1340, 790),
  nl("NB3c", 1340, 760, 270, "B+3", "+300V"),
  E("C20", 1340, 830, 90, "16µF", "450V", "B+3 filter cap."),
  gnd("G35", 1340, 880),
  R("R30", 1410, 790, 0, "10K", "Dropping resistor to B+4 (preamp)."),
  jn("JB4", 1480, 790),
  nl("NB4d", 1480, 760, 270, "B+4", "+235V"),
  E("C21", 1480, 830, 90, "8µF", "450V", "B+4 filter cap."),
  gnd("G36", 1480, 880),
];

wn = 0;
const wires: Wire[] = [
  // inputs, V1
  w("J1.T", "JT1.j"),
  w("J1.S", "G1.g", { via: [[90, 250]] }),
  w("JT1.j", "R1.1"),
  w("R1.2", "G2.g"),
  w("JT1.j", "V1a.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R3.1"),
  w("R3.2", "G5.g"),
  w("JK1.j", "JK1b.j"),
  w("JK1b.j", "C1.+"),
  w("C1.-", "G6.g"),
  w("JK1b.j", "NK1.n"),
  w("V1b.K", "NK2.n"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R4.2"),
  w("R4.1", "NB4a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "JV1.j"),
  w("JV1.j", "VR1.cw"),
  w("VR1.ccw", "G7.g"),
  w("JV1.j", "C3.1"),
  w("C3.2", "JW1.j"),
  w("VR1.w", "JW1.j"),
  w("JW1.j", "R5.1"),
  w("R5.2", "JM.j"),
  w("J2.T", "JT2.j"),
  w("J2.S", "G3.g", { via: [[90, 610]] }),
  w("JT2.j", "R2.1"),
  w("R2.2", "G4.g"),
  w("JT2.j", "V1b.G"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R6.2"),
  w("R6.1", "NB4b.n"),
  w("JP2.j", "C4.1"),
  w("C4.2", "VR2.cw"),
  w("VR2.ccw", "G8.g"),
  w("VR2.w", "R7.2"),
  w("R7.1", "JM.j"),
  // V2
  w("JM.j", "JM2.j"),
  w("JM2.j", "V2a.G"),
  w("JM2.j", "R11.1"),
  w("R11.2", "NTN1.n"),
  w("V2a.K", "R8.1"),
  w("R8.2", "G9.g"),
  w("R8.1", "C5.+"),
  w("C5.-", "G10.g"),
  w("V2a.P", "JP3.j"),
  w("JP3.j", "R9.2"),
  w("JP3.j", "V2b.G"),
  w("R9.1", "JB4a.j", { route: "vh" }),
  w("V2b.P", "JB4a.j"),
  w("JB4a.j", "NB4c.n"),
  w("V2b.K", "JCF.j"),
  w("JCF.j", "R10.1"),
  w("R10.2", "G11.g"),
  // tone network
  w("JCF.j", "JTc.j"),
  w("JTc.j", "C6.2"),
  w("C6.1", "JTa.j"),
  w("JTa.j", "NTN2.n"),
  w("JTa.j", "JTb.j"),
  w("JTb.j", "R12.1"),
  w("R12.2", "G12.g"),
  w("JTb.j", "R13.1"),
  w("R13.2", "JB.j"),
  w("JB.j", "JBb.j"),
  w("JBb.j", "VR4.w"),
  w("VR4.ccw", "G13.g"),
  w("VR4.cw", "NTB1.n"),
  w("C9.2", "G14.g"),
  w("JBb.j", "R14.1"),
  w("R14.2", "JMd.j"),
  w("JTc.j", "C7.1"),
  w("C7.2", "VR3.cw", { route: "vh" }),
  w("VR3.ccw", "JX.j"),
  w("JX.j", "C9.1"),
  w("JX.j", "NTB2.n"),
  w("JMd.j", "VR3.w", { via: [[900, 420]] }),
  w("VR3.cw", "C23.1", { via: [[870, 560]] }),
  w("C23.2", "VR3.w", { via: [[945, 560], [945, 440], [900, 440]] }),
  // phase inverter
  w("JMd.j", "V3a.G", { via: [[1060, 420]] }),
  w("V3a.K", "R15.1"),
  w("R15.2", "G16.g"),
  w("R15.1", "NFB1.n", { via: [[1100, 470]] }),
  w("V3a.P", "JP3a.j"),
  w("JP3a.j", "R17.2"),
  w("R17.1", "NB3a.n"),
  w("JP3a.j", "C10.1"),
  w("C10.2", "JG3b.j"),
  w("JG3b.j", "V3b.G"),
  w("JG3b.j", "R18.1"),
  w("R18.2", "JKn.j", { route: "vh" }),
  w("V3b.K", "JK4.j"),
  w("JK4.j", "R19.1"),
  w("R19.2", "JKn.j"),
  w("JKn.j", "R20.1"),
  w("R20.2", "G17.g"),
  w("V3b.P", "JP4.j"),
  w("JP4.j", "R21.2"),
  w("R21.1", "NB3b.n"),
  w("JP4.j", "C12.1"),
  w("C12.2", "JG5.j"),
  w("JK4.j", "C11.1", { via: [[1370, 400]] }),
  w("C11.2", "JG6.j"),
  w("JG5.j", "R25.1"),
  w("R25.2", "JBi.j"),
  w("JG6.j", "R26.2"),
  w("R26.1", "JBi.j"),
  w("JBi.j", "NBIAS1.n"),
  w("JG5.j", "R23.1"),
  w("R23.2", "V4.G1"),
  w("JG6.j", "R24.1"),
  w("R24.2", "V5.G1"),
  // power tubes
  w("V4.K", "G18.g"),
  w("V5.K", "G19.g"),
  w("V4.G2", "NB2a.n", { via: [[1620, 250]] }),
  w("V5.G2", "NB2b.n"),
  w("V4.P", "OT.P1", { via: [[1580, 180], [1690, 180], [1690, 390]] }),
  w("V5.P", "OT.P2", { via: [[1580, 490], [1690, 490], [1690, 430]] }),
  w("OT.CT", "NB2c.n"),
  w("OT.S2", "G20.g", { via: [[1820, 420]] }),
  w("OT.S1", "JS.j"),
  w("JS.j", "J3.T"),
  w("J3.S", "G22.g", { via: [[1910, 380], [1910, 460]] }),
  w("J3.SW", "G22.g"),
  w("JS.j", "R16.1"),
  w("R16.2", "JF.j"),
  w("JF.j", "NFB2.n"),
  w("JF.j", "VR5.cw"),
  w("VR5.ccw", "VR5.w", { route: "hv" }),
  w("VR5.w", "C13.1", { via: [[1900, 590]] }),
  w("C13.2", "G21.g"),
  // mains
  w("AC.L", "JL.j"),
  w("AC.N", "JN.j"),
  w("JL.j", "SW1.1"),
  w("JN.j", "F1.1"),
  w("SW1.2", "PT.P1"),
  w("F1.2", "PT.P2"),
  w("GS.A", "JN.j"),
  w("GS.B", "JL.j", { via: [[230, 1000]] }),
  w("GS.C", "C22.1"),
  w("C22.2", "G25.g"),
  // rectifiers (two 5U4GA in parallel)
  w("PT.HV1", "V6.P2"),
  w("PT.HV2", "V6.P1"),
  w("V6.P2", "V7.P2", { via: [[620, 780], [620, 880]] }),
  w("V6.P1", "V7.P1", { via: [[600, 820], [600, 920]] }),
  w("PT.HVCT", "G26.g", { via: [[495, 810]] }),
  w("PT.F1", "NR1.n", { via: [[480, 930], [480, 960]] }),
  w("PT.F2", "NR2.n", { via: [[470, 980]] }),
  w("V6.F1", "NR3.n"),
  w("V6.F2", "NR4.n"),
  w("V7.F1", "NR5.n"),
  w("V7.F2", "NR6.n"),
  // bias
  w("PT.BT", "R27.1", { via: [[500, 790]] }),
  w("R27.2", "D1.k"),
  w("D1.a", "JBa.j"),
  w("JBa.j", "C14.-"),
  w("C14.+", "G27.g"),
  w("JBa.j", "R28.1", { route: "hv" }),
  w("R28.2", "G28.g"),
  w("JBa.j", "NBIAS2.n"),
  // heaters
  w("PT.H1", "PL1.1"),
  w("PT.H2", "PL1.2", { via: [[510, 900], [510, 940], [540, 940]] }),
  w("PT.HCT", "G29.g", { via: [[515, 880]] }),
  // standby + filters
  w("NR7.n", "JSB.j"),
  w("JSB.j", "C16.1"),
  w("C16.2", "G31.g"),
  w("JSB.j", "SW2.1"),
  w("SW2.2", "JB1.j"),
  w("JB1.j", "C17.+"),
  w("C17.-", "G32.g"),
  w("JB1.j", "CH1.1"),
  w("CH1.2", "JB2.j"),
  w("JB2.j", "NB2d.n"),
  w("JB2.j", "C18.+"),
  w("C18.-", "G33.g"),
  w("JB2.j", "JB2q.j"),
  w("JB2q.j", "C19.+"),
  w("C19.-", "G34.g"),
  w("JB2q.j", "R29.1"),
  w("R29.2", "JB3.j"),
  w("JB3.j", "NB3c.n"),
  w("JB3.j", "C20.+"),
  w("C20.-", "G35.g"),
  w("JB3.j", "R30.1"),
  w("R30.2", "JB4.j"),
  w("JB4.j", "NB4d.n"),
  w("JB4.j", "C21.+"),
  w("C21.-", "G36.g"),
];

const schematic: Schematic = {
  title: "Fender Bassman 5E6",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 400, y: 20, width: 560, text: "Voltages read to ground with an electronic voltmeter, values shown ± 20% (Fender's notice). Voltages here are from the layout page (the 5E6 schematic shows none). Choke input (after the standby switch): +395V." },
    { id: "a2", x: 600, y: 960, width: 560, text: "6.3V winding (center tap grounded) feeds all filaments and the pilot lite: 12AX7/12AY7 pins 4+5 to one side, pin 9 to the other; 6L6G pins 2 and 7. The two 5U4GA filaments are paralleled on the 5V winding (labels 5V / B+0)." },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });

/** Socket centers/rotations (shared by the fixtures and the wire router below). */
const SOCK: Record<string, { x: number; y: number; rot: number; n: 8 | 9 }> = {
  V6: { x: 1.35, y: 7.6, rot: 160, n: 8 },
  V7: { x: 3.05, y: 7.6, rot: 160, n: 8 },
  V4: { x: 4.8, y: 7.65, rot: 140, n: 8 },
  V5: { x: 6.4, y: 7.65, rot: 140, n: 8 },
  V3: { x: 9.15, y: 7.65, rot: 0, n: 9 },
  V2: { x: 11.1, y: 7.65, rot: 0, n: 9 },
  V1: { x: 13.1, y: 7.65, rot: 0, n: 9 },
};
const r2 = (v: number) => Math.round(v * 100) / 100;
/** Lead-out points so wires leave a socket radially instead of running across its other pins. */
function exits(ref: string, dir: "up" | "down"): [number, number][] {
  const [id, pin] = ref.split(".");
  const s = SOCK[id];
  if (!s) return [];
  const a = (((s.n === 8 ? (Number(pin) - 0.5) * 45 : Number(pin) * 36) + s.rot) * Math.PI) / 180;
  const p: [number, number] = [r2(s.x + 0.66 * Math.sin(a)), r2(s.y - 0.66 * Math.cos(a))];
  if (dir === "up" && p[1] > s.y - 0.3) return [p, [p[0], r2(s.y - 0.8)]];
  if (dir === "down" && p[1] < s.y + 0.3) return [p, [p[0], r2(s.y + 0.55)]];
  return [p];
}
function routeSockets(ws: LayoutWire[]): LayoutWire[] {
  return ws.map((w) => {
    const ia = w.a.split(".")[0];
    const ib = w.b.split(".")[0];
    if (ia === ib || ["V6", "V7"].includes(ia) || ["V6", "V7"].includes(ib) || (!SOCK[ia] && !SOCK[ib])) return w;
    const dir = SOCK[ia] && SOCK[ib] ? "down" : "up";
    return { ...w, via: [...exits(w.a, dir), ...(w.via ?? []), ...exits(w.b, dir).reverse()] };
  });
}

/** Eyelet board: eyelets measured off the drawing (page inches). */
const MB = {
  // bias supply (left end)
  tBg: [3.3, 3.8], // ground
  tBn: [3.3, 4.7], // -32V: 56K, selenium −
  tBs: [3.3, 5.05], // selenium +, 3300
  tBhv: [3.3, 5.98], // 3300, brown PT lead
  t100g: [3.6, 3.8],
  t100n: [3.6, 5.97],
  // filter caps (tops grounded)
  tF1g: [4.35, 3.8],
  bF1: [4.35, 5.98], // +395V
  tF2g: [5.15, 3.82],
  bF2: [5.2, 5.98], // +385V
  tF3g: [5.95, 3.85],
  bF3: [5.95, 6.05], // +385V
  tF4g: [6.75, 3.85],
  bF4: [6.8, 6.05], // +300V
  // phase inverter
  eK3a: [7.25, 5.0], // +1.7V V3a cathode: 1500, 20K
  eKn: [7.65, 5.0], // cathodyne: 56K, 1 MEG, 1500
  bFB: [7.25, 6.1], // 20K, to the speaker jack
  bG3b: [7.45, 6.1], // 1 MEG: V3b grid
  bK3b: [7.8, 6.1], // +72V V3b cathode
  tC11: [8.1, 3.9], // .1-200 to the lower 6L6G grid
  bC11: [8.1, 6.1], // .1-200 from the V3b cathode
  e56: [8.65, 5.25], // 56K plate load (B+3 end)
  tC12: [9.05, 3.95], // .1-400 to the upper 6L6G grid
  bP3b: [9.05, 6.1], // +260V V3b plate
  tC10: [9.55, 3.95], // .02-600 to the V3b grid
  bP3a: [9.55, 6.1], // +200V V3a plate
  bR17: [9.85, 6.1], // 100K V3a plate load
  bR30: [10.1, 6.1], // 10K to +235V
  t8g: [10.6, 3.9],
  b275: [10.55, 6.1], // +235V
  // V2 and tone network
  tG2: [11.25, 3.98], // ground
  bK2: [11.2, 6.2], // +2V V2a cathode
  bCF: [12.1, 6.2], // +130V cathode follower
  tT: [12.15, 3.98], // tone node
  tV1: [12.95, 3.98], // 270K from volume 1
  tV2: [13.15, 3.98], // 270K from volume 2
  e250: [12.6, 5.35], // 250 MMF to the treble pot
  bCF2: [12.6, 6.2],
  // V1
  tC2: [13.4, 4.0], // .02 to volume 1
  bP1a: [13.35, 6.2], // +130V
  bP1b: [14.35, 6.2], // +130V
  tC4: [14.4, 4.0], // .02 to volume 2
  t250g: [14.85, 3.95],
  bK1: [14.85, 6.2], // +2V
} as Record<string, [number, number]>;

const joints: [string, number, number, string][] = [
  ["jGk", 7.55, 3.9, ""],
  ["jGL", 8.6, 4.95, "-32V"],
  ["jB3", 9.95, 5.05, "+300V"],
  ["jB", 12.5, 4.85, ""],
  ["jMix", 12.95, 4.95, ""],
  ["jPL", 13.85, 5.15, "+235V"],
];

const pot = (id: string, label: string, x: number, part: string) => ({
  id,
  kind: "generic" as const,
  label,
  shape: "circle" as const,
  x,
  y: 2.15,
  w: 0.75,
  part,
  terminals: { "1": [-0.3, -0.2] as [number, number], "2": [0, -0.3] as [number, number], "3": [0.3, -0.2] as [number, number] },
  pinMap: { "1": `${part}.ccw`, "2": `${part}.w`, "3": `${part}.cw` },
});

const layout: Layout = {
  title: "Fender 5E6 layout",
  source: { kind: "manufacturer", maker: "Fender", reference: "Fender \"Bass-Man\" Layout, Model 5E6 (Amps1/Fender/Bassman/5E6 NPTw1.pdf, page 2)" },
  notToScale: true,
  chassis: {
    x: 0.3,
    y: 1.15,
    w: 15.25,
    h: 7.85,
    rearLabel: "Controls & inputs (top of drawing)",
    frontLabel: "Tube sockets (bottom of drawing)",
    folds: [{ y: 3.2 }, { y: 6.55 }],
    panels: [
      { x: 12.6, y: 2.95, label: "Control panel" },
      { x: 2.6, y: 5.75, label: "Chassis pan" },
      { x: 8.2, y: 8.7, label: "Tube panel" },
    ],
  },
  boards: [{ id: "MB", kind: "eyelet", label: "Eyelet board", rect: [3.2, 3.7, 12.25, 2.6], terminals: MB }],
  fixtures: [
    { id: "V6", kind: "octal", label: "5U4G", ...SOCK.V6, part: "V6", pinMap: { "2": "V6.F2", "4": "V6.P2", "6": "V6.P1", "8": "V6.F1" } },
    { id: "V7", kind: "octal", label: "5U4G", ...SOCK.V7, part: "V7", pinMap: { "2": "V7.F2", "4": "V7.P2", "6": "V7.P1", "8": "V7.F1" } },
    { id: "V4", kind: "octal", label: "6L6G", ...SOCK.V4, part: "V4", pinMap: { "3": "V4.P", "4": "V4.G2", "5": "V4.G1", "8": "V4.K" } },
    { id: "V5", kind: "octal", label: "6L6G", ...SOCK.V5, part: "V5", pinMap: { "3": "V5.P", "4": "V5.G2", "5": "V5.G1", "8": "V5.K" } },
    { id: "V3", kind: "noval", label: "12AX7", ...SOCK.V3, part: "V3a", pinMap: { "1": "V3a.P", "2": "V3a.G", "3": "V3a.K", "6": "V3b.P", "7": "V3b.G", "8": "V3b.K" } },
    { id: "V2", kind: "noval", label: "12AY7", ...SOCK.V2, part: "V2a", pinMap: { "1": "V2a.P", "2": "V2a.G", "3": "V2a.K", "6": "V2b.P", "7": "V2b.G", "8": "V2b.K" } },
    { id: "V1", kind: "noval", label: "12AY7", ...SOCK.V1, part: "V1a", pinMap: { "1": "V1a.P", "2": "V1a.G", "3": "V1a.K", "6": "V1b.P", "7": "V1b.G", "8": "V1b.K" } },
    {
      id: "PT",
      kind: "transformer",
      label: "PT",
      shape: "circle",
      x: 1.15,
      y: 4.85,
      w: 0.3,
      part: "PT",
      leads: [
        { name: "grnct", color: "green", label: "green (6.3V center tap)", at: [-0.05, -0.3] },
        { name: "redyel", color: "redyellow", label: "red-yellow (HV center tap)", at: [0.1, -0.3] },
        { name: "blk1", color: "black", label: "black (primary)", at: [0.2, -0.25] },
        { name: "blk2", color: "black", label: "black (primary)", at: [0.28, -0.18] },
        { name: "grn1", color: "green", label: "green (6.3V)", at: [0.32, -0.1] },
        { name: "grn2", color: "green", label: "green (6.3V)", at: [0.33, -0.02] },
        { name: "brown", color: "brown", label: "brown (bias tap)", at: [0.3, 0.12] },
        { name: "by1", color: "yellow", label: "black-yellow (5V)", at: [-0.25, 0.2] },
        { name: "red1", color: "red", label: "red (HV)", at: [-0.12, 0.3] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.0, 0.32] },
        { name: "by2", color: "yellow", label: "black-yellow (5V)", at: [0.12, 0.3] },
      ],
      pinMap: { grnct: "PT.HCT", redyel: "PT.HVCT", blk1: "PT.P2", blk2: "PT.P1", grn1: "PT.H1", grn2: "PT.H2", brown: "PT.BT", by1: "PT.F1", by2: "PT.F2", red1: "PT.HV1", red2: "PT.HV2" },
    },
    { id: "CHG", kind: "generic", label: "Choke leads", shape: "circle", x: 3.85, y: 6.45, w: 0.3, part: "CH1", terminals: { a: [0.1, -0.15], b: [0.18, 0.05] }, pinMap: { a: "CH1.1", b: "CH1.2" } },
    {
      id: "OTG",
      kind: "generic",
      label: "OT leads",
      shape: "circle",
      x: 5.8,
      y: 6.4,
      w: 0.3,
      part: "OT",
      terminals: { blue: [-0.15, 0.1], brown: [0.0, 0.18], red: [-0.18, -0.05], green: [0.15, 0.1], black: [0.17, -0.05] },
      pinMap: { blue: "OT.P1", brown: "OT.P2", red: "OT.CT", green: "OT.S1", black: "OT.S2" },
    },
    { id: "SR", kind: "generic", label: "Selenium rectifier", x: 2.15, y: 4.85, w: 0.4, h: 0.7, part: "D1", terminals: { minus: [0.25, -0.25], plus: [0.25, 0.3] }, pinMap: { minus: "D1.a", plus: "D1.k" } },
    { id: "SJ", kind: "generic", label: "Spkr. jack", shape: "circle", x: 7.75, y: 7.55, w: 0.35, part: "J3", terminals: { tip: [0.05, -0.2], sleeve: [-0.2, 0.0], sw: [0.05, 0.2] }, pinMap: { tip: "J3.T", sleeve: "J3.S", sw: "J3.SW" } },
    pot("PRES", "Presence 5K", 6.0, "VR5"),
    pot("BASS", "Bass 1 MEG", 7.55, "VR4"),
    pot("TREB", "Treble 1 MEG", 8.95, "VR3"),
    pot("VOL1", "Volume 1 MEG", 10.25, "VR1"),
    pot("VOL2", "Volume 1 MEG", 11.45, "VR2"),
    { id: "J1", kind: "generic", label: "Input 1", x: 13.35, y: 1.6, w: 0.3, h: 0.4, part: "J1", terminals: { tip: [0, 0.3], sleeve: [0.15, 0.05] }, pinMap: { tip: "J1.T", sleeve: "J1.S" } },
    { id: "J2", kind: "generic", label: "Input 2", x: 14.45, y: 1.6, w: 0.3, h: 0.4, part: "J2", terminals: { tip: [0, 0.3], sleeve: [-0.15, 0.05] }, pinMap: { tip: "J2.T", sleeve: "J2.S" } },
    { id: "GSW", kind: "generic", label: "Ground switch", x: 1.1, y: 2.1, w: 0.65, h: 0.4, part: "GS", terminals: { c: [0.33, -0.2], a: [-0.33, 0.2], b: [0.33, 0.2] }, pinMap: { c: "GS.C", a: "GS.A", b: "GS.B" } },
    { id: "FU", kind: "generic", label: "3 AMP fuse", shape: "circle", x: 2.15, y: 2.1, w: 0.4, part: "F1", terminals: { a: [-0.2, 0.12], b: [0.2, 0.12] }, pinMap: { a: "F1.1", b: "F1.2" } },
    { id: "ACS", kind: "generic", label: "AC switch", x: 2.95, y: 2.1, w: 0.3, h: 0.6, part: "SW1", terminals: { a: [-0.12, -0.3], b: [0.12, -0.3] }, pinMap: { a: "SW1.1", b: "SW1.2" } },
    { id: "SB", kind: "generic", label: "Standby switch", x: 4.05, y: 2.1, w: 0.3, h: 0.6, part: "SW2", terminals: { a: [-0.12, -0.3], b: [0.12, -0.3] }, pinMap: { a: "SW2.1", b: "SW2.2" } },
    { id: "PL", kind: "generic", label: "Pilot lite", shape: "circle", x: 4.9, y: 2.25, w: 0.5, part: "PL1", terminals: { a: [-0.2, 0.2], b: [0.2, 0.2] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "ACL", kind: "generic", label: "AC line", shape: "circle", x: 0.45, y: 6.85, w: 0.3, part: "AC", terminals: { a: [-0.05, -0.2], b: [0.08, -0.2] }, pinMap: { a: "AC.N", b: "AC.L" }, note: "2-prong cord: either side may be either prong." },
    ...joints.map(([id, x, y, label]) => ({ id, kind: "joint" as const, label, x, y, pinMap: {} })),
    { id: "GGS", kind: "groundlug", label: "Ground (.05 cap)", x: 0.45, y: 1.45, pinMap: {} },
    { id: "GSB", kind: "groundlug", label: "Ground (.05 cap)", x: 2.5, y: 1.5, pinMap: {} },
    { id: "GPT", kind: "groundlug", label: "Ground (PT center taps)", x: 1.6, y: 3.3, pinMap: {} },
    { id: "GPR", kind: "groundlug", label: "Ground (presence)", x: 5.55, y: 2.75, pinMap: {} },
    { id: "GBA", kind: "groundlug", label: "Ground (bass)", x: 7.05, y: 2.75, pinMap: {} },
        { id: "GV1", kind: "groundlug", label: "Ground (volume)", x: 10.0, y: 2.45, pinMap: {} },
    { id: "GV2", kind: "groundlug", label: "Ground (volume)", x: 11.2, y: 2.45, pinMap: {} },
    { id: "GIN", kind: "groundlug", label: "Ground (inputs)", x: 13.9, y: 2.75, pinMap: {} },
    { id: "GB1", kind: "groundlug", label: "Ground (board)", x: 4.35, y: 3.3, pinMap: {} },
    { id: "GB2", kind: "groundlug", label: "Ground (board)", x: 10.6, y: 3.35, pinMap: {} },
    { id: "GB3", kind: "groundlug", label: "Ground (board)", x: 14.95, y: 3.3, pinMap: {} },
    { id: "GV4", kind: "groundlug", label: "Ground (6L6G)", x: 5.25, y: 8.05, pinMap: {} },
    { id: "GV5", kind: "groundlug", label: "Ground (6L6G)", x: 6.9, y: 7.95, pinMap: {} },
    { id: "GSJ", kind: "groundlug", label: "Ground (speaker jack)", x: 7.3, y: 7.5, pinMap: {} },
  ],
  placements: [
    // bias
    { part: "R28", leads: { "2": "MB.tBg", "1": "MB.tBn" } },
    { part: "R27", leads: { "1": "MB.tBhv", "2": "MB.tBs" } },
    { part: "C14", leads: { "+": "MB.t100g", "-": "MB.t100n" } },
    // filters
    { part: "C17", leads: { "-": "MB.tF1g", "+": "MB.bF1" } },
    { part: "C18", leads: { "-": "MB.tF2g", "+": "MB.bF2" } },
    { part: "C19", leads: { "-": "MB.tF3g", "+": "MB.bF3" } },
    { part: "C20", leads: { "-": "MB.tF4g", "+": "MB.bF4" } },
    { part: "R29", leads: { "1": "MB.bF3", "2": "MB.bF4" } },
    // phase inverter
    { part: "R15", leads: { "2": "jGk.j", "1": "MB.eK3a" } },
    { part: "R20", leads: { "2": "jGk.j", "1": "MB.eKn" } },
    { part: "R16", leads: { "2": "MB.eK3a", "1": "MB.bFB" } },
    { part: "R18", leads: { "2": "MB.eKn", "1": "MB.bG3b" } },
    { part: "R19", leads: { "2": "MB.eKn", "1": "MB.bK3b" } },
    { part: "C11", leads: { "2": "MB.tC11", "1": "MB.bC11" } },
    { part: "R26", leads: { "2": "MB.tC11", "1": "jGL.j" } },
    { part: "R25", leads: { "1": "MB.tC12", "2": "jGL.j" } },
    { part: "C12", leads: { "2": "MB.tC12", "1": "MB.bP3b" } },
    { part: "R21", leads: { "1": "MB.e56", "2": "MB.bP3b" } },
    { part: "C10", leads: { "2": "MB.tC10", "1": "MB.bP3a" } },
    { part: "R17", leads: { "1": "jB3.j", "2": "MB.bR17" } },
    { part: "R30", leads: { "1": "jB3.j", "2": "MB.bR30" } },
    { part: "C21", leads: { "-": "MB.t8g", "+": "MB.b275" } },
    // V2 and tone
    { part: "C5", leads: { "-": "MB.tG2", "+": "MB.bK2" } },
    { part: "R8", leads: { "2": "MB.tG2", "1": "MB.bK2" } },
    { part: "R10", leads: { "2": "MB.tG2", "1": "MB.bCF" } },
    { part: "R12", leads: { "2": "MB.tG2", "1": "MB.tT" } },
    { part: "C6", leads: { "1": "MB.tT", "2": "MB.bCF" } },
    { part: "R13", leads: { "1": "MB.tT", "2": "jB.j" } },
    { part: "R11", leads: { "2": "MB.tT", "1": "jMix.j" } },
    { part: "R5", leads: { "1": "MB.tV1", "2": "jMix.j" } },
    { part: "R7", leads: { "2": "MB.tV2", "1": "jMix.j" } },
    { part: "C7", leads: { "2": "MB.e250", "1": "MB.bCF2" } },
    { part: "R9", leads: { "1": "V2.6", "2": "V2.1" } },
    // V1
    { part: "C2", leads: { "2": "MB.tC2", "1": "MB.bP1a" } },
    { part: "R4", leads: { "1": "jPL.j", "2": "MB.bP1a" } },
    { part: "R6", leads: { "1": "jPL.j", "2": "MB.bP1b" } },
    { part: "C4", leads: { "2": "MB.tC4", "1": "MB.bP1b" } },
    { part: "C1", leads: { "-": "MB.t250g", "+": "MB.bK1" } },
    { part: "R3", leads: { "2": "MB.t250g", "1": "MB.bK1" } },
    // off-board
    { part: "C13", leads: { "1": "PRES.2", "2": "GPR.g" } },
    { part: "C9", leads: { "1": "BASS.3", "2": "GBA.g" } },
    { part: "R14", leads: { "1": "BASS.2", "2": "TREB.2" } },
    { part: "C23", leads: { "1": "TREB.3", "2": "TREB.2" } },
    { part: "C3", leads: { "1": "VOL1.3", "2": "VOL1.2" } },
    { part: "R1", leads: { "1": "J1.tip", "2": "GIN.g" } },
    { part: "R2", leads: { "1": "J2.tip", "2": "GIN.g" } },
    { part: "R23", leads: { "1": "V4.6", "2": "V4.5" } },
    { part: "R24", leads: { "1": "V5.6", "2": "V5.5" } },
    { part: "C22", leads: { "1": "GSW.c", "2": "GGS.g" } },
    { part: "C16", leads: { "1": "SB.a", "2": "GSB.g" } },
  ],
  wires: routeSockets([
    // mains
    lw("ACL.a", "GSW.a", "black"),
    lw("GSW.a", "FU.a", "black", { via: [[1.4, 2.45]] }),
    lw("FU.b", "PT.blk1", "black"),
    lw("ACL.b", "GSW.b", "black", { via: [[0.6, 4.0]] }),
    lw("GSW.b", "ACS.a", "black", { via: [[2.2, 1.65]] }),
    lw("ACS.b", "PT.blk2", "black"),
    // heaters
    lw("PT.grn1", "PL.a", "green", { style: "twisted" }),
    lw("PT.grn2", "PL.b", "green", { style: "twisted" }),
    lw("PT.grnct", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PL.a", "V4.2", "green", { style: "twisted", note: "To the 6L6 filaments." }),
    lw("PL.b", "V4.7", "green", { style: "twisted" }),
    lw("V4.2", "V5.2", "green", { style: "twisted" }),
    lw("V4.7", "V5.7", "green", { style: "twisted" }),
    lw("V5.2", "V3.4", "green", { style: "twisted", via: [[7.3, 8.3], [8.6, 8.3]] }),
    lw("V5.7", "V3.9", "green", { style: "twisted", via: [[7.4, 8.35], [8.5, 8.35]] }),
    lw("V3.4", "V3.5", "bare"),
    lw("V3.4", "V2.4", "green", { style: "twisted" }),
    lw("V3.9", "V2.9", "green", { style: "twisted" }),
    lw("V2.4", "V2.5", "bare"),
    lw("V2.4", "V1.4", "green", { style: "twisted" }),
    lw("V2.9", "V1.9", "green", { style: "twisted" }),
    lw("V1.4", "V1.5", "bare"),
    // rectifiers in parallel
    lw("PT.red1", "V6.4", "red"),
    lw("PT.red2", "V6.6", "red"),
    lw("PT.by1", "V6.8", "yellow"),
    lw("PT.by2", "V6.2", "yellow", { via: [[0.75, 7.6]] }),
    lw("V6.4", "V7.4", "red", { via: [[1.07, 6.85], [2.77, 6.85]] }),
    lw("V6.6", "V7.6", "red", { via: [[1.75, 7.0], [3.45, 7.0]] }),
    lw("V6.2", "V7.2", "yellow", { via: [[1.04, 8.2], [2.74, 8.2]] }),
    lw("V6.8", "V7.8", "yellow", { via: [[1.63, 8.3], [3.33, 8.3]] }),
    lw("V7.8", "SB.a", "red", { via: [[3.8, 7.9], [3.8, 6.9], [3.75, 3.0]], note: "B+ from the 5U4G filaments to the standby switch." }),
    lw("SB.b", "MB.bF1", "red", { via: [[4.5, 3.4], [4.15, 6.05]] }),
    // bias supply
    lw("PT.brown", "MB.tBhv", "brown"),
    lw("SR.plus", "MB.tBs", "black"),
    lw("SR.minus", "MB.tBn", "black", { note: "-32V" }),
    lw("MB.tBn", "MB.t100n", "bare", { via: [[3.45, 4.7], [3.45, 5.97]], note: "Under the board." }),
    lw("MB.t100n", "jGL.j", "black", { via: [[3.75, 6.15], [8.6, 6.15]], note: "Bias to the 220K grid leaks, under the board." }),
    // ground bus along the top of the board
    lw("MB.tBg", "MB.t100g", "bare"),
    lw("MB.t100g", "MB.tF1g", "bare"),
    lw("MB.tF1g", "MB.tF2g", "bare"),
    lw("MB.tF2g", "MB.tF3g", "bare"),
    lw("MB.tF3g", "MB.tF4g", "bare"),
    lw("MB.tF4g", "jGk.j", "bare"),
    lw("jGk.j", "MB.t8g", "bare", { via: [[7.9, 3.78], [10.6, 3.78]], note: "Ground bus, under the board." }),
    lw("MB.t8g", "MB.tG2", "bare"),
    lw("MB.tG2", "MB.t250g", "bare", { via: [[11.25, 3.8], [14.85, 3.8]] }),
    lw("MB.tF1g", "GB1.g", "black"),
    lw("MB.t8g", "GB2.g", "black"),
    lw("MB.t250g", "GB3.g", "black"),
    // B+ distribution
    lw("CHG.a", "MB.bF1", "black"),
    lw("CHG.b", "MB.bF2", "black"),
    lw("MB.bF2", "MB.bF3", "bare"),
    lw("OTG.red", "MB.bF2", "red"),
    lw("MB.bF2", "V4.4", "red", { via: [[5.2, 6.6]], note: "+385V to the screens." }),
    lw("V4.4", "V5.4", "red"),
    lw("MB.bF4", "jB3.j", "bare", { via: [[6.8, 6.2], [9.95, 6.2]], note: "Under the board." }),
    lw("jB3.j", "MB.e56", "bare", { note: "Under the board." }),
    lw("MB.bR30", "MB.b275", "bare"),
    lw("MB.bR17", "MB.bP3a", "bare"),
    lw("MB.b275", "jPL.j", "black", { via: [[10.7, 5.3], [13.85, 5.3]], note: "+235V to the preamp, under the board." }),
    lw("MB.b275", "V2.6", "red"),
    // phase inverter
    lw("MB.bK3b", "MB.bC11", "bare"),
    lw("V3.1", "MB.bP3a", "yellow"),
    lw("V3.3", "MB.eK3a", "yellow"),
    lw("V3.6", "MB.bP3b", "yellow"),
    lw("V3.7", "MB.bG3b", "yellow"),
    lw("V3.8", "MB.bK3b", "yellow"),
    lw("MB.tC10", "MB.bG3b", "black", { via: [[9.4, 3.75], [7.45, 3.75]], note: "Under the board." }),
    lw("MB.tC12", "V4.6", "yellow", { via: [[9.95, 4.15], [10.3, 6.5], [5.3, 6.9]], note: "Through the slot in the board." }),
    lw("MB.tC11", "V5.6", "yellow", { via: [[8.1, 3.75], [6.7, 6.7]] }),
    lw("V4.8", "GV4.g", "bare"),
    lw("V5.8", "GV5.g", "bare"),
    // output
    lw("OTG.blue", "V4.3", "blue"),
    lw("OTG.brown", "V5.3", "brown"),
    lw("OTG.green", "SJ.tip", "green"),
    lw("OTG.black", "GSJ.g", "black"),
    lw("SJ.sleeve", "GSJ.g", "bare"),
    lw("SJ.sw", "GSJ.g", "bare"),
    lw("MB.bFB", "SJ.tip", "yellow", { note: "20K feedback from the speaker jack." }),
    lw("PRES.3", "MB.eK3a", "yellow", { via: [[6.65, 3.3], [7.25, 3.6]] }),
    lw("PRES.1", "PRES.2", "bare", { note: "Lug 1 looped to the wiper." }),
    // V2, tone controls
    lw("V2.1", "V2.7", "bare", { note: "V2a plate to the cathode-follower grid." }),
    lw("V2.2", "jMix.j", "yellow", { via: [[12.8, 6.6]] }),
    lw("V2.3", "MB.bK2", "yellow"),
    lw("V2.8", "MB.bCF", "yellow"),
    lw("MB.bCF", "MB.bCF2", "bare"),
    lw("BASS.1", "GBA.g", "bare"),
    lw("BASS.3", "TREB.1", "bare", { via: [[8.2, 1.7]], note: "Bass and treble far ends joined, .005µF to ground." }),
    lw("jB.j", "BASS.2", "yellow", { via: [[12.5, 3.5], [7.7, 2.9]] }),
    lw("MB.e250", "TREB.3", "yellow", { via: [[12.6, 4.3], [12.0, 3.45], [9.3, 2.7]] }),
    lw("TREB.2", "V3.2", "yellow", { via: [[9.2, 3.2], [9.75, 4.15]], note: "Yellow lead from the treble wiper to the 12AX7 grid." }),
    // volumes
    lw("VOL1.1", "GV1.g", "bare"),
    lw("VOL1.3", "MB.tC2", "yellow", { via: [[10.8, 1.55], [13.4, 3.6]] }),
    lw("VOL1.2", "MB.tV1", "yellow"),
    lw("VOL2.1", "GV2.g", "bare"),
    lw("VOL2.3", "MB.tC4", "yellow"),
    lw("VOL2.2", "MB.tV2", "yellow"),
    // V1 and inputs
    lw("V1.1", "MB.bP1a", "yellow"),
    lw("V1.6", "MB.bP1b", "yellow"),
    lw("V1.3", "MB.bK1", "yellow"),
    lw("V1.8", "V1.3", "bare"),
    lw("J1.tip", "V1.2", "yellow", { style: "shielded", via: [[14.6, 4.1], [14.55, 6.3]], note: "Shielded, under the board through the grommets." }),
    lw("J2.tip", "V1.7", "yellow", { style: "shielded", via: [[14.62, 4.1], [14.57, 6.3]] }),
    lw("J1.sleeve", "GIN.g", "bare"),
    lw("J2.sleeve", "GIN.g", "bare"),
  ]),
  notes: [
    { x: 0.6, y: 9.35, w: 9, text: "Factory drawing: not to scale. Dashed (under-board) runs and wire routes simplified; socket pin numbers follow the schematic's standard pinout where the drawing is unclear." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-bassman-5e6",
  name: "Bassman 5E6",
  maker: "Fender",
  family: "Bassman",
  code: "5E6",
  years: "1955",
  era: "Narrow-panel tweed",
  summary:
    "The first narrow-panel tweed Bassman with four 10\" speakers: two inputs into a 12AY7, a 12AY7 gain stage and cathode follower feeding bass and treble controls, a 12AX7 gain stage into a split-load phase inverter with presence control, and two fixed-bias 6L6Gs on paralleled 5U4GA rectifiers.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's original 5E6 schematic and layout. The schematic shows no voltages; the voltages here are read off the layout page (V3b cathode read as +80V and B+4 as +235V: both unclear). Differences from the 5E6-A as drawn: the bias resistor is printed 6800 with a handwritten \"Change to 3300\" on both pages (6800 kept here); the far ends of the bass and treble controls are joined and share one .005µF cap to ground. Inferred, as on the 5E6-A: the 47 MMF cap drawn on the treble pot in the layout only (C23, lugs guessed); the presence pot's free end tied to its wiper per the layout; a separate brown PT bias lead (shown as tap BT). The input jacks are drawn with an unexplained arrow between them and transcribed as plain jacks. Layout coordinates are measured at 45 dpi (this scan is larger than the other Bassman drawings); eyelet positions and under-board runs are approximate. Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Bassman/5E6 NPTw1.pdf", pages: "1", contains: ["schematic", "notes"] },
    { file: "Amps1/Fender/Bassman/5E6 NPTw1.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 40W",
    preamp: "2 × 12AY7, 1 × 12AX7",
    powerTubes: "2 × 6L6G (push-pull, fixed bias)",
    rectifier: "2 × 5U4GA (parallel)",
    bias: "fixed",
    controls: "Presence, Bass, Treble, Volume, Volume; ground switch, AC switch, standby",
    speaker: "4 × 10\" in parallel (original); match the OT secondary",
    difficulty: 3,
    buildHours: "25–40",
    approxCost: "$900–1500",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5U4GA (×2)",
    bias: "fixed",
    powerTube: "6L6G",
    powerTubeCount: 2,
    board: "eyelet",
    standby: true,
    deathCap: true,
    unloadedBPlus: "≈ 450V",
    extraSteps: [
      {
        title: "Bias supply first",
        body: "Wire the 6800Ω resistor (Fender's handwritten note changes it to 3300Ω), selenium rectifier (a 1N4007 is the usual substitute), the 100µF/25V cap (+ to ground) and the 56K load, and confirm about -32V at the 220K grid-leak junction before the 6L6Gs go in.",
      },
      {
        title: "Paralleled rectifiers",
        body: "The two 5U4GAs are wired pin-for-pin in parallel (plates to the HV winding, filaments to the 5V winding). The 5V winding has to supply both filaments: about 6A.",
      },
      {
        title: "Cathodyne phase inverter",
        body: "V3b is a split-load inverter: equal 56K resistors in its plate and cathode, the 1 MEG grid leak returned to the junction of its 1500Ω and 56K cathode resistors. The feedback (20K) and presence control work at the V3a cathode.",
      },
    ],
    finalNotes: "Both heater and HV windings have grounded center taps. The original ground switch and its .05µF cap should be removed when you fit a grounded cord.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalGridBias: "-32V",
    typicalPlate: "about +385–395V",
  }),
  mods: [
    { title: "Grounded cord, no ground switch", body: "Fit a 3-prong cord, bond earth to the chassis, and remove the ground switch and its .05µF cap (C22). A safety upgrade for every build." },
    { title: "Adjustable bias", body: "Replace the 56K bias load (R28) with a 25K pot in series with a 33K–47K resistor so the 6L6 idle current can be set." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 4,
    noval: 3,
    knobs: 5,
    extra: [
      { item: "Input jacks", qty: 2 },
      { item: "Switched speaker jack", qty: 1 },
      { item: "Ground switch (SPDT, center off)", qty: 1 },
      { item: "Standby switch (SPST)", qty: 1 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
