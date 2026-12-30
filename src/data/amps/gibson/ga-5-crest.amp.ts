/**
 * Gibson GA-5 Crest: transcribed from Gibson's one-page schematic,
 * Amps1/Gibson/GA/GA-5 Crest.pdf. The sheet has no title.
 *
 * The sheet numbers only the tubes (V1-V5); every other reference designator is ours.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

/* ======================= Schematic ======================= */

let wn = 0;
const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({ id, kind, x, y, rot, ...extra });
const w = (a: string, b: string, ...via: [number, number][]): Wire => ({ id: `w${++wn}`, a, b, ...(via.length ? { via } : {}) });
const gnd = (id: string, x: number, y: number, rot: Rotation = 0) => p("ground", id, x, y, rot);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string, v?: string) => p("netlabel", id, x, y, rot, { label, ...(v ? { voltages: { net: v } } : {}) });
/** Any part with a ref, value and role (rating only where the sheet prints one) */
const c = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, value: string, role: string, extra: Partial<Part> = {}) =>
  p(kind, id, x, y, rot, { ref: id, value, role, ...extra });

const flip = { mirror: true }; // with rot 180: upside down, plate at the bottom
const power = { pinNums: { P: "5", G1: "1", G2: "6", K: "2" } };
const powerRole = "One of two push-pull power tubes, cathode biased.";

const parts: Part[] = [
  /* ---- Inputs ---- */
  c("jacksw", "J1", 70, 200, 0, "1", "Input 1. Its switch grounds the tip with no plug."),
  gnd("GJ1s", 130, 180, 270),
  gnd("GJ1", 100, 240),
  jn("JI1", 160, 200),
  c("resistor", "R1", 160, 250, 90, "1M", "Input 1 grid-leak resistor."),
  gnd("GR1", 160, 300),
  c("resistor", "R2", 230, 200, 0, "100K", "Input 1 mixing resistor."),
  c("jack", "J2", 70, 350, 0, "2", "Input 2."),
  gnd("GJ2", 100, 390),
  c("resistor", "R3", 230, 350, 0, "100K", "Input 2 mixing resistor."),
  jn("JIN", 290, 200),

  /* ---- V1 ---- */
  c("triode", "V1a", 370, 200, 0, "6EU7", "First gain stage.", { voltages: { P: "+120", K: "+1" } }),
  jn("JK1", 370, 260),
  c("resistor", "R4", 370, 310, 90, "1.5K", "V1a cathode resistor."),
  gnd("GR4", 370, 360),
  c("ecap", "C1", 450, 310, 90, "20µF", "V1a cathode bypass. The sheet prints just \"20\"."),
  gnd("GC1", 450, 360),
  jn("JP1", 370, 130),
  c("resistor", "R5", 370, 70, 90, "100K", "V1a plate load."),
  nl("NB3a", 370, 20, 270, "B+3"),
  c("capacitor", "C2", 460, 130, 0, ".022µF", "Coupling cap from V1a to the volume control."),
  c("pot", "VR1", 550, 200, 90, "500K A", "Volume control, audio taper. The sheet doesn't name it.", { panel: "Volume" }),
  gnd("GVR1", 550, 260),
  c("triode", "V1b", 670, 200, 0, "6EU7", "Second gain stage. Its cathode resistor has no bypass cap.", { voltages: { P: "+150", K: "+1" } }),
  c("resistor", "R6", 670, 310, 90, "2.2K", "V1b cathode resistor."),
  gnd("GR6", 670, 360),
  c("resistor", "R7", 740, 130, 0, "47K", "First half of V1b's plate load. The signal is taken from the middle, which halves it."),
  jn("JM", 800, 130),
  c("resistor", "R8", 800, 70, 90, "47K", "Second half of V1b's plate load."),
  nl("NB3b", 800, 20, 270, "B+3"),

  /* ---- Phase inverter ---- */
  c("capacitor", "C3", 870, 130, 0, "250µµF", "Small coupling cap (250pF) to the phase inverter: it cuts the bass."),
  jn("JG2", 940, 200),
  c("resistor", "R9", 940, 300, 90, "470K", "V2 grid leak, returned to the cathode divider for bias."),
  c("triode", "V2", 1030, 200, 0, "6C4", "Phase inverter (cathodyne): equal and opposite signals at its plate and cathode.", { pinNums: { P: "1", G: "6", K: "7" }, voltages: { P: "+150" } }),
  jn("JP2", 1030, 130),
  c("resistor", "R12", 1030, 70, 90, "100K", "V2 plate load."),
  nl("NB3c", 1030, 20, 270, "B+3"),
  c("resistor", "R10", 1030, 300, 90, "4.7K", "V2 cathode bias resistor."),
  jn("JT", 1030, 370),
  c("resistor", "R11", 1030, 420, 90, "100K", "V2 cathode load."),
  gnd("GR11", 1030, 470),
  c("capacitor", "C4", 1120, 130, 0, ".022µF", "Coupling cap to V3."),
  c("capacitor", "C5", 1120, 370, 0, ".022µF", "Coupling cap to V4."),

  /* ---- Power stage ---- */
  jn("JG3", 1200, 130),
  c("resistor", "R13", 1200, 180, 90, "220K", "V3 grid-leak resistor."),
  jn("JGG", 1200, 220),
  gnd("GGG", 1170, 220, 90),
  jn("JGH", 1200, 270),
  c("resistor", "R14", 1200, 320, 90, "220K", "V4 grid-leak resistor."),
  jn("JG4", 1200, 370),
  c("resistor", "R15", 1270, 220, 0, "270", "Cathode bias resistor shared by V3 and V4. The sheet prints no wattage; use at least 2W."),
  c("ecap", "C6", 1270, 270, 180, "20µF", "V3 and V4 cathode bypass. The sheet prints just \"20\"."),
  c("pentode", "V3", 1340, 130, 0, "6AQ5", powerRole, { ...power, voltages: { K: "+16" } }),
  c("pentode", "V4", 1340, 370, 180, "6AQ5", powerRole, { ...flip, ...power }),
  jn("JK3", 1340, 220),
  jn("JK4", 1340, 270),
  jn("JSC", 1430, 250),
  nl("NB2a", 1460, 250, 0, "B+2"),
  c("xfmr", "T2", 1680, 250, 0, "Output", "Output transformer. The sheet gives no part number, impedances or lead colors.", { windings: [{ side: "L", pins: ["P1", "CT", "P2"], label: "Primary" }, { side: "R", pins: ["S1", "S2"], label: "Sec." }] }),
  nl("NB1a", 1590, 250, 180, "B+1"),
  c("speaker", "SPK", 1830, 260, 0, "Speaker", "Speaker, wired straight to the output transformer. The sheet gives no size or impedance."),
  jn("JSG", 1760, 280),
  gnd("GSP", 1760, 310),

  /* ---- Mains and power transformer ---- */
  c("block", "AC", 80, 680, 0, "110-125V plug", "Original 2-prong AC cord, 110-125V AC, 50-60 cycles. Use a 3-prong cord or IEC inlet with earth bonded to the chassis in any build.", { blockPins: [{ name: "L", side: "R", label: "" }, { name: "N", side: "R", label: "" }] }),
  c("switch", "S1", 240, 610, 0, "Switch", "Power switch."),
  jn("JL", 330, 610),
  c("capacitor", "C10", 330, 550, 90, ".022µF", "Line-to-chassis death cap. It can put mains voltage on the chassis: leave it out of a modern build with a grounded cord."),
  gnd("GC10", 330, 500, 180),
  c("fuse", "F1", 240, 750, 0, "1A", "Mains fuse, in the other side of the line. Put it and the switch in the hot side in a modern build."),
  c("xfmr", "T1", 440, 680, 0, "TF-5A-P", "Power transformer: primary; HV secondary with grounded center tap; heater winding with one side grounded. The part number is the one written on the transformer in the tube location chart.", { windings: [{ side: "L", pins: ["P1", "P2"], label: "Primary" }, { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" }, { side: "R", pins: ["H1", "H2"], label: "Heaters" }] }),
  gnd("GCT", 530, 650, 270),
  jn("JH1", 580, 700),
  c("lamp", "PL", 580, 740, 90, "Pilot lamp", "Pilot light across the heater winding."),
  jn("JH2", 580, 780),
  gnd("GH", 580, 800),
  jn("JX1", 660, 700),
  nl("NX1a", 690, 700, 0, "X1"),
  jn("JX2", 660, 780),
  nl("NX2a", 690, 780, 0, "X2"),
  c("block", "HT", 850, 760, 0, "V1–V4 heaters", "Heaters of V1 to V4. The sheet prints no voltage for this winding; these tubes run on 6.3V.", { blockPins: [{ name: "a", side: "L", label: "" }, { name: "b", side: "L", label: "" }] }),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V5", 660, 590, 180, "6X4", "Full-wave rectifier with its own cathode: B+ comes off the cathode, and its heater runs from the same winding as the other tubes.", { cathode: true, pinNums: { P1: "1", P2: "6", K: "7", F1: "3", F2: "4" } }),
  nl("NX1b", 700, 530, 0, "X1"),
  nl("NX2b", 620, 530, 180, "X2"),
  jn("JN1", 820, 590),
  nl("NB1s", 820, 570, 270, "B+1", "+240"),
  c("ecap", "C7", 820, 640, 90, "20µF", "First filter (reservoir) cap; it also feeds the output transformer. The sheet prints just \"20\"."),
  gnd("GC7", 820, 680),
  c("resistor", "R16", 920, 590, 0, "1K", "Dropping resistor to the power tubes' screen supply."),
  jn("JN2", 1020, 590),
  nl("NB2s", 1020, 570, 270, "B+2", "+235"),
  c("ecap", "C8", 1020, 640, 90, "20µF", "Filter cap for the power tubes' screens. The sheet prints just \"20\"."),
  gnd("GC8", 1020, 680),
  c("resistor", "R17", 1120, 590, 0, "22K", "Dropping resistor to the supply for V1 and V2."),
  jn("JN3", 1220, 590),
  nl("NB3s", 1220, 570, 270, "B+3", "+200"),
  c("ecap", "C9", 1220, 640, 90, "20µF", "Filter cap for V1 and V2's supply. The sheet prints just \"20\"."),
  gnd("GC9", 1220, 680),
];

wn = 0;
const wires: Wire[] = [
  // Inputs
  w("J1.SW", "GJ1s.g"),
  w("J1.S", "GJ1.g"),
  w("J1.T", "JI1.j"),
  w("JI1.j", "R1.1"),
  w("R1.2", "GR1.g"),
  w("JI1.j", "R2.1"),
  w("J2.S", "GJ2.g"),
  w("J2.T", "R3.1"),
  w("R2.2", "JIN.j"),
  w("R3.2", "JIN.j", [290, 350]),
  // V1
  w("JIN.j", "V1a.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R4.1"),
  w("R4.2", "GR4.g"),
  w("JK1.j", "C1.+", [450, 260]),
  w("C1.-", "GC1.g"),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R5.2"),
  w("R5.1", "NB3a.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "VR1.cw", [550, 130]),
  w("VR1.ccw", "GVR1.g"),
  w("VR1.w", "V1b.G"),
  w("V1b.K", "R6.1"),
  w("R6.2", "GR6.g"),
  w("V1b.P", "R7.1", [670, 130]),
  w("R7.2", "JM.j"),
  w("JM.j", "R8.2"),
  w("R8.1", "NB3b.n"),
  // Phase inverter
  w("JM.j", "C3.1"),
  w("C3.2", "JG2.j", [940, 130]),
  w("JG2.j", "V2.G"),
  w("JG2.j", "R9.1"),
  w("R9.2", "JT.j", [940, 370]),
  w("V2.P", "JP2.j"),
  w("JP2.j", "R12.2"),
  w("R12.1", "NB3c.n"),
  w("V2.K", "R10.1"),
  w("R10.2", "JT.j"),
  w("JT.j", "R11.1"),
  w("R11.2", "GR11.g"),
  w("JP2.j", "C4.1"),
  w("JT.j", "C5.1"),
  w("C4.2", "JG3.j"),
  w("C5.2", "JG4.j"),
  // Power stage
  w("JG3.j", "R13.1"),
  w("R13.2", "JGG.j"),
  w("JGG.j", "GGG.g"),
  w("JGG.j", "JGH.j"),
  w("JGH.j", "R14.1"),
  w("R14.2", "JG4.j"),
  w("JG3.j", "V3.G1"),
  w("JG4.j", "V4.G1"),
  w("JGG.j", "R15.1"),
  w("R15.2", "JK3.j"),
  w("JGH.j", "C6.-"),
  w("C6.+", "JK4.j"),
  w("V3.K", "JK3.j"),
  w("JK3.j", "JK4.j"),
  w("JK4.j", "V4.K"),
  w("V3.G2", "JSC.j", [1430, 120]),
  w("V4.G2", "JSC.j", [1430, 380]),
  w("JSC.j", "NB2a.n"),
  w("V3.P", "T2.P1", [1340, 60], [1610, 60], [1610, 230]),
  w("V4.P", "T2.P2", [1340, 440], [1610, 440], [1610, 270]),
  w("NB1a.n", "T2.CT"),
  w("T2.S1", "SPK.+"),
  w("T2.S2", "JSG.j", [1760, 260]),
  w("JSG.j", "SPK.-"),
  w("JSG.j", "GSP.g"),
  // Mains and power transformer
  w("AC.L", "S1.1", [160, 670], [160, 610]),
  w("AC.N", "F1.1", [160, 690], [160, 750]),
  w("S1.2", "JL.j"),
  w("JL.j", "C10.2"),
  w("C10.1", "GC10.g"),
  w("JL.j", "T1.P1", [330, 670]),
  w("F1.2", "T1.P2", [330, 750], [330, 690]),
  w("T1.HVCT", "GCT.g"),
  w("T1.H1", "JH1.j"),
  w("T1.H2", "JH2.j", [530, 720], [530, 780]),
  w("JH1.j", "PL.1"),
  w("PL.2", "JH2.j"),
  w("JH2.j", "GH.g"),
  w("JH1.j", "JX1.j"),
  w("JX1.j", "NX1a.n"),
  w("JX1.j", "HT.a", [660, 750]),
  w("JH2.j", "JX2.j"),
  w("JX2.j", "NX2a.n"),
  w("JX2.j", "HT.b", [660, 770]),
  // Rectifier and filter string
  w("T1.HV1", "V5.P2"),
  w("T1.HV2", "V5.P1", [680, 670]),
  w("V5.F1", "NX2b.n", [650, 530]),
  w("V5.F2", "NX1b.n", [670, 530]),
  w("V5.K", "JN1.j"),
  w("JN1.j", "NB1s.n"),
  w("JN1.j", "C7.+"),
  w("C7.-", "GC7.g"),
  w("JN1.j", "R16.1"),
  w("R16.2", "JN2.j"),
  w("JN2.j", "NB2s.n"),
  w("JN2.j", "C8.+"),
  w("C8.-", "GC8.g"),
  w("JN2.j", "R17.1"),
  w("R17.2", "JN3.j"),
  w("JN3.j", "NB3s.n"),
  w("JN3.j", "C9.+"),
  w("C9.-", "GC9.g"),
];

const schematic: Schematic = {
  title: "Gibson GA-5 Crest",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1300, y: 600, width: 540, text: "DC voltages are the sheet's own, measured to ground with a VTVM. It also gives +70 where R10 meets R11." },
    { id: "a2", x: 1300, y: 670, width: 540, text: "The sheet numbers only the tubes: all other part numbers and the B+ labels are ours. It prints no pin numbers. Those of the 6C4, 6AQ5s and 6X4 are the tubes' standard ones; look up the 6EU7's, which are not the same as a 12AX7's." },
    { id: "a3", x: 1300, y: 760, width: 540, text: "Tube location chart, left to right: V5, V4, V3, V2, V1." },
  ],
};

const entry: AmpEntry = {
  slug: "gibson-ga-5-crest",
  name: "GA-5 Crest",
  maker: "Gibson",
  family: "GA-5",
  code: "GA-5",
  years: "Early 1960s",
  era: "Early 60s GA series",
  summary:
    "A push-pull version of Gibson's smallest combo: one 6EU7 for the two gain stages, a 6C4 cathodyne phase inverter and two cathode-biased 6AQ5s, with a 6X4 rectifier. Two inputs share one volume control. A 250pF coupling cap into the inverter thins the bass, and there is no tone control and no negative feedback.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from a one-page Gibson schematic filed as GA-5 Crest. The sheet has no title; only the transformer marking TF-5A-P ties it to the GA-5. Check first: V1b's plate voltage is smudged (+150 as read). The other values are clear. The sheet prints capacitor values without units: the .022 caps and the 20s are read as µF. It gives no pin numbers, wattages, capacitor voltage ratings, heater voltage, output transformer data or speaker size; the 6EU7's pins are left blank, and the others are the tubes' standard pins. Years and output power are not on the sheet. There is no layout, only a tube location chart.",
  sources: [{ file: "Amps1/Gibson/GA/GA-5 Crest.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "≈ 8W (not on the sheet)",
    preamp: "1 × 6EU7, 1 × 6C4",
    powerTubes: "2 × 6AQ5 (push-pull, cathode biased)",
    rectifier: "6X4",
    bias: "cathode",
    controls: "Volume. Power switch",
    speaker: "Not on the sheet",
    difficulty: 2,
    buildHours: "10–18",
    approxCost: "$350–600",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "6X4",
    bias: "cathode",
    powerTube: "6AQ5",
    powerTubeCount: 2,
    board: "tagstrip",
    extraSteps: [
      {
        title: "Leave out the line cap",
        body: "The original has a .022µF cap (C10) from one side of the mains to the chassis. Leave it out and use a grounded cord.",
      },
      {
        title: "The 6X4 has no 5V winding",
        body: "Ignore the 5V winding in the general steps. The 6X4's heater (pins 3 and 4) runs from the same winding as the other tubes, and B+ comes off its cathode, pin 7.",
      },
      {
        title: "6EU7 socket",
        body: "The 6EU7 is close to a 12AX7 electrically, but its pins are different: wire its socket from a 6EU7 data sheet.",
      },
    ],
    finalNotes: "There is no negative feedback loop, and the speaker is wired straight to the output transformer: never run the amp without it.",
  }),
  biasing: standardBiasing({
    method: "cathode",
    tube: "6AQ5",
    tubeCount: 2,
    platePin: "5",
    cathodePin: "2",
    cathodeResistor: 270,
    sharedCathodeResistor: true,
    typicalCathode: "16V",
  }),
  mods: [
    {
      title: "Grounded cord, no death cap",
      body: "Fit a 3-prong cord or IEC inlet, bond earth to the chassis, and leave out C10. This is a safety upgrade, not a tone mod: do it on every build.",
      patch: {
        removeWires: [{ a: "JL.j", b: "C10.2" }, { a: "C10.1", b: "GC10.g" }],
        removeParts: ["C10", "GC10"],
      },
    },
    {
      title: "More bass",
      body: "Change C3 from 250pF to .0022µF so more low end reaches the phase inverter. Go larger for more still.",
      patch: { changeParts: [{ id: "C3", set: { value: ".0022µF", role: "Coupling cap to the phase inverter, enlarged for more bass." } }] },
    },
  ],
  extraBom: standardHardware({
    board: "tagstrip",
    noval: 1,
    mini7: 4,
    knobs: 1,
    extra: [
      { item: "Input jack, switched", qty: 1 },
      { item: "Input jack", qty: 1 },
      { item: "Power switch (SPST)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
