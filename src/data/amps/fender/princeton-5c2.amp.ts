/**
 * Fender Princeton 5C2 — transcribed from the original Fender schematic of
 * Amps1/Fender/Princeton/5C2 WPTw2.pdf (marked "G-DH"). The document has no layout page,
 * so this entry has no wiring layout.
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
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
  p("resistor", "R1", 200, 220, 0, { ref: "R1", value: "75K", rating: "1/2W", role: "Input 1 mixing resistor." }),
  p("resistor", "R2", 200, 320, 0, { ref: "R2", value: "75K", rating: "1/2W", role: "Input 2 mixing resistor." }),
  jn("JG1", 260, 270),

  /* ---- V1a (6SC7, first section) ---- */
  p("triode", "V1a", 330, 270, 0, { ref: "V1a", value: "6SC7", role: "First gain stage: one half of the 6SC7, a dual triode with a single cathode shared by both halves." }),
  jn("JK", 330, 340),
  p("resistor", "R3", 330, 390, 90, { ref: "R3", value: "2500", rating: "1/2W", role: "Shared cathode resistor for both 6SC7 sections." }),
  p("ecap", "C1", 270, 390, 90, { ref: "C1", value: "25µF", rating: "25V", role: "Cathode bypass for the shared 6SC7 cathode." }),
  gnd("G3", 330, 440),
  gnd("G4", 270, 440),
  nl("NK1", 370, 340, 0, "K1"),
  p("resistor", "R4", 330, 160, 90, { ref: "R4", value: "250K", rating: "1/2W", role: "V1a plate load." }),
  nl("NB3a", 330, 110, 270, "B+3"),
  jn("JP1", 330, 210),
  p("capacitor", "C2", 400, 210, 0, { ref: "C2", value: ".02µF", rating: "600V", role: "Coupling cap from V1a toward the second section." }),
  p("resistor", "R5", 480, 210, 0, { ref: "R5", value: "250K", rating: "1/2W", role: "Upper leg of the divider feeding the second section (with R6)." }),
  jn("JD", 530, 270),
  p("resistor", "R6", 530, 330, 90, { ref: "R6", value: "75K", rating: "1/2W", role: "Lower leg of the divider to ground; also the second section's grid return." }),
  gnd("G5", 530, 380),

  /* ---- V1b (6SC7, second section) ---- */
  p("triode", "V1b", 600, 270, 0, { ref: "V1b", value: "6SC7", role: "Second gain stage (other half of the 6SC7)." }),
  nl("NK2", 600, 340, 90, "K1"),
  p("resistor", "R7", 600, 160, 90, { ref: "R7", value: "250K", rating: "1/2W", role: "V1b plate load." }),
  nl("NB3b", 600, 110, 270, "B+3"),
  jn("JP3", 600, 210),
  p("capacitor", "C3", 670, 210, 0, { ref: "C3", value: ".02µF", rating: "600V", role: "Coupling cap from V1b to the volume and tone controls." }),
  jn("JX", 740, 210),

  /* ---- Volume and tone ---- */
  p("pot", "VR1", 740, 290, 90, { ref: "VR1", value: "1 MEG", role: "Volume control; its wiper drives the 6V6 grid." }),
  gnd("G6", 740, 350),
  p("pot", "VR2", 820, 140, 270, { ref: "VR2", value: "1 MEG", role: "Tone control: wiper on the top of the volume control; one end to ground through the .005, the other to the 6V6 grid through the .0005." }),
  p("capacitor", "C4", 820, 70, 90, { ref: "C4", value: ".005µF", rating: "600V", role: "Treble-cut cap from the tone control to ground." }),
  gnd("G7", 860, 40),
  p("capacitor", "C5", 820, 220, 90, { ref: "C5", value: ".0005µF", role: "Treble bypass from the tone control to the 6V6 grid." }),
  jn("JG2", 820, 290),

  /* ---- Power stage ---- */
  p("pentode", "V2", 880, 290, 0, { ref: "V2", value: "6V6", role: "Single-ended class-A power tube, cathode biased. Note there is no grid-leak resistor of its own: the volume pot is its grid return." }),
  nl("NB3c", 950, 280, 0, "B+3"),
  p("resistor", "R8", 880, 390, 90, { ref: "R8", value: "500", rating: "1W", role: "6V6 cathode (bias) resistor. Fender doesn't mark a wattage; use at least 1W." }),
  p("ecap", "C6", 940, 390, 90, { ref: "C6", value: "25µF", rating: "25V", role: "6V6 cathode bypass." }),
  gnd("G8", 880, 440),
  gnd("G9", 940, 440),
  p("ot", "OT", 1010, 200, 0, { ref: "OT", value: "OT", rating: "single-ended", role: "Single-ended output transformer." }),
  nl("NB2a", 940, 220, 180, "B+2"),
  jn("JS2", 1070, 220),
  gnd("G10", 1070, 240),
  p("speaker", "SPK", 1130, 200, 0, { ref: "SPK", value: "Speaker", role: "Speaker. Match the OT's secondary impedance." }),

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
  p("switch", "SW1", 190, 700, 0, { ref: "SW1", value: "AC switch", role: "Power switch." }),
  p("fuse", "F1", 190, 780, 0, { ref: "F1", value: "2 AMP", role: "Mains fuse (2 AMP in the original, for 117V)." }),
  jn("JDC", 260, 780),
  p("capacitor", "C10", 260, 830, 90, {
    ref: "C10",
    value: ".05µF",
    rating: "600V",
    role: "Line-to-chassis \"death cap\". It can put mains voltage on the chassis if it fails: leave it out of a modern build with a grounded cord.",
  }),
  gnd("G13", 260, 880),

  /* ---- Power transformer & rectifier ---- */
  p("xfmr", "PT", 380, 780, 0, {
    ref: "PT",
    value: "Princeton PT",
    role: "Power transformer: 117V primary; HV secondary with grounded center tap; 5V rectifier winding; 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "117V" },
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
  p("ecap", "C7", 680, 740, 90, { ref: "C7", value: "8µF", rating: "450V", role: "First filter (reservoir) cap." }),
  gnd("G17", 680, 790),
  p("resistor", "R9", 750, 690, 0, { ref: "R9", value: "500", rating: "1W", role: "Dropping resistor to the output transformer supply (B+2). Fender doesn't mark a wattage." }),
  jn("JB2", 810, 690),
  p("ecap", "C8", 810, 740, 90, { ref: "C8", value: "8µF", rating: "450V", role: "Second filter cap: B+2 for the output transformer." }),
  gnd("G18", 810, 790),
  nl("NB2b", 810, 660, 270, "B+2"),
  p("resistor", "R10", 880, 690, 0, { ref: "R10", value: "25K", rating: "1W", role: "Dropping resistor to the screen and preamp supply (B+3). Fender doesn't mark a wattage." }),
  jn("JB3", 940, 690),
  p("ecap", "C9", 940, 740, 90, { ref: "C9", value: "16µF", rating: "450V", role: "Screen and preamp filter cap (B+3)." }),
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
  w("JG1.j", "V1a.G"),
  // V1a and the shared cathode
  w("V1a.K", "JK.j"),
  w("JK.j", "R3.1"),
  w("JK.j", "C1.+", { route: "hv" }),
  w("R3.2", "G3.g"),
  w("C1.-", "G4.g"),
  w("JK.j", "NK1.n"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R4.2"),
  w("R4.1", "NB3a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "R5.1"),
  w("R5.2", "JD.j", { route: "hv" }),
  w("JD.j", "R6.1"),
  w("R6.2", "G5.g"),
  w("JD.j", "V1b.G"),
  // V1b
  w("V1b.K", "NK2.n"),
  w("V1b.P", "JP3.j"),
  w("JP3.j", "R7.2"),
  w("R7.1", "NB3b.n"),
  w("JP3.j", "C3.1"),
  w("C3.2", "JX.j"),
  // volume and tone
  w("JX.j", "VR1.cw"),
  w("VR1.ccw", "G6.g"),
  w("VR1.w", "JG2.j"),
  w("JX.j", "VR2.w", { route: "vh" }),
  w("VR2.ccw", "C4.2"),
  w("C4.1", "G7.g", { route: "hv" }),
  w("VR2.cw", "C5.1"),
  w("C5.2", "JG2.j"),
  w("JG2.j", "V2.G1"),
  // power stage
  w("V2.G2", "NB3c.n"),
  w("V2.K", "R8.1"),
  w("R8.1", "C6.+"),
  w("R8.2", "G8.g"),
  w("C6.-", "G9.g"),
  w("V2.P", "OT.P", { route: "vh" }),
  w("OT.BP", "NB2a.n"),
  w("OT.S1", "SPK.+"),
  w("OT.S2", "JS2.j"),
  w("JS2.j", "SPK.-"),
  w("JS2.j", "G10.g"),
  // mains
  w("AC.L", "SW1.1"),
  w("AC.N", "F1.1"),
  w("SW1.2", "PT.P1"),
  w("F1.2", "JDC.j"),
  w("JDC.j", "PT.P2", { route: "vh" }),
  w("JDC.j", "C10.1"),
  w("C10.2", "G13.g"),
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
  title: "Fender Princeton 5C2",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 600,
      y: 880,
      width: 400,
      text: "6.3V winding (PT H2) feeds all heaters (\"to all 6.3 volt filaments\"); the other side (H1) is grounded. The drawing gives no pin numbers or voltages.",
    },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-princeton-5c2",
  name: "Princeton 5C2",
  maker: "Fender",
  family: "Princeton",
  code: "5C2",
  era: "Wide-panel tweed",
  summary:
    "Early wide-panel tweed Princeton built around a 6SC7 octal dual triode with one shared, bypassed cathode, a resistive divider between the two stages, volume and tone controls feeding the 6V6 grid directly, and a 5Y3 rectifier. No negative feedback. About 4–5 watts.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's 5C2 schematic (G-DH). The document has no layout page and gives no voltages or tube pin numbers. Tone pot end orientation is inferred. Fender doesn't mark resistor wattages: the ratings shown are recommendations. Check every value against the source drawing before ordering parts.",
  sources: [{ file: "Amps1/Fender/Princeton/5C2 WPTw2.pdf", pages: "1", contains: ["schematic"] }],
  specs: {
    power: "≈ 4–5W",
    preamp: "1 × 6SC7",
    powerTubes: "1 × 6V6 (single-ended, class A)",
    rectifier: "5Y3",
    bias: "cathode",
    controls: "Volume, Tone",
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
    deathCap: true,
    extraSteps: [
      {
        title: "6SC7 preamp tube",
        body: "The 6SC7 is an octal dual triode whose two sections share one cathode pin: both sections are biased by the single 2500Ω resistor and 25µF bypass. Check the 6SC7 pinout in a tube manual before wiring the socket; the Fender drawing doesn't give pin numbers.",
      },
    ],
    finalNotes: "The 5C2 has no negative feedback loop. The heater winding has one side grounded (no center tap).",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 1,
    cathodeResistor: 500,
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .05µF line-to-ground cap (C10). This is a safety upgrade, not a tone mod: do it on every build." },
    { title: "Power-tube grid stopper", body: "Add a 1.5k resistor right at the 6V6 grid pin in series with the grid lead to suppress parasitic oscillation." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 3,
    knobs: 2,
    extra: [
      { item: "Switched input jacks (2)", qty: 2 },
      { item: "SPST power switch", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
