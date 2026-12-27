/**
 * Fender Reverb Unit 6G15: transcribed from the original Fender "Reverb" schematic, model 6G15
 * (marked H-FA), page 1 of Amps1/Fender/Misc/6G15 Reverb Unit.pdf, voltages as printed.
 *
 * Fender drawings have no reference designators; ours are assigned in signal order. Tube pin
 * numbers are read off the layout page (page 2), which is not transcribed yet.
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
const R = (id: string, x: number, y: number, rot: Rotation, value: string, role: string, rating = "1/2W") => p("resistor", id, x, y, rot, { ref: id, value, rating, role });
const C = (id: string, x: number, y: number, rot: Rotation, value: string, rating: string, role: string) => p("capacitor", id, x, y, rot, { ref: id, value, rating, role });
const E = (id: string, x: number, y: number, rot: Rotation, value: string, rating: string, role: string) => p("ecap", id, x, y, rot, { ref: id, value, rating, role });
const parts: Part[] = [];
const wires: Wire[] = [];

/* ---- Input stage, Dwell control and second stage (12AT7) ---- */
parts.push(
  p("jacksw", "J1", 70, 300, 0, { ref: "J1", value: "Input", role: "Input jack. Its switch contact grounds the input when nothing is plugged in." }),
  gnd("G1", 100, 350),
  gnd("G2", 115, 400),
  jn("JI", 150, 300),
  R("R1", 150, 360, 90, "1M", "Input grid-leak."),
  gnd("G3", 150, 410),
  jn("JI2", 210, 300),
  p("triode", "V1a", 280, 300, 0, { ref: "V1a", value: "12AT7", role: "Input stage. Only part of its plate load's signal goes on: the Dwell control taps between the 100K and the 10K.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+105V", K: "+1.8V" } }),
  jn("JK1", 280, 360),
  R("R2", 280, 410, 90, "1500", "Input stage cathode resistor."),
  gnd("G4", 280, 460),
  E("C1", 360, 410, 90, "25µF", "25V", "Input stage cathode bypass."),
  gnd("G5", 360, 460),
  R("R3", 280, 210, 90, "100K", "Plate load, tube side."),
  jn("JA", 280, 160),
  R("R4", 280, 110, 90, "10K", "Plate load, supply side: with the 100K it divides the signal down for the reverb path."),
  nl("NB2a", 280, 60, 270, "B+2", "+250V"),
  C("C2", 350, 160, 0, ".01µF", "", "Coupling cap to the Dwell control."),
  p("pot", "VR1", 450, 210, 90, { ref: "VR1", value: "250K-L", panel: "Dwell", role: "Dwell control: how hard the reverb springs are driven." }),
  gnd("G6", 450, 260),
  p("triode", "V1b", 570, 300, 0, { ref: "V1b", value: "12AT7", role: "Second stage, driving the 6K6GT.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+120V", K: "+2V" } }),
  R("R5", 570, 380, 90, "1500", "Second stage cathode resistor (no bypass cap)."),
  gnd("G7", 570, 430),
  jn("JP2", 570, 240),
  R("R6", 570, 170, 90, "100K", "Second stage plate load."),
  nl("NB2b", 570, 120, 270, "B+2", "+250V"),
);
wires.push(
  w("J1.T", "JI.j"),
  w("J1.S", "G1.g"),
  w("J1.SW", "G2.g", { via: [[115, 280]] }),
  w("JI.j", "R1.1"),
  w("R1.2", "G3.g"),
  w("JI.j", "JI2.j"),
  w("JI2.j", "V1a.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R2.1"),
  w("R2.2", "G4.g"),
  w("JK1.j", "C1.+", { route: "hv" }),
  w("C1.-", "G5.g"),
  w("V1a.P", "R3.2"),
  w("R3.1", "JA.j"),
  w("JA.j", "R4.2"),
  w("R4.1", "NB2a.n"),
  w("JA.j", "C2.1"),
  w("C2.2", "VR1.cw", { route: "hv" }),
  w("VR1.ccw", "G6.g"),
  w("VR1.w", "V1b.G", { via: [[500, 210], [500, 300]] }),
  w("V1b.K", "R5.1"),
  w("R5.2", "G7.g"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R6.2"),
  w("R6.1", "NB2b.n"),
);

/* ---- Reverb driver (6K6GT), TR2 and the spring unit ---- */
parts.push(
  C("C3", 640, 240, 0, ".002µF", "", "Coupling cap to the 6K6GT; its small value keeps lows out of the springs."),
  jn("JG2", 710, 300),
  R("R7", 710, 360, 90, "220K", "6K6GT grid resistor."),
  gnd("G8", 710, 410),
  p("pentode", "V2", 800, 300, 0, { ref: "V2", value: "6K6GT", role: "Reverb driver: a small single-ended power stage that drives the springs through TR2.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+285V", K: "+24V" } }),
  jn("JK2", 800, 360),
  R("R8", 800, 410, 90, "1000", "6K6GT cathode-bias resistor.", "2W"),
  gnd("G9", 800, 460),
  E("C4", 890, 410, 90, "25µF", "25V", "6K6GT cathode bypass."),
  gnd("G10", 890, 460),
  jn("JSC", 880, 220),
  nl("NB1a", 880, 180, 270, "B+1", "+295V"),
  p("xfmr", "TR2", 990, 230, 0, {
    ref: "TR2",
    value: "125A12A",
    role: "Reverb driver transformer TR2 (Fender 125A12A): primary from the 6K6GT's plate to B+1, secondary to the reverb unit's input.",
    windings: [
      { side: "L", pins: ["B", "P"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Sec." },
    ],
  }),
  gnd("G11", 1060, 270),
  p("block", "TANK", 1190, 220, 0, {
    ref: "TANK",
    value: "Reverb unit",
    role: "Spring reverb unit (dashed on the drawing), connected by shielded cables with their shields grounded: input from TR2, output to the recovery grid, each through its own jack.",
    blockPins: [
      { name: "in", side: "L", label: "input" },
      { name: "out", side: "R", label: "output" },
    ],
  }),
  p("jack", "J3", 1240, 110, 0, { ref: "J3", value: "Cut-off pedal", role: "Cut-off pedal jack: the pedal grounds the recovery grid to silence the reverb." }),
  gnd("G12", 1270, 150),
  jn("JR", 1330, 220),
);
wires.push(
  w("JP2.j", "C3.1"),
  w("C3.2", "JG2.j", { route: "hv" }),
  w("JG2.j", "V2.G1"),
  w("JG2.j", "R7.1"),
  w("R7.2", "G8.g"),
  w("V2.K", "JK2.j"),
  w("JK2.j", "R8.1"),
  w("R8.2", "G9.g"),
  w("JK2.j", "C4.+", { route: "hv" }),
  w("C4.-", "G10.g"),
  w("V2.P", "TR2.P", { route: "vh" }),
  w("V2.G2", "JSC.j", { route: "hv" }),
  w("JSC.j", "TR2.B"),
  w("JSC.j", "NB1a.n"),
  w("TR2.S1", "TANK.in"),
  w("TR2.S2", "G11.g", { route: "hv" }),
  w("TANK.out", "JR.j"),
  w("J3.T", "JR.j", { route: "hv" }),
  w("J3.S", "G12.g"),
  w("JR.j", "V3a.G"),
);

/* ---- Recovery stage (7025), Tone and Mixer controls ---- */
parts.push(
  p("triode", "V3a", 1430, 220, 0, { ref: "V3a", value: "7025", role: "Reverb recovery stage.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+160V", K: "+1.2V" } }),
  jn("JK3", 1430, 280),
  R("R9", 1430, 330, 90, "1500", "Recovery stage cathode resistor."),
  gnd("G13", 1430, 380),
  E("C5", 1510, 330, 90, "250µF", "6V", "Recovery stage cathode bypass."),
  gnd("G14", 1510, 380),
  jn("JP3", 1430, 160),
  R("R10", 1430, 110, 90, "100K", "Recovery stage plate load."),
  nl("NB2c", 1430, 60, 270, "B+2", "+250V"),
  C("C6", 1500, 160, 0, ".1µF", "", "Recovery output cap to the Tone control."),
  p("pot", "VR2", 1610, 210, 90, { ref: "VR2", value: "50K-L", role: "Tone control for the reverb signal." }),
  C("C7", 1610, 290, 90, ".01µF", "", "From the bottom of the Tone control to ground."),
  gnd("G15", 1610, 340),
  C("C8", 1700, 210, 0, ".00025µF", "", "From the Tone control's wiper to the reverb end of the Mixer: thins out the lows."),
  p("pot", "VR3", 1800, 330, 90, { ref: "VR3", value: "250K-L", panel: "Mixer", role: "Mixer control: blends between the reverb signal (top) and the dry signal (bottom)." }),
  p("jack", "J2", 1920, 330, 0, { ref: "J2", value: "Output", mirror: true, role: "Output jack, to the amplifier's input." }),
  gnd("G16", 1890, 370),
);
wires.push(
  w("V3a.K", "JK3.j"),
  w("JK3.j", "R9.1"),
  w("R9.2", "G13.g"),
  w("JK3.j", "C5.+", { route: "hv" }),
  w("C5.-", "G14.g"),
  w("V3a.P", "JP3.j"),
  w("JP3.j", "R10.2"),
  w("R10.1", "NB2c.n"),
  w("JP3.j", "C6.1"),
  w("C6.2", "VR2.cw", { route: "hv" }),
  w("VR2.ccw", "C7.1"),
  w("C7.2", "G15.g"),
  w("VR2.w", "C8.1"),
  w("C8.2", "VR3.cw", { route: "hv" }),
  w("VR3.w", "J2.T"),
  w("J2.S", "G16.g"),
);

/* ---- Dry path: cathode follower (second half of the 7025) ---- */
parts.push(
  C("C9", 1210, 600, 0, ".05µF", "", "Takes the dry signal from the input jack to the cathode follower."),
  jn("JGF", 1320, 600),
  R("R11", 1320, 540, 90, "2.2M", "Upper half of the follower's grid bias divider."),
  nl("NB2d", 1320, 490, 270, "B+2", "+250V"),
  R("R12", 1320, 660, 90, "2.2M", "Lower half of the follower's grid bias divider: the grid sits at +120V."),
  gnd("G17", 1320, 710),
  p("triode", "V3b", 1430, 600, 0, { ref: "V3b", value: "7025", role: "Dry-signal cathode follower.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+250V", K: "+130V" } }),
  nl("NB2e", 1430, 530, 270, "B+2", "+250V"),
  jn("JK4", 1430, 670),
  R("R13", 1430, 720, 90, "100K", "Cathode follower load."),
  gnd("G18", 1430, 770),
  C("C10", 1520, 670, 0, ".1µF", "", "Dry signal to the bottom of the Mixer control."),
);
wires.push(
  w("JI2.j", "C9.1", { route: "vh" }),
  w("C9.2", "JGF.j"),
  w("JGF.j", "R11.2"),
  w("R11.1", "NB2d.n"),
  w("JGF.j", "R12.1"),
  w("R12.2", "G17.g"),
  w("JGF.j", "V3b.G"),
  w("V3b.P", "NB2e.n"),
  w("V3b.K", "JK4.j"),
  w("JK4.j", "R13.1"),
  w("R13.2", "G18.g"),
  w("JK4.j", "C10.1"),
  w("C10.2", "VR3.ccw", { route: "hv" }),
);

/* ---- Power supply ---- */
const D = (id: string, x: number) => p("diode", id, x, 960, 0, { ref: id, value: "Diode", role: "Half-wave rectifier: three silicon diodes in series (no type printed)." });
parts.push(
  p("block", "AC", 100, 900, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  p("block", "REC", 320, 900, 0, {
    ref: "REC",
    value: "AC outlet",
    role: "Convenience outlet, wired across the line ahead of the switch.",
    blockPins: [
      { name: "a", side: "T" },
      { name: "b", side: "B" },
    ],
  }),
  jn("JL", 300, 840),
  jn("JN", 300, 960),
  p("switch", "SW1", 430, 840, 0, { ref: "SW1", value: "AC switch", role: "Power switch." }),
  p("fuse", "F1", 430, 960, 0, { ref: "F1", value: "3/4A", role: "Mains fuse." }),
  p("xfmr", "TR1", 580, 900, 0, {
    ref: "TR1",
    value: "68319-A",
    role: "Power transformer TR1 (68319-A): a center-tapped 6.3V heater winding and one high-voltage winding, grounded at one end, for half-wave rectification.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      { side: "R", pins: ["HV1", "HV2"], label: "HV" },
    ],
  }),
  gnd("G20", 670, 870),
  gnd("G21", 640, 970),
  p("lamp", "PL1", 760, 880, 90, { ref: "PL1", value: "Pilot light", role: "Pilot light on the 6.3V heater winding. It is drawn only on the layout page." }),
  D("D1", 800),
  D("D2", 880),
  D("D3", 960),
  jn("JC1", 1020, 960),
  E("C11", 1020, 1010, 90, "40µF", "450V", "Reservoir cap; +300V here."),
  gnd("G22", 1020, 1060),
  p("choke", "L1", 1100, 960, 0, { ref: "L1", value: "Choke", role: "Filter choke (no part number printed)." }),
  jn("JB1", 1180, 960),
  nl("NB1", 1180, 920, 270, "B+1", "+295V"),
  E("C12", 1180, 1010, 90, "40µF", "450V", "B+1 filter cap (reverb driver)."),
  gnd("G23", 1180, 1060),
  R("R14", 1270, 960, 0, "10K", "Dropping resistor to B+2.", "1W"),
  jn("JB2", 1360, 960),
  nl("NB2", 1360, 920, 270, "B+2", "+250V"),
  E("C13", 1360, 1010, 90, "40µF", "450V", "B+2 filter cap (12AT7 and 7025)."),
  gnd("G24", 1360, 1060),
);
wires.push(
  w("AC.L", "JL.j", { via: [[220, 890], [220, 840]] }),
  w("AC.N", "JN.j", { via: [[220, 910], [220, 960]] }),
  w("JL.j", "REC.a"),
  w("JN.j", "REC.b"),
  w("JL.j", "SW1.1"),
  w("JN.j", "F1.1"),
  w("SW1.2", "TR1.P1", { via: [[500, 840], [500, 890]] }),
  w("F1.2", "TR1.P2", { via: [[500, 960], [500, 910]] }),
  w("TR1.H1", "PL1.1"),
  w("TR1.HCT", "G20.g"),
  w("TR1.H2", "PL1.2", { via: [[700, 890], [700, 910]] }),
  w("TR1.HV1", "D1.a", { via: [[680, 920], [680, 960]] }),
  w("TR1.HV2", "G21.g", { route: "hv" }),
  w("D1.k", "D2.a"),
  w("D2.k", "D3.a"),
  w("D3.k", "JC1.j"),
  w("JC1.j", "C11.+"),
  w("C11.-", "G22.g"),
  w("JC1.j", "L1.1"),
  w("L1.2", "JB1.j"),
  w("JB1.j", "NB1.n"),
  w("JB1.j", "C12.+"),
  w("C12.-", "G23.g"),
  w("JB1.j", "R14.1"),
  w("R14.2", "JB2.j"),
  w("JB2.j", "NB2.n"),
  w("JB2.j", "C13.+"),
  w("C13.-", "G24.g"),
);

const schematic: Schematic = {
  title: "Fender Reverb Unit 6G15",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 40, y: -30, width: 900, text: "Fender notes: voltages read to ground with an electronic voltmeter, ±20%. All resistors 1/2W unless specified (10% on the layout). All capacitors at least 400V unless specified. Tube pin numbers are not printed on the schematic: they come from the layout page." },
    { id: "a2", x: 1460, y: 900, width: 460, text: "6.3V heater winding: center tap grounded, both ends to all heaters (12AT7 and 7025 pins 4+5 and 9; 6K6GT pins 2 and 7) and the pilot light." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-reverb-unit-6g15",
  name: "Reverb Unit 6G15",
  maker: "Fender",
  family: "Reverb Unit",
  code: "6G15",
  era: "Brown",
  summary:
    "Fender's stand-alone tube spring reverb, the surf sound: it goes between the guitar and any amp. A 12AT7 and a 6K6GT power tube drive the springs, a 7025 half recovers them, and the other half passes the dry signal. Dwell, Mixer and Tone controls. It has no power amp or speaker of its own.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's Reverb schematic, model 6G15 (page 1, marked H-FA), cross-checked against the layout (page 2), which is not transcribed yet, so this entry has no layout; the tube pin numbers come from it. The scan is clear and no value is in doubt. The pilot light is drawn only on the layout. The diodes and the choke have no type numbers, and the heater winding's voltage is not printed. The spring unit's jacks are not drawn separately: it is wired directly, with its cable shields grounded.",
  sources: [
    { file: "Amps1/Fender/Misc/6G15 Reverb Unit.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] },
    { file: "Amps1/Fender/Misc/6G15 Reverb Unit.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "None (an effect unit: line-level output)",
    preamp: "1 × 12AT7 (input and driver), 1 × 7025 (reverb recovery and dry-signal cathode follower)",
    powerTubes: "1 × 6K6GT (drives the reverb springs, not a speaker)",
    rectifier: "Solid-state (half-wave, three diodes in series)",
    bias: "cathode",
    controls: "Dwell, Mixer, Tone",
    speaker: "None: the output goes to an amplifier's input",
    difficulty: 3,
    buildHours: "15–20",
    approxCost: "$400–650",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "6K6GT",
    powerTubeCount: 1,
    board: "eyelet",
    reverb: true,
  }).map((s) => {
    if (s.title === "Output transformer and speaker")
      return {
        title: "Reverb transformer",
        body: "Wire TR2's primary between the 6K6GT's plate and B+1, and its secondary to the jack that feeds the springs. This unit has no speaker output: its output jack goes to the input of an amp.",
        warning: "Don't run the unit with the 6K6GT fitted and the spring unit unplugged: TR2 needs its load.",
      };
    if (s.title === "First power-up (staged)") return { ...s, body: s.body.replace("connect the speaker", "connect the spring unit") };
    if (s.title === "Check the bias and play")
      return { ...s, body: "Follow the Biasing tab for the 6K6GT. Then plug a guitar into the input and the output into an amp. Start with Dwell and Mixer at the middle: Dwell sets how hard the springs are driven, Mixer how much of them you hear." };
    return s;
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6K6GT",
    tubeCount: 1,
    platePin: "3",
    cathodePin: "8",
    cathodeResistor: 1000,
    typicalCathode: "+24V",
    typicalPlate: "+285V",
  }),
  mods: [
    { title: "Grounded cord", body: "Fit a 3-prong cord with its earth bonded to the chassis. This is a safety upgrade: do it on every build." },
    { title: "6V6GT driver", body: "A 6V6GT has the same base as the 6K6GT and works in this circuit without changes. It draws more current, so check the voltage across the 1000Ω cathode resistor." },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    noval: 2,
    octal: 1,
    knobs: 3,
    reverbTank: true,
    footswitch: true,
    extra: [
      { item: "Input and output jacks", qty: 2 },
      { item: "Jacks for the springs and the pedal", qty: 3 },
      { item: "Filter choke", qty: 1 },
      { item: "Cabinet for the unit", qty: 1 },
    ],
  }).filter((x) => x.item !== "Speaker cabinet / combo cab"),
  schematic,
};

export default entry;
