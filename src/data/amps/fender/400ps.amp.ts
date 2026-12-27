/**
 * Fender 400 PS Bass: transcribed from the Fender 400 PS schematic 029049 rev. D
 * (Amps1/Fender/Misc/400PS Bass.pdf, one sheet), voltages as printed.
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
const VB1 = "+345V";
const VB2 = "+325V";
const VB3 = "+340V";
const VBI = "−44V";

/* ---- The two channels: input stage, tone stack, volume, second stage ---- */
interface Ch {
  y: number;
  tubes: [string, string];
  name: string;
  j: number;
  r: number;
  c: number;
  vr: number;
  bypass: [string, string];
  bypass2: [string, string];
  treble: string;
}
const channel = ({ y, tubes: [ta, tb], name, j, r, c, vr, bypass, bypass2, treble }: Ch) => {
  const J1 = `J${j}`;
  const J2 = `J${j + 1}`;
  const id = (s: string) => `${s}_${j}`;
  add(
    p("jacksw", J1, 70, y + 280, 0, { ref: J1, value: `${name} 1`, role: `Input 1, ${name} channel. Its extra, isolated contact is drawn at ${tb}'s grid.` }),
    gnd(id("GJa"), 100, y + 330),
    p("jacksw", J2, 70, y + 480, 0, { ref: J2, value: `${name} 2`, role: `Input 2, ${name} channel. Its extra, isolated contact is drawn at ${tb}'s grid.` }),
    gnd(id("GJb"), 100, y + 520),
    jn(id("JT"), 160, y + 280),
    jn(id("JU"), 220, y + 280),
    R(`R${r}`, 220, y + 340, 90, "1M", "Input grid-leak."),
    gnd(id("GRa"), 220, y + 390),
    R(`R${r + 1}`, 310, y + 280, 0, "68K", "Input 1 grid stopper."),
    R(`R${r + 2}`, 310, y + 480, 0, "68K", "Input 2 grid stopper."),
    jn(id("JI"), 390, y + 280),
    T(ta, 540, y + 280, "7025", `${name} channel, first stage.`, "6,7,8", { P: "+210V", K: "+1.7V" }),
    jn(id("Ka"), 540, y + 340),
    jn(id("Kc"), 460, y + 340),
    R(`R${r + 3}`, 540, y + 390, 90, "1500", "First-stage cathode resistor."),
    gnd(id("GRb"), 540, y + 440),
    E(`C${c}`, 460, y + 390, 90, bypass[0], bypass[1], "First-stage cathode bypass."),
    gnd(id("GCa"), 460, y + 440),
    R(`R${r + 4}`, 540, y + 170, 90, "100K", "First-stage plate load.", "1W"),
    nl(id("Ba"), 540, y + 110, 270, "B+3", VB3),
    jn(id("Pa"), 640, y + 240),
    R(`R${r + 5}`, 640, y + 300, 90, "100K", "Tone-stack slope resistor."),
    jn(id("TX"), 640, y + 360),
    C(`C${c + 1}`, 720, y + 240, 0, treble, "", "Treble cap."),
    C(`C${c + 2}`, 720, y + 360, 0, ".1µF", "", "Bass cap."),
    C(`C${c + 3}`, 720, y + 480, 0, ".047µF", "", "Mid cap."),
    POT(`VR${vr}`, 800, y + 300, "250K-J", "Treble", `${name} channel Treble control.`),
    jn(id("TT"), 800, y + 360),
    POT(`VR${vr + 1}`, 800, y + 420, "250K-J", "Bass", `${name} channel Bass control, wired as a variable resistor.`),
    jn(id("TM"), 800, y + 480),
    C(`C${c + 4}`, 890, y + 300, 0, "4700pF", "100V", "Blocks DC and trims the lows into the Volume control."),
    jn(id("VT"), 960, y + 300),
    POT(`VR${vr + 2}`, 960, y + 360, "1M-J", "Volume", `${name} channel Volume control.`),
    gnd(id("GVa"), 960, y + 410),
    jn(id("GV"), 1060, y + 360),
    p("switch", id("S2"), 1060, y + 430, 90, { ref: `${J2} contact`, value: "opens w. plug", panel: "", role: `Isolated extra contact on input jack ${J2}, closed with no plug in. In series with ${J1}'s contact, it mutes the channel when both inputs are empty.` }),
    p("switch", id("S1"), 1060, y + 510, 90, { ref: `${J1} contact`, value: "opens w. plug", panel: "", role: `Isolated extra contact on input jack ${J1}, closed with no plug in.` }),
    gnd(id("GS"), 1060, y + 560),
    T(tb, 1200, y + 360, "7025", `${name} channel, second stage.`, "1,2,3", { P: "+210V", K: "+1.7V" }),
    jn(id("Kb"), 1200, y + 420),
    R(`R${r + 6}`, 1200, y + 470, 90, "1500", "Second-stage cathode resistor."),
    gnd(id("GRc"), 1200, y + 520),
    E(`C${c + 5}`, 1290, y + 470, 90, bypass2[0], bypass2[1], "Second-stage cathode bypass."),
    gnd(id("GCb"), 1290, y + 520),
    R(`R${r + 7}`, 1200, y + 250, 90, "100K", "Second-stage plate load.", "1W"),
    nl(id("Bb"), 1200, y + 190, 270, "B+3", VB3),
  );
  wire(`${J1}.T`, `${id("JT")}.j`);
  wire(`${J1}.SW`, `${J1}.S`, via([120, y + 260], [120, y + 300]));
  wire(`${J1}.S`, `${id("GJa")}.g`);
  wire(`${J2}.SW`, `${id("JT")}.j`, hv);
  wire(`${J2}.S`, `${id("GJb")}.g`);
  wire(`${id("JT")}.j`, `${id("JU")}.j`);
  wire(`${id("JU")}.j`, `R${r}.1`);
  wire(`R${r}.2`, `${id("GRa")}.g`);
  wire(`${id("JU")}.j`, `R${r + 1}.1`);
  wire(`R${r + 1}.2`, `${id("JI")}.j`);
  wire(`${J2}.T`, `R${r + 2}.1`);
  wire(`R${r + 2}.2`, `${id("JI")}.j`, hv);
  wire(`${id("JI")}.j`, `${ta}.G`);
  wire(`${ta}.K`, `${id("Ka")}.j`);
  wire(`${id("Ka")}.j`, `R${r + 3}.1`);
  wire(`R${r + 3}.2`, `${id("GRb")}.g`);
  wire(`${id("Ka")}.j`, `${id("Kc")}.j`);
  wire(`${id("Kc")}.j`, `C${c}.+`);
  wire(`C${c}.-`, `${id("GCa")}.g`);
  wire(`${id("Ba")}.n`, `R${r + 4}.1`);
  wire(`R${r + 4}.2`, `${ta}.P`);
  wire(`${ta}.P`, `${id("Pa")}.j`);
  wire(`${id("Pa")}.j`, `R${r + 5}.1`);
  wire(`R${r + 5}.2`, `${id("TX")}.j`);
  wire(`${id("Pa")}.j`, `C${c + 1}.1`);
  wire(`C${c + 1}.2`, `VR${vr}.cw`, hv);
  wire(`VR${vr}.ccw`, `${id("TT")}.j`);
  wire(`${id("TX")}.j`, `C${c + 2}.1`);
  wire(`C${c + 2}.2`, `${id("TT")}.j`);
  wire(`${id("TX")}.j`, `C${c + 3}.1`, vh);
  wire(`C${c + 3}.2`, `${id("TM")}.j`);
  wire(`${id("TT")}.j`, `VR${vr + 1}.cw`);
  wire(`VR${vr + 1}.ccw`, `${id("TM")}.j`);
  wire(`VR${vr + 1}.w`, `${id("TM")}.j`, via([835, y + 420], [835, y + 480]));
  wire(`VR${vr}.w`, `C${c + 4}.1`);
  wire(`C${c + 4}.2`, `${id("VT")}.j`);
  wire(`${id("VT")}.j`, `VR${vr + 2}.cw`);
  wire(`VR${vr + 2}.ccw`, `${id("GVa")}.g`);
  wire(`VR${vr + 2}.w`, `${id("GV")}.j`);
  wire(`${id("GV")}.j`, `${id("S2")}.1`);
  wire(`${id("S2")}.2`, `${id("S1")}.1`);
  wire(`${id("S1")}.2`, `${id("GS")}.g`);
  wire(`${tb}.K`, `${id("Kb")}.j`);
  wire(`${id("Kb")}.j`, `R${r + 6}.1`);
  wire(`R${r + 6}.2`, `${id("GRc")}.g`);
  wire(`${id("Kb")}.j`, `C${c + 5}.+`, hv);
  wire(`C${c + 5}.-`, `${id("GCb")}.g`);
  wire(`${id("Bb")}.n`, `R${r + 7}.1`);
  wire(`R${r + 7}.2`, `${tb}.P`);
};
channel({ y: 0, tubes: ["V1a", "V1b"], name: "Bass", j: 1, r: 1, c: 1, vr: 1, bypass: ["5µF", "50V"], bypass2: ["25µF", "25V"], treble: "500pF" });
channel({ y: 700, tubes: ["V2a", "V2b"], name: "Normal", j: 3, r: 21, c: 21, vr: 4, bypass: ["150µF", "6V"], bypass2: ["150µF", "6V"], treble: "250pF" });

/* ---- Bass channel: fixed mid, feedback cap, Deep switch, filter, V6A ---- */
add(
  R("R9", 800, 540, 90, "8.2K", "Fixed mid resistor."),
  gnd("GR9", 800, 590),
  jn("PB", 1360, 320),
  C("C7", 1360, 400, 90, "2000pF", "", "Local feedback from V1B's plate to V1A's cathode: rolls off the highs."),
  C("C8", 1450, 320, 0, ".047µF", "", "Coupling cap."),
  jn("DS", 1520, 320),
  R("R10", 1590, 320, 0, "33K", "In circuit only with Deep on; otherwise the switch shorts it."),
  jn("DP", 1660, 320),
  p("spdt", "SW1", 1590, 420, 0, { ref: "SW1", value: "Deep", mirror: true, role: "Deep switch. Off (as drawn) it shorts the 33K. On, it puts the 33K in circuit and the 4700pF across the filter." }),
  block("FL", 1790, 320, "FL1", "113CH", "Sealed filter, three terminals: 1 in, 2 ground, 3 out. The number above it on the drawing reads 064392. The sheet does not show what is inside.", [["1", "L"], ["2", "B", " "], ["3", "R"]]),
  gnd("GFL", 1780, 380),
  C("C9", 1760, 500, 0, "4700pF", "", "Across the filter when Deep is on."),
  jn("FC", 1870, 320),
  jn("FO", 1920, 320),
  R("R11", 1920, 390, 90, "2.2M", "V6A grid-leak."),
  gnd("GR11", 1920, 440),
  T("V6a", 2050, 320, "12AX7A", "Mixer, Bass channel half: V6A and V6B share one plate load.", "1,2,3", { P: "+220V", K: "+2.2V" }),
  R("R12", 2050, 420, 90, "2200", "V6A cathode resistor, unbypassed."),
  gnd("GR12", 2050, 470),
  jn("PX", 2240, 280),
  R("R13", 2240, 200, 90, "12K", "Plate load shared by V6A and V6B.", "2W"),
  nl("B2x", 2240, 140, 270, "B+2", VB2),
);
wire("TM_1.j", "R9.1");
wire("R9.2", "GR9.g");
wire("V1b.P", "PB.j");
wire("PB.j", "C7.1");
wire("C7.2", "Kc_1.j", via([1360, 640], [425, 640], [425, 340]));
wire("PB.j", "C8.1");
wire("C8.2", "DS.j");
wire("DS.j", "R10.1");
wire("R10.2", "DP.j");
wire("SW1.A", "DS.j", hv);
wire("SW1.C", "DP.j", hv);
wire("DP.j", "FL.1");
wire("SW1.B", "C9.1", via([1530, 430], [1530, 500]));
wire("C9.2", "FC.j", hv);
wire("FL.2", "GFL.g", vh);
wire("FL.3", "FC.j");
wire("FC.j", "FO.j");
wire("FO.j", "R11.1");
wire("R11.2", "GR11.g");
wire("FO.j", "V6a.G");
wire("V6a.K", "R12.1");
wire("R12.2", "GR12.g");
wire("V6a.P", "PX.j");
wire("PX.j", "R13.2");
wire("R13.1", "B2x.n");

/* ---- Normal channel: mid, Bright, reverb mixer (V4A), V6B, Intensity ---- */
add(
  POT("VR7", 800, 1240, "10K-J", "Mid", "Normal channel Mid control, wired as a variable resistor."),
  jn("TB", 800, 1300),
  gnd("GTB", 800, 1320),
  p("switch", "SW2B", 1000, 930, 0, { ref: "SW2", value: "Bright", role: "Bright switch, drawn open." }),
  C("C27", 1090, 930, 0, "120pF", "", "Bright cap, across the Volume control's upper part."),
  jn("GW", 1130, 1060),
  C("C28", 1310, 1020, 0, ".022µF", "", "Coupling cap."),
  jn("MS", 1410, 1020),
  jn("M", 1470, 1020),
  R("R29", 1470, 1090, 90, "82K", "Dry signal load to ground."),
  gnd("GR29", 1470, 1140),
  jn("MU", 1500, 1020),
  R("R30", 1560, 1020, 0, "3.3M", "Dry signal mixing resistor."),
  C("C29", 1560, 950, 0, "10pF", "", "Passes the highs around the 3.3M."),
  jn("MV", 1620, 1020),
  R("R31", 1640, 1090, 90, "220K", "V4A grid resistor."),
  jn("MG", 1640, 1020),
  gnd("GR31", 1640, 1140),
  jn("MR", 1730, 1020),
  R("R32", 1730, 1090, 90, "470K", "Reverb mixing resistor."),
  T("V4a", 1850, 1020, "7025", "Mixes the dry and reverb signals.", "6,7,8", { P: "+210V", K: "+1.7V" }),
  nl("F1", 1850, 1090, 90, "F"),
  R("R33", 1850, 910, 90, "100K", "Mixer stage plate load.", "1W"),
  nl("B3m", 1850, 850, 270, "B+3", VB3),
  R("R34", 1940, 980, 0, "47K", "Forms the vibrato divider with the Intensity control."),
  C("C30", 2030, 980, 0, ".1µF", "", "Coupling cap."),
  jn("VG", 2110, 980),
  POT("VR8", 2110, 1060, "50K-RA", "Intensity", "Vibrato Intensity control; its wiper is pulled to ground by the light-dependent resistor."),
  gnd("GV8", 2110, 1110),
  T("V6b", 2240, 980, "12AX7A", "Mixer, Normal channel half: V6A and V6B share one plate load.", "6,7,8", { P: "+220V", K: "+2.2V" }),
  R("R35", 2240, 1080, 90, "2200", "V6B cathode resistor, unbypassed."),
  gnd("GR35", 2240, 1130),
);
wire("TM_3.j", "VR7.cw");
wire("VR7.ccw", "TB.j");
wire("VR7.w", "TB.j", via([835, 1240], [835, 1300]));
wire("TB.j", "GTB.g");
wire("VT_3.j", "SW2B.1", vh);
wire("SW2B.2", "C27.1");
wire("C27.2", "GW.j", hv);
wire("GV_1.j", "V1b.G");
wire("GV_3.j", "GW.j");
wire("GW.j", "V2b.G");
wire("V2b.P", "C28.1");
wire("C28.2", "MS.j");
wire("MS.j", "M.j");
wire("M.j", "R29.1");
wire("R29.2", "GR29.g");
wire("M.j", "MU.j");
wire("MU.j", "R30.1");
wire("R30.2", "MV.j");
wire("MU.j", "C29.1", vh);
wire("C29.2", "MV.j", hv);
wire("MV.j", "MG.j");
wire("MG.j", "R31.1");
wire("R31.2", "GR31.g");
wire("MG.j", "MR.j");
wire("MR.j", "R32.1");
wire("MR.j", "V4a.G");
wire("V4a.K", "F1.n");
wire("V4a.P", "R33.2");
wire("R33.1", "B3m.n");
wire("V4a.P", "R34.1");
wire("R34.2", "C30.1");
wire("C30.2", "VG.j");
wire("VG.j", "V6b.G");
wire("VG.j", "VR8.cw");
wire("VR8.ccw", "GV8.g");
wire("V6b.K", "R35.1");
wire("R35.2", "GR35.g");
wire("V6b.P", "PX.j");

/* ---- Reverb: driver (V3), tank, recovery (V4B), Reverb control ---- */
add(
  C("C31", 150, 1510, 90, "500pF", "", "Feeds the Normal channel to the reverb driver."),
  jn("RV1", 150, 1620),
  R("R36", 150, 1680, 90, "1M", "Reverb driver grid resistor."),
  gnd("GR36", 150, 1730),
  T("V3", 260, 1620, "12AT7", "Reverb driver, both halves in parallel (pins 1-6, 2-7, 3-8).", "1-6,2-7,3-8", { P: "+320V", K: "+6V" }),
  jn("RV2", 260, 1690),
  R("R37", 260, 1740, 90, "2.2K", "Reverb driver cathode resistor."),
  gnd("GR37", 260, 1790),
  E("C32", 340, 1740, 90, "25µF", "25V", "Reverb driver cathode bypass."),
  gnd("GC32", 340, 1790),
  p("xfmr", "TR", 520, 1590, 0, {
    ref: "T1",
    value: "022921",
    role: "Reverb driver transformer (Fender 022921): primary BLU to the plates, RED to +325V; secondary GRN to the reverb unit input, BLK grounded.",
    windings: [
      { side: "L", pins: ["P", "B"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Sec." },
    ],
  }),
  nl("B2r", 440, 1650, 90, "B+2", VB2),
  gnd("GTR", 600, 1620),
  block("TANK", 710, 1580, "TANK", "Reverb unit", "Spring reverb tank (dashed on the drawing), connected with shielded cables, shields grounded.", [["in", "L", "input"], ["out", "R", "output"]]),
  C("C33", 860, 1580, 0, ".01µF", "200V", "Couples the tank's output to the recovery stage."),
  jn("RV4", 930, 1580),
  R("R38", 930, 1650, 90, "100K", "Recovery grid resistor."),
  gnd("GR38", 930, 1700),
  T("V4b", 1050, 1580, "7025", "Reverb recovery stage. Its cathode is joined to V4A's (F on the drawing).", "1,2,3", { P: "+210V", K: "+1.7V" }),
  jn("RV6", 1050, 1640),
  R("R39", 1050, 1690, 90, "820", "Cathode resistor shared by V4A and V4B."),
  gnd("GR39", 1050, 1740),
  jn("RV9", 1130, 1640),
  E("C34", 1130, 1690, 90, "25µF", "25V", "Bypass for the shared cathode resistor."),
  gnd("GC34", 1130, 1740),
  nl("F2", 1170, 1640, 0, "F"),
  R("R40", 1050, 1470, 90, "100K", "Recovery stage plate load.", "1W"),
  nl("B3r", 1050, 1420, 270, "B+3", VB3),
  jn("RV7", 1250, 1540),
  C("C35", 1250, 1590, 90, "500pF", "", "From the recovery plate to ground: rolls off the extreme highs."),
  gnd("GC35", 1250, 1640),
  C("C36", 1360, 1540, 0, "3000pF", "", "Recovery output cap to the Reverb control."),
  POT("VR9R", 1480, 1590, "100K-L", "Reverb", "Reverb control.", 90, { ref: "VR11" }),
  gnd("GV9", 1480, 1640),
  jn("RV8", 1730, 1590),
  block("J5", 1870, 1600, "J5", "Reverb pedal", "Reverb pedal connection: the pedal grounds the Reverb control's wiper and turns the reverb off.", [["T", "L", "sw"], ["S", "L", "gnd"]]),
  gnd("GJ5", 1780, 1640),
);
wire("MS.j", "C31.1", via([1410, 1370], [150, 1370]));
wire("C31.2", "RV1.j");
wire("RV1.j", "V3.G");
wire("RV1.j", "R36.1");
wire("R36.2", "GR36.g");
wire("V3.K", "RV2.j");
wire("RV2.j", "R37.1");
wire("R37.2", "GR37.g");
wire("RV2.j", "C32.+", hv);
wire("C32.-", "GC32.g");
wire("V3.P", "TR.P");
wire("TR.B", "B2r.n", hv);
wire("TR.S1", "TANK.in");
wire("TR.S2", "GTR.g", hv);
wire("TANK.out", "C33.1");
wire("C33.2", "RV4.j");
wire("RV4.j", "R38.1");
wire("R38.2", "GR38.g");
wire("RV4.j", "V4b.G");
wire("V4b.K", "RV6.j");
wire("RV6.j", "R39.1");
wire("R39.2", "GR39.g");
wire("RV6.j", "RV9.j");
wire("RV9.j", "C34.+");
wire("C34.-", "GC34.g");
wire("RV9.j", "F2.n");
wire("R40.2", "V4b.P");
wire("R40.1", "B3r.n");
wire("V4b.P", "RV7.j");
wire("RV7.j", "C35.1");
wire("C35.2", "GC35.g");
wire("RV7.j", "C36.1");
wire("C36.2", "VR9R.cw", hv);
wire("VR9R.ccw", "GV9.g");
wire("VR9R.w", "RV8.j");
wire("R32.2", "RV8.j");
wire("RV8.j", "J5.T");
wire("J5.S", "GJ5.g", hv);

/* ---- Vibrato: oscillator (V5A), lamp driver (V5B), optocoupler ---- */
add(
  block("OC", 2280, 1250, "U1", "Lamp / LDR", "Vibrato optocoupler: a neon lamp and a light-dependent resistor in one case (no part number on the drawing).", [["a", "L", "LDR"], ["b", "L", "LDR"], ["c", "R", "neon"], ["d", "R", "neon"]]),
  gnd("GU1", 2180, 1290),
  R("R41", 2430, 1300, 0, "100K", "Limits the neon lamp's current."),
  nl("B2n", 2480, 1300, 0, "B+2", VB2),
  block("J6", 2120, 1610, "J6", "Vibrato pedal", "Vibrato pedal connection: the pedal grounds the bias at the grid resistors and starts the oscillator.", [["T", "R", "sw"], ["S", "R", "gnd"]]),
  gnd("GJ6", 2230, 1640),
  jn("CT", 2290, 1600),
  R("R42", 2290, 1680, 90, "2.2M", "Brings bias to the grids: holds the vibrato off until the pedal grounds it."),
  nl("BI3", 2290, 1730, 90, "BIAS", VBI),
  R("R43", 2370, 1440, 0, "1M", "V5B grid resistor."),
  R("R44", 2370, 1600, 0, "1M", "V5A grid resistor."),
  jn("N2", 2450, 1440),
  C("C37", 2450, 1520, 90, ".01µF", "", "Oscillator phase-shift cap."),
  jn("N3", 2450, 1600),
  C("C38", 2530, 1440, 0, ".01µF", "", "Oscillator phase-shift cap."),
  jn("N1", 2610, 1440),
  C("C39", 2610, 1500, 90, ".022µF", "", "Oscillator phase-shift cap, from V5A's plate."),
  POT("VR12", 2710, 1440, "3M-RA", "Speed", "Vibrato Speed control, wired as a variable resistor.", 180),
  jn("SPN", 2770, 1440),
  R("R45", 2840, 1440, 0, "100K", "Sets the top speed."),
  gnd("GR45", 2890, 1460),
  T("V5a", 2610, 1600, "12AX7A", "Vibrato oscillator.", "1,2,3", { P: "+210V", K: "+1.5V" }),
  R("R46", 2710, 1560, 0, "220K", "Oscillator plate load."),
  nl("B2v", 2750, 1560, 0, "B+2", VB2),
  jn("KV", 2610, 1660),
  R("R47", 2610, 1710, 90, "2.7K", "Oscillator cathode resistor."),
  gnd("GR47", 2610, 1760),
  E("C40", 2700, 1710, 90, "25µF", "25V", "Oscillator cathode bypass."),
  gnd("GC40", 2700, 1760),
  T("V5b", 3020, 1600, "12AX7A", "Lamp driver: flashes the neon lamp in time with the oscillator.", "6,7,8", { P: "+270V", K: "+43V" }),
  jn("KW", 3020, 1660),
  R("R48", 3020, 1710, 90, "100K", "Lamp driver cathode resistor."),
  gnd("GR48", 3020, 1760),
  E("C41", 3110, 1710, 90, "5µF", "50V", "Lamp driver cathode bypass."),
  gnd("GC41", 3110, 1760),
  jn("PW", 3020, 1400),
  R("R49", 3090, 1400, 0, "10M", "From V5B's plate to the supply."),
  nl("B2w", 3130, 1400, 0, "B+2", VB2),
);
wire("VR8.w", "OC.a", via([2150, 1060], [2150, 1240]));
wire("OC.b", "GU1.g", hv);
wire("OC.c", "PW.j", via([3020, 1240]));
wire("PW.j", "V5b.P");
wire("PW.j", "R49.1");
wire("R49.2", "B2w.n");
wire("OC.d", "R41.1", via([2370, 1260], [2370, 1300]));
wire("R41.2", "B2n.n");
wire("J6.T", "CT.j");
wire("J6.S", "GJ6.g", hv);
wire("CT.j", "R42.1");
wire("R42.2", "BI3.n");
wire("CT.j", "R43.1", vh);
wire("CT.j", "R44.1");
wire("R43.2", "N2.j");
wire("R44.2", "N3.j");
wire("N2.j", "C37.1");
wire("C37.2", "N3.j");
wire("N3.j", "V5a.G");
wire("N2.j", "C38.1");
wire("C38.2", "N1.j");
wire("N1.j", "C39.1");
wire("C39.2", "V5a.P");
wire("N1.j", "VR12.ccw");
wire("VR12.cw", "SPN.j");
wire("VR12.w", "SPN.j", via([2710, 1480], [2770, 1480]));
wire("SPN.j", "R45.1");
wire("R45.2", "GR45.g", hv);
wire("V5a.P", "R46.1");
wire("R46.2", "B2v.n");
wire("V5a.K", "KV.j");
wire("KV.j", "R47.1");
wire("R47.2", "GR47.g");
wire("KV.j", "C40.+", hv);
wire("C40.-", "GC40.g");
wire("N2.j", "V5b.G", via([2450, 1370], [2950, 1370], [2950, 1600]));
wire("V5b.K", "KW.j");
wire("KW.j", "R48.1");
wire("R48.2", "GR48.g");
wire("KW.j", "C41.+", hv);
wire("C41.-", "GC41.g");

/* ---- Master, driver (V7) and driver transformer ---- */
add(
  C("C42", 2290, 280, 0, ".1µF", "", "Coupling cap to the Master control."),
  POT("VR13", 2390, 330, "100K-L", "Master", "Master volume."),
  gnd("GV13", 2390, 380),
  p("pentode", "V7", 2530, 330, 0, { ref: "V7", value: "6L6GC", role: "Driver, triode-connected, feeding the output tubes' grids through the driver transformer.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+305V", K: "+26V" } }),
  jn("PD", 2620, 320),
  jn("K5", 2530, 410),
  R("R50", 2530, 460, 90, "680", "Driver cathode resistor; the negative feedback arrives at its top.", "1W"),
  gnd("GR50", 2530, 510),
  p("xfmr", "TD", 2860, 640, 0, {
    ref: "T2",
    value: "028108",
    role: "Driver transformer (Fender 028108): primary BLU to the 6L6GC, RED to +325V; two secondaries, ORG-WHT and GRN-YEL, one for each side of the output stage.",
    windings: [
      { side: "L", pins: ["BLU", "RED"], label: "Primary" },
      { side: "R", pins: ["ORG", "WHT"], label: "Sec. 1" },
      { side: "R", pins: ["GRN", "YEL"], label: "Sec. 2" },
    ],
  }),
  jn("RB", 2750, 650),
  E("C43", 2750, 710, 90, "70µF", "350V", "B+2 filter cap."),
  gnd("GC43", 2750, 760),
  nl("B2d", 2700, 650, 180, "B+2", VB2),
);
wire("PX.j", "C42.1");
wire("C42.2", "VR13.cw", hv);
wire("VR13.ccw", "GV13.g");
wire("VR13.w", "V7.G1");
wire("V7.G2", "PD.j");
wire("V7.P", "PD.j", via([2530, 260], [2620, 260]));
wire("PD.j", "TD.BLU", via([2720, 320], [2720, 630]));
wire("TD.RED", "RB.j");
wire("RB.j", "B2d.n");
wire("RB.j", "C43.+");
wire("C43.-", "GC43.g");
wire("V7.K", "K5.j");
wire("K5.j", "R50.1");
wire("R50.2", "GR50.g");

/* ---- Bias feed and balance ---- */
add(
  jn("OG", 3010, 330),
  C("C44", 3010, 400, 90, "2000pF", "", "From the driver transformer to ground, against oscillation."),
  gnd("GC44", 3010, 450),
  jn("YG", 3010, 970),
  C("C45", 3010, 1040, 90, "2000pF", "", "From the driver transformer to ground, against oscillation."),
  gnd("GC45", 3010, 1090),
  jn("WN", 3060, 530),
  E("C46", 3130, 530, 180, "80µF", "50V", "Bias filter cap, first side (+ end to ground)."),
  gnd("GC46", 3180, 550),
  jn("GN", 3060, 710),
  E("C47", 3130, 710, 180, "80µF", "50V", "Bias filter cap, second side (+ end to ground)."),
  gnd("GC47", 3180, 730),
  block("VR14", 3070, 630, "VR14", "400Ω", "Output tube balance, a 400 ohm linear pot with a center tap. The bias enters at the tap; the wiper goes to ground through 1000 ohms, which lowers the bias of one side or the other.", [["a", "T", " "], ["w", "R", "wip"], ["t", "R", "tap"], ["b", "B", " "]]),
  R("R51", 3180, 620, 0, "1000", "From the balance control's wiper to ground.", "2W"),
  gnd("GR51", 3230, 640),
  nl("BI1", 3140, 640, 0, "BIAS"),
  jn("GA", 3270, 330),
  jn("GB", 3270, 970),
);
wire("TD.ORG", "OG.j", via([2960, 600], [2960, 330]));
wire("OG.j", "C44.1");
wire("C44.2", "GC44.g");
wire("OG.j", "GA.j");
wire("TD.YEL", "YG.j", via([2960, 670], [2960, 970]));
wire("YG.j", "C45.1");
wire("C45.2", "GC45.g");
wire("YG.j", "GB.j");
wire("TD.WHT", "WN.j", via([2990, 620], [2990, 530]));
wire("WN.j", "C46.-");
wire("C46.+", "GC46.g", hv);
wire("WN.j", "VR14.a", vh);
wire("TD.GRN", "GN.j", via([2990, 650], [2990, 710]));
wire("GN.j", "C47.-");
wire("C47.+", "GC47.g", hv);
wire("GN.j", "VR14.b", vh);
wire("VR14.w", "R51.1");
wire("R51.2", "GR51.g", hv);
wire("VR14.t", "BI1.n");

/* ---- Output stage (6 x 010309, V8 to V13) ---- */
const out = (id: string, y: number, n: number, sp: string) => {
  add(
    R(`R${n}`, 3330, y, 0, "47", `Grid stopper, ${id}.`),
    p("pentode", id, 3420, y, 0, { ref: id, value: "6550", role: "Output tube, push-pull parallel (V8, V9, V10 against V11, V12, V13), fixed bias. Fender 010309: a specially designed and selected Tung-Sol 6550.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { K: "+14V" } }),
    R(`R${n + 6}`, 3530, y - 10, 0, "150", `Screen resistor, ${id}.`),
    jn(`SB${id}`, 3590, y - 10),
    jn(`CP${id}`, 3660, y - 60),
    C(`C${n}`, 3660, y, 90, "1800pF", "3KV", `From ${id}'s plate to its cathode, against oscillation.`),
    jn(`CK${id}`, 3660, y + 60),
    jn(`PL${id}`, 3760, y - 60),
    R(`R${n + 12}`, 3830, y + 60, 0, "10", `Cathode resistor, ${id}. It reaches ground through speaker jack contact ${sp}.`, "2W"),
    nl(`L${id}`, 3880, y + 60, 0, sp),
  );
  wire(`R${n}.2`, `${id}.G1`);
  wire(`${id}.G2`, `R${n + 6}.1`);
  wire(`R${n + 6}.2`, `SB${id}.j`);
  wire(`${id}.P`, `CP${id}.j`, vh);
  wire(`CP${id}.j`, `PL${id}.j`);
  wire(`CP${id}.j`, `C${n}.1`);
  wire(`C${n}.2`, `CK${id}.j`);
  wire(`${id}.K`, `CK${id}.j`, vh);
  wire(`CK${id}.j`, `R${n + 12}.1`);
  wire(`R${n + 12}.2`, `L${id}.n`);
};
out("V8", 140, 70, "C");
out("V9", 330, 71, "B");
out("V10", 520, 72, "A");
out("V11", 780, 73, "A");
out("V12", 970, 74, "B");
out("V13", 1160, 75, "C");
add(
  jn("SM", 3590, 640),
  nl("B1a", 3610, 640, 0, "B+1", VB1),
  p("xfmr", "OT", 4180, 640, 0, {
    ref: "T3",
    value: "028090",
    role: "Output transformer (Fender 028090): BLU and BRN to the plates, RED center tap to +700V. Four secondaries in parallel: BLU, GRN, RED and YEL to the speaker line; BLK, GRN/YEL, WHT and BRN/WHT to ground.",
    windings: [
      { side: "L", pins: ["BLU", "RED", "BRN"], label: "Primary" },
      { side: "R", pins: ["H1", "L1"], label: "BLU" },
      { side: "R", pins: ["H2", "L2"], label: "GRN" },
      { side: "R", pins: ["H3", "L3"], label: "RED" },
      { side: "R", pins: ["H4", "L4"], label: "YEL" },
    ],
  }),
  nl("HVa", 4090, 640, 180, "HV", VHV),
);
wire("GA.j", "R70.1", vh);
wire("GA.j", "R71.1");
wire("GA.j", "R72.1", vh);
wire("GB.j", "R73.1", vh);
wire("GB.j", "R74.1");
wire("GB.j", "R75.1", vh);
chain("SBV8.j", "SBV9.j", "SBV10.j", "SM.j", "SBV11.j", "SBV12.j", "SBV13.j");
wire("SM.j", "B1a.n");
chain("PLV8.j", "PLV9.j", "PLV10.j");
wire("PLV10.j", "OT.BLU", vh);
chain("PLV11.j", "PLV12.j", "PLV13.j");
wire("PLV11.j", "OT.BRN", vh);
wire("HVa.n", "OT.RED");

/* ---- Speaker line, jacks and feedback ---- */
const HY = [550, 600, 650, 700];
add(
  ...HY.map((y, i) => jn(`HB${i + 1}`, 4330, y)),
  ...HY.map((y, i) => jn(`LB${i + 1}`, 4290, y + 20)),
  gnd("GOT", 4290, 780),
  jn("SPA", 4330, 200),
  jn("SPB", 4330, 480),
  jn("SPC", 4330, 860),
  jn("FBR", 4330, 1300),
  R("R14", 4180, 1300, 0, "3.3K", "Negative-feedback resistor, from the speaker line to the driver's cathode."),
  C("C48", 4180, 1360, 0, "2000pF", "", "Across the feedback resistor."),
  jn("FBL", 4110, 1300),
);
HY.forEach((_, i) => {
  wire(`OT.H${i + 1}`, `HB${i + 1}.j`);
  wire(`OT.L${i + 1}`, `LB${i + 1}.j`);
});
chain("LB1.j", "LB2.j", "LB3.j", "LB4.j", "GOT.g");
chain("SPA.j", "SPB.j", "HB1.j", "HB2.j", "HB3.j", "HB4.j", "SPC.j", "FBR.j");
wire("FBR.j", "R14.2");
wire("FBR.j", "C48.2", vh);
wire("R14.1", "FBL.j");
wire("C48.1", "FBL.j", hv);
wire("FBL.j", "K5.j", via([2600, 1300], [2600, 410]));
const spk = (n: number, y: number, node: string, letter: string, tubes: string) => {
  const J = `J${n + 6}`;
  add(
    p("jack", J, 4640, y, 0, { ref: J, value: `Speaker ${n}`, mirror: true, role: `Speaker jack ${n}, 4 ohms, 145W. A plug also grounds contact ${letter}, which turns on ${tubes}.` }),
    gnd(`G${J}`, 4610, y + 40),
    nl(`SL${n}`, 4460, y + 100, 180, letter),
    jn(`SX${n}`, 4500, y + 100),
    R(`R${88 + n}`, 4500, y + 150, 90, "4.7K", `Cathode return of ${tubes} with no speaker plugged in: almost cuts them off.`),
    gnd(`GX${n}`, 4500, y + 200),
    p("switch", `SC${n}`, 4600, y + 150, 90, { ref: `${J} contact`, value: "closes w. plug", panel: "", role: `Isolated contact on speaker jack ${n}: a plug closes it and grounds the cathode resistors of ${tubes}.` }),
    gnd(`GY${n}`, 4600, y + 200),
  );
  wire(`${node}.j`, `${J}.T`);
  wire(`${J}.S`, `G${J}.g`);
  wire(`SL${n}.n`, `SX${n}.j`);
  wire(`SX${n}.j`, `R${88 + n}.1`);
  wire(`R${88 + n}.2`, `GX${n}.g`);
  wire(`SX${n}.j`, `SC${n}.1`, hv);
  wire(`SC${n}.2`, `GY${n}.g`);
};
spk(1, 200, "SPA", "C", "V8 and V13");
spk(2, 480, "SPB", "B", "V9 and V12");
spk(3, 860, "SPC", "A", "V10 and V11");

/* ---- Mains ---- */
add(
  block("AC", 260, 2080, "AC", "120V 50/60Hz", "Grounded 3-wire AC cord, green to the chassis. A and B are the letters on the drawing.", [["N", "R", "A"], ["L", "R", "B"], ["E", "R", "green"]]),
  gnd("GAC", 330, 2190),
  jn("A3", 590, 2010),
  jn("A4", 590, 2150),
  p("spdt", "GSW", 620, 2080, 0, { ref: "SW4", value: "Gnd sw.", mirror: true, role: "Ground switch: puts the .047µF cap from either side of the mains to the chassis. Omit it in a build with a grounded cord." }),
  C("C60", 710, 2080, 0, ".047µF", "VL", "Ground-switch \"death cap\": leave it out of a modern build with a grounded cord."),
  gnd("GC60", 760, 2090),
  p("fuse", "FU", 490, 2150, 0, { ref: "F1", value: "10A 250V", role: "Mains fuse, 10A 250V (5A 250V on 210/250V)." }),
  p("switch", "SW3a", 920, 2010, 0, { ref: "SW3a", value: "Power", role: "Power switch, one pole in each side of the line." }),
  p("switch", "SW3b", 920, 2150, 0, { ref: "SW3b", value: "Power", role: "Second pole of the power switch." }),
  jn("PL1", 1000, 2150),
  jn("PN1", 1040, 2120),
  p("xfmr", "PT", 1140, 2160, 0, {
    ref: "T4",
    value: "028082",
    role: "Power transformer (Fender 028082). Two primaries in parallel for 120V: RED/BLK with WHT/BLK, GRN/BLK with BLK (in series for 210/250V). Secondaries: 265V (RED, RED) for the voltage doubler, 49V (BRN, BRN) for the bias, 6.7V for three output tubes (GRN/YEL, GRN), 6.7V for the other three (BLU/YEL, BLU), and 6.1V for the other tubes (WHT, WHT).",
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
wire("AC.N", "A3.j", via([360, 2060], [360, 2010]));
wire("AC.L", "FU.1", via([360, 2080], [360, 2150]));
wire("AC.E", "GAC.g", hv);
wire("A3.j", "GSW.A");
wire("A4.j", "GSW.B");
wire("GSW.C", "C60.1");
wire("C60.2", "GC60.g", hv);
wire("FU.2", "A4.j");
wire("A4.j", "SW3b.1");
wire("A3.j", "SW3a.1");
wire("SW3b.2", "PL1.j");
wire("PL1.j", "PT.GB", vh);
wire("PL1.j", "PT.BK", vh);
wire("SW3a.2", "PN1.j", hv);
wire("PN1.j", "PT.RB");
wire("PN1.j", "PT.WB", vh);

/* ---- Voltage doubler, standby and filter string ---- */
add(
  jn("U1", 1600, 1900),
  jn("U2", 1680, 1900),
  p("diode", "D2", 1600, 1960, 270, { ref: "D2", value: "A15N", role: "Upper diode of the voltage doubler." }),
  C("C61", 1680, 1960, 90, "2000pF", "1KV", "Across the upper diode: absorbs switching noise."),
  jn("M1", 1600, 2020),
  jn("M2", 1680, 2020),
  p("diode", "D3", 1600, 2080, 270, { ref: "D3", value: "A15N", role: "Lower diode of the voltage doubler." }),
  C("C62", 1680, 2080, 90, "2000pF", "1KV", "Across the lower diode: absorbs switching noise."),
  gnd("GD3", 1600, 2130),
  gnd("GC62", 1680, 2130),
  jn("Z1", 1800, 1900),
  nl("HVb", 1800, 1870, 270, "HV", VHV),
  E("C63", 1800, 1960, 90, "650µF", "350V", "Upper reservoir cap of the doubler."),
  jn("Z2", 1800, 2020),
  E("C64", 1800, 2080, 90, "650µF", "350V", "Lower reservoir cap of the doubler; it also feeds the +345V supply."),
  gnd("GC64", 1800, 2130),
  R("R60", 1900, 1960, 90, "15K", "Bleeder across the upper reservoir cap.", "20W"),
  jn("Z3", 1900, 2020),
  R("R61", 1900, 2080, 90, "15K", "Bleeder across the lower reservoir cap.", "20W"),
  gnd("GR61", 1900, 2130),
  jn("ST1", 1970, 2190),
  p("switch", "SW2", 2030, 2190, 0, { ref: "SW2", value: "Standby", role: "Standby switch: opens the return of the 265V winding." }),
  R("R62", 2030, 2260, 0, "100K", "Across the standby switch: lets the reservoir caps charge slowly in standby.", "1W"),
  jn("ST2", 2100, 2190),
  jn("Z4", 2100, 2020),
  p("choke", "CH", 2190, 2020, 0, { ref: "CH1", value: "022699", role: "Filter choke (Fender 022699), from the +348V middle of the doubler." }),
  jn("Y1", 2280, 2020),
  nl("B1b", 2280, 1990, 270, "B+1", VB1),
  E("C65", 2280, 2070, 90, "70µF", "350V", "B+1 filter cap (screens)."),
  gnd("GC65", 2280, 2120),
  jn("Y1b", 2370, 2020),
  R("R64", 2430, 2020, 0, "1K", "Dropping resistor to B+3.", "1W"),
  jn("Y3", 2500, 2020),
  nl("B3c", 2500, 1990, 270, "B+3", VB3),
  E("C67", 2500, 2070, 90, "70µF", "350V", "B+3 filter cap (V1, V2, V4)."),
  gnd("GC67", 2500, 2120),
  R("R63", 2440, 2200, 0, "330", "Dropping resistor to B+2; its filter cap is at the driver transformer.", "2W"),
  nl("B2f", 2490, 2200, 0, "B+2", VB2),
);
wire("PT.RED1", "M1.j", via([1260, 2050], [1260, 2020]));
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
wire("PT.RED2", "ST1.j", via([1500, 2070], [1500, 2190]));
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
wire("Y1.j", "Y1b.j");
wire("Y1b.j", "R64.1");
wire("R64.2", "Y3.j");
wire("Y3.j", "B3c.n");
wire("Y3.j", "C67.+");
wire("C67.-", "GC67.g");
wire("Y1b.j", "R63.1", vh);
wire("R63.2", "B2f.n");

/* ---- Bias supply ---- */
add(
  gnd("GBR", 1240, 2100),
  p("diode", "D4", 1570, 2360, 180, { ref: "D4", value: "35604", role: "Bias rectifier (Fender 035604)." }),
  jn("X1", 1650, 2360),
  E("C68", 1650, 2410, 270, "80µF", "75V", "Bias filter cap (+ end to ground); −65V here."),
  gnd("GC68", 1650, 2460),
  R("R65", 1740, 2360, 0, "470", "Bias supply series resistor.", "1W"),
  POT("VR9", 1850, 2360, "400Ω-L", "Bias", "Bias adjustment, wired as a variable resistor. Fender: set for 210mA total plate current, three speakers plugged in, no signal.", 180),
  jn("X2", 1920, 2360),
  nl("BI2", 1950, 2360, 0, "BIAS", VBI),
);
wire("PT.BR1", "GBR.g");
wire("PT.BR2", "D4.k", via([1480, 2120], [1480, 2360]));
wire("D4.a", "X1.j");
wire("X1.j", "C68.-");
wire("C68.+", "GC68.g");
wire("X1.j", "R65.1");
wire("R65.2", "VR9.ccw");
wire("VR9.cw", "X2.j");
wire("VR9.w", "X2.j", via([1850, 2395], [1920, 2395]));
wire("X2.j", "BI2.n");

/* ---- Heaters ---- */
add(
  gnd("GH1", 1240, 2170),
  gnd("GH2", 1240, 2220),
  nl("H56", 1230, 2150, 0, "3 of V8-V13"),
  p("lamp", "LP", 1360, 2250, 90, { ref: "PL1", value: "#47", role: "Pilot lamp, on one of the output tubes' heater windings." }),
  R("R67", 1360, 2320, 90, "4.7", "Pilot lamp series resistor."),
  gnd("GR67", 1360, 2370),
  jn("HA", 1230, 2400),
  POT("VR10", 1100, 2400, "100Ω-L", "Hum Balance", "Hum balance control across the 6.1V heater winding, wiper to ground.", 180),
  gnd("GV10", 1100, 2440),
);
wire("PT.GRN", "GH1.g");
wire("PT.BLU", "GH2.g");
wire("PT.GY", "H56.n");
wire("PT.BY", "LP.1", hv);
wire("LP.2", "R67.1");
wire("R67.2", "GR67.g");
wire("PT.W2", "HA.j", hv);
wire("HA.j", "VR10.cw");
wire("VR10.w", "GV10.g");
wire("PT.W1", "VR10.ccw", via([1270, 2250], [1270, 2490], [1000, 2490], [1000, 2400]));

const schematic: Schematic = {
  title: "Fender 400 PS Bass (029049 rev. D)",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 2700, y: 1960, width: 1100, text: "Fender notes: resistors 1/2W, 10%, Allen Bradley. All capacitors 600V minimum. DC voltages read to the chassis with NO speakers connected and the vibrato on. At 445 watts output the B+ is 650 and 320 volts." },
    { id: "a2", x: 2700, y: 2110, width: 1100, text: "CAUTION: 700 volts available. Disconnect the power supply before servicing, allow at least 45 seconds for the bleeders to reduce the voltage, then discharge each 650µF capacitor." },
    { id: "a3", x: 2700, y: 2240, width: 1100, text: "Bias: set for a total plate current of 210mA, three speakers plugged into the jacks, no signal." },
    { id: "a4", x: 2700, y: 2340, width: 1100, text: "Heaters: GRN/YEL feeds three output tubes and BLU/YEL the other three (6.7V each, other ends grounded); the WHT pair (6.1V) feeds all the other tubes. For 210/250V, connect the primaries in series (GRN/BLK to WHT/BLK), remove the .047µF cap and ground switch, and use a 5A 250V fuse." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-400ps",
  name: "400 PS Bass",
  maker: "Fender",
  family: "400 PS",
  code: "029049 rev. D",
  era: "Silverface",
  summary:
    "A 445W all-tube bass head with six 6550s. The Bass channel has a Deep switch and a sealed filter; the Normal channel adds Mid, Bright, reverb and vibrato. A 6L6GC drives the output tubes through a transformer, and each of the three speaker jacks switches on its own pair of them.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from the Fender 400 PS schematic 029049 rev. D (one sheet, hand-lettered and faint in places; no layout, so this entry has no layout). Check first: the output transformer's secondaries. The lines from GRN, RED and YEL and from the tips of speaker jacks 2 and 3 fade out short of the speaker line; they are read as joined to it, all four windings in parallel. A blot also seems to join V11's screen resistor to cathode line C; it is taken as a flaw in the copy. Doubtful values: the bias line (−44V, could be −49V), V5B's cathode (+43V), V3's cathode (+6V), the 3.3K and 3.3M whose decimal points are lost, and the filter (113CH, number read as 064392), whose contents are not shown. The screen resistors have no wattage printed, so the sheet's general 1/2W applies; use larger ones. The balance control is a tapped pot, drawn as a box. The isolated contacts on the input and speaker jacks are drawn as separate switches. V3's two halves are drawn as one triode.",
  sources: [{ file: "Amps1/Fender/Misc/400PS Bass.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] }],
  specs: {
    power: "445W",
    preamp: "7025 × 3 (V1, V2, V4), 12AT7 (V3, reverb driver), 12AX7A × 2 (V5 vibrato, V6 mixer), 6L6GC (V7, driver)",
    powerTubes: "6 × 6550 (Fender 010309; push-pull parallel, fixed bias, transformer-driven)",
    rectifier: "Solid-state voltage doubler",
    bias: "fixed",
    controls: "Bass: Volume, Treble, Bass, Deep switch. Normal: Volume, Treble, Mid, Bass, Bright switch, Reverb, Speed, Intensity. Master, Bias, Output Balance, Hum Balance",
    speaker: "Three 4Ω speaker loads, 145W each",
    difficulty: 5,
    buildHours: "70–90",
    approxCost: "$1600–2500",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "6550",
    powerTubeCount: 6,
    board: "pcb",
    standby: true,
    reverb: true,
    deathCap: true,
    extraSteps: [
      {
        title: "Bias supply first",
        body: "Wire and test the bias supply (BRN winding → diode → 80µF → 470Ω → 400Ω pot) before fitting the 6550s: confirm about −65V at the 80µF cap, then the bias voltage at the driver transformer's balance control. The grids get their bias through the driver transformer's secondaries, so check all six sockets.",
      },
      {
        title: "Voltage doubler",
        body: "The two 650µF caps are in series across +700V, and their middle feeds the +345V supply. Check both diodes' direction and both caps' polarity before powering up, and bring the amp up slowly on a variac with a current limiter.",
      },
      {
        title: "Speaker jack contacts",
        body: "Each speaker jack has an isolated contact that grounds the cathodes of one pair of output tubes when a plug is in. Check with an ohmmeter that contacts A, B and C read 4.7K to ground empty and zero with a plug, before fitting the 6550s.",
      },
    ],
    finalNotes: "The supply reaches +700V: wait at least 45 seconds after switching off, discharge both 650µF caps, then measure. Never run the amp without a speaker or dummy load. Ground switch and .047µF cap: omit both with a 3-prong cord.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6550",
    tubeCount: 6,
    adjust: "pot",
    typicalGridBias: "about -44V (doubtful reading); Fender sets 210mA total plate current",
    typicalPlate: "+700V",
  }),
  mods: [
    { title: "No ground switch", body: "The amp already has a 3-prong cord: bond its earth to the chassis and remove the ground switch and its .047µF cap (C60). This is a safety upgrade, not a tone mod: do it on every build.", patch: { removeParts: ["GSW", "C60", "GC60"] } },
  ],
  extraBom: standardHardware({
    board: "pcb",
    noval: 6,
    octal: 7,
    knobs: 11,
    footswitch: true,
    extra: [
      { item: "Input jacks with isolated contact", qty: 4 },
      { item: "Speaker jacks with isolated contact", qty: 3 },
      { item: "Driver transformer 028108", qty: 1 },
      { item: "Reverb tank", qty: 1 },
      { item: "Bass channel filter 113CH", qty: 1 },
      { item: "400Ω center-tapped pot (output balance)", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
