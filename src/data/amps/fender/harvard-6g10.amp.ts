/**
 * Fender Harvard 6G10 (brown) — transcribed from the original Fender schematic
 * (Amps1/Fender/Misc/Harvard 6G10 Brown.pdf, "Model 6G10", marked D-FB). Schematic only: the
 * source has no layout page, so none is included.
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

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
  /* ---- Inputs (two jacks, each through its own 68K) ---- */
  p("jacksw", "J2", 70, 80, 0, { ref: "J2", value: "Input 2", role: "Input 2. Its switch contact joins its tip to input 1's tip node when nothing is plugged in." }),
  p("jacksw", "J1", 70, 280, 0, { ref: "J1", value: "Input 1", role: "Input 1. Its switch contact grounds the end of the 1 MEG resistor when nothing is plugged in." }),
  gnd("GS2", 100, 120),
  gnd("GS1", 100, 320),
  jn("JT2", 130, 80),
  jn("JT1", 130, 280),
  res("R2", 230, 80, 0, "68K", "Input 2 mixing resistor."),
  res("R1", 230, 280, 0, "68K", "Input 1 mixing resistor."),
  jn("JI2", 300, 80),
  jn("JI1", 300, 280),
  jn("JI", 300, 180),
  res("R3", 130, 340, 90, "1 MEG", "Input 1 tip-to-ground resistor (drawn from input 1's tip node to the jack's switch/ground)."),
  gnd("GSW", 130, 390),

  /* ---- V1a: first gain stage ---- */
  p("triode", "V1a", 370, 180, 0, {
    ref: "V1a",
    value: "12AX7",
    role: "First gain stage.",
    pinNums: { P: "1", G: "2", K: "3" },
    voltages: { P: "+190V", K: "+1.4V" },
  }),
  res("R4", 370, 280, 90, "1500", "V1a cathode resistor."),
  p("ecap", "C1", 430, 280, 90, { ref: "C1", value: "25µF", rating: "25V", role: "V1a cathode bypass." }),
  gnd("G4", 370, 330),
  gnd("G5", 430, 330),
  jn("JP1", 370, 120),
  res("R5", 370, 70, 90, "100K", "V1a plate load."),
  nl("NB3a", 370, 20, 270, "B+3", "+280V"),

  /* ---- Coupling, volume and tone ---- */
  p("capacitor", "C2", 450, 120, 0, { ref: "C2", value: ".02µF", rating: "400V", role: "Coupling cap from V1a to the volume and tone controls." }),
  jn("N1", 520, 120),
  p("pot", "VR1", 520, 220, 90, { ref: "VR1", value: "1 MEG", role: "Volume control." }),
  gnd("G6", 520, 300),
  jn("N2", 600, 360),
  jn("J2x", 700, 360),
  p("pot", "VR2", 700, 200, 270, { ref: "VR2", value: "1 MEG", role: "Tone control. Its wiper takes the signal from the top of the volume control; one end is bypassed to ground by C3, the other goes to the volume wiper through C4." }),
  p("capacitor", "C3", 700, 110, 90, { ref: "C3", value: ".005µF", role: "Tone cap from one end of the tone control to ground." }),
  gnd("GT", 700, 50),
  p("capacitor", "C4", 700, 300, 90, { ref: "C4", value: ".0005µF", role: "Tone cap from the other end of the tone control to the volume wiper." }),

  /* ---- V1b: second gain stage with feedback ---- */
  p("triode", "V1b", 790, 360, 0, {
    ref: "V1b",
    value: "12AX7",
    role: "Second gain stage; receives the negative feedback at its cathode.",
    pinNums: { P: "6", G: "7", K: "8" },
    voltages: { P: "+190V", K: "+1.4V" },
  }),
  jn("JKa", 790, 420),
  res("R6", 790, 470, 90, "1500", "V1b cathode resistor (unbypassed)."),
  gnd("G7", 790, 520),
  res("R7", 860, 420, 0, "22K", "Negative feedback resistor from the speaker output to the V1b cathode."),
  nl("NFB1", 910, 420, 90, "FB"),
  jn("JPa", 790, 300),
  res("R8", 790, 250, 90, "100K", "V1b plate load."),
  nl("NB3b", 790, 200, 270, "B+3", "+280V"),
  p("capacitor", "C5", 880, 300, 0, { ref: "C5", value: ".02µF", rating: "400V", role: "Coupling cap from V1b to the 6V6 grid." }),

  /* ---- Power stage ---- */
  jn("JG", 960, 300),
  res("R9", 960, 370, 90, "220K", "6V6 grid leak."),
  gnd("G8", 960, 440),
  p("pentode", "V2", 1050, 300, 0, {
    ref: "V2",
    value: "6V6GT",
    role: "Single-ended power tube, cathode biased.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { P: "+350V", K: "+20V" },
  }),
  res("R10", 1050, 450, 90, "470", "6V6 cathode bias resistor.", "1W"),
  p("ecap", "C6", 1110, 450, 90, { ref: "C6", value: "25µF", rating: "25V", role: "6V6 cathode bypass." }),
  gnd("G9", 1050, 500),
  gnd("G10", 1110, 500),
  nl("NB2a", 1160, 290, 0, "B+2", "+320V"),
  p("ot", "OT", 1300, 300, 0, { ref: "OT", value: "125A2A", rating: "single-ended", role: "Single-ended output transformer (Fender part 125A2A); primary to the 6V6 plate (+350V) and B+1 (+360V)." }),
  nl("NB1a", 1220, 320, 180, "B+1", "+360V"),
  jn("JS1", 1380, 280),
  jn("JS2", 1380, 320),
  gnd("Gs", 1380, 350),
  nl("NFB2", 1380, 240, 270, "FB"),
  p("jacksw", "SJ", 1480, 300, 0, { ref: "SJ", value: "Speaker jack", role: "Speaker jack. With nothing plugged in, its switch contact joins the transformer secondary's hot end to the speaker." }),
  p("speaker", "SPK", 1590, 300, 0, { ref: "SPK", value: "Speaker", role: "Speaker (impedance not marked). Match the OT's secondary impedance." }),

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
  p("fuse", "F1", 190, 940, 0, { ref: "F1", value: "3/4 AMP", role: "Mains fuse (3/4A in the original)." }),
  jn("JDC", 260, 940),
  p("capacitor", "C11", 260, 990, 90, {
    ref: "C11",
    value: ".05µF",
    rating: "600V",
    role: "Line-to-chassis \"death cap\". It can put mains voltage on the chassis if it fails: leave it out of a modern build with a grounded cord.",
  }),
  gnd("G13", 260, 1040),

  /* ---- Power transformer & rectifier ---- */
  p("xfmr", "PT", 380, 940, 0, {
    ref: "PT",
    value: "125P1A",
    role: "Power transformer (Fender part 125P1A): primary; HV secondary with grounded center tap; 5V rectifier winding; 6.3V heater winding with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G14", 450, 890),
  p("rectifier", "V3", 560, 810, 0, {
    ref: "V3",
    value: "5Y3GT",
    role: "Full-wave rectifier; B+ is taken from the filament.",
    pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" },
  }),
  gnd("G15", 450, 990),
  p("block", "HT", 540, 1030, 0, { ref: "HT", value: "to heaters", role: "6.3V to all heaters (and pilot light).", blockPins: [{ name: "h", side: "L", label: "6.3V" }] }),

  /* ---- Filter string ---- */
  jn("JB1", 680, 850),
  nl("NB1b", 680, 810, 270, "B+1", "+360V"),
  p("ecap", "C7", 680, 900, 90, { ref: "C7", value: "16µF", rating: "450V", role: "First filter (reservoir) cap, +360V: output transformer primary." }),
  gnd("G17", 680, 950),
  jn("JB1b", 750, 850),
  p("ecap", "C8", 750, 900, 90, { ref: "C8", value: "16µF", rating: "450V", role: "Second 16µF filter cap in parallel on the rectifier output." }),
  gnd("G18", 750, 950),
  res("R11", 830, 850, 0, "10K", "Dropping resistor to the 6V6 screen (B+2).", "1W"),
  jn("JB2", 910, 850),
  nl("NB2c", 910, 810, 270, "B+2", "+320V"),
  p("ecap", "C9", 910, 900, 90, { ref: "C9", value: "8µF", rating: "450V", role: "Screen supply filter cap (B+2, +320V)." }),
  gnd("G19", 910, 950),
  res("R12", 990, 850, 0, "22K", "Dropping resistor to the preamp supply (B+3).", "1/2W"),
  jn("JB3", 1070, 850),
  nl("NB3c", 1070, 810, 270, "B+3", "+280V"),
  p("ecap", "C10", 1070, 900, 90, { ref: "C10", value: "8µF", rating: "450V", role: "Preamp supply filter cap (B+3, +280V)." }),
  gnd("G20", 1070, 950),
];

wn = 0;
const wires: Wire[] = [
  // inputs
  w("J2.T", "JT2.j"),
  w("JT2.j", "R2.1"),
  w("J2.S", "GS2.g"),
  w("J2.SW", "JT1.j", { via: [[150, 60], [150, 280]] }),
  w("J1.T", "JT1.j"),
  w("JT1.j", "R1.1"),
  w("J1.S", "GS1.g"),
  w("JT1.j", "R3.1", { via: [[130, 310]] }),
  w("R3.2", "GSW.g"),
  w("J1.SW", "GSW.g", { via: [[115, 260], [115, 390]] }),
  w("R2.2", "JI2.j"),
  w("JI2.j", "JI.j"),
  w("R1.2", "JI1.j"),
  w("JI1.j", "JI.j"),
  w("JI.j", "V1a.G"),
  // V1a
  w("V1a.K", "R4.1"),
  w("R4.1", "C1.+"),
  w("R4.2", "G4.g"),
  w("C1.-", "G5.g"),
  w("V1a.P", "JP1.j"),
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
  w("J2x.j", "V1b.G"),
  // V1b
  w("V1b.K", "JKa.j"),
  w("JKa.j", "R6.1"),
  w("R6.2", "G7.g"),
  w("JKa.j", "R7.1"),
  w("R7.2", "NFB1.n"),
  w("V1b.P", "JPa.j"),
  w("JPa.j", "R8.2"),
  w("R8.1", "NB3b.n"),
  w("JPa.j", "C5.1"),
  w("C5.2", "JG.j"),
  // power stage
  w("JG.j", "V2.G1"),
  w("JG.j", "R9.1"),
  w("R9.2", "G8.g"),
  w("V2.K", "R10.1"),
  w("R10.1", "C6.+"),
  w("R10.2", "G9.g"),
  w("C6.-", "G10.g"),
  w("V2.G2", "NB2a.n"),
  w("V2.P", "OT.P", { route: "hv" }),
  w("OT.BP", "NB1a.n"),
  w("OT.S1", "JS1.j"),
  w("JS1.j", "NFB2.n"),
  w("JS1.j", "SJ.SW", { via: [[1440, 280]] }),
  w("SJ.T", "SPK.+"),
  w("OT.S2", "JS2.j"),
  w("JS2.j", "Gs.g"),
  w("JS2.j", "SJ.S", { via: [[1440, 320]] }),
  w("SJ.S", "SPK.-", { via: [[1540, 340]] }),
  // mains
  w("AC.L", "SW1.1"),
  w("AC.N", "F1.1"),
  w("SW1.2", "PT.P1"),
  w("F1.2", "JDC.j"),
  w("JDC.j", "PT.P2", { route: "vh" }),
  w("JDC.j", "C11.1"),
  w("C11.2", "G13.g"),
  // rectifier
  w("PT.HV1", "V3.P1", { via: [[480, 870], [480, 750], [540, 750]] }),
  w("PT.HV2", "V3.P2", { via: [[500, 910], [500, 740], [580, 740]] }),
  w("PT.HVCT", "G14.g"),
  w("PT.F1", "V3.F1", { via: [[520, 940], [520, 870], [550, 870]] }),
  w("PT.F2", "V3.F2", { via: [[600, 960], [600, 870], [570, 870]] }),
  w("V3.F2", "JB1.j"),
  w("PT.H1", "G15.g"),
  w("PT.H2", "HT.h", { via: [[460, 1030]] }),
  // filter string
  w("JB1.j", "NB1b.n"),
  w("JB1.j", "C7.+"),
  w("C7.-", "G17.g"),
  w("JB1.j", "JB1b.j"),
  w("JB1b.j", "C8.+"),
  w("C8.-", "G18.g"),
  w("JB1b.j", "R11.1"),
  w("R11.2", "JB2.j"),
  w("JB2.j", "NB2c.n"),
  w("JB2.j", "C9.+"),
  w("C9.-", "G19.g"),
  w("JB2.j", "R12.1"),
  w("R12.2", "JB3.j"),
  w("JB3.j", "NB3c.n"),
  w("JB3.j", "C10.+"),
  w("C10.-", "G20.g"),
];

const schematic: Schematic = {
  title: "Fender Harvard 6G10",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 1160,
      y: 880,
      width: 440,
      text: "6.3V winding (PT H2) feeds all heaters (\"to all 6.3 volt htrs. and pilot light\"); the other side (H1) is grounded. No heater pin numbers are marked on this drawing; use the standard 12AX7 (pins 4+5 hot, 9 ground) and 6V6GT (pin 7 hot, pin 2 ground) wiring. A pilot light is mentioned but not drawn.",
    },
    { id: "a2", x: 800, y: 20, width: 460, text: "Notice (Fender): all voltages read to ground with an electronic voltmeter, values ±20%. All resistors 1/2 watt unless otherwise noted." },
    { id: "a3", x: 100, y: 440, width: 300, text: "Input jack sleeves are not drawn on the source; they are shown grounded as on other Fender amps." },
  ],
};

const entry: AmpEntry = {
  slug: "fender-harvard-6g10",
  name: "Harvard 6G10",
  maker: "Fender",
  family: "Harvard",
  code: "6G10",
  era: "Brown",
  summary:
    "A small Brownface-era Harvard: two inputs into a 12AX7 gain stage, volume and tone, a second 12AX7 half with 22K negative feedback from the speaker, a single cathode-biased 6V6GT and a 5Y3 rectifier. A simplified, single-ended successor to the push-pull 5F10.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's 6G10 schematic (D-FB); the source is a low-resolution scan with no layout page. Uncertain: the input 1 jack wiring (read as: 1 MEG from input 1's tip node to the jack's ground/switch, input 2's switch contact to input 1's tip node; jack sleeves are not drawn and are shown grounded); the speaker jack switch and output transformer secondary wiring (the feedback 22K taps the secondary's hot end); the two parallel 16-450 filter caps; the cap ratings (the drawing shows only \"25\" for the cathode bypass caps, read as 25µF/25V). No tube pin numbers are printed: standard 12AX7/6V6GT/5Y3GT pins are used. Fender doesn't mark resistor wattages beyond the 1W parts noted: ratings shown are recommendations. Check every value against the source drawing before ordering parts.",
  sources: [{ file: "Amps1/Fender/Misc/Harvard 6G10 Brown.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 10W",
    preamp: "1 × 12AX7",
    powerTubes: "1 × 6V6GT (single-ended, class A)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume, Tone; AC switch; 2 inputs",
    speaker: "Original speaker not marked; match the OT secondary",
    difficulty: 2,
    buildHours: "15–25",
    approxCost: "$400–650",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5Y3GT",
    bias: "cathode",
    powerTube: "6V6GT",
    powerTubeCount: 1,
    board: "eyelet",
    deathCap: true,
    extraSteps: [
      {
        title: "Inputs",
        body: "Two switched jacks, each through its own 68K to the first 12AX7 grid. Input 2's switch contact connects its tip to input 1's tip node; input 1 has a 1 MEG resistor to ground. Confirm the switch lugs with a meter.",
      },
      {
        title: "Volume and tone",
        body: "The coupling cap feeds the top of the volume pot and the tone pot's wiper. One end of the tone pot goes to ground through .005µF, the other to the volume wiper through .0005µF; the volume wiper feeds the second 12AX7 half.",
      },
    ],
    finalNotes: "The heater winding has one side grounded (no center tap). Feedback runs from the OT secondary through a 22K to the second 12AX7 half's cathode: swap the OT secondary leads if the amp squeals.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 1,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 470,
    typicalCathode: "+20V",
    typicalPlate: "about +350V",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .05µF line-to-ground cap (C11). This is a safety upgrade, not a tone mod: do it on every build." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 2,
    noval: 1,
    knobs: 2,
    extra: [{ item: "Switched input jacks (2)", qty: 2 }],
  }),
  schematic,
};

export default entry;
