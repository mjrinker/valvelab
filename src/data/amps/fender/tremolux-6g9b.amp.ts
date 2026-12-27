/**
 * Fender Tremolux 6G9-B: transcribed from the original Fender schematic (C-FB, page 1) of
 * Amps1/Fender/Tremolux/6G9-B Blonde3.pdf, voltages as printed. Tube pins are from the layout (page 2).
 *
 * Fender drawings have no reference designators; ours are assigned here.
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

const V = (id: string, x: number, y: number, value: string, role: string, pins: string, voltages: Record<string, string>, flip = false) => {
  const [P, G, K] = pins.split(",");
  return p("triode", id, x, y, flip ? 180 : 0, { ref: id, value, role, pinNums: { P, G, K }, voltages, ...(flip ? { mirror: true } : {}) });
};

const parts: Part[] = [];

const wires: Wire[] = [];

/** One input channel: two jacks, grid resistors and a 7025 with its tone stack and volume. `c` prefixes the part ids. */
function channel(c: string, name: string, who: string, n: number, oy: number, tube: string) {
  parts.push(
    p("jacksw", `${c}J1`, 60, oy, 0, { ref: `${name} 1`, value: "Input 1", role: `${who}, input 1. Its switch contact grounds the input when nothing is plugged in.` }),
    p("jacksw", `${c}J2`, 60, oy + 120, 0, { ref: `${name} 2`, value: "Input 2", role: `${who}, input 2. With nothing plugged in, its switch contact joins it to input 1's tip.` }),
    gnd(`${c}G1`, 100, oy - 20),
    gnd(`${c}G2`, 100, oy + 40),
    gnd(`${c}G3`, 100, oy + 160),
    jn(`${c}JT1`, 120, oy),
    jn(`${c}JT2`, 150, oy),
    p("resistor", `R1${c}`, 150, oy + 50, 90, { ref: `R1${c}`, value: "1M", rating: "1/2W", role: "Input grid-leak." }),
    gnd(`${c}G4`, 150, oy + 100),
    p("resistor", `R2${c}`, 210, oy, 0, { ref: `R2${c}`, value: "68K", rating: "1/2W", role: "Input 1 mixing resistor." }),
    p("resistor", `R3${c}`, 210, oy + 120, 0, { ref: `R3${c}`, value: "68K", rating: "1/2W", role: "Input 2 mixing resistor." }),
    jn(`${c}JG`, 270, oy + 50),
    V(`${tube}a`, 340, oy + 50, "7025", `${who}, first gain stage.`, "1,2,3", { P: "+180V", K: "+1.3V" }),
    jn(`${c}JP`, 340, oy - 20),
    p("resistor", `R4${c}`, 340, oy - 60, 90, { ref: `R4${c}`, value: "100K", rating: "1/2W", role: "Plate load." }),
    nl(`${c}NB`, 340, oy - 110, 270, "B+4", "+275V"),
    jn(`${c}JK`, 340, oy + 120),
    R(`R5${c}`, 340, oy + 170, 90, "1500", "First stage cathode resistor."),
    gnd(`${c}G5`, 340, oy + 220),
    E(`C2${c}`, 430, oy + 170, 90, "25µF", "25V", "First stage cathode bypass."),
    gnd(`${c}G6`, 430, oy + 220),
    jn(`${c}JT`, 540, oy - 20),
    R(`R6${c}`, 540, oy + 30, 90, "100K", "Feeds the bass network from the plate."),
    jn(`${c}JS`, 540, oy + 60),
    C(`C3${c}`, 640, oy - 20, 0, ".0005µF", "400V", "Treble cap from the plate to the top of the treble control."),
    C(`C4${c}`, 640, oy + 60, 0, ".1µF", "400V", "Tone cap to the treble control's tap and the top of the bass control."),
    jn(`${c}JB`, 680, oy + 60),
    C(`C5${c}`, 640, oy + 190, 0, ".05µF", "400V", "Tone cap to the bottom of the bass control."),
    jn(`${c}JU`, 680, oy + 190),
    p("pot", `${c}VRB`, 680, oy + 120, 90, { ref: `VR${n + 2}`, value: "250K", panel: `${name} Bass`, role: "Bass control (250K audio), a variable resistor between the two tone caps." }),
    jn(`${c}JW`, 710, oy + 60),
    R(`R7${c}`, 680, oy + 250, 90, "6800", "Bass network resistor to ground."),
    gnd(`${c}G7`, 680, oy + 300),
    p("block", `${c}VRT`, 850, oy + 60, 0, {
      ref: `VR${n + 1}`,
      value: "350K, 70K tap",
      role: "Treble control: a 350K pot tapped at 70K. Top end from the treble cap, tap to the bass network, bottom end to ground through .005µF, wiper to the volume control.",
      blockPins: [
        { name: "top", side: "L", label: "top" },
        { name: "tap", side: "L", label: "tap" },
        { name: "bot", side: "L", label: "bottom" },
        { name: "wiper", side: "R", label: "wiper" },
      ],
    }),
    C(`C6${c}`, 760, oy + 150, 90, ".005µF", "400V", "Treble control bottom end to ground."),
    gnd(`${c}G8`, 760, oy + 200),
    jn(`${c}JV`, 1040, oy + 40),
    p("pot", `${c}VRV`, 1040, oy + 90, 90, { ref: `VR${n}`, value: "1M", panel: `${name} Volume`, role: "Volume control (1M audio)." }),
    gnd(`${c}G9`, 1040, oy + 140),
    jn(`${c}JH`, 1130, oy + 90),
    V(`${tube}b`, 1200, oy + 90, "7025", `${who}, second gain stage. Its cathode resistor is shared with the other channel.`, "6,7,8", { P: "+180V", K: "+1.5V" }),
    jn(`${c}JQ`, 1200, oy + 10),
    R(`R8${c}`, 1200, oy - 40, 90, "100K", "Second stage plate load."),
    nl(`${c}ND`, 1200, oy - 90, 270, "B+4", "+275V"),
    R(`R9${c}`, 1390, oy + 10, 0, "220K", "Channel mixing resistor."),
  );
  wires.push(
    w(`${c}J1.T`, `${c}JT1.j`),
    w(`${c}JT1.j`, `${c}JT2.j`),
    w(`${c}JT2.j`, `R2${c}.1`),
    w(`${c}JT2.j`, `R1${c}.1`),
    w(`R1${c}.2`, `${c}G4.g`),
    w(`${c}J1.SW`, `${c}G1.g`),
    w(`${c}J1.S`, `${c}G2.g`),
    w(`${c}J2.T`, `R3${c}.1`),
    w(`${c}J2.SW`, `${c}JT1.j`, { route: "hv" }),
    w(`${c}J2.S`, `${c}G3.g`),
    w(`R2${c}.2`, `${c}JG.j`),
    w(`R3${c}.2`, `${c}JG.j`),
    w(`${c}JG.j`, `${tube}a.G`),
    w(`${tube}a.P`, `${c}JP.j`),
    w(`${c}JP.j`, `R4${c}.2`),
    w(`R4${c}.1`, `${c}NB.n`),
    w(`${tube}a.K`, `${c}JK.j`),
    w(`${c}JK.j`, `R5${c}.1`),
    w(`R5${c}.2`, `${c}G5.g`),
    w(`${c}JK.j`, `C2${c}.+`, { route: "hv" }),
    w(`C2${c}.-`, `${c}G6.g`),
    w(`${c}JT.j`, `R6${c}.1`),
    w(`R6${c}.2`, `${c}JS.j`),
    w(`${c}JT.j`, `C3${c}.1`),
    w(`C3${c}.2`, `${c}VRT.top`, { via: [[740, oy - 20], [740, oy + 40]] }),
    w(`${c}JS.j`, `C4${c}.1`),
    w(`C4${c}.2`, `${c}JB.j`),
    w(`${c}JS.j`, `C5${c}.1`, { route: "vh" }),
    w(`C5${c}.2`, `${c}JU.j`),
    w(`${c}JB.j`, `${c}VRB.cw`),
    w(`${c}JB.j`, `${c}JW.j`),
    w(`${c}VRB.w`, `${c}JW.j`),
    w(`${c}JW.j`, `${c}VRT.tap`),
    w(`${c}VRB.ccw`, `${c}JU.j`),
    w(`${c}JU.j`, `R7${c}.1`),
    w(`R7${c}.2`, `${c}G7.g`),
    w(`${c}VRT.bot`, `C6${c}.1`),
    w(`C6${c}.2`, `${c}G8.g`),
    w(`${c}VRT.wiper`, `${c}JV.j`),
    w(`${c}JV.j`, `${c}VRV.cw`),
    w(`${c}VRV.ccw`, `${c}G9.g`),
    w(`${c}VRV.w`, `${c}JH.j`),
    w(`${c}JH.j`, `${tube}b.G`),
    w(`${tube}b.P`, `${c}JQ.j`),
    w(`${c}JQ.j`, `R8${c}.2`),
    w(`R8${c}.1`, `${c}ND.n`),
  );
}

channel("N", "Normal", "Normal channel", 1, 170, "V1");
channel("B", "Bright", "Bright channel", 4, 610, "V2");

/* Cap across the Normal channel's second-stage plate load */
parts.push(
  jn("JX1", 1290, 180),
  C("C7", 1290, 130, 90, ".001µF", "400V", "Across the Normal channel's second-stage plate load: trims the highs."),
);
wires.push(w("C7.2", "JX1.j"), w("C7.1", "NND.n", { via: [[1290, 80], [1200, 80]] }));
wires.push(
  w("NJP.j", "NJT.j"),
  w("NJQ.j", "JX1.j"),
  w("JX1.j", "R9N.1"),
  w("BJP.j", "BJT.j"),
  w("BJQ.j", "R9B.1"),
);

/* ---- Bright cap, shared second-stage cathodes, mixing ---- */
parts.push(
  C("C8", 1090, 650, 0, "47pF", "", "Bright cap from the top of the Bright volume control to its wiper."),
  jn("JKb", 1200, 760),
  R("R10", 1200, 810, 90, "820", "Cathode resistor shared by both channels' second stages (marked B on the drawing)."),
  gnd("G10", 1200, 860),
  jn("JKc", 1280, 760),
  E("C9", 1280, 810, 90, "25µF", "25V", "Bypass for the shared cathode resistor."),
  gnd("G11", 1280, 860),
  jn("JM", 1460, 180),
);
wires.push(
  w("BJV.j", "C8.1"),
  w("C8.2", "BJH.j", { route: "hv" }),
  w("V2b.K", "JKb.j"),
  w("JKb.j", "R10.1"),
  w("R10.2", "G10.g"),
  w("JKb.j", "JKc.j"),
  w("JKc.j", "C9.+"),
  w("C9.-", "G11.g"),
  w("V1b.K", "JKc.j", { via: [[1200, 330], [1310, 330], [1310, 760]] }),
  w("R9N.2", "JM.j"),
  w("R9B.2", "JM.j", { route: "hv" }),
);

/* ---- Long-tailed-pair phase inverter (V4) ---- */
parts.push(
  C("C10", 1590, 180, 0, ".001µF", "400V", "Coupling cap into the phase inverter."),
  jn("JGu", 1660, 180),
  R("R11", 1660, 250, 90, "1M", "Phase-inverter grid resistor."),
  jn("JT", 1660, 320),
  R("R12", 1660, 390, 90, "1M", "Phase-inverter grid resistor."),
  jn("JGl", 1660, 440),
  V("V4a", 1750, 180, "12AX7", "Long-tailed-pair phase inverter, driven half.", "1,2,3", { P: "+225V", K: "+19V" }),
  V("V4b", 1750, 440, "12AX7", "Long-tailed-pair phase inverter, feedback half.", "6,7,8", { P: "+215V", K: "+19V" }),
  R("R13", 1750, 320, 0, "820", "Phase-inverter cathode resistor (sets the grid bias)."),
  jn("JC", 1820, 320),
  jn("JF", 1520, 320),
  R("R14", 1590, 320, 0, "6800", "Phase-inverter tail resistor."),
  jn("JF2", 1520, 440),
  C("C11", 1590, 440, 0, ".1µF", "200V", "Couples the feedback node to the lower grid."),
  R("R15", 1520, 500, 90, "4700", "Bottom of the negative-feedback divider."),
  gnd("G12", 1520, 550),
  R("R16", 1600, 50, 0, "100K", "Negative feedback from the speaker jack."),
  jn("JCu", 1880, 140),
  C("C12", 1880, 270, 90, ".0001µF", "400V", "Between the two plates: tames the extreme highs."),
  jn("JCl", 1880, 400),
  jn("JPu", 1970, 140),
  R("R17", 1970, 200, 90, "82K", "Phase-inverter plate load, driven half.", "1/2W 5%"),
  jn("JB3p", 1970, 270),
  nl("NB3p", 2000, 270, 0, "B+3", "+310V"),
  R("R18", 1970, 340, 90, "100K", "Phase-inverter plate load, feedback half.", "1/2W 5%"),
  jn("JPl", 1970, 400),
  C("C13", 2060, 140, 0, ".1µF", "400V", "Coupling cap to the upper 6L6GC."),
  C("C14", 2060, 400, 0, ".1µF", "400V", "Coupling cap to the lower 6L6GC."),
  jn("JG4", 2180, 140),
  R("R19", 2180, 200, 90, "220K", "Upper 6L6GC grid resistor, to the intensity control's wiper (bias plus tremolo).", "1/2W 5%"),
  jn("JN", 2180, 270),
  R("R20", 2180, 340, 90, "220K", "Lower 6L6GC grid resistor, to the intensity control's wiper.", "1/2W 5%"),
  jn("JG5", 2180, 400),
);
wires.push(
  w("JM.j", "C10.1"),
  w("C10.2", "JGu.j"),
  w("JGu.j", "V4a.G"),
  w("JGu.j", "R11.1"),
  w("R11.2", "JT.j"),
  w("JT.j", "R12.1"),
  w("R12.2", "JGl.j"),
  w("JGl.j", "V4b.G"),
  w("JT.j", "R13.1"),
  w("R13.2", "JC.j"),
  w("V4a.K", "JC.j", { via: [[1750, 240], [1820, 240]] }),
  w("V4b.K", "JC.j", { via: [[1750, 500], [1820, 500]] }),
  w("JF.j", "R14.1"),
  w("R14.2", "JT.j"),
  w("JF.j", "JF2.j"),
  w("JF2.j", "C11.1"),
  w("C11.2", "JGl.j"),
  w("JF2.j", "R15.1"),
  w("R15.2", "G12.g"),
  w("R16.1", "JF.j", { route: "hv" }),
  w("R16.2", "JS2.j", { route: "hv" }),
  w("JS2.j", "JS1.j"),
  w("V4a.P", "JCu.j"),
  w("JCu.j", "C12.1"),
  w("C12.2", "JCl.j"),
  w("JCu.j", "JPu.j"),
  w("JPu.j", "R17.1"),
  w("R17.2", "JB3p.j"),
  w("JB3p.j", "NB3p.n"),
  w("JB3p.j", "R18.1"),
  w("R18.2", "JPl.j"),
  w("V4b.P", "JCl.j"),
  w("JCl.j", "JPl.j"),
  w("JPu.j", "C13.1"),
  w("JPl.j", "C14.1"),
  w("C13.2", "JG4.j"),
  w("C14.2", "JG5.j"),
  w("JG4.j", "R19.1"),
  w("R19.2", "JN.j"),
  w("JN.j", "R20.1"),
  w("R20.2", "JG5.j"),
);

/* ---- Output stage (2 x 6L6GC) ---- */
const PINS = { P: "3", G1: "5", G2: "4", K: "8" };
parts.push(
  p("pentode", "V5", 2350, 140, 0, { ref: "V5", value: "6L6GC", role: "Push-pull output tube, fixed bias, cathode grounded.", pinNums: PINS, voltages: { P: "+365V" } }),
  p("pentode", "V6", 2350, 400, 180, { ref: "V6", value: "6L6GC", mirror: true, role: "Push-pull output tube, fixed bias, cathode grounded.", pinNums: PINS, voltages: { P: "+365V" } }),
  jn("JK5", 2350, 270),
  gnd("G13", 2390, 290),
  R("R21", 2460, 130, 0, "470", "Screen resistor (on the socket).", "1W"),
  R("R22", 2460, 410, 0, "470", "Screen resistor (on the socket).", "1W"),
  jn("JSc", 2520, 270),
  nl("NB2s", 2500, 270, 180, "B+2", "+364V"),
);
wires.push(
  w("JG4.j", "V5.G1"),
  w("JG5.j", "V6.G1"),
  w("V5.K", "JK5.j"),
  w("V6.K", "JK5.j"),
  w("JK5.j", "G13.g", { route: "hv" }),
  w("V5.G2", "R21.1"),
  w("V6.G2", "R22.1"),
  w("R21.2", "JSc.j", { route: "hv" }),
  w("R22.2", "JSc.j", { route: "hv" }),
  w("JSc.j", "NB2s.n"),
  w("V5.P", "OT.P1", { via: [[2350, 80], [2690, 80], [2690, 250]] }),
  w("V6.P", "OT.P2", { via: [[2350, 460], [2690, 460], [2690, 290]] }),
);

/* ---- Output transformer and speakers ---- */
parts.push(
  p("xfmr", "OT", 2760, 270, 0, {
    ref: "OT",
    value: "125A6A",
    role: "Push-pull output transformer (Fender 125A6A, TR3 on the drawing).",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Sec." },
    ],
  }),
  nl("NB1o", 2660, 270, 180, "B+1", "+365V"),
  gnd("G20", 2830, 310),
  jn("JS2", 2870, 160),
  p("jack", "J6", 2940, 160, 0, { ref: "J6", value: "Ext. Spkr.", mirror: true, role: "Extension speaker jack, in parallel with the speaker jack." }),
  gnd("G14", 2910, 200),
  jn("JS1", 2870, 260),
  p("jacksw", "J5", 2940, 260, 0, { ref: "J5", value: "Spkr.", mirror: true, role: "Speaker jack; its switch shorts the output with no plug, as drawn." }),
  gnd("G21", 2910, 310),
  p("speaker", "SPK", 3000, 390, 0, { ref: "SPK1", value: "Speaker", role: "Speaker, plugged into the speaker jack (size and impedance not printed)." }),
  gnd("G22", 2930, 430),
  jn("JS3", 2870, 370),
  p("speaker", "SPK2", 3000, 510, 0, { ref: "SPK2", value: "Speaker", role: "Second speaker, in parallel with the first." }),
  gnd("G23", 2930, 550),
);
wires.push(
  w("OT.CT", "NB1o.n"),
  w("OT.S2", "G20.g", { route: "hv" }),
  w("OT.S1", "JS1.j"),
  w("JS2.j", "J6.T"),
  w("J6.S", "G14.g"),
  w("JS1.j", "J5.T"),
  w("J5.SW", "J5.S", { via: [[2890, 240], [2890, 280]] }),
  w("J5.S", "G21.g"),
  w("JS1.j", "JS3.j"),
  w("JS3.j", "SPK.+"),
  w("JS3.j", "SPK2.+", { route: "vh" }),
  w("SPK2.-", "G23.g", { route: "hv" }),
  w("SPK.-", "G22.g", { route: "hv" }),
);

/* ---- Tremolo oscillator and cathode follower (12AX7, V3) ---- */
parts.push(
  p("jack", "J7", 80, 1010, 0, { ref: "J7", value: "Tremolo jack", role: "Footswitch jack: the pedal grounds the middle of the phase-shift network and stops the tremolo." }),
  gnd("G30", 110, 1050),
  jn("JS", 180, 1140),
  C("C15", 250, 1140, 0, ".01µF", "400V", "Phase-shift cap."),
  jn("JTn", 320, 1140),
  C("C16", 390, 1140, 0, ".01µF", "400V", "Phase-shift cap to the oscillator grid."),
  jn("JU", 460, 1140),
  C("C17", 420, 1080, 0, ".02µF", "400V", "Phase-shift cap from the oscillator plate."),
  p("pot", "VR7", 180, 1210, 90, { ref: "VR7", value: "3.5M", panel: "Speed", role: "Speed control (3.5M reverse audio), a variable resistor in the first phase-shift leg." }),
  jn("JY", 180, 1270),
  R("R23", 180, 1320, 90, "100K", "In series with the speed control: sets the fastest speed."),
  gnd("G31", 180, 1370),
  R("R31", 320, 1200, 90, "1M", "Phase-shift resistor, returned to the oscillator's cathode."),
  R("R32", 460, 1200, 90, "1M", "Phase-shift and oscillator grid resistor."),
  gnd("G34", 460, 1250),
  V("V3a", 610, 1260, "12AX7", "Tremolo oscillator.", "1,2,3", { P: "+190V", K: "+1.7V" }),
  jn("JO", 610, 1140),
  jn("JK3", 610, 1320),
  R("R33", 610, 1370, 90, "4700", "Oscillator cathode resistor."),
  gnd("G35", 610, 1420),
  jn("JK3b", 540, 1320),
  E("C18", 540, 1370, 90, "25µF", "25V", "Oscillator cathode bypass."),
  gnd("G36", 540, 1420),
  jn("JO2", 690, 1140),
  R("R34", 750, 1140, 0, "470K", "Oscillator plate load (on the socket)."),
  jn("JB2t", 830, 1140),
  nl("NB2t", 830, 1090, 270, "B+2", "+364V"),
  V("V3b", 830, 1260, "12AX7", "Cathode follower: sends the oscillator's signal to the intensity control.", "6,7,8", { K: "+200V" }),
  jn("JKF", 830, 1330),
  R("R35", 830, 1380, 90, "470K", "Cathode follower load resistor."),
  gnd("G37", 830, 1430),
  R("R36", 920, 1330, 0, "220K", "Series resistor from the cathode follower to the intensity control."),
  C("C19", 1010, 1330, 0, ".1µF", "400V", "Couples the tremolo signal to the intensity control."),
  p("pot", "VR8", 1080, 1390, 90, { ref: "VR8", value: "250K", panel: "Intensity", role: "Intensity control (250K linear): tremolo signal at the top, the bias at the bottom, wiper to the 6L6GC grid resistors." }),
  jn("JI", 1170, 1390),
  C("C20", 1170, 1440, 90, ".05µF", "200V", "Filters the bias line at the intensity control's wiper."),
  gnd("G38", 1170, 1490),
);
wires.push(
  w("J7.T", "JTn.j", { route: "hv" }),
  w("J7.S", "G30.g"),
  w("JS.j", "C15.1"),
  w("C15.2", "JTn.j"),
  w("JTn.j", "C16.1"),
  w("C16.2", "JU.j"),
  w("JTn.j", "R31.1"),
  w("R31.2", "JK3b.j", { route: "vh" }),
  w("JU.j", "R32.1"),
  w("R32.2", "G34.g"),
  w("JS.j", "VR7.cw"),
  w("VR7.ccw", "JY.j"),
  w("VR7.w", "JY.j", { route: "vh" }),
  w("JY.j", "R23.1"),
  w("R23.2", "G31.g"),
  w("JS.j", "C17.1", { route: "vh" }),
  w("C17.2", "JO.j", { route: "hv" }),
  w("JU.j", "V3a.G", { via: [[530, 1140], [530, 1260]] }),
  w("V3a.P", "JO.j"),
  w("V3a.K", "JK3.j"),
  w("JK3.j", "R33.1"),
  w("R33.2", "G35.g"),
  w("JK3.j", "JK3b.j"),
  w("JK3b.j", "C18.+"),
  w("C18.-", "G36.g"),
  w("JO.j", "JO2.j"),
  w("JO2.j", "R34.1"),
  w("R34.2", "JB2t.j"),
  w("JB2t.j", "NB2t.n"),
  w("JB2t.j", "V3b.P"),
  w("JO2.j", "V3b.G", { route: "vh" }),
  w("V3b.K", "JKF.j"),
  w("JKF.j", "R35.1"),
  w("R35.2", "G37.g"),
  w("JKF.j", "R36.1"),
  w("R36.2", "C19.1"),
  w("C19.2", "VR8.cw", { route: "hv" }),
  w("VR8.w", "JI.j"),
  w("JI.j", "C20.1"),
  w("C20.2", "G38.g"),
  w("JI.j", "JN.j", { via: [[1310, 1390], [1310, 980], [2130, 980], [2130, 270]] }),
  w("VR8.ccw", "JB45.j"),
);

/* ---- Bias supply ---- */
parts.push(
  jn("JB45", 1080, 1570),
  E("C21", 1080, 1620, 270, "25µF", "50V", "Bias filter cap (+ end to ground)."),
  gnd("G40", 1080, 1670),
  jn("JB46", 1180, 1570),
  R("R37", 1180, 1620, 90, "33K", "Bias load resistor: with the 100K it sets the bias voltage.", "1/2W 5%"),
  gnd("G41", 1180, 1670),
  p("diode", "D1", 1280, 1570, 0, { ref: "D1", value: "Bias rectifier", role: "Bias rectifier (type not printed), + end toward the power transformer." }),
  R("R38", 1390, 1570, 0, "100K", "Drops the high-voltage winding down for the bias rectifier.", "1/2W 5%"),
);
wires.push(
  w("JB45.j", "C21.-"),
  w("C21.+", "G40.g"),
  w("JB45.j", "JB46.j"),
  w("JB46.j", "R37.1"),
  w("R37.2", "G41.g"),
  w("JB46.j", "D1.a"),
  w("D1.k", "R38.1"),
  w("R38.2", "JHV.j", { route: "hv" }),
);

/* ---- Mains, power transformer, rectifier ---- */
parts.push(
  p("block", "AC", 1430, 1160, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  jn("JLg", 1570, 1090),
  jn("JNg", 1570, 1230),
  p("spdt", "GSW", 1610, 1160, 0, { ref: "SW2", value: "Ground sw.", mirror: true, role: "Ground (polarity) switch: puts the .05µF cap from either side of the mains to the chassis. Omit it in a build with a grounded cord." }),
  C("C22", 1650, 1290, 90, ".05µF", "600V", "Line-to-chassis \"death cap\": leave it out of a modern build with a grounded cord."),
  gnd("G42", 1650, 1340),
  p("switch", "SW1", 1730, 1090, 0, { ref: "SW1", value: "AC switch", role: "Power switch." }),
  p("fuse", "F1", 1730, 1230, 0, { ref: "F1", value: "2A", role: "Mains fuse." }),
  p("xfmr", "PT", 1870, 1160, 0, {
    ref: "PT",
    value: "68409",
    role: "Power transformer (Fender 68409, TR1 on the drawing): 5V rectifier winding, 330V AC each side of the grounded center tap, and a 6.3V heater winding with a grounded center tap.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G43", 2040, 1210),
  gnd("G44", 1940, 1250),
  p("lamp", "PL1", 1990, 1300, 0, { ref: "PL1", value: "Pilot light", role: "Pilot light across the 6.3V heater winding." }),
  jn("JHV", 2090, 1130),
  p("rectifier", "V7", 2210, 1140, 180, { ref: "V7", value: "GZ34", role: "Full-wave rectifier; B+ is taken from the filament.", pinNums: { P1: "6", P2: "4", F1: "8", F2: "2" } }),
  jn("JR", 2220, 1080),
);
wires.push(
  w("AC.L", "JLg.j", { via: [[1530, 1150], [1530, 1090]] }),
  w("AC.N", "JNg.j", { via: [[1530, 1170], [1530, 1230]] }),
  w("JLg.j", "GSW.A", { route: "vh" }),
  w("JNg.j", "GSW.B", { route: "vh" }),
  w("GSW.C", "C22.1", { route: "hv" }),
  w("C22.2", "G42.g"),
  w("JLg.j", "SW1.1"),
  w("JNg.j", "F1.1"),
  w("SW1.2", "PT.P1", { via: [[1790, 1090], [1790, 1150]] }),
  w("F1.2", "PT.P2", { via: [[1790, 1230], [1790, 1170]] }),
  w("PT.F1", "JR.j"),
  w("PT.F2", "V7.F2"),
  w("V7.F1", "JR.j"),
  w("PT.HV1", "JHV.j"),
  w("JHV.j", "V7.P2", { via: [[2170, 1130], [2170, 1200], [2190, 1200]] }),
  w("PT.HV2", "V7.P1", { via: [[2150, 1170], [2150, 1220], [2230, 1220]] }),
  w("PT.HVCT", "G43.g", { route: "hv" }),
  w("PT.H1", "PL1.2", { via: [[2020, 1200], [2020, 1300]] }),
  w("PT.HCT", "G44.g", { route: "hv" }),
  w("PT.H2", "PL1.1", { via: [[1910, 1240], [1910, 1300]] }),
);

/* ---- Filter string ---- */
parts.push(
  jn("JB0", 2310, 1080),
  E("C23", 2310, 1130, 90, "16µF", "450V", "Reservoir cap, one of two in parallel."),
  gnd("G45", 2310, 1180),
  jn("JB1", 2400, 1080),
  E("C24", 2400, 1130, 90, "16µF", "450V", "Reservoir cap, one of two in parallel."),
  gnd("G46", 2400, 1180),
  nl("NJB1", 2400, 1040, 270, "B+1", "+365V"),
  jn("JB2", 2560, 1080),
  E("C25", 2560, 1130, 90, "16µF", "450V", "B+2 filter cap (screens and tremolo)."),
  gnd("G47", 2560, 1180),
  nl("NJB2", 2560, 1040, 270, "B+2", "+364V"),
  jn("JB3", 2730, 1080),
  E("C26", 2730, 1130, 90, "16µF", "450V", "B+3 filter cap (phase inverter)."),
  gnd("G48", 2730, 1180),
  nl("NJB3", 2730, 1040, 270, "B+3", "+310V"),
  jn("JB4", 2900, 1080),
  E("C27", 2900, 1130, 90, "16µF", "450V", "B+4 filter cap (preamp)."),
  gnd("G49", 2900, 1180),
  nl("NJB4", 2900, 1040, 270, "B+4", "+275V"),
  p("choke", "L1", 2480, 1080, 0, { ref: "L1", value: "125C3A", role: "Filter choke (Fender 125C3A, TR2 on the drawing)." }),
  R("R39", 2650, 1080, 0, "10K", "Dropping resistor to B+3.", "1W"),
  R("R40", 2820, 1080, 0, "10K", "Dropping resistor to B+4.", "1W"),
);
wires.push(
  w("JR.j", "JB0.j"),
  w("JB0.j", "JB1.j"),
  w("JB1.j", "L1.1"),
  w("L1.2", "JB2.j"),
  w("JB2.j", "R39.1"),
  w("R39.2", "JB3.j"),
  w("JB3.j", "R40.1"),
  w("R40.2", "JB4.j"),
  w("JB0.j", "C23.+"),
  w("C23.-", "G45.g"),
  w("JB1.j", "C24.+"),
  w("C24.-", "G46.g"),
  w("JB1.j", "NJB1.n"),
  w("JB2.j", "C25.+"),
  w("C25.-", "G47.g"),
  w("JB2.j", "NJB2.n"),
  w("JB3.j", "C26.+"),
  w("C26.-", "G48.g"),
  w("JB3.j", "NJB3.n"),
  w("JB4.j", "C27.+"),
  w("C27.-", "G49.g"),
  w("JB4.j", "NJB4.n"),
);

const schematic: Schematic = {
  title: "Fender Tremolux 6G9-B",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 40, y: -30, width: 900, text: "Fender notes: voltages read to ground with an electronic voltmeter, ±20%. All resistors 1/2W 10% and all capacitors at least 400V unless specified. The phase inverter's tail node (between the 1M grid resistors) reads +17.3V. The bias supply reads -36V." },
    { id: "a2", x: 1500, y: 1430, width: 560, text: "6.3V heater winding: center tap grounded, both ends to all heaters and the pilot light (7025 and 12AX7 pins 4+5 and 9; 6L6GC pins 2 and 7)." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-tremolux-6g9b",
  name: "Tremolux 6G9-B",
  maker: "Fender",
  family: "Tremolux",
  code: "6G9-B",
  era: "Blonde",
  summary:
    "The later blonde Tremolux: Normal and Bright channels with a tapped treble control, a 12AX7 long-tailed-pair phase inverter with negative feedback, a fixed-bias pair of 6L6GCs, a GZ34 with a choke, and bias tremolo. Compared with the 6G9-A it has larger treble and phase-inverter input caps, a smaller bass cap, a different feedback divider and less negative bias, and it is drawn with two speakers.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's Tremolux 6G9-B schematic (page 1, C-FB), cross-checked against the layout (page 2). The layout is not transcribed yet, so this entry has no layout. The two pages disagree on the negative-feedback resistor: the schematic says 100K (used here), the layout says 56K; both show 4700 to ground. The scan is low resolution. The 6L6GC screens read +363V on the layout, after their 470 ohm resistors. The bias rectifier has no type number. The two speakers are drawn in parallel; their size and impedance are not printed. Check every value against the source before ordering parts.",
  sources: [
    { file: "Amps1/Fender/Tremolux/6G9-B Blonde3.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] },
    { file: "Amps1/Fender/Tremolux/6G9-B Blonde3.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 30W",
    preamp: "2 × 7025 (channels), 1 × 12AX7 (tremolo), 1 × 12AX7 (phase inverter)",
    powerTubes: "2 × 6L6GC (push-pull, fixed bias)",
    rectifier: "GZ34",
    bias: "fixed",
    controls: "Normal and Bright: Volume, Treble, Bass; Speed, Intensity",
    speaker: "Two speakers in parallel (impedance not printed); match the OT secondary",
    difficulty: 4,
    buildHours: "40–60",
    approxCost: "$900–1400",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "GZ34",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 2,
    board: "eyelet",
    deathCap: true,
    extraSteps: [
      { title: "Bias supply first", body: "Wire and test the bias supply (one end of the HV winding → 100K → rectifier → 25µF with 33K to ground) before fitting the 6L6GCs: confirm about -36V there and at both 6L6GC grids. The grids get their bias through the intensity control." },
      { title: "Tremolo", body: "V3a oscillates at a few cycles per second and V3b sends the signal through 220K and .1µF to the intensity control, which adds it to the 6L6GC bias. The pedal grounds the phase-shift network to stop it." },
    ],
    finalNotes: "Feedback runs from the speaker jack through 100K to the phase inverter's tail: swap the OT primary leads if the amp squeals. Omit the ground switch and the .05µF cap with a 3-prong cord.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 2,
    platePin: "3",
    cathodePin: "8",
    adjust: "fixed-resistor",
    typicalGridBias: "-36V",
    typicalPlate: "about +365V",
  }),
  mods: [
    { title: "Grounded cord, no ground switch", body: "Fit a 3-prong cord, bond earth to the chassis, and remove the ground switch and its .05µF cap (C22). This is a safety upgrade, not a tone mod: do it on every build.", patch: { removeParts: ["GSW", "C22", "G42"] } },
    { title: "Layout-page feedback resistor (56K)", body: "Fender's layout page shows 56K instead of the schematic's 100K for the negative-feedback resistor (R16). It gives more feedback: a little less gain and a tighter, cleaner output stage.", patch: { changeParts: [{ id: "R16", set: { value: "56K" } }] } },
    {
      title: "Adjustable bias",
      body: "Replace the 33K bias load (R37) with 22K in series with a 25K pot wired as a variable resistor, so the idle current can be set. Start at full resistance (most negative bias).",
      patch: {
        removeParts: ["G41"],
        changeParts: [{ id: "R37", set: { value: "22K" } }],
        addParts: [
          { id: "mod-VR1", kind: "pot", x: 1180, y: 1710, rot: 90, ref: "VR9", value: "25K", role: "Bias adjust trim pot, wired as a variable resistor." },
          { id: "mod-G1", kind: "ground", x: 1180, y: 1770, rot: 0 },
        ],
        addWires: [
          { id: "mod-w1", a: "R37.2", b: "mod-VR1.cw" },
          { id: "mod-w2", a: "mod-VR1.ccw", b: "mod-G1.g" },
          { id: "mod-w3", a: "mod-VR1.w", b: "mod-VR1.ccw", route: "hv" },
        ],
      },
    },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    noval: 4,
    octal: 3,
    knobs: 8,
    footswitch: true,
    extra: [
      { item: "350K treble pots with 70K tap", qty: 2 },
      { item: "Switched input jacks", qty: 4 },
      { item: "Extension speaker jack", qty: 1 },
      { item: "Tremolo footswitch jack", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
