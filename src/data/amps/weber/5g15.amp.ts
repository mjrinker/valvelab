/**
 * Weber 5G15: stand-alone reverb unit, transcribed from Weber's own schematic (titled "Reverb",
 * dated December 25, 2004), Amps1/Weber/Classic 50s American/5G15/5G15 Schematic.jpg.
 *
 * Reference designators are the sheet's, except the bridge rectifier, which has none and is drawn as four diodes (BR here).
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
  /* ---- Input and reverb send ---- */
  c("jacksw", "J1", 60, 300, 0, "Input", "Input jack. Its switch grounds the tip with no plug."),
  gnd("G1", 120, 280),
  gnd("G2", 90, 340),
  jn("JN2", 170, 300),
  c("resistor", "R1", 170, 350, 90, "1M", "Input grid-leak resistor."),
  gnd("G3", 170, 390),
  jn("JN1", 260, 300),
  tri("V2a", 400, 300, 0, "12AT7", "First reverb send stage."),
  jn("JK1", 400, 350),
  c("resistor", "R2", 400, 400, 90, "1.5K", "V2a cathode resistor."),
  gnd("G4", 400, 440),
  c("ecap", "C1", 470, 400, 90, "25µF", "V2a cathode bypass.", { rating: "25V" }),
  gnd("G5", 470, 440),
  c("resistor", "R10", 400, 220, 90, "100K", "V2a plate load, lower part: the output is taken above it."),
  jn("JP1", 400, 180),
  c("resistor", "R9", 400, 140, 90, "10K", "V2a plate load, upper part."),
  nl("NB1", 400, 100, 270, "B"),
  c("capacitor", "C2", 480, 180, 0, ".01µF", "Coupling cap to the dwell control."),
  c("pot", "R3", 610, 330, 90, "250K-L", "Dwell control: how hard the springs are driven.", { panel: "Dwell" }),
  gnd("G6", 610, 370),
  tri("V2b", 760, 330, 0, "12AT7", "Second reverb send stage, driving V3."),
  c("resistor", "R4", 760, 420, 90, "1.5K", "V2b cathode resistor (no bypass cap)."),
  gnd("G7", 760, 460),
  jn("JP2", 760, 260),
  c("resistor", "R5", 760, 210, 90, "100K", "V2b plate load."),
  nl("NB2", 760, 170, 270, "B"),
  c("capacitor", "C3", 840, 260, 0, ".0022µF", "Coupling cap to V3: small, so little bass reaches the springs."),
  jn("JG3", 930, 330),
  c("resistor", "R6", 930, 390, 90, "220K", "V3 grid-leak resistor."),
  gnd("G8", 930, 430),
  c("pentode", "V3", 1050, 330, 0, "6V6GT", "Drives the reverb springs, not a speaker.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  jn("JK3", 1050, 380),
  c("resistor", "R7", 1050, 420, 90, "1K", "V3 cathode bias resistor.", { rating: "2W" }),
  gnd("G9", 1050, 460),
  c("ecap", "C4", 1130, 420, 90, "25µF", "V3 cathode bypass.", { rating: "25V" }),
  gnd("G10", 1130, 460),
  jn("JSC", 1170, 320),
  nl("NA1", 1170, 350, 90, "A"),
  c("xfmr", "T2", 1280, 310, 0, "W022905", "Reverb transformer: matches V3 to the springs. Primary: blue (plate), red (B+). Secondary: green, black.", {
    windings: [
      { side: "L", pins: ["BLU", "RED"], label: "Primary" },
      { side: "R", pins: ["GRN", "BLK"], label: "Sec." },
    ],
  }),
  gnd("G11", 1330, 340),

  /* ---- Spring tank and its jacks ---- */
  c("jack", "J2", 1390, 200, 0, "To tank", "Jack on the unit for the cable to the spring tank's input."),
  gnd("G12", 1420, 230),
  jn("JJ2", 1440, 300),
  c("jack", "J3", 1540, 200, 0, "Tank in", "Input jack on the spring tank.", { mirror: true }),
  gnd("G13", 1510, 230),
  jn("JJ3", 1490, 300),
  c("block", "T3", 1610, 310, 0, "4AB3C1B", "Spring reverb tank. The sheet draws it as two transformers joined by a spring: pins 1 and 2 are its input, 3 and 4 its output.", {
    blockPins: [
      { name: "1", side: "L", label: "1" },
      { name: "2", side: "L", label: "2" },
      { name: "3", side: "R", label: "3" },
      { name: "4", side: "R", label: "4" },
    ],
  }),
  gnd("G14", 1560, 350),
  gnd("G15", 1660, 350),
  c("jack", "J4", 1680, 200, 0, "Tank out", "Output jack on the spring tank."),
  gnd("G16", 1710, 230),
  jn("JJ4", 1730, 300),
  c("jack", "J5", 1830, 200, 0, "From tank", "Jack on the unit for the cable from the spring tank's output.", { mirror: true }),
  gnd("G17", 1800, 230),
  jn("JJ5", 1780, 300),
  c("jack", "J7", 1770, 70, 0, "Footswitch", "Footswitch jack, wired to the recovery grid: the pedal grounds the recovery grid to silence the reverb."),
  gnd("G18", 1800, 110),

  /* ---- Reverb recovery, tone, mix ---- */
  jn("JR", 1890, 300),
  tri("V1a", 2010, 300, 0, "12AX7B", "Reverb recovery stage. It has no grid-leak resistor on the sheet: the tank's coil does that job."),
  jn("JK5", 2010, 350),
  c("resistor", "R8", 2010, 400, 90, "1.5K", "V1a cathode resistor."),
  gnd("G19", 2010, 440),
  c("ecap", "C5", 2080, 400, 90, "250µF", "V1a cathode bypass.", { rating: "6V" }),
  gnd("G20", 2080, 440),
  jn("JP3", 2010, 230),
  c("resistor", "R11", 2010, 170, 90, "100K", "V1a plate load."),
  nl("NB3", 2010, 130, 270, "B"),
  c("capacitor", "C6", 2100, 230, 0, ".1µF", "V1a coupling cap."),
  c("pot", "R17", 2220, 310, 90, "50K-L", "Tone control for the reverb."),
  c("capacitor", "C7", 2220, 390, 90, ".01µF", "Tone cap to ground: cuts the highs."),
  gnd("G21", 2220, 430),
  c("capacitor", "C8", 2310, 310, 0, "250pF", "Coupling cap to the mix control: small, so it removes the bass."),
  c("pot", "R12", 2410, 400, 90, "250K-L", "Mix control: blends from the dry signal at one end to the reverb at the other.", { panel: "Mix" }),
  c("jack", "J6", 2570, 400, 0, "Output", "Output jack, to an amplifier's input.", { mirror: true }),
  gnd("G22", 2540, 440),

  /* ---- Dry signal ---- */
  c("capacitor", "C10", 900, 620, 0, ".047µF", "Takes the dry signal from the input jack to the cathode follower."),
  jn("JG4", 1000, 620),
  c("resistor", "R13", 1000, 570, 90, "2.2M", "V1b grid bias divider, upper part."),
  nl("NB4", 1000, 530, 270, "B"),
  c("resistor", "R14", 1000, 670, 90, "2.2M", "V1b grid bias divider, lower part."),
  gnd("G23", 1000, 710),
  tri("V1b", 1130, 620, 0, "12AX7B", "Cathode follower for the dry signal."),
  nl("NB5", 1130, 560, 270, "B"),
  jn("JK6", 1130, 680),
  c("resistor", "R15", 1130, 730, 90, "100K", "V1b cathode load."),
  gnd("G24", 1130, 770),
  c("capacitor", "C9", 1700, 680, 0, ".1µF", "Dry signal to the mix control."),

  /* ---- Mains and power transformer ---- */
  p("acin", "JAC", 60, 1070, 0, { ref: "J7", value: "AC cord", role: "3-prong mains connection; earth goes to the chassis. The sheet numbers both this and the footswitch jack J6." }),
  gnd("G26", 50, 1110),
  c("switch", "S1", 150, 1060, 0, "Power", "Power switch."),
  c("fuse", "F1", 250, 1060, 0, "1A", "Mains fuse.", { rating: "slo-blo" }),
  c("xfmr", "T1", 420, 1070, 0, "WRVBPT", "Power transformer. Both primary leads are marked black on the schematic; the lead to the mains neutral joins it at a wire nut. HV: red leads, no center tap. Heaters: green, with a green/yellow center tap to ground.", {
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["HV1", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" },
    ],
  }),
  gnd("G27", 480, 1090),
  c("block", "HT", 580, 1090, 0, "Filaments, pilot", "Filaments and pilot lamp. The sheet: 9 pin tubes 4-5 and 9, octal tube 2 and 7.", {
    blockPins: [
      { name: "a", side: "L", label: "" },
      { name: "b", side: "L", label: "" },
    ],
  }),

  /* ---- Rectifier and filter string ---- */
  c("diode", "BRa", 680, 980, 270, "", "One of the four diodes of the bridge rectifier, a single part on the sheet with no type.", { ref: "BR" }),
  c("diode", "BRb", 770, 980, 270, "", "One of the four diodes of the bridge rectifier, a single part on the sheet with no type.", { ref: "BR" }),
  jn("JA1", 680, 1020),
  jn("JA2", 770, 1040),
  c("diode", "BRc", 680, 1100, 270, "", "One of the four diodes of the bridge rectifier, a single part on the sheet with no type.", { ref: "BR" }),
  c("diode", "BRd", 770, 1100, 270, "", "One of the four diodes of the bridge rectifier, a single part on the sheet with no type.", { ref: "BR" }),
  jn("JBN", 720, 1150),
  gnd("G28", 720, 1160),
  jn("JBP", 770, 940),
  c("resistor", "RT1", 860, 940, 0, "Thermistor", "Inrush-limiting thermistor in the B+ line. The sheet gives no value."),
  jn("JC7", 940, 940),
  c("ecap", "C11", 940, 990, 90, "40µF", "First filter cap.", { rating: "450V" }),
  gnd("G29", 940, 1030),
  c("choke", "L1", 1030, 940, 0, "W022699", "Filter choke."),
  jn("JNA", 1120, 940),
  nl("NA2", 1120, 920, 270, "A"),
  c("ecap", "C12", 1120, 990, 90, "40µF", "Node A filter cap (reverb driver).", { rating: "450V" }),
  gnd("G30", 1120, 1030),
  c("resistor", "R16", 1210, 940, 0, "10K", "Dropping resistor to node B.", { rating: "1W" }),
  jn("JNB", 1300, 940),
  nl("NB6", 1300, 920, 270, "B"),
  c("ecap", "C13", 1300, 990, 90, "40µF", "Node B filter cap (V1 and V2).", { rating: "450V" }),
  gnd("G31", 1300, 1030),
];

wn = 0;
const wires: Wire[] = [
  // input, reverb send
  w("J1.SW", "G1.g"),
  w("J1.S", "G2.g"),
  w("J1.T", "JN2.j"),
  w("JN2.j", "R1.1"),
  w("R1.2", "G3.g"),
  w("JN2.j", "JN1.j"),
  w("JN1.j", "V2a.G"),
  w("V2a.K", "JK1.j"),
  w("JK1.j", "R2.1"),
  w("R2.2", "G4.g"),
  w("JK1.j", "C1.+", [470, 350]),
  w("C1.-", "G5.g"),
  w("V2a.P", "R10.2"),
  w("R10.1", "JP1.j"),
  w("JP1.j", "R9.2"),
  w("R9.1", "NB1.n"),
  w("JP1.j", "C2.1"),
  w("C2.2", "R3.cw", [610, 180]),
  w("R3.ccw", "G6.g"),
  w("R3.w", "V2b.G"),
  w("V2b.K", "R4.1"),
  w("R4.2", "G7.g"),
  w("V2b.P", "JP2.j"),
  w("JP2.j", "R5.2"),
  w("R5.1", "NB2.n"),
  w("JP2.j", "C3.1"),
  w("C3.2", "JG3.j", [930, 260]),
  w("JG3.j", "R6.1"),
  w("R6.2", "G8.g"),
  w("JG3.j", "V3.G1"),
  w("V3.K", "JK3.j"),
  w("JK3.j", "R7.1"),
  w("R7.2", "G9.g"),
  w("JK3.j", "C4.+", [1130, 380]),
  w("C4.-", "G10.g"),
  w("V3.G2", "JSC.j"),
  w("JSC.j", "NA1.n"),
  w("JSC.j", "T2.RED"),
  w("V3.P", "T2.BLU", [1050, 260], [1200, 260], [1200, 300]),
  w("T2.BLK", "G11.g"),
  // tank
  w("T2.GRN", "JJ2.j"),
  w("J2.T", "JJ2.j", [1440, 200]),
  w("J2.S", "G12.g"),
  w("JJ2.j", "JJ3.j"),
  w("J3.T", "JJ3.j", [1490, 200]),
  w("J3.S", "G13.g"),
  w("JJ3.j", "T3.1"),
  w("T3.2", "G14.g"),
  w("T3.3", "JJ4.j"),
  w("T3.4", "G15.g"),
  w("J4.T", "JJ4.j", [1730, 200]),
  w("J4.S", "G16.g"),
  w("JJ4.j", "JJ5.j"),
  w("J5.T", "JJ5.j", [1780, 200]),
  w("J5.S", "G17.g"),
  w("JJ5.j", "JR.j"),
  w("J7.T", "JR.j", [1890, 70]),
  w("J7.S", "G18.g"),
  // recovery, tone, mix
  w("JR.j", "V1a.G"),
  w("V1a.K", "JK5.j"),
  w("JK5.j", "R8.1"),
  w("R8.2", "G19.g"),
  w("JK5.j", "C5.+", [2080, 350]),
  w("C5.-", "G20.g"),
  w("V1a.P", "JP3.j"),
  w("JP3.j", "R11.2"),
  w("R11.1", "NB3.n"),
  w("JP3.j", "C6.1"),
  w("C6.2", "R17.cw", [2220, 230]),
  w("R17.ccw", "C7.1"),
  w("C7.2", "G21.g"),
  w("R17.w", "C8.1"),
  w("C8.2", "R12.cw", [2410, 310]),
  w("R12.w", "J6.T"),
  w("J6.S", "G22.g"),
  // dry signal
  w("JN1.j", "C10.1", [260, 620]),
  w("C10.2", "JG4.j"),
  w("JG4.j", "R13.2"),
  w("R13.1", "NB4.n"),
  w("JG4.j", "R14.1"),
  w("R14.2", "G23.g"),
  w("JG4.j", "V1b.G"),
  w("V1b.P", "NB5.n"),
  w("V1b.K", "JK6.j"),
  w("JK6.j", "R15.1"),
  w("R15.2", "G24.g"),
  w("JK6.j", "C9.1"),
  w("C9.2", "R12.ccw", [2410, 680]),
  // mains
  w("JAC.E", "G26.g"),
  w("JAC.L", "S1.1"),
  w("S1.2", "F1.1"),
  w("F1.2", "T1.P1"),
  w("JAC.N", "T1.P2"),
  // heaters, bridge
  w("T1.HCT", "G27.g"),
  w("T1.H1", "HT.a", [510, 1070], [510, 1080]),
  w("T1.H2", "HT.b", [510, 1110], [510, 1100]),
  w("T1.HV1", "JA1.j"),
  w("T1.HV2", "JA2.j"),
  w("JA1.j", "BRa.a"),
  w("JA2.j", "BRb.a"),
  w("BRc.k", "JA1.j"),
  w("BRd.k", "JA2.j"),
  w("BRc.a", "JBN.j", [680, 1150]),
  w("BRd.a", "JBN.j", [770, 1150]),
  w("JBN.j", "G28.g"),
  w("BRa.k", "JBP.j", [680, 940]),
  w("BRb.k", "JBP.j"),
  // filter string
  w("JBP.j", "RT1.1"),
  w("RT1.2", "JC7.j"),
  w("JC7.j", "C11.+"),
  w("C11.-", "G29.g"),
  w("JC7.j", "L1.1"),
  w("L1.2", "JNA.j"),
  w("JNA.j", "NA2.n"),
  w("JNA.j", "C12.+"),
  w("C12.-", "G30.g"),
  w("JNA.j", "R16.1"),
  w("R16.2", "JNB.j"),
  w("JNB.j", "NB6.n"),
  w("JNB.j", "C13.+"),
  w("C13.-", "G31.g"),
];

const schematic: Schematic = {
  title: "Weber 5G15",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1440, y: 960, width: 520, text: "Supply letters are the sheet's: A reverb driver, B V1 and V2. The schematic prints no voltages." },
    { id: "a2", x: 1440, y: 1020, width: 520, text: "Sheet's notes: pins 4 and 5 tied together on 9 pin tubes. Capacitors are in µF and resistors 1/2 watt unless noted. Use shielded cable to connect to reverb pan." },
  ],
};

const entry: AmpEntry = {
  slug: "weber-5g15",
  name: "5G15",
  maker: "Weber",
  family: "5G15",
  code: "5G15",
  years: "2004",
  era: "Kit",
  kit: { seller: "Weber", url: "https://www.tedweber.com/5g15-c-kt/" },
  inspiredBy: "Fender Reverb Unit 6G15",
  summary:
    "Weber's stand-alone tube spring reverb kit: it goes between the guitar and any amp. A 12AT7 and a 6V6GT drive the springs, and a 12AX7B recovers them and passes the dry signal. Dwell, Tone and Mix controls, and a footswitch jack. It has no power amp or speaker of its own.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Weber's schematic (titled Reverb; the name 5G15 is from the file and the layout) dated December 25, 2004, a clean CAD drawing with every value legible. The sheet uses J7 twice, for the footswitch jack and the mains connector; both are kept. The schematic draws the power switch ahead of the fuse, the layout (08/17/07) the fuse ahead of the switch; the schematic is followed. It marks both power transformer primary leads black, where the layout lists several primary voltages (US: blue 125V, brown 120V; EU: gray 240V, blue 220V, brown 120V; black common). Not on the schematic and left out: the thermistor's value, the bridge rectifier's type, voltage ratings of the small coupling caps, the filament voltage and all voltages (the layout prints some, among them +250V at V1 pin 6 and +24V at V3's cathode). The bridge is drawn here as four diodes (BR), and the tank (T3) as a block. The layout is not transcribed yet, so this entry has no layout. The 6G15 comparison is ours, not Weber's.",
  sources: [
    { file: "Amps1/Weber/Classic 50s American/5G15/5G15 Schematic.jpg", contains: ["schematic", "notes"] },
    { file: "Amps1/Weber/Classic 50s American/5G15/5G15 Layout.jpg", contains: ["layout", "voltages", "notes"] },
  ],
  specs: {
    power: "None (an effect unit: line-level output)",
    preamp: "1 × 12AT7 (reverb send), 1 × 12AX7B (reverb recovery and dry-signal cathode follower)",
    powerTubes: "1 × 6V6GT (drives the reverb springs, not a speaker)",
    rectifier: "Solid state (bridge)",
    bias: "cathode",
    controls: "Dwell, Tone, Mix; power, footswitch",
    speaker: "None: the output goes to an amplifier's input",
    difficulty: 3,
    buildHours: "15–22",
    approxCost: "$350–600",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "6V6GT",
    powerTubeCount: 1,
    board: "turret",
    reverb: true,
  }).map((s) => {
    if (s.title === "Output transformer and speaker")
      return {
        title: "Reverb transformer",
        body: "Wire T2's primary between the 6V6GT's plate (blue) and node A (red), and its secondary (green, black) to the jack that feeds the springs. This unit has no speaker output: its output jack goes to the input of an amp.",
        warning: "Don't run the unit with the 6V6GT fitted and the spring tank unplugged: T2 needs its load.",
      };
    if (s.title === "First power-up (staged)") return { ...s, body: s.body.replace("connect the speaker", "connect the spring tank") };
    if (s.title === "Check the bias and play")
      return { ...s, body: "Follow the Biasing tab for the 6V6GT. Then plug a guitar into the input and the output into an amp. Start with Dwell and Mix at the middle: Dwell sets how hard the springs are driven, Mix how much of them you hear." };
    return s;
  }),
  biasing: standardBiasing({ method: "cathode", tube: "6V6GT", tubeCount: 1, platePin: "3", cathodePin: "8", cathodeResistor: 1000 }),
  mods: [],
  extraBom: standardHardware({
    board: "turret",
    octal: 1,
    noval: 2,
    knobs: 3,
    reverbTank: true,
    footswitch: true,
    extra: [
      { item: "Switched input jack", qty: 1 },
      { item: "Output and footswitch jacks", qty: 2 },
      { item: "Jacks for the reverb tank", qty: 2 },
      { item: "Cabinet for the unit", qty: 1 },
    ],
  }).filter((x) => x.item !== "Speaker cabinet / combo cab"),
  schematic,
};

export default entry;
