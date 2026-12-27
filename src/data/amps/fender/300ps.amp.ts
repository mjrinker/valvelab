/**
 * Fender 300 PS: transcribed from the Fender 300 PS schematic (Amps1/Fender/Misc/300PS.pdf, one
 * page, no drawing number on the sheet), voltages as printed.
 *
 * Tube letters are Fender's; the other reference designators are ours.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

/* ======================= Schematic ======================= */

let wn = 0;
const parts: Part[] = [];
const wires: Wire[] = [];
const add = (...ps: Part[]) => void parts.push(...ps);
const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({ id, kind, x, y, rot, ...extra });
const wire = (a: string, b: string, extra: Partial<Wire> = {}) => void wires.push({ id: `w${++wn}`, a, b, ...extra });
const via = (...pts: [number, number][]): Partial<Wire> => ({ via: pts });
const hv: Partial<Wire> = { route: "hv" };
const vh: Partial<Wire> = { route: "vh" };
const gnd = (id: string, x: number, y: number) => p("ground", id, x, y, 0);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string, voltage?: string) =>
  p("netlabel", id, x, y, rot, { label, voltages: voltage ? { net: voltage } : undefined });
const R = (id: string, x: number, y: number, rot: Rotation, value: string, role: string, rating = "1/2W") => p("resistor", id, x, y, rot, { ref: id, value, rating, role });
const C = (id: string, x: number, y: number, rot: Rotation, value: string, rating: string, role: string) => p("capacitor", id, x, y, rot, { ref: id, value, rating, role });
const E = (id: string, x: number, y: number, rot: Rotation, value: string, rating: string, role: string) => p("ecap", id, x, y, rot, { ref: id, value, rating, role });
const T = (id: string, x: number, y: number, value: string, role: string, pins: string, voltages: Record<string, string> = {}) => {
  const [P, G, K] = pins.split(",");
  return p("triode", id, x, y, 0, { ref: id, value, role, pinNums: { P, G, K }, voltages });
};
const POT = (id: string, x: number, y: number, value: string, panel: string, role: string, rot: Rotation = 90, extra: Partial<Part> = {}) =>
  p("pot", id, x, y, rot, { ref: id, value, panel, role, ...extra });
const block = (id: string, x: number, y: number, ref: string, value: string, role: string, pins: [string, "L" | "R" | "T" | "B", string?][]) =>
  p("block", id, x, y, 0, { ref, value, role, blockPins: pins.map(([name, side, label]) => ({ name, side, ...(label ? { label } : {}) })) });
/** Chain of wires through the listed pins. */
const chain = (...pins: string[]) => pins.slice(1).forEach((b, i) => wire(pins[i], b));

const VHV = "+700V";
const VB1 = "+340V";
const VB2 = "+320V";
const VB3 = "+300V";
const DB = "DIST BIAS";

/* ---- Inputs and first stage (V1A) ---- */
add(
  p("jack", "J1", 70, 280, 0, { ref: "J1", value: "Input 1", role: "Input 1 (Fender 011028). Its isolated extra contact is drawn at V1B's grid." }),
  p("jack", "J2", 70, 380, 0, { ref: "J2", value: "Input 2", role: "Input 2 (Fender 011028). Its isolated extra contact is drawn at V1B's grid." }),
  gnd("GJ1", 100, 320),
  gnd("GJ2", 100, 420),
  R("R1", 200, 280, 0, "33K", "Input 1 mixing resistor."),
  R("R2", 200, 380, 0, "33K", "Input 2 mixing resistor."),
  jn("JI1", 290, 280),
  jn("JI2", 290, 380),
  R("R3", 290, 440, 90, "1M", "Input grid-leak."),
  gnd("GR3", 290, 490),
  T("V1a", 490, 280, "7025", "First gain stage.", "6,7,8", { P: "+290V", K: "+1.5V" }),
  jn("K1", 490, 340),
  R("R4", 490, 390, 90, "1500", "First-stage cathode resistor."),
  gnd("GR4", 490, 440),
  E("C1", 410, 390, 90, "750µF", "3V", "First-stage cathode bypass."),
  gnd("GC1", 410, 440),
  R("R5", 490, 170, 90, "100K", "First-stage plate load.", "1W"),
  nl("B3a", 490, 110, 270, "B+3", VB3),
  jn("P1", 570, 240),
  C("C2", 570, 300, 90, "330pF", "", "From the plate to ground: rolls off the extreme highs."),
  gnd("GC2", 570, 350),
);
wire("J1.T", "R1.1");
wire("J1.S", "GJ1.g");
wire("J2.T", "R2.1");
wire("J2.S", "GJ2.g");
wire("R1.2", "JI1.j");
wire("R2.2", "JI2.j");
wire("JI1.j", "JI2.j");
wire("JI2.j", "R3.1");
wire("R3.2", "GR3.g");
wire("JI1.j", "V1a.G");
wire("V1a.K", "K1.j");
wire("K1.j", "R4.1");
wire("R4.2", "GR4.g");
wire("K1.j", "C1.+", hv);
wire("C1.-", "GC1.g");
wire("R5.1", "B3a.n");
wire("V1a.P", "R5.2");
wire("V1a.P", "P1.j");
wire("P1.j", "C2.1");
wire("C2.2", "GC2.g");

/* ---- Bass/Guitar switch, tone stack and volume ---- */
add(
  jn("P1s", 620, 240),
  R("R6", 620, 160, 90, "3.3M", "Keeps the .0047µF charged, so the switch does not pop."),
  jn("SN", 620, 90),
  jn("SN2", 700, 90),
  C("C3", 770, 90, 0, ".0047µF", "", "In Bass, shunts the first stage's highs to ground."),
  gnd("GC3", 820, 110),
  p("spdt", "SW1A", 750, 150, 0, { ref: "SW1A", value: "Bass/Guitar", mirror: true, role: "First pole of the Bass/Guitar switch (Fender 028744). Bass (as drawn): joins the .0047µF to V1A's plate. Guitar: joins the 150K to it instead." }),
  R("R7", 690, 290, 90, "150K", "In Guitar, in parallel with the 330K slope resistor: more bass and mids."),
  p("switch", "SW1B", 690, 380, 90, { ref: "SW1B", value: "Guitar", panel: "", role: "Second pole of the Bass/Guitar switch: closed in Guitar only." }),
  jn("P1b", 790, 240),
  R("R8", 790, 300, 90, "330K", "Tone-stack slope resistor."),
  jn("TX", 790, 360),
  jn("TX2", 790, 420),
  C("C4", 860, 240, 0, "330pF", "", "Treble cap."),
  POT("VR1", 920, 300, "250K-J", "Treble", "Treble control (Fender 021857)."),
  C("C5", 860, 360, 0, ".1µF", "", "Bass cap."),
  jn("TT", 920, 360),
  POT("VR2", 920, 420, "250K-J", "Bass", "Bass control (Fender 021857), wired as a variable resistor."),
  jn("TM", 920, 480),
  C("C6", 860, 480, 0, ".047µF", "", "Mid cap."),
  POT("VR3", 920, 540, "10K-J", "Mid", "Mid control (Fender 021899), wired as a variable resistor."),
  jn("TB", 920, 600),
  gnd("GTB", 920, 620),
  POT("VR4", 1080, 350, "1M-J", "Volume", "Volume control (Fender 021832)."),
  gnd("GV4", 1080, 400),
  jn("GV", 1180, 350),
  p("switch", "J2S", 1180, 420, 90, { ref: "J2 contact", value: "opens with plug", panel: "", role: "Isolated extra contact on input jack 2, closed with no plug in. In series with jack 1's contact, it mutes the amp when both inputs are empty." }),
  p("switch", "J1S", 1180, 500, 90, { ref: "J1 contact", value: "opens with plug", panel: "", role: "Isolated extra contact on input jack 1, closed with no plug in." }),
  gnd("GJS", 1180, 550),
);
wire("P1.j", "P1s.j");
wire("P1s.j", "P1b.j");
wire("R6.2", "P1s.j");
wire("R6.1", "SN.j");
wire("SN.j", "SN2.j");
wire("SN2.j", "C3.1");
wire("C3.2", "GC3.g", hv);
wire("SW1A.A", "SN2.j", hv);
wire("SW1A.C", "P1b.j", hv);
wire("SW1A.B", "R7.1", hv);
wire("R7.2", "SW1B.1");
wire("SW1B.2", "TX2.j", vh);
wire("P1b.j", "C4.1");
wire("C4.2", "VR1.cw", hv);
wire("P1b.j", "R8.1");
wire("R8.2", "TX.j");
wire("TX.j", "C5.1");
wire("C5.2", "TT.j");
wire("VR1.ccw", "TT.j");
wire("TT.j", "VR2.cw");
wire("VR2.ccw", "TM.j");
wire("VR2.w", "TM.j", via([955, 420], [955, 480]));
wire("TX.j", "TX2.j");
wire("TX2.j", "C6.1", vh);
wire("C6.2", "TM.j");
wire("TM.j", "VR3.cw");
wire("VR3.ccw", "TB.j");
wire("VR3.w", "TB.j", via([955, 540], [955, 600]));
wire("TB.j", "GTB.g");
wire("VR1.w", "VR4.cw", hv);
wire("VR4.ccw", "GV4.g");
wire("VR4.w", "GV.j");
wire("GV.j", "J2S.1");
wire("J2S.2", "J1S.1");
wire("J1S.2", "GJS.g");
wire("GV.j", "V1b.G");

/* ---- Second stage (V1B) ---- */
add(
  T("V1b", 1300, 350, "7025", "Second gain stage.", "1,2,3", { P: "+265V", K: "+1.8V" }),
  jn("K2", 1300, 410),
  R("R9", 1300, 460, 90, "1.5K", "Second-stage cathode resistor."),
  gnd("GR9", 1300, 510),
  C("C7", 1380, 460, 90, ".01µF", "", "Bypasses the cathode resistor for the highs only."),
  gnd("GC7", 1380, 510),
  R("R10", 1300, 240, 90, "47K", "Second-stage plate load.", "1W"),
  nl("B3b", 1300, 180, 270, "B+3", VB3),
  C("C8", 1420, 310, 0, ".022µF", "", "Coupling cap into the equalizer stage."),
);
wire("V1b.K", "K2.j");
wire("K2.j", "R9.1");
wire("R9.2", "GR9.g");
wire("K2.j", "C7.1", hv);
wire("C7.2", "GC7.g");
wire("V1b.P", "R10.2");
wire("R10.1", "B3b.n");
wire("V1b.P", "C8.1");
wire("C8.2", "EG.j");

/* ---- Equalizer stage (V2), Presence and five bands ---- */
add(
  jn("EG", 1500, 310),
  R("R11", 1500, 400, 90, "100K", "Equalizer stage grid resistor."),
  T("V2", 1600, 310, "12AU7A", "Equalizer stage, both halves of the tube in parallel (pins 1-6, 2-7, 3-8). The sliders sit between its plate and cathode circuits: toward the plate cuts a band, toward the cathode boosts it.", "1-6,2-7,3-8", { P: "+245V", K: "+87V" }),
  jn("EP", 1600, 270),
  R("R12", 1600, 200, 90, "22K", "Equalizer stage plate load.", "1W"),
  nl("B2a", 1600, 150, 270, "B+2", VB2),
  jn("K3", 1600, 370),
  R("R13", 1600, 420, 90, "2200", "Equalizer stage bias resistor."),
  E("C9", 1690, 420, 90, "25µF", "25V", "Across the bias resistor."),
  jn("EK", 1600, 480),
  jn("EK2", 1690, 480),
  R("R14", 1600, 530, 90, "22K", "Equalizer stage cathode load (+79V at its top).", "1W"),
  gnd("GR14", 1600, 580),
  E("C10", 1700, 270, 0, "4µF", "450V", "From the plate to the equalizer's upper line."),
  E("C11", 1750, 480, 0, "4µF", "450V", "From the cathode circuit to the equalizer's lower line."),
  jn("EL", 1990, 400),
  POT("VR5", 1990, 340, "50K-RA", "Presence", "Presence control (Fender 021915), wired as a variable resistor: boosts the band around the 011941 coil."),
  jn("PRT", 1990, 300),
  R("R15", 1840, 350, 90, "470", "Limits the Presence boost."),
  C("C12", 1840, 470, 90, ".033µF", "200V", "Tunes the Presence band with its coil."),
  p("choke", "LQP", 1840, 550, 90, { ref: "L1", value: "011941", role: "Coil of the Presence band (Fender 011941)." }),
  gnd("GLP", 1840, 600),
  R("R16", 2000, 610, 0, "33K", "Returns the sliders' common line to ground: with the pedal switch open, all five bands are flat."),
  gnd("GR16", 1950, 630),
);
wire("EG.j", "V2.G");
wire("EG.j", "R11.1");
wire("R11.2", "EK.j", vh);
wire("V2.P", "EP.j");
wire("EP.j", "R12.2");
wire("R12.1", "B2a.n");
wire("V2.K", "K3.j");
wire("K3.j", "R13.1");
wire("R13.2", "EK.j");
wire("K3.j", "C9.+", hv);
wire("C9.-", "EK2.j");
wire("EK.j", "EK2.j");
wire("EK2.j", "C11.+");
wire("EK.j", "R14.1");
wire("R14.2", "GR14.g");
wire("EP.j", "C10.+");
wire("C11.-", "EL.j", via([1800, 480], [1800, 400]));
wire("EL.j", "EB0.j");
wire("VR5.ccw", "EL.j");
wire("VR5.cw", "PRT.j");
wire("VR5.w", "PRT.j", via([2025, 340], [2025, 300]));
wire("PRT.j", "R15.1", hv);
wire("R15.2", "C12.1");
wire("C12.2", "LQP.1");
wire("LQP.2", "GLP.g");
wire("R16.1", "GR16.g", hv);

const bands: [string, string, string, string][] = [
  ["2300", ".047µF", "200V", "011942"],
  ["1250", ".082µF", "200V", "011943"],
  ["485", ".22µF", "200V", "011944"],
  ["235", ".47µF", "200V", "011945"],
  ["100", "1.0µF", "100V", "011946"],
];
bands.forEach(([hz, cap, volts, coil], i) => {
  const x = 2110 + i * 170;
  add(
    block(`EQ${i}`, x, 330, `${hz}Hz`, "50K-LT", `${hz}Hz slider (Fender 011919), a 50K linear pot with a grounded center tap: middle is flat. Its wiper feeds a series capacitor and coil tuned to the band.`, [["a", "T", " "], ["w", "L", "wip"], ["t", "R", "tap"], ["b", "B", " "]]),
    jn(`EA${i}`, x - 20, 270),
    jn(`EB${i}`, x - 20, 400),
    C(`C${23 + i}`, x - 60, 470, 90, cap, volts, `Tunes the ${hz}Hz band with its coil.`),
    p("choke", `LQ${i + 1}`, x - 60, 550, 90, { ref: `L${i + 2}`, value: coil, role: `Coil of the ${hz}Hz band (Fender ${coil}).` }),
    jn(`EC${i}`, x - 60, 610),
    jn(`ED${i}`, x + 60, 610),
  );
  wire(`EA${i}.j`, `EQ${i}.a`);
  wire(`EQ${i}.b`, `EB${i}.j`);
  wire(`EQ${i}.w`, `C${23 + i}.1`);
  wire(`C${23 + i}.2`, `LQ${i + 1}.1`);
  wire(`LQ${i + 1}.2`, `EC${i}.j`);
  wire(`EQ${i}.t`, `ED${i}.j`);
  wire(`EC${i}.j`, `ED${i}.j`);
  if (i) {
    wire(`EA${i - 1}.j`, `EA${i}.j`);
    wire(`EB${i - 1}.j`, `EB${i}.j`);
    wire(`ED${i - 1}.j`, `EC${i}.j`);
  }
});
wire("C10.-", "EA0.j");
wire("R16.2", "EC0.j");

add(
  E("C28", 2920, 610, 0, "5µF", "50V", "Grounds the sliders' common line for signals only, through the pedal jack."),
  jn("EJ", 2990, 610),
  R("R17", 2990, 680, 90, "470K", "Keeps the 5µF charged when the pedal switch is open."),
  gnd("GR17", 2990, 730),
  block("J3", 3160, 630, "J3", "EQ pedal", "Equalizer pedal jack (Fender 068270). With nothing plugged in, its contact grounds the tip and the equalizer is on; a pedal switches it by grounding the tip.", [["T", "L", "tip"], ["SW", "L", "rest"], ["S", "L", "slv"]]),
  jn("ES", 3070, 650),
  gnd("GJ3", 3070, 680),
);
wire("ED4.j", "C28.+");
wire("C28.-", "EJ.j");
wire("EJ.j", "R17.1");
wire("R17.2", "GR17.g");
wire("EJ.j", "J3.T");
wire("J3.SW", "ES.j", hv);
wire("J3.S", "ES.j");
wire("ES.j", "GJ3.g");

/* ---- Third stage (V3A) and distortion stage (V3B) ---- */
add(
  C("C30", 2910, 270, 0, ".10µF", "200V", "Equalizer output cap."),
  R("R20", 2990, 270, 0, "47K", "With the 5.6K, brings the level down for V3A."),
  jn("G1", 3050, 270),
  R("R21", 3050, 340, 90, "68K", "Brings bias to V3A's grid."),
  jn("N10", 3050, 400),
  E("C31", 3050, 450, 270, "5µF", "50V", "Filters V3A's bias (+ end to ground)."),
  gnd("GC31", 3050, 500),
  R("R22", 2980, 400, 0, "10K", "From the distortion bias line to V3A's bias filter."),
  nl("DB1", 2940, 400, 180, DB),
  jn("G2", 3130, 270),
  R("R23", 3130, 340, 90, "5.6K", "V3A grid resistor."),
  gnd("GR23", 3130, 390),
  T("V3a", 3230, 270, "7025", "Third gain stage, with a grounded cathode and bias on its grid: −2.0V with distortion off, −1.0V with it on.", "6,7,8", { P: "+265V" }),
  gnd("GV3", 3230, 330),
  R("R24", 3230, 160, 90, "47K", "Third-stage plate load."),
  nl("B2b", 3230, 110, 270, "B+2", VB2),
  C("C32", 3310, 230, 0, ".047µF", "", "Coupling cap to the distortion stage."),
  jn("G3", 3380, 230),
  jn("G4", 3450, 230),
  R("R25", 3380, 300, 90, "68K", "From V3B's grid to the Distortion control."),
  C("C33", 3450, 300, 90, ".0047µF", "", "Across the 68K."),
  jn("DT", 3380, 360),
  POT("VR6", 3450, 430, "100K-L", "Distortion", "Distortion control (Fender 012561), with the distortion switch SD: blends V3B's grid side with its cathode side, where the signal is clipped.", 180),
  T("V3b", 3560, 230, "7025", "Distortion stage, a cathode follower; the diode in its cathode circuit does the clipping.", "1,2,3", { P: "+315V" }),
  nl("B2c", 3560, 150, 270, "B+2", VB2),
  jn("K4", 3560, 290),
  R("R26", 3560, 350, 90, "4.7K", "V3B bias resistor (grid at −.95V from the cathode side)."),
  E("C34", 3640, 350, 90, "25µF", "25V", "Across the bias resistor."),
  jn("DQ", 3560, 430),
  p("choke", "LD", 3560, 490, 90, { ref: "L7", value: "011944", role: "Coil in V3B's cathode circuit (Fender 011944): shapes the distorted sound." }),
  R("R27", 3560, 570, 90, "2.2K", "In series with the coil."),
  jn("DN", 3560, 640),
  p("diode", "D1", 3560, 700, 90, { ref: "D1", value: "035604", role: "Clipping diode (Fender 035604): conducts when distortion is on." }),
  gnd("GD1", 3560, 750),
  R("R28", 3480, 640, 0, "22K", "From the distortion bias line: keeps the diode off when distortion is off."),
  nl("DB2", 3430, 640, 180, DB),
  R("R29", 3640, 640, 0, "470K", "Biases the diode on when distortion is on."),
  nl("B2d", 3690, 640, 0, "B+2", VB2),
);
wire("EA4.j", "C30.1");
wire("C30.2", "R20.1");
wire("R20.2", "G1.j");
wire("G1.j", "R21.1");
wire("R21.2", "N10.j");
wire("N10.j", "C31.-");
wire("C31.+", "GC31.g");
wire("R22.2", "N10.j");
wire("DB1.n", "R22.1");
wire("G1.j", "G2.j");
wire("G2.j", "R23.1");
wire("R23.2", "GR23.g");
wire("G2.j", "V3a.G");
wire("V3a.K", "GV3.g");
wire("V3a.P", "R24.2");
wire("R24.1", "B2b.n");
wire("V3a.P", "C32.1");
wire("C32.2", "G3.j");
wire("G3.j", "G4.j");
wire("G4.j", "V3b.G");
wire("G3.j", "R25.1");
wire("R25.2", "DT.j");
wire("G4.j", "C33.1");
wire("C33.2", "DT.j", vh);
wire("DT.j", "VR6.ccw", vh);
wire("VR6.cw", "DQ.j");
wire("V3b.P", "B2c.n");
wire("V3b.K", "K4.j");
wire("K4.j", "R26.1");
wire("K4.j", "C34.+", hv);
wire("R26.2", "DQ.j");
wire("C34.-", "DQ.j", vh);
wire("DQ.j", "LD.1");
wire("LD.2", "R27.1");
wire("R27.2", "DN.j");
wire("DN.j", "D1.a");
wire("D1.k", "GD1.g");
wire("DB2.n", "R28.1");
wire("R28.2", "DN.j");
wire("DN.j", "R29.1");
wire("R29.2", "B2d.n");

/* ---- Master volume, driver (V4) and distortion pedal jack ---- */
add(
  C("C35", 3790, 250, 0, ".10µF", "200V", "Coupling cap to the Master Volume."),
  POT("VR7", 3880, 300, "100K-L", "Master Volume", "Master Volume (Fender 021873)."),
  gnd("GV7", 3880, 350),
  p("pentode", "V4", 4030, 300, 0, { ref: "V4", value: "6V6GTA", role: "Driver, triode-connected, feeding the output tubes' grids through the driver transformer.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+310V", K: "+20V" } }),
  jn("PD", 4120, 290),
  jn("K5", 4030, 380),
  R("R30", 4030, 430, 90, "470", "Driver cathode resistor.", "1W"),
  E("C36", 4120, 430, 90, "25µF", "25V", "Driver cathode bypass."),
  jn("FB", 4030, 500),
  jn("FB2", 4120, 500),
  R("R31", 4030, 550, 90, "100", "The negative feedback is injected across it."),
  gnd("GR31", 4030, 600),
  E("C37", 3950, 500, 180, "150µF", "6V", "Joins the feedback point to the pedal jack's ring, so the pedal can short the feedback for distortion."),
  jn("RN", 3890, 500),
  R("R32", 3830, 500, 0, "1.5K", "Keeps the 150µF charged."),
  gnd("GR32", 3780, 520),
  nl("DB3", 3500, 820, 180, DB),
  R("R33", 3560, 820, 0, "4.7K", "Grounded by the switch or the pedal, it cuts the distortion bias from −33V to −16V."),
  p("switch", "SD", 3650, 820, 0, { ref: "SD", value: "Distortion", panel: "", role: "Switch on the Distortion control; drawn closed. Closed, distortion is on, or up to the pedal if one is plugged in." }),
  block("J4", 3800, 840, "J4", "Distortion pedal", "Distortion pedal jack (Fender 013171), a stereo jack. With nothing plugged in, its contact grounds the tip, so SD alone turns distortion on. The ring lets the pedal ground the negative feedback as well.", [["T", "L", "tip"], ["SW", "L", "rest"], ["S", "L", "slv"], ["R", "R", "ring"]]),
  jn("DS", 3690, 860),
  gnd("GJ4", 3690, 890),
  p("xfmr", "TD", 4270, 440, 0, {
    ref: "T1",
    value: "010491",
    role: "Driver transformer (Fender 010491): primary BLU to the 6V6GTA, RED to +320V; two secondaries, ORG-WHT and GRN-YEL, one for each side of the output stage.",
    windings: [
      { side: "L", pins: ["BLU", "RED"], label: "Primary" },
      { side: "R", pins: ["ORG", "WHT"], label: "Sec. 1" },
      { side: "R", pins: ["GRN", "YEL"], label: "Sec. 2" },
    ],
  }),
  nl("B2e", 4200, 540, 90, "B+2", VB2),
);
wire("VR6.w", "C35.1", via([3450, 530], [3730, 530], [3730, 250]));
wire("C35.2", "VR7.cw", hv);
wire("VR7.ccw", "GV7.g");
wire("VR7.w", "V4.G1");
wire("V4.G2", "PD.j");
wire("V4.P", "PD.j", via([4030, 230], [4120, 230]));
wire("PD.j", "TD.BLU", via([4200, 290], [4200, 430]));
wire("TD.RED", "B2e.n", via([4200, 450]));
wire("V4.K", "K5.j");
wire("K5.j", "R30.1");
wire("R30.2", "FB.j");
wire("K5.j", "C36.+", hv);
wire("C36.-", "FB2.j");
wire("FB.j", "FB2.j");
wire("FB.j", "R31.1");
wire("R31.2", "GR31.g");
wire("C37.+", "FB.j");
wire("C37.-", "RN.j");
wire("R32.2", "RN.j");
wire("R32.1", "GR32.g", hv);
wire("RN.j", "J4.R", vh);
wire("DB3.n", "R33.1");
wire("R33.2", "SD.1");
wire("SD.2", "J4.T");
wire("J4.SW", "DS.j", hv);
wire("J4.S", "DS.j");
wire("DS.j", "GJ4.g");

/* ---- Output stage (4 x 010309, V5 to V8) ---- */
const out = (id: string, y: number, flip: boolean, n: number, cy: number) => {
  add(
    R(`R${n}`, 4690, y, 0, "47", `Grid stopper, ${id}.`),
    p("pentode", id, 4780, y, flip ? 180 : 0, { ref: id, value: "6550", ...(flip ? { mirror: true } : {}), role: "Output tube, push-pull parallel (V5 with V6, V7 with V8), fixed bias, cathode grounded. Fender 010309: a specially designed and selected 6550.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
    R(`R${n + 4}`, 4880, flip ? y + 10 : y - 10, 0, "150", `Screen resistor, ${id}.`, "2W"),
    C(`C${n}`, 5120, cy + 40, 90, "1800pF", "3KV", `From ${id}'s plate to its grounded cathode, against oscillation.`),
    gnd(`GC${n}`, 5120, cy + 90),
  );
  wire(`R${n}.2`, `${id}.G1`);
  wire(`${id}.G2`, `R${n + 4}.1`);
  wire(`C${n}.2`, `GC${n}.g`);
};
out("V5", 180, false, 40, 110);
out("V6", 340, true, 41, 250);
out("V7", 520, false, 42, 520);
out("V8", 680, true, 43, 660);
add(
  jn("GA", 4620, 260),
  jn("GB", 4620, 600),
  block("VR8", 4470, 430, "VR8", "400Ω", "Output tube balance (Fender 028439), a 400 ohm linear pot with a center tap. The bias enters at the tap; the wiper goes to ground through 1500 ohms, which lowers the bias of one side or the other.", [["a", "T", " "], ["w", "R", "wip"], ["t", "R", "tap"], ["b", "B", " "]]),
  R("R48", 4570, 420, 0, "1500", "From the balance control's wiper to ground.", "2W"),
  gnd("GR48", 4630, 440),
  nl("BI1", 4540, 440, 0, "BIAS"),
  jn("KA", 4780, 260),
  gnd("GKA", 4830, 280),
  jn("KB", 4780, 600),
  gnd("GKB", 4830, 620),
  jn("S6", 4940, 350),
  jn("S7", 4940, 510),
  jn("SL", 4940, 260),
  nl("B1a", 4950, 260, 0, "B+1", VB1),
  jn("PA0", 5050, 110),
  jn("PA1", 5050, 250),
  jn("PA", 5050, 420),
  jn("PB", 5050, 460),
  jn("PB1", 5050, 520),
  jn("PB2", 5050, 660),
  p("xfmr", "OT", 5380, 440, 0, {
    ref: "T2",
    value: "011251",
    role: "Output transformer (Fender 011251): BLU and BRN to the plates, RED center tap to +700V. Its two secondaries are in series (WHT to BLU); RED is the 8 ohm output, BLK is grounded.",
    windings: [
      { side: "L", pins: ["BLU", "RED", "BRN"], label: "Primary" },
      { side: "R", pins: ["SRED", "SWHT"], label: "Sec." },
      { side: "R", pins: ["SBLU", "SBLK"], label: " " },
    ],
  }),
  nl("HVa", 5290, 440, 180, "HV", VHV),
);
wire("TD.ORG", "GA.j", via([4360, 400], [4360, 260]));
wire("TD.YEL", "GB.j", via([4360, 470], [4360, 600]));
wire("TD.WHT", "VR8.a", via([4400, 420], [4400, 370], [4460, 370]));
wire("TD.GRN", "VR8.b", via([4400, 450], [4400, 490], [4460, 490]));
wire("GA.j", "R40.1", vh);
wire("GA.j", "R41.1", vh);
wire("GB.j", "R42.1", vh);
wire("GB.j", "R43.1", vh);
wire("VR8.w", "R48.1");
wire("R48.2", "GR48.g", hv);
wire("VR8.t", "BI1.n");
wire("V5.K", "KA.j");
wire("V6.K", "KA.j");
wire("KA.j", "GKA.g", hv);
wire("V7.K", "KB.j");
wire("V8.K", "KB.j");
wire("KB.j", "GKB.g", hv);
wire("R44.2", "SL.j", hv);
wire("SL.j", "S6.j");
wire("SL.j", "B1a.n");
wire("R45.2", "S6.j");
wire("S6.j", "S7.j");
wire("R46.2", "S7.j");
wire("R47.2", "S7.j", hv);
wire("V5.P", "PA0.j", vh);
wire("PA0.j", "PA1.j");
wire("PA1.j", "PA.j");
wire("V6.P", "PA.j", vh);
wire("V7.P", "PB.j", vh);
wire("PB.j", "PB1.j");
wire("PB1.j", "PB2.j");
wire("V8.P", "PB2.j", via([4780, 750], [5050, 750]));
wire("PA0.j", "C40.1", hv);
wire("PA1.j", "C41.1", hv);
wire("PB1.j", "C42.1", hv);
wire("PB2.j", "C43.1", hv);
wire("PA.j", "OT.BLU");
wire("PB.j", "OT.BRN");
wire("HVa.n", "OT.RED");

/* ---- Speaker jack, line output and feedback ---- */
add(
  jn("SP", 5510, 400),
  jn("SP2", 5510, 330),
  gnd("GOT", 5460, 490),
  p("jacksw", "J5", 5740, 330, 0, { ref: "J5", value: "Speaker", mirror: true, role: "Speaker jack (Fender 010699), 8 ohm load, 300W; its switch shorts the output with no plug." }),
  gnd("GJ5", 5710, 380),
  R("R49", 5590, 130, 0, "3.9K", "Line output divider, top."),
  jn("LO", 5670, 130),
  R("R50", 5670, 180, 90, "270", "Line output divider, bottom."),
  gnd("GR50", 5670, 230),
  p("jack", "J6", 5800, 130, 0, { ref: "J6", value: "Line out", mirror: true, role: "Recording and line output jack (Fender 021956)." }),
  gnd("GJ6", 5770, 170),
  R("R51", 4500, 800, 0, "1.5K", "Negative-feedback resistor, from the speaker output to the driver's cathode circuit.", "2W"),
);
wire("OT.SRED", "SP.j");
wire("OT.SWHT", "OT.SBLU", via([5455, 420], [5455, 450]));
wire("OT.SBLK", "GOT.g", hv);
wire("SP.j", "SP2.j");
wire("SP2.j", "J5.T");
wire("J5.SW", "J5.S", via([5690, 310], [5690, 350]));
wire("J5.S", "GJ5.g");
wire("SP2.j", "R49.1", vh);
wire("R49.2", "LO.j");
wire("LO.j", "R50.1");
wire("R50.2", "GR50.g");
wire("LO.j", "J6.T");
wire("J6.S", "GJ6.g");
wire("FB2.j", "R51.1", vh);
wire("R51.2", "SP.j", hv);

/* ---- Mains ---- */
add(
  block("AC", 1560, 1120, "AC", "120V 60Hz", "Grounded 3-wire AC cord, green to the chassis.", [["N", "R", "white"], ["L", "R", "black"], ["E", "R", "green"]]),
  gnd("GAC", 1630, 1230),
  jn("A1", 1740, 1050),
  jn("A2", 1740, 1190),
  block("REC", 1760, 1120, "REC", "AC outlet", "Accessory outlet, 120V 2A maximum, wired across the line ahead of the fuse and switch.", [["a", "T"], ["b", "B"], ["g", "R"]]),
  gnd("GRE", 1820, 1140),
  jn("A3", 1890, 1050),
  jn("A4", 1890, 1190),
  p("spdt", "GSW", 1920, 1120, 0, { ref: "SW4", value: "Gnd sw.", mirror: true, role: "Ground switch (Fender 010023), three positions with the middle one open: puts the .047µF cap from either side of the mains to the chassis. Omit it in a build with a grounded cord." }),
  C("C60", 2010, 1120, 0, ".047µF", "VL", "Ground-switch \"death cap\": leave it out of a modern build with a grounded cord."),
  gnd("GC60", 2060, 1130),
  p("fuse", "FU", 1980, 1190, 0, { ref: "F1", value: "8A", role: "Mains fuse, 8A 120V (5A 250V on 210/250V)." }),
  p("fuse", "TF", 2110, 1190, 0, { ref: "TF1", value: "Thermal", role: "Thermal fuse inside the power transformer (YEL leads), used in some versions." }),
  p("switch", "SW3a", 2220, 1050, 0, { ref: "SW3a", value: "Power", role: "Power switch (Fender 011952), one pole in each side of the line." }),
  p("switch", "SW3b", 2220, 1190, 0, { ref: "SW3b", value: "Power", role: "Second pole of the power switch." }),
  jn("PL1", 2300, 1190),
  jn("PN1", 2340, 1180),
  p("xfmr", "PT", 2440, 1200, 0, {
    ref: "T3",
    value: "028082",
    role: "Power transformer (Fender 028082). Two primaries in parallel for 120V: RED/BLK with WHT/BLK, GRN/BLK with BLK (in series for 210/250V). Secondaries: 265V (RED, RED) for the voltage doubler, 49V (BRN, BRN) for the bias, 6.7V for V7 and V8 (GRN/YEL, GRN), 6.7V for V5 and V6 (BLU/YEL, BLU), and 6.1V for the other tubes (WHT, WHT).",
    windings: [
      { side: "L", pins: ["RB", "GB"], label: "Pri. 1" },
      { side: "L", pins: ["WB", "BK"], label: "Pri. 2" },
      { side: "R", pins: ["RED1", "RED2"], label: "265V" },
      { side: "R", pins: ["BR1", "BR2"], label: "49V" },
      { side: "R", pins: ["GY", "GRN"], label: "6.7V" },
      { side: "R", pins: ["BY", "BLU"], label: "6.7V" },
      { side: "R", pins: ["W1", "W2"], label: "6.1V" },
    ],
  }),
);
wire("AC.N", "A1.j", via([1660, 1100], [1660, 1050]));
wire("AC.L", "A2.j", via([1660, 1120], [1660, 1190]));
wire("AC.E", "GAC.g", hv);
wire("REC.a", "A1.j", vh);
wire("REC.b", "A2.j", vh);
wire("REC.g", "GRE.g", hv);
wire("A1.j", "A3.j");
wire("A2.j", "A4.j");
wire("A3.j", "GSW.A");
wire("A4.j", "GSW.B");
wire("GSW.C", "C60.1");
wire("C60.2", "GC60.g", hv);
wire("A4.j", "FU.1");
wire("FU.2", "TF.1");
wire("TF.2", "SW3b.1");
wire("A3.j", "SW3a.1");
wire("SW3b.2", "PL1.j");
wire("PL1.j", "PT.RB", vh);
wire("PL1.j", "PT.WB", vh);
wire("SW3a.2", "PN1.j", hv);
wire("PN1.j", "PT.GB");
wire("PN1.j", "PT.BK", vh);

/* ---- Voltage doubler, standby and filter string ---- */
add(
  jn("U1", 2900, 940),
  jn("U2", 2980, 940),
  p("diode", "D2", 2900, 1000, 270, { ref: "D2", value: "028454", role: "Upper diode of the voltage doubler (Fender 028454)." }),
  C("C61", 2980, 1000, 90, "2000pF", "1KV", "Across the upper diode: absorbs switching noise."),
  jn("M1", 2900, 1060),
  jn("M2", 2980, 1060),
  p("diode", "D3", 2900, 1120, 270, { ref: "D3", value: "028454", role: "Lower diode of the voltage doubler (Fender 028454)." }),
  C("C62", 2980, 1120, 90, "2000pF", "1KV", "Across the lower diode: absorbs switching noise."),
  gnd("GD3", 2900, 1170),
  gnd("GC62", 2980, 1170),
  jn("Z1", 3100, 940),
  nl("HVb", 3100, 910, 270, "HV", VHV),
  E("C63", 3100, 1000, 90, "490µF", "400V", "Upper reservoir cap of the doubler (Fender 011253)."),
  jn("Z2", 3100, 1060),
  E("C64", 3100, 1120, 90, "490µF", "400V", "Lower reservoir cap of the doubler (Fender 011253); it also feeds the +340V supply."),
  gnd("GC64", 3100, 1170),
  R("R60", 3200, 1000, 90, "15K", "Bleeder across the upper reservoir cap.", "20W"),
  jn("Z3", 3200, 1060),
  R("R61", 3200, 1120, 90, "15K", "Bleeder across the lower reservoir cap.", "20W"),
  gnd("GR61", 3200, 1170),
  jn("ST1", 3270, 1230),
  p("switch", "SW2", 3330, 1230, 0, { ref: "SW2", value: "Standby", role: "Standby switch (Fender 011952), both poles in series: opens the return of the 265V winding." }),
  R("R62", 3330, 1300, 0, "100K", "Across the standby switch: lets the reservoir caps charge slowly in standby.", "1W"),
  jn("ST2", 3400, 1230),
  jn("Z4", 3400, 1060),
  p("choke", "CH", 3490, 1060, 0, { ref: "CH1", value: "022699", role: "Filter choke (Fender 022699), from the +345V middle of the doubler." }),
  jn("Y1", 3580, 1060),
  nl("B1b", 3580, 1030, 270, "B+1", VB1),
  E("C65", 3580, 1110, 90, "70µF", "350V", "B+1 filter cap (screens)."),
  gnd("GC65", 3580, 1160),
  R("R63", 3660, 1060, 0, "470", "Dropping resistor to B+2.", "2W"),
  jn("Y2", 3740, 1060),
  nl("B2f", 3740, 1030, 270, "B+2", VB2),
  E("C66", 3740, 1110, 90, "70µF", "350V", "B+2 filter cap (driver, equalizer, V3)."),
  gnd("GC66", 3740, 1160),
  R("R64", 3820, 1060, 0, "10K", "Dropping resistor to B+3.", "1W"),
  jn("Y3", 3900, 1060),
  nl("B3c", 3900, 1030, 270, "B+3", VB3),
  E("C67", 3900, 1110, 90, "16µF", "450V", "B+3 filter cap (V1)."),
  gnd("GC67", 3900, 1160),
);
wire("PT.RED1", "M1.j", via([2560, 1090], [2560, 1060]));
wire("M1.j", "M2.j");
wire("D2.a", "M1.j");
wire("D2.k", "U1.j");
wire("D3.k", "M1.j");
wire("D3.a", "GD3.g");
wire("C61.1", "U2.j");
wire("C61.2", "M2.j");
wire("C62.1", "M2.j");
wire("C62.2", "GC62.g");
wire("U1.j", "U2.j");
wire("U2.j", "Z1.j");
wire("Z1.j", "HVb.n");
wire("Z1.j", "C63.+");
wire("Z1.j", "R60.1", hv);
wire("C63.-", "Z2.j");
wire("R60.2", "Z3.j");
wire("Z2.j", "Z3.j");
wire("Z2.j", "C64.+");
wire("C64.-", "GC64.g");
wire("Z3.j", "R61.1");
wire("R61.2", "GR61.g");
wire("Z3.j", "Z4.j");
wire("PT.RED2", "ST1.j", via([2800, 1110], [2800, 1230]));
wire("ST1.j", "SW2.1");
wire("SW2.2", "ST2.j");
wire("ST1.j", "R62.1", vh);
wire("R62.2", "ST2.j", hv);
wire("ST2.j", "Z4.j");
wire("Z4.j", "CH.1");
wire("CH.2", "Y1.j");
wire("Y1.j", "B1b.n");
wire("Y1.j", "C65.+");
wire("C65.-", "GC65.g");
wire("Y1.j", "R63.1");
wire("R63.2", "Y2.j");
wire("Y2.j", "B2f.n");
wire("Y2.j", "C66.+");
wire("C66.-", "GC66.g");
wire("Y2.j", "R64.1");
wire("R64.2", "Y3.j");
wire("Y3.j", "B3c.n");
wire("Y3.j", "C67.+");
wire("C67.-", "GC67.g");

/* ---- Bias supply ---- */
add(
  gnd("GBR", 2540, 1140),
  R("R65", 2860, 1400, 0, "150", "Bias supply series resistor.", "2W"),
  p("diode", "D4", 2960, 1400, 180, { ref: "D4", value: "35604", role: "Bias rectifier (Fender 035604)." }),
  jn("X1", 3040, 1400),
  E("C68", 3040, 1450, 270, "80µF", "75V", "First bias filter cap (+ end to ground); −44V here."),
  gnd("GC68", 3040, 1500),
  POT("VR9", 3150, 1400, "400Ω-L", "Bias", "Bias adjustment (Fender 028439), wired as a variable resistor.", 180),
  jn("X2", 3220, 1400),
  jn("X3", 3280, 1400),
  nl("BI2", 3280, 1370, 270, "BIAS"),
  E("C69", 3280, 1450, 270, "80µF", "75V", "Second bias filter cap (+ end to ground); about −42.5V here with distortion off."),
  gnd("GC69", 3280, 1500),
  R("R66", 3380, 1400, 0, "5.6K", "Feeds the distortion bias line."),
  jn("X4", 3460, 1400),
  E("C70", 3460, 1450, 270, "5µF", "50V", "Filters the distortion bias line (+ end to ground)."),
  gnd("GC70", 3460, 1500),
  nl("DB4", 3500, 1400, 0, DB),
);
wire("PT.BR1", "GBR.g");
wire("PT.BR2", "R65.1", via([2780, 1160], [2780, 1400]));
wire("R65.2", "D4.k");
wire("D4.a", "X1.j");
wire("X1.j", "C68.-");
wire("C68.+", "GC68.g");
wire("X1.j", "VR9.ccw");
wire("VR9.cw", "X2.j");
wire("VR9.w", "X2.j", via([3150, 1435], [3220, 1435]));
wire("X2.j", "X3.j");
wire("X3.j", "BI2.n");
wire("X3.j", "C69.-");
wire("C69.+", "GC69.g");
wire("X3.j", "R66.1");
wire("R66.2", "X4.j");
wire("X4.j", "C70.-");
wire("C70.+", "GC70.g");
wire("X4.j", "DB4.n");

/* ---- Heaters ---- */
add(
  gnd("GH1", 2540, 1210),
  gnd("GH2", 2540, 1260),
  nl("H56", 2530, 1240, 0, "V5 V6 htr"),
  p("lamp", "LP", 2660, 1230, 90, { ref: "PL1", value: "#47", role: "Pilot lamp, on the heater winding of V7 and V8." }),
  R("R67", 2660, 1300, 90, "4.7", "Pilot lamp series resistor."),
  gnd("GR67", 2660, 1350),
  jn("HA", 2530, 1440),
  R("R68", 2470, 1440, 0, "4.7", "In series with the hum balance control."),
  POT("VR10", 2380, 1440, "100Ω-L", "Hum Balance", "Hum balance control (Fender 028421) across the 6.1V heater winding, wiper to ground.", 180),
  gnd("GV10", 2380, 1480),
  jn("HB", 2290, 1440),
  C("C71", 2290, 1500, 90, "5000pF", "", "From one side of the 6.1V heater winding to ground."),
  gnd("GC71", 2290, 1550),
);
wire("PT.GRN", "GH1.g");
wire("PT.BLU", "GH2.g");
wire("PT.BY", "H56.n");
wire("PT.GY", "LP.1", hv);
wire("LP.2", "R67.1");
wire("R67.2", "GR67.g");
wire("PT.W2", "HA.j", hv);
wire("HA.j", "R68.2");
wire("R68.1", "VR10.cw");
wire("VR10.w", "GV10.g");
wire("VR10.ccw", "HB.j");
wire("HB.j", "C71.1");
wire("C71.2", "GC71.g");
wire("PT.W1", "HB.j", via([2570, 1290], [2570, 1590], [2240, 1590], [2240, 1440]));

const schematic: Schematic = {
  title: "Fender 300 PS",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 60, y: 1000, width: 900, text: "Fender notes: DC voltages read with no signal input. All resistors 1/2W, 10%. All capacitors at least 600V. Six-digit numbers are Fender part numbers. CAUTION: 700 volts available. Disconnect the power supply before servicing and allow 60 seconds for the bleeders to dissipate the B+ voltages." },
    { id: "a2", x: 60, y: 1200, width: 900, text: "Heaters: GRN/YEL feeds V7 and V8, BLU/YEL feeds V5 and V6 (6.7V each, other ends grounded), and the WHT pair (6.1V) feeds the rest. For 210/250V 50/60Hz, connect the two primaries in series (GRN/BLK to WHT/BLK), remove the .047µF cap, ground switch and accessory outlet, and use a 5A 250V fuse." },
    { id: "a3", x: 60, y: 1370, width: 900, text: "Distortion bias line: −33V with distortion off, −16V with it on." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-300ps",
  name: "300 PS",
  maker: "Fender",
  family: "300 PS",
  code: "300 PS",
  era: "Silverface",
  summary:
    "A 300W all-tube head for bass or guitar. After a normal tone stack comes a five-band equalizer with real coils and a Presence control, then a distortion stage that clips with a diode and a coil. A 6V6GTA drives four 6550s through a transformer, with +700V on their plates from a voltage doubler.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from the Fender 300 PS schematic (one page, very clear, with no drawing number; no layout, so this entry has no layout). Check first: the distortion circuit around V3B and its pedal jack, where the 150µF 6V cap is printed \"150V 6V\"; which way the clipping diode D1 points (read as anode to the 2.2K, cathode to ground); and the Presence control, drawn to ground directly rather than through the 33K like the five sliders. The sliders and the 400 ohm balance control are read as tapped pots and drawn as boxes. The two halves of V2 are drawn as one triode, as on the sheet (pins 1-6, 2-7, 3-8). Each input jack's extra contact is drawn as a separate switch at V1B's grid. The standby switch's two series poles are drawn as one, and unused switch contacts are left out. The thermal fuse is marked \"used in some versions\". The sheet shows no speaker.",
  sources: [{ file: "Amps1/Fender/Misc/300PS.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] }],
  specs: {
    power: "300W",
    preamp: "7025 × 2 (V1, V3), 12AU7A (V2, equalizer), 6V6GTA (V4, driver)",
    powerTubes: "4 × 6550 (Fender 010309; push-pull parallel, fixed bias, transformer-driven)",
    rectifier: "Solid-state voltage doubler",
    bias: "fixed",
    controls: "Volume, Treble, Mid, Bass, Bass/Guitar switch, five-band equalizer (2300, 1250, 485, 235, 100Hz), Presence, Distortion (with switch), Master Volume, Bias, Output Balance, Hum Balance",
    speaker: "8Ω load; no speaker shown",
    difficulty: 5,
    buildHours: "60–80",
    approxCost: "$1300–2000",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "6550",
    powerTubeCount: 4,
    board: "pcb",
    standby: true,
    reverb: false,
    deathCap: true,
    extraSteps: [
      {
        title: "Bias supply first",
        body: "Wire and test the bias supply (BRN winding → 150Ω → diode → 80µF, 400Ω pot, 80µF) before fitting the 6550s: confirm about −44V at the first cap and about −42.5V at the driver transformer's balance control. The grids get their bias through the driver transformer's secondaries, so check all four sockets.",
      },
      {
        title: "Voltage doubler",
        body: "The two 490µF caps are in series across +700V, and their middle feeds the +340V supply. Check both diodes' direction and both caps' polarity before powering up, and bring the amp up slowly on a variac with a current limiter.",
      },
    ],
    finalNotes: "The supply reaches +700V: wait at least 60 seconds after switching off, then measure. Never run the amp without a speaker or dummy load. Ground switch and .047µF cap: omit both with a 3-prong cord.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6550",
    tubeCount: 4,
    adjust: "pot",
    typicalGridBias: "about -42.5V (distortion off)",
    typicalPlate: "+700V",
  }),
  mods: [
    { title: "No ground switch", body: "The amp already has a 3-prong cord: bond its earth to the chassis and remove the ground switch and its .047µF cap (C60). This is a safety upgrade, not a tone mod: do it on every build.", patch: { removeParts: ["GSW", "C60", "GC60"] } },
  ],
  extraBom: standardHardware({
    board: "pcb",
    noval: 3,
    octal: 5,
    knobs: 7,
    footswitch: true,
    extra: [
      { item: "Input jacks with isolated contact", qty: 2 },
      { item: "Driver transformer 010491", qty: 1 },
      { item: "Equalizer coils (Fender 011941 to 011946; two of 011944)", qty: 7 },
      { item: "50K center-tapped slide pots", qty: 5 },
      { item: "400Ω center-tapped pot (output balance)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
