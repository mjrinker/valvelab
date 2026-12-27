/**
 * Fender Tremolux AA763: transcribed from the "Tremolux-Amp AA763" schematic
 * (page 1) of Amps1/Fender/Tremolux/AA763 BF1.pdf.
 *
 * Fender drawings have no reference designators; ours are assigned per section.
 * Tube pin numbers are read off the layout page (page 2), which is not transcribed yet.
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

const parts: Part[] = [];
const wires: Wire[] = [];

/**
 * One preamp channel (both channels are the same except the output coupling cap,
 * the vibrato pick-off and the printed voltages). `c` prefixes the part ids, `n` is the
 * first reference number, `oy` the vertical offset.
 */
function channel(c: string, name: string, n: number, oy: number, v: { pa: string; ka: string; pb: string; kb: string; cout: string }, vt: string) {
  const R = (i: number) => `R${n + i}`;
  const C = (i: number) => `C${n + i}`;
  parts.push(
    p("jacksw", `${c}J2`, 70, oy + 20, 0, { ref: `${name} 2`, value: "Input 2", role: `${name} channel input 2. With nothing plugged in, its switch contact joins it to input 1's tip node.` }),
    p("jacksw", `${c}J1`, 70, oy + 120, 0, { ref: `${name} 1`, value: "Input 1", role: `${name} channel input 1. Its switch contact grounds the input when nothing is plugged in.` }),
    gnd(`${c}G1`, 100, oy + 60),
    gnd(`${c}G2`, 100, oy + 160),
    gnd(`${c}G3`, 115, oy + 250),
    p("resistor", `${c}R1`, 200, oy + 20, 0, { ref: R(1), value: "68K", rating: "1/2W", role: "Input 2 mixing resistor." }),
    p("resistor", `${c}R2`, 200, oy + 120, 0, { ref: R(2), value: "68K", rating: "1/2W", role: "Input 1 mixing resistor." }),
    jn(`${c}JT1`, 130, oy + 120),
    p("resistor", `${c}R3`, 130, oy + 180, 90, { ref: R(3), value: "1M", rating: "1/2W", role: "Input grid-leak." }),
    gnd(`${c}G4`, 130, oy + 230),
    jn(`${c}JG1`, 260, oy + 70),
    p("triode", `${c}Va`, 330, oy + 70, 0, { ref: `${vt}a`, value: "7025", role: `${name} channel first gain stage.`, pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: v.pa, K: v.ka } }),
    jn(`${c}JK`, 330, oy + 130),
    p("resistor", `${c}R4`, 330, oy + 180, 90, { ref: R(4), value: "1500", rating: "1/2W", role: "First-stage cathode resistor." }),
    p("ecap", `${c}C1`, 250, oy + 180, 90, { ref: C(1), value: "25µF", rating: "25V", role: "First-stage cathode bypass." }),
    gnd(`${c}G5`, 330, oy + 230),
    gnd(`${c}G6`, 250, oy + 230),
    p("resistor", `${c}R5`, 330, oy - 40, 90, { ref: R(5), value: "100K", rating: "1/2W", role: "First-stage plate load." }),
    nl(`${c}NB1`, 330, oy - 100, 270, "B+4", "+300V"),
    jn(`${c}JT`, 400, oy + 30),
    p("capacitor", `${c}C2`, 470, oy + 30, 0, { ref: C(2), value: "250pF", role: "Treble cap." }),
    p("pot", `${c}VR1`, 530, oy + 90, 90, { ref: `VR${n + 1}`, value: "250K-A", role: "Treble control (Fender 2-35)." }),
    p("resistor", `${c}R6`, 400, oy + 90, 90, { ref: R(6), value: "100K", rating: "1/2W", role: "Tone-stack slope resistor." }),
    jn(`${c}JX`, 400, oy + 150),
    p("capacitor", `${c}C3`, 470, oy + 150, 0, { ref: C(3), value: ".1µF", role: "Bass cap." }),
    jn(`${c}JBt`, 530, oy + 150),
    p("pot", `${c}VR2`, 530, oy + 210, 90, { ref: `VR${n + 2}`, value: "250K-A", role: "Bass control; its wiper is tied to its lower end." }),
    jn(`${c}JBb`, 530, oy + 270),
    p("capacitor", `${c}C4`, 470, oy + 270, 0, { ref: C(4), value: ".047µF", role: "Mid cap." }),
    p("resistor", `${c}R7`, 530, oy + 320, 90, { ref: R(7), value: "6800", rating: "1/2W", role: "Fixed mid resistor (no mid control)." }),
    gnd(`${c}G7`, 530, oy + 370),
    p("pot", `${c}VR3`, 640, oy + 120, 90, { ref: `VR${n + 3}`, value: "1M-A", role: "Volume control (Fender 2-35)." }),
    gnd(`${c}G8`, 640, oy + 170),
    p("capacitor", `${c}C5`, 700, oy + 40, 0, { ref: C(5), value: "120pF", role: "Bright cap, switched in across the volume control." }),
    p("switch", `${c}SW`, 820, oy + 80, 90, { ref: `SW${n + 1}`, value: "Bright", role: "Bright switch." }),
    jn(`${c}JW`, 820, oy + 120),
    p("triode", `${c}Vb`, 900, oy + 120, 0, { ref: `${vt}b`, value: "7025", role: `${name} channel second gain stage (cathode resistor shared with the other channel).`, pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: v.pb, K: v.kb } }),
    p("resistor", `${c}R8`, 900, oy + 10, 90, { ref: R(8), value: "100K", rating: "1/2W", role: "Second-stage plate load." }),
    nl(`${c}NB2`, 900, oy - 50, 270, "B+4", "+300V"),
    p("capacitor", `${c}C6`, 970, oy + 80, 0, { ref: C(6), value: v.cout, role: "Output coupling cap to the mixing resistor." }),
    p("resistor", `${c}R9`, 1060, oy + 80, 0, { ref: R(9), value: "220K", rating: "1/2W", role: "Mixing resistor into the phase inverter." }),
    nl(`${c}NMIX`, 1120, oy + 80, 0, "MIX"),
    nl(`${c}NVK`, 900, oy + 190, 90, "VK", "+1.5V"),
  );
  wires.push(
    w(`${c}J2.T`, `${c}R1.1`),
    w(`${c}J2.S`, `${c}G1.g`),
    w(`${c}J2.SW`, `${c}JT1.j`),
    w(`${c}J1.T`, `${c}JT1.j`),
    w(`${c}JT1.j`, `${c}R2.1`),
    w(`${c}JT1.j`, `${c}R3.1`),
    w(`${c}R3.2`, `${c}G4.g`),
    w(`${c}J1.SW`, `${c}G3.g`, { via: [[115, oy + 100]] }),
    w(`${c}J1.S`, `${c}G2.g`),
    w(`${c}R1.2`, `${c}JG1.j`),
    w(`${c}R2.2`, `${c}JG1.j`),
    w(`${c}JG1.j`, `${c}Va.G`),
    w(`${c}Va.K`, `${c}JK.j`),
    w(`${c}JK.j`, `${c}R4.1`),
    w(`${c}JK.j`, `${c}C1.+`, { via: [[250, oy + 130]] }),
    w(`${c}R4.2`, `${c}G5.g`),
    w(`${c}C1.-`, `${c}G6.g`),
    w(`${c}Va.P`, `${c}R5.2`),
    w(`${c}R5.1`, `${c}NB1.n`),
    w(`${c}Va.P`, `${c}JT.j`),
    w(`${c}JT.j`, `${c}C2.1`),
    w(`${c}C2.2`, `${c}VR1.cw`, { route: "hv" }),
    w(`${c}JT.j`, `${c}R6.1`),
    w(`${c}R6.2`, `${c}JX.j`),
    w(`${c}JX.j`, `${c}C3.1`),
    w(`${c}C3.2`, `${c}JBt.j`),
    w(`${c}VR1.ccw`, `${c}JBt.j`),
    w(`${c}JBt.j`, `${c}VR2.cw`),
    w(`${c}VR2.ccw`, `${c}JBb.j`),
    w(`${c}VR2.w`, `${c}JBb.j`, { via: [[560, oy + 210], [560, oy + 270]] }),
    w(`${c}JX.j`, `${c}C4.1`, { via: [[400, oy + 270]] }),
    w(`${c}C4.2`, `${c}JBb.j`),
    w(`${c}JBb.j`, `${c}R7.1`),
    w(`${c}R7.2`, `${c}G7.g`),
    w(`${c}VR1.w`, `${c}VR3.cw`, { route: "hv" }),
    w(`${c}VR3.ccw`, `${c}G8.g`),
    w(`${c}VR3.cw`, `${c}C5.1`, { via: [[640, oy + 40]] }),
    w(`${c}C5.2`, `${c}SW.1`, { via: [[820, oy + 40]] }),
    w(`${c}SW.2`, `${c}JW.j`),
    w(`${c}VR3.w`, `${c}JW.j`),
    w(`${c}JW.j`, `${c}Vb.G`),
    w(`${c}Vb.K`, `${c}NVK.n`),
    w(`${c}Vb.P`, `${c}R8.2`),
    w(`${c}R8.1`, `${c}NB2.n`),
    w(`${c}Vb.P`, `${c}C6.1`, { route: "hv" }),
    w(`${c}R9.2`, `${c}NMIX.n`),
  );
  if (c === "v") {
    // the intensity control is fed from between the coupling cap and the mixing resistor
    parts.push(jn("vJI", 1020, oy + 80), nl("vNI", 1020, oy + 130, 90, "VSIG"));
    wires.push(w("vC6.2", "vJI.j"), w("vJI.j", "vR9.1"), w("vJI.j", "vNI.n"));
  } else {
    wires.push(w(`${c}C6.2`, `${c}R9.1`));
  }
}

channel("v", "Vibrato", 0, 200, { pa: "+200V", ka: "+1.5V", pb: "+200V", kb: "+1.5V", cout: ".1µF" }, "V1");
channel("n", "Normal", 10, 750, { pa: "+200V", ka: "+1.5V", pb: "+200V", kb: "+1.5V", cout: ".047µF" }, "V2");

/* ---- Shared cathode network of the two second stages ("A" on the drawing) ---- */
parts.push(
  nl("NVK3", 1000, 1010, 180, "VK", "+1.5V"),
  jn("JKA", 1040, 1010),
  p("resistor", "R30", 1040, 1060, 90, { ref: "R30", value: "820", rating: "1/2W", role: "Cathode resistor shared by both channels' second stages." }),
  p("ecap", "C30", 1130, 1060, 90, { ref: "C30", value: "25µF", rating: "25V", role: "Bypass for the shared cathode resistor." }),
  gnd("G30", 1040, 1110),
  gnd("G31", 1130, 1110),
);
wires.push(
  w("NVK3.n", "JKA.j"),
  w("JKA.j", "R30.1"),
  w("JKA.j", "C30.+", { via: [[1130, 1010]] }),
  w("R30.2", "G30.g"),
  w("C30.-", "G31.g"),
);

/* ---- Vibrato oscillator and opto (12AX7, V3) ---- */
parts.push(
  p("jack", "J3", 70, 1200, 0, { ref: "J3", value: "Vibrato pedal", role: "Vibrato footswitch jack: the pedal grounds the oscillator's phase-shift node and stops the vibrato." }),
  gnd("G40", 100, 1240),
  jn("NV", 180, 1200),
  p("resistor", "R40", 250, 1200, 0, { ref: "R40", value: "1M", rating: "1/2W", role: "Phase-shift network resistor." }),
  jn("L2", 320, 1200),
  p("capacitor", "C40", 390, 1200, 0, { ref: "C40", value: ".01µF", role: "Phase-shift cap." }),
  jn("L3", 460, 1200),
  p("pot", "VR40", 650, 1200, 0, { ref: "VR40", value: "3M-RA", role: "Speed control (wired as a variable resistor)." }),
  p("resistor", "R41", 750, 1200, 0, { ref: "R41", value: "100K", rating: "1/2W", role: "Speed range resistor." }),
  gnd("G41", 810, 1220),
  p("capacitor", "C41", 320, 1260, 90, { ref: "C41", value: ".01µF", role: "Phase-shift cap to the oscillator grid." }),
  p("capacitor", "C42", 460, 1260, 90, { ref: "C42", value: ".02µF", role: "Phase-shift cap from the oscillator plate." }),
  p("resistor", "R42", 250, 1440, 0, { ref: "R42", value: "1M", rating: "1/2W", role: "Phase-shift network resistor to the grids." }),
  jn("M1", 180, 1440),
  jn("L4", 320, 1440),
  p("resistor", "R43", 180, 1500, 90, { ref: "R43", value: "2.2M", rating: "1/2W", role: "Feeds negative voltage from the bias supply to the vibrato grids." }),
  nl("NBR1", 180, 1560, 90, "BIASRAW", "-55V"),
  jn("JG4", 520, 1440),
  p("triode", "V3a", 600, 1440, 0, { ref: "V3a", value: "12AX7", role: "Vibrato oscillator.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+270V", K: "+1.9V" } }),
  jn("PA", 600, 1360),
  p("resistor", "R44", 600, 1300, 90, { ref: "R44", value: "220K", rating: "1/2W", role: "Oscillator plate load." }),
  nl("NB2c", 640, 1270, 0, "B+2", "+410V"),
  jn("JK6", 600, 1500),
  p("resistor", "R45", 600, 1550, 90, { ref: "R45", value: "2700", rating: "1/2W", role: "Oscillator cathode resistor." }),
  p("ecap", "C43", 680, 1550, 90, { ref: "C43", value: "25µF", rating: "25V", role: "Oscillator cathode bypass." }),
  gnd("G42", 600, 1600),
  gnd("G43", 680, 1600),
  p("triode", "V3b", 820, 1440, 0, { ref: "V3b", value: "12AX7", role: "Neon-lamp driver; its grid is tied to the oscillator's grid.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+350V", K: "+5.0V" } }),
  jn("JK7", 820, 1500),
  p("resistor", "R46", 820, 1550, 90, { ref: "R46", value: "56K", rating: "1/2W", role: "Driver cathode resistor." }),
  p("ecap", "C44", 900, 1550, 90, { ref: "C44", value: "25µF", rating: "25V", role: "Driver cathode bypass." }),
  gnd("G44", 820, 1600),
  gnd("G45", 900, 1600),
  jn("JN", 820, 1360),
  p("resistor", "R47", 820, 1300, 90, { ref: "R47", value: "10M", rating: "1/2W", role: "Driver plate resistor." }),
  nl("NB2d", 860, 1270, 0, "B+2", "+410V"),
  p("block", "OPTO", 1040, 1400, 0, {
    ref: "OPTO",
    value: "neon/LDR",
    role: "Vibrato optocoupler: neon lamp driven by V3b, light-dependent resistor shunting the vibrato channel's signal through the intensity control.",
    blockPins: [
      { name: "neon+", side: "L", label: "neon" },
      { name: "neon-", side: "L", label: "neon" },
      { name: "LDR1", side: "R", label: "LDR" },
      { name: "LDR2", side: "R", label: "LDR" },
    ],
  }),
  p("resistor", "R48", 960, 1500, 90, { ref: "R48", value: "100K", rating: "1/2W", role: "Neon lamp series resistor." }),
  nl("NB2e", 1000, 1530, 0, "B+2", "+410V"),
  gnd("G46", 1120, 1350),
  p("pot", "VR41", 1200, 1450, 90, { ref: "VR41", value: "50K-RA", role: "Intensity control: top to the vibrato channel's output coupling cap (ahead of its 220K mixing resistor), bottom to ground, wiper to the LDR." }),
  nl("NVSIG", 1200, 1380, 270, "VSIG"),
  gnd("G47", 1200, 1500),
);
wires.push(
  w("J3.T", "NV.j"),
  w("J3.S", "G40.g"),
  w("NV.j", "R40.1"),
  w("R40.2", "L2.j"),
  w("L2.j", "C40.1"),
  w("C40.2", "L3.j"),
  w("L3.j", "VR40.cw"),
  w("VR40.w", "VR40.ccw", { via: [[650, 1170], [680, 1170]] }),
  w("VR40.ccw", "R41.1"),
  w("R41.2", "G41.g", { via: [[810, 1200]] }),
  w("L2.j", "C41.1"),
  w("C41.2", "L4.j"),
  w("L3.j", "C42.1"),
  w("C42.2", "PA.j", { via: [[460, 1360]] }),
  w("NV.j", "M1.j"),
  w("M1.j", "R42.1"),
  w("R42.2", "L4.j"),
  w("M1.j", "R43.1"),
  w("R43.2", "NBR1.n"),
  w("L4.j", "JG4.j"),
  w("JG4.j", "V3a.G"),
  w("JG4.j", "V3b.G", { via: [[520, 1640], [750, 1640], [750, 1440]] }),
  w("V3a.P", "PA.j"),
  w("PA.j", "R44.2"),
  w("R44.1", "NB2c.n", { via: [[600, 1270]] }),
  w("V3a.K", "JK6.j"),
  w("JK6.j", "R45.1"),
  w("JK6.j", "C43.+", { via: [[680, 1500]] }),
  w("R45.2", "G42.g"),
  w("C43.-", "G43.g"),
  w("V3b.K", "JK7.j"),
  w("JK7.j", "R46.1"),
  w("JK7.j", "C44.+", { via: [[900, 1500]] }),
  w("R46.2", "G44.g"),
  w("C44.-", "G45.g"),
  w("V3b.P", "JN.j"),
  w("JN.j", "R47.2"),
  w("R47.1", "NB2d.n", { via: [[820, 1270]] }),
  w("JN.j", "OPTO.neon+", { via: [[960, 1360], [960, 1390]] }),
  w("OPTO.neon-", "R48.1", { via: [[960, 1410]] }),
  w("R48.2", "NB2e.n"),
  w("OPTO.LDR1", "G46.g", { via: [[1120, 1390]] }),
  w("OPTO.LDR2", "VR41.w", { via: [[1180, 1410], [1180, 1430], [1220, 1430], [1220, 1450]] }),
  w("VR41.cw", "NVSIG.n"),
  w("VR41.ccw", "G47.g"),
);

/* ---- Phase inverter (12AT7, V4) ---- */
parts.push(
  nl("NMIX4", 1250, 300, 180, "MIX"),
  p("capacitor", "C50", 1340, 300, 0, { ref: "C50", value: "500pF", role: "Coupling cap into the phase inverter." }),
  jn("JGu", 1400, 300),
  p("resistor", "R50", 1400, 380, 90, { ref: "R50", value: "1M", rating: "1/2W", role: "Phase-inverter grid resistor." }),
  jn("JB", 1400, 440),
  p("resistor", "R51", 1400, 500, 90, { ref: "R51", value: "1M", rating: "1/2W", role: "Phase-inverter grid resistor." }),
  jn("JGl", 1400, 560),
  p("triode", "V4a", 1480, 300, 0, { ref: "V4a", value: "12AT7", role: "Long-tailed-pair phase inverter, driven half.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+180V", K: "+90V" } }),
  p("triode", "V4b", 1480, 560, 0, { ref: "V4b", value: "12AT7", role: "Long-tailed-pair phase inverter, other half.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+180V", K: "+90V" } }),
  p("resistor", "R52", 1490, 440, 0, { ref: "R52", value: "470", rating: "1/2W", role: "Phase-inverter cathode resistor (grid bias)." }),
  jn("JC", 1560, 440),
  p("resistor", "R53", 1330, 440, 0, { ref: "R53", value: "27K", rating: "1/2W", role: "Phase-inverter tail resistor." }),
  jn("JF", 1270, 440),
  p("resistor", "R54", 1270, 500, 90, { ref: "R54", value: "100", rating: "1/2W", role: "Bottom of the tail; the negative feedback is injected here." }),
  gnd("G50", 1270, 550),
  nl("NFB1", 1270, 380, 270, "FB"),
  p("capacitor", "C51", 1330, 560, 0, { ref: "C51", value: ".1µF", rating: "200V", role: "AC-grounds the lower grid to the tail." }),
  jn("JPu", 1600, 260),
  p("resistor", "R55", 1600, 200, 90, { ref: "R55", value: "100K", rating: "1/2W 5%", role: "Phase-inverter plate load." }),
  nl("NB3a", 1600, 140, 270, "B+3", "+340V"),
  jn("JPl", 1640, 520),
  p("resistor", "R56", 1640, 460, 90, { ref: "R56", value: "100K", rating: "1/2W 5%", role: "Phase-inverter plate load." }),
  nl("NB3b", 1640, 400, 270, "B+3", "+340V"),
);
wires.push(
  w("NMIX4.n", "C50.1"),
  w("C50.2", "JGu.j"),
  w("JGu.j", "V4a.G"),
  w("JGu.j", "R50.1"),
  w("R50.2", "JB.j"),
  w("JB.j", "R51.1"),
  w("R51.2", "JGl.j"),
  w("JGl.j", "V4b.G"),
  w("JB.j", "R52.1"),
  w("R52.2", "JC.j"),
  w("V4a.K", "JC.j", { via: [[1480, 360], [1560, 360]] }),
  w("V4b.K", "JC.j", { via: [[1480, 620], [1560, 620]] }),
  w("JB.j", "R53.2"),
  w("R53.1", "JF.j"),
  w("JF.j", "R54.1"),
  w("R54.2", "G50.g"),
  w("JF.j", "NFB1.n"),
  w("JGl.j", "C51.2"),
  w("C51.1", "JF.j", { via: [[1240, 560], [1240, 440]] }),
  w("V4a.P", "JPu.j", { route: "vh" }),
  w("JPu.j", "R55.2"),
  w("R55.1", "NB3a.n"),
  w("V4b.P", "JPl.j"),
  w("JPl.j", "R56.2"),
  w("R56.1", "NB3b.n"),
);

/* ---- Power amp (2 × 6L6GC, V5/V6) and output ---- */
parts.push(
  p("capacitor", "C52", 1700, 260, 0, { ref: "C52", value: ".1µF", role: "Coupling cap to the upper 6L6GC grid." }),
  p("capacitor", "C53", 1720, 520, 0, { ref: "C53", value: ".1µF", role: "Coupling cap to the lower 6L6GC grid." }),
  jn("JG5", 1770, 260),
  jn("JG6", 1770, 520),
  p("resistor", "R57", 1770, 320, 90, { ref: "R57", value: "220K", rating: "1/2W 5%", role: "6L6 grid (bias feed) resistor." }),
  jn("JBIAS", 1770, 390),
  p("resistor", "R58", 1770, 460, 90, { ref: "R58", value: "220K", rating: "1/2W 5%", role: "6L6 grid (bias feed) resistor." }),
  nl("NBIAS1", 1810, 390, 0, "BIAS", "-45V"),
  p("pentode", "V5", 1940, 260, 0, { ref: "V5", value: "6L6GC", role: "Push-pull output tube, fixed bias.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+410V", G2: "+405V" } }),
  p("pentode", "V6", 1940, 520, 0, { ref: "V6", value: "6L6GC", role: "Push-pull output tube, fixed bias.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" }, voltages: { P: "+410V", G2: "+405V" } }),
  gnd("G51", 1940, 320),
  gnd("G52", 1940, 580),
  p("resistor", "R59", 2030, 250, 0, { ref: "R59", value: "470", rating: "1W", role: "Screen-grid resistor." }),
  p("resistor", "R60", 2030, 510, 0, { ref: "R60", value: "470", rating: "1W", role: "Screen-grid resistor." }),
  nl("NB2a", 2090, 250, 0, "B+2", "+410V"),
  nl("NB2b", 2090, 510, 0, "B+2", "+410V"),
  p("xfmr", "OT", 2240, 380, 0, {
    ref: "TR3",
    value: "125A6A",
    role: "Push-pull output transformer TR3 (Fender 125A6A).",
    windings: [
      { side: "L", pins: ["P1", "CT", "P2"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Secondary" },
    ],
  }),
  nl("NB1a", 2160, 440, 180, "B+1", "+415V"),
  jn("JSP", 2340, 340),
  nl("NFB2", 2340, 230, 270, "FB"),
  nl("NSP", 2400, 340, 0, "SPKR"),
  p("jacksw", "J5", 2500, 260, 0, { ref: "J5", value: "Speaker", role: "Main speaker jack; its switch shorts the output with no plug in, as drawn." }),
  nl("NSP1", 2600, 260, 0, "SPKR"),
  gnd("G54", 2530, 310),
  gnd("G55", 2650, 220),
  p("jack", "J4", 2500, 400, 0, { ref: "J4", value: "Ext. spkr", role: "Extension speaker jack, in parallel with the main jack." }),
  nl("NSP2", 2600, 400, 0, "SPKR"),
  gnd("G56", 2530, 450),
  p("speaker", "SPK1", 2820, 260, 0, { ref: "SPK1", value: "Speaker", role: "One of the two speakers, wired in parallel on one plug." }),
  nl("NSP3", 2760, 240, 180, "SPKR"),
  gnd("G57", 2760, 280),
  p("speaker", "SPK2", 2820, 400, 0, { ref: "SPK2", value: "Speaker", role: "One of the two speakers, wired in parallel on one plug." }),
  nl("NSP4", 2760, 380, 180, "SPKR"),
  gnd("G58", 2760, 420),
  p("resistor", "R67", 2340, 280, 90, { ref: "R67", value: "820", rating: "1/2W", role: "Negative feedback resistor from the speaker output to the phase-inverter tail." }),
  jn("JSG", 2340, 420),
  gnd("G53", 2340, 470),
);
wires.push(
  w("JPu.j", "C52.1"),
  w("C52.2", "JG5.j"),
  w("JPl.j", "C53.1"),
  w("C53.2", "JG6.j"),
  w("JG5.j", "V5.G1"),
  w("JG6.j", "V6.G1"),
  w("JG5.j", "R57.1"),
  w("R57.2", "JBIAS.j"),
  w("JBIAS.j", "R58.1"),
  w("R58.2", "JG6.j"),
  w("JBIAS.j", "NBIAS1.n"),
  w("V5.K", "G51.g"),
  w("V6.K", "G52.g"),
  w("V5.G2", "R59.1"),
  w("R59.2", "NB2a.n"),
  w("V6.G2", "R60.1"),
  w("R60.2", "NB2b.n"),
  w("V5.P", "OT.P1", { via: [[1940, 200], [2190, 200]] }),
  w("V6.P", "OT.P2", { via: [[1940, 460], [2190, 460]] }),
  w("OT.CT", "NB1a.n"),
  w("OT.S1", "JSP.j", { route: "hv" }),
  w("JSP.j", "R67.2"),
  w("R67.1", "NFB2.n"),
  w("JSP.j", "NSP.n"),
  w("OT.S2", "JSG.j", { route: "hv" }),
  w("JSG.j", "G53.g"),
  w("J5.T", "NSP1.n"),
  w("J5.S", "G54.g"),
  w("J5.SW", "G55.g", { via: [[2530, 210], [2650, 210]] }),
  w("J4.T", "NSP2.n"),
  w("J4.S", "G56.g"),
  w("SPK1.+", "NSP3.n"),
  w("SPK1.-", "G57.g"),
  w("SPK2.+", "NSP4.n"),
  w("SPK2.-", "G58.g"),
);

/** Resistor / film cap / electrolytic whose ref is its id. */
const R = (id: string, x: number, y: number, rot: Rotation, value: string, role: string, rating = "1/2W") =>
  p("resistor", id, x, y, rot, { ref: id, value, rating, role });
const C = (id: string, x: number, y: number, rot: Rotation, value: string, rating: string, role: string) =>
  p("capacitor", id, x, y, rot, { ref: id, value, rating, role });
const E = (id: string, x: number, y: number, rot: Rotation, value: string, rating: string, role: string) =>
  p("ecap", id, x, y, rot, { ref: id, value, rating, role });

/* ---- Mains ---- */
parts.push(
  p("block", "AC", 1300, 900, 0, {
    ref: "AC",
    value: "2-prong plug",
    role: "Original 2-prong AC cord. Use a 3-prong cord with earth bonded to the chassis in any build.",
    blockPins: [
      { name: "L", side: "R", label: "line" },
      { name: "N", side: "R", label: "neutral" },
    ],
  }),
  jn("JL", 1470, 830),
  jn("JN0", 1470, 970),
  p("block", "REC", 1500, 900, 0, {
    ref: "REC",
    value: "AC receptacle",
    role: "Convenience outlet, wired across the line ahead of the switch.",
    blockPins: [
      { name: "a", side: "T" },
      { name: "b", side: "B" },
    ],
  }),
  jn("JLg", 1640, 830),
  jn("JNg", 1640, 970),
  p("spdt", "GSW", 1670, 900, 0, { ref: "SW3", value: "Gnd sw.", mirror: true, role: "Ground (polarity) switch: puts the .047µF cap from either side of the mains to the chassis. Omit it in a build with a grounded cord." }),
  C("C60", 1760, 900, 0, ".047µF", "600V", "Ground-switch \"death cap\": leave it out of a modern build with a grounded cord."),
  gnd("G60", 1810, 920),
  p("switch", "SW4", 1860, 830, 0, { ref: "SW4", value: "AC switch", role: "Power switch." }),
  p("fuse", "F1", 1860, 970, 0, { ref: "F1", value: "2A SLO BLO", role: "Mains fuse, 2A slow-blow." }),
);
wires.push(
  w("AC.L", "JL.j", { via: [[1400, 890], [1400, 830]] }),
  w("AC.N", "JN0.j", { via: [[1400, 910], [1400, 970]] }),
  w("JL.j", "REC.a"),
  w("JN0.j", "REC.b"),
  w("JL.j", "JLg.j"),
  w("JN0.j", "JNg.j"),
  w("JLg.j", "GSW.A"),
  w("JNg.j", "GSW.B"),
  w("GSW.C", "C60.1"),
  w("C60.2", "G60.g", { route: "hv" }),
  w("JLg.j", "SW4.1"),
  w("JNg.j", "F1.1"),
  w("SW4.2", "PT.P1", { via: [[1930, 830], [1930, 890]] }),
  w("F1.2", "PT.P2", { via: [[1930, 970], [1930, 910]] }),
);

/* ---- Power transformer, rectifier, bias supply ---- */
parts.push(
  p("xfmr", "PT", 2020, 900, 0, {
    ref: "TR1",
    value: "125P26A",
    role: "Power transformer TR1 (Fender 125P26A; 125P31A on export models): 5V rectifier winding, 325V AC each side of the grounded center tap with a bias tap, and a center-tapped 6.3V heater winding.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["F1", "F2"], label: "5V" },
      { side: "R", pins: ["HV1", "BT", "HVCT", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "HCT", "H2"], label: "6.3V" },
    ],
  }),
  gnd("G61", 2250, 960),
  p("rectifier", "V7", 2370, 870, 180, { ref: "V7", value: "GZ34", role: "Full-wave rectifier; B+ is taken from the filament.", pinNums: { P1: "4", P2: "6", F1: "8", F2: "2" } }),
  gnd("G62", 2100, 1030),
  p("lamp", "PL1", 2160, 980, 90, { ref: "PL1", value: "Pilot light", role: "Pilot light on the 6.3V heater winding." }),
  R("R65", 2340, 1120, 0, "470", "Bias supply series resistor from the PT bias tap.", "1W"),
  p("diode", "D1", 2420, 1120, 180, { ref: "D1", value: "Diode", role: "Bias rectifier for the negative supply (+ end toward the bias tap)." }),
  jn("JBR2", 2470, 1120),
  nl("NBR2", 2470, 1080, 270, "BIASRAW", "-55V"),
  jn("JBR", 2520, 1120),
  E("C66", 2520, 1170, 270, "25µF", "50V", "Bias filter cap (+ end to ground)."),
  gnd("G68", 2520, 1220),
  p("pot", "VR60", 2620, 1120, 0, { ref: "VR60", value: "10K-L", role: "Bias adjust (chassis trim pot): its wiper sets the 6L6GC grid bias." }),
  nl("NBIAS2", 2620, 1080, 270, "BIAS", "-45V"),
  R("R66", 2720, 1120, 0, "22K", "From the bias pot to ground."),
  gnd("G69", 2770, 1140),
);
wires.push(
  w("PT.F1", "JR.j"),
  w("PT.F2", "V7.F2"),
  w("V7.F1", "JR.j"),
  w("PT.HV1", "V7.P2", { via: [[2330, 860], [2330, 930], [2350, 930]] }),
  w("PT.HV2", "V7.P1", { via: [[2310, 920], [2310, 950], [2390, 950]] }),
  w("PT.HVCT", "G61.g", { route: "hv" }),
  w("PT.BT", "R65.1", { via: [[2280, 880], [2280, 1120]] }),
  w("PT.H1", "PL1.1"),
  w("PT.HCT", "G62.g", { route: "hv" }),
  w("PT.H2", "PL1.2", { via: [[2120, 990], [2120, 1010]] }),
  w("R65.2", "D1.k"),
  w("D1.a", "JBR2.j"),
  w("JBR2.j", "NBR2.n"),
  w("JBR2.j", "JBR.j"),
  w("JBR.j", "C66.-"),
  w("C66.+", "G68.g"),
  w("JBR.j", "VR60.cw"),
  w("VR60.w", "NBIAS2.n"),
  w("VR60.ccw", "R66.1"),
  w("R66.2", "G69.g", { route: "hv" }),
);

/* ---- Standby and filter string ---- */
parts.push(
  jn("JR", 2380, 810),
  jn("JR1", 2480, 810),
  E("C61", 2480, 860, 90, "16µF", "450V", "Reservoir cap, one of two in parallel ahead of the standby switch."),
  gnd("G63", 2480, 910),
  jn("JR2", 2580, 810),
  E("C62", 2580, 860, 90, "16µF", "450V", "Reservoir cap, the second of the pair."),
  gnd("G64", 2580, 910),
  p("switch", "SW5", 2670, 810, 0, { ref: "SW5", value: "Standby", role: "Standby switch in the B+ line." }),
  jn("JB1", 2740, 810),
  nl("NB1b", 2740, 780, 270, "B+1", "+415V"),
  p("choke", "L1", 2810, 810, 0, { ref: "TR2", value: "125C3A", role: "Filter choke TR2 (Fender 125C3A) feeding the screens." }),
  jn("JB2", 2880, 810),
  nl("NB2f", 2880, 780, 270, "B+2", "+410V"),
  E("C63", 2880, 860, 90, "16µF", "450V", "B+2 filter cap (screens and vibrato)."),
  gnd("G65", 2880, 910),
  R("R63", 2960, 810, 0, "10K", "Dropping resistor to B+3 (phase inverter)."),
  jn("JB3", 3040, 810),
  nl("NB3c", 3040, 780, 270, "B+3", "+340V"),
  E("C64", 3040, 860, 90, "16µF", "450V", "B+3 filter cap."),
  gnd("G66", 3040, 910),
  R("R64", 3120, 810, 0, "10K", "Dropping resistor to B+4 (preamps)."),
  jn("JB4", 3200, 810),
  nl("NB4", 3200, 780, 270, "B+4", "+300V"),
  E("C65", 3200, 860, 90, "16µF", "450V", "B+4 filter cap."),
  gnd("G67", 3200, 910),
);
wires.push(
  w("JR.j", "JR1.j"),
  w("JR1.j", "C61.+"),
  w("C61.-", "G63.g"),
  w("JR1.j", "JR2.j"),
  w("JR2.j", "C62.+"),
  w("C62.-", "G64.g"),
  w("JR2.j", "SW5.1"),
  w("SW5.2", "JB1.j"),
  w("JB1.j", "NB1b.n"),
  w("JB1.j", "L1.1"),
  w("L1.2", "JB2.j"),
  w("JB2.j", "NB2f.n"),
  w("JB2.j", "C63.+"),
  w("C63.-", "G65.g"),
  w("JB2.j", "R63.1"),
  w("R63.2", "JB3.j"),
  w("JB3.j", "NB3c.n"),
  w("JB3.j", "C64.+"),
  w("C64.-", "G66.g"),
  w("JB3.j", "R64.1"),
  w("R64.2", "JB4.j"),
  w("JB4.j", "NB4.n"),
  w("JB4.j", "C65.+"),
  w("C65.-", "G67.g"),
);

const schematic: Schematic = {
  title: "Fender Tremolux AA763",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 40, y: 40, width: 900, text: "Fender notes: voltages read to ground with an electronic voltmeter, ±20%. All resistors 1/2W 10% unless specified. All capacitors at least 400V unless specified. Tube pin numbers are not printed on the schematic: they come from the layout page." },
    { id: "a2", x: 1300, y: 1300, width: 700, text: "6.3V heater winding: center tap grounded, both ends to all heaters and the pilot light (preamp tubes pins 4+5 and 9; 6L6GC pins 2 and 7). The GZ34 heats from its own 5V winding. On export models: TR1 125P31A. TR2 choke 125C3A, TR3 output 125A6A." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-tremolux-aa763",
  name: "Tremolux AA763",
  maker: "Fender",
  family: "Tremolux",
  code: "AA763",
  era: "Blackface",
  summary:
    "The first blackface Tremolux circuit: Normal and Vibrato channels with treble, bass, volume and bright switch, an opto (neon/LDR) vibrato, a 12AT7 long-tailed-pair phase inverter and two fixed-bias 6L6GCs at a modest 410V. GZ34 rectifier, choke-fed screens, adjustable bias, standby switch.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender's Tremolux-Amp AA763 schematic (page 1, marked I-FC), cross-checked against the layout page (page 2), which is not transcribed yet, so this entry has no layout; the tube pin numbers come from it. Readings to check: the preamp cathode voltages, which could be +1.5V or +1.6V on the vibrato channel (the layout prints +1.5V, used here); the smudged first plate voltage of the vibrato channel (+200V); the HV winding voltage, overprinted on the schematic and read as 325V AC with the layout's help. The ground-switch cap is .047-600V on the schematic but .05-600 on the layout. Unlike the AB763, this drawing has a 27K tail resistor, two 100K phase-inverter plate loads, a 56K lamp-driver cathode resistor, no 6L6GC grid stoppers, and the lamp driver's grid tied to the oscillator's grid. The 2.2M from the vibrato network goes to the negative bias supply ahead of the bias pot. The wattages of the two 10K supply resistors and the bias rectifier's type are not printed.",
  sources: [
    { file: "Amps1/Fender/Tremolux/AA763 BF1.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] },
    { file: "Amps1/Fender/Tremolux/AA763 BF1.pdf", pages: "2", contains: ["layout", "voltages"] },
  ],
  specs: {
    power: "≈ 35W",
    preamp: "2 × 7025, 1 × 12AX7 (vibrato), 1 × 12AT7 (phase inverter)",
    powerTubes: "2 × 6L6GC (push-pull, fixed bias)",
    rectifier: "GZ34",
    bias: "fixed",
    controls: "Per channel: Volume, Treble, Bass, Bright switch; Vibrato: Speed, Intensity",
    speaker: "Two speakers in parallel plus an extension speaker jack; impedance not printed",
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
    standby: true,
    tremolo: "opto",
    deathCap: true,
    extraSteps: [
      {
        title: "Bias supply first",
        body: "Wire and test the bias supply (bias tap → 470Ω → diode → 25µF, 10K-L bias pot and 22K) before fitting the 6L6s: confirm about -45V at both 6L6 grids. The same negative supply feeds the vibrato network through the 2.2M.",
      },
      {
        title: "Opto vibrato",
        body: "V3b drives the neon lamp of the optocoupler; the LDR goes from the intensity pot's wiper to ground. The intensity pot's top sits on the vibrato channel's output coupling cap, ahead of its 220K mixing resistor, so only that channel gets the vibrato.",
      },
    ],
    finalNotes: "Ground switch and .047µF cap: omit both with a 3-prong cord.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 2,
    adjust: "pot",
    typicalGridBias: "-45V",
    typicalPlate: "+410V",
  }),
  mods: [
    { title: "Grounded cord, no ground switch", body: "Fit a 3-prong cord, bond earth to the chassis, and remove the ground switch and its .047µF cap (C60). This is a safety upgrade, not a tone mod: do it on every build.", patch: { removeParts: ["GSW", "C60", "G60"] } },
    {
      title: "Grid stoppers from the AB763",
      body: "The AB763 drawing adds a 1500Ω resistor in series with each 6L6GC grid, which the AA763 lacks. They help keep the output stage stable. Solder them right at the sockets.",
      patch: {
        removeWires: [{ a: "JG5.j", b: "V5.G1" }, { a: "JG6.j", b: "V6.G1" }],
        addParts: [
          { id: "mod-R1", kind: "resistor", x: 1840, y: 260, rot: 0, ref: "R68", value: "1500", rating: "1/2W", role: "Upper 6L6GC grid stopper." },
          { id: "mod-R2", kind: "resistor", x: 1840, y: 520, rot: 0, ref: "R69", value: "1500", rating: "1/2W", role: "Lower 6L6GC grid stopper." },
        ],
        addWires: [
          { id: "mod-w1", a: "JG5.j", b: "mod-R1.1" },
          { id: "mod-w2", a: "mod-R1.2", b: "V5.G1" },
          { id: "mod-w3", a: "JG6.j", b: "mod-R2.1" },
          { id: "mod-w4", a: "mod-R2.2", b: "V6.G1" },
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
      { item: "Switched input jacks", qty: 4 },
      { item: "Bright switches (SPST)", qty: 2 },
      { item: "Vibrato optocoupler (neon lamp + LDR)", qty: 1 },
      { item: "Standby switch (SPST)", qty: 1 },
      { item: "Speaker and extension speaker jacks", qty: 2 },
    ],
  }),
  schematic,
};

export default entry;
