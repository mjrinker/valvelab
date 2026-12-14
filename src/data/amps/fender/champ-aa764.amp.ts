/**
 * Fender Champ AA764 — transcribed from the Fender "Champ Amp AA764" schematic
 * (page 1) of Amps1/Fender/Champ/AA764 BF, SF.pdf.
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 * The document's page 2 is Fender's AA764 layout drawing: it is not transcribed yet
 * (no `layout` in this entry), see verificationNote.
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
  p("triode", "V1a", 330, 270, 0, { ref: "V1a", value: "12AX7", role: "First gain stage.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+200V", K: "+1.8V" } }),
  jn("JK1", 330, 330),
  p("resistor", "R4", 330, 380, 90, { ref: "R4", value: "1500", rating: "1/2W", role: "V1a cathode resistor." }),
  p("ecap", "C1", 250, 380, 90, { ref: "C1", value: "25µF", rating: "25V", role: "V1a cathode bypass." }),
  gnd("G5", 330, 430),
  gnd("G6", 250, 430),
  p("resistor", "R5", 330, 160, 90, { ref: "R5", value: "100K", rating: "1/2W", role: "V1a plate load." }),
  nl("NB3a", 330, 110, 270, "B+3", "+330V"),
  jn("JT", 400, 230),
  p("capacitor", "C2", 470, 230, 0, { ref: "C2", value: "250pF", role: "Treble cap." }),
  p("pot", "VR1", 530, 290, 90, { ref: "VR1", value: "250K-A", role: "Treble control (Fender part 2-35)." }),
  p("resistor", "R6", 400, 290, 90, { ref: "R6", value: "100K", rating: "1/2W", role: "Tone-stack slope resistor." }),
  jn("JX", 400, 350),
  p("capacitor", "C3", 470, 350, 0, { ref: "C3", value: ".1µF", role: "Bass cap." }),
  jn("JBt", 530, 350),
  p("pot", "VR2", 530, 410, 90, { ref: "VR2", value: "250K-A", role: "Bass control (Fender part 0012); its wiper is tied to its lower end." }),
  jn("JBb", 530, 470),
  p("capacitor", "C4", 470, 470, 0, { ref: "C4", value: ".047µF", role: "Mid cap." }),
  p("resistor", "R7", 530, 520, 90, { ref: "R7", value: "15K", rating: "1/2W", role: "Fixed mid resistor (no mid control on the Champ)." }),
  gnd("G7", 530, 570),
  p("pot", "VR3", 620, 320, 90, { ref: "VR3", value: "1M-A", role: "Volume control (Fender part 2-35)." }),
  gnd("G8", 620, 370),

  /* ---- V1b ---- */
  p("triode", "V1b", 720, 320, 0, { ref: "V1b", value: "12AX7", role: "Second gain stage; the negative feedback enters at the bottom of its cathode resistor.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+205V", K: "+1.7V" } }),
  jn("JK2", 720, 380),
  p("resistor", "R8", 720, 430, 90, { ref: "R8", value: "1500", rating: "1/2W", role: "V1b cathode resistor." }),
  p("ecap", "C5", 640, 430, 90, { ref: "C5", value: "25µF", rating: "25V", role: "V1b cathode bypass (value hard to read on the scan)." }),
  jn("JK3", 720, 490),
  p("resistor", "R9", 720, 530, 90, { ref: "R9", value: "47", rating: "1/2W", role: "Feedback shunt resistor: the feedback voltage develops across it." }),
  gnd("G9", 720, 580),
  p("resistor", "R10", 790, 490, 0, { ref: "R10", value: "2700", rating: "1/2W", role: "Negative feedback resistor from the speaker output." }),
  nl("NFB1", 850, 490, 0, "FB"),
  p("resistor", "R11", 720, 210, 90, { ref: "R11", value: "100K", rating: "1/2W", role: "V1b plate load." }),
  nl("NB3b", 720, 150, 270, "B+3", "+330V"),
  p("capacitor", "C6", 790, 280, 0, { ref: "C6", value: ".02µF", role: "Coupling cap to the 6V6 grid." }),
  jn("JG2", 850, 280),
  p("resistor", "R12", 850, 330, 90, { ref: "R12", value: "220K", rating: "1/2W", role: "6V6 grid-leak resistor." }),
  gnd("G10", 850, 380),

  /* ---- Power stage ---- */
  p("pentode", "V2", 930, 280, 0, { ref: "V2", value: "6V6GT", role: "Single-ended class-A power tube, cathode biased.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+350V", G2: "+350V", K: "+19V" } }),
  nl("NB2a", 1010, 270, 0, "B+2", "+350V"),
  p("resistor", "R13", 930, 370, 90, { ref: "R13", value: "470", rating: "1W", role: "6V6 cathode (bias) resistor." }),
  p("ecap", "C7", 990, 370, 90, { ref: "C7", value: "25µF", rating: "25V", role: "6V6 cathode bypass." }),
  gnd("G11", 930, 420),
  gnd("G12", 990, 420),
  p("ot", "OT", 1080, 180, 0, { ref: "TR2", value: "125A35A", rating: "single-ended", role: "Output transformer TR2, Fender 125A35A (handwritten note: later models use 022905)." }),
  nl("NB1a", 1000, 200, 180, "B+1", "+360V"),
  jn("JS1", 1150, 160),
  jn("JS2", 1150, 200),
  gnd("G13", 1150, 220),
  nl("NFB2", 1150, 120, 270, "FB"),
  p("speaker", "SPK", 1230, 180, 0, { ref: "SPK", value: "Speaker", role: "Speaker via the speaker jack. Match the OT secondary impedance." }),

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
  p("capacitor", "C8", 260, 870, 90, { ref: "C8", value: ".047µF", rating: "600V", role: "Line-to-chassis \"death cap\". Leave it out of a modern build with a grounded cord." }),
  gnd("G14", 260, 920),

  /* ---- Power transformer & rectifier ---- */
  p("xfmr", "PT", 380, 820, 0, {
    ref: "TR1",
    value: "125P1B",
    role: "Power transformer TR1, Fender 125P1B (handwritten note: later models use 022772). 320V AC each side of the red/yellow center tap; 5V yellow; 6.3V green with one side grounded.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "117V" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "320V-0-320V" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  p("rectifier", "V3", 560, 690, 0, { ref: "V3", value: "5Y3GT", role: "Full-wave rectifier; B+ is taken from the filament (pin 8).", pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  gnd("G15", 450, 770),
  gnd("G16", 450, 870),
  p("lamp", "PL1", 480, 940, 90, { ref: "PL1", value: "Pilot light", role: "Pilot light on the 6.3V heater line." }),
  gnd("G17", 480, 990),

  /* ---- Filter string ---- */
  jn("JB1", 730, 780),
  nl("NB1b", 730, 750, 270, "B+1", "+360V"),
  p("ecap", "C9", 730, 830, 90, { ref: "C9", value: "20µF", rating: "450V", role: "First filter cap (B+1: OT primary)." }),
  gnd("G18", 730, 880),
  p("resistor", "R14", 790, 780, 0, { ref: "R14", value: "1K", rating: "1W", role: "Dropping resistor to the screen supply (B+2)." }),
  jn("JB2", 850, 780),
  nl("NB2b", 850, 750, 270, "B+2", "+350V"),
  p("ecap", "C10", 850, 830, 90, { ref: "C10", value: "20µF", rating: "450V", role: "Screen supply filter cap (B+2)." }),
  gnd("G19", 850, 880),
  p("resistor", "R15", 910, 780, 0, { ref: "R15", value: "10K", rating: "1W", role: "Dropping resistor to the preamp supply (B+3)." }),
  jn("JB3", 970, 780),
  nl("NB3c", 970, 750, 270, "B+3", "+330V"),
  p("ecap", "C11", 970, 830, 90, { ref: "C11", value: "20µF", rating: "450V", role: "Preamp supply filter cap (B+3)." }),
  gnd("G20", 970, 880),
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
  w("JG2.j", "V2.G1"),
  // power stage
  w("V2.G2", "NB2a.n"),
  w("V2.K", "R13.1"),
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
];

const schematic: Schematic = {
  title: "Fender Champ AA764",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 620, y: 940, width: 480, text: "6.3V winding (green): one side grounded, the other to all heaters and the pilot light. V1 (12AX7): pins 4+5 to one side, pin 9 to the other. V2 (6V6GT): pins 2 and 7." },
    { id: "a2", x: 40, y: 40, width: 760, text: "Fender notes: voltages read to ground with an electronic voltmeter, ±20%. All resistors 1/2W 10% unless specified. All capacitors at least 400V unless specified." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-champ-aa764",
  name: "Champ AA764",
  maker: "Fender",
  family: "Champ",
  code: "AA764",
  years: "1964–1970s",
  era: "Blackface",
  summary:
    "The blackface (and early silverface) Champ: two inputs, volume, treble and bass, a 12AX7 driving one cathode-biased 6V6GT and a 5Y3GT rectifier, with negative feedback from the speaker to the second stage. A small, clean-to-crunchy amp and a popular build.",
  verification: "draft",
  verificationNote:
    "Schematic transcribed from Fender's AA764 schematic (page 1). The scan is low resolution: the V1b cathode bypass cap is read as 25µF/25V and V1b cathode as +1.7V. The 5Y3 pins follow the schematic (red 320V AC leads to pins 6 and 4, yellow to 2 and 8, B+ from pin 8). The handwritten note says later models use transformers 022772 (power) and 022905 (output). Page 2 is Fender's layout drawing and is NOT transcribed in this entry yet (no wiring view). Resistors are 1/2W unless marked, as the drawing's notice says.",
  sources: [
    { file: "Amps1/Fender/Champ/AA764 BF, SF.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] },
    { file: "Amps1/Fender/Champ/AA764 BF, SF.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 5W",
    preamp: "1 × 12AX7",
    powerTubes: "1 × 6V6GT (single-ended, class A)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume, Treble, Bass",
    speaker: "Not given on the drawing; match the OT secondary",
    difficulty: 2,
    buildHours: "12–25",
    approxCost: "$350–600",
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
        title: "Tone stack",
        body: "The treble/bass network (250pF, 100K, .1µF, .047µF, 15K) is fed straight from the first stage's plate. The bass pot's wiper is tied to its lower end. Use shielded wire from the volume wiper to V1b's grid (pin 7) if the run is long.",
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
    typicalCathode: "+19V",
    typicalPlate: "+350V",
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and omit the .047µF line-to-ground cap (C8). This is a safety upgrade, not a tone mod: do it on every build." },
    { title: "Bigger speaker", body: "A 10\" or 12\" speaker in a larger cab gives much more low end than the original 8\"." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 2,
    noval: 1,
    knobs: 3,
    extra: [
      { item: "Switched input jacks (2)", qty: 2 },
      { item: "Speaker jack", qty: 1 },
      { item: "SPST AC switch", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
