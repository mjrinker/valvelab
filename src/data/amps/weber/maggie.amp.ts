/**
 * Weber Maggie: transcribed from Weber's own schematic (Rev 1.0, 7/23/2010),
 * Amps1/Weber/Weber Original/Maggie/Maggie Schematic.jpg.
 *
 * Reference designators are the sheet's; SW3's two poles are SW3a and SW3b here.
 * The layout drawing is not transcribed: see verificationNote.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

/* ======================= Schematic ======================= */

let wn = 0;
const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({ id, kind, x, y, rot, ...extra });
const w = (a: string, b: string, ...via: [number, number][]): Wire => ({ id: `w${++wn}`, a, b, ...(via.length ? { via } : {}) });
const gnd = (id: string, x: number, y: number) => p("ground", id, x, y, 0);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string) => p("netlabel", id, x, y, rot, { label });
/** Any part with a ref, value and role (rating only where the sheet prints one) */
const c = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, value: string, role: string, extra: Partial<Part> = {}) =>
  p(kind, id, x, y, rot, { ref: id, value, role, ...extra });
/** Dual-triode half on the usual pins: a = 1/2/3, b = 6/7/8 */
const tri = (id: string, x: number, y: number, rot: Rotation, value: string, role: string, extra: Partial<Part> = {}) =>
  c("triode", id, x, y, rot, value, role, { pinNums: id.endsWith("a") ? { P: "1", G: "2", K: "3" } : { P: "6", G: "7", K: "8" }, ...extra });

const parts: Part[] = [
  /* ---- Input and V1a ---- */
  c("jacksw", "J1", 60, 280, 0, "Input", "Input jack. Its switch grounds the tip with no plug."),
  gnd("G1", 120, 260),
  gnd("G2", 90, 320),
  jn("JT1", 150, 280),
  c("resistor", "R1", 150, 330, 90, "1M", "Input grid-leak resistor."),
  gnd("G3", 150, 370),
  c("resistor", "R2", 220, 280, 0, "68K", "Grid stopper. The sheet mounts it near pin 2 and feeds it through shielded wire (shield grounded)."),
  tri("V1a", 320, 280, 0, "12AX7B", "First gain stage."),
  jn("JK1", 320, 340),
  c("resistor", "R8", 240, 400, 90, "1.5K", "V1a cathode resistor."),
  gnd("G4", 240, 440),
  c("capacitor", "C5", 320, 380, 90, ".47µF", "Smaller cathode bypass: boosts the upper range when switched in."),
  jn("JSL", 320, 430),
  c("resistor", "R9", 320, 480, 90, "1M", "Keeps C5 charged when it is switched out, so the switch does not pop."),
  gnd("G5", 320, 520),
  c("ecap", "C6", 440, 380, 90, "25µF", "Full-range cathode bypass: boosts everything when switched in.", { rating: "50V" }),
  jn("JSR", 440, 430),
  c("resistor", "R10", 440, 480, 90, "1M", "Keeps C6 charged when it is switched out, so the switch does not pop."),
  gnd("G6", 440, 520),
  c("spdt", "SW2", 530, 500, 0, "Boost/Voicing", "Boost/voicing switch, center off: C6 (full boost), nothing, or C5 (upper-range boost) to ground.", { mirror: true, panel: "Center off" }),
  gnd("G7", 590, 510),
  jn("JP1", 320, 200),
  c("resistor", "R6", 320, 150, 90, "100K CCR", "V1a plate load."),
  nl("NC1", 320, 100, 270, "C"),
  c("capacitor", "C1", 400, 200, 0, ".022µF", "V1a coupling cap."),

  /* ---- Volume and tone ---- */
  jn("JV", 470, 200),
  c("pot", "R3", 560, 230, 90, "1MA", "Volume control."),
  gnd("G8", 560, 270),
  jn("JW", 660, 230),
  c("capacitor", "C2", 660, 270, 90, "500pF", "Bright cap: feeds highs around the volume control when the tone is turned up."),
  c("pot", "R4", 660, 340, 270, "1MA", "Tone control.", { mirror: true }),
  c("capacitor", "C3", 660, 410, 90, ".0047µF", "Tone cap to ground: cuts the highs."),
  gnd("G9", 660, 450),
  c("resistor", "R5", 730, 230, 0, "100K", "Series resistor to the V1b grid."),

  /* ---- V1b ---- */
  tri("V1b", 820, 230, 0, "12AX7B", "Second gain stage, driving the power tube; the negative feedback enters at its cathode."),
  jn("JK2", 820, 300),
  c("resistor", "R13", 820, 350, 90, "1.5K", "V1b cathode resistor (no bypass cap); feedback works across it."),
  gnd("G10", 820, 390),
  jn("JP2", 820, 170),
  c("resistor", "R7", 820, 120, 90, "100K CCR", "V1b plate load."),
  nl("NC2", 820, 70, 270, "C"),
  c("capacitor", "C4", 900, 170, 0, ".022µF", "V1b coupling cap to the power tube."),
  c("resistor", "R14", 1020, 440, 0, "68K", "Negative feedback resistor, from the gray output lead."),

  /* ---- Power stage ---- */
  jn("JG2", 990, 170),
  c("resistor", "R11", 990, 240, 90, "220K", "Power tube grid-leak resistor."),
  gnd("G11", 990, 280),
  c("pentode", "V2", 1090, 170, 0, "6L6GC", "Single-ended power tube, cathode biased.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  c("resistor", "R12", 1200, 160, 0, "1K", "Screen resistor.", { rating: "2W" }),
  nl("NB1", 1250, 160, 0, "B"),
  jn("JK3", 1090, 240),
  c("resistor", "R15", 1090, 290, 90, "500", "Power tube cathode bias resistor.", { rating: "10W" }),
  gnd("G12", 1090, 330),
  c("ecap", "C10", 1170, 290, 90, "25µF", "Power tube cathode bypass.", { rating: "50V" }),
  gnd("G13", 1170, 330),
  c("xfmr", "T2", 1390, 120, 0, "WSE15", "Single-ended output transformer. Primary: blue (plate), brown (B+). Secondary: gray, yellow, green, white, black common (the layout gives 16, 8, 4 and 2Ω).", {
    windings: [
      { side: "L", pins: ["BLU", "BRN"], label: "Primary" },
      { side: "R", pins: ["GRY", "YEL", "GRN", "WHT", "BLK"], label: "Sec." },
    ],
  }),
  nl("NA1", 1320, 170, 90, "A"),
  gnd("G14", 1440, 160),
  jn("JGY", 1480, 80),
  jn("JGY2", 1480, 180),
  jn("JYL", 1510, 100),
  c("spdt", "SW3a", 1590, 90, 0, "Impedance", "Impedance switch, one of two poles in parallel: gray (upper) or yellow (lower) output lead. The sheet marks its positions 8 ohms and 4 ohms.", { mirror: true }),
  c("spdt", "SW3b", 1590, 190, 0, "Impedance", "Impedance switch, second pole, in parallel with the first.", { mirror: true }),
  jn("JO1", 1660, 90),
  jn("JO2", 1660, 190),
  c("jack", "J2", 1760, 90, 0, "Speaker", "Speaker jack.", { mirror: true }),
  gnd("G15", 1730, 130),
  c("jack", "J3", 1760, 190, 0, "Ext. speaker", "Extension speaker jack, in parallel.", { mirror: true }),
  gnd("G16", 1730, 230),

  /* ---- Mains and power transformer ---- */
  p("acin", "P1", 60, 710, 0, { ref: "P1", value: "AC cord", role: "3-prong mains connection; earth goes to the chassis." }),
  gnd("G17", 50, 750),
  c("fuse", "F1", 150, 700, 0, "1A", "Mains fuse.", { rating: "slo-blow" }),
  c("switch", "SW1", 240, 700, 0, "Power", "Power switch. It feeds whichever primary lead suits the line voltage."),
  c("xfmr", "T1", 420, 760, 0, "W022772", "Power transformer. Primary: blue 125V, brown 120V, black common. HV: red leads, red/yellow center tap; the red/white taps are not used.", {
    windings: [
      { side: "L", pins: ["125", "120", "COM"], label: "125/120/0" },
      { side: "R", pins: ["HV1", "HW1", "HVCT", "HW2", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
      { side: "R", pins: ["Y1", "Y2"], label: "5V" },
    ],
  }),
  gnd("G18", 520, 700),
  gnd("G19", 500, 790),
  c("lamp", "PL", 560, 790, 90, "Pilot", "Pilot lamp on the 6.3V winding."),
  c("block", "HT", 710, 790, 0, "12AX7B, 6L6GC", "6.3VAC filaments: 12AX7B pins 4 and 5 on one side, pin 9 on the other; 6L6GC pins 2 and 7.", {
    blockPins: [
      { name: "a", side: "L", label: "" },
      { name: "b", side: "L", label: "" },
    ],
  }),

  /* ---- Rectifier and filter string ---- */
  c("rectifier", "V3", 700, 670, 180, "WY3GT", "Weber copper cap: a solid-state plug-in for the 5Y3GT that needs no 5V heater supply.", { pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  jn("JR16", 830, 690),
  c("resistor", "R16", 830, 740, 90, "220K", "Bleeder resistor across the first filter cap.", { rating: "1W" }),
  gnd("G20", 830, 780),
  jn("JA", 950, 690),
  nl("NA2", 950, 670, 270, "A"),
  c("ecap", "C7", 950, 740, 90, "20µF", "Node A filter cap (output transformer).", { rating: "500V" }),
  gnd("G21", 950, 780),
  c("resistor", "R17", 1040, 690, 0, "10K", "Dropping resistor to node B.", { rating: "5W" }),
  jn("JB", 1120, 690),
  nl("NB2", 1120, 670, 270, "B"),
  c("ecap", "C8", 1120, 740, 90, "16µF", "Node B filter cap (screen).", { rating: "450V" }),
  gnd("G22", 1120, 780),
  c("resistor", "R18", 1210, 690, 0, "56K", "Dropping resistor to node C.", { rating: "2W" }),
  jn("JC", 1290, 690),
  nl("NC3", 1290, 670, 270, "C"),
  c("ecap", "C9", 1290, 740, 90, "8µF", "Node C filter cap (V1).", { rating: "450V" }),
  gnd("G23", 1290, 780),
];

wn = 0;
const wires: Wire[] = [
  // input, V1a
  w("J1.SW", "G1.g"),
  w("J1.S", "G2.g"),
  w("J1.T", "JT1.j"),
  w("JT1.j", "R1.1"),
  w("R1.2", "G3.g"),
  w("JT1.j", "R2.1"),
  w("R2.2", "V1a.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R8.1", [240, 340]),
  w("R8.2", "G4.g"),
  w("JK1.j", "C5.1"),
  w("C5.2", "JSL.j"),
  w("JSL.j", "R9.1"),
  w("R9.2", "G5.g"),
  w("JK1.j", "C6.+", [440, 340]),
  w("C6.-", "JSR.j"),
  w("JSR.j", "R10.1"),
  w("R10.2", "G6.g"),
  w("JSR.j", "SW2.A", [490, 430], [490, 490]),
  w("JSL.j", "SW2.B", [380, 430], [380, 560], [490, 560], [490, 510]),
  w("SW2.C", "G7.g", [590, 500]),
  w("V1a.P", "JP1.j"),
  w("JP1.j", "R6.2"),
  w("R6.1", "NC1.n"),
  w("JP1.j", "C1.1"),
  // volume, tone
  w("C1.2", "JV.j"),
  w("JV.j", "R3.cw"),
  w("R3.ccw", "G8.g"),
  w("R3.w", "JW.j"),
  w("JW.j", "C2.1"),
  w("C2.2", "R4.cw"),
  w("JV.j", "R4.w", [470, 340]),
  w("R4.ccw", "C3.1"),
  w("C3.2", "G9.g"),
  w("JW.j", "R5.1"),
  w("R5.2", "V1b.G"),
  // V1b
  w("V1b.K", "JK2.j"),
  w("JK2.j", "R13.1"),
  w("R13.2", "G10.g"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R7.2"),
  w("R7.1", "NC2.n"),
  w("JP2.j", "C4.1"),
  w("JK2.j", "R14.1", [920, 300], [920, 440]),
  w("R14.2", "JGY2.j", [1480, 440]),
  // power stage
  w("C4.2", "JG2.j"),
  w("JG2.j", "R11.1"),
  w("R11.2", "G11.g"),
  w("JG2.j", "V2.G1"),
  w("V2.G2", "R12.1"),
  w("R12.2", "NB1.n"),
  w("V2.K", "JK3.j"),
  w("JK3.j", "R15.1"),
  w("R15.2", "G12.g"),
  w("JK3.j", "C10.+", [1170, 240]),
  w("C10.-", "G13.g"),
  w("V2.P", "T2.BLU", [1090, 80], [1310, 80], [1310, 110]),
  w("T2.BRN", "NA1.n", [1320, 130]),
  w("T2.BLK", "G14.g"),
  w("T2.GRY", "JGY.j"),
  w("JGY.j", "SW3a.A"),
  w("JGY.j", "JGY2.j"),
  w("JGY2.j", "SW3b.A"),
  w("T2.YEL", "JYL.j"),
  w("JYL.j", "SW3a.B"),
  w("JYL.j", "SW3b.B", [1510, 200]),
  w("SW3a.C", "JO1.j"),
  w("SW3b.C", "JO2.j"),
  w("JO1.j", "JO2.j"),
  w("JO1.j", "J2.T"),
  w("JO2.j", "J3.T"),
  w("J2.S", "G15.g"),
  w("J3.S", "G16.g"),
  // mains, transformer, rectifier
  w("P1.E", "G17.g"),
  w("P1.L", "F1.1"),
  w("F1.2", "SW1.1"),
  w("SW1.2", "T1.120", [320, 700], [320, 760]),
  w("P1.N", "T1.COM", [110, 720], [110, 780]),
  w("T1.HV1", "V3.P2", [640, 660], [640, 730], [680, 730]),
  w("T1.HV2", "V3.P1", [720, 740]),
  w("T1.HVCT", "G18.g"),
  w("T1.HCT", "G19.g"),
  w("T1.H1", "PL.1", [520, 770], [520, 760]),
  w("T1.H2", "PL.2", [520, 810], [520, 820]),
  w("PL.1", "HT.a", [620, 760], [620, 780]),
  w("PL.2", "HT.b", [620, 820], [620, 800]),
  // filter string
  w("V3.F1", "JR16.j", [710, 610], [780, 610], [780, 690]),
  w("JR16.j", "R16.1"),
  w("R16.2", "G20.g"),
  w("JR16.j", "JA.j"),
  w("JA.j", "NA2.n"),
  w("JA.j", "C7.+"),
  w("C7.-", "G21.g"),
  w("JA.j", "R17.1"),
  w("R17.2", "JB.j"),
  w("JB.j", "NB2.n"),
  w("JB.j", "C8.+"),
  w("C8.-", "G22.g"),
  w("JB.j", "R18.1"),
  w("R18.2", "JC.j"),
  w("JC.j", "NC3.n"),
  w("JC.j", "C9.+"),
  w("C9.-", "G23.g"),
];

const schematic: Schematic = {
  title: "Weber Maggie",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1400, y: 640, width: 420, text: "Supply letters are the sheet's: A output transformer, B screen, C V1. The sheet prints no voltages. To use a 5Y3GT tube rectifier, connect 5 VAC to pins 2 and 8 of V3's socket." },
    { id: "a2", x: 1400, y: 730, width: 420, text: "The sheet leaves the power switch's lead as an arrow, to join the transformer's 125V or 120V primary lead; it is drawn here on 120V." },
  ],
};

const entry: AmpEntry = {
  slug: "weber-maggie",
  name: "Maggie",
  maker: "Weber",
  family: "Maggie",
  years: "2010",
  era: "Kit",
  kit: { seller: "Weber", url: "https://www.tedweber.com/maggie-c-kt/" },
  inspiredBy: "Fender Princeton 5F2-A",
  summary:
    "Weber's own single-ended kit: a tweed Princeton-style volume and tone preamp with a three-way boost/voicing switch on the first stage's cathode, driving one cathode-biased 6L6GC, with negative feedback, an impedance switch and a copper cap or 5Y3GT rectifier.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Weber's schematic Rev 1.0, dated 7/23/2010, a clean CAD drawing with every value legible. The layout drawing (a later revision, 09/19/14) was used only as a cross-check and is not transcribed yet, so this entry has no layout. The schematic is followed where the two differ: the 6L6GC cathode resistor is 500 ohms on the schematic and 470 ohms on the layout, and C8 is 16µF on the schematic and 8µF on the layout. Check the impedance switch before use: the schematic marks its positions 8 and 4 ohms, but it switches the gray and yellow leads, which the layout lists as 16 and 8 ohms. The pots' end lugs were taken from the layout. The sheet prints no voltages. The 125V/120V primary choice is left open on the sheet (drawn on 120V). The tweed Princeton comparison is ours, not Weber's.",
  sources: [
    { file: "Amps1/Weber/Weber Original/Maggie/Maggie Schematic.jpg", contains: ["schematic", "notes"] },
    { file: "Amps1/Weber/Weber Original/Maggie/Maggie Layout.jpg", contains: ["layout", "notes"] },
  ],
  specs: {
    power: "Not stated (one 6L6GC, single-ended, WSE15 output transformer)",
    preamp: "12AX7B",
    powerTubes: "1 × 6L6GC (single-ended, cathode bias)",
    rectifier: "WY3GT copper cap (solid state), or 5Y3GT",
    bias: "cathode",
    controls: "Volume, Tone, Boost/Voicing (3-way); impedance switch, power",
    speaker: "Two jacks; see the note on the impedance switch",
    difficulty: 2,
    buildHours: "12–20",
    approxCost: "$400–650",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "WY3GT copper cap",
    bias: "cathode",
    powerTube: "6L6GC",
    powerTubeCount: 1,
    board: "turret",
    extraSteps: [
      {
        title: "Shielded input lead",
        body: "Run shielded wire from the input jack to R2 (68K), with the shield grounded at the jack end, and mount R2 right at V1 pin 2, as the sheet shows.",
      },
    ],
  }),
  biasing: standardBiasing({ method: "cathode", tube: "6L6GC", tubeCount: 1, platePin: "3", cathodePin: "8", cathodeResistor: 500 }),
  mods: [
    {
      title: "5Y3GT tube rectifier",
      body: "Weber's own option, printed on the schematic: to use a 5Y3GT instead of the WY3GT copper cap, connect the 5 VAC winding to pins 2 and 8 of V3's socket.",
      patch: {
        changeParts: [{ id: "V3", set: { value: "5Y3GT", role: "Tube rectifier, heated by the 5V winding." } }],
        addWires: [
          { id: "mod-5y3-w1", a: "T1.Y1", b: "V3.F2", via: [[890, 840], [890, 580], [690, 580]] },
          { id: "mod-5y3-w2", a: "T1.Y2", b: "JA.j", via: [[910, 860], [910, 690]] },
        ],
      },
    },
    {
      title: "Lift the negative feedback",
      body: "Disconnect the 68K feedback resistor (R14) for more gain and a looser, rougher tone, a common option on tweed-style single-ended amps.",
      patch: { removeParts: ["R14"] },
    },
  ],
  extraBom: standardHardware({
    board: "turret",
    octal: 2,
    noval: 1,
    knobs: 2,
    extra: [
      { item: "Switched input jack", qty: 1 },
      { item: "Speaker jacks", qty: 2 },
      { item: "Boost/voicing switch (SPDT, center off)", qty: 1 },
      { item: "Impedance switch (DPDT)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
