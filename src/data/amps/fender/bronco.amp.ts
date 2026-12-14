/**
 * Fender Bronco AB764 — transcribed from the Fender "Bronco Amp AB764" schematic (page 1, marked 1-FD)
 * and layout drawing (page 2) of Amps1/Fender/Misc/Bronco.pdf.
 *
 * The circuit is the Vibro Champ AB764 (same parts and values; the Bronco drawing adds the 6V6
 * voltages). Fender drawings have no reference designators; ours are assigned in signal order, and
 * tube refs follow the drawing (V1A/V1B, V2, V3, V4).
 * Layout positions are page inches off the layout page rendered at 100 dpi.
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

const parts: Part[] = [
  /* ---- Inputs ---- */
  p("jacksw", "J2", 70, 220, 0, { ref: "J2", value: "Input 2", role: "Input 2. With nothing plugged in, its switch contact joins it to input 1's tip node." }),
  p("jacksw", "J1", 70, 320, 0, { ref: "J1", value: "Input 1", role: "Input 1. Its switch contact grounds the input when nothing is plugged in." }),
  gnd("G1", 100, 260),
  gnd("G2", 100, 360),
  gnd("G3", 115, 450),
  p("resistor", "R1", 200, 220, 0, { ref: "R1", value: "68K", rating: "1/2W", role: "Input 2 mixing resistor." }),
  p("resistor", "R2", 200, 320, 0, { ref: "R2", value: "68K", rating: "1/2W", role: "Input 1 mixing resistor." }),
  jn("JT1", 130, 320),
  p("resistor", "R3", 130, 380, 90, { ref: "R3", value: "1M", rating: "1/2W", role: "Input grid-leak to ground." }),
  gnd("G4", 130, 430),
  jn("JG1", 260, 270),

  /* ---- V1a + tone stack ---- */
  p("triode", "V1a", 330, 270, 0, { ref: "V1a", value: "12AX7A", role: "First gain stage (V1A on the drawing).", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+255V", K: "+1.9V" } }),
  jn("JK1", 330, 330),
  p("resistor", "R4", 330, 380, 90, { ref: "R4", value: "1500", rating: "1/2W", role: "V1a cathode resistor." }),
  p("ecap", "C1", 250, 380, 90, { ref: "C1", value: "25µF", rating: "25V", role: "V1a cathode bypass." }),
  gnd("G5", 330, 430),
  gnd("G6", 250, 430),
  p("resistor", "R5", 330, 160, 90, { ref: "R5", value: "100K", rating: "1/2W", role: "V1a plate load." }),
  nl("NB3a", 330, 110, 270, "B+3", "+385V"),
  jn("JT", 400, 230),
  p("capacitor", "C2", 470, 230, 0, { ref: "C2", value: "250pF", role: "Treble cap." }),
  p("pot", "VR1", 530, 290, 90, { ref: "VR1", value: "250K-J", role: "Treble control." }),
  p("resistor", "R6", 400, 290, 90, { ref: "R6", value: "100K", rating: "1/2W", role: "Tone-stack slope resistor." }),
  jn("JX", 400, 350),
  p("capacitor", "C3", 470, 350, 0, { ref: "C3", value: ".1µF", role: "Bass cap." }),
  jn("JBt", 530, 350),
  p("pot", "VR2", 530, 410, 90, { ref: "VR2", value: "250K-J", role: "Bass control; its wiper is tied to its lower end." }),
  jn("JBb", 530, 470),
  p("capacitor", "C4", 470, 470, 0, { ref: "C4", value: ".047µF", role: "Mid cap." }),
  p("resistor", "R7", 530, 520, 90, { ref: "R7", value: "15K", rating: "1/2W", role: "Fixed mid resistor (no mid control on the Champ)." }),
  gnd("G7", 530, 570),
  p("pot", "VR3", 620, 320, 90, { ref: "VR3", value: "1M-J", role: "Volume control." }),
  gnd("G8", 620, 370),

  /* ---- V1b ---- */
  p("triode", "V1b", 720, 320, 0, { ref: "V1b", value: "12AX7A", role: "Second gain stage. The vibrato (intensity control) is fed to its cathode; the negative feedback enters at the bottom of its cathode resistor.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+260V", K: "+1.7V" } }),
  jn("JK2", 720, 380),
  nl("NT2", 770, 380, 0, "VIB"),
  p("resistor", "R8", 720, 430, 90, { ref: "R8", value: "1500", rating: "1/2W", role: "V1b cathode resistor." }),
  p("ecap", "C5", 640, 430, 90, { ref: "C5", value: "10µF", rating: "25V", role: "V1b cathode bypass. Printed as \"25\" and \"10\" beside the symbol: read as 10µF 25V." }),
  jn("JK3", 720, 490),
  p("resistor", "R9", 720, 530, 90, { ref: "R9", value: "47", rating: "1/2W", role: "Feedback shunt resistor: the feedback voltage develops across it." }),
  gnd("G9", 720, 580),
  p("resistor", "R10", 790, 490, 0, { ref: "R10", value: "2700", rating: "1/2W", role: "Negative feedback resistor from the speaker output." }),
  nl("NFB1", 850, 490, 0, "FB"),
  p("resistor", "R11", 720, 210, 90, { ref: "R11", value: "100K", rating: "1/2W", role: "V1b plate load." }),
  nl("NB3b", 720, 150, 270, "B+3", "+385V"),
  p("capacitor", "C6", 770, 280, 0, { ref: "C6", value: ".022µF", role: "Coupling cap to the 6V6 grid." }),
  jn("JG2", 810, 280),
  jn("JG3", 870, 280),
  p("capacitor", "C12", 870, 330, 90, { ref: "C12", value: "330pF", role: "Grid-to-cathode cap on the 6V6." }),
  p("resistor", "R12", 810, 330, 90, { ref: "R12", value: "220K", rating: "1/2W", role: "6V6 grid-leak resistor." }),
  gnd("G10", 810, 380),

  /* ---- Power stage ---- */
  p("pentode", "V2", 930, 280, 0, { ref: "V3", value: "6V6GT", role: "Single-ended class-A power tube, cathode biased.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+342V", G2: "+340V", K: "+24V" } }),
  jn("JK4", 930, 360),
  nl("NB2a", 1010, 270, 0, "B+2", "+410V"),
  p("resistor", "R13", 930, 400, 90, { ref: "R13", value: "470", rating: "2W", role: "6V6 cathode (bias) resistor." }),
  p("ecap", "C7", 990, 400, 90, { ref: "C7", value: "25µF", rating: "25V", role: "6V6 cathode bypass." }),
  gnd("G11", 930, 450),
  gnd("G12", 990, 450),
  p("ot", "OT", 1080, 180, 0, { ref: "TR2", value: "022905 (125A35A)", rating: "single-ended", role: "Output transformer TR2, Fender 022905 / 125A35A. Blue lead to the 6V6 plate, red to B+1, yellow (hot) and black on the secondary." }),
  nl("NB1a", 1000, 200, 180, "B+1", "+420V"),
  jn("JS1", 1150, 160),
  jn("JS2", 1150, 200),
  gnd("G13", 1150, 220),
  nl("NFB2", 1150, 120, 270, "FB"),
  p("speaker", "SPK", 1230, 180, 0, { ref: "SPK", value: "3.2 ohms", role: "Speaker (3.2Ω per the drawing) via the speaker jack." }),

  /* ---- Mains ---- */
  p("block", "AC", 60, 780, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  p("switch", "SW1", 190, 740, 0, { ref: "SW1", value: "AC switch", role: "Power switch." }),
  p("fuse", "F1", 190, 820, 0, { ref: "F1", value: "1A SLO BLO", role: "Mains fuse, 1A slow-blow." }),
  jn("JDC", 260, 820),
  p("capacitor", "C8", 260, 870, 90, { ref: "C8", value: ".047µF", rating: "600V", role: "Line-to-chassis \"death cap\" (UL; the drawing says it is not used for export). Leave it out of a modern build with a grounded cord." }),
  gnd("G14", 260, 920),

  /* ---- Power transformer & rectifier ---- */
  p("xfmr", "PT", 380, 820, 0, {
    ref: "TR1",
    value: "022772 (125P1B)",
    role: "Power transformer TR1, Fender 022772 / 125P1B, or 010020 with a 117/234V primary (alternate connections drawn for export). 365V AC each side of the red/yellow center tap; 5V yellow; 6.3V green with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "117V" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "365V-0-365V" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  p("rectifier", "V3", 560, 690, 0, { ref: "V4", value: "5Y3GT", role: "Full-wave rectifier; B+ is taken from the filament (pin 8).", pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  gnd("G15", 450, 770),
  gnd("G16", 450, 870),
  p("lamp", "PL1", 480, 940, 90, { ref: "PL1", value: "Pilot light", role: "Pilot light on the 6.3V heater line." }),
  gnd("G17", 480, 990),

  /* ---- Filter string ---- */
  jn("JB1", 730, 780),
  nl("NB1b", 730, 750, 270, "B+1", "+420V"),
  p("ecap", "C9", 730, 830, 90, { ref: "C9", value: "40µF", rating: "450V", role: "First filter cap (B+1: OT primary, red lead)." }),
  gnd("G18", 730, 880),
  p("resistor", "R14", 790, 780, 0, { ref: "R14", value: "1K", rating: "1W", role: "Dropping resistor to the screen supply (B+2)." }),
  jn("JB2", 850, 780),
  nl("NB2b", 850, 750, 270, "B+2", "+410V"),
  p("ecap", "C10", 850, 830, 90, { ref: "C10", value: "20µF", rating: "450V", role: "Screen supply filter cap (B+2)." }),
  gnd("G19", 850, 880),
  p("resistor", "R15", 910, 780, 0, { ref: "R15", value: "10K", rating: "1W", role: "Dropping resistor to the preamp supply (B+3)." }),
  jn("JB3", 970, 780),
  nl("NB3c", 970, 750, 270, "B+3", "+385V"),
  p("ecap", "C11", 970, 830, 90, { ref: "C11", value: "20µF", rating: "450V", role: "Preamp supply filter cap (B+3)." }),
  gnd("G20", 970, 880),

  /* ---- Vibrato oscillator (V3) ---- */
  p("jack", "J4", 70, 1080, 0, { ref: "J4", value: "Vibrato pedal", role: "Vibrato footswitch jack: the pedal shorts tip to sleeve, grounding the oscillator's feedback node and stopping the vibrato." }),
  gnd("G21", 100, 1130),
  p("block", "FS", 70, 1200, 0, { ref: "FS", value: "Vibrato pedal", role: "On/off footswitch (shown dashed on the drawing): closes to stop the vibrato.", blockPins: [{ name: "t", side: "R", label: "tip" }, { name: "s", side: "R", label: "sleeve" }] }),
  jn("N1", 180, 1080),
  p("resistor", "R16", 180, 1180, 90, { ref: "R16", value: "1M", rating: "1/2W", role: "Oscillator phase-shift resistor to V3a's cathode." }),
  jn("NA", 260, 1080),
  p("capacitor", "C13", 260, 1150, 90, { ref: "C13", value: ".01µF", role: "Phase-shift cap to V3a's grid." }),
  jn("N2", 260, 1230),
  p("resistor", "R17", 260, 1280, 90, { ref: "R17", value: "1M", rating: "1/2W", role: "V3a grid resistor." }),
  gnd("G22", 260, 1330),
  p("capacitor", "C15", 330, 1080, 0, { ref: "C15", value: ".01µF", role: "Phase-shift cap." }),
  jn("N3", 460, 1080),
  p("triode", "V3a", 360, 1230, 0, { ref: "V2a", value: "12AX7A", role: "Vibrato oscillator (V2 on the drawing).", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+210V", K: "+2V" } }),
  jn("JK5", 360, 1300),
  p("resistor", "R18", 360, 1350, 90, { ref: "R18", value: "4700", rating: "1/2W", role: "V3a cathode resistor." }),
  p("ecap", "C14", 310, 1350, 90, { ref: "C14", value: "25µF", rating: "25V", role: "V3a cathode bypass." }),
  gnd("G23", 360, 1400),
  gnd("G24", 310, 1400),
  p("capacitor", "C16", 460, 1140, 90, { ref: "C16", value: ".022µF", role: "Phase-shift cap from V3a's plate (printed .022 on the drawing)." }),
  jn("NP", 460, 1190),
  p("pot", "VR4", 550, 1080, 0, { ref: "VR4", value: "3M-RA", role: "Speed control (wired as a variable resistor)." }),
  p("resistor", "R19", 640, 1080, 0, { ref: "R19", value: "100K", rating: "1/2W", role: "Speed range resistor." }),
  gnd("G25", 700, 1100),
  p("resistor", "R20", 460, 1250, 90, { ref: "R20", value: "470K", rating: "1/2W", role: "V3a plate load." }),
  nl("NB2c", 460, 1310, 90, "B+2", "+410V"),
  p("triode", "V3b", 580, 1230, 0, { ref: "V2b", value: "12AX7A", role: "Cathode follower driving the intensity control.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+410V", K: "+215V" } }),
  nl("NB2d", 580, 1160, 270, "B+2", "+410V"),
  p("resistor", "R21", 580, 1310, 90, { ref: "R21", value: "68K", rating: "1/2W", role: "Cathode-follower output resistor to the intensity wiper." }),
  p("pot", "VR5", 700, 1370, 0, { ref: "VR5", value: "25K-RA", role: "Intensity control: one end grounded, the other to V1B's cathode." }),
  gnd("G26", 760, 1400),
  nl("NT1", 640, 1400, 180, "VIB"),
];

wn = 0;
const wires: Wire[] = [
  // inputs
  w("J2.T", "R1.1"),
  w("J2.S", "G1.g"),
  w("J2.SW", "JT1.j"),
  w("J1.T", "JT1.j"),
  w("JT1.j", "R2.1"),
  w("JT1.j", "R3.1"),
  w("R3.2", "G4.g"),
  w("J1.SW", "G3.g", { via: [[115, 300]] }),
  w("J1.S", "G2.g"),
  w("R1.2", "JG1.j"),
  w("R2.2", "JG1.j"),
  w("JG1.j", "V1a.G"),
  // V1a
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R4.1"),
  w("JK1.j", "C1.+", { via: [[250, 330]] }),
  w("R4.2", "G5.g"),
  w("C1.-", "G6.g"),
  w("V1a.P", "R5.2"),
  w("R5.1", "NB3a.n"),
  // tone stack
  w("V1a.P", "JT.j"),
  w("JT.j", "C2.1"),
  w("C2.2", "VR1.cw", { route: "hv" }),
  w("JT.j", "R6.1"),
  w("R6.2", "JX.j"),
  w("JX.j", "C3.1"),
  w("C3.2", "JBt.j"),
  w("VR1.ccw", "JBt.j"),
  w("JBt.j", "VR2.cw"),
  w("VR2.ccw", "JBb.j"),
  w("VR2.w", "JBb.j", { via: [[560, 410], [560, 470]] }),
  w("JX.j", "C4.1", { via: [[400, 470]] }),
  w("C4.2", "JBb.j"),
  w("JBb.j", "R7.1"),
  w("R7.2", "G7.g"),
  w("VR1.w", "VR3.cw", { route: "hv" }),
  w("VR3.ccw", "G8.g"),
  w("VR3.w", "V1b.G"),
  // V1b
  w("V1b.K", "JK2.j"),
  w("JK2.j", "R8.1"),
  w("JK2.j", "NT2.n"),
  w("JK2.j", "C5.+", { via: [[640, 380]] }),
  w("R8.2", "JK3.j"),
  w("C5.-", "JK3.j", { via: [[640, 490]] }),
  w("JK3.j", "R9.1"),
  w("R9.2", "G9.g"),
  w("JK3.j", "R10.1"),
  w("R10.2", "NFB1.n"),
  w("V1b.P", "R11.2"),
  w("R11.1", "NB3b.n"),
  w("V1b.P", "C6.1", { route: "hv" }),
  w("C6.2", "JG2.j"),
  w("JG2.j", "R12.1"),
  w("R12.2", "G10.g"),
  w("JG2.j", "JG3.j"),
  w("JG3.j", "V2.G1"),
  w("JG3.j", "C12.1"),
  w("C12.2", "JK4.j"),
  // power stage
  w("V2.G2", "NB2a.n"),
  w("V2.K", "JK4.j"),
  w("JK4.j", "R13.1"),
  w("R13.1", "C7.+"),
  w("R13.2", "G11.g"),
  w("C7.-", "G12.g"),
  w("V2.P", "OT.P", { route: "vh" }),
  w("OT.BP", "NB1a.n"),
  w("OT.S1", "JS1.j"),
  w("JS1.j", "SPK.+"),
  w("JS1.j", "NFB2.n"),
  w("OT.S2", "JS2.j"),
  w("JS2.j", "SPK.-"),
  w("JS2.j", "G13.g"),
  // mains
  w("AC.L", "SW1.1"),
  w("AC.N", "F1.1"),
  w("SW1.2", "PT.P1"),
  w("F1.2", "JDC.j"),
  w("JDC.j", "PT.P2", { route: "vh" }),
  w("JDC.j", "C8.1"),
  w("C8.2", "G14.g"),
  // rectifier
  w("PT.HV1", "V3.P1", { via: [[480, 750], [480, 630], [540, 630]] }),
  w("PT.HV2", "V3.P2", { via: [[500, 790], [500, 620], [580, 620]] }),
  w("PT.HVCT", "G15.g"),
  w("PT.F1", "V3.F1", { via: [[520, 820], [520, 750], [550, 750]] }),
  w("PT.F2", "V3.F2", { via: [[600, 840], [600, 750], [570, 750]] }),
  w("V3.F2", "JB1.j", { route: "vh" }),
  // heaters
  w("PT.H1", "G16.g"),
  w("PT.H2", "PL1.1", { via: [[480, 890]] }),
  w("PL1.2", "G17.g"),
  // filter string
  w("JB1.j", "NB1b.n"),
  w("JB1.j", "C9.+"),
  w("C9.-", "G18.g"),
  w("JB1.j", "R14.1"),
  w("R14.2", "JB2.j"),
  w("JB2.j", "NB2b.n"),
  w("JB2.j", "C10.+"),
  w("C10.-", "G19.g"),
  w("JB2.j", "R15.1"),
  w("R15.2", "JB3.j"),
  w("JB3.j", "NB3c.n"),
  w("JB3.j", "C11.+"),
  w("C11.-", "G20.g"),
  // vibrato
  w("J4.T", "N1.j"),
  w("J4.S", "G21.g"),
  w("FS.t", "J4.T", { via: [[120, 1190], [120, 1080]] }),
  w("FS.s", "G21.g", { via: [[110, 1210], [110, 1130]] }),
  w("N1.j", "NA.j"),
  w("N1.j", "R16.1"),
  w("R16.2", "JK5.j", { via: [[180, 1300]] }),
  w("NA.j", "C13.1"),
  w("C13.2", "N2.j"),
  w("N2.j", "R17.1"),
  w("R17.2", "G22.g"),
  w("N2.j", "V3a.G", { via: [[300, 1230]] }),
  w("NA.j", "C15.1"),
  w("C15.2", "N3.j"),
  w("N3.j", "C16.1"),
  w("C16.2", "NP.j"),
  w("N3.j", "VR4.cw"),
  w("VR4.w", "VR4.ccw", { via: [[550, 1050], [590, 1050], [590, 1080]] }),
  w("VR4.ccw", "R19.1"),
  w("R19.2", "G25.g", { via: [[700, 1080]] }),
  w("V3a.K", "JK5.j"),
  w("JK5.j", "R18.1"),
  w("JK5.j", "C14.+", { via: [[310, 1300]] }),
  w("R18.2", "G23.g"),
  w("C14.-", "G24.g"),
  w("V3a.P", "NP.j"),
  w("NP.j", "R20.1"),
  w("R20.2", "NB2c.n"),
  w("NP.j", "V3b.G", { via: [[500, 1190], [500, 1230]] }),
  w("V3b.P", "NB2d.n"),
  w("V3b.K", "R21.1"),
  w("R21.2", "VR5.w", { via: [[580, 1350]] }),
  w("VR5.ccw", "G26.g", { via: [[760, 1370]] }),
  w("VR5.cw", "NT1.n", { via: [[670, 1400]] }),
];

const schematic: Schematic = {
  title: "Fender Bronco AB764",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 620, y: 940, width: 480, text: "6.3V winding (green): one side grounded, the other to all heaters and the pilot light. V1 and V2 (12AX7A): pins 4+5 to one side, pin 9 to the other. V3 (6V6GT): pins 2 and 7. VIB labels join the intensity control to V1b's cathode." },
    { id: "a2", x: 40, y: 40, width: 760, text: "Fender notes: voltages read to ground with an electronic voltmeter, values ±20%. All resistors 1/2W ±10% unless specified. All capacitors at least 600V unless specified. Our part refs; tube refs follow the drawing (V1A/V1B, V2, V3, V4)." },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });

/** Main eyelet board: eyelets measured off the drawing (page inches). */
const MB = {
  // top row (y ≈ 5.52)
  tA: [9.63, 5.52], // [A] marker: +385V jumper to the 10K
  t385: [9.99, 5.52], // +385V: top of the 10K-1W
  tK6: [10.64, 5.52], // ground: 470 / 25µF (6V6 cathode)
  t68: [11.5, 5.52], // 68K top, to the intensity wiper
  tN2: [12.03, 5.52], // V3a grid node: .01 and 1M
  g2: [12.88, 5.52], // ground: 4700 / 25µF, 47, 1M
  t1: [13.87, 5.52], // bottom of V1b's 1500 / 10µF network (to the 2700 and 47)
  g3: [14.38, 5.52], // ground: 220K
  tJBb: [15.49, 5.52], // bass pot low end: .047, 15K
  tJBt: [16.0, 5.52], // bass pot top: .1
  g4: [16.86, 5.52], // ground: V1a 1500 / 25µF
  // middle
  m410: [9.99, 6.25], // +410V: junction of the 10K-1W and 1K-1W
  mNA: [12.03, 6.08], // vibrato pedal node: .01, .01, 1M
  mN3: [12.03, 6.58], // phase-shift node: .01, .022, speed pot
  j3: [13.37, 6.25], // junction of the 47 and 2700
  j6: [14.38, 6.25], // 6V6 grid: 220K, .022
  mB3: [14.75, 6.39], // +385V feed for the two 100K plate loads ([A])
  mC2: [15.125, 6.49], // 250pF, to the treble pot
  // bottom row (y ≈ 7.15)
  bL: [9.64, 7.15], // +420V (jumpered to the 1K)
  b420: [9.99, 7.15], // +420V: bottom of the 1K-1W
  bK6: [10.64, 7.15], // +24V 6V6 cathode
  b68: [11.5, 7.15], // V3b cathode (+215V): 68K
  bNP: [12.03, 7.15], // +210V V3a plate
  b2: [12.89, 7.15], // +2V V3a cathode
  bFB: [13.4, 7.15], // 2700 feedback, to the speaker jack
  b1: [13.89, 7.15], // +1.7V V1b cathode
  b6: [14.38, 7.15], // +260V V1b plate
  bP1: [15.15, 7.15], // +255V V1a plate
  bJX: [16.03, 7.15], // tone-stack node: 100K, .1, .047
  bK1: [16.88, 7.15], // +1.9V V1a cathode
} as Record<string, [number, number]>;

const layout: Layout = {
  title: "Fender Bronco AB764 layout",
  source: { kind: "manufacturer", maker: "Fender", reference: "Fender \"Bronco Amp\" AB764 Layout, 1-FD (Amps1/Fender/Misc/Bronco.pdf, page 2)" },
  notToScale: true,
  chassis: {
    x: 2.58,
    y: 1.82,
    w: 15.17,
    h: 9.6,
    rearLabel: "Controls & jacks (top of drawing)",
    frontLabel: "Tube sockets (bottom of drawing)",
    // Fender draws the chassis flattened: control panel on top, the pan with the eyelet board, then the tube panel.
    folds: [{ y: 3.62 }, { y: 9.65 }],
    panels: [
      { x: 6.0, y: 3.4, label: "Control panel" },
      { x: 2.8, y: 4.0, label: "Chassis pan" },
      { x: 9.5, y: 10.15, label: "Tube panel" },
    ],
  },
  boards: [{ id: "MB", kind: "eyelet", label: "Eyelet board", rect: [9.37, 5.27, 7.9, 2.13], terminals: MB }],
  fixtures: [
    // sockets, bottom view; rotation matches the drawing
    { id: "SV4", kind: "octal", label: "5Y3GT (V4)", x: 7.52, y: 8.4, rot: 133, part: "V3", pinMap: { "2": "V3.F1", "4": "V3.P1", "6": "V3.P2", "8": "V3.F2" } },
    { id: "SV3", kind: "octal", label: "6V6GTA (V3)", x: 10.5, y: 8.37, rot: 136, part: "V2", pinMap: { "3": "V2.P", "4": "V2.G2", "5": "V2.G1", "8": "V2.K" } },
    { id: "SV2", kind: "noval", label: "12AX7A (V2, vibrato)", x: 13.28, y: 8.36, rot: 54, part: "V3a", pinMap: { "1": "V3a.P", "2": "V3a.G", "3": "V3a.K", "6": "V3b.P", "7": "V3b.G", "8": "V3b.K" } },
    { id: "SV1", kind: "noval", label: "12AX7A (V1)", x: 15.5, y: 8.4, rot: 57, part: "V1a", pinMap: { "1": "V1a.P", "2": "V1a.G", "3": "V1a.K", "6": "V1b.P", "7": "V1b.G", "8": "V1b.K" } },
    // power transformer drawn as a circle with its leads radiating out
    {
      id: "PT",
      kind: "transformer",
      label: "TR1 (PT)",
      shape: "circle",
      x: 5.09,
      y: 6.42,
      w: 0.42,
      part: "PT",
      leads: [
        { name: "blkS", color: "black", label: "black (primary, to switch)", at: [0.02, -0.22] },
        { name: "grnP", color: "green", label: "green (6.3V, to pilot light)", at: [-0.1, -0.2] },
        { name: "redyel", color: "redyellow", label: "red/yellow (HV center tap)", at: [0.2, -0.12] },
        { name: "grn1", color: "green", label: "green (6.3V, grounded side)", at: [0.22, -0.04] },
        { name: "red6", color: "red", label: "red (365V AC)", at: [0.2, 0.1] },
        { name: "yel8", color: "yellow", label: "yellow (5V)", at: [0.12, 0.21] },
        { name: "red4", color: "red", label: "red (365V AC)", at: [0.02, 0.22] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [-0.08, 0.21] },
        { name: "blkF", color: "black", label: "black (primary, to fuse)", at: [-0.2, 0.1] },
      ],
      pinMap: { blkS: "PT.P1", blkF: "PT.P2", grnP: "PT.H2", grn1: "PT.H1", redyel: "PT.HVCT", red4: "PT.HV1", red6: "PT.HV2", yel2: "PT.F1", yel8: "PT.F2" },
    },
    // filter can: 20 / 20 / 40µF sections
    { id: "CAN", kind: "generic", label: "Filter can 20-20-40µF/450V", shape: "circle", x: 8.4, y: 6.36, w: 1.1, terminals: { b3: [-0.3, -0.4], b2: [0.08, -0.02], b1: [-0.3, 0.36] }, pinMap: {} },
    // output transformer leads come in through one grommet
    { id: "OTg", kind: "generic", label: "TR2 (OT) leads", shape: "circle", x: 9.03, y: 7.74, w: 0.5, part: "OT", terminals: { red: [0.18, 0.0], blue: [0.12, 0.1], yellow: [0.0, 0.2], black: [-0.2, 0.05] }, pinMap: { red: "OT.BP", blue: "OT.P", yellow: "OT.S1", black: "OT.S2" } },
    { id: "SJ", kind: "jack", label: "Speaker jack (SPKR)", x: 9.0, y: 8.86, part: "SPK", pinMap: { tip: "SPK.+", sleeve: "SPK.-" } },
    { id: "FSw", kind: "generic", label: "Vibrato footswitch (external)", shape: "rect", x: 12.55, y: 9.0, w: 0.5, h: 0.3, part: "FS", terminals: { t: [-0.15, -0.08], s: [-0.15, 0.08] }, pinMap: { t: "FS.t", s: "FS.s" } },
    { id: "J4", kind: "jack", label: "Vibrato pedal jack", x: 11.9, y: 8.85, part: "J4", pinMap: { tip: "J4.T", sleeve: "J4.S" } },
    // power: switch, fuse, pilot light, cord
    { id: "SW", kind: "generic", label: "AC switch", shape: "rect", x: 4.78, y: 2.71, w: 0.47, h: 0.72, part: "SW1", terminals: { a: [-0.12, -0.2], b: [0.13, 0.23] }, pinMap: { a: "SW1.1", b: "SW1.2" } },
    { id: "FU", kind: "generic", label: "1 AMP SLO-BLO fuse", shape: "circle", x: 5.29, y: 8.86, w: 0.55, part: "F1", terminals: { bot: [0.0, 0.02], top: [0.01, -0.38] }, pinMap: { bot: "F1.1", top: "F1.2" } },
    { id: "PL", kind: "generic", label: "Pilot light", shape: "circle", x: 3.56, y: 2.71, w: 0.8, part: "PL1", terminals: { a: [0.31, 0.22], b: [0.0, 0.42] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "ACL", kind: "generic", label: "AC cord (117V 60Hz)", shape: "circle", x: 3.84, y: 8.91, w: 0.45, part: "AC", terminals: { a: [0.05, 0.0], b: [0.12, 0.05] }, pinMap: { a: "AC.N", b: "AC.L" }, note: "2-prong cord: either side may be either prong." },
    // pots, lugs measured off the drawing (left, top, right)
    { id: "INT", kind: "generic", label: "Intensity 25K-RA", shape: "circle", x: 9.57, y: 2.63, w: 0.9, part: "VR5", terminals: { a: [-0.35, -0.29], w: [0.02, -0.45], c: [0.39, -0.29] }, pinMap: { a: "VR5.ccw", w: "VR5.w", c: "VR5.cw" } },
    { id: "SPD", kind: "generic", label: "Speed 3.0M-RA", shape: "circle", x: 10.85, y: 2.63, w: 0.9, part: "VR4", terminals: { a: [-0.32, -0.36], w: [0.0, -0.48], c: [0.34, -0.35] }, pinMap: { a: "VR4.ccw", w: "VR4.w", c: "VR4.cw" } },
    { id: "BASS", kind: "generic", label: "Bass 250K-J", shape: "circle", x: 12.12, y: 2.6, w: 0.9, part: "VR2", terminals: { a: [-0.34, -0.33], w: [-0.02, -0.45], c: [0.28, -0.32] }, pinMap: { a: "VR2.ccw", w: "VR2.w", c: "VR2.cw" } },
    { id: "TREB", kind: "generic", label: "Treble 250K-J", shape: "circle", x: 13.35, y: 2.62, w: 0.9, part: "VR1", terminals: { a: [-0.33, -0.35], w: [0.0, -0.47], c: [0.33, -0.34] }, pinMap: { a: "VR1.ccw", w: "VR1.w", c: "VR1.cw" } },
    { id: "VOL", kind: "generic", label: "Volume 1M-J", shape: "circle", x: 14.59, y: 2.63, w: 0.9, part: "VR3", terminals: { a: [-0.37, -0.32], w: [0.0, -0.48], c: [0.36, -0.32] }, pinMap: { a: "VR3.ccw", w: "VR3.w", c: "VR3.cw" } },
    // input jacks
    { id: "J2", kind: "jacksw", label: "Input 2", x: 15.92, y: 2.6, rot: 0, part: "J2", pinMap: { tip: "J2.T", sleeve: "J2.S", sw: "J2.SW" } },
    { id: "J1", kind: "jacksw", label: "Input 1", x: 16.81, y: 2.63, rot: 0, part: "J1", pinMap: { tip: "J1.T", sleeve: "J1.S", sw: "J1.SW" } },
    { id: "jJG", kind: "joint", label: "", x: 16.43, y: 3.72, pinMap: {} },
    // ground points
    { id: "GA1", kind: "groundlug", label: "Ground (board)", x: 10.64, y: 5.05, pinMap: {} },
    { id: "GA2", kind: "groundlug", label: "Ground (board)", x: 12.88, y: 5.05, pinMap: {} },
    { id: "GA3", kind: "groundlug", label: "Ground (board)", x: 14.38, y: 5.05, pinMap: {} },
    { id: "GA4", kind: "groundlug", label: "Ground (board)", x: 16.86, y: 5.05, pinMap: {} },
    { id: "GPT", kind: "groundlug", label: "Ground (PT center tap, heater)", x: 6.78, y: 5.66, pinMap: {} },
    { id: "GPL", kind: "groundlug", label: "Ground (pilot)", x: 3.56, y: 3.35, pinMap: {} },
    { id: "GC", kind: "groundlug", label: "Ground (.047 cap)", x: 4.65, y: 8.43, pinMap: {} },
    { id: "GCAN", kind: "groundlug", label: "Ground (filter can)", x: 7.6, y: 6.36, pinMap: {} },
    { id: "GOT", kind: "groundlug", label: "Ground (OT black lead)", x: 8.68, y: 8.35, pinMap: {} },
    { id: "GSJ", kind: "groundlug", label: "Ground (speaker jack)", x: 9.4, y: 9.15, pinMap: {} },
    { id: "GV3", kind: "groundlug", label: "Ground (6V6 pin 7)", x: 11.25, y: 7.97, pinMap: {} },
    { id: "GV2", kind: "groundlug", label: "Ground (12AX7 pin 9)", x: 13.33, y: 7.7, pinMap: {} },
    { id: "GV1", kind: "groundlug", label: "Ground (12AX7 pin 9)", x: 15.5, y: 7.65, pinMap: {} },
    { id: "GJ4", kind: "groundlug", label: "Ground (pedal jack)", x: 11.55, y: 9.2, pinMap: {} },
    { id: "GINT", kind: "groundlug", label: "Ground (intensity)", x: 9.35, y: 2.6, pinMap: {} },
    { id: "GSPD", kind: "groundlug", label: "Ground (speed 100K)", x: 10.55, y: 2.95, pinMap: {} },
    { id: "GBS", kind: "groundlug", label: "Ground (bass 15K)", x: 11.83, y: 2.92, pinMap: {} },
    { id: "GVOL", kind: "groundlug", label: "Ground (volume)", x: 14.1, y: 2.6, pinMap: {} },
    { id: "GIN", kind: "groundlug", label: "Ground (inputs)", x: 17.2, y: 3.15, pinMap: {} },
  ],
  placements: [
    // filter can sections and dropping resistors
    { part: "C9", leads: { "+": "CAN.b1", "-": "GCAN.g" } },
    { part: "C10", leads: { "+": "CAN.b2", "-": "GCAN.g" } },
    { part: "C11", leads: { "+": "CAN.b3", "-": "GCAN.g" } },
    { part: "R15", leads: { "1": "MB.m410", "2": "MB.t385" } },
    { part: "R14", leads: { "1": "MB.b420", "2": "MB.m410" } },
    // 6V6 cathode, grid and cap on the socket
    { part: "R13", leads: { "1": "MB.bK6", "2": "MB.tK6" } },
    { part: "C7", leads: { "+": "MB.bK6", "-": "MB.tK6" } },
    { part: "C12", leads: { "1": "SV3.5", "2": "SV3.8" } },
    { part: "R12", leads: { "1": "MB.j6", "2": "MB.g3" } },
    { part: "C6", leads: { "1": "MB.b6", "2": "MB.j6" } },
    // vibrato oscillator and cathode follower
    { part: "R21", leads: { "1": "MB.b68", "2": "MB.t68" } },
    { part: "C13", leads: { "1": "MB.mNA", "2": "MB.tN2" } },
    { part: "R17", leads: { "1": "MB.tN2", "2": "MB.g2" } },
    { part: "C15", leads: { "1": "MB.mNA", "2": "MB.mN3" } },
    { part: "C16", leads: { "1": "MB.mN3", "2": "MB.bNP" } },
    { part: "R16", leads: { "1": "MB.mNA", "2": "MB.b2" } },
    { part: "R18", leads: { "1": "MB.b2", "2": "MB.g2" } },
    { part: "C14", leads: { "+": "MB.b2", "-": "MB.g2" } },
    { part: "R20", leads: { "1": "SV2.1", "2": "SV2.6" } },
    // V1b cathode, feedback
    { part: "R9", leads: { "1": "MB.j3", "2": "MB.g2" } },
    { part: "R10", leads: { "1": "MB.j3", "2": "MB.bFB" } },
    { part: "R8", leads: { "1": "MB.b1", "2": "MB.t1" } },
    { part: "C5", leads: { "+": "MB.b1", "-": "MB.t1" } },
    // plate loads and tone stack
    { part: "R11", leads: { "1": "MB.mB3", "2": "MB.b6" } },
    { part: "R5", leads: { "1": "MB.mB3", "2": "MB.bP1" } },
    { part: "R6", leads: { "1": "MB.bP1", "2": "MB.bJX" } },
    { part: "C2", leads: { "1": "MB.bP1", "2": "MB.mC2" } },
    { part: "C3", leads: { "1": "MB.bJX", "2": "MB.tJBt" } },
    { part: "C4", leads: { "1": "MB.bJX", "2": "MB.tJBb" } },
    { part: "R4", leads: { "1": "MB.bK1", "2": "MB.g4" } },
    { part: "C1", leads: { "+": "MB.bK1", "-": "MB.g4" } },
    // on the controls and chassis
    { part: "R7", leads: { "1": "BASS.a", "2": "GBS.g" } },
    { part: "R19", leads: { "1": "SPD.a", "2": "GSPD.g" } },
    { part: "R1", leads: { "1": "J2.tip", "2": "jJG.j" } },
    { part: "R2", leads: { "1": "J1.tip", "2": "jJG.j" } },
    { part: "R3", leads: { "1": "J1.tip", "2": "GIN.g" } },
    { part: "C8", leads: { "1": "FU.top", "2": "GC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "FU.bot", "black"),
    lw("FU.top", "PT.blkF", "black", { via: [[5.35, 7.6]] }),
    lw("ACL.b", "SW.a", "black", { via: [[4.6, 6.0]] }),
    lw("SW.b", "PT.blkS", "black", { via: [[5.0, 4.8]] }),
    // heaters: PT → pilot light → heater bus to all sockets; the other side grounded
    lw("PT.grn1", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PT.grnP", "PL.a", "green", { via: [[4.3, 4.6]] }),
    lw("PL.b", "GPL.g", "bare"),
    lw("PL.a", "SV3.2", "green", { via: [[3.7, 4.0], [3.1, 9.4], [10.2, 9.5]], note: "\"To all 6.3V heaters\": the heater bus is not drawn; routed to each socket's heater pins." }),
    lw("SV3.2", "SV2.4", "green", { via: [[11.8, 9.5], [13.0, 9.3]] }),
    lw("SV2.4", "SV2.5", "bare"),
    lw("SV2.5", "SV1.4", "green", { via: [[14.3, 9.4]] }),
    lw("SV1.4", "SV1.5", "bare"),
    lw("SV3.7", "GV3.g", "bare"),
    lw("SV2.9", "GV2.g", "bare"),
    lw("SV1.9", "GV1.g", "bare"),
    // rectifier
    lw("PT.red4", "SV4.4", "red"),
    lw("PT.red6", "SV4.6", "red"),
    lw("PT.yel2", "SV4.2", "yellow", { via: [[6.4, 8.6], [6.9, 9.15]] }),
    lw("PT.yel8", "SV4.8", "yellow"),
    lw("SV4.8", "MB.bL", "red", { via: [[8.4, 8.6], [9.3, 7.4]], note: "B+ (+420V) from the 5Y3 filament (pin 8)." }),
    lw("MB.bL", "MB.b420", "bare"),
    // filter can to the board
    lw("CAN.b3", "MB.t385", "red", { via: [[9.4, 5.9]] }),
    lw("CAN.b2", "MB.m410", "red", { via: [[9.5, 6.3]] }),
    lw("CAN.b1", "MB.b420", "red", { via: [[9.5, 6.9]] }),
    lw("MB.tA", "MB.t385", "bare"),
    lw("MB.tA", "MB.mB3", "red", { via: [[12.0, 4.9], [14.9, 5.0]], note: "[A] to [A]: the +385V feed to the 100K plate loads." }),
    // board grounds
    lw("MB.tK6", "GA1.g", "bare"),
    lw("MB.g2", "GA2.g", "bare"),
    lw("MB.g3", "GA3.g", "bare"),
    lw("MB.g4", "GA4.g", "bare"),
    // board jumpers (dashed on the original)
    lw("MB.t1", "MB.j3", "bare"),
    // output transformer and speaker
    lw("OTg.red", "MB.bL", "red"),
    lw("OTg.blue", "SV3.3", "blue"),
    lw("OTg.yellow", "SJ.tip", "yellow"),
    lw("OTg.black", "GOT.g", "black"),
    lw("SJ.sleeve", "GSJ.g", "bare"),
    lw("MB.bFB", "SJ.tip", "yellow", { via: [[13.75, 7.5], [13.9, 9.7], [9.6, 9.6]], note: "Negative feedback from the speaker jack." }),
    // 6V6
    lw("SV3.4", "CAN.b2", "red", { via: [[9.6, 7.9]], note: "Screen supply (+410V)." }),
    lw("SV3.8", "MB.bK6", "yellow", { via: [[11.3, 8.8], [10.7, 7.6]] }),
    lw("SV3.5", "MB.j6", "yellow", { via: [[11.2, 7.65], [14.9, 7.65], [14.9, 6.15]], note: "[X] to [X]: grid wire through the board." }),
    // 12AX7 V2 (vibrato)
    lw("SV2.1", "MB.bNP", "yellow", { via: [[13.9, 8.9], [12.3, 7.8]] }),
    lw("SV2.7", "SV2.1", "bare"),
    lw("SV2.2", "MB.tN2", "red", { via: [[12.5, 7.9], [12.45, 5.9]] }),
    lw("SV2.3", "MB.b2", "yellow", { via: [[13.6, 8.75], [13.75, 7.8], [13.3, 7.4]] }),
    lw("SV2.6", "MB.m410", "red", { via: [[12.6, 9.0], [11.4, 9.0], [11.4, 7.7], [10.3, 7.6]] }),
    lw("SV2.8", "MB.b68", "yellow", { via: [[13.2, 7.6], [11.6, 7.6]] }),
    lw("J4.tip", "MB.mNA", "blue", { via: [[11.85, 7.9]] }),
    lw("J4.sleeve", "GJ4.g", "bare"),
    lw("FSw.t", "J4.tip", "bare"),
    lw("FSw.s", "GJ4.g", "bare"),
    // 12AX7 V1
    lw("SV1.1", "MB.bP1", "yellow", { via: [[15.9, 7.7], [15.2, 7.5]] }),
    lw("SV1.2", "jJG.j", "red", { via: [[16.6, 8.0], [16.7, 6.0]], note: "Red wire up to the two 68K input resistors." }),
    lw("SV1.3", "MB.bK1", "yellow", { via: [[16.3, 8.8], [16.9, 7.9]] }),
    lw("SV1.6", "MB.b6", "yellow", { via: [[14.6, 7.7]] }),
    lw("SV1.7", "VOL.w", "white", { via: [[15.1, 7.2], [14.9, 4.5]] }),
    lw("SV1.8", "MB.b1", "yellow", { via: [[15.0, 7.6], [14.0, 7.5]] }),
    // controls
    lw("INT.a", "GINT.g", "bare"),
    lw("INT.w", "MB.t68", "brown", { via: [[10.5, 3.8], [11.4, 5.0]] }),
    lw("INT.c", "MB.b1", "yellow", { via: [[10.6, 3.5], [13.5, 6.9]] }),
    lw("SPD.w", "SPD.a", "bare"),
    lw("SPD.c", "MB.mN3", "blue", { via: [[11.8, 3.6], [11.9, 6.0]] }),
    lw("BASS.w", "BASS.a", "bare"),
    lw("BASS.c", "MB.tJBt", "brown", { via: [[13.5, 4.2], [15.8, 5.0]] }),
    lw("BASS.a", "MB.tJBb", "blue", { via: [[12.9, 3.4], [15.3, 5.1]] }),
    lw("TREB.a", "MB.tJBt", "brown", { via: [[14.0, 3.9], [15.9, 5.1]] }),
    lw("TREB.c", "MB.mC2", "white", { via: [[14.3, 3.9], [15.0, 5.5]] }),
    lw("TREB.w", "VOL.c", "bare", { via: [[13.6, 2.0], [14.9, 2.0]] }),
    lw("VOL.a", "GVOL.g", "bare"),
    // inputs
    lw("J2.sw", "J1.tip", "bare", { via: [[16.3, 3.4], [16.6, 3.4]] }),
    lw("J1.sw", "GIN.g", "bare"),
    lw("J1.sleeve", "GIN.g", "bare"),
    lw("J2.sleeve", "GIN.g", "bare"),
  ],
  notes: [
    { x: 2.7, y: 11.2, w: 6, text: "Factory drawing: not to scale. Wire routes are approximate; terminals and connections follow the original." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-bronco",
  name: "Bronco",
  maker: "Fender",
  family: "Bronco",
  code: "AB764",
  years: "1970s",
  era: "Silverface",
  summary:
    "The Bronco amp (AB764): Fender's Champ-style preamp (two inputs, volume, treble, bass) into a single cathode-biased 6V6GTA and a 5Y3 rectifier, plus a second 12AX7A running a phase-shift vibrato oscillator with speed and intensity controls. Electrically the Vibro Champ AB764 circuit.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's Bronco AB764 schematic (page 1, 1-FD) and layout (page 2); a low-resolution scan. Uncertain: the bass-stack mid resistor R7 read as 15K; the vibrato phase-shift caps read as .01/.01/.022 (the layout and schematic print .022); the V1B cathode bypass is printed with \"25\" and \"10\": read as 10µF 25V; the 330pF 6V6 grid-to-cathode cap; the layout's eyelet-to-component assignments in the crowded area around the vibrato oscillator (which 1M/47/2700 end lands on which eyelet), and which pot lug carries which wire; the PT has one extra lead (printed orange) going to the ground lug that I could not match to the schematic and left out; the 5Y3/6V6 heater routes and the heater bus are not drawn (heater wiring is shown simplified); 6V6 pin 7 is drawn to ground. Only the 117V domestic wiring is shown (alternate 117/234V export primary not transcribed). Fender doesn't mark resistor wattages beyond those printed: ratings shown are recommendations. Check every value against the source drawing before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Misc/Bronco.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] },
    { file: "Amps1/Fender/Misc/Bronco.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 5W",
    preamp: "2 × 12AX7A (one for the vibrato)",
    powerTubes: "1 × 6V6GTA (single-ended, class A)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume, Treble, Bass, Speed, Intensity; vibrato footswitch",
    speaker: "3.2Ω (per the drawing)",
    difficulty: 2,
    buildHours: "15–30",
    approxCost: "$400–650",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3GT",
    bias: "cathode",
    powerTube: "6V6GTA",
    powerTubeCount: 1,
    board: "eyelet",
    tremolo: "other",
    deathCap: true,
    extraSteps: [
      {
        title: "Vibrato oscillator",
        body: "V2a is a phase-shift oscillator (.01/.01/.022 caps, 1M resistors and the 3M speed control); V2b is a cathode follower whose 68K output goes to the intensity pot's wiper. The pot's ends go to ground and to V1B's cathode (pin 8). The footswitch jack grounds the oscillator's feedback node to stop the vibrato. Check it oscillates (a few volts of slow AC at V2b's cathode) before chasing anything else.",
      },
    ],
    finalNotes: "The 2700 feedback resistor goes to the OT secondary's hot lead at the speaker jack; the 47Ω under V1b's cathode network develops the feedback voltage.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 1,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 470,
    typicalCathode: "+24V",
    typicalPlate: "about +342V",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .047µF line-to-ground cap (C8). This is a safety upgrade, not a tone mod: do it on every build." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 2,
    noval: 2,
    knobs: 5,
    footswitch: true,
    extra: [
      { item: "Switched input jacks (2)", qty: 2 },
      { item: "Speaker jack", qty: 1 },
      { item: "Vibrato footswitch jack", qty: 1 },
      { item: "SPST AC switch", qty: 1 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
