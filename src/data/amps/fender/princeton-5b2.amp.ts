/**
 * Fender Princeton 5B2 — transcribed from the original Fender schematic and parts list
 * of Amps1/Fender/Princeton/5B2 WPTw1.pdf ("Fender Princeton Amp"); "5A2 Woodie,TV.pdf" is the
 * identical drawing. The document has
 * no layout page, so this entry has no wiring layout.
 *
 * The drawing labels parts with numbers that refer to its parts list (1 = 50,000 ohm,
 * 10 = .01 Mfd…). Our reference designators are assigned in signal order; each part's
 * role names its number on the Fender list.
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

const parts: Part[] = [
  /* ---- Inputs ---- */
  p("jacksw", "J1", 70, 220, 0, { ref: "J1", value: "Input 1", role: "Input jack. Its switch contact grounds the input when nothing is plugged in." }),
  p("jacksw", "J2", 70, 320, 0, { ref: "J2", value: "Input 2", role: "Input jack. Its switch contact grounds the input when nothing is plugged in." }),
  gnd("G1", 100, 260),
  gnd("G2", 100, 360),
  gnd("G1s", 130, 200),
  gnd("G2s", 130, 300),
  p("resistor", "R1", 200, 220, 0, { ref: "R1", value: "50,000", rating: "1/2W", role: "Input 1 mixing resistor (#1: 50,000 ohm)." }),
  p("resistor", "R2", 200, 320, 0, { ref: "R2", value: "50,000", rating: "1/2W", role: "Input 2 mixing resistor (#1: 50,000 ohm)." }),
  jn("JG1", 260, 270),
  p("capacitor", "C1", 310, 270, 0, { ref: "C1", value: ".01µF", rating: "600V", role: "Input coupling cap (#10: .01 Mfd. 600 V.)." }),
  jn("JG", 370, 270),
  p("resistor", "R3", 370, 330, 90, { ref: "R3", value: "5 Meg", rating: "1/2W", role: "First-stage grid leak (#2: 5 Meg.). The cathode is grounded, so this stage runs on grid-leak bias." }),
  gnd("G3", 370, 380),

  /* ---- V1a (6SL7, first section) ---- */
  p("triode", "V1a", 450, 270, 0, { ref: "V1a", value: "6SL7", role: "First gain stage, cathode grounded (grid-leak bias)." }),
  gnd("G4", 450, 330),
  p("resistor", "R4", 450, 160, 90, { ref: "R4", value: "½ Meg", rating: "1/2W", role: "V1a plate load (#3: ½ Meg.)." }),
  nl("NB3a", 450, 110, 270, "B+3"),
  jn("JP1", 450, 210),
  p("capacitor", "C2", 510, 210, 0, { ref: "C2", value: ".01µF", rating: "600V", role: "Coupling cap from V1a to the volume and tone controls (#10)." }),
  jn("JX", 580, 210),

  /* ---- Volume and tone ---- */
  p("pot", "VR1", 580, 290, 90, { ref: "VR1", value: "1 Meg", role: "Volume control (#5: 1 Meg. control); its wiper drives the V1b grid." }),
  gnd("G5", 580, 350),
  p("pot", "VR2", 660, 250, 270, { ref: "VR2", value: "1 Meg", role: "Tone control (#5), with the AC switch (#6) on it. Wiper on the top of the volume control; one end to the V1b grid through the .0005, the other to ground through a .01." }),
  p("capacitor", "C3", 660, 170, 90, { ref: "C3", value: ".0005µF", role: "Treble bypass from the tone control to the V1b grid (#11: .0005 Mfd.)." }),
  p("capacitor", "C4", 660, 330, 90, { ref: "C4", value: ".01µF", rating: "600V", role: "Tone control's cap to ground (#10)." }),
  gnd("G6", 660, 380),
  jn("JGb", 700, 230),

  /* ---- V1b (6SL7, second section) ---- */
  p("triode", "V1b", 760, 230, 0, { ref: "V1b", value: "6SL7", role: "Second gain stage." }),
  p("resistor", "R5", 760, 320, 90, { ref: "R5", value: "5,000", rating: "1/2W", role: "V1b cathode resistor (#4: 5,000), unbypassed." }),
  gnd("G7", 760, 370),
  p("resistor", "R6", 760, 110, 90, { ref: "R6", value: "½ Meg", rating: "1/2W", role: "V1b plate load (#3: ½ Meg.)." }),
  nl("NB3b", 760, 60, 270, "B+3"),
  jn("JP3", 760, 170),
  p("capacitor", "C5", 830, 170, 0, { ref: "C5", value: ".01µF", rating: "600V", role: "Coupling cap to the 6V6 grid (#10)." }),
  jn("JG2", 890, 170),
  p("resistor", "R7", 890, 230, 90, { ref: "R7", value: "1½ Meg", rating: "1/2W", role: "6V6 grid-leak resistor (#7: 1½ Meg. ohm)." }),
  gnd("G8", 890, 280),

  /* ---- Power stage ---- */
  p("pentode", "V2", 950, 170, 0, { ref: "V2", value: "6V6", role: "Single-ended class-A power tube, cathode biased." }),
  nl("NB3c", 1020, 160, 0, "B+3"),
  p("resistor", "R8", 950, 270, 90, { ref: "R8", value: "500", rating: "1W", role: "6V6 cathode (bias) resistor (#8: 500). Fender doesn't mark a wattage; use at least 1W." }),
  p("ecap", "C6", 1010, 270, 90, { ref: "C6", value: "25µF", rating: "25V", role: "6V6 cathode bypass (#12: 25 Mfd. x 25 Volt.)." }),
  gnd("G9", 950, 320),
  gnd("G10", 1010, 320),
  p("ot", "OT", 1100, 100, 0, { ref: "OT", value: "OT #7765", rating: "single-ended", role: "Output transformer, Fender #7765 (#14)." }),
  nl("NB2a", 1030, 120, 180, "B+2"),
  jn("JS2", 1170, 120),
  gnd("G11", 1170, 140),
  p("speaker", "SPK", 1230, 100, 0, { ref: "SPK", value: "Speaker", role: "Speaker (#16). Match the OT's secondary impedance." }),

  /* ---- Mains ---- */
  p("block", "AC", 60, 740, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  p("switch", "SW1", 190, 700, 0, { ref: "SW1", value: "AC switch", role: "AC switch on the tone control (#6)." }),
  p("fuse", "F1", 190, 780, 0, { ref: "F1", value: "2 amp", role: "Mains fuse (#15: 2 amp fuse), 110V AC." }),

  /* ---- Power transformer & rectifier ---- */
  p("xfmr", "PT", 380, 780, 0, {
    ref: "PT",
    value: "PT #6500",
    role: "Power transformer, Fender #6500 (#17): 110V primary; HV secondary with grounded center tap; 5V rectifier winding; 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "110V" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G14", 450, 730),
  p("rectifier", "V3", 560, 650, 0, { ref: "V3", value: "5Y3", role: "Full-wave rectifier; B+ is taken from the filament.", pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  gnd("G15", 450, 830),
  p("block", "HT", 520, 900, 0, { ref: "HTR", value: "6.3V filaments", role: "\"To all 6.3 volt filaments\": the heater line to every tube.", blockPins: [{ name: "h", side: "L", label: "6.3V" }] }),


  /* ---- Filter string ---- */
  jn("JB1", 680, 690),
  p("ecap", "C7", 680, 740, 90, { ref: "C7", value: "8µF", rating: "450V", role: "First filter (reservoir) cap (#13: 8 Mfd. x 450 Volt.)." }),
  gnd("G17", 680, 790),
  p("resistor", "R9", 750, 690, 0, { ref: "R9", value: "500", rating: "1W", role: "Dropping resistor to the output transformer supply (#8: 500). Fender doesn't mark a wattage." }),
  jn("JB2", 810, 690),
  p("ecap", "C8", 810, 740, 90, { ref: "C8", value: "8µF", rating: "450V", role: "Second filter cap: B+2 for the output transformer (#13)." }),
  gnd("G18", 810, 790),
  nl("NB2b", 810, 660, 270, "B+2"),
  p("resistor", "R10", 880, 690, 0, { ref: "R10", value: "50,000", rating: "1W", role: "Dropping resistor to the screen and preamp supply (#9: 50,000). Fender doesn't mark a wattage." }),
  jn("JB3", 940, 690),
  p("ecap", "C9", 940, 740, 90, { ref: "C9", value: "8µF", rating: "450V", role: "Screen and preamp filter cap (#13)." }),
  gnd("G19", 940, 790),
  nl("NB3d", 940, 660, 270, "B+3"),
];

wn = 0;
const wires: Wire[] = [
  // inputs
  w("J1.T", "R1.1"),
  w("J1.S", "G1.g"),
  w("J1.SW", "G1s.g", { via: [[130, 200]] }),
  w("J2.T", "R2.1"),
  w("J2.S", "G2.g"),
  w("J2.SW", "G2s.g", { via: [[130, 300]] }),
  w("R1.2", "JG1.j"),
  w("R2.2", "JG1.j"),
  w("JG1.j", "C1.1"),
  w("C1.2", "JG.j"),
  w("JG.j", "R3.1"),
  w("R3.2", "G3.g"),
  w("JG.j", "V1a.G"),
  // V1a
  w("V1a.K", "G4.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R4.2"),
  w("R4.1", "NB3a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "JX.j"),
  // volume and tone
  w("JX.j", "VR1.cw"),
  w("VR1.ccw", "G5.g"),
  w("VR1.w", "JGb.j", { via: [[700, 290]] }),
  w("JX.j", "VR2.w", { route: "hv" }),
  w("VR2.ccw", "C3.2"),
  w("C3.1", "JGb.j", { route: "hv" }),
  w("VR2.cw", "C4.1"),
  w("C4.2", "G6.g"),
  w("JGb.j", "V1b.G"),
  // V1b
  w("V1b.K", "R5.1"),
  w("R5.2", "G7.g"),
  w("V1b.P", "JP3.j"),
  w("JP3.j", "R6.2"),
  w("R6.1", "NB3b.n"),
  w("JP3.j", "C5.1"),
  w("C5.2", "JG2.j"),
  w("JG2.j", "R7.1"),
  w("R7.2", "G8.g"),
  w("JG2.j", "V2.G1"),
  // power stage
  w("V2.G2", "NB3c.n"),
  w("V2.K", "R8.1"),
  w("R8.1", "C6.+"),
  w("R8.2", "G9.g"),
  w("C6.-", "G10.g"),
  w("V2.P", "OT.P", { route: "vh" }),
  w("OT.BP", "NB2a.n"),
  w("OT.S1", "SPK.+"),
  w("OT.S2", "JS2.j"),
  w("JS2.j", "SPK.-"),
  w("JS2.j", "G11.g"),
  // mains
  w("AC.L", "SW1.1"),
  w("AC.N", "F1.1"),
  w("SW1.2", "PT.P1"),
  w("F1.2", "PT.P2", { route: "hv" }),
  // rectifier
  w("PT.HV1", "V3.P1", { via: [[480, 710], [480, 590], [540, 590]] }),
  w("PT.HV2", "V3.P2", { via: [[500, 750], [500, 580], [580, 580]] }),
  w("PT.HVCT", "G14.g"),
  w("PT.F1", "V3.F1", { via: [[520, 780], [520, 710], [550, 710]] }),
  w("PT.F2", "V3.F2", { via: [[600, 800], [600, 710], [570, 710]] }),
  w("V3.F2", "JB1.j"),
  // heaters
  w("PT.H1", "G15.g"),
  w("PT.H2", "HT.h", { via: [[440, 900]] }),

  // filter string
  w("JB1.j", "C7.+"),
  w("C7.-", "G17.g"),
  w("JB1.j", "R9.1"),
  w("R9.2", "JB2.j"),
  w("JB2.j", "C8.+"),
  w("C8.-", "G18.g"),
  w("JB2.j", "NB2b.n"),
  w("JB2.j", "R10.1"),
  w("R10.2", "JB3.j"),
  w("JB3.j", "C9.+"),
  w("C9.-", "G19.g"),
  w("JB3.j", "NB3d.n"),
];

const schematic: Schematic = {
  title: "Fender Princeton 5B2",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 600,
      y: 880,
      width: 400,
      text: "6.3V winding (PT H2) feeds the heaters (\"to 6.3V filament\"); the other side (H1) is grounded. The drawing gives no pin numbers or voltages. Mains: 110V AC.",
    },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-princeton-5b2",
  name: "Princeton 5B2",
  maker: "Fender",
  family: "Princeton",
  code: "5B2",
  era: "Wide-panel tweed",
  summary:
    "Early wide-panel tweed Princeton with a 6SL7 octal preamp: a grid-leak-biased first stage (5 Meg, cathode grounded), volume and tone controls feeding the second stage, a single cathode-biased 6V6, a 5Y3 and three 8µF filter caps. No negative feedback and no line cap. About 4–5 watts.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's 5B2 schematic and its numbered parts list. Values are from the parts list as printed (#1 50,000 ohm, #2 5 Meg., #3 ½ Meg., #4 5,000, #5 1 Meg. control, #7 1½ Meg., #8 500, #9 50,000, #10 .01 Mfd. 600 V., #11 .0005 Mfd., #12 25 Mfd. x 25 Volt., #13 8 Mfd. x 450 Volt.). Which 6SL7 section is the first stage, and the tone pot's end orientation, are read off the drawing. No layout, voltages or tube pin numbers are given. Resistor wattages are recommendations. The file \"5A2 Woodie,TV.pdf\" holds exactly the same drawing (pixel-identical), so it is listed here as a duplicate source; the drawing itself carries no model code. Check every value against the source drawing before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Princeton/5B2 WPTw1.pdf", pages: "1", contains: ["schematic", "parts-list"] },
    { file: "Amps1/Fender/Princeton/5A2 Woodie,TV.pdf", pages: "1", contains: ["schematic", "parts-list"] },
  ],
  specs: {
    power: "≈ 4–5W",
    preamp: "1 × 6SL7",
    powerTubes: "1 × 6V6 (single-ended, class A)",
    rectifier: "5Y3",
    bias: "cathode",
    controls: "Volume, Tone (with power switch)",
    speaker: "8\" (original); match the OT secondary",
    difficulty: 2,
    buildHours: "12–20",
    approxCost: "$300–550",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3",
    bias: "cathode",
    powerTube: "6V6",
    powerTubeCount: 1,
    board: "eyelet",
    extraSteps: [
      {
        title: "6SL7 preamp tube",
        body: "The 6SL7 is an octal dual triode. The first section's cathode is grounded directly (5 Meg grid leak); the second has a 5,000Ω unbypassed cathode resistor. Check the 6SL7 pinout in a tube manual before wiring the socket: the Fender drawing doesn't give pin numbers.",
      },
    ],
    finalNotes: "The original runs on a 2-wire 110V cord with the switch on the tone pot; fit a grounded cord. The 5B2 has no negative feedback loop.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 1,
    cathodeResistor: 500,
  }),
  mods: [
    { title: "Grounded cord", body: "Fit a 3-prong cord or IEC inlet and bond earth to the chassis. This is a safety upgrade, not a tone mod: do it on every build." },
    { title: "Power-tube grid stopper", body: "Add a 1.5k resistor right at the 6V6 grid pin in series with the grid lead to suppress parasitic oscillation." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 3,
    knobs: 2,
    extra: [
      { item: "Switched input jacks (2)", qty: 2 },
      { item: "1 Meg tone pot with SPST power switch", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
