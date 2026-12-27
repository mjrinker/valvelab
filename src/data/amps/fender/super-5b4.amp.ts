/**
 * Fender Super 5B4: transcribed from Amps1/Fender/Super/5B4 V1 [layout].pdf (page 1).
 * The document is a factory layout only: the schematic here is traced from it, arranged like the 5C4's.
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { Layout, LayoutWire, WireColor } from "@/lib/layout/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

let wn = 0;
const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({ id, kind, x, y, rot, ...extra });
const w = (a: string, b: string, extra: Partial<Wire> = {}): Wire => ({ id: `w${++wn}`, a, b, ...extra });
const gnd = (id: string, x: number, y: number) => p("ground", id, x, y, 0);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string, voltage?: string) =>
  p("netlabel", id, x, y, rot, { label, voltages: voltage ? { net: voltage } : undefined });

const parts: Part[] = [
  /* ---- Channel 1 (V1: two inputs, plates in parallel) ---- */
  p("jacksw", "J1", 60, 200, 0, { ref: "J1", value: "In 1", role: "Input 1, first channel. Its switch contact grounds the tip when nothing is plugged in." }),
  gnd("G1", 100, 220),
  jn("JGV1a", 250, 200),
  gnd("G2", 100, 180),
  p("capacitor", "C1", 170, 200, 0, { ref: "C1", value: ".05µF", rating: "600V", role: "Input coupling cap: the first stage runs grid-leak bias, so the grid needs DC blocking." }),
  p("resistor", "R1", 250, 250, 90, { ref: "R1", value: "5 MEG", role: "Grid-leak resistor: with the cathode grounded, grid current through it sets the bias." }),
  gnd("G3", 250, 300),
  p("triode", "V1a", 360, 200, 0, { ref: "V1a", value: "6SC7", role: "First gain stage, first channel, input 1. The two plates of V1 are tied together, so the halves mix the two inputs.", pinNums: { P: "5", G: "4", K: "6" }, voltages: { P: "+70V", G: "-.9V" } }),
  gnd("G4", 360, 260),
  p("jacksw", "J2", 60, 400, 0, { ref: "J2", value: "In 2", role: "Input 2, first channel. Its switch contact grounds the tip when nothing is plugged in." }),
  gnd("G5", 100, 420),
  jn("JGV1b", 250, 400),
  gnd("G6", 100, 380),
  p("capacitor", "C2", 170, 400, 0, { ref: "C2", value: ".05µF", rating: "600V", role: "Input coupling cap: the first stage runs grid-leak bias, so the grid needs DC blocking." }),
  p("resistor", "R2", 250, 450, 90, { ref: "R2", value: "5 MEG", role: "Grid-leak resistor: with the cathode grounded, grid current through it sets the bias." }),
  gnd("G7", 250, 500),
  p("triode", "V1b", 360, 400, 0, { ref: "V1b", value: "6SC7", role: "First gain stage, first channel, input 2. The two plates of V1 are tied together, so the halves mix the two inputs.", pinNums: { P: "2", G: "3", K: "6" }, voltages: { P: "+70V", G: "-.9V" } }),
  gnd("G8", 360, 460),
  jn("JPV1", 440, 160),
  p("resistor", "R5", 440, 110, 90, { ref: "R5", value: "250K", role: "Plate load for both halves of V1." }),
  nl("N9", 440, 50, 270, "B+3", "+260V"),
  p("capacitor", "C5", 520, 160, 0, { ref: "C5", value: ".05µF", rating: "600V", role: "Coupling cap from V1 to its volume's wiper." }),
  p("pot", "VR1", 660, 160, 270, { ref: "VR1", value: "1 MEG", role: "Volume, first channel. Signal enters on the wiper; the outer lug is the mixed output." }),
  jn("JV1", 580, 160),
  gnd("G10", 620, 120),

  /* ---- Channel 2 (V2: two inputs, plates in parallel) ---- */
  p("jacksw", "J3", 60, 660, 0, { ref: "J3", value: "In 1", role: "Input 1, second channel. Its switch contact grounds the tip when nothing is plugged in." }),
  gnd("G11", 100, 680),
  jn("JGV2a", 250, 660),
  gnd("G12", 100, 640),
  p("capacitor", "C3", 170, 660, 0, { ref: "C3", value: ".05µF", rating: "600V", role: "Input coupling cap: the first stage runs grid-leak bias, so the grid needs DC blocking." }),
  p("resistor", "R3", 250, 710, 90, { ref: "R3", value: "5 MEG", role: "Grid-leak resistor: with the cathode grounded, grid current through it sets the bias." }),
  gnd("G13", 250, 760),
  p("triode", "V2a", 360, 660, 0, { ref: "V2a", value: "6SC7", role: "First gain stage, second channel, input 1. The two plates of V2 are tied together, so the halves mix the two inputs.", pinNums: { P: "5", G: "4", K: "6" }, voltages: { P: "+70V", G: "-.9V" } }),
  gnd("G14", 360, 720),
  p("jacksw", "J4", 60, 860, 0, { ref: "J4", value: "In 2", role: "Input 2, second channel. Its switch contact grounds the tip when nothing is plugged in." }),
  gnd("G15", 100, 880),
  jn("JGV2b", 250, 860),
  gnd("G16", 100, 840),
  p("capacitor", "C4", 170, 860, 0, { ref: "C4", value: ".05µF", rating: "600V", role: "Input coupling cap: the first stage runs grid-leak bias, so the grid needs DC blocking." }),
  p("resistor", "R4", 250, 910, 90, { ref: "R4", value: "5 MEG", role: "Grid-leak resistor: with the cathode grounded, grid current through it sets the bias." }),
  gnd("G17", 250, 960),
  p("triode", "V2b", 360, 860, 0, { ref: "V2b", value: "6SC7", role: "First gain stage, second channel, input 2. The two plates of V2 are tied together, so the halves mix the two inputs.", pinNums: { P: "2", G: "3", K: "6" }, voltages: { P: "+70V", G: "-.9V" } }),
  gnd("G18", 360, 920),
  jn("JPV2", 440, 620),
  p("resistor", "R6", 440, 570, 90, { ref: "R6", value: "250K", role: "Plate load for both halves of V2." }),
  nl("N19", 440, 510, 270, "B+3", "+260V"),
  p("capacitor", "C6", 520, 620, 0, { ref: "C6", value: ".05µF", rating: "600V", role: "Coupling cap from V2 to its volume's wiper." }),
  p("pot", "VR2", 660, 620, 270, { ref: "VR2", value: "1 MEG", role: "Volume, second channel. Signal enters on the wiper; the outer lug is the mixed output.", mirror: true }),
  gnd("G20", 660, 670),

  /* ---- Tone control and mix ---- */
  jn("JM", 660, 330),
  p("capacitor", "C7", 580, 230, 90, { ref: "C7", value: ".0005µF", role: "Treble cap from the first channel's volume wiper to the tone control." }),
  p("pot", "VR3", 580, 330, 90, { ref: "VR3", value: "1 MEG", role: "Tone control: one end to the first channel through .0005µF, the other to ground through .01µF, wiper to the mixed signal." }),
  p("capacitor", "C8", 580, 420, 90, { ref: "C8", value: ".01µF", rating: "600V", role: "Tone control cap to ground." }),
  gnd("G21", 580, 470),

  /* ---- V3: second stage and paraphase inverter ---- */
  p("triode", "V3a", 900, 330, 0, { ref: "V3a", value: "6SC7", role: "Second gain stage, fed by both channels; drives the upper 6L6G.", pinNums: { P: "5", G: "4", K: "6" }, voltages: { P: "+160V", K: "+2V" } }),
  p("triode", "V3b", 900, 560, 180, { mirror: true, ref: "V3b", value: "6SC7", role: "Paraphase inverter: amplifies a fraction of the upper output, taken from the grid-resistor divider, and inverts it for the lower output tube.", pinNums: { P: "2", G: "3", K: "6" }, voltages: { P: "+160V", K: "+2V" } }),
  jn("JK3", 900, 440),
  jn("JKR", 820, 440),
  p("resistor", "R7", 820, 490, 90, { ref: "R7", value: "2500", role: "Cathode resistor shared by both halves of V3." }),
  p("ecap", "C9", 740, 490, 90, { ref: "C9", value: "25µF", rating: "25V", role: "V3 cathode bypass." }),
  gnd("G22", 820, 540),
  gnd("G23", 740, 540),
  jn("JX1", 1000, 260),
  jn("JX2", 1000, 630),
  p("capacitor", "C10", 1000, 400, 90, { ref: "C10", value: ".0001µF", rating: "1000V", role: "Between V3's plates." }),
  jn("JP3", 1080, 260),
  jn("JP4", 1080, 630),
  jn("JB3p", 1080, 430),
  p("resistor", "R8", 1080, 340, 90, { ref: "R8", value: "250K", role: "V3a plate load." }),
  p("resistor", "R9", 1080, 550, 90, { ref: "R9", value: "250K", role: "V3b plate load." }),
  nl("N24", 1110, 430, 0, "B+3", "+260V"),
  p("capacitor", "C11", 1180, 260, 0, { ref: "C11", value: ".05µF", rating: "600V", role: "Coupling cap from V3a to the upper output grid." }),
  p("capacitor", "C12", 1180, 630, 0, { ref: "C12", value: ".05µF", rating: "600V", role: "Coupling cap from V3b to the lower output grid." }),
  jn("JG4", 1300, 260),
  jn("JG5", 1300, 630),
  jn("JTAP", 1300, 370),
  jn("JGD", 1300, 480),
  p("resistor", "R11", 1300, 320, 90, { ref: "R11", value: "250K", role: "Upper grid resistor; top of the paraphase divider." }),
  p("resistor", "R12", 1300, 420, 90, { ref: "R12", value: "7000", role: "Bottom of the paraphase divider, to ground: sets how much signal V3b gets." }),
  p("resistor", "R13", 1300, 550, 90, { ref: "R13", value: "250K", role: "Lower grid resistor to ground." }),
  gnd("G25", 1360, 500),

  /* ---- Output stage ---- */
  p("pentode", "V4", 1520, 260, 0, { ref: "V4", value: "6L6G", role: "Push-pull output tube, cathode biased.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { K: "+24V" } }),
  p("pentode", "V5", 1520, 630, 180, { ref: "V5", value: "6L6G", mirror: true, role: "Push-pull output tube, cathode biased.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { K: "+24V" } }),
  jn("JKO", 1520, 440),
  jn("JKC", 1590, 440),
  p("resistor", "R14", 1590, 490, 90, { ref: "R14", value: "250", rating: "10W", role: "Shared cathode (bias) resistor for both output tubes." }),
  p("ecap", "C13", 1670, 490, 90, { ref: "C13", value: "25µF", rating: "25V", role: "Cathode bypass for the output tubes." }),
  gnd("G26", 1590, 540),
  gnd("G27", 1670, 540),
  jn("JS2G", 1760, 250),
  nl("N28", 1760, 220, 270, "B+2", "+300V"),
  p("xfmr", "OT", 1980, 440, 0, { ref: "OT", value: "Not given", rating: "push-pull", role: "Push-pull output transformer, mounted at the speaker: the drawing only shows its three primary leads, marked \"to speaker\".", windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Secondary" }] }),
  nl("N29", 1870, 440, 180, "B+1", "+350V"),
  p("speaker", "SPK", 2160, 440, 0, { ref: "SPK", value: "Speaker", role: "The speaker. The drawing only marks the leads \"to speaker\": the output transformer sits there, so its secondary is not shown." }),

  /* ---- Mains ---- */
  p("block", "AC", 80, 1240, 0, { ref: "AC", value: "Power cord", role: "Original mains input with a 2-prong cord. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", blockPins: [{ name: "L", side: "R", label: "line" }, { name: "N", side: "R", label: "neutral" }] }),
  p("switch", "SW1", 500, 1200, 0, { ref: "SW1", value: "AC switch", role: "Power switch." }),
  p("fuse", "F1", 400, 1280, 0, { ref: "F1", value: "2 AMP", role: "Mains fuse." }),
  jn("JDC", 480, 1280),
  p("capacitor", "C14", 480, 1330, 90, { ref: "C14", value: ".01µF", rating: "600V", role: "Line-to-chassis \"death cap\" (after the fuse). It can put mains voltage on the chassis: leave it out of a modern build with a grounded cord." }),
  gnd("GDC", 480, 1380),

  /* ---- Power transformer and rectifier ---- */
  p("xfmr", "PT", 680, 1260, 0, { ref: "PT", value: "140 mA, 700V", role: "Power transformer (drawn as \"140 mills, 700 volt secondary\"): 5V rectifier winding, 700V center-tapped HV secondary, and a 6.3V heater winding with one side grounded.", windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["F1", "F2"], label: "5V" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "6.3V" }] }),
  p("rectifier", "V6", 1000, 1220, 180, { ref: "V6", value: "5U4G", role: "Full-wave rectifier; B+ is taken from the filament.", pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" } }),
  p("ground", "G30", 760, 1260, 270),
  p("ground", "G31", 760, 1310, 270),
  p("lamp", "PL1", 800, 1370, 90, { ref: "PL1", value: "Pilot light", role: "Pilot light (\"dial lite\") on the 6.3V heater line." }),
  gnd("G32", 800, 1420),

  /* ---- Filter string ---- */
  jn("JB1", 1130, 1080),
  nl("N33", 1130, 1050, 270, "B+1", "+350V"),
  p("ecap", "C16", 1130, 1130, 90, { ref: "C16", value: "20µF", rating: "450V", role: "First filter cap (B+1 feeds the OT center tap)." }),
  gnd("G34", 1130, 1180),
  p("resistor", "R15", 1200, 1080, 0, { ref: "R15", value: "10K", role: "Dropping resistor to the screen supply (B+2)." }),
  jn("JB2", 1270, 1080),
  nl("N35", 1270, 1050, 270, "B+2", "+300V"),
  p("ecap", "C18", 1270, 1130, 90, { ref: "C18", value: "20µF", rating: "450V", role: "Screen supply filter cap (B+2)." }),
  gnd("G36", 1270, 1180),
  p("resistor", "R16", 1340, 1080, 0, { ref: "R16", value: "10K", role: "Dropping resistor to the preamp supply (B+3)." }),
  jn("JB3", 1410, 1080),
  nl("N37", 1410, 1050, 270, "B+3", "+260V"),
  p("ecap", "C19", 1410, 1130, 90, { ref: "C19", value: "20µF", rating: "450V", role: "Preamp supply filter cap (B+3)." }),
  gnd("G38", 1410, 1180),
];

const wires: Wire[] = [
  // channel 1 (v1: two inputs, plates in parallel)
  w("J1.S", "G1.g"),
  w("J1.SW", "G2.g"),
  w("J1.T", "C1.1"),
  w("C1.2", "JGV1a.j"),
  w("JGV1a.j", "R1.1"),
  w("R1.2", "G3.g"),
  w("JGV1a.j", "V1a.G"),
  w("V1a.K", "G4.g"),
  w("J2.S", "G5.g"),
  w("J2.SW", "G6.g"),
  w("J2.T", "C2.1"),
  w("C2.2", "JGV1b.j"),
  w("JGV1b.j", "R2.1"),
  w("R2.2", "G7.g"),
  w("JGV1b.j", "V1b.G"),
  w("V1b.K", "G8.g"),
  w("V1a.P", "JPV1.j"),
  w("V1b.P", "JPV1.j", { via: [[360, 340], [440, 340]] }),
  w("JPV1.j", "R5.2"),
  w("R5.1", "N9.n"),
  w("JPV1.j", "C5.1"),
  w("C5.2", "JV1.j"),
  w("JV1.j", "VR1.w"),
  w("VR1.ccw", "G10.g", { via: [[660, 110], [620, 110]] }),
  // channel 2 (v2: two inputs, plates in parallel)
  w("J3.S", "G11.g"),
  w("J3.SW", "G12.g"),
  w("J3.T", "C3.1"),
  w("C3.2", "JGV2a.j"),
  w("JGV2a.j", "R3.1"),
  w("R3.2", "G13.g"),
  w("JGV2a.j", "V2a.G"),
  w("V2a.K", "G14.g"),
  w("J4.S", "G15.g"),
  w("J4.SW", "G16.g"),
  w("J4.T", "C4.1"),
  w("C4.2", "JGV2b.j"),
  w("JGV2b.j", "R4.1"),
  w("R4.2", "G17.g"),
  w("JGV2b.j", "V2b.G"),
  w("V2b.K", "G18.g"),
  w("V2a.P", "JPV2.j"),
  w("V2b.P", "JPV2.j", { via: [[360, 800], [440, 800]] }),
  w("JPV2.j", "R6.2"),
  w("R6.1", "N19.n"),
  w("JPV2.j", "C6.1"),
  w("C6.2", "VR2.w"),
  w("VR2.ccw", "G20.g"),
  // tone control and mix
  w("VR1.cw", "JM.j"),
  w("JV1.j", "C7.1"),
  w("C7.2", "VR3.cw"),
  w("VR3.w", "JM.j"),
  w("VR3.ccw", "C8.1"),
  w("C8.2", "G21.g"),
  w("JM.j", "VR2.cw"),
  w("JM.j", "V3a.G"),
  // v3: second stage and paraphase inverter
  w("V3a.K", "JK3.j"),
  w("JK3.j", "V3b.K"),
  w("JK3.j", "JKR.j"),
  w("JKR.j", "R7.1"),
  w("JKR.j", "C9.+", { route: "hv" }),
  w("R7.2", "G22.g"),
  w("C9.-", "G23.g"),
  w("V3a.P", "JX1.j", { route: "vh" }),
  w("V3b.P", "JX2.j", { route: "vh" }),
  w("JX1.j", "C10.1"),
  w("C10.2", "JX2.j"),
  w("JX1.j", "JP3.j"),
  w("JX2.j", "JP4.j"),
  w("JP3.j", "R8.1"),
  w("R8.2", "JB3p.j"),
  w("JB3p.j", "R9.1"),
  w("R9.2", "JP4.j"),
  w("JB3p.j", "N24.n"),
  w("JP3.j", "C11.1"),
  w("JP4.j", "C12.1"),
  w("C11.2", "JG4.j"),
  w("C12.2", "JG5.j"),
  w("JG4.j", "R11.1"),
  w("R11.2", "JTAP.j"),
  w("JTAP.j", "R12.1"),
  w("R12.2", "JGD.j"),
  w("JGD.j", "R13.1"),
  w("R13.2", "JG5.j"),
  w("JGD.j", "G25.g", { route: "hv" }),
  w("V3b.G", "JTAP.j", { via: [[850, 560], [850, 700], [1240, 700], [1240, 370]] }),
  // output stage
  w("JG4.j", "V4.G1"),
  w("JG5.j", "V5.G1"),
  w("V4.K", "JKO.j"),
  w("JKO.j", "V5.K"),
  w("JKO.j", "JKC.j"),
  w("JKC.j", "R14.1"),
  w("JKC.j", "C13.+", { route: "hv" }),
  w("R14.2", "G26.g"),
  w("C13.-", "G27.g"),
  w("V4.G2", "JS2G.j"),
  w("V5.G2", "JS2G.j", { route: "hv" }),
  w("JS2G.j", "N28.n"),
  w("V4.P", "OT.P1", { via: [[1520, 150], [1900, 150], [1900, 420]] }),
  w("V5.P", "OT.P2", { via: [[1520, 740], [1900, 740], [1900, 460]] }),
  w("OT.CT", "N29.n"),
  w("OT.S1", "SPK.+", { via: [[2090, 430], [2090, 420]] }),
  w("OT.S2", "SPK.-", { via: [[2090, 450], [2090, 460]] }),
  // mains
  w("AC.L", "SW1.1", { via: [[200, 1230], [200, 1200]] }),
  w("AC.N", "F1.1", { via: [[240, 1250], [240, 1280]] }),
  w("F1.2", "JDC.j"),
  w("JDC.j", "C14.1"),
  w("C14.2", "GDC.g"),
  // power transformer and rectifier
  w("SW1.2", "PT.P1", { via: [[600, 1200], [600, 1250]] }),
  w("JDC.j", "PT.P2", { via: [[600, 1280], [600, 1270]] }),
  w("PT.F1", "V6.F1", { via: [[1010, 1190]] }),
  w("PT.F2", "V6.F2", { via: [[760, 1210], [760, 1160], [990, 1160]] }),
  w("PT.HV1", "V6.P2", { via: [[980, 1240]] }),
  w("PT.HV2", "V6.P1", { via: [[1020, 1280]] }),
  w("PT.HVCT", "G30.g"),
  w("PT.H1", "G31.g"),
  w("PT.H2", "PL1.1", { via: [[800, 1330]] }),
  w("PL1.2", "G32.g"),
  // filter string
  w("V6.F2", "JB1.j", { via: [[990, 1080]] }),
  w("JB1.j", "N33.n"),
  w("JB1.j", "C16.+"),
  w("C16.-", "G34.g"),
  w("JB1.j", "R15.1"),
  w("R15.2", "JB2.j"),
  w("JB2.j", "N35.n"),
  w("JB2.j", "C18.+"),
  w("C18.-", "G36.g"),
  w("JB2.j", "R16.1"),
  w("R16.2", "JB3.j"),
  w("JB3.j", "N37.n"),
  w("JB3.j", "C19.+"),
  w("C19.-", "G38.g"),
];

const schematic: Schematic = {
  title: "Fender Super 5B4",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 40, y: -40, width: 720, text: "No Fender schematic exists in the source: this one is traced from the layout drawing, with the voltages printed there. The output transformer secondary and the speaker are not on the drawing." },
    { id: "a2", x: 1130, y: 1280, width: 560, text: "6.3V winding (PT H2) feeds all heaters and the dial lite; H1 is grounded. Pin 7 of every tube goes to H2. 6L6G: pin 2 to ground. 6SC7: pin 8 has to go to ground (not drawn)." },
  ],
};

/* ======================= Layout (positions off the factory drawing, inches at 100 dpi) ======================= */

let ln = 0;
const lw = (a: string, b: string, color: WireColor, extra: Partial<LayoutWire> = {}): LayoutWire => ({ id: `L${++ln}`, a, b, color, ...extra });
const UNDER = "Dashed on the drawing: runs under the board.";

const MB = {
  // top row
  tC16: [10.25, 7.4], // ground end, first 20 MFD
  tC18: [11.95, 7.45], // ground end, second 20 MFD
  tC19: [13.65, 7.45], // ground end, third 20 MFD
  tGK: [15.6, 7.5], // ground: 6L6 cathode parts, 250K
  tG5: [17.1, 7.5], // V5 grid: .05, 250K
  tB3a: [17.95, 7.5], // +260: V3 plate loads
  tG4: [18.85, 7.5], // V4 grid: .05, 250K
  tGK3: [20.55, 7.5], // ground: V3 cathode parts, 7000
  tMIX: [21.2, 7.75], // mixed signal, through the board
  tC5: [21.85, 7.5], // .05 to the first volume
  tB3b: [22.5, 7.5], // +260: V1 and V2 plate loads
  tC6: [23.1, 7.5], // .05 to the second volume
  tC2: [24.2, 7.5],
  tG1: [24.85, 7.55], // ground: V1 grid leaks
  tC1: [25.4, 7.45],
  tC4: [26.55, 7.45],
  tG2: [27.8, 7.55], // ground: V2 grid leaks and cathodes
  tC3: [28.45, 7.5],
  // bottom row
  bB1: [10.2, 12.1],
  bB2: [11.9, 12.15],
  bB3: [13.7, 12.2],
  bG5: [14.25, 12.2], // V5 grid lead
  bG4: [14.6, 12.15], // V4 grid lead
  bK: [15.4, 12.2], // 6L6 cathodes
  bP3b: [17.2, 12.25], // V3b plate
  bP3a: [18.8, 12.2], // V3a plate
  bTAP: [19.75, 12.2], // paraphase tap
  bK3: [20.6, 12.25], // V3 cathode
  bMIX: [21.2, 12.0],
  bP1: [21.85, 12.25], // V1 plates
  bP2: [23.1, 12.3], // V2 plates
  bG1b: [24.25, 12.3],
  bG1a: [25.6, 12.3],
  bG2b: [27.25, 12.35],
  bKV: [28.0, 12.15], // V2 cathode lead to ground
  bG2a: [28.45, 12.35],
} as Record<string, [number, number]>;

const pt = (x: number, y: number): [number, number] => [x, y];
const jack = (id: string, x: number) => ({
  id, kind: "generic" as const, label: "Input", x, y: 4.1, w: 0.5, h: 2.7, part: id,
  terminals: { tip: pt(0, 1.35), sw: pt(-0.25, 0.15), sleeve: pt(0.25, -0.8) },
  pinMap: { tip: `${id}.T`, sw: `${id}.SW`, sleeve: `${id}.S` },
});
const lug = (id: string, x: number, y: number, label = "Ground") => ({ id, kind: "groundlug" as const, label, x, y, pinMap: {} });
const pot = (id: string, label: string, x: number) => ({
  id, kind: "generic" as const, label, shape: "circle" as const, x, y: 4.25, w: 1.55, part: id,
  terminals: { ccw: pt(-0.57, -0.63), w: pt(0, -0.85), cw: pt(0.55, -0.62) },
  pinMap: { ccw: `${id}.ccw`, w: `${id}.w`, cw: `${id}.cw` },
});
const socket = (id: string, label: string, part: string, x: number, pinMap: Record<string, string>) => ({ id, kind: "octal" as const, label, x, y: 15.45, rot: 202.5, part, pinMap });

const layout: Layout = {
  title: "Fender Super Amp (5B4) layout",
  source: { kind: "manufacturer", maker: "Fender", reference: 'Fender "Super Amp" layout drawing (Amps1/Fender/Super/5B4 V1 [layout].pdf, page 1)' },
  notToScale: true,
  chassis: {
    x: 0.65, y: 2.4, w: 29.1, h: 14.85,
    folds: [{ y: 5.85 }, { y: 13.75 }],
    panels: [
      { x: 9.2, y: 5.6, label: "Control panel" },
      { x: 0.9, y: 6.3, label: "Chassis pan" },
      { x: 7.3, y: 14.15, label: "Tube panel" },
    ],
    rearLabel: "Controls & jacks (top of drawing)",
    frontLabel: "Tube sockets (bottom of drawing)",
  },
  boards: [{ id: "MB", kind: "eyelet", label: "Eyelet board", rect: [9.0, 7.2, 20.55, 5.3], terminals: MB }],
  fixtures: [
    socket("V6", "5U4G", "V6", 5.73, { "2": "V6.F1", "4": "V6.P1", "6": "V6.P2", "8": "V6.F2" }),
    socket("V5", "6L6G", "V5", 10.0, { "3": "V5.P", "4": "V5.G2", "5": "V5.G1", "8": "V5.K" }),
    socket("V4", "6L6G", "V4", 14.35, { "3": "V4.P", "4": "V4.G2", "5": "V4.G1", "8": "V4.K" }),
    socket("V3", "6SC7", "V3a", 19.85, { "2": "V3b.P", "3": "V3b.G", "4": "V3a.G", "5": "V3a.P", "6": "V3a.K" }),
    socket("V1", "6SC7", "V1a", 23.2, { "2": "V1b.P", "3": "V1b.G", "4": "V1a.G", "5": "V1a.P", "6": "V1a.K" }),
    socket("V2", "6SC7", "V2a", 26.6, { "2": "V2b.P", "3": "V2b.G", "4": "V2a.G", "5": "V2a.P", "6": "V2a.K" }),
    {
      id: "PT", kind: "transformer", label: "Transformer: 140 mills, 700 volt secondary", shape: "circle", x: 4.85, y: 9.8, w: 1.35, part: "PT",
      leads: [
        { name: "blk1", color: "black", label: "black (primary, to fuse)", at: [-0.2, -0.65] },
        { name: "blk2", color: "black", label: "black (primary, to AC switch)", at: [0.1, -0.67] },
        { name: "grn2", color: "green", label: "green (6.3V, to dial lite)", at: [0.4, -0.55] },
        { name: "grn1", color: "green", label: "green (6.3V, grounded side)", at: [-0.6, 0.3] },
        { name: "redyel", color: "redyellow", label: "red & yellow (HV center tap)", at: [-0.45, 0.5] },
        { name: "yel1", color: "yellow", label: "yellow (5V)", at: [-0.15, 0.66] },
        { name: "yel2", color: "yellow", label: "yellow (5V)", at: [0.08, 0.67] },
        { name: "red1", color: "red", label: "red (HV)", at: [0.28, 0.61] },
        { name: "red2", color: "red", label: "red (HV)", at: [0.48, 0.47] },
      ],
      pinMap: { blk1: "PT.P2", blk2: "PT.P1", grn1: "PT.H1", grn2: "PT.H2", redyel: "PT.HVCT", red1: "PT.HV2", red2: "PT.HV1", yel1: "PT.F1", yel2: "PT.F2" },
    },
    { id: "SPa", kind: "joint", label: "To speaker", x: 8.4, y: 13.1, pinMap: { j: "OT.P2" } },
    { id: "SPb", kind: "joint", label: "To speaker", x: 13.2, y: 13.3, pinMap: { j: "OT.P1" } },
    { id: "SPc", kind: "joint", label: "To speaker (B+)", x: 7.0, y: 16.95, pinMap: { j: "OT.CT" } },
    pot("VR3", "1 MEG (tone)", 14.35),
    pot("VR1", "1 MEG (volume)", 16.95),
    pot("VR2", "1 MEG (volume)", 19.5),
    jack("J2", 23.1),
    jack("J1", 24.5),
    jack("J4", 26.05),
    jack("J3", 27.5),
    { id: "F1", kind: "generic", label: "2 amp fuse", shape: "circle", x: 3.2, y: 4.15, w: 0.95, part: "F1", terminals: { a: [-0.15, 0.48], b: [0.12, 0.48], c: [0.5, -0.07] }, pinMap: { a: "F1.1", b: "F1.2", c: "F1.2" } },
    { id: "SW1", kind: "generic", label: "A-C switch", x: 5.45, y: 4.2, w: 0.8, h: 1.35, part: "SW1", terminals: { a: [-0.2, 0.72], b: [0.15, 0.72] }, pinMap: { a: "SW1.1", b: "SW1.2" } },
    { id: "PL", kind: "generic", label: "Dial lite", shape: "circle", x: 7.5, y: 4.2, w: 0.95, part: "PL1", terminals: { a: [0, 0.5], b: [0.45, 0.15] }, pinMap: { a: "PL1.1", b: "PL1.2" } },
    { id: "ACL", kind: "generic", label: "Power cord", x: 1.5, y: 16.7, w: 0.4, h: 0.5, part: "AC", terminals: { a: [-0.08, -0.25], b: [0.08, -0.25] }, pinMap: { a: "AC.N", b: "AC.L" }, note: "2-prong cord: either side may be either prong." },
    lug("GDC", 2.1, 3.2, "Ground (.01 cap)"),
    lug("GPL", 8.3, 4.35, "Dial lite bracket"),
    lug("GH", 3.45, 11.0, "Ground (heater winding)"),
    lug("GCT", 3.85, 11.4, "Ground (HV center tap)"),
    lug("GT", 13.05, 5.6, "Ground (tone cap)"),
    lug("GB1", 10.25, 6.6),
    lug("GB2", 15.6, 6.5),
    lug("GB3", 27.8, 6.7),
    lug("GVR1", 16.1, 3.85),
    lug("GVR2", 18.7, 3.2),
    lug("GJ2", 22.3, 4.25),
    lug("GJ1", 23.75, 4.25),
    lug("GJ4", 25.25, 4.25),
    lug("GJ3", 26.65, 4.25),
    lug("GV5", 8.7, 15.9),
    lug("GV4", 13.0, 15.9),
    lug("GV3", 18.4, 16.2),
    lug("GV1", 21.8, 16.2),
    lug("GV2", 25.3, 16.2),
  ],
  placements: [
    { part: "C16", leads: { "+": "MB.bB1", "-": "MB.tC16" } },
    { part: "C18", leads: { "+": "MB.bB2", "-": "MB.tC18" } },
    { part: "C19", leads: { "+": "MB.bB3", "-": "MB.tC19" } },
    { part: "R15", leads: { "1": "MB.bB1", "2": "MB.bB2" } },
    { part: "R16", leads: { "1": "MB.bB2", "2": "MB.bB3" } },
    { part: "C13", leads: { "+": "MB.bK", "-": "MB.tGK" } },
    { part: "R14", leads: { "1": "MB.bK", "2": "MB.tGK" } },
    { part: "R13", leads: { "1": "MB.tGK", "2": "MB.tG5" } },
    { part: "C12", leads: { "1": "MB.bP3b", "2": "MB.tG5" } },
    { part: "R9", leads: { "1": "MB.tB3a", "2": "MB.bP3b" } },
    { part: "R8", leads: { "1": "MB.bP3a", "2": "MB.tB3a" } },
    { part: "C11", leads: { "1": "MB.bP3a", "2": "MB.tG4" } },
    { part: "R11", leads: { "1": "MB.tG4", "2": "MB.bTAP" } },
    { part: "R12", leads: { "1": "MB.bTAP", "2": "MB.tGK3" } },
    { part: "R7", leads: { "1": "MB.bK3", "2": "MB.tGK3" } },
    { part: "C9", leads: { "+": "MB.bK3", "-": "MB.tGK3" } },
    { part: "C5", leads: { "1": "MB.bP1", "2": "MB.tC5" } },
    { part: "R5", leads: { "1": "MB.tB3b", "2": "MB.bP1" } },
    { part: "R6", leads: { "1": "MB.tB3b", "2": "MB.bP2" } },
    { part: "C6", leads: { "1": "MB.bP2", "2": "MB.tC6" } },
    { part: "C2", leads: { "1": "MB.tC2", "2": "MB.bG1b" } },
    { part: "R2", leads: { "1": "MB.bG1b", "2": "MB.tG1" } },
    { part: "R1", leads: { "1": "MB.bG1a", "2": "MB.tG1" } },
    { part: "C1", leads: { "1": "MB.tC1", "2": "MB.bG1a" } },
    { part: "C4", leads: { "1": "MB.tC4", "2": "MB.bG2b" } },
    { part: "R4", leads: { "1": "MB.bG2b", "2": "MB.tG2" } },
    { part: "R3", leads: { "1": "MB.bG2a", "2": "MB.tG2" } },
    { part: "C3", leads: { "1": "MB.tC3", "2": "MB.bG2a" } },
    // off the board
    { part: "C7", leads: { "1": "VR1.w", "2": "VR3.cw" } },
    { part: "C8", leads: { "1": "VR3.ccw", "2": "GT.g" } },
    { part: "C10", leads: { "1": "V3.5", "2": "V3.2" } },
    { part: "C14", leads: { "1": "F1.c", "2": "GDC.g" } },
  ],
  wires: [
    // mains
    lw("ACL.a", "F1.a", "black", { via: [[1.5, 9.0], [2.2, 6.4]] }),
    lw("ACL.b", "SW1.a", "white", { via: [[1.6, 9.0], [2.4, 6.6], [4.0, 5.2]] }),
    lw("F1.b", "PT.blk1", "black", { curve: 0 }),
    lw("F1.b", "F1.c", "bare", { note: "The fuse holder's own contact." }),
    lw("SW1.b", "PT.blk2", "black", { curve: 0 }),
    // heaters
    lw("PT.grn1", "GH.g", "green", { curve: 0 }),
    lw("PT.redyel", "GCT.g", "redyellow", { curve: 0 }),
    lw("PT.grn2", "PL.a", "green", { curve: 0 }),
    lw("PL.b", "GPL.g", "bare", { note: "The dial lite's other side is its grounded bracket (not drawn)." }),
    lw("PL.a", "V5.7", "green", { via: [[9.3, 7.4], [11.2, 12.0], [11.4, 15.0]] }),
    lw("V5.7", "V4.7", "green", { via: [[12.7, 17.05]] }),
    lw("V4.7", "V3.7", "green", { via: [[17.0, 17.1], [19.0, 17.05]] }),
    lw("V3.7", "V1.7", "green", { via: [[22.2, 17.05]] }),
    lw("V1.7", "V2.7", "green", { via: [[25.5, 17.05]] }),
    lw("V5.2", "GV5.g", "bare"),
    lw("V5.1", "GV5.g", "bare"),
    lw("V4.2", "GV4.g", "bare"),
    lw("V4.1", "GV4.g", "bare"),
    lw("V3.1", "GV3.g", "bare"),
    lw("V1.1", "GV1.g", "bare"),
    lw("V2.1", "GV2.g", "bare"),
    // rectifier and supply
    lw("PT.yel1", "V6.2", "yellow", { curve: 0 }),
    lw("PT.yel2", "V6.8", "yellow", { curve: 0 }),
    lw("PT.red1", "V6.4", "red", { curve: 0 }),
    lw("PT.red2", "V6.6", "red", { curve: 0 }),
    lw("V6.8", "SPc.j", "black"),
    lw("V6.8", "MB.bB1", "black", { via: [[8.0, 15.5]] }),
    lw("MB.bB2", "V5.4", "black"),
    lw("V5.4", "V4.4", "black"),
    lw("MB.bB3", "MB.tB3a", "black", { via: [[15.6, 10.1]], note: UNDER }),
    lw("MB.tB3a", "MB.tB3b", "black", { via: [[20.3, 8.0]], note: UNDER }),
    // ground bus
    lw("MB.tC16", "GB1.g", "bare"),
    lw("MB.tC18", "MB.tC19", "bare"),
    lw("MB.tC19", "MB.tGK", "bare"),
    lw("MB.tGK", "GB2.g", "bare"),
    lw("MB.tGK3", "MB.tG1", "bare", { via: [[22.7, 7.85]], note: UNDER }),
    lw("MB.tG1", "MB.tG2", "bare", { note: UNDER }),
    lw("MB.tG2", "GB3.g", "bare"),
    // output tubes
    lw("MB.tG5", "MB.bG5", "black", { via: [[15.3, 10.45]], note: UNDER }),
    lw("MB.bG5", "V5.5", "black"),
    lw("MB.tG4", "MB.bG4", "black", { via: [[17.2, 10.1], [16.0, 11.45]], note: UNDER }),
    lw("MB.bG4", "V4.5", "black"),
    lw("MB.bK", "V4.8", "black", { via: [[15.9, 14.5], [15.6, 16.5]] }),
    lw("V4.8", "V5.8", "black", { via: [[12.2, 16.75]] }),
    lw("V5.3", "SPa.j", "black", { via: [[8.4, 14.7]] }),
    lw("V4.3", "SPb.j", "black", { via: [[13.2, 14.7]] }),
    // V3
    lw("MB.bP3b", "V3.2", "black"),
    lw("MB.bP3a", "V3.5", "black"),
    lw("MB.bTAP", "V3.3", "black"),
    lw("MB.bK3", "V3.6", "black", { via: [[21.3, 14.3]] }),
    lw("MB.tMIX", "MB.bMIX", "black", { note: UNDER }),
    lw("MB.bMIX", "V3.4", "black"),
    // V1 and V2
    lw("MB.bP1", "V1.2", "black"),
    lw("V1.2", "V1.5", "black"),
    lw("MB.bP2", "V2.2", "black"),
    lw("V2.2", "V2.5", "black"),
    lw("MB.bG1b", "V1.3", "black"),
    lw("MB.bG1a", "V1.4", "black"),
    lw("MB.bG2b", "V2.3", "black"),
    lw("MB.bG2a", "V2.4", "black"),
    lw("MB.tG2", "MB.bKV", "black", { note: UNDER }),
    lw("MB.bKV", "V2.6", "black"),
    lw("V2.6", "V1.6", "black", { via: [[25.2, 16.45]] }),
    // controls
    lw("VR3.w", "VR1.cw", "black", { via: [[15.6, 2.7], [17.0, 2.95]] }),
    lw("VR1.cw", "VR2.cw", "black", { via: [[18.8, 3.0]] }),
    lw("VR1.w", "MB.tC5", "black", { via: [[17.9, 3.35], [19.0, 4.3]] }),
    lw("VR2.w", "MB.tC6", "black", { via: [[21.3, 4.3]] }),
    lw("VR2.cw", "MB.tMIX", "black"),
    lw("VR1.ccw", "GVR1.g", "bare"),
    lw("VR2.ccw", "GVR2.g", "bare"),
    // inputs
    lw("J2.tip", "MB.tC2", "black"),
    lw("J1.tip", "MB.tC1", "black"),
    lw("J4.tip", "MB.tC4", "black"),
    lw("J3.tip", "MB.tC3", "black"),
    ...["J1", "J2", "J3", "J4"].flatMap((j) => [
      lw(`${j}.sw`, `G${j}.g`, "bare"),
      lw(`${j}.sleeve`, `G${j}.g`, "bare", { note: "Sleeve ground through the jack's mounting (not drawn)." }),
    ]),
  ],
  notes: [{ x: 0.65, y: 17.55, w: 16, text: "Factory drawing: not to scale. Wire routes simplified; dashed runs on the original go under the board. Wire colors are only named on the drawing for the transformer and mains leads. No ground is drawn on the 6SC7s' heater pin 8: it needs one, or the heaters won't light." }],
};

const entry: AmpEntry = {
  slug: "fender-super-5b4",
  name: "Super 5B4",
  maker: "Fender",
  family: "Super",
  code: "5B4",
  era: "TV-front tweed",
  summary:
    "A TV-front Super from the 6SC7 days: four inputs on two channels, two volumes and a tone, three 6SC7 octal dual triodes (grid-leak biased first stages and a paraphase inverter), and two cathode-biased 6L6Gs with no negative feedback. Traced from Fender's own layout drawing.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's \"Super Amp\" layout, the only page in the document. The drawing prints no model code: 5B4 comes from the document's name. The schematic is traced from the layout, so every connection should be checked against it. Read with care: the small cap across V3's plates (blurred: read as .0001 MFD, 1000V), the 5 MEG and 250K resistors (small lettering, with M used for thousand), and the paraphase resistor (7000 ohms). The controls and inputs are not named on the drawing: tone, volumes and input numbers are worked out from the circuit. The power cord and the transformer both meet at one fuse terminal as drawn; the fuse is shown here in series with the cord. No ground is drawn on heater pin 8 of the 6SC7s. The output transformer is only shown as leads \"to speaker\". Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Super/5B4 V1 [layout].pdf", pages: "1", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 25W",
    preamp: "3 × 6SC7",
    powerTubes: "2 × 6L6G (push-pull, cathode biased)",
    rectifier: "5U4G",
    bias: "cathode",
    controls: "Volume (×2), Tone",
    speaker: "Not given; the output transformer is at the speaker",
    difficulty: 3,
    buildHours: "20–30",
    approxCost: "$700–1200",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5U4G",
    bias: "cathode",
    powerTube: "6L6G",
    powerTubeCount: 2,
    board: "eyelet",
    deathCap: true,
    extraSteps: [
      { title: "Grid-leak biased inputs", body: "The cathodes of the first two tubes go straight to ground: their bias comes from grid current through the 5 MEG resistors, so keep the input caps. The 6SC7 is an octal dual triode with one shared cathode (pin 6); plates are pins 2 and 5, grids 3 and 4, heater 7 and 8." },
      { title: "Paraphase inverter", body: "V3b gets its signal from the tap between the upper output tube's 250K grid resistor and 7000Ω to ground. Use the exact values: they set the balance between the output tubes." },
    ],
    finalNotes: "The speaker and output transformer are wired in, with no jack: never power the amp without the speaker connected.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6L6GC",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 250,
    sharedCathodeResistor: true,
  }),
  mods: [
    { title: "Grounded cord, no death cap", body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and leave out the line-to-chassis cap (C14). A safety upgrade for every build.", patch: { removeParts: ["C14", "GDC"] } },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    octal: 6,
    knobs: 3,
    extra: [
      { item: "Switched (shorting) input jacks", qty: 4 },
      { item: "1 MEG pots", qty: 3 },
    ],
  }),
  schematic,
  layout,
};

export default entry;
