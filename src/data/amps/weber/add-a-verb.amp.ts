/**
 * Weber Add-a-Verb: stand-alone reverb unit, transcribed from Weber's own schematic (dated July 26, 2008),
 * Amps1/Weber/Weber Original/Add-a-Verb/Add-a-Verb Schematic.jpg.
 *
 * Reference designators are the sheet's; its bridge rectifier has none and is drawn as four diodes (BR here).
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

/** Rungs of the current-sensing ladder: junctions at the cap, D-up and D-down columns */
const rungY = [850, 930, 1010, 1090, 1170];
const colX = [170, 260, 350];

const ladder: Part[] = [
  ...rungY.flatMap((y, r) => colX.map((x, k) => jn(`JL${r}${k}`, x, y))),
  ...["C16", "C17", "C18", "C19"].map((id, i) => c("capacitor", id, colX[0], rungY[i] + 40, 90, ".01µF", "Across one step of the current-sensing diodes.")),
  ...["D4", "D2", "D10", "D6"].map((id, i) => c("diode", id, colX[1], rungY[i] + 40, 270, "", "Current-sensing diode: the socket's current makes a small voltage across the string. The sheet gives no type.")),
  ...["D5", "D3", "D1", "D7"].map((id, i) => c("diode", id, colX[2], rungY[i] + 40, 90, "", "Current-sensing diode, for the other half cycle. The sheet gives no type.")),
];

const parts: Part[] = [
  /* ---- Input and reverb send ---- */
  c("jacksw", "J1", 60, 300, 0, "Input", "Input jack. Its switch grounds the tip with no plug."),
  gnd("G1", 120, 280),
  gnd("G2", 90, 340),
  jn("JN2", 170, 300),
  c("resistor", "R1", 170, 350, 90, "1M", "Input grid-leak resistor."),
  gnd("G3", 170, 390),
  jn("JN1", 260, 300),
  tri("V1a", 400, 300, 0, "12AT7", "First reverb send stage."),
  jn("JK1", 400, 350),
  c("resistor", "R2", 400, 400, 90, "1.5K", "V1a cathode resistor."),
  gnd("G4", 400, 440),
  c("ecap", "C12", 470, 400, 90, "25µF", "V1a cathode bypass.", { rating: "25V" }),
  gnd("G5", 470, 440),
  c("resistor", "R9", 400, 220, 90, "100K", "V1a plate load, lower part: the output is taken above it."),
  jn("JP1", 400, 180),
  c("resistor", "R8", 400, 140, 90, "10K", "V1a plate load, upper part."),
  nl("NB1", 400, 100, 270, "B"),
  c("capacitor", "C1", 480, 180, 0, ".01µF", "Coupling cap to the dwell control."),
  c("pot", "R3", 610, 330, 90, "250K-L", "Dwell control: how hard the springs are driven.", { panel: "Dwell" }),
  gnd("G6", 610, 370),
  tri("V1b", 760, 330, 0, "12AT7", "Second reverb send stage, driving V3."),
  c("resistor", "R4", 760, 420, 90, "1.5K", "V1b cathode resistor (no bypass cap)."),
  gnd("G7", 760, 460),
  jn("JP2", 760, 260),
  c("resistor", "R5", 760, 210, 90, "100K", "V1b plate load."),
  nl("NB2", 760, 170, 270, "B"),
  c("capacitor", "C2", 840, 260, 0, ".0022µF", "Coupling cap to V3: small, so little bass reaches the springs."),
  jn("JG3", 930, 330),
  c("resistor", "R6", 930, 390, 90, "220K", "V3 grid-leak resistor."),
  gnd("G8", 930, 430),
  c("pentode", "V3", 1050, 330, 0, "6K6GT", "Drives the reverb springs, not a speaker.", { pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  jn("JK3", 1050, 380),
  c("resistor", "R17", 1050, 420, 90, "1K", "V3 cathode bias resistor.", { rating: "2W" }),
  gnd("G9", 1050, 460),
  c("ecap", "C11", 1130, 420, 90, "25µF", "V3 cathode bypass.", { rating: "25V" }),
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
  c("block", "T1", 1610, 310, 0, "4AB3C1B", "Spring reverb tank. The sheet draws it as two transformers joined by a spring: pins 1 and 2 are its input, 3 and 4 its output.", {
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
  c("jack", "J8", 1770, 70, 0, "Footswitch", "Footswitch jack: the pedal grounds the recovery grid to silence the reverb."),
  gnd("G18", 1800, 110),

  /* ---- Reverb recovery, tone, mix ---- */
  jn("JR", 1890, 300),
  tri("V2a", 2010, 300, 0, "12AX7B", "Reverb recovery stage. It has no grid-leak resistor on the sheet: the tank's coil does that job."),
  jn("JK5", 2010, 350),
  c("resistor", "R7", 2010, 400, 90, "1.5K", "V2a cathode resistor."),
  gnd("G19", 2010, 440),
  c("ecap", "C10", 2080, 400, 90, "250µF", "V2a cathode bypass.", { rating: "6V" }),
  gnd("G20", 2080, 440),
  jn("JP3", 2010, 230),
  c("resistor", "R16", 2010, 170, 90, "100K", "V2a plate load."),
  nl("NB3", 2010, 130, 270, "B"),
  c("capacitor", "C3", 2100, 230, 0, ".1µF", "V2a coupling cap."),
  c("pot", "R15", 2220, 310, 90, "50K-L", "Tone control for the reverb."),
  c("capacitor", "C4", 2220, 390, 90, ".01µF", "Tone cap to ground: cuts the highs."),
  gnd("G21", 2220, 430),
  c("capacitor", "C13", 2310, 310, 0, "250pF", "Coupling cap to the mix control: small, so it removes the bass."),
  c("pot", "R10", 2410, 400, 90, "250K-L", "Mix control: blends from the dry signal at one end to the reverb at the other.", { panel: "Mix" }),
  c("jack", "J7", 2570, 400, 0, "Output", "Output jack, to an amplifier's input.", { mirror: true }),
  gnd("G22", 2540, 440),

  /* ---- Dry signal ---- */
  c("capacitor", "C6", 900, 620, 0, ".047µF", "Takes the dry signal from the input jack to the cathode follower."),
  jn("JG4", 1000, 620),
  c("resistor", "R11", 1000, 570, 90, "2.2M", "V2b grid bias divider, upper part."),
  nl("NB4", 1000, 530, 270, "B"),
  c("resistor", "R12", 1000, 670, 90, "2.2M", "V2b grid bias divider, lower part."),
  gnd("G23", 1000, 710),
  tri("V2b", 1130, 620, 0, "12AX7B", "Cathode follower for the dry signal."),
  nl("NB5", 1130, 560, 270, "B"),
  jn("JK6", 1130, 680),
  c("resistor", "R13", 1130, 730, 90, "100K", "V2b cathode load."),
  gnd("G24", 1130, 770),
  c("capacitor", "C5", 1700, 680, 0, ".1µF", "Dry signal to the mix control."),

  /* ---- Auto power-on circuit ---- */
  ...ladder,
  jn("JH", 440, 1090),
  c("ecap", "C14", 520, 1090, 180, "4700µF", "Voltage doubler input cap: turns the small voltage across the sensing diodes into DC for the relay. Printed 4700, with no unit."),
  jn("JD9", 600, 1090),
  c("diode", "D9", 600, 1130, 270, "", "Voltage doubler diode. The sheet gives no type."),
  jn("JB9", 600, 1170),
  c("diode", "D8", 680, 1090, 0, "", "Voltage doubler diode. The sheet gives no type."),
  jn("JC15", 760, 1090),
  c("ecap", "C15", 760, 1130, 90, "4700µF", "Voltage doubler reservoir cap, across the relay coil. Printed 4700, with no unit."),
  jn("JB15", 760, 1170),
  c("block", "K1", 900, 1100, 0, "Relay coil", "Coil of relay K1, which switches this unit's own power on. The sheet gives no type.", {
    blockPins: [
      { name: "a", side: "L", label: "coil" },
      { name: "b", side: "L", label: "coil" },
    ],
  }),
  jn("JBK", 830, 1170),
  jn("JKC", 880, 1170),
  c("spdt", "K1a", 960, 1170, 0, "", "Relay K1, first contact set. At rest it sits on the unused contact.", { ref: "K1" }),
  c("spdt", "K1b", 960, 1250, 0, "", "Relay K1, second contact set, in parallel with the first.", { ref: "K1" }),
  jn("JF", 1040, 1260),
  jn("JJ9", 210, 1170),
  c("block", "J9", 280, 1240, 0, "Aux socket", "Mains outlet for the amplifier: 4A maximum. Switching the amp on makes the relay switch this unit on.", {
    blockPins: [
      { name: "H", side: "L", label: "" },
      { name: "N", side: "R", label: "" },
      { name: "E", side: "R", label: "earth" },
    ],
  }),
  gnd("G25", 370, 1250),

  /* ---- Mains and power transformer ---- */
  p("acin", "J6", 60, 1330, 0, { ref: "J6", value: "Plug", role: "3-prong mains plug; earth goes to the chassis." }),
  gnd("G26", 50, 1370),
  jn("JNN", 400, 1400),
  c("fuse", "F1", 1120, 1260, 0, "1A", "Mains fuse for this unit.", { rating: "slo-blo" }),
  c("xfmr", "T3", 1300, 1300, 0, "WRVBPT", "Power transformer. US primary: blue 125V, brown 120V, black common. EU version: gray 240V, blue 220V, brown 120V, black common. HV: red leads, no center tap.", {
    windings: [
      { side: "L", pins: ["125", "120", "COM"], label: "125/120/0" },
      { side: "R", pins: ["HV1", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "Heaters" },
    ],
  }),
  gnd("G27", 1360, 1320),
  c("block", "HT", 1460, 1320, 0, "Filaments, pilot", "Filaments and pilot lamp. The sheet: 9 pin tubes 4-5 and 9, octal tube 2 and 7.", {
    blockPins: [
      { name: "a", side: "L", label: "" },
      { name: "b", side: "L", label: "" },
    ],
  }),

  /* ---- Rectifier and filter string ---- */
  c("diode", "BRa", 1560, 1210, 270, "", "One of the four diodes of the bridge rectifier, a single part on the sheet with no type.", { ref: "BR" }),
  c("diode", "BRb", 1650, 1210, 270, "", "One of the four diodes of the bridge rectifier, a single part on the sheet with no type.", { ref: "BR" }),
  jn("JA1", 1560, 1250),
  jn("JA2", 1650, 1270),
  c("diode", "BRc", 1560, 1330, 270, "", "One of the four diodes of the bridge rectifier, a single part on the sheet with no type.", { ref: "BR" }),
  c("diode", "BRd", 1650, 1330, 270, "", "One of the four diodes of the bridge rectifier, a single part on the sheet with no type.", { ref: "BR" }),
  jn("JBN", 1600, 1380),
  gnd("G28", 1600, 1390),
  jn("JBP", 1650, 1170),
  c("resistor", "RT1", 1740, 1170, 0, "Thermistor", "Inrush-limiting thermistor in the B+ line. The sheet gives no value."),
  jn("JC7", 1820, 1170),
  c("ecap", "C7", 1820, 1220, 90, "40µF", "First filter cap.", { rating: "450V" }),
  gnd("G29", 1820, 1260),
  c("choke", "L4", 1910, 1170, 0, "W022699", "Filter choke."),
  jn("JNA", 2000, 1170),
  nl("NA2", 2000, 1150, 270, "A"),
  c("ecap", "C8", 2000, 1220, 90, "40µF", "Node A filter cap (reverb driver).", { rating: "450V" }),
  gnd("G30", 2000, 1260),
  c("resistor", "R14", 2090, 1170, 0, "10K", "Dropping resistor to node B.", { rating: "1W" }),
  jn("JNB", 2180, 1170),
  nl("NB6", 2180, 1150, 270, "B"),
  c("ecap", "C9", 2180, 1220, 90, "40µF", "Node B filter cap (V1 and V2).", { rating: "450V" }),
  gnd("G31", 2180, 1260),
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
  w("JN1.j", "V1a.G"),
  w("V1a.K", "JK1.j"),
  w("JK1.j", "R2.1"),
  w("R2.2", "G4.g"),
  w("JK1.j", "C12.+", [470, 350]),
  w("C12.-", "G5.g"),
  w("V1a.P", "R9.2"),
  w("R9.1", "JP1.j"),
  w("JP1.j", "R8.2"),
  w("R8.1", "NB1.n"),
  w("JP1.j", "C1.1"),
  w("C1.2", "R3.cw", [610, 180]),
  w("R3.ccw", "G6.g"),
  w("R3.w", "V1b.G"),
  w("V1b.K", "R4.1"),
  w("R4.2", "G7.g"),
  w("V1b.P", "JP2.j"),
  w("JP2.j", "R5.2"),
  w("R5.1", "NB2.n"),
  w("JP2.j", "C2.1"),
  w("C2.2", "JG3.j", [930, 260]),
  w("JG3.j", "R6.1"),
  w("R6.2", "G8.g"),
  w("JG3.j", "V3.G1"),
  w("V3.K", "JK3.j"),
  w("JK3.j", "R17.1"),
  w("R17.2", "G9.g"),
  w("JK3.j", "C11.+", [1130, 380]),
  w("C11.-", "G10.g"),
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
  w("JJ3.j", "T1.1"),
  w("T1.2", "G14.g"),
  w("T1.3", "JJ4.j"),
  w("T1.4", "G15.g"),
  w("J4.T", "JJ4.j", [1730, 200]),
  w("J4.S", "G16.g"),
  w("JJ4.j", "JJ5.j"),
  w("J5.T", "JJ5.j", [1780, 200]),
  w("J5.S", "G17.g"),
  w("JJ5.j", "JR.j"),
  w("J8.T", "JR.j", [1890, 70]),
  w("J8.S", "G18.g"),
  // recovery, tone, mix
  w("JR.j", "V2a.G"),
  w("V2a.K", "JK5.j"),
  w("JK5.j", "R7.1"),
  w("R7.2", "G19.g"),
  w("JK5.j", "C10.+", [2080, 350]),
  w("C10.-", "G20.g"),
  w("V2a.P", "JP3.j"),
  w("JP3.j", "R16.2"),
  w("R16.1", "NB3.n"),
  w("JP3.j", "C3.1"),
  w("C3.2", "R15.cw", [2220, 230]),
  w("R15.ccw", "C4.1"),
  w("C4.2", "G21.g"),
  w("R15.w", "C13.1"),
  w("C13.2", "R10.cw", [2410, 310]),
  w("R10.w", "J7.T"),
  w("J7.S", "G22.g"),
  // dry signal
  w("JN1.j", "C6.1", [260, 620]),
  w("C6.2", "JG4.j"),
  w("JG4.j", "R11.2"),
  w("R11.1", "NB4.n"),
  w("JG4.j", "R12.1"),
  w("R12.2", "G23.g"),
  w("JG4.j", "V2b.G"),
  w("V2b.P", "NB5.n"),
  w("V2b.K", "JK6.j"),
  w("JK6.j", "R13.1"),
  w("R13.2", "G24.g"),
  w("JK6.j", "C5.1"),
  w("C5.2", "R10.ccw", [2410, 680]),
  // sensing ladder
  ...[0, 1, 2, 3].flatMap((r) => [
    w(`JL${r}0.j`, `${["C16", "C17", "C18", "C19"][r]}.1`),
    w(`${["C16", "C17", "C18", "C19"][r]}.2`, `JL${r + 1}0.j`),
    w(`JL${r}1.j`, `${["D4", "D2", "D10", "D6"][r]}.k`),
    w(`${["D4", "D2", "D10", "D6"][r]}.a`, `JL${r + 1}1.j`),
    w(`JL${r}2.j`, `${["D5", "D3", "D1", "D7"][r]}.a`),
    w(`${["D5", "D3", "D1", "D7"][r]}.k`, `JL${r + 1}2.j`),
    w(`JL${r}0.j`, `JL${r}1.j`),
    w(`JL${r}1.j`, `JL${r}2.j`),
  ]),
  w("JL00.j", "JL40.j", [100, 850], [100, 1170]),
  w("JL40.j", "JJ9.j"),
  w("JJ9.j", "JL41.j"),
  w("JL41.j", "JL42.j"),
  w("JL02.j", "JH.j", [440, 850]),
  // relay supply and contacts
  w("JH.j", "C14.-"),
  w("C14.+", "JD9.j"),
  w("JD9.j", "D9.k"),
  w("D9.a", "JB9.j"),
  w("JL42.j", "JB9.j"),
  w("JD9.j", "D8.a"),
  w("D8.k", "JC15.j"),
  w("JC15.j", "C15.+"),
  w("C15.-", "JB15.j"),
  w("JB9.j", "JB15.j"),
  w("JC15.j", "K1.a"),
  w("K1.b", "JBK.j", [830, 1110]),
  w("JB15.j", "JBK.j"),
  w("JBK.j", "JKC.j"),
  w("JKC.j", "K1a.C"),
  w("JKC.j", "K1b.C", [880, 1250]),
  w("K1a.B", "JF.j", [1040, 1180]),
  w("K1b.B", "JF.j"),
  w("JF.j", "F1.1"),
  w("F1.2", "T3.120", [1200, 1260], [1200, 1300]),
  // plug, socket
  w("JJ9.j", "J9.H"),
  w("J9.E", "G25.g"),
  w("J9.N", "JNN.j", [400, 1230]),
  w("J6.E", "G26.g"),
  w("J6.L", "JH.j", [440, 1320]),
  w("J6.N", "JNN.j", [120, 1340], [120, 1400]),
  w("JNN.j", "T3.COM", [1220, 1400], [1220, 1320]),
  // heaters, bridge
  w("T3.HCT", "G27.g"),
  w("T3.H1", "HT.a", [1390, 1300], [1390, 1310]),
  w("T3.H2", "HT.b", [1390, 1340], [1390, 1330]),
  w("T3.HV1", "JA1.j"),
  w("T3.HV2", "JA2.j"),
  w("JA1.j", "BRa.a"),
  w("JA2.j", "BRb.a"),
  w("BRc.k", "JA1.j"),
  w("BRd.k", "JA2.j"),
  w("BRc.a", "JBN.j", [1560, 1380]),
  w("BRd.a", "JBN.j", [1650, 1380]),
  w("JBN.j", "G28.g"),
  w("BRa.k", "JBP.j", [1560, 1170]),
  w("BRb.k", "JBP.j"),
  // filter string
  w("JBP.j", "RT1.1"),
  w("RT1.2", "JC7.j"),
  w("JC7.j", "C7.+"),
  w("C7.-", "G29.g"),
  w("JC7.j", "L4.1"),
  w("L4.2", "JNA.j"),
  w("JNA.j", "NA2.n"),
  w("JNA.j", "C8.+"),
  w("C8.-", "G30.g"),
  w("JNA.j", "R14.1"),
  w("R14.2", "JNB.j"),
  w("JNB.j", "NB6.n"),
  w("JNB.j", "C9.+"),
  w("C9.-", "G31.g"),
];

const schematic: Schematic = {
  title: "Weber Add-a-Verb",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 520, y: 860, width: 460, text: "As printed, the wire at the far left joins the top and bottom of the sensing ladder, which shorts it out: the relay would never pull in. This looks like a drawing error on the sheet. See the mod that removes it." },
    { id: "a2", x: 520, y: 940, width: 460, text: "Weber's layout shows this auto power-on circuit (ladder, relay, socket) as one preassembled board. All of it is live mains." },
    { id: "a3", x: 1800, y: 1330, width: 520, text: "Supply letters are the sheet's: A reverb driver, B V1 and V2. The sheet prints no voltages." },
    { id: "a4", x: 1800, y: 1390, width: 520, text: "The sheet leaves the fuse's lead as an arrow, to join the transformer's 125V or 120V primary lead; it is drawn here on 120V." },
  ],
};

const entry: AmpEntry = {
  slug: "weber-add-a-verb",
  name: "Add-a-Verb",
  maker: "Weber",
  family: "Add-a-Verb",
  years: "2008",
  era: "Kit",
  inspiredBy: "Fender Reverb Unit 6G15",
  summary:
    "Weber's stand-alone tube spring reverb kit: it goes between the guitar and any amp. A 12AT7 and a 6K6GT drive the springs, and a 12AX7B recovers them and passes the dry signal. Dwell, Tone and Mix controls. The amp plugs into a socket on the unit, and an automatic circuit switches the reverb on with it. It has no power amp or speaker of its own.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Weber's schematic dated July 26, 2008, a clean CAD drawing with every value legible. Check the auto power-on circuit first: the sheet draws a wire joining the top and bottom of the sensing-diode ladder, which shorts it, so the relay could never pull in. It looks like a drawing error, but it is kept as printed, with a mod that removes it. C14 and C15 are printed 4700 with no unit; they are read as µF. Their + ends are taken from the drawing's plates and the diodes' direction. Which relay contacts are closed at rest is read from the drawing's arrows (the unused ones here). Not on the sheet and left out: the types of all diodes, the bridge, the thermistor and the relay, and the schematic's voltages (the layout prints some). The bridge has no reference on the sheet and is drawn here as four diodes (BR), and the tank (T1) as a block. The 125V/120V primary choice is left open on the sheet (drawn on 120V). The layout drawing (Rev 08/23/06) was used only as a cross-check and is not transcribed yet, so this entry has no layout. The 6G15 comparison is ours, not Weber's.",
  sources: [
    { file: "Amps1/Weber/Weber Original/Add-a-Verb/Add-a-Verb Schematic.jpg", contains: ["schematic", "notes"] },
    { file: "Amps1/Weber/Weber Original/Add-a-Verb/Add-a-Verb Layout.jpg", contains: ["layout", "voltages", "notes"] },
  ],
  specs: {
    power: "None (an effect unit: line-level output)",
    preamp: "1 × 12AT7 (reverb send), 1 × 12AX7B (reverb recovery and dry-signal cathode follower)",
    powerTubes: "1 × 6K6GT (drives the reverb springs, not a speaker)",
    rectifier: "Solid state (bridge)",
    bias: "cathode",
    controls: "Dwell, Tone, Mix; footswitch",
    speaker: "None: the output goes to an amplifier's input",
    difficulty: 3,
    buildHours: "15–22",
    approxCost: "$350–600",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "cathode",
    powerTube: "6K6GT",
    powerTubeCount: 1,
    board: "turret",
    reverb: true,
    extraSteps: [
      {
        title: "Auto power-on board",
        body: "The amp plugs into the unit's own mains socket (J9), 4 amps maximum. When the amp is switched on, its current through the sensing diodes pulls in relay K1, which powers the reverb. Weber supplied this as a preassembled board. Check the ladder against the note on the schematic: the link drawn across it must not be there for the circuit to work.",
        warning: "Everything on this board is at mains voltage whenever the unit is plugged in, even with the amp off.",
      },
    ],
  }).map((s) => {
    if (s.title === "Output transformer and speaker")
      return {
        title: "Reverb transformer",
        body: "Wire T2's primary between the 6K6GT's plate (blue) and node A (red), and its secondary (green, black) to the jack that feeds the springs. This unit has no speaker output: its output jack goes to the input of an amp.",
        warning: "Don't run the unit with the 6K6GT fitted and the spring tank unplugged: T2 needs its load.",
      };
    if (s.title === "First power-up (staged)") return { ...s, body: s.body.replace("connect the speaker", "connect the spring tank") };
    if (s.title === "Check the bias and play")
      return { ...s, body: "Follow the Biasing tab for the 6K6GT. Then plug a guitar into the input and the output into an amp. Start with Dwell and Mix at the middle: Dwell sets how hard the springs are driven, Mix how much of them you hear." };
    return s;
  }),
  biasing: standardBiasing({ method: "cathode", tube: "6K6GT", tubeCount: 1, platePin: "3", cathodePin: "8", cathodeResistor: 1000 }),
  mods: [
    {
      title: "Remove the link across the sensing ladder",
      body: "The schematic draws a wire joining the two ends of the sensing-diode ladder (D1 to D7, D10). It shorts the diodes, so the relay could not sense the amp's current. Without the link the amp's current passes through the diodes and the auto power-on works. This is our reading of the circuit, not a note on the sheet.",
      patch: { removeWires: [{ a: "JL00.j", b: "JL40.j" }] },
    },
  ],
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
      { item: "3-prong mains outlet for the amp", qty: 1 },
      { item: "Cabinet for the unit", qty: 1 },
    ],
  }).filter((x) => x.item !== "Speaker cabinet / combo cab"),
  schematic,
};

export default entry;
