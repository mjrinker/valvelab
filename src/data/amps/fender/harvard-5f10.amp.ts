/**
 * Fender Harvard 5F10 — transcribed from the original Fender schematic (page 1) and
 * layout drawing (page 2) of Amps1/Fender/Misc/Harvard 5F10 NPTw.pdf (both marked "F-EF").
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 * Layout positions are page inches off the layout page rendered at 100 dpi. Wires the drawing
 * shows dashed (under the board) are drawn as simple runs between the same terminals.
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
const res = (id: string, x: number, y: number, rot: Rotation, value: string, role: string, rating = "1/2W") =>
  p("resistor", id, x, y, rot, { ref: id, value, rating, role });

const parts: Part[] = [
  /* ---- Inputs (three jacks, each through its own 68K) ---- */
  p("jacksw", "J3", 70, 80, 0, { ref: "J3", value: "Input 3", role: "Input 3. Its switch contact joins input 3's tip to input 2's tip node when nothing is plugged in." }),
  p("jacksw", "J2", 70, 180, 0, { ref: "J2", value: "Input 2", role: "Input 2. Its switch contact joins its tip to input 1's tip node when nothing is plugged in." }),
  p("jacksw", "J1", 70, 280, 0, { ref: "J1", value: "Input 1", role: "Input 1. Its switch contact grounds the input when nothing is plugged in." }),
  gnd("GS3", 100, 120),
  gnd("GS2", 100, 220),
  gnd("GS1", 100, 320),
  gnd("GSW", 115, 340),
  jn("JT2", 130, 180),
  jn("JT1", 130, 280),
  res("R3", 230, 80, 0, "68K", "Input 3 mixing resistor."),
  res("R2", 230, 180, 0, "68K", "Input 2 mixing resistor."),
  res("R1", 230, 280, 0, "68K", "Input 1 mixing resistor."),
  jn("JI3", 300, 80),
  jn("JI2", 300, 180),
  jn("JI1", 300, 280),

  /* ---- V1 (6AT6, first gain stage) ---- */
  p("triode", "V1", 370, 180, 0, {
    ref: "V1",
    value: "6AT6",
    role: "First gain stage (the diodes are unused).",
    pinNums: { P: "1", G: "7", K: "2" },
    voltages: { P: "+160V", K: "+1.3V" },
  }),
  res("R4", 370, 280, 90, "1500", "V1 cathode resistor."),
  p("ecap", "C1", 430, 280, 90, { ref: "C1", value: "25µF", rating: "25V", role: "V1 cathode bypass." }),
  gnd("G4", 370, 330),
  gnd("G5", 430, 330),
  jn("JP1", 370, 120),
  res("R5", 370, 70, 90, "100K", "V1 plate load."),
  nl("NB3a", 370, 20, 270, "B+3", "+250V"),

  /* ---- Coupling, volume and tone ---- */
  p("capacitor", "C2", 450, 120, 0, { ref: "C2", value: ".02µF", rating: "400V", role: "Coupling cap from V1 to the volume and tone controls." }),
  jn("N1", 520, 120),
  p("pot", "VR1", 520, 220, 90, { ref: "VR1", value: "1 MEG", role: "Volume control (the layout drawing marks it 1M LIN)." }),
  gnd("G6", 520, 300),
  jn("N2", 600, 360),
  jn("J2x", 700, 360),
  p("pot", "VR2", 700, 200, 270, { ref: "VR2", value: "1 MEG", role: "Tone control (the layout drawing marks it 1M AUD). Its wiper takes the signal from the top of the volume control; one end is bypassed to ground by C3, the other goes to the volume wiper through C4." }),
  p("capacitor", "C3", 700, 110, 90, { ref: "C3", value: ".005µF", role: "Tone cap from one end of the tone control to ground." }),
  gnd("GT", 700, 50),
  p("capacitor", "C4", 700, 300, 90, { ref: "C4", value: ".0005µF", role: "Tone cap from the other end of the tone control to the volume wiper." }),

  /* ---- V2a: second gain stage ---- */
  p("triode", "V2a", 790, 360, 0, {
    ref: "V2a",
    value: "12AX7",
    role: "Second gain stage; receives the negative feedback at its cathode.",
    pinNums: { P: "1", G: "2", K: "3" },
    voltages: { P: "+170V", K: "+1.5V" },
  }),
  jn("JKa", 790, 420),
  res("R6", 790, 470, 90, "1500", "V2a cathode resistor (unbypassed)."),
  gnd("G7", 790, 520),
  res("R7", 860, 420, 0, "56K", "Negative feedback resistor from the speaker output to the V2a cathode."),
  nl("NFB1", 910, 420, 90, "FB"),
  jn("JPa", 790, 300),
  res("R8", 790, 250, 90, "100K", "V2a plate load."),
  nl("NB3b", 790, 200, 270, "B+3", "+250V"),
  p("capacitor", "C5", 860, 300, 0, { ref: "C5", value: ".02µF", rating: "400V", role: "Coupling cap from V2a to the phase inverter grid." }),

  /* ---- V2b: cathodyne (split-load) phase inverter ---- */
  jn("JGb", 950, 360),
  res("R9", 950, 420, 90, "1 MEG", "V2b grid leak, returned to the 1500/56K cathode junction."),
  p("triode", "V2b", 1020, 360, 0, {
    ref: "V2b",
    value: "12AX7",
    role: "Phase inverter: equal signal at plate and cathode, opposite in phase.",
    pinNums: { P: "6", G: "7", K: "8" },
    voltages: { P: "+207V", K: "+44.3V" },
  }),
  jn("JKb", 1020, 420),
  res("R10", 1020, 470, 90, "1500", "V2b cathode load (top half)."),
  jn("X43", 1020, 540),
  res("R11", 1020, 590, 90, "56K", "V2b cathode load (bottom half), to ground. +43V at the junction above it."),
  gnd("G8", 1020, 640),
  jn("JPb", 1020, 300),
  res("R12", 1020, 250, 90, "56K", "V2b plate load."),
  nl("NB3c", 1020, 200, 270, "B+3", "+250V"),
  p("capacitor", "C6", 1090, 300, 0, { ref: "C6", value: ".1µF", rating: "400V", role: "Coupling cap from the V2b plate to the upper 6V6 grid." }),
  p("capacitor", "C7", 1090, 560, 0, { ref: "C7", value: ".1µF", rating: "200V", role: "Coupling cap from the V2b cathode to the lower 6V6 grid." }),

  /* ---- Power-tube grid circuits ---- */
  jn("JGA", 1170, 300),
  res("R13", 1170, 350, 90, "220K", "Upper 6V6 grid leak to the bias supply."),
  jn("N", 1170, 420),
  nl("NLn", 1220, 420, 0, "BIAS", "-27V"),
  res("R14", 1170, 490, 90, "220K", "Lower 6V6 grid leak to the bias supply."),
  jn("JGB", 1170, 560),
  res("R15", 1250, 300, 0, "1500", "Upper 6V6 grid stopper."),
  res("R16", 1250, 560, 0, "1500", "Lower 6V6 grid stopper."),

  /* ---- Power stage ---- */
  p("pentode", "V3", 1340, 300, 0, {
    ref: "V3",
    value: "6V6GT",
    role: "Upper push-pull power tube, fixed bias.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { G1: "-27V" },
  }),
  p("pentode", "V4", 1340, 560, 0, {
    ref: "V4",
    value: "6V6GT",
    role: "Lower push-pull power tube, fixed bias.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { G1: "-27V" },
  }),
  gnd("Gk1", 1340, 400),
  gnd("Gk2", 1340, 660),
  nl("NB2a", 1450, 290, 0, "B+2", "+302V"),
  nl("NB2b", 1450, 550, 0, "B+2", "+302V"),
  p("xfmr", "OT", 1560, 420, 0, {
    ref: "OT",
    value: "Output transformer",
    role: "Push-pull output transformer, center tap to B+1 (+305V). Primary impedance not marked.",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Secondary" },
    ],
  }),
  nl("NB1a", 1480, 420, 180, "B+1", "+305V"),
  jn("JS1", 1640, 400),
  jn("JS2", 1640, 440),
  gnd("Gs", 1640, 460),
  nl("NFB2", 1640, 370, 270, "FB"),
  p("speaker", "SPK", 1710, 420, 0, { ref: "SPK", value: "Speaker", role: "Speaker via the speaker jack. Match the OT's secondary impedance." }),

  /* ---- Mains ---- */
  p("block", "AC", 60, 900, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  p("switch", "SW1", 190, 860, 0, { ref: "SW1", value: "AC switch", role: "Power switch." }),
  p("fuse", "F1", 190, 940, 0, { ref: "F1", value: "3/4 AMP", role: "Mains fuse (3/4A in the original, for 117V)." }),
  jn("JDC", 260, 940),
  p("capacitor", "C9", 260, 990, 90, {
    ref: "C9",
    value: ".05µF",
    rating: "600V",
    role: "Line-to-chassis \"death cap\". It can put mains voltage on the chassis if it fails: leave it out of a modern build with a grounded cord.",
  }),
  gnd("G13", 260, 1040),

  /* ---- Power transformer & rectifier ---- */
  p("xfmr", "PT", 380, 940, 0, {
    ref: "PT",
    value: "Harvard PT",
    role: "Power transformer: 117V primary; HV secondary with grounded center tap and a tap near one end for the bias supply; 5V rectifier winding; 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "117V" },
      { side: "R", pins: ["HV1", "TAP", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G14", 450, 890),
  p("rectifier", "V5", 560, 810, 0, {
    ref: "V5",
    value: "5Y3GT",
    role: "Full-wave rectifier; B+ is taken from the filament.",
    pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" },
  }),
  gnd("G15", 450, 990),
  p("lamp", "PL1", 480, 1060, 90, { ref: "PL1", value: "Pilot lite", role: "Pilot light on the 6.3V heater line." }),
  gnd("G16", 480, 1110),

  /* ---- Filter string ---- */
  jn("JB1", 680, 850),
  nl("NB1b", 680, 810, 270, "B+1", "+305V"),
  p("ecap", "C10", 680, 900, 90, { ref: "C10", value: "16µF", rating: "450V", role: "First filter (reservoir) cap, +305V: output transformer center tap." }),
  gnd("G17", 680, 950),
  res("R19", 750, 850, 0, "470", "Dropping resistor to the 6V6 screens (B+2).", "1W"),
  jn("JB2", 820, 850),
  nl("NB2c", 820, 810, 270, "B+2", "+302V"),
  p("ecap", "C11", 820, 900, 90, { ref: "C11", value: "16µF", rating: "450V", role: "Second filter cap (+302V): 6V6 screens." }),
  gnd("G18", 820, 950),
  res("R20", 890, 850, 0, "22K", "Dropping resistor to the preamp supply (B+3).", "2W"),
  jn("JB3", 960, 850),
  nl("NB3d", 960, 810, 270, "B+3", "+250V"),
  p("ecap", "C12", 960, 900, 90, { ref: "C12", value: "16µF", rating: "450V", role: "Preamp supply filter cap (B+3, +250V)." }),
  gnd("G19", 960, 950),

  /* ---- Bias supply ---- */
  res("R17", 700, 1040, 0, "6800", "Feeds the bias rectifier from a tap near the HV end of the transformer.", "2W"),
  p("diode", "D1", 790, 1040, 180, { ref: "D1", value: "Selenium", role: "Selenium rectifier (the layout names it \"selenium rectifier\"): a 1N4007 is the usual modern stand-in. It makes the negative bias (-27V)." }),
  jn("JN", 860, 1040),
  nl("NLb", 860, 990, 270, "BIAS", "-27V"),
  p("ecap", "C8", 860, 1090, 270, { ref: "C8", value: "25µF", rating: "25V", role: "Bias filter cap (+ to ground, − to the bias line)." }),
  gnd("G20", 860, 1140),
  jn("JN2", 940, 1040),
  res("R18", 940, 1090, 90, "56K", "Bias supply bleeder to ground."),
  gnd("G21", 940, 1140),
];

wn = 0;
const wires: Wire[] = [
  // inputs
  w("J3.T", "R3.1"),
  w("J3.S", "GS3.g"),
  w("J3.SW", "JT2.j", { via: [[150, 60], [150, 180]] }),
  w("J2.T", "JT2.j"),
  w("JT2.j", "R2.1"),
  w("J2.S", "GS2.g"),
  w("J2.SW", "JT1.j", { via: [[170, 160], [170, 280]] }),
  w("J1.T", "JT1.j"),
  w("JT1.j", "R1.1"),
  w("J1.S", "GS1.g"),
  w("J1.SW", "GSW.g", { via: [[115, 260]] }),
  w("R3.2", "JI3.j"),
  w("JI3.j", "JI2.j"),
  w("R2.2", "JI2.j"),
  w("JI2.j", "JI1.j"),
  w("R1.2", "JI1.j"),
  w("JI2.j", "V1.G"),
  // V1
  w("V1.K", "R4.1"),
  w("R4.1", "C1.+"),
  w("R4.2", "G4.g"),
  w("C1.-", "G5.g"),
  w("V1.P", "JP1.j"),
  w("JP1.j", "R5.2"),
  w("R5.1", "NB3a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "N1.j"),
  // volume and tone
  w("N1.j", "VR1.cw"),
  w("VR1.ccw", "G6.g"),
  w("VR1.w", "N2.j"),
  w("N1.j", "VR2.w", { via: [[600, 120], [600, 200]] }),
  w("VR2.ccw", "C3.2"),
  w("C3.1", "GT.g"),
  w("VR2.cw", "C4.1"),
  w("C4.2", "J2x.j"),
  w("N2.j", "J2x.j"),
  w("J2x.j", "V2a.G"),
  // V2a
  w("V2a.K", "JKa.j"),
  w("JKa.j", "R6.1"),
  w("R6.2", "G7.g"),
  w("JKa.j", "R7.1"),
  w("R7.2", "NFB1.n"),
  w("V2a.P", "JPa.j"),
  w("JPa.j", "R8.2"),
  w("R8.1", "NB3b.n"),
  w("JPa.j", "C5.1"),
  w("C5.2", "JGb.j"),
  // V2b
  w("JGb.j", "V2b.G"),
  w("JGb.j", "R9.1"),
  w("R9.2", "X43.j", { via: [[950, 540]] }),
  w("V2b.K", "JKb.j"),
  w("JKb.j", "R10.1"),
  w("R10.2", "X43.j"),
  w("X43.j", "R11.1"),
  w("R11.2", "G8.g"),
  w("V2b.P", "JPb.j"),
  w("JPb.j", "R12.2"),
  w("R12.1", "NB3c.n"),
  w("JPb.j", "C6.1"),
  w("C6.2", "JGA.j"),
  w("JKb.j", "C7.1", { via: [[1060, 420]] }),
  w("C7.2", "JGB.j"),
  // power-tube grids and bias
  w("JGA.j", "R13.1"),
  w("R13.2", "N.j"),
  w("N.j", "R14.1"),
  w("R14.2", "JGB.j"),
  w("N.j", "NLn.n"),
  w("JGA.j", "R15.1"),
  w("R15.2", "V3.G1"),
  w("JGB.j", "R16.1"),
  w("R16.2", "V4.G1"),
  // power stage
  w("V3.K", "Gk1.g"),
  w("V4.K", "Gk2.g"),
  w("V3.G2", "NB2a.n"),
  w("V4.G2", "NB2b.n"),
  w("V3.P", "OT.P1", { route: "hv" }),
  w("V4.P", "OT.P2", { route: "hv" }),
  w("OT.CT", "NB1a.n"),
  w("OT.S1", "JS1.j"),
  w("JS1.j", "SPK.+"),
  w("JS1.j", "NFB2.n"),
  w("OT.S2", "JS2.j"),
  w("JS2.j", "SPK.-"),
  w("JS2.j", "Gs.g"),
  // mains
  w("AC.L", "SW1.1"),
  w("AC.N", "F1.1"),
  w("SW1.2", "PT.P1"),
  w("F1.2", "JDC.j"),
  w("JDC.j", "PT.P2", { route: "vh" }),
  w("JDC.j", "C9.1"),
  w("C9.2", "G13.g"),
  // rectifier
  w("PT.HV1", "V5.P1", { via: [[480, 870], [480, 750], [540, 750]] }),
  w("PT.HV2", "V5.P2", { via: [[500, 910], [500, 740], [580, 740]] }),
  w("PT.HVCT", "G14.g"),
  w("PT.F1", "V5.F1", { via: [[520, 940], [520, 870], [550, 870]] }),
  w("PT.F2", "V5.F2", { via: [[600, 960], [600, 870], [570, 870]] }),
  w("V5.F2", "JB1.j"),
  // heaters
  w("PT.H1", "G15.g"),
  w("PT.H2", "PL1.1", { via: [[480, 1010]] }),
  w("PL1.2", "G16.g"),
  // filter string
  w("JB1.j", "NB1b.n"),
  w("JB1.j", "C10.+"),
  w("C10.-", "G17.g"),
  w("JB1.j", "R19.1"),
  w("R19.2", "JB2.j"),
  w("JB2.j", "NB2c.n"),
  w("JB2.j", "C11.+"),
  w("C11.-", "G18.g"),
  w("JB2.j", "R20.1"),
  w("R20.2", "JB3.j"),
  w("JB3.j", "NB3d.n"),
  w("JB3.j", "C12.+"),
  w("C12.-", "G19.g"),
  // bias supply
  w("PT.TAP", "R17.1"),
  w("R17.2", "D1.k"),
  w("D1.a", "JN.j"),
  w("JN.j", "NLb.n"),
  w("JN.j", "C8.-"),
  w("C8.+", "G20.g"),
  w("JN.j", "JN2.j"),
  w("JN2.j", "R18.1"),
  w("R18.2", "G21.g"),
];

const schematic: Schematic = {
  title: "Fender Harvard 5F10",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 1020,
      y: 880,
      width: 440,
      text: "6.3V winding (PT H2) feeds all heaters and the pilot light (\"to all 6.3 volt heaters and pilot lite\"); the other side (H1) is grounded. Per the layout: 6V6GT pin 7 (both) to H2, pin 2 to ground; 12AX7 pins 4+5 to H2, pin 9 to ground; 6AT6 pin 3 to H2, pin 4 to ground.",
    },
    { id: "a2", x: 900, y: 20, width: 460, text: "Voltages from Fender's drawings: read to ground with an electronic voltmeter, values ±20%. The 6V6 cathodes are grounded; the negative grid bias comes from the selenium-rectifier supply." },
  ],
};

/* ======================= Layout ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });

/** Main eyelet board: eyelets measured off the drawing (page inches). */
const MB = {
  // top row (y ≈ 5.95)
  t56: [7.55, 5.95], // 56K bias bleeder, ground end
  tC8: [8.19, 5.95], // 25µF bias cap + (ground)
  tC10: [9.27, 5.95], // 16µF ground end
  tC11: [10.58, 5.95], // 16µF ground end
  tC12: [11.88, 5.95], // 16µF ground end
  tK: [12.6, 5.95], // ground: V2a 1500 and V2b 56K cathode resistors
  tGB: [13.35, 5.95], // lower 6V6 grid: .1-200 and 220K
  tGA: [14.52, 5.95], // upper 6V6 grid: .1-400 and 220K
  tC5: [15.65, 5.95], // .02 from V2a plate
  tC2: [16.3, 5.95], // .02 from the 6AT6 plate (to volume control)
  tIna: [16.8, 5.95], // 68K input 1
  tInb: [17.3, 5.95], // 68K input 2
  tInc: [17.8, 5.95], // 68K input 3
  tG6: [18.3, 5.95], // 6AT6 cathode network, ground end
  // middle eyelets
  m56: [7.55, 7.3], // bias line (-27V): 56K, selenium rectifier
  m68: [7.55, 7.95], // top of the 6800
  mK1a: [12.37, 7.3], // +1.5V V2a cathode: 1500, feedback 56K
  mX43: [12.87, 7.29], // +43V: 1500, 56K, 1 MEG
  mN: [13.93, 7.3], // -27V: both 220K grid leaks
  mB3a: [15.09, 7.95], // +250V feed for the 56K and 100K plate loads
  mB3b: [16.83, 7.93], // +250V feed for the 6AT6 100K
  mIN: [17.32, 7.27], // common end of the three 68K input resistors
  // bottom row (y ≈ 9.27)
  b68: [7.55, 9.27], // bottom of the 6800 (to the transformer tap)
  bC8: [8.2, 9.27], // 25µF bias cap − (-27V)
  bC10: [9.28, 9.27], // +305V
  bC11: [10.61, 9.27], // +302V
  bC12: [11.9, 9.27], // +250V
  bFB: [12.37, 9.27], // feedback 56K, to the speaker jack
  bGb: [12.87, 9.27], // V2b grid: 1 MEG, .02
  bKb: [13.37, 9.27], // +44.3V V2b cathode: 1500, .1-200
  bPb: [14.52, 9.27], // +207V V2b plate
  bPa: [15.65, 9.27], // +170V V2a plate
  bP1: [16.3, 9.27], // +160V 6AT6 plate
  bK1: [18.28, 9.27], // +1.3V 6AT6 cathode
} as Record<string, [number, number]>;

const layout: Layout = {
  title: "Fender 5F10 layout",
  source: { kind: "manufacturer", maker: "Fender", reference: "Fender \"Harvard\" Layout, Model 5F10, F-EF (Amps1/Fender/Misc/Harvard 5F10 NPTw.pdf, page 2)" },
  notToScale: true,
  chassis: { x: 0.47, y: 1.65, w: 18.45, h: 11.85, rearLabel: "Controls & jacks (top of drawing)", frontLabel: "Tube sockets (bottom of drawing)", folds: [{ y: 4.97 }, { y: 10.25 }], panels: [{ x: 9.5, y: 4.55, label: "Control panel" }, { x: 1.2, y: 5.45, label: "Chassis pan" }, { x: 9.5, y: 10.6, label: "Tube panel" }] },
  boards: [{ id: "MB", kind: "eyelet", label: "Eyelet board", rect: [6.97, 5.65, 11.8, 3.93], terminals: MB }],
  fixtures: [
    // sockets, bottom view; rotation matches the drawing
    { id: "V5", kind: "octal", label: "5Y3GT", x: 3.2, y: 12.08, rot: 135, part: "V5", pinMap: { "2": "V5.F1", "4": "V5.P1", "6": "V5.P2", "8": "V5.F2" } },
    { id: "V3", kind: "octal", label: "6V6GT (upper in schematic)", x: 5.8, y: 12.08, rot: 130, part: "V3", pinMap: { "3": "V3.P", "4": "V3.G2", "5": "V3.G1", "8": "V3.K" } },
    { id: "V4", kind: "octal", label: "6V6GT (lower in schematic)", x: 8.43, y: 12.08, rot: 130, part: "V4", pinMap: { "3": "V4.P", "4": "V4.G2", "5": "V4.G1", "8": "V4.K" } },
    { id: "V2", kind: "noval", label: "12AX7", x: 13.65, y: 12.05, rot: 54, part: "V2a", pinMap: { "1": "V2a.P", "2": "V2a.G", "3": "V2a.K", "6": "V2b.P", "7": "V2b.G", "8": "V2b.K" } },
    { id: "V1", kind: "mini7", label: "6AT6", x: 16.3, y: 12.05, rot: 45, part: "V1", pinMap: { "1": "V1.P", "2": "V1.K", "7": "V1.G" } },
    // power transformer drawn as a circle with its leads radiating out
    {
      id: "PT",
      kind: "transformer",
      label: "PT",
      shape: "circle",
      x: 2.25,
      y: 7.65,
      w: 0.5,
      part: "PT",
      leads: [
        { name: "blk1", color: "black", label: "black (primary, to switch)", at: [0.1, -0.25] },
        { name: "blk2", color: "black", label: "black (primary, to fuse)", at: [0.22, -0.18] },
        { name: "grn2", color: "green", label: "green (6.3V)", at: [-0.02, -0.27] },
        { name: "grn1", color: "green", label: "green (6.3V, grounded side)", at: [-0.25, -0.15] },
        { name: "redyel", color: "redyellow", label: "red/yellow (HV center tap)", at: [-0.28, -0.03] },
        { name: "white", color: "white", label: "white (HV tap, bias supply)", at: [0.28, 0.05] },
        { name: "yel1", color: "yellow", label: "yellow (5V)", at: [-0.22, 0.2] },
        { name: "red1", color: "red", label: "red (HV)", at: [-0.1, 0.27] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.04, 0.28] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [0.2, 0.2] },
      ],
      pinMap: { blk1: "PT.P1", blk2: "PT.P2", grn1: "PT.H1", grn2: "PT.H2", redyel: "PT.HVCT", white: "PT.TAP", red1: "PT.HV1", red2: "PT.HV2", yel1: "PT.F1", yel2: "PT.F2" },
    },
    // output transformer: primary leads through one grommet, secondary through another
    { id: "OTg", kind: "generic", label: "OT primary", shape: "circle", x: 5.15, y: 9.95, w: 0.6, part: "OT", terminals: { red: [0.0, 0.2], green: [-0.15, 0.1], yellow: [0.15, 0.1] }, pinMap: { red: "OT.CT", green: "OT.P1", yellow: "OT.P2" }, note: "Interpretation: red is the center tap (to the rectifier's +305V); green and yellow are the two plate leads." },
    { id: "OTs", kind: "generic", label: "OT secondary", shape: "circle", x: 10.65, y: 9.95, w: 0.35, part: "OT", terminals: { hot: [0.05, 0.1], com: [-0.1, 0.1] }, pinMap: { hot: "OT.S1", com: "OT.S2" } },
    { id: "SJ", kind: "jack", label: "Speaker jack", x: 11.2, y: 12.1, part: "SPK", pinMap: { tip: "SPK.+", sleeve: "SPK.-" } },
    // fuse, switch, pilot light
    { id: "F1", kind: "generic", label: "3/4 AMP fuse", shape: "circle", x: 2.75, y: 3.25, w: 0.8, part: "F1", terminals: { l: [-0.25, 0.15], r: [0.28, 0.15] }, pinMap: { l: "F1.1", r: "F1.2" } },
    { id: "SW", kind: "generic", label: "AC switch", shape: "rect", x: 4.25, y: 3.0, w: 0.75, h: 1.4, part: "SW1", terminals: { l: [-0.37, -0.65], r: [0.32, -0.65] }, pinMap: { l: "SW1.1", r: "SW1.2" } },
    { id: "PL", kind: "generic", label: "Pilot lite", shape: "circle", x: 6.0, y: 3.05, w: 1.0, part: "PL1", terminals: { a: [-0.15, 0.45], b: [0.25, 0.35] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "ACL", kind: "generic", label: "AC line", shape: "circle", x: 1.0, y: 10.8, w: 0.45, part: "AC", terminals: { a: [0.05, -0.2], b: [0.12, -0.15] }, pinMap: { a: "AC.N", b: "AC.L" }, note: "2-prong cord: either side may be either prong." },
    // bias rectifier
    { id: "SEL", kind: "generic", label: "Selenium rectifier", shape: "rect", x: 5.45, y: 6.45, w: 1.15, h: 1.0, part: "D1", terminals: { neg: [-0.2, 0.6], pos: [0.2, 0.6] }, pinMap: { neg: "D1.a", pos: "D1.k" }, note: "Marked − and +: the + terminal faces the 6800 (cathode)." },
    // tone and volume controls, lugs measured off the drawing
    {
      id: "VR2",
      kind: "generic",
      label: "Tone (1M audio)",
      shape: "circle",
      x: 9.0,
      y: 3.1,
      w: 1.2,
      part: "VR2",
      terminals: { a: [-0.5, -0.45], w: [0.0, -0.75], b: [0.55, -0.45] },
      pinMap: { a: "VR2.ccw", w: "VR2.w", b: "VR2.cw" },
    },
    {
      id: "VR1",
      kind: "generic",
      label: "Volume (1M linear)",
      shape: "circle",
      x: 11.65,
      y: 3.15,
      w: 1.15,
      part: "VR1",
      terminals: { ccw: [-0.55, -0.5], w: [0.0, -0.85], cw: [0.5, -0.5] },
      pinMap: { ccw: "VR1.ccw", w: "VR1.w", cw: "VR1.cw" },
    },
    // input jacks (drawn at the top right); terminals face down toward the board
    { id: "J1", kind: "jacksw", label: "Input 1", x: 14.3, y: 3.0, rot: 180, part: "J1", pinMap: { tip: "J1.T", sleeve: "J1.S", sw: "J1.SW" } },
    { id: "J2", kind: "jacksw", label: "Input 2", x: 15.5, y: 3.0, rot: 180, part: "J2", pinMap: { tip: "J2.T", sleeve: "J2.S", sw: "J2.SW" } },
    { id: "J3", kind: "jacksw", label: "Input 3", x: 16.7, y: 3.0, rot: 180, part: "J3", pinMap: { tip: "J3.T", sleeve: "J3.S", sw: "J3.SW" } },
    // ground points
    { id: "GDC", kind: "groundlug", label: "Ground (.05 cap)", x: 1.1, y: 2.2, pinMap: {} },
    { id: "GPT", kind: "groundlug", label: "Ground (PT center tap, heater)", x: 1.05, y: 5.7, pinMap: {} },
    { id: "GPL", kind: "groundlug", label: "Ground (pilot lamp bracket)", x: 5.5, y: 3.9, pinMap: {} },
    { id: "GT", kind: "groundlug", label: "Ground (.005 cap)", x: 9.4, y: 2.95, pinMap: {} },
    { id: "GVOL", kind: "groundlug", label: "Ground (volume)", x: 11.3, y: 2.8, pinMap: {} },
    { id: "GB1", kind: "groundlug", label: "Ground (board)", x: 8.2, y: 4.5, pinMap: {} },
    { id: "GB2", kind: "groundlug", label: "Ground (board)", x: 11.9, y: 4.5, pinMap: {} },
    { id: "GB3", kind: "groundlug", label: "Ground (board)", x: 18.6, y: 5.0, pinMap: {} },
    { id: "GIN", kind: "groundlug", label: "Ground (inputs)", x: 15.4, y: 4.2, pinMap: {} },
    { id: "GV3", kind: "groundlug", label: "Ground (6V6 heater)", x: 4.7, y: 12.7, pinMap: {} },
    { id: "GV4", kind: "groundlug", label: "Ground (6V6 heater)", x: 7.3, y: 12.7, pinMap: {} },
    { id: "GV2", kind: "groundlug", label: "Ground (12AX7 heater)", x: 14.3, y: 11.0, pinMap: {} },
    { id: "GV1", kind: "groundlug", label: "Ground (6AT6 heater)", x: 15.4, y: 12.2, pinMap: {} },
    { id: "GSJ", kind: "groundlug", label: "Ground (speaker jack)", x: 11.7, y: 11.6, pinMap: {} },
  ],
  placements: [
    // filter caps and dropping resistors
    { part: "C10", leads: { "-": "MB.tC10", "+": "MB.bC10" } },
    { part: "C11", leads: { "-": "MB.tC11", "+": "MB.bC11" } },
    { part: "C12", leads: { "-": "MB.tC12", "+": "MB.bC12" } },
    { part: "R19", leads: { "1": "MB.bC10", "2": "MB.bC11" } },
    { part: "R20", leads: { "1": "MB.bC11", "2": "MB.bC12" } },
    // bias supply
    { part: "R18", leads: { "1": "MB.m56", "2": "MB.t56" } },
    { part: "C8", leads: { "+": "MB.tC8", "-": "MB.bC8" } },
    { part: "R17", leads: { "1": "MB.b68", "2": "MB.m68" } },
    // V2a cathode, feedback, plate and coupling
    { part: "R6", leads: { "1": "MB.mK1a", "2": "MB.tK" } },
    { part: "R7", leads: { "1": "MB.mK1a", "2": "MB.bFB" } },
    { part: "R8", leads: { "1": "MB.mB3a", "2": "MB.bPa" } },
    { part: "C5", leads: { "1": "MB.bPa", "2": "MB.tC5" } },
    // phase inverter
    { part: "R9", leads: { "1": "MB.bGb", "2": "MB.mX43" } },
    { part: "R10", leads: { "1": "MB.bKb", "2": "MB.mX43" } },
    { part: "R11", leads: { "1": "MB.mX43", "2": "MB.tK" } },
    { part: "R12", leads: { "1": "MB.mB3a", "2": "MB.bPb" } },
    { part: "C6", leads: { "1": "MB.bPb", "2": "MB.tGA" } },
    { part: "C7", leads: { "1": "MB.bKb", "2": "MB.tGB" } },
    { part: "R13", leads: { "1": "MB.tGA", "2": "MB.mN" } },
    { part: "R14", leads: { "1": "MB.mN", "2": "MB.tGB" } },
    // grid stoppers on the 6V6 sockets (pin 6 is used as the tie point)
    { part: "R15", leads: { "1": "V3.6", "2": "V3.5" } },
    { part: "R16", leads: { "1": "V4.6", "2": "V4.5" } },
    // 6AT6 stage
    { part: "R5", leads: { "1": "MB.mB3b", "2": "MB.bP1" } },
    { part: "C2", leads: { "1": "MB.bP1", "2": "MB.tC2" } },
    { part: "R4", leads: { "1": "MB.bK1", "2": "MB.tG6" } },
    { part: "C1", leads: { "+": "MB.bK1", "-": "MB.tG6" } },
    { part: "R1", leads: { "1": "MB.tIna", "2": "MB.mIN" } },
    { part: "R2", leads: { "1": "MB.tInb", "2": "MB.mIN" } },
    { part: "R3", leads: { "1": "MB.tInc", "2": "MB.mIN" } },
    // on the controls and chassis
    { part: "C3", leads: { "1": "GT.g", "2": "VR2.a" } },
    { part: "C4", leads: { "1": "VR2.b", "2": "VR1.w" } },
    { part: "C9", leads: { "1": "F1.r", "2": "GDC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "F1.l", "black", { via: [[1.3, 8.0], [1.9, 4.6]] }),
    lw("F1.r", "PT.blk2", "black", { via: [[2.7, 5.5]] }),
    lw("ACL.b", "SW.l", "black", { via: [[0.95, 9.0], [1.6, 5.0], [3.4, 2.5]] }),
    lw("SW.r", "PT.blk1", "black", { via: [[4.9, 4.6], [3.3, 6.1]] }),
    // heaters: PT → pilot → board hole → 6V6 pin 7s → 12AX7 pins 4+5 → 6AT6 pin 3; other side grounded
    lw("PT.grn1", "GPT.g", "green"),
    lw("PT.redyel", "GPT.g", "redyellow"),
    lw("PT.grn2", "PL.a", "green", { via: [[3.5, 6.3], [5.2, 4.6]] }),
    lw("PL.b", "GPL.g", "bare", { note: "Not drawn: the pilot lamp's other side is grounded through its bracket." }),
    lw("PL.a", "V3.7", "green", { via: [[6.3, 4.4], [7.2, 6.3], [7.2, 8.95], [6.6, 10.6]], note: "Through a hole in the board, under it, and out through the hole at the lower left." }),
    lw("V3.7", "V4.7", "green", { via: [[7.3, 11.1]] }),
    lw("V4.7", "V2.5", "green", { via: [[9.9, 12.7], [11.0, 13.1], [12.6, 13.0]] }),
    lw("V2.5", "V2.4", "bare"),
    lw("V2.4", "V1.3", "green", { via: [[14.5, 12.9], [15.8, 12.7]] }),
    lw("V2.9", "GV2.g", "bare"),
    lw("V1.4", "GV1.g", "bare"),
    lw("V3.1", "V3.2", "bare"),
    lw("V3.2", "GV3.g", "bare"),
    lw("V3.8", "V3.1", "bare"),
    lw("V4.1", "V4.2", "bare"),
    lw("V4.2", "GV4.g", "bare"),
    lw("V4.8", "V4.1", "bare"),
    // rectifier
    lw("PT.yel1", "V5.2", "yellow"),
    lw("PT.red1", "V5.4", "red"),
    lw("PT.red2", "V5.6", "red"),
    lw("PT.yel2", "V5.8", "yellow", { via: [[4.45, 11.5]] }),
    lw("V5.8", "MB.bC10", "yellow", { via: [[6.6, 9.6], [8.75, 8.95]], note: "B+ from the 5Y3 filament (pin 8), up to the +305V eyelet." }),
    // board grounds (the bus runs under the board on the original)
    lw("MB.tC8", "GB1.g", "bare"),
    lw("MB.t56", "MB.tC8", "bare"),
    lw("MB.tC10", "MB.tC8", "bare"),
    lw("MB.tC11", "MB.tC12", "bare"),
    lw("MB.tC12", "GB2.g", "bare"),
    lw("MB.tK", "MB.tC12", "bare"),
    lw("MB.tG6", "GB3.g", "bare"),
    // board jumpers (dashed on the original)
    lw("MB.m56", "MB.bC8", "bare"),
    lw("MB.mN", "MB.m56", "bare", { via: [[8.73, 8.62]] }),
    lw("MB.mB3a", "MB.mB3b", "bare"),
    lw("MB.mB3a", "MB.bC12", "bare", { via: [[12.8, 8.4]] }),
    lw("MB.tC5", "MB.bGb", "bare", { via: [[12.61, 8.95]] }),
    // bias supply
    lw("SEL.neg", "MB.m56", "yellow", { via: [[6.5, 7.5]] }),
    lw("SEL.pos", "MB.m68", "yellow", { via: [[6.7, 8.0]] }),
    lw("PT.white", "MB.b68", "white", { via: [[5.0, 8.2], [7.2, 8.95]], note: "Through the hole at the lower left of the board." }),
    // output transformer and screens
    lw("OTg.red", "V5.8", "red", { note: "Center tap to the rectifier's +305V." }),
    lw("OTg.green", "V3.3", "green", { via: [[4.9, 11.0]] }),
    lw("OTg.yellow", "V4.3", "yellow", { via: [[6.5, 10.9], [7.6, 11.9]] }),
    lw("MB.bC11", "V4.4", "red", { via: [[10.2, 9.9], [9.2, 10.6], [8.45, 10.9]], note: "+302V to the 6V6 screens (pin 4 of both)." }),
    lw("V4.4", "V3.4", "red", { via: [[7.0, 12.25]] }),
    lw("OTs.hot", "SJ.tip", "yellow"),
    lw("OTs.com", "SJ.sleeve", "black", { note: "Not drawn on the factory layout: the OT secondary's other lead goes to the speaker jack sleeve (grounded)." }),
    lw("SJ.sleeve", "GSJ.g", "bare"),
    lw("MB.bFB", "SJ.tip", "yellow", { via: [[12.61, 8.95], [12.3, 10.5]], note: "Negative feedback from the speaker jack." }),
    // 6V6 grids (up through holes in the board, dashed to the grid eyelets)
    lw("MB.tGA", "V3.6", "yellow", { via: [[11.0, 7.6], [8.73, 8.62], [7.0, 10.5]] }),
    lw("MB.tGB", "V4.6", "yellow", { via: [[11.0, 8.0], [8.75, 8.95], [9.0, 10.4]] }),
    // 12AX7
    lw("V2.1", "MB.bPa", "yellow", { via: [[14.8, 11.5], [15.5, 10.2]] }),
    lw("V2.3", "MB.mK1a", "yellow", { via: [[12.4, 12.9], [12.0, 11.0], [12.61, 8.95]] }),
    lw("V2.6", "MB.bPb", "yellow", { via: [[13.05, 10.5], [14.4, 9.8]] }),
    lw("V2.7", "MB.bGb", "yellow", { via: [[13.0, 10.6]] }),
    lw("V2.8", "MB.bKb", "yellow", { via: [[13.5, 10.4]] }),
    lw("VR1.w", "V2.2", "yellow", { via: [[12.4, 1.9], [14.0, 2.0], [15.0, 3.9], [15.97, 6.3], [15.99, 8.95], [15.7, 10.6], [14.7, 12.0]], note: "Volume wiper to the 12AX7 grid, down through the board at the right." }),
    // 6AT6
    lw("V1.7", "MB.mIN", "yellow", { via: [[16.7, 10.5], [17.32, 9.13]] }),
    lw("V1.1", "MB.bP1", "yellow", { via: [[16.95, 11.2], [16.5, 9.9]] }),
    lw("V1.2", "MB.bK1", "yellow", { via: [[17.3, 12.45], [18.15, 11.3]] }),
    // controls
    lw("VR2.w", "VR1.cw", "yellow", { via: [[9.5, 2.05], [11.3, 2.1], [12.3, 2.45]] }),
    lw("VR1.cw", "MB.tC2", "yellow", { via: [[13.2, 3.0], [15.2, 4.3], [16.3, 5.4]] }),
    lw("VR1.ccw", "GVOL.g", "bare"),
    // inputs
    lw("J1.tip", "MB.tIna", "yellow", { via: [[15.0, 4.5], [16.4, 5.3]] }),
    lw("J2.tip", "MB.tInb", "yellow", { via: [[15.9, 4.3], [17.0, 5.4]] }),
    lw("J3.tip", "MB.tInc", "yellow", { via: [[17.3, 4.3], [17.8, 5.4]] }),
    lw("J2.sw", "J1.tip", "bare", { via: [[15.0, 2.4], [14.7, 3.2]] }),
    lw("J3.sw", "J2.tip", "bare", { via: [[16.2, 2.4], [15.9, 3.2]] }),
    lw("J1.sw", "GIN.g", "bare"),
    lw("J1.sleeve", "GIN.g", "bare", { note: "Jack sleeves ground through the chassis (not drawn)." }),
    lw("J2.sleeve", "GIN.g", "bare"),
    lw("J3.sleeve", "GIN.g", "bare"),
  ],
  notes: [
    { x: 0.7, y: 13.3, w: 6, text: "Factory drawing: not to scale. Wire routes simplified; terminals and connections follow the original." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-harvard-5f10",
  name: "Harvard 5F10",
  maker: "Fender",
  family: "Harvard",
  code: "5F10",
  era: "Narrow-panel tweed",
  summary:
    "A small tweed push-pull amp: three inputs into a 6AT6 gain stage, volume and tone, a 12AX7 with a split-load phase inverter and a feedback resistor from the speaker, a pair of fixed-biased 6V6GTs (bias from a selenium-rectifier supply) and a 5Y3 rectifier. About 10 watts.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's 5F10 schematic and layout (F-EF). Uncertain: the 6AT6 socket pins (plate 1, cathode 2, grid 7) are taken from the layout wiring, not from a tube chart; which input jack feeds which 68K eyelet and the jack switch-contact chain are read from the schematic (the layout wires are hard to follow); which tone pot lug is which end (read as: left lug to the .005 cap, right lug to the .0005 cap, top lug the wiper); the PT lead colors (the white lead is read as the HV tap feeding the 6800); the pilot light, speaker jack and OT secondary grounds are not fully drawn on the layout. Under-board wire routes are simplified (several wires pass through holes in the board that are drawn only approximately). The layout marks the tone pot \"1M AUD\" and the volume \"1M LIN\". Output transformer primary impedance and the PT/OT values aren't marked. Fender doesn't mark resistor wattages: the ratings shown are recommendations. Check every value against the source drawing before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Misc/Harvard 5F10 NPTw.pdf", pages: "1", contains: ["schematic", "voltages"] },
    { file: "Amps1/Fender/Misc/Harvard 5F10 NPTw.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 10W",
    preamp: "1 × 6AT6, 1 × 12AX7",
    powerTubes: "2 × 6V6GT (push-pull, fixed bias)",
    rectifier: "5Y3GT",
    bias: "fixed",
    controls: "Volume, Tone; AC switch; 3 inputs",
    speaker: "Original speaker not marked; match the OT secondary",
    difficulty: 2,
    buildHours: "20–30",
    approxCost: "$450–750",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3GT",
    bias: "fixed",
    powerTube: "6V6GT",
    powerTubeCount: 2,
    board: "eyelet",
    deathCap: true,
    extraSteps: [
      {
        title: "Bias supply first",
        body: "Wire the 6800Ω resistor from the transformer's HV tap, the selenium rectifier (a 1N4007 is the usual substitute; its anode goes to the bias line, its cathode to the 6800), the 25µF/25V cap (+ to ground) and the 56K load, and confirm about -27V at the 220K grid-leak junction before the 6V6GTs go in.",
      },
      {
        title: "Inputs",
        body: "Three switched jacks, each through its own 68K to the 6AT6 grid. Each jack's switch contact connects its tip to the next jack's tip node, and input 1's contact grounds the input. Confirm the switch lug with a meter.",
      },
      {
        title: "Split-load phase inverter",
        body: "The second 12AX7 half is a split-load inverter: 56K in the plate, 1500Ω in series with 56K in the cathode, the 1 MEG grid leak returned to the junction of the 1500Ω and 56K. The cathode (+44V) feeds the lower 6V6 through the .1µF/200V cap; the plate feeds the upper 6V6 through the .1µF/400V cap.",
      },
    ],
    finalNotes: "The heater winding has one side grounded (no center tap). The 6V6 cathodes go straight to ground. Feedback runs from the OT secondary through a 56K to the first 12AX7 cathode: swap the OT secondary leads if the amp squeals.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalGridBias: "-27V",
    typicalPlate: "about +305V",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .05µF line-to-ground cap (C9). This is a safety upgrade, not a tone mod: do it on every build." },
    { title: "Adjustable bias", body: "Replace the 56K bias load (R18) with a 25K pot in series with a 33K resistor so the 6V6 idle current can be set." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 3,
    noval: 1,
    mini7: 1,
    knobs: 2,
    extra: [
      { item: "Switched input jacks (3)", qty: 3 },
      { item: "Selenium rectifier (or 1N4007)", qty: 1 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
