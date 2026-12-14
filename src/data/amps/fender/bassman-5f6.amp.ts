/**
 * Fender Bassman 5F6 — transcribed from the original Fender schematic (page 1) and
 * layout drawing (page 2) of Amps1/Fender/Bassman/5F6 NPTw3.pdf.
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
  /* ---- Bright channel inputs ---- */
  p("jacksw", "J2", 60, 160, 0, { ref: "J2", value: "Bright 2", role: "Bright channel input 2 (lower gain). With no plug its switch joins it to input 1's tip node." }),
  p("jacksw", "J1", 60, 260, 0, { ref: "J1", value: "Bright 1", role: "Bright channel input 1 (higher gain). Its switch grounds the input with no plug inserted." }),
  gnd("G1", 90, 210),
  gnd("G2", 90, 310),
  gnd("G3", 110, 330),
  jn("JT1", 130, 260),
  R("R1", 200, 160, 0, "68K", "Bright input 2 mixing/grid-stopper resistor."),
  R("R2", 200, 260, 0, "68K", "Bright input 1 mixing/grid-stopper resistor."),
  R("R3", 130, 320, 90, "1 MEG", "Bright input grid-leak to ground."),
  gnd("G4", 130, 370),
  jn("JG1", 260, 200),
  p("triode", "V1a", 330, 200, 0, { ref: "V1a", value: "12AY7", role: "Bright channel first gain stage.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+150V", K: "+2.5V" } }),
  jn("JK1", 330, 250),
  R("R7", 330, 290, 90, "820", "Cathode resistor shared by both halves of V1."),
  gnd("G5", 330, 340),
  jn("JK1b", 390, 250),
  E("C1", 390, 290, 90, "250µF", "6V", "V1 cathode bypass (shared)."),
  gnd("G6", 390, 340),
  nl("NK1", 390, 230, 270, "V1 K"),
  jn("JP1", 330, 140),
  R("R8", 330, 90, 90, "100K", "V1a (bright) plate load."),
  nl("NB4a", 330, 40, 270, "B+4", "+325V"),
  C("C2", 400, 140, 0, ".02µF", "400V", "Bright channel coupling cap to the bright volume."),
  jn("JV1", 480, 140),
  p("pot", "VR1", 480, 200, 90, { ref: "VR1", value: "1 MEG AUD.", role: "Bright volume." }),
  gnd("G7", 480, 260),
  C("C3", 520, 140, 0, ".0001µF", "mica", "Bright cap (100 MMF) across the bright volume: passes treble at low volume settings."),
  jn("JW1", 550, 200),
  R("R10", 550, 250, 90, "270K", "Bright channel mixing resistor."),
  jn("JM", 550, 350),

  /* ---- Normal channel inputs ---- */
  p("jacksw", "J4", 60, 520, 0, { ref: "J4", value: "Normal 2", role: "Normal channel input 2 (lower gain)." }),
  p("jacksw", "J3", 60, 620, 0, { ref: "J3", value: "Normal 1", role: "Normal channel input 1 (higher gain)." }),
  gnd("G8", 90, 570),
  gnd("G10", 110, 690),
  gnd("G11", 90, 670),
  jn("JT2", 130, 620),
  R("R4", 200, 520, 0, "68K", "Normal input 2 mixing/grid-stopper resistor."),
  R("R5", 200, 620, 0, "68K", "Normal input 1 mixing/grid-stopper resistor."),
  R("R6", 130, 680, 90, "1 MEG", "Normal input grid-leak to ground."),
  gnd("G9", 130, 730),
  jn("JG2", 260, 560),
  p("triode", "V1b", 330, 560, 0, { ref: "V1b", value: "12AY7", role: "Normal channel first gain stage.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+150V", K: "+2.5V" } }),
  nl("NK2", 330, 630, 90, "V1 K"),
  jn("JP2", 330, 500),
  R("R9", 330, 460, 90, "100K", "V1b (normal) plate load."),
  nl("NB4b", 330, 400, 270, "B+4", "+325V"),
  C("C4", 400, 500, 0, ".02µF", "400V", "Normal channel coupling cap to the normal volume."),
  p("pot", "VR2", 480, 560, 90, { ref: "VR2", value: "1 MEG AUD.", role: "Normal volume." }),
  gnd("G12", 480, 620),
  R("R11", 550, 450, 90, "270K", "Normal channel mixing resistor."),

  /* ---- V2: gain stage + cathode follower ---- */
  p("triode", "V2a", 640, 350, 0, { ref: "V2a", value: "12AX7", role: "Second gain stage (both channels mixed); its plate drives the cathode follower directly.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+180V", K: "+1.2V" } }),
  R("R12", 640, 430, 90, "820", "V2a cathode resistor."),
  E("C23", 690, 430, 90, "25µF", "25V", "V2a cathode bypass (5F6 only; the 5F6-A leaves it out)."),
  gnd("G37", 690, 480),
  gnd("G13", 640, 480),
  jn("JP3", 640, 280),
  R("R13", 640, 220, 90, "100K", "V2a plate load, fed from the V2b plate (+325V). Mounted on the tube socket."),
  jn("JB4a", 740, 170),
  nl("NB4c", 740, 130, 270, "B+4", "+325V"),
  p("triode", "V2b", 740, 280, 0, { ref: "V2b", value: "12AX7", role: "Cathode follower driving the tone stack (grid tied to the V2a plate).", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+325V", K: "+180V" } }),
  jn("JCF", 740, 350),
  R("R14", 740, 400, 90, "100K", "Cathode-follower load resistor."),
  gnd("G14", 740, 450),

  /* ---- Tone stack ---- */
  jn("JTa", 800, 200),
  C("C5", 850, 200, 0, ".00025µF", "mica", "Treble cap (250pF)."),
  R("R15", 800, 250, 90, "56K", "Tone-stack slope resistor."),
  jn("JTb", 800, 300),
  C("C6", 850, 300, 0, ".02µF", "400V", "Bass cap."),
  jn("JTt", 900, 300),
  p("pot", "VR3", 900, 240, 90, { ref: "VR3", value: "250K LIN.", role: "Treble control; its wiper feeds the phase inverter." }),
  p("pot", "VR4", 900, 340, 90, { ref: "VR4", value: "1 MEG AUD.", role: "Bass control, wired as a variable resistor (wiper tied to the end toward the middle pot)." }),
  p("pot", "VR5", 900, 440, 90, { ref: "VR5", value: "25K LIN.", role: "Middle control. On the 5F6 its far end returns to the feedback node (top of the presence pot), not to ground." }),
  nl("NFB4", 860, 480, 180, "FB"),
  jn("JTc", 800, 520),
  C("C7", 850, 520, 0, ".02µF", "400V", "Middle cap, to the middle pot's wiper."),

  /* ---- Phase inverter (long-tail pair) ---- */
  C("C8", 1030, 240, 0, ".02µF", "400V", "Coupling cap from the treble wiper to the phase inverter."),
  jn("JG3", 1080, 240),
  p("triode", "V3a", 1160, 240, 0, { ref: "V3a", value: "12AX7", role: "Long-tail-pair phase inverter, input side.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+215V", G: "+22V", K: "+34V" } }),
  R("R16", 1080, 300, 90, "1 MEG", "V3a grid-return resistor to the tail node.", "1/2W"),
  jn("JTl", 1080, 360),
  R("R19", 1030, 360, 0, "10K", "Tail resistor to ground."),
  gnd("G38", 990, 370),
  R("R18", 1130, 360, 0, "470", "Shared cathode bias resistor of the phase inverter."),
  jn("JKc", 1160, 320),
  nl("NPK1", 1180, 320, 0, "PI K"),
  R("R17", 1080, 480, 90, "1 MEG", "V3b grid-return resistor to the tail node."),
  jn("JG4", 1080, 600),
  C("C9", 1030, 600, 0, ".1µF", "200V", "Grounds the V3b grid for AC."),
  gnd("G39", 990, 610),
  p("triode", "V3b", 1160, 600, 0, { ref: "V3b", value: "12AX7", role: "Long-tail-pair phase inverter, other side.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+230V", G: "+23V", K: "+34V" } }),
  nl("NPK2", 1160, 670, 90, "PI K"),
  jn("JP4", 1160, 160),
  R("R20", 1160, 110, 90, "82K", "V3a plate load (5%).", "1/2W 5%"),
  nl("NB3a", 1160, 50, 270, "B+3", "+385V"),
  jn("JP5", 1160, 530),
  R("R21", 1160, 480, 90, "100K", "V3b plate load (5%).", "1/2W 5%"),
  nl("NB3b", 1160, 420, 270, "B+3", "+385V"),
  jn("JP4b", 1240, 160),
  jn("JP5b", 1240, 530),
  C("C10", 1240, 350, 90, "47 MMF", "mica", "47pF between the phase-inverter plates."),
  C("C12", 1290, 160, 0, ".1µF", "400V", "Coupling cap to the upper 5881 grid."),
  C("C13", 1290, 530, 0, ".1µF", "400V", "Coupling cap to the lower 5881 grid."),
  jn("JG5", 1350, 160),
  jn("JG6", 1350, 530),
  R("R31", 1400, 160, 0, "1500", "Grid stopper for the upper 5881."),
  R("R32", 1400, 530, 0, "1500", "Grid stopper for the lower 5881."),
  R("R23", 1350, 250, 90, "220K", "Upper 5881 grid-leak, returned to the bias supply."),
  R("R24", 1350, 440, 90, "220K", "Lower 5881 grid-leak, returned to the bias supply."),
  jn("JBi", 1350, 345),
  nl("NBIAS1", 1390, 345, 0, "BIAS", "-48V"),

  /* ---- Power stage ---- */
  p("pentode", "V4", 1480, 160, 0, { ref: "V4", value: "5881", role: "Push-pull power tube, fixed bias, cathode grounded.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+432V", G2: "+430V" } }),
  p("pentode", "V5", 1480, 530, 0, { ref: "V5", value: "5881", role: "Push-pull power tube, fixed bias, cathode grounded.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+432V", G2: "+430V" } }),
  gnd("G16", 1480, 230),
  gnd("G17", 1480, 600),
  R("R25", 1560, 150, 0, "100", "Screen-grid resistor."),
  R("R26", 1560, 520, 0, "100", "Screen-grid resistor."),
  nl("NB2a", 1590, 120, 270, "B+2", "+430V"),
  nl("NB2b", 1590, 550, 90, "B+2", "+430V"),
  p("xfmr", "OT", 1700, 330, 0, {
    ref: "OT",
    value: "45249",
    role: "Push-pull output transformer (Fender part 45249); center tap to B+1, secondary to the four parallel speaker jacks.",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Sec." },
    ],
  }),
  nl("NB1a", 1620, 330, 180, "B+1", "+432V"),
  gnd("G18", 1750, 370),
  jn("JS", 1780, 320),
  R("R22", 1780, 380, 90, "27K", "Negative feedback resistor from the speaker output."),
  jn("JFB", 1780, 480),
  nl("NFB3", 1750, 480, 180, "FB"),
  p("pot", "VR6", 1780, 580, 90, { ref: "VR6", value: "5K LIN.", role: "Presence control: from the feedback node (which also returns the tone stack) to ground, wiper to ground through the .1µF cap." }),
  gnd("G19", 1780, 630),
  C("C11", 1840, 610, 90, ".1µF", "200V", "Presence cap, from the presence wiper to ground."),
  gnd("G20", 1840, 660),
  p("jack", "J5", 1880, 260, 0, { ref: "J5", value: "Speaker 1", role: "Speaker jack (four 10\" speakers in parallel)." }),
  p("jack", "J6", 1880, 340, 0, { ref: "J6", value: "Speaker 2", role: "Speaker jack." }),
  p("jack", "J7", 1880, 420, 0, { ref: "J7", value: "Speaker 3", role: "Speaker jack." }),
  p("jack", "J8", 1880, 500, 0, { ref: "J8", value: "Speaker 4", role: "Speaker jack." }),
  gnd("G21", 1910, 300),
  gnd("G22", 1910, 380),
  gnd("G23", 1910, 460),
  gnd("G24", 1910, 540),

  /* ---- Mains ---- */
  p("block", "AC", 60, 880, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong 117V AC cord. Use a 3-prong cord with earth bonded to the chassis in any build.",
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
  C("C22", 100, 1040, 90, ".05µF", "600V", "Ground-switch \"death cap\" to the chassis: leave it out of a modern build with a grounded cord."),
  gnd("G25", 100, 1090),

  /* ---- Power transformer, rectifier, bias ---- */
  p("xfmr", "PT", 420, 860, 0, {
    ref: "PT",
    value: "8087",
    role: "Power transformer (Fender part 8087): 117V primary; 325-0-325V AC high-voltage winding with grounded center tap and a bias tap; 5V rectifier winding; 6.3V heater winding with grounded center tap.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "117V" },
      { side: "R", pins: ["HV1", "BT", "HVCT", "HV2"], label: "325-0-325V AC" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G26", 500, 810),
  p("rectifier", "V6", 600, 800, 270, { ref: "V6", value: "83", role: "Mercury-vapor full-wave rectifier; B+ is taken from the filament.", pinNums: { P1: "3", P2: "2", F1: "1", F2: "4" } }),
  p("diode", "D1", 520, 640, 180, { ref: "D1", value: "Sel. rect.", role: "Selenium rectifier for the negative bias supply (+ end to the PT bias tap)." }),
  jn("JBa", 580, 640),
  E("C14", 580, 670, 270, "8µF", "150V", "First bias filter cap (+ to ground)."),
  gnd("G27", 580, 720),
  R("R27", 640, 640, 0, "15K", "Bias supply dropping resistor."),
  jn("JBb", 700, 640),
  E("C15", 700, 670, 270, "8µF", "150V", "Second bias filter cap (+ to ground)."),
  gnd("G28", 700, 720),
  R("R28", 760, 670, 90, "56K", "Bias divider resistor to ground: with the 15K it sets the bias voltage."),
  gnd("G29", 760, 720),
  nl("NBIAS2", 700, 610, 270, "BIAS", "-48V"),
  p("lamp", "PL1", 560, 940, 90, { ref: "PL1", value: "Pilot light", role: "Pilot light on the 6.3V heater winding." }),
  gnd("G30", 530, 930),

  /* ---- Standby and filter string ---- */
  jn("JR", 680, 790),
  jn("JSB", 740, 790),
  C("C16", 740, 830, 90, ".05µF", "600V", "Cap from the rectifier output to ground, ahead of the standby switch."),
  gnd("G31", 740, 880),
  p("switch", "SW2", 800, 790, 0, { ref: "SW2", value: "Standby", role: "Standby switch in the B+ line." }),
  jn("JB1", 860, 790),
  nl("NB1b", 860, 760, 270, "B+1", "+432V"),
  E("C17", 860, 830, 90, "20µF", "600V", "B+1 filter cap."),
  gnd("G32", 860, 880),
  jn("JB1q", 920, 790),
  E("C18", 920, 830, 90, "20µF", "600V", "B+1 filter cap (second)."),
  gnd("G33", 920, 880),
  p("choke", "CH1", 990, 790, 0, { ref: "CH1", value: "14684", role: "Filter choke (Fender part 14684) between B+1 and the screen supply B+2." }),
  jn("JB2", 1060, 790),
  nl("NB2c", 1060, 760, 270, "B+2", "+430V"),
  E("C19", 1060, 830, 90, "20µF", "600V", "B+2 (screen supply) filter cap."),
  gnd("G34", 1060, 880),
  R("R29", 1130, 790, 0, "4700", "Dropping resistor to the phase-inverter supply (B+3).", "1W"),
  jn("JB3", 1200, 790),
  nl("NB3c", 1200, 760, 270, "B+3", "+385V"),
  E("C20", 1200, 830, 90, "20µF", "600V", "B+3 filter cap."),
  gnd("G35", 1200, 880),
  R("R30", 1270, 790, 0, "10K", "Dropping resistor to the preamp supply (B+4).", "1W"),
  jn("JB4", 1340, 790),
  nl("NB4d", 1340, 760, 270, "B+4", "+325V"),
  E("C21", 1340, 830, 90, "8µF", "450V", "B+4 (preamp) filter cap."),
  gnd("G36", 1340, 880),
];

wn = 0;
const wires: Wire[] = [
  // bright inputs
  w("J2.T", "R1.1"),
  w("J2.S", "G1.g"),
  w("J2.SW", "JT1.j"),
  w("J1.T", "JT1.j"),
  w("JT1.j", "R2.1"),
  w("JT1.j", "R3.1"),
  w("R3.2", "G4.g"),
  w("J1.SW", "G3.g", { via: [[110, 240]] }),
  w("J1.S", "G2.g"),
  w("R1.2", "JG1.j"),
  w("R2.2", "JG1.j"),
  w("JG1.j", "V1a.G"),
  // V1 cathode (shared)
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R7.1"),
  w("R7.2", "G5.g"),
  w("JK1.j", "JK1b.j"),
  w("JK1b.j", "C1.+"),
  w("C1.-", "G6.g"),
  w("JK1b.j", "NK1.n"),
  w("V1b.K", "NK2.n"),
  // V1a plate, bright volume
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R8.2"),
  w("R8.1", "NB4a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "JV1.j"),
  w("JV1.j", "VR1.cw"),
  w("VR1.ccw", "G7.g"),
  w("JV1.j", "C3.1"),
  w("C3.2", "JW1.j"),
  w("VR1.w", "JW1.j"),
  w("JW1.j", "R10.1"),
  w("R10.2", "JM.j"),
  // normal inputs
  w("J4.T", "R4.1"),
  w("J4.S", "G8.g"),
  w("J4.SW", "JT2.j"),
  w("J3.T", "JT2.j"),
  w("JT2.j", "R5.1"),
  w("JT2.j", "R6.1"),
  w("R6.2", "G9.g"),
  w("J3.SW", "G10.g", { via: [[110, 600]] }),
  w("J3.S", "G11.g"),
  w("R4.2", "JG2.j"),
  w("R5.2", "JG2.j"),
  w("JG2.j", "V1b.G"),
  // V1b plate, normal volume
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R9.2"),
  w("R9.1", "NB4b.n"),
  w("JP2.j", "C4.1"),
  w("C4.2", "VR2.cw"),
  w("VR2.ccw", "G12.g"),
  w("VR2.w", "R11.2"),
  w("R11.1", "JM.j"),
  // V2
  w("JM.j", "V2a.G"),
  w("V2a.K", "R12.1"),
  w("R12.2", "G13.g"),
  w("R12.1", "C23.+"),
  w("C23.-", "G37.g"),
  w("V2a.P", "JP3.j"),
  w("JP3.j", "R13.2"),
  w("JP3.j", "V2b.G"),
  w("R13.1", "JB4a.j", { route: "vh" }),
  w("V2b.P", "JB4a.j"),
  w("JB4a.j", "NB4c.n"),
  w("V2b.K", "JCF.j"),
  w("JCF.j", "R14.1"),
  w("R14.2", "G14.g"),
  // tone stack
  w("JCF.j", "JTa.j", { via: [[770, 350], [770, 200]] }),
  w("JTa.j", "C5.1"),
  w("C5.2", "VR3.cw"),
  w("JTa.j", "R15.1"),
  w("R15.2", "JTb.j"),
  w("JTb.j", "C6.1"),
  w("C6.2", "JTt.j"),
  w("VR3.ccw", "JTt.j"),
  w("JTt.j", "VR4.cw"),
  w("VR4.w", "VR4.ccw", { route: "vh" }),
  w("VR4.ccw", "VR5.cw"),
  w("VR5.ccw", "NFB4.n"),
  w("JTb.j", "JTc.j"),
  w("JTc.j", "C7.1"),
  w("C7.2", "VR5.w", { via: [[960, 520], [960, 440]] }),
  // phase inverter
  w("VR3.w", "C8.1"),
  w("C8.2", "JG3.j"),
  w("JG3.j", "V3a.G"),
  w("JG3.j", "R16.1"),
  w("R16.2", "JTl.j"),
  w("JTl.j", "R19.2"),
  w("R19.1", "G38.g", { via: [[990, 360]] }),
  w("JTl.j", "R18.1"),
  w("V3a.K", "JKc.j"),
  w("JKc.j", "R18.2"),
  w("JKc.j", "NPK1.n"),
  w("V3b.K", "NPK2.n"),
  w("JTl.j", "R17.1"),
  w("R17.2", "JG4.j"),
  w("JG4.j", "V3b.G"),
  w("JG4.j", "C9.2"),
  w("C9.1", "G39.g", { via: [[990, 600]] }),
  w("V3a.P", "JP4.j"),
  w("JP4.j", "R20.2"),
  w("R20.1", "NB3a.n"),
  w("V3b.P", "JP5.j"),
  w("JP5.j", "R21.2"),
  w("R21.1", "NB3b.n"),
  w("JP4.j", "JP4b.j"),
  w("JP4b.j", "C10.1"),
  w("C10.2", "JP5b.j"),
  w("JP5.j", "JP5b.j"),
  w("JP4b.j", "C12.1"),
  w("C12.2", "JG5.j"),
  w("JP5b.j", "C13.1"),
  w("C13.2", "JG6.j"),
  w("JG5.j", "R23.1"),
  w("R23.2", "JBi.j"),
  w("JG6.j", "R24.2"),
  w("R24.1", "JBi.j"),
  w("JBi.j", "NBIAS1.n"),
  // power tubes
  w("JG5.j", "R31.1"),
  w("R31.2", "V4.G1"),
  w("JG6.j", "R32.1"),
  w("R32.2", "V5.G1"),
  w("V4.K", "G16.g"),
  w("V5.K", "G17.g"),
  w("V4.G2", "R25.1"),
  w("R25.2", "NB2a.n"),
  w("V5.G2", "R26.1"),
  w("R26.2", "NB2b.n"),
  w("V4.P", "OT.P1", { via: [[1480, 70], [1630, 70], [1630, 310]] }),
  w("V5.P", "OT.P2", { via: [[1480, 460], [1630, 460], [1630, 350]] }),
  w("OT.CT", "NB1a.n"),
  w("OT.S2", "G18.g", { via: [[1750, 340]] }),
  w("OT.S1", "JS.j"),
  w("JS.j", "R22.1"),
  w("R22.2", "JFB.j"),
  w("JFB.j", "NFB3.n"),
  w("JFB.j", "VR6.cw"),
  w("VR6.ccw", "G19.g"),
  w("VR6.w", "C11.1", { via: [[1840, 580]] }),
  w("C11.2", "G20.g"),
  // speaker jacks in parallel
  w("JS.j", "J5.T", { route: "vh" }),
  w("J5.T", "J6.T", { via: [[1940, 260], [1940, 340]] }),
  w("J6.T", "J7.T", { via: [[1940, 340], [1940, 420]] }),
  w("J7.T", "J8.T", { via: [[1940, 420], [1940, 500]] }),
  w("J5.S", "G21.g"),
  w("J6.S", "G22.g"),
  w("J7.S", "G23.g"),
  w("J8.S", "G24.g"),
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
  // rectifier
  w("PT.HV1", "V6.P2"),
  w("PT.HV2", "V6.P1"),
  w("PT.HVCT", "G26.g"),
  w("PT.F1", "V6.F1", { via: [[660, 860], [660, 810]] }),
  w("PT.F2", "JR.j", { via: [[680, 880]] }),
  w("JR.j", "V6.F2"),
  // bias supply
  w("PT.BT", "D1.k", { via: [[490, 790]] }),
  w("D1.a", "JBa.j"),
  w("JBa.j", "C14.-"),
  w("C14.+", "G27.g"),
  w("JBa.j", "R27.1"),
  w("R27.2", "JBb.j"),
  w("JBb.j", "C15.-"),
  w("C15.+", "G28.g"),
  w("JBb.j", "R28.1", { route: "hv" }),
  w("R28.2", "G29.g"),
  w("JBb.j", "NBIAS2.n"),
  // heaters
  w("PT.H1", "PL1.1"),
  w("PT.H2", "PL1.2", { via: [[500, 950], [500, 990], [560, 990]] }),
  w("PT.HCT", "G30.g"),
  // standby + filters
  w("JR.j", "JSB.j"),
  w("JSB.j", "C16.1"),
  w("C16.2", "G31.g"),
  w("JSB.j", "SW2.1"),
  w("SW2.2", "JB1.j"),
  w("JB1.j", "NB1b.n"),
  w("JB1.j", "C17.+"),
  w("C17.-", "G32.g"),
  w("JB1.j", "JB1q.j"),
  w("JB1q.j", "C18.+"),
  w("C18.-", "G33.g"),
  w("JB1q.j", "CH1.1"),
  w("CH1.2", "JB2.j"),
  w("JB2.j", "NB2c.n"),
  w("JB2.j", "C19.+"),
  w("C19.-", "G34.g"),
  w("JB2.j", "R29.1"),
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
  title: "Fender Bassman 5F6",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 400, y: 20, width: 560, text: "Voltages read to ground with an electronic voltmeter, values shown ± 20% (Fender's notice). Tail node of the phase inverter: +32.5V." },
    {
      id: "a2",
      x: 600,
      y: 960,
      width: 520,
      text: "6.3V winding (center tap grounded) feeds all heaters and the pilot light: 12AY7/12AX7 pins 4+5 to one side, pin 9 to the other; 5881 pins 2 and 7.",
    },
    { id: "a3", x: 1420, y: 900, width: 340, text: "Fender part numbers: power trans. 8087, choke 14684, output trans. 45249. All resistors ½W 10% unless noted." },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });

/** Socket centers/rotations (shared by the fixtures and the wire router below). */
const SOCK: Record<string, { x: number; y: number; rot: number; n: 8 | 9 }> = {
  V4: { x: 4.4, y: 7.1, rot: 135, n: 8 },
  V5: { x: 6.25, y: 7.1, rot: 135, n: 8 },
  V3: { x: 10.4, y: 7.2, rot: 0, n: 9 },
  V2: { x: 12.6, y: 7.15, rot: 0, n: 9 },
  V1: { x: 14.55, y: 7.25, rot: 0, n: 9 },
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
  if (dir === "down" && p[1] < s.y + 0.3) return [p, [p[0], r2(s.y + 0.62)]];
  return [p];
}
function routeSockets(ws: LayoutWire[]): LayoutWire[] {
  return ws.map((w) => {
    const ia = w.a.split(".")[0];
    const ib = w.b.split(".")[0];
    if (ia === ib || (!SOCK[ia] && !SOCK[ib])) return w;
    const dir = SOCK[ia] && SOCK[ib] ? "down" : "up";
    return { ...w, via: [...exits(w.a, dir), ...(w.via ?? []), ...exits(w.b, dir).reverse()] };
  });
}

/** Main eyelet board: eyelets measured off the drawing (page inches). */
const T = 3.77;
const B = 5.69;
const MB = {
  // top row
  t432: [6.95, T], // +432V, red lead up to the filter caps
  t430: [7.25, T], // +430V (screens), to the filter caps
  t385: [7.55, T], // +385V, to the filter caps
  tG1: [8.2, T], // ground
  tFB: [8.55, T], // 27K top: feedback / presence
  tGr5: [8.85, T], // lower 5881 grid
  tGr4: [9.6, T], // upper 5881 grid
  tFB2: [10.0, T], // .1 cap and 10K tail resistor (feedback node)
  tC8: [10.65, T], // .02 from the treble wiper
  tG2: [11.15, T], // ground (8µF)
  tMid: [11.75, T], // .02 to the middle pot
  tBass: [12.05, T], // .02 to the bass pot
  tTreb: [12.35, T], // .00025 to the treble pot
  tG3: [12.55, T], // ground (100K, 820)
  tVB: [13.0, T], // 270K from the bright volume wiper
  tVN: [13.25, T], // 270K from the normal volume wiper
  tCB: [13.55, T], // .02 to the bright volume
  tJB2: [13.75, T], // 68K from bright input 2
  tJB1: [13.95, T], // 68K from bright input 1
  tCN: [14.2, T], // .02 to the normal volume
  tJN2: [14.5, T], // 68K from normal input 2
  tJN1: [14.7, T], // 68K from normal input 1
  tG4: [14.95, T], // ground (250µF, 820)
  // lower-left eyelets
  e432a: [6.85, 5.15], // +432V (choke)
  e432b: [6.85, 5.4], // +432V (OT center tap)
  e430: [7.25, 5.0], // +430V (choke, 4700)
  e385: [7.95, 5.0], // +385V (4700)
  // bottom row
  bSpk: [8.55, B], // 27K bottom, to the speaker jacks
  bP5: [8.85, B], // +230V V3b plate
  bP4: [9.6, B], // +235V V3a plate
  bG3b: [10.0, B], // +23V V3b grid
  bK3: [10.35, B], // +34V PI cathodes
  bG3a: [10.65, B], // +22V V3a grid
  b325: [11.15, B], // +325V
  bTS: [11.75, B], // tone-stack node: 56K, two .02s
  bCF: [12.45, B], // +180V cathode follower
  bK2: [12.7, B], // +1.2V V2a cathode
  bPB: [13.55, B], // +150V bright plate
  bPN: [14.2, B], // +150V normal plate
  bK1: [14.95, B], // +2.5V V1 cathodes
  // bias network nodes
  nB1: [6.6, 4.05],
  nB2: [6.6, 4.6],
  nBG: [8.5, 4.35],
} as Record<string, [number, number]>;

/** Free solder joints (resistor legs meeting above the board) */
const joints: [string, number, number, string][] = [
  ["jPI", 9.25, 4.95, "+385V"],
  ["jGL", 9.25, 4.5, "-48V"],
  ["jTail", 10.35, 4.55, "+32.5V"],
  ["j385", 11.5, 4.75, "+385V"],
  ["j325", 11.5, 5.5, "+325V"],
  ["jMix", 13.25, 4.55, ""],
  ["jGB", 13.85, 4.55, ""],
  ["jGN", 14.6, 4.55, ""],
  ["jPL", 13.85, 4.95, "+325V"],
];

/** generic pot: lugs measured off the drawing */
const pot = (id: string, label: string, x: number, part: string, extra: Record<string, [number, number]> = {}) => ({
  id,
  kind: "generic" as const,
  label,
  shape: "circle" as const,
  x,
  y: 1.95,
  w: 0.75,
  part,
  terminals: { "1": [-0.3, -0.15] as [number, number], "2": [0, -0.3] as [number, number], "3": [0.3, -0.15] as [number, number], ...extra },
  pinMap: { "1": `${part}.ccw`, "2": `${part}.w`, "3": `${part}.cw` },
});

const layout: Layout = {
  title: "Fender 5F6 layout",
  source: { kind: "manufacturer", maker: "Fender", reference: "Fender \"Bassman\" Layout, Model 5F6 (Amps1/Fender/Bassman/5F6 NPTw3.pdf, page 2)" },
  notToScale: true,
  chassis: {
    x: 0.35,
    y: 1.1,
    w: 15.15,
    h: 6.9,
    rearLabel: "Controls & inputs (top of drawing)",
    frontLabel: "Tube sockets (bottom of drawing)",
    folds: [{ y: 3.05 }, { y: 6.1 }],
    panels: [
      { x: 5.6, y: 2.85, label: "Control panel" },
      { x: 3.3, y: 5.8, label: "Chassis pan" },
      { x: 11.5, y: 7.9, label: "Tube panel" },
    ],
  },
  boards: [{ id: "MB", kind: "eyelet", label: "Eyelet board", rect: [6.4, 3.55, 8.95, 2.3], terminals: MB }],
  fixtures: [
    // sockets (bottom view); pin numbers on the drawing are illegible: rotations follow the drawn pin-1 positions where readable
    { id: "V6", kind: "generic", label: "83 (4-pin socket)", shape: "circle", x: 2.1, y: 7.15, w: 0.85, part: "V6", terminals: { "1": [0.1, 0.42], "2": [-0.42, -0.05], "3": [-0.3, 0.3], "4": [0.4, -0.15] }, pinMap: { "1": "V6.F1", "2": "V6.P2", "3": "V6.P1", "4": "V6.F2" }, note: "4-pin (UX4) socket for the 83: pins 1 and 4 filament, 2 and 3 plates. Pin positions approximate." },
    { id: "V4", kind: "octal", label: "5881", ...SOCK.V4, part: "V4", pinMap: { "3": "V4.P", "4": "V4.G2", "5": "V4.G1", "8": "V4.K" } },
    { id: "V5", kind: "octal", label: "5881", ...SOCK.V5, part: "V5", pinMap: { "3": "V5.P", "4": "V5.G2", "5": "V5.G1", "8": "V5.K" } },
    { id: "V3", kind: "noval", label: "12AX7 (PI)", ...SOCK.V3, part: "V3a", pinMap: { "1": "V3a.P", "2": "V3a.G", "3": "V3a.K", "6": "V3b.P", "7": "V3b.G", "8": "V3b.K" } },
    { id: "V2", kind: "noval", label: "12AX7", ...SOCK.V2, part: "V2a", pinMap: { "1": "V2a.P", "2": "V2a.G", "3": "V2a.K", "6": "V2b.P", "7": "V2b.G", "8": "V2b.K" } },
    { id: "V1", kind: "noval", label: "12AY7", ...SOCK.V1, part: "V1a", pinMap: { "1": "V1a.P", "2": "V1a.G", "3": "V1a.K", "6": "V1b.P", "7": "V1b.G", "8": "V1b.K" } },
    // power transformer, drawn as a circle with its leads radiating out
    {
      id: "PT",
      kind: "transformer",
      label: "PT 8087",
      shape: "circle",
      x: 2.05,
      y: 4.45,
      w: 0.35,
      part: "PT",
      leads: [
        { name: "blk1", color: "black", label: "black (primary, fuse side)", at: [0.1, -0.3] },
        { name: "blk2", color: "black", label: "black (primary, switch side)", at: [0.25, -0.25] },
        { name: "grn1", color: "green", label: "green (6.3V)", at: [0.32, -0.15] },
        { name: "grn2", color: "green", label: "green (6.3V)", at: [0.35, -0.05] },
        { name: "redblue", color: "red", label: "red-blue (bias tap)", at: [0.35, 0.08] },
        { name: "redyel", color: "redyellow", label: "red-yellow (HV center tap)", at: [-0.3, 0.12] },
        { name: "grnyel", color: "green", label: "green-yellow (6.3V center tap)", at: [-0.25, 0.25] },
        { name: "red1", color: "red", label: "red (325V AC)", at: [-0.12, 0.32] },
        { name: "red2", color: "red", label: "red (325V AC)", at: [0.0, 0.35] },
        { name: "yel1", color: "yellow", label: "yellow (5V)", at: [0.12, 0.32] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [0.25, 0.25] },
      ],
      pinMap: { blk1: "PT.P2", blk2: "PT.P1", grn1: "PT.H1", grn2: "PT.H2", redblue: "PT.BT", redyel: "PT.HVCT", grnyel: "PT.HCT", red1: "PT.HV1", red2: "PT.HV2", yel1: "PT.F2", yel2: "PT.F1" },
    },
    // OT primary + choke leads come through one grommet; OT secondary through another
    {
      id: "OTCH",
      kind: "generic",
      label: "OT primary + choke leads",
      shape: "circle",
      x: 5.55,
      y: 5.05,
      w: 0.3,
      part: "OT",
      terminals: { blue: [-0.1, 0.18], brown: [0.05, 0.2], red: [0.2, 0.12], blk1: [0.2, -0.05], blk2: [0.15, -0.15] },
      pinMap: { blue: "OT.P1", brown: "OT.P2", red: "OT.CT", blk1: "CH1.1", blk2: "CH1.2" },
      note: "Output transformer 45249 and choke 14684 leads.",
    },
    { id: "OTs", kind: "generic", label: "OT secondary", shape: "circle", x: 9.0, y: 5.9, w: 0.3, part: "OT", terminals: { green: [0.05, 0.2], black: [-0.15, 0.15] }, pinMap: { green: "OT.S1", black: "OT.S2" } },
    // filter caps are not drawn: their leads come down through the grommet above the board
    {
      id: "FC",
      kind: "generic",
      label: "Filter caps (leads through grommet)",
      shape: "circle",
      x: 9.35,
      y: 3.4,
      w: 0.3,
      part: "C17",
      terminals: { c17: [-0.2, -0.05], c18: [-0.2, 0.05], c19: [-0.1, 0.15], c20: [0.0, 0.17], n17: [0.15, -0.12], n18: [0.2, -0.02], n19: [0.18, 0.08], n20: [0.1, 0.15] },
      pinMap: { c17: "C17.+", c18: "C18.+", c19: "C19.+", c20: "C20.+", n17: "C17.-", n18: "C18.-", n19: "C19.-", n20: "C20.-" },
      note: "The 20µF/600V filter caps are not shown on the layout; only their red leads to the board are.",
    },
    { id: "SR", kind: "generic", label: "Sel. rect.", x: 5.58, y: 3.85, w: 0.55, h: 0.45, part: "D1", terminals: { plus: [-0.23, 0.3], minus: [0.17, 0.3] }, pinMap: { plus: "D1.k", minus: "D1.a" } },
    { id: "SPK1", kind: "generic", label: "Spkr. jack", shape: "circle", x: 7.9, y: 6.65, w: 0.35, part: "J5", terminals: { tip: [0, 0], sleeve: [0.17, 0.12] }, pinMap: { tip: "J5.T", sleeve: "J5.S" } },
    { id: "SPK2", kind: "generic", label: "Spkr. jack", shape: "circle", x: 9.0, y: 6.65, w: 0.35, part: "J6", terminals: { tip: [0, 0], sleeve: [0.17, 0.12] }, pinMap: { tip: "J6.T", sleeve: "J6.S" } },
    { id: "SPK3", kind: "generic", label: "Spkr. jack", shape: "circle", x: 7.9, y: 7.35, w: 0.35, part: "J7", terminals: { tip: [0, 0], sleeve: [0.17, 0.12] }, pinMap: { tip: "J7.T", sleeve: "J7.S" } },
    { id: "SPK4", kind: "generic", label: "Spkr. jack", shape: "circle", x: 9.0, y: 7.35, w: 0.35, part: "J8", terminals: { tip: [0, 0], sleeve: [0.17, 0.12] }, pinMap: { tip: "J8.T", sleeve: "J8.S" } },
    // front-panel pots
    pot("PRES", "Presence 5K lin.", 6.25, "VR6"),
    pot("MID", "Middle 25K lin.", 7.45, "VR5"),
    pot("BASS", "Bass 1M aud.", 8.55, "VR4"),
    pot("TREB", "Treble 250K lin.", 9.65, "VR3"),
    pot("VOLB", "Vol. bright 1M aud.", 10.95, "VR1"),
    pot("VOLN", "Vol. normal 1M aud.", 12.05, "VR2"),
    // input jacks (bright, normal), terminals toward the board
    { id: "J1", kind: "generic", label: "Bright 1", shape: "circle", x: 13.3, y: 1.9, w: 0.4, part: "J1", terminals: { tip: [-0.12, 0.17], sw: [0.1, 0.17], sleeve: [0.2, -0.05] }, pinMap: { tip: "J1.T", sleeve: "J1.S", sw: "J1.SW" } },
    { id: "J2", kind: "generic", label: "Bright 2", shape: "circle", x: 13.3, y: 2.45, w: 0.4, part: "J2", terminals: { tip: [-0.12, 0.17], sw: [0.1, 0.17], sleeve: [0.2, -0.05] }, pinMap: { tip: "J2.T", sleeve: "J2.S", sw: "J2.SW" } },
    { id: "J3", kind: "generic", label: "Normal 1", shape: "circle", x: 14.4, y: 1.9, w: 0.4, part: "J3", terminals: { tip: [-0.12, 0.17], sw: [0.1, 0.17], sleeve: [0.2, -0.05] }, pinMap: { tip: "J3.T", sleeve: "J3.S", sw: "J3.SW" } },
    { id: "J4", kind: "generic", label: "Normal 2", shape: "circle", x: 14.4, y: 2.45, w: 0.4, part: "J4", terminals: { tip: [-0.12, 0.17], sw: [0.1, 0.17], sleeve: [0.2, -0.05] }, pinMap: { tip: "J4.T", sleeve: "J4.S", sw: "J4.SW" } },
    // switches, fuse, pilot, AC cord
    { id: "GSW", kind: "generic", label: "Ground switch", x: 1.7, y: 2.0, w: 0.8, h: 0.3, part: "GS", terminals: { c: [0.38, -0.2], a: [-0.37, 0.2], b: [0.38, 0.2] }, pinMap: { c: "GS.C", a: "GS.A", b: "GS.B" } },
    { id: "FU", kind: "generic", label: "3 AMP fuse", shape: "circle", x: 2.65, y: 1.95, w: 0.35, part: "F1", terminals: { a: [-0.18, 0.15], b: [0.15, 0.15] }, pinMap: { a: "F1.1", b: "F1.2" } },
    { id: "ACS", kind: "generic", label: "AC switch", x: 3.48, y: 1.95, w: 0.35, h: 0.7, part: "SW1", terminals: { a: [-0.18, -0.33], b: [0.18, -0.33] }, pinMap: { a: "SW1.1", b: "SW1.2" } },
    { id: "SB", kind: "generic", label: "Standby switch", x: 4.24, y: 1.95, w: 0.35, h: 0.7, part: "SW2", terminals: { a: [-0.19, -0.33], b: [0.19, -0.33] }, pinMap: { a: "SW2.1", b: "SW2.2" } },
    { id: "PL", kind: "generic", label: "Pilot light", shape: "circle", x: 5.1, y: 2.0, w: 0.45, part: "PL1", terminals: { a: [-0.18, 0.2], b: [0.18, 0.2] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "ACL", kind: "generic", label: "AC line", shape: "circle", x: 0.85, y: 6.7, w: 0.4, part: "AC", terminals: { a: [-0.05, -0.3], b: [0.08, -0.3] }, pinMap: { a: "AC.N", b: "AC.L" }, note: "2-prong cord: either side may be either prong." },
    ...joints.map(([id, x, y, label]) => ({ id, kind: "joint" as const, label, x, y, pinMap: {} })),
    // ground points (triangles on the drawing)
    { id: "GGS", kind: "groundlug", label: "Ground (.05 cap)", x: 0.95, y: 1.45, pinMap: {} },
    { id: "GSB", kind: "groundlug", label: "Ground (.05 cap)", x: 3.0, y: 1.45, pinMap: {} },
    { id: "GPT", kind: "groundlug", label: "Ground (PT center taps)", x: 1.15, y: 5.8, pinMap: {} },
    { id: "GPR", kind: "groundlug", label: "Ground (presence)", x: 6.05, y: 2.35, pinMap: {} },
    { id: "GTR", kind: "groundlug", label: "Ground (PI tail)", x: 10.05, y: 2.6, pinMap: {} },
    { id: "jS", kind: "joint", label: "+430V", x: 5.15, y: 6.45, pinMap: {} },
    { id: "GBD", kind: "groundlug", label: "Ground (board)", x: 8.2, y: 2.75, pinMap: {} },
    { id: "GVB", kind: "groundlug", label: "Ground (bright vol.)", x: 10.95, y: 2.65, pinMap: {} },
    { id: "GVN", kind: "groundlug", label: "Ground (normal vol.)", x: 11.35, y: 2.8, pinMap: {} },
    { id: "GIN", kind: "groundlug", label: "Ground (inputs)", x: 14.75, y: 2.6, pinMap: {} },
    { id: "GV4", kind: "groundlug", label: "Ground (5881)", x: 5.1, y: 7.5, pinMap: {} },
    { id: "GV5", kind: "groundlug", label: "Ground (5881)", x: 7.15, y: 7.5, pinMap: {} },
    { id: "GSJ", kind: "groundlug", label: "Ground (speaker jacks)", x: 8.35, y: 6.6, pinMap: {} },
  ],
  placements: [
    // bias supply
    { part: "C14", leads: { "-": "MB.nB1", "+": "MB.nBG" } },
    { part: "R27", leads: { "1": "MB.nB1", "2": "MB.nB2" } },
    { part: "C15", leads: { "-": "MB.nB2", "+": "MB.nBG" } },
    { part: "R28", leads: { "1": "MB.nB2", "2": "MB.nBG" } },
    { part: "R29", leads: { "1": "MB.e430", "2": "MB.e385" } },
    // feedback, PI
    { part: "R22", leads: { "2": "MB.tFB", "1": "MB.bSpk" } },
    { part: "C13", leads: { "2": "MB.tGr5", "1": "MB.bP5" } },
    { part: "C12", leads: { "2": "MB.tGr4", "1": "MB.bP4" } },
    { part: "R24", leads: { "2": "MB.tGr5", "1": "jGL.j" } },
    { part: "R23", leads: { "1": "MB.tGr4", "2": "jGL.j" } },
    { part: "R21", leads: { "1": "jPI.j", "2": "MB.bP5" } },
    { part: "R20", leads: { "1": "jPI.j", "2": "MB.bP4" } },
    { part: "C10", leads: { "2": "MB.bP5", "1": "MB.bP4" } },
    { part: "C9", leads: { "1": "MB.tFB2", "2": "MB.bG3b" } },
    { part: "R19", leads: { "1": "MB.tFB2", "2": "jTail.j" } },
    { part: "R17", leads: { "1": "jTail.j", "2": "MB.bG3b" } },
    { part: "R18", leads: { "1": "jTail.j", "2": "MB.bK3" } },
    { part: "R16", leads: { "2": "jTail.j", "1": "MB.bG3a" } },
    { part: "C8", leads: { "1": "MB.tC8", "2": "MB.bG3a" } },
    // supply
    { part: "C21", leads: { "-": "MB.tG2", "+": "MB.b325" } },
    { part: "R30", leads: { "1": "j385.j", "2": "j325.j" } },
    // tone stack, V2
    { part: "C7", leads: { "2": "MB.tMid", "1": "MB.bTS" } },
    { part: "C6", leads: { "2": "MB.tBass", "1": "MB.bTS" } },
    { part: "C5", leads: { "2": "MB.tTreb", "1": "MB.bCF" } },
    { part: "R15", leads: { "2": "MB.bTS", "1": "MB.bCF" } },
    { part: "R14", leads: { "2": "MB.tG3", "1": "MB.bCF" } },
    { part: "R12", leads: { "2": "MB.tG3", "1": "MB.bK2" } },
    { part: "R13", leads: { "1": "V2.6", "2": "V2.1" } },
    // mixing, V1
    { part: "R10", leads: { "1": "MB.tVB", "2": "jMix.j" } },
    { part: "R11", leads: { "2": "MB.tVN", "1": "jMix.j" } },
    { part: "C2", leads: { "2": "MB.tCB", "1": "MB.bPB" } },
    { part: "R1", leads: { "1": "MB.tJB2", "2": "jGB.j" } },
    { part: "R2", leads: { "1": "MB.tJB1", "2": "jGB.j" } },
    { part: "C4", leads: { "2": "MB.tCN", "1": "MB.bPN" } },
    { part: "R4", leads: { "1": "MB.tJN2", "2": "jGN.j" } },
    { part: "R5", leads: { "1": "MB.tJN1", "2": "jGN.j" } },
    { part: "R8", leads: { "1": "jPL.j", "2": "MB.bPB" } },
    { part: "R9", leads: { "1": "jPL.j", "2": "MB.bPN" } },
    { part: "C1", leads: { "-": "MB.tG4", "+": "MB.bK1" } },
    { part: "R7", leads: { "2": "MB.tG4", "1": "MB.bK1" } },
    // on the pots, jacks, sockets and switches
    { part: "C11", leads: { "1": "PRES.2", "2": "GPR.g" } },
    { part: "C3", leads: { "1": "VOLB.3", "2": "VOLB.2" } },
    { part: "R3", leads: { "1": "J1.tip", "2": "GIN.g" } },
    { part: "R6", leads: { "1": "J3.tip", "2": "GIN.g" } },
    { part: "R25", leads: { "1": "V4.4", "2": "jS.j" } },
    { part: "R26", leads: { "1": "V5.4", "2": "jS.j" } },
    { part: "R31", leads: { "1": "V4.6", "2": "V4.5" } },
    { part: "R32", leads: { "1": "V5.6", "2": "V5.5" } },
    { part: "C23", leads: { "-": "MB.tG3", "+": "MB.bK2" } },
    { part: "C22", leads: { "1": "GSW.c", "2": "GGS.g" } },
    { part: "C16", leads: { "1": "SB.a", "2": "GSB.g" } },
  ],
  wires: routeSockets([
    // mains
    lw("ACL.a", "GSW.a", "black"),
    lw("GSW.a", "FU.a", "black"),
    lw("FU.b", "PT.blk1", "black"),
    lw("ACL.b", "GSW.b", "black"),
    lw("GSW.b", "ACS.a", "black", { via: [[2.6, 1.55]] }),
    lw("ACS.b", "PT.blk2", "black"),
    // heaters: PT → pilot light → 5881s → 12AX7s/12AY7 (pins 4+5 / 9)
    lw("PT.grn1", "PL.a", "green", { style: "twisted" }),
    lw("PT.grn2", "PL.b", "green", { style: "twisted" }),
    lw("PT.grnyel", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PL.a", "V4.2", "green", { style: "twisted" }),
    lw("PL.b", "V4.7", "green", { style: "twisted" }),
    lw("V4.2", "V5.2", "green", { style: "twisted" }),
    lw("V4.7", "V5.7", "green", { style: "twisted" }),
    lw("V5.2", "V3.4", "green", { style: "twisted", via: [[7.0, 7.85], [9.8, 7.85]] }),
    lw("V5.7", "V3.9", "green", { style: "twisted" }),
    lw("V3.4", "V3.5", "bare"),
    lw("V3.4", "V2.4", "green", { style: "twisted" }),
    lw("V3.9", "V2.9", "green", { style: "twisted" }),
    lw("V2.4", "V2.5", "bare"),
    lw("V2.4", "V1.4", "green", { style: "twisted" }),
    lw("V2.9", "V1.9", "green", { style: "twisted" }),
    lw("V1.4", "V1.5", "bare"),
    // rectifier and standby
    lw("PT.red1", "V6.2", "red"),
    lw("PT.red2", "V6.3", "red"),
    lw("PT.yel1", "V6.4", "yellow"),
    lw("PT.yel2", "V6.1", "yellow", { via: [[2.75, 6.6], [2.75, 7.6]] }),
    lw("V6.4", "SB.a", "red", { via: [[3.0, 6.6], [3.75, 3.0]], note: "B+ from the 83 filament to the standby switch." }),
    lw("SB.b", "MB.t432", "red", { via: [[5.5, 3.1], [6.6, 3.75]], note: "Enters the board through a hole and runs under it." }),
    // bias supply
    lw("PT.redblue", "SR.plus", "red", { note: "Red-blue lead." }),
    lw("SR.minus", "MB.nB1", "black"),
    lw("MB.nBG", "MB.tG1", "bare", { note: "Under the board." }),
    lw("MB.nB2", "jGL.j", "black", { via: [[8.7, 4.65]], note: "Bias to the 220K grid leaks, under the board." }),
    // B+ distribution
    lw("MB.t432", "MB.e432a", "bare", { via: [[6.88, 4.6]], note: "Under the board." }),
    lw("MB.e432a", "MB.e432b", "bare"),
    lw("MB.t430", "MB.e430", "bare", { note: "Under the board." }),
    lw("MB.t385", "MB.e385", "bare", { note: "Under the board." }),
    lw("MB.t432", "FC.c17", "red"),
    lw("FC.c17", "FC.c18", "bare"),
    lw("MB.t430", "FC.c19", "red", { via: [[7.25, 3.45]] }),
    lw("MB.t385", "FC.c20", "red", { via: [[7.55, 3.66], [9.35, 3.66]] }),
    lw("FC.n17", "FC.n18", "bare"),
    lw("FC.n18", "FC.n19", "bare"),
    lw("FC.n19", "FC.n20", "bare"),
    lw("FC.n17", "MB.tG1", "black", { via: [[9.6, 3.1], [8.2, 3.1]], note: "Filter-cap ground (cap returns not drawn on the layout)." }),
    lw("MB.tG1", "GBD.g", "black"),
    lw("MB.e385", "jPI.j", "black", { via: [[8.6, 4.95]], note: "Under the board." }),
    lw("jPI.j", "j385.j", "black", { via: [[10.9, 4.9]], note: "Under the board." }),
    lw("j325.j", "MB.b325", "bare"),
    lw("j325.j", "jPL.j", "black", { via: [[13.2, 5.1]], note: "+325V to the V1 plate loads, under the board." }),
    lw("j325.j", "V2.6", "red", { via: [[11.6, 6.4]] }),
    // board ground bus (not drawn: the top-row ground eyelets are common)
    lw("MB.tG1", "MB.tG2", "bare", { via: [[8.2, 3.62], [11.15, 3.62]], note: "Top-row ground eyelets bonded (bus not drawn on the layout)." }),
    lw("MB.tG2", "MB.tG3", "bare", { via: [[11.15, 3.62], [12.55, 3.62]] }),
    lw("MB.tG3", "MB.tG4", "bare", { via: [[12.55, 3.62], [14.95, 3.62]] }),
    // OT, choke, power tubes
    lw("OTCH.blk1", "MB.e432a", "black"),
    lw("OTCH.blk2", "MB.e430", "black"),
    lw("OTCH.red", "MB.e432b", "red"),
    lw("OTCH.blue", "V4.3", "blue"),
    lw("OTCH.brown", "V5.3", "brown"),
    lw("MB.e430", "jS.j", "red", { via: [[7.25, 5.75]], note: "+430V screen supply through a hole in the board, to the two 100Ω screen resistors." }),
    lw("MB.tGr4", "V4.6", "yellow", { via: [[7.95, 5.55]], note: "Grid wire runs under the board and out through a hole to the 1500Ω stopper on the socket." }),
    lw("MB.tGr5", "V5.6", "yellow", { via: [[7.95, 5.55]] }),
    lw("V4.8", "GV4.g", "bare"),
    lw("V5.8", "GV5.g", "bare"),
    // speaker jacks
    lw("OTs.green", "SPK2.tip", "green"),
    lw("OTs.black", "GSJ.g", "black"),
    lw("SPK1.tip", "SPK2.tip", "bare"),
    lw("SPK1.tip", "SPK3.tip", "bare", { via: [[7.7, 7.0]] }),
    lw("SPK2.tip", "SPK4.tip", "bare", { via: [[9.2, 7.0]] }),
    lw("SPK1.sleeve", "GSJ.g", "bare"),
    lw("SPK2.sleeve", "GSJ.g", "bare"),
    lw("SPK3.sleeve", "SPK4.sleeve", "bare"),
    lw("SPK3.sleeve", "GSJ.g", "bare"),
    lw("MB.bSpk", "SPK1.tip", "yellow", { note: "Feedback from the speaker jacks." }),
    // phase inverter tube
    lw("V3.1", "MB.bP4", "yellow"),
    lw("V3.6", "MB.bP5", "yellow"),
    lw("V3.2", "MB.bG3a", "yellow"),
    lw("V3.7", "MB.bG3b", "yellow"),
    lw("V3.3", "MB.bK3", "yellow"),
    lw("V3.8", "V3.3", "bare"),
    lw("MB.tFB2", "GTR.g", "bare", { note: "PI tail resistor and .1µF cap to ground." }),
    // V2
    lw("V2.1", "V2.7", "bare", { note: "V2a plate to the cathode-follower grid." }),
    lw("V2.2", "jMix.j", "yellow", { via: [[13.2, 5.65]] }),
    lw("V2.3", "MB.bK2", "yellow"),
    lw("V2.8", "MB.bCF", "yellow"),
    // V1
    lw("V1.1", "MB.bPB", "yellow"),
    lw("V1.6", "MB.bPN", "yellow"),
    lw("V1.2", "jGB.j", "yellow", { via: [[14.6, 5.65]] }),
    lw("V1.7", "jGN.j", "yellow", { via: [[14.6, 5.65]] }),
    lw("V1.3", "MB.bK1", "yellow"),
    lw("V1.8", "V1.3", "bare"),
    // tone controls
    lw("PRES.1", "GPR.g", "bare"),
    lw("PRES.3", "MB.tFB", "yellow"),
    lw("PRES.3", "MID.1", "bare", { via: [[6.6, 1.5], [7.1, 1.5]], note: "Tone stack returns to the feedback node." }),
    lw("MID.2", "MB.tMid", "yellow", { via: [[7.4, 2.45], [8.6, 2.45]] }),
    lw("MID.3", "BASS.1", "bare"),
    lw("BASS.1", "BASS.2", "bare", { note: "Bass wiper tied to lug 1." }),
    lw("BASS.3", "TREB.1", "bare"),
    lw("BASS.3", "MB.tBass", "yellow"),
    lw("TREB.3", "MB.tTreb", "yellow", { via: [[10.3, 2.3]] }),
    lw("TREB.2", "MB.tC8", "yellow"),
    // volumes
    lw("VOLB.1", "GVB.g", "bare"),
    lw("VOLB.3", "MB.tCB", "yellow"),
    lw("VOLB.2", "MB.tVB", "yellow"),
    lw("VOLN.1", "GVN.g", "bare"),
    lw("VOLN.3", "MB.tCN", "yellow"),
    lw("VOLN.2", "MB.tVN", "yellow"),
    // inputs
    lw("J1.tip", "MB.tJB1", "yellow"),
    lw("J2.tip", "MB.tJB2", "yellow"),
    lw("J2.sw", "J1.tip", "bare"),
    lw("J1.sw", "GIN.g", "bare"),
    lw("J1.sleeve", "GIN.g", "bare"),
    lw("J2.sleeve", "GIN.g", "bare"),
    lw("J3.tip", "MB.tJN1", "yellow"),
    lw("J4.tip", "MB.tJN2", "yellow"),
    lw("J4.sw", "J3.tip", "bare"),
    lw("J3.sw", "GIN.g", "bare"),
    lw("J3.sleeve", "GIN.g", "bare"),
    lw("J4.sleeve", "GIN.g", "bare"),
  ]),
  notes: [
    { x: 0.6, y: 8.3, w: 8, text: "Factory drawing: not to scale. All resistors ½W 10% unless noted. Dashed (under-board) runs and wire routes simplified; socket pin numbers are illegible on the drawing and follow the schematic's standard pinout." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-bassman-5f6",
  name: "Bassman 5F6",
  maker: "Fender",
  family: "Bassman",
  code: "5F6",
  years: "1957–1958",
  era: "Narrow-panel tweed",
  summary:
    "The first four-knob-tone tweed Bassman: 12AY7 two-channel input, 12AX7 gain stage and cathode follower into a treble/bass/middle stack whose bottom returns to the feedback node, long-tail-pair phase inverter, and two fixed-bias 5881s with grid stoppers on an 83 mercury-vapor rectifier. Four 10\" speakers.",
  verification: "draft",
  verificationNote:
    "Transcribed from Fender's original 5F6 schematic and layout. Differences from the 5F6-A, as drawn: 83 rectifier; 25µF/25V bypass on the V2a cathode; 1500Ω grid stoppers and 100Ω screen resistors on the 5881s; PI tail (10K) and V3b grid cap (.1µF) to ground; the middle pot and presence pot form the bottom of the tone stack and take the 27K feedback. Uncertain readings: V3a plate voltage read as +215V; bias read as -48V. The schematic draws the bias rectifier fed from the HV line; the layout shows a separate red-blue PT lead, transcribed as a bias tap (BT). Tube pin numbers are not legible on the layout: the 12AX7/12AY7 halves follow common practice, the 83 socket pin positions and the 5881 grid-stopper tie point (socket pin 6) are guesses. The eyelet-board coordinates match the 5F6-A drawing, which this board copies almost exactly. The 20µF filter caps aren't drawn on the layout. Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Bassman/5F6 NPTw3.pdf", pages: "1", contains: ["schematic", "voltages"] },
    { file: "Amps1/Fender/Bassman/5F6 NPTw3.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 40W",
    preamp: "1 × 12AY7, 2 × 12AX7",
    powerTubes: "2 × 5881 (push-pull, fixed bias)",
    rectifier: "83 (mercury vapor)",
    bias: "fixed",
    controls: "Presence, Middle, Bass, Treble, Volume (bright), Volume (normal); ground switch, AC switch, standby",
    speaker: "4 × 10\" in parallel (original); match the OT secondary",
    difficulty: 3,
    buildHours: "25–40",
    approxCost: "$900–1500",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "83",
    bias: "fixed",
    powerTube: "5881",
    powerTubeCount: 2,
    board: "eyelet",
    standby: true,
    deathCap: true,
    unloadedBPlus: "≈ 480V",
    extraSteps: [
      {
        title: "Bias supply first",
        body: "Wire the selenium (or a 1N4007 substitute) bias rectifier, the 15K/56K divider and the two 8µF/150V caps, and confirm about -48V at the 220K grid-leak junction before the 5881s go in. On a negative supply the caps' + ends go to ground.",
      },
      {
        title: "83 rectifier",
        body: "The 83 is a mercury-vapor rectifier on a 4-pin (UX4) socket, with a 5V 3A filament. It glows blue in use, has a low voltage drop, and is hard to find: a GZ34/5AR4 on an adapter is the usual substitute (the voltages will change slightly).",
      },
      {
        title: "Feedback into the tone stack",
        body: "On the 5F6 the bottom of the middle pot isn't grounded: it goes to the top of the presence pot, which is also where the 27K feedback resistor lands. Wire the presence lug 3, middle lug 1 and the 27K together.",
      },
    ],
    finalNotes: "Both heater and HV windings have grounded center taps. The original ground switch and its .05µF cap should be removed when you fit a grounded cord.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "5881",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalGridBias: "-48V",
    typicalPlate: "about +432V",
  }),
  mods: [
    { title: "Grounded cord, no ground switch", body: "Fit a 3-prong cord, bond earth to the chassis, and remove the ground switch and its .05µF cap (C22). A safety upgrade for every build." },
    { title: "Adjustable bias", body: "Replace the 56K (R28) with a 25K pot in series with a 15K–22K resistor so the 5881 idle current can be set." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 2,
    noval: 3,
    knobs: 6,
    extra: [
      { item: "4-pin (UX4) socket for the 83", qty: 1 },
      { item: "Switched input jacks (4)", qty: 4 },
      { item: "Speaker jacks", qty: 4 },
      { item: "Ground switch (SPDT, center off)", qty: 1 },
      { item: "Standby switch (SPST)", qty: 1 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
