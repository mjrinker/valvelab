/**
 * Fender Musicmaster Bass — transcribed from the original Fender schematic
 * (Amps1/Fender/Misc/Musicmaster Bass.pdf). Schematic only: the source has no layout page.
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
  /* ---- Inputs ---- */
  p("jacksw", "J1", 60, 200, 0, { ref: "J1", value: "Input 1", role: "Input 1 (switched jack)." }),
  p("jacksw", "J2", 60, 360, 0, { ref: "J2", value: "Input 2", role: "Input 2 (switched jack)." }),
  gnd("GS1", 90, 260),
  gnd("GS2", 90, 420),
  res("R1", 190, 200, 0, "68K", "Input 1 series resistor."),
  res("R2", 190, 360, 0, "68K", "Input 2 series resistor."),
  jn("N", 250, 200),
  p("capacitor", "C1", 320, 200, 0, { ref: "C1", value: ".0047µF", role: "Input coupling cap to the first grid." }),
  jn("JG", 370, 200),
  res("R3", 370, 300, 90, "470K", "V1a grid leak."),
  gnd("G3", 370, 350),

  /* ---- V1a ---- */
  p("triode", "V1a", 430, 200, 0, { ref: "V1a", value: "12AX7A", role: "First gain stage.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+165V", K: "+1.2V" } }),
  res("R4", 430, 290, 90, "1.5K", "V1a cathode resistor."),
  p("ecap", "C2", 490, 290, 90, { ref: "C2", value: "2µF", rating: "50V", role: "V1a cathode bypass (printed \"2 / 50\")." }),
  gnd("G4", 430, 350),
  gnd("G5", 490, 350),
  jn("JP1", 430, 130),
  res("R5", 430, 80, 90, "100K", "V1a plate load."),
  nl("NB3a", 430, 30, 270, "B+3", "+250V"),

  /* ---- Coupling, volume, tone ---- */
  p("capacitor", "C3", 500, 130, 0, { ref: "C3", value: ".01µF", role: "Coupling cap from V1a to the volume and tone controls." }),
  jn("N1", 580, 130),
  p("pot", "VR1", 640, 230, 90, { ref: "VR1", value: "250K", role: "Volume control (250K linear, Fender part 033043)." }),
  gnd("G6", 640, 350),
  res("R6", 580, 200, 90, "100K", "Tone control series resistor."),
  p("pot", "VR2", 580, 290, 90, { ref: "VR2", value: "1 MEG", role: "Tone control (1M audio, Fender part 021832): a variable resistance to ground, in series with the 100K." }),
  gnd("GT", 580, 350),
  jn("N2", 720, 230),
  p("capacitor", "C4", 720, 290, 90, { ref: "C4", value: ".02µF", role: "Tone cap from the volume wiper to ground." }),
  gnd("G7", 720, 350),

  /* ---- V1b ---- */
  p("triode", "V1b", 800, 230, 0, { ref: "V1b", value: "12AX7A", role: "Second gain stage / driver, transformer-coupled to the power tubes.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+246V", K: "+1.2V" } }),
  res("R7", 800, 320, 90, "470", "V1b cathode resistor."),
  p("ecap", "C5", 860, 320, 90, { ref: "C5", value: "10µF", rating: "25V", role: "V1b cathode bypass." }),
  gnd("G8", 800, 380),
  gnd("G9", 860, 380),
  p("xfmr", "AT", 950, 200, 0, {
    ref: "AT",
    value: "026847",
    role: "Audio (driver) transformer, Fender part 026847: primary in V1b's plate (15K DC resistance marked), center-tapped secondary to the two 6V6 grids.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "CT", "S2"], label: "Secondary" },
    ],
  }),
  nl("NB3b", 880, 290, 270, "B+3", "+250V"),

  /* ---- Push-pull power stage ---- */
  p("pentode", "V2", 1130, 150, 0, { ref: "V2", value: "6V6GTA", role: "Power tube.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+290V", K: "+16V" } }),
  p("pentode", "V3", 1130, 330, 0, { ref: "V3", value: "6V6GTA", role: "Power tube.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+290V", K: "+16V" } }),
  jn("JCT", 1020, 260),
  gnd("GCT", 1020, 310),
  res("R8", 1070, 260, 0, "220", "Shared cathode resistor for both 6V6s (bypassed by C6).", "2W"),
  nl("NK2", 1170, 210, 0, "KC", "+16V"),
  nl("NK3", 1180, 380, 0, "KC", "+16V"),
  p("ecap", "C6", 1130, 420, 90, { ref: "C6", value: "25µF", rating: "25V", role: "Shared cathode bypass." }),
  gnd("G10", 1130, 480),
  jn("JSa", 1210, 140),
  jn("JSc", 1210, 230),
  jn("JSb", 1210, 320),
  nl("NB2a", 1170, 230, 180, "B+2", "+290V"),
  res("R9", 1270, 230, 0, "1K", "Screen resistor from the output transformer center tap (B+1) to the 6V6 screens (B+2).", "1W"),
  jn("JCTo", 1330, 230),
  nl("NB1a", 1330, 300, 270, "B+1", "+295V"),
  p("xfmr", "OT", 1400, 230, 0, {
    ref: "OT",
    value: "026839",
    role: "Push-pull output transformer, Fender part 026839; center tap to B+1.",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "8Ω" },
    ],
  }),
  gnd("GO", 1470, 290),
  p("speaker", "SPK", 1560, 230, 0, { ref: "SPK", value: "8Ω", role: "Speaker, 8Ω as marked." }),
  gnd("GSP", 1510, 290),

  /* ---- Mains ---- */
  p("acin", "AC", 100, 700, 0, { ref: "AC", value: "120V 60Hz", role: "Mains cord with three conductors: BLK (line), WHT (neutral), GRN (earth to chassis)." }),
  gnd("GE", 90, 780),
  p("fuse", "F1", 200, 690, 0, { ref: "F1", value: "Thermal protector", role: "CSA thermal protector, Fender part 010872, in the black (line) lead." }),
  p("switch", "SW1", 290, 690, 0, { ref: "SW1", value: "AC switch", role: "Power switch." }),
  jn("JN", 250, 710),
  p("capacitor", "C10", 250, 770, 90, { ref: "C10", value: ".047µF", rating: "600V", role: "Line-to-chassis \"death cap\" (marked .047 / 600 VL). It can put mains voltage on the chassis if it fails: omit it in a build with a grounded cord." , deathCap: true }),
  gnd("G11", 250, 830),

  /* ---- Power transformer and rectifier ---- */
  p("xfmr", "PT", 400, 700, 0, {
    ref: "PT",
    value: "026821",
    role: "Power transformer, Fender part 026821: primary; 245V + 245V high-voltage secondary with grounded center tap; 6.3V heater winding.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "245V-245V" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
  gnd("GCT2", 490, 670),
  p("diode", "D1", 560, 650, 0, { ref: "D1", value: "1A 800V", role: "Rectifier diode (1A, 800V as marked)." }),
  p("diode", "D2", 560, 690, 0, { ref: "D2", value: "1A 800V", role: "Rectifier diode (1A, 800V as marked)." }),
  jn("JR", 620, 650),
  nl("NB1b", 620, 610, 270, "B+1", "+295V"),
  nl("NB1c", 700, 630, 270, "B+1", "+295V"),
  p("ecap", "C9", 700, 690, 90, { ref: "C9", value: "20µF", rating: "300V", role: "Reservoir cap on the rectifier output (B+1, 295V)." }),
  gnd("G12", 700, 750),
  nl("NB2b", 780, 630, 270, "B+2", "+290V"),
  p("ecap", "C8", 780, 690, 90, { ref: "C8", value: "20µF", rating: "300V", role: "Power-tube screen filter cap (B+2, 290V)." }),
  gnd("G13", 780, 750),
  nl("NB3c", 860, 630, 270, "B+3", "+250V"),
  p("ecap", "C7", 860, 690, 90, { ref: "C7", value: "20µF", rating: "300V", role: "Preamp / driver filter cap (B+3, 250V)." }),
  gnd("G14", 860, 750),
  res("R10", 960, 600, 0, "10K", "Dropping resistor from B+2 (290V) to B+3 (250V).", "1W"),
  nl("NB2c", 920, 560, 270, "B+2", "+290V"),
  nl("NB3d", 1000, 560, 270, "B+3", "+250V"),
  jn("JH", 480, 740),
  gnd("GH", 480, 720),
  p("block", "HT", 580, 740, 0, { ref: "HT", value: "to heaters", role: "6.3V to the heaters of V1, V2 and V3.", blockPins: [{ name: "h", side: "L", label: "6.3V" }] }),
  p("lamp", "LP", 480, 800, 90, { ref: "LP", value: "#47", role: "Pilot lamp (#47), across the 6.3V winding." }),
  gnd("GL", 480, 860),
];

wn = 0;
const wires: Wire[] = [
  // inputs
  w("J1.T", "R1.1"),
  w("J1.S", "GS1.g"),
  w("J1.SW", "GS1.g", { via: [[120, 180], [120, 250], [90, 250]] }),
  w("J2.T", "R2.1"),
  w("J2.S", "GS2.g"),
  w("J2.SW", "GS2.g", { via: [[120, 340], [120, 410], [90, 410]] }),
  w("R1.2", "N.j"),
  w("R2.2", "N.j", { via: [[250, 360]] }),
  w("N.j", "C1.1"),
  w("C1.2", "JG.j"),
  w("JG.j", "V1a.G"),
  w("JG.j", "R3.1"),
  w("R3.2", "G3.g"),
  // V1a
  w("V1a.K", "R4.1"),
  w("R4.1", "C2.+", { via: [[490, 260]] }),
  w("R4.2", "G4.g"),
  w("C2.-", "G5.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R5.2"),
  w("R5.1", "NB3a.n"),
  w("JP1.j", "C3.1"),
  w("C3.2", "N1.j"),
  // volume / tone
  w("N1.j", "VR1.cw", { via: [[640, 130]] }),
  w("VR1.ccw", "G6.g"),
  w("VR1.w", "N2.j"),
  w("N1.j", "R6.1"),
  w("R6.2", "VR2.cw"),
  w("VR2.ccw", "GT.g"),
  w("VR2.w", "GT.g", { via: [[620, 290], [620, 340], [580, 340]] }),
  w("N2.j", "C4.1"),
  w("C4.2", "G7.g"),
  w("N2.j", "V1b.G"),
  // V1b
  w("V1b.K", "R7.1"),
  w("R7.1", "C5.+", { via: [[860, 290]] }),
  w("R7.2", "G8.g"),
  w("C5.-", "G9.g"),
  w("V1b.P", "AT.P1"),
  w("AT.P2", "NB3b.n", { via: [[880, 210]] }),
  w("AT.S1", "V2.G1", { via: [[1050, 180], [1050, 150]] }),
  w("AT.S2", "V3.G1", { via: [[1030, 220], [1030, 330]] }),
  w("AT.CT", "JCT.j", { via: [[1020, 200]] }),
  w("JCT.j", "GCT.g"),
  // power stage
  w("JCT.j", "R8.1"),
  w("R8.2", "V2.K", { via: [[1130, 260]] }),
  w("V2.K", "NK2.n", { via: [[1130, 210]] }),
  w("V3.K", "C6.+"),
  w("V3.K", "NK3.n", { via: [[1130, 380]] }),
  w("C6.-", "G10.g"),
  w("V2.G2", "JSa.j"),
  w("JSa.j", "JSc.j"),
  w("JSc.j", "JSb.j"),
  w("JSb.j", "V3.G2"),
  w("JSc.j", "NB2a.n"),
  w("JSc.j", "R9.1"),
  w("R9.2", "JCTo.j"),
  w("JCTo.j", "OT.CT"),
  w("JCTo.j", "NB1a.n"),
  w("V2.P", "OT.P1", { via: [[1130, 80], [1290, 80], [1290, 210]] }),
  w("V3.P", "OT.P2", { via: [[1290, 290], [1290, 250]] }),
  w("OT.S1", "SPK.+"),
  w("OT.S2", "GO.g", { via: [[1470, 240]] }),
  w("SPK.-", "GSP.g"),
  // mains
  w("AC.L", "F1.1"),
  w("F1.2", "SW1.1"),
  w("SW1.2", "PT.P1"),
  w("AC.N", "JN.j"),
  w("JN.j", "PT.P2"),
  w("JN.j", "C10.1"),
  w("C10.2", "G11.g"),
  w("AC.E", "GE.g"),
  // rectifier and supply
  w("PT.HV1", "D1.a"),
  w("PT.HV2", "D2.a"),
  w("PT.HVCT", "GCT2.g"),
  w("D1.k", "JR.j"),
  w("D2.k", "JR.j", { via: [[620, 690]] }),
  w("JR.j", "NB1b.n"),
  w("NB1c.n", "C9.+"),
  w("C9.-", "G12.g"),
  w("NB2b.n", "C8.+"),
  w("C8.-", "G13.g"),
  w("NB3c.n", "C7.+"),
  w("C7.-", "G14.g"),
  w("NB2c.n", "R10.1", { via: [[920, 600]] }),
  w("R10.2", "NB3d.n", { via: [[1000, 600]] }),
  // heaters
  w("PT.H1", "GH.g"),
  w("PT.H2", "JH.j"),
  w("JH.j", "HT.h"),
  w("JH.j", "LP.1"),
  w("LP.2", "GL.g"),
];

const schematic: Schematic = {
  title: "Fender Musicmaster Bass",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 560, y: 790, width: 420, text: "6.3V winding feeds the heaters of V1, V2 and V3 and the #47 pilot lamp; its other end is grounded. No heater pin numbers are printed: use the standard 12AX7 (pins 4+5 hot, 9 ground) and 6V6 (pin 7 hot, pin 2 ground) wiring." },
    { id: "a2", x: 60, y: 460, width: 360, text: "Tube pin numbers are not printed on the source; standard 12AX7 and 6V6GT pin numbers are shown. Both 245V halves of the HV secondary feed 1A 800V diodes; the center tap is grounded." },
  ],
};

const entry: AmpEntry = {
  slug: "fender-musicmaster-bass",
  name: "Musicmaster Bass",
  maker: "Fender",
  family: "Musicmaster Bass",
  code: "026821",
  era: "Silverface",
  summary:
    "A compact two-input bass amp: a 12AX7 gain stage into volume and a simple tone control, a second 12AX7 half driving a push-pull pair of 6V6GTA tubes through an audio (driver) transformer, solid-state diode rectification and a three-wire grounded cord with a thermal protector.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a small, low-resolution scan with no layout page. Uncertain: the V1a cathode bypass reads \"2 / 50\" (read as 2µF 50V); the input jack switch contacts and sleeves (both read as grounded; the drawing is ambiguous where the jack springs join); the tone network (read as 100K in series with the 1M pot, wiper and one end to ground, with .02µF from the volume wiper to ground); the cathode-resistor and screen wiring around the 220Ω/1K (read as both screens fed from the 290V node and 1K to the OT center tap). No tube pin numbers are printed: standard 12AX7/6V6 pins used. Model code field uses the power transformer part number since the drawing shows no model code. Years not shown on the source. Output transformer secondary shown 8Ω as marked at the speaker; check every value against the source before ordering parts.",
  sources: [{ file: "Amps1/Fender/Misc/Musicmaster Bass.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "Not marked (2 × 6V6GTA, push-pull)",
    preamp: "1 × 12AX7A",
    powerTubes: "2 × 6V6GTA (push-pull)",
    rectifier: "Solid-state (2 × 1A 800V diodes)",
    bias: "cathode",
    controls: "Volume, Tone; AC switch; 2 inputs",
    speaker: "8Ω",
    difficulty: 3,
    buildHours: "20–30",
    approxCost: "$450–700",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "6V6GTA",
    powerTubeCount: 2,
    board: "eyelet",
    deathCap: true,
    extraSteps: [
      { title: "Driver transformer", body: "V1b's plate feeds the primary of the audio transformer (026847); its center-tapped secondary goes to the two 6V6 grids with the center tap grounded." },
      { title: "Cathode bias", body: "Both 6V6 cathodes share one 220Ω 2W resistor bypassed by 25µF/25V. The screens are fed from the 290V node and the output transformer center tap through 1K from the 295V rectifier node." },
    ],
    finalNotes: "The source shows a three-wire cord (BLK, WHT, GRN) with a thermal protector and the AC switch in the black lead. The .047µF line-to-chassis cap is a death cap: omit it with a grounded cord.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6V6GT",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 220,
    sharedCathodeResistor: true,
    typicalCathode: "+16V",
    typicalPlate: "about +290V",
  }),
  mods: [],
  extraBom: standardHardware({ board: "eyelet", octal: 2, noval: 1, knobs: 2, extra: [{ item: "Switched input jacks (2)", qty: 2 }, { item: "Pilot lamp #47 and holder", qty: 1 }] }),
  schematic,
};

export default entry;
