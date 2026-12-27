/**
 * Fender 30: transcribed from Fender drawing 017452, "30 Watts Dual Channel, Domestic, Export and
 * Japan" (Amps1/Fender/Misc/30.pdf, one page), voltages as printed.
 *
 * Tube, transistor and optocoupler letters are Fender's; the other reference designators are ours.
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

const VB1 = "+415V";
const VB2 = "+413V";
const VB3 = "+385V";
const VB4 = "+325V";
const VB5 = "+323V";

/* ---- Input jacks of both channels ---- */
const inputs: [string, string, number, number][] = [
  ["n", "Normal", 220, 1],
  ["r", "Reverb", 780, 11],
];
inputs.forEach(([c, name, y, n]) => {
  add(
    p("jacksw", `${c}J2`, 70, y, 0, { ref: `${name} 2`, value: "Input 2", role: `${name} channel input 2. With nothing plugged in, its switch contact joins it to input 1's tip.` }),
    p("jacksw", `${c}J1`, 70, y + 100, 0, { ref: `${name} 1`, value: "Input 1", role: `${name} channel input 1. Its switch contact grounds the input when nothing is plugged in.` }),
    gnd(`${c}G1`, 100, y + 40),
    gnd(`${c}G2`, 100, y + 140),
    gnd(`${c}G3`, 115, y + 230),
    jn(`${c}JT`, 130, y + 100),
    R(`R${n}`, 200, y, 0, "68K", "Input 2 mixing resistor."),
    R(`R${n + 1}`, 200, y + 100, 0, "68K", "Input 1 mixing resistor."),
    R(`R${n + 2}`, 130, y + 160, 90, "1M", "Input grid-leak."),
    gnd(`${c}G4`, 130, y + 210),
    jn(`${c}JG`, 260, y + 50),
  );
  wire(`${c}J2.T`, `R${n}.1`);
  wire(`${c}J2.S`, `${c}G1.g`);
  wire(`${c}J2.SW`, `${c}JT.j`);
  wire(`${c}J1.T`, `${c}JT.j`);
  wire(`${c}J1.S`, `${c}G2.g`);
  wire(`${c}J1.SW`, `${c}G3.g`, via([115, y + 80]));
  wire(`${c}JT.j`, `R${n + 1}.1`);
  wire(`${c}JT.j`, `R${n + 2}.1`);
  wire(`R${n + 2}.2`, `${c}G4.g`);
  wire(`R${n}.2`, `${c}JG.j`);
  wire(`R${n + 1}.2`, `${c}JG.j`);
});

/* ---- Channel switch (signal pole), first stages, tone stacks and second stages ---- */
add(
  p("spdt", "SW1a", 330, 280, 0, { ref: "SW1a", value: "Ch. sw.", panel: "", mirror: true, role: "Signal pole of the DPDT channel switch (Fender 017079). As drawn, V1A's grid is joined to the Reverb channel's input, so one input feeds both channels and the pedal or the logic picks which is heard. In the other position each channel has its own input jacks." }),
  jn("JGR", 290, 830),
);
wire("nJG.j", "SW1a.A");
wire("rJG.j", "JGR.j");
wire("JGR.j", "SW1a.B", vh);

const stages: [string, string, number, number, string, string][] = [
  ["1", "Normal", 210, 4, "B+4", VB4],
  ["2", "Reverb", 760, 14, "B+5", VB5],
];
stages.forEach(([t, name, y, n, rail, volts]) => {
  const c = `s${t}`;
  const k = n + 2;
  add(
    T(`V${t}a`, 490, y + 70, "7025", `${name} channel first gain stage.`, "1,2,3", { P: "+210V", K: "+1.5V" }),
    jn(`${c}K`, 490, y + 130),
    R(`R${n}`, 490, y + 180, 90, "1500", "First-stage cathode resistor."),
    gnd(`${c}G1`, 490, y + 230),
    E(`C${n}`, 410, y + 180, 90, "25µF", "25V", "First-stage cathode bypass."),
    gnd(`${c}G2`, 410, y + 230),
    R(`R${n + 1}`, 490, y - 40, 90, "100K", "First-stage plate load.", "1W"),
    nl(`${c}B1`, 490, y - 100, 270, rail, volts),
    jn(`${c}P`, 560, y + 30),
    C(`C${n + 1}`, 630, y + 30, 0, "250pF", "", "Treble cap."),
    POT(`VR${t}1`, 690, y + 90, "250K-J", "Treble", `Treble control (Fender ${t === "1" ? "021857" : "013404, with the pull switch SW4"}).`),
    R(`R${k}`, 560, y + 90, 90, "100K", "Tone-stack slope resistor."),
    jn(`${c}X`, 560, y + 150),
    C(`C${n + 2}`, 630, y + 150, 0, ".1µF", "", "Bass cap."),
    jn(`${c}T`, 690, y + 150),
    POT(`VR${t}2`, 690, y + 210, "250K-J", "Bass", `Bass control (Fender ${t === "1" ? "021857" : "013404, with the pull switch SW3"}); its wiper is tied to its lower end.`),
    jn(`${c}M`, 690, y + 270),
    C(`C${n + 3}`, 630, y + 270, 0, ".047µF", "", "Mid cap."),
    T(`V${t}b`, 1140, y + 120, "7025", `${name} channel second gain stage.`, "6,7,8", { P: "+210V", K: "+1.5V" }),
    jn(`${c}Kb`, 1140, y + 180),
    R(`R${n + 3}`, 1140, y + 230, 90, "1500", "Second-stage cathode resistor."),
    gnd(`${c}G3`, 1140, y + 280),
    E(`C${n + 4}`, 1220, y + 230, 90, "25µF", "25V", "Second-stage cathode bypass."),
    gnd(`${c}G4`, 1220, y + 280),
    R(`R${n + 4}`, 1140, y + 10, 90, "100K", "Second-stage plate load.", "1W"),
    nl(`${c}B2`, 1140, y - 50, 270, "B+4", VB4),
    C(`C${n + 5}`, 1220, y + 80, 0, t === "1" ? ".047µF" : ".022µF", "", "Channel output coupling cap."),
  );
  wire(`V${t}a.K`, `${c}K.j`);
  wire(`${c}K.j`, `R${n}.1`);
  wire(`R${n}.2`, `${c}G1.g`);
  wire(`${c}K.j`, `C${n}.+`, hv);
  wire(`C${n}.-`, `${c}G2.g`);
  wire(`V${t}a.P`, `R${n + 1}.2`);
  wire(`R${n + 1}.1`, `${c}B1.n`);
  wire(`V${t}a.P`, `${c}P.j`);
  wire(`${c}P.j`, `C${n + 1}.1`);
  wire(`C${n + 1}.2`, `VR${t}1.cw`, hv);
  wire(`${c}P.j`, `R${k}.1`);
  wire(`R${k}.2`, `${c}X.j`);
  wire(`${c}X.j`, `C${n + 2}.1`);
  wire(`C${n + 2}.2`, `${c}T.j`);
  wire(`VR${t}1.ccw`, `${c}T.j`);
  wire(`${c}T.j`, `VR${t}2.cw`);
  wire(`VR${t}2.ccw`, `${c}M.j`);
  wire(`VR${t}2.w`, `${c}M.j`, via([720, y + 210], [720, y + 270]));
  wire(`${c}X.j`, `C${n + 3}.1`, vh);
  wire(`C${n + 3}.2`, `${c}M.j`);
  wire(`V${t}b.K`, `${c}Kb.j`);
  wire(`${c}Kb.j`, `R${n + 3}.1`);
  wire(`R${n + 3}.2`, `${c}G3.g`);
  wire(`${c}Kb.j`, `C${n + 4}.+`, hv);
  wire(`C${n + 4}.-`, `${c}G4.g`);
  wire(`V${t}b.P`, `R${n + 4}.2`);
  wire(`R${n + 4}.1`, `${c}B2.n`);
  wire(`V${t}b.P`, `C${n + 5}.1`);
});
wire("SW1a.C", "V1a.G");
wire("JGR.j", "V2a.G");

/* ---- Normal channel: fixed mid resistor, volume and bright switch ---- */
add(
  R("R20", 690, 530, 90, "6800", "Fixed mid resistor of the tone stack."),
  gnd("G20", 690, 580),
  jn("JV1", 800, 300),
  POT("VR3", 800, 330, "999K-HD", "Volume", "Normal channel volume control (Fender 014038)."),
  gnd("G21", 800, 380),
  C("C20", 860, 230, 0, "120pF", "", "Bright cap, switched in across the volume control."),
  jn("JBR", 920, 230),
  R("R21", 980, 170, 0, "10M", "Keeps the bright cap discharged, so the switch does not pop."),
  gnd("G22", 1030, 190),
  p("switch", "SW2", 1000, 230, 0, { ref: "SW2", value: "Bright", role: "Bright switch." }),
  jn("JGV", 1050, 330),
);
wire("s1M.j", "R20.1");
wire("R20.2", "G20.g");
wire("VR11.w", "JV1.j");
wire("JV1.j", "VR3.cw");
wire("VR3.ccw", "G21.g");
wire("JV1.j", "C20.1", vh);
wire("C20.2", "JBR.j");
wire("JBR.j", "R21.1", vh);
wire("R21.2", "G22.g", hv);
wire("JBR.j", "SW2.1");
wire("SW2.2", "JGV.j", hv);
wire("VR3.w", "JGV.j");
wire("JGV.j", "V1b.G");

/* ---- Reverb channel: bass pull switch, mid control with boost, preamp gain ---- */
add(
  C("C21", 630, 730, 0, "1500pF", "", "Bypasses the tone stack when the bass control's switch is closed."),
  jn("JBP1", 690, 730),
  p("switch", "SW3", 740, 730, 0, { ref: "SW3", value: "Pull (Bass)", panel: "", role: "Switch on the bass control: closed, it feeds the first stage's output straight to the gain control through 1500pF." }),
  jn("JBP2", 800, 730),
  R("R22", 740, 670, 0, "4.7M", "Across the bass pull switch, so it does not pop."),
  jn("JV2", 800, 850),
  POT("VR4", 800, 880, "999K-HD", "Preamp Gain", "Reverb channel preamp gain control (Fender 017449), with the two-pole pull switch S1."),
  gnd("G23", 800, 930),
  POT("VR5", 690, 1080, "10K", "Middle", "Middle control (Fender 017324), wired as a variable resistor, with the mid boost switch."),
  jn("JMB", 690, 1140),
  C("C22", 690, 1190, 90, ".0047µF", "", "Below the middle control: with the boost switch open it lifts the tone stack off ground at mid and low frequencies."),
  gnd("G24", 690, 1240),
  jn("JMB2", 610, 1140),
  R("R23", 610, 1190, 90, "100K", "Across the mid boost cap."),
  gnd("G25", 610, 1240),
  p("switch", "SW5", 530, 1190, 90, { ref: "SW5", value: "Mid Boost", role: "Mid boost switch on the middle control: closed, it grounds the bottom of the tone stack; open, the mids are boosted." }),
  gnd("G26", 530, 1240),
);
wire("s2P.j", "C21.1", vh);
wire("C21.2", "JBP1.j");
wire("JBP1.j", "SW3.1");
wire("SW3.2", "JBP2.j");
wire("JBP1.j", "R22.1", vh);
wire("R22.2", "JBP2.j", hv);
wire("JBP2.j", "JV2.j");
wire("VR21.w", "JV2.j");
wire("JV2.j", "VR4.cw");
wire("VR4.ccw", "G23.g");
wire("VR4.w", "V2b.G");
wire("s2M.j", "VR5.cw");
wire("VR5.w", "s2M.j", via([730, 1080], [730, 1030]));
wire("VR5.ccw", "JMB.j");
wire("JMB.j", "C22.1");
wire("C22.2", "G24.g");
wire("JMB.j", "JMB2.j");
wire("JMB2.j", "R23.1");
wire("R23.2", "G25.g");
wire("JMB2.j", "SW5.1", hv);
wire("SW5.2", "G26.g");

/* ---- Between V2B and V5: the pull-switch network ---- */
add(
  jn("X0", 1310, 840),
  C("C30", 1430, 780, 0, "10pF", "", "Across the 3.3M: keeps the highs."),
  R("R30", 1430, 840, 0, "3.3M", "Main path of the reverb channel into the mixer grid."),
  jn("G0", 1580, 840),
  jn("X1", 1310, 910),
  p("switch", "S1A", 1370, 910, 0, { ref: "S1A", value: "Pull (Gain)", panel: "", role: "First pole of pull switch S1 on the preamp gain control: closed, it puts 820K across the 3.3M for more level." }),
  R("R31", 1470, 910, 0, "820K", "Extra path into the mixer grid, switched in by S1A."),
  jn("G1", 1580, 910),
  jn("X2", 1310, 980),
  C("C31", 1370, 980, 0, "560pF", "", "High-frequency path into the mixer grid."),
  jn("Y0", 1430, 980),
  jn("Y1", 1460, 980),
  p("switch", "SW4", 1510, 980, 0, { ref: "SW4", value: "Pull (Treble)", panel: "", role: "Pull switch on the treble control: closed, it joins the 560pF straight to the mixer grid." }),
  jn("G2", 1580, 980),
  R("R32", 1510, 1040, 0, "4.7M", "Across the treble pull switch, so it does not pop."),
  jn("G3", 1580, 1040),
  C("C32", 1430, 1080, 90, "250pF", "", "Added across the 560pF by S1B."),
  jn("Z0", 1430, 1140),
  jn("X3", 1310, 1140),
  p("switch", "S1B", 1370, 1140, 0, { ref: "S1B", value: "Pull (Gain)", panel: "", role: "Second pole of pull switch S1: closed, it puts the 250pF in parallel with the 560pF." }),
  jn("X4", 1310, 1210),
  R("R33", 1370, 1210, 0, "4.7M", "Across S1B, so it does not pop."),
);
wire("C19.2", "X0.j");
wire("X0.j", "R30.1");
wire("X0.j", "C30.1", vh);
wire("C30.2", "G0.j", hv);
wire("R30.2", "G0.j");
wire("X0.j", "X1.j");
wire("X1.j", "S1A.1");
wire("S1A.2", "R31.1");
wire("R31.2", "G1.j");
wire("X1.j", "X2.j");
wire("X2.j", "C31.1");
wire("C31.2", "Y0.j");
wire("Y0.j", "Y1.j");
wire("Y1.j", "SW4.1");
wire("SW4.2", "G2.j");
wire("Y1.j", "R32.1", vh);
wire("R32.2", "G3.j");
wire("Y0.j", "C32.1");
wire("C32.2", "Z0.j");
wire("X2.j", "X3.j");
wire("X3.j", "S1B.1");
wire("S1B.2", "Z0.j");
wire("X3.j", "X4.j");
wire("X4.j", "R33.1");
wire("R33.2", "Z0.j", hv);
chain("G0.j", "G1.j", "G2.j", "G3.j");

/* ---- Mixer stage (V5), LDR A and reverb channel volume ---- */
add(
  jn("G4", 1580, 1160),
  block("LDRA", 1680, 1160, "LDR A", "Fender 016752", "Light-dependent resistor of optocoupler A: lit when the Normal channel is selected, it grounds the mixer grid and mutes the Reverb channel. Its LED is drawn with the switching logic.", [["1", "L"], ["2", "R"]]),
  gnd("G30", 1750, 1180),
  jn("G5", 1580, 1240),
  R("R34", 1650, 1240, 0, "470K", "Mixer grid resistor."),
  gnd("G31", 1700, 1260),
  T("V5", 1720, 840, "7025", "Mixer stage: dry reverb channel plus the reverb signal. Its cathode shares node E with the recovery stage V4.", "1,2,3", { P: "+210V", K: "+1.7V" }),
  nl("NE1", 1720, 910, 90, "E"),
  jn("JP5", 1720, 780),
  R("R35", 1720, 710, 90, "100K", "Mixer plate load.", "1W"),
  nl("NB4a", 1720, 650, 270, "B+4", VB4),
  C("C33", 1790, 780, 0, ".1µF", "", "Mixer output cap."),
  POT("VR6", 1870, 840, "999K", "Volume", "Reverb channel volume control (Fender 014038)."),
  gnd("G32", 1870, 890),
  R("R36", 1960, 840, 0, "220K", "Reverb channel mixing resistor."),
  block("LDRC", 2080, 840, "LDR C", "Fender 016752", "Light-dependent resistor of optocoupler C, in series with the Reverb channel: lit (low resistance) when that channel is selected.", [["1", "L"], ["2", "R"]]),
  R("R37", 1340, 290, 0, "220K", "Normal channel mixing resistor."),
  block("LDRB", 2080, 290, "LDR B", "Fender 016752", "Light-dependent resistor of optocoupler B, in series with the Normal channel: lit (low resistance) when that channel is selected.", [["1", "L"], ["2", "R"]]),
  jn("JMIX", 2200, 440),
);
wire("G3.j", "G4.j");
wire("G4.j", "LDRA.1");
wire("LDRA.2", "G30.g", hv);
wire("G4.j", "G5.j");
wire("G5.j", "R34.1");
wire("R34.2", "G31.g", hv);
wire("G0.j", "V5.G");
wire("V5.K", "NE1.n");
wire("V5.P", "JP5.j");
wire("JP5.j", "R35.2");
wire("R35.1", "NB4a.n");
wire("JP5.j", "C33.1");
wire("C33.2", "VR6.cw", hv);
wire("VR6.ccw", "G32.g");
wire("VR6.w", "R36.1");
wire("R36.2", "LDRC.1");
wire("LDRC.2", "JMIX.j", hv);
wire("C9.2", "R37.1");
wire("R37.2", "LDRB.1");
wire("LDRB.2", "JMIX.j", hv);

/* ---- Reverb: driver (V3), tank, recovery (V4), Reverb control and pedal jack ---- */
add(
  C("C40", 160, 1480, 0, "500pF", "", "Feeds the reverb channel's signal to the reverb driver."),
  jn("JD1", 210, 1480),
  jn("JD2", 210, 1630),
  R("R40", 210, 1700, 90, "1M", "Reverb driver grid resistor."),
  gnd("G40", 210, 1750),
  T("V3a", 320, 1480, "12AT7", "Reverb driver, first half (both halves in parallel).", "1,2,3", { P: "+315V", K: "+4.8V" }),
  T("V3b", 320, 1630, "12AT7", "Reverb driver, second half, in parallel with V3a.", "6,7,8", { P: "+315V", K: "+4.8V" }),
  jn("JKD", 320, 1700),
  jn("JKD2", 410, 1700),
  R("R41", 320, 1760, 90, "680", "Reverb driver cathode resistor."),
  gnd("G41", 320, 1810),
  jn("JPD", 440, 1420),
  jn("JPD2", 480, 1420),
  C("C41", 480, 1600, 90, "560pF", "3KV", "From the reverb driver's plates to its cathodes: rolls off the extreme highs."),
  p("xfmr", "TR4", 640, 1430, 0, {
    ref: "TR4",
    value: "022921",
    role: "Reverb driver transformer (Fender 022921): primary BLUE to the 12AT7 plates, RED through 10K to the +413V supply; secondary GRN to the reverb unit input, BLK grounded.",
    windings: [
      { side: "L", pins: ["P", "B"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Sec." },
    ],
  }),
  R("R42", 560, 1510, 90, "10K", "Dropping resistor from B+2 to the reverb driver.", "2W"),
  nl("NB2a", 560, 1570, 90, "B+2", VB2),
  gnd("G42", 720, 1480),
  block("TANK", 850, 1430, "TANK", "Reverb unit", "Spring reverb tank (dashed on the drawing), connected through two phono jacks (Fender 021824) with the cable shields grounded.", [["in", "L", "input"], ["out", "R", "output"]]),
  jn("JR1", 960, 1430),
  R("R43", 960, 1500, 90, "220K", "Recovery grid resistor."),
  gnd("G43", 960, 1550),
  jn("JR2", 1050, 1430),
  C("C42", 1050, 1500, 90, "2000pF", "", "Across the recovery grid resistor."),
  gnd("G44", 1050, 1550),
  T("V4", 1200, 1430, "7025", "Reverb recovery stage.", "6,7,8", { P: "+225V", K: "+1.7V" }),
  jn("JKE", 1200, 1500),
  nl("NE2", 1160, 1500, 180, "E"),
  R("R44", 1200, 1560, 90, "820", "Cathode resistor shared by the recovery and mixer stages (node E)."),
  gnd("G45", 1200, 1610),
  E("C43", 1280, 1560, 90, "25µF", "25V", "Bypass for the shared cathode resistor."),
  gnd("G46", 1280, 1610),
  jn("JPR", 1200, 1370),
  R("R45", 1200, 1330, 90, "100K", "Recovery stage plate load.", "1W"),
  nl("NB4b", 1160, 1290, 180, "B+4", VB4),
  C("C44", 1300, 1370, 0, ".003µF", "", "Recovery output cap to the Reverb control."),
  POT("VR7", 1390, 1440, "100K-L", "Reverb", "Reverb control (Fender 021873)."),
  gnd("G47", 1390, 1490),
  jn("JRW", 1440, 1440),
  R("R46", 1510, 1440, 0, "470K", "Reverb mixing resistor into the mixer grid."),
  block("J6", 1560, 1550, "J6", "Reverb pedal", "Reverb pedal jack (Fender 013171), a stereo jack. The tip is the Reverb control's wiper: the pedal grounds it to kill the reverb. The ring carries +9.5V through 680Ω, for a light in the pedal; with nothing plugged in the jack's contact grounds the ring.", [["T", "L", "tip"], ["R", "R", "ring"], ["SW", "B", "sw"], ["S", "B", "slv"]]),
  jn("JJ6", 1570, 1610),
  gnd("G48", 1570, 1630),
  R("R47", 1680, 1550, 0, "680", "Feeds +9.5V to the reverb pedal jack's ring."),
  nl("N95a", 1730, 1550, 0, "+9.5V"),
);
wire("X4.j", "C40.1", via([1310, 1270], [110, 1270], [110, 1480]));
wire("C40.2", "JD1.j");
wire("JD1.j", "V3a.G");
wire("JD1.j", "JD2.j");
wire("JD2.j", "V3b.G");
wire("JD2.j", "R40.1");
wire("R40.2", "G40.g");
wire("V3a.P", "JPD.j", vh);
wire("V3b.P", "JPD.j", via([320, 1570], [440, 1570]));
wire("JPD.j", "JPD2.j");
wire("JPD2.j", "TR4.P");
wire("JPD2.j", "C41.1");
wire("C41.2", "JKD2.j", vh);
wire("V3a.K", "JKD2.j", via([320, 1545], [410, 1545]));
wire("V3b.K", "JKD.j");
wire("JKD.j", "JKD2.j");
wire("JKD.j", "R41.1");
wire("R41.2", "G41.g");
wire("TR4.B", "R42.1", hv);
wire("R42.2", "NB2a.n");
wire("TR4.S2", "G42.g", hv);
wire("TR4.S1", "TANK.in", via([760, 1420], [760, 1430]));
wire("TANK.out", "JR1.j");
wire("JR1.j", "JR2.j");
wire("JR2.j", "V4.G");
wire("JR1.j", "R43.1");
wire("R43.2", "G43.g");
wire("JR2.j", "C42.1");
wire("C42.2", "G44.g");
wire("V4.K", "JKE.j");
wire("JKE.j", "NE2.n");
wire("JKE.j", "R44.1");
wire("R44.2", "G45.g");
wire("JKE.j", "C43.+", hv);
wire("C43.-", "G46.g");
wire("V4.P", "JPR.j");
wire("JPR.j", "R45.2");
wire("R45.1", "NB4b.n", vh);
wire("JPR.j", "C44.1");
wire("C44.2", "VR7.cw", hv);
wire("VR7.ccw", "G47.g");
wire("VR7.w", "JRW.j");
wire("JRW.j", "R46.1");
wire("R46.2", "G5.j", hv);
wire("JRW.j", "J6.T", vh);
wire("J6.SW", "JJ6.j", vh);
wire("J6.S", "JJ6.j");
wire("JJ6.j", "G48.g");
wire("J6.R", "R47.1");
wire("R47.2", "N95a.n");

/* ---- Phase inverter (12AT7, V6) ---- */
add(
  C("C50", 2320, 440, 0, "1000pF", "", "Coupling cap into the phase inverter."),
  jn("JGu", 2400, 440),
  R("R50", 2400, 520, 90, "1M", "Phase-inverter grid resistor."),
  jn("JT", 2400, 580),
  R("R51", 2400, 640, 90, "1M", "Phase-inverter grid resistor."),
  jn("JGl", 2400, 700),
  T("V6a", 2480, 440, "12AT7", "Long-tailed-pair phase inverter, driven half.", "1,2,3", { P: "+228V", K: "+85V" }),
  T("V6b", 2480, 700, "12AT7", "Long-tailed-pair phase inverter, other half.", "6,7,8", { P: "+213V", K: "+85V" }),
  R("R52", 2490, 580, 0, "680", "Phase-inverter cathode resistor (sets the grid bias)."),
  jn("JC", 2560, 580),
  R("R53", 2330, 580, 0, "22K", "Phase-inverter tail resistor."),
  jn("JF", 2270, 580),
  C("C51", 2330, 700, 0, ".1µF", "200V", "Ties the lower grid to the feedback node for AC."),
  jn("JF2", 2270, 700),
  R("R54", 2270, 760, 90, "100", "Bottom of the tail; the negative feedback is injected across it."),
  gnd("G50", 2270, 810),
  R("R55", 2620, 460, 90, "82K", "Phase-inverter plate load, driven half."),
  jn("JPu", 2620, 400),
  jn("JB3p", 2620, 530),
  nl("NB3a", 2650, 530, 0, "B+3", VB3),
  R("R56", 2620, 600, 90, "100K", "Phase-inverter plate load, other half."),
  jn("JPl", 2620, 660),
  R("R57", 3000, 200, 0, "820", "Negative-feedback resistor, from the output transformer's GRN/YEL tap to the phase inverter's tail."),
);
wire("JMIX.j", "C50.1");
wire("C50.2", "JGu.j");
wire("JGu.j", "V6a.G");
wire("JGu.j", "R50.1");
wire("R50.2", "JT.j");
wire("JT.j", "R51.1");
wire("R51.2", "JGl.j");
wire("JGl.j", "V6b.G");
wire("JT.j", "R52.1");
wire("R52.2", "JC.j");
wire("V6a.K", "JC.j", via([2480, 500], [2560, 500]));
wire("V6b.K", "JC.j", via([2480, 760], [2560, 760]));
wire("JT.j", "R53.2");
wire("R53.1", "JF.j");
wire("JGl.j", "C51.2");
wire("C51.1", "JF2.j");
wire("JF.j", "JF2.j");
wire("JF2.j", "R54.1");
wire("R54.2", "G50.g");
wire("JF.j", "R57.1", vh);
wire("V6a.P", "JPu.j");
wire("JPu.j", "R55.1");
wire("R55.2", "JB3p.j");
wire("JB3p.j", "NB3a.n");
wire("JB3p.j", "R56.1");
wire("R56.2", "JPl.j");
wire("V6b.P", "JPl.j");

/* ---- Output stage (2 x 6L6GC, V7 and V8) ---- */
add(
  C("C52", 2720, 400, 0, ".1µF", "", "Coupling cap to V7."),
  jn("JG7", 2800, 400),
  R("R58", 2870, 400, 0, "1500", "Grid stopper, V7."),
  jn("JU7", 2940, 400),
  C("C54", 2940, 470, 90, "2000pF", "", "From V7's grid to ground, against oscillation."),
  R("R59", 2800, 470, 90, "220K", "V7 grid resistor, to the bias supply."),
  C("C53", 2720, 660, 0, ".1µF", "", "Coupling cap to V8."),
  jn("JG8", 2800, 660),
  R("R60", 2870, 660, 0, "1500", "Grid stopper, V8."),
  jn("JU8", 2940, 660),
  C("C55", 2940, 590, 90, "2000pF", "", "From V8's grid to ground, against oscillation."),
  R("R61", 2800, 590, 90, "220K", "V8 grid resistor, to the bias supply."),
  jn("JBI", 2800, 530),
  nl("NBI1", 2830, 530, 0, "BIAS", "-46V"),
  jn("JGC", 2980, 530),
  p("pentode", "V7", 3060, 400, 0, { ref: "V7", value: "6L6GC", role: "Output tube, push-pull, fixed bias, cathode grounded. The drawing letters it V6A by mistake.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  p("pentode", "V8", 3060, 660, 180, { ref: "V8", value: "6L6GC", mirror: true, role: "Output tube, push-pull, fixed bias, cathode grounded.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  jn("JKC", 3060, 530),
  gnd("G51", 3110, 550),
  R("R62", 3170, 390, 0, "470", "Screen resistor, V7.", "1W"),
  R("R63", 3170, 670, 0, "470", "Screen resistor, V8.", "1W"),
  jn("JSC", 3230, 530),
  nl("NB2b", 3250, 530, 0, "B+2", VB2),
  p("xfmr", "OT", 3520, 530, 0, {
    ref: "TR3",
    value: "017450",
    role: "Output transformer (Fender 017450): BLU and BRN to the plates, RED center tap to +415V. Secondary: BLK grounded, taps WHT, GRN/YEL and GRN. The drawing uses GRN/YEL and WHT for 4 ohm speakers; for 8 ohms, move lead A to GRN and lead B to GRN/YEL.",
    windings: [
      { side: "L", pins: ["BLU", "RED", "BRN"], label: "Primary" },
      { side: "R", pins: ["GRN", "GRNYEL", "WHT", "BLK"], label: "Sec." },
    ],
  }),
  nl("NB1a", 3440, 530, 180, "B+1", VB1),
);
wire("JPu.j", "C52.1");
wire("C52.2", "JG7.j");
wire("JG7.j", "R58.1");
wire("R58.2", "JU7.j");
wire("JU7.j", "V7.G1");
wire("JU7.j", "C54.1");
wire("C54.2", "JGC.j", vh);
wire("JG7.j", "R59.1");
wire("R59.2", "JBI.j");
wire("JBI.j", "R61.1");
wire("R61.2", "JG8.j");
wire("JBI.j", "NBI1.n");
wire("JPl.j", "C53.1");
wire("C53.2", "JG8.j");
wire("JG8.j", "R60.1");
wire("R60.2", "JU8.j");
wire("JU8.j", "V8.G1");
wire("C55.2", "JU8.j");
wire("JGC.j", "C55.1", via([2980, 550], [2940, 550]));
wire("JGC.j", "JKC.j");
wire("V7.K", "JKC.j");
wire("V8.K", "JKC.j");
wire("JKC.j", "G51.g", hv);
wire("V7.G2", "R62.1");
wire("V8.G2", "R63.1");
wire("R62.2", "JSC.j", hv);
wire("R63.2", "JSC.j", hv);
wire("JSC.j", "NB2b.n");
wire("V7.P", "OT.BLU", via([3060, 310], [3345, 310], [3345, 510]));
wire("V8.P", "OT.BRN", via([3060, 750], [3345, 750], [3345, 550]));
wire("NB1a.n", "OT.RED");

/* ---- Speaker jacks and line output ---- */
add(
  jn("JGY", 3620, 520),
  jn("JS4", 3620, 200),
  R("R64", 3700, 200, 0, "100K", "Line output divider, top."),
  POT("VR8", 3790, 250, "10K-A", "Line Out Level", "Line output level control (Fender 021899).", 90),
  gnd("G52", 3790, 300),
  p("jack", "J7", 3910, 250, 0, { ref: "J7", value: "Line out", mirror: true, role: "Line output jack (Fender 021956)." }),
  gnd("G53", 3880, 290),
  p("jacksw", "J4", 3850, 400, 0, { ref: "J4", value: "Speaker", mirror: true, role: "Speaker jack (Fender 068270), 4 ohms minimum; its switch shorts the output with no plug." }),
  gnd("G54", 3820, 450),
  block("J5", 3810, 530, "J5", "Ext. spkr.", "Extension speaker jack (Fender 014143), 4 ohms minimum, in parallel with the speaker jack. With nothing plugged in, its contact joins the tip to the GRN/YEL tap (lead A); a plug moves the tip to the WHT tap (lead B), for the lower load.", [["T", "L", "tip"], ["A", "L", "rest"], ["B", "L", "plug in"], ["S", "L", "sleeve"]]),
  jn("JGB", 3640, 560),
  gnd("G55", 3640, 590),
);
wire("OT.GRNYEL", "JGY.j");
wire("JGY.j", "JS4.j");
wire("R57.2", "JS4.j");
wire("JS4.j", "R64.1");
wire("R64.2", "VR8.cw", hv);
wire("VR8.ccw", "G52.g");
wire("VR8.w", "J7.T");
wire("J7.S", "G53.g");
wire("JGY.j", "J5.A");
wire("OT.WHT", "J5.B");
wire("OT.BLK", "JGB.j");
wire("JGB.j", "J5.S");
wire("JGB.j", "G55.g");
wire("J5.T", "J4.T", via([3720, 500], [3720, 400]));
wire("J4.SW", "J4.S", via([3800, 380], [3800, 420]));
wire("J4.S", "G54.g");

/* ---- Mains ---- */
add(
  block("AC", 1900, 1170, "AC", "120V 60Hz", "Grounded 3-wire AC cord (Fender 010766), green to the chassis.", [["N", "R", "white"], ["L", "R", "black"], ["E", "R", "green"]]),
  gnd("G60", 1970, 1280),
  jn("JN1", 2070, 1100),
  jn("JL1", 2070, 1240),
  block("REC", 2100, 1170, "REC", "AC receptacle", "Accessory outlet, wired across the line ahead of the fuse and switch.", [["a", "T"], ["b", "B"], ["g", "R"]]),
  gnd("G61", 2170, 1200),
  jn("JN2", 2240, 1100),
  jn("JL2", 2240, 1240),
  p("spdt", "GSW", 2270, 1170, 0, { ref: "SW6", value: "Gnd sw.", mirror: true, role: "Ground switch (Fender 010023): puts the .047µF cap from either side of the mains to the chassis. Omit it in a build with a grounded cord." }),
  C("C60", 2360, 1170, 0, ".047µF", "125V AC", "Ground-switch \"death cap\": leave it out of a modern build with a grounded cord."),
  gnd("G62", 2410, 1190),
  p("fuse", "F1", 2340, 1240, 0, { ref: "F1", value: "2A SLO BLO", role: "Mains fuse, 2A 125V slow-blow." }),
  p("switch", "SW7", 2440, 1240, 0, { ref: "SW7", value: "Power", role: "AC switch (Fender 037960)." }),
  p("xfmr", "PT", 2620, 1170, 0, {
    ref: "TR1",
    value: "022723",
    role: "Power transformer (Fender 022723; 014955 on 100V and export models): 5V rectifier winding (YEL), HV winding (RED, RED) with a bias tap (RED/BLU) and a grounded center tap (RED/YEL), and a 6.3V heater winding (GRN).",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["HV1", "BT", "CT", "HV2"], label: "HV" },
      { side: "R", pins: ["Y1", "Y2"], label: "5V" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
);
wire("AC.N", "JN1.j", via([2000, 1150], [2000, 1100]));
wire("AC.L", "JL1.j", via([2000, 1170], [2000, 1240]));
wire("AC.E", "G60.g", hv);
wire("REC.a", "JN1.j");
wire("REC.b", "JL1.j");
wire("REC.g", "G61.g", hv);
wire("JN1.j", "JN2.j");
wire("JL1.j", "JL2.j");
wire("JN2.j", "GSW.A");
wire("JL2.j", "GSW.B");
wire("GSW.C", "C60.1");
wire("C60.2", "G62.g", hv);
wire("JL2.j", "F1.1");
wire("F1.2", "SW7.1");
wire("JN2.j", "PT.P1", via([2520, 1100], [2520, 1160]));
wire("SW7.2", "PT.P2", via([2520, 1240], [2520, 1180]));

/* ---- Rectifier, standby and filter string ---- */
add(
  gnd("G63", 2760, 1240),
  p("rectifier", "V9", 2860, 1130, 0, { ref: "V9", value: "5U4GB", role: "Rectifier tube.", pinNums: { P2: "4", P1: "6", F1: "2", F2: "8" } }),
  jn("JR0", 2870, 1180),
  p("switch", "SW8", 3040, 1180, 0, { ref: "SW8", value: "Standby", role: "Standby switch (Fender 037960) in the B+ line." }),
  jn("JB1", 3100, 1180),
  nl("NB1b", 3100, 1150, 270, "B+1", VB1),
  E("C61", 3100, 1230, 90, "220µF", "285V", "Reservoir cap, upper of two in series."),
  jn("JMD", 3100, 1280),
  E("C62", 3100, 1330, 90, "220µF", "285V", "Reservoir cap, lower of two in series."),
  gnd("G64", 3100, 1380),
  jn("JB1b", 3190, 1180),
  R("R70", 3190, 1230, 90, "220K", "Voltage-sharing resistor across the upper reservoir cap.", "1W"),
  jn("JMD2", 3190, 1280),
  R("R71", 3190, 1330, 90, "220K", "Voltage-sharing resistor across the lower reservoir cap.", "1W"),
  gnd("G65", 3190, 1380),
  p("choke", "L1", 3270, 1180, 0, { ref: "TR2", value: "022707", role: "Filter choke (Fender 022707) feeding the screens." }),
  jn("JB2", 3340, 1180),
  nl("NB2c", 3340, 1150, 270, "B+2", VB2),
  E("C63", 3340, 1230, 90, "16µF", "450V", "B+2 filter cap (screens and reverb driver)."),
  gnd("G66", 3340, 1280),
  R("R72", 3420, 1180, 0, "2.2K", "Dropping resistor to B+3 (phase inverter).", "1W"),
  jn("JB3", 3490, 1180),
  nl("NB3b", 3490, 1150, 270, "B+3", VB3),
  E("C64", 3490, 1230, 90, "16µF", "450V", "B+3 filter cap."),
  gnd("G67", 3490, 1280),
  R("R73", 3570, 1180, 0, "10K", "Dropping resistor to B+4 (preamps).", "1W"),
  jn("JB4", 3640, 1180),
  nl("NB4c", 3640, 1150, 270, "B+4", VB4),
  E("C65", 3640, 1230, 90, "16µF", "450V", "B+4 filter cap."),
  gnd("G68", 3640, 1280),
  R("R74", 3720, 1180, 0, "2.2K", "Dropping resistor to B+5 (reverb channel's first stage)."),
  jn("JB5", 3790, 1180),
  nl("NB5a", 3790, 1150, 270, "B+5", VB5),
  E("C66", 3790, 1230, 90, "16µF", "450V", "B+5 filter cap."),
  gnd("G69", 3790, 1280),
);
wire("PT.HV1", "V9.P2", via([2800, 1090], [2800, 1050], [2880, 1050]));
wire("PT.HV2", "V9.P1", via([2820, 1150], [2820, 1070], [2840, 1070]));
wire("PT.CT", "G63.g", hv);
wire("PT.Y1", "V9.F1", hv);
wire("PT.Y2", "JR0.j", hv);
wire("V9.F2", "JR0.j");
wire("JR0.j", "SW8.1");
wire("SW8.2", "JB1.j");
wire("JB1.j", "NB1b.n");
wire("JB1.j", "C61.+");
wire("C61.-", "JMD.j");
wire("JMD.j", "C62.+");
wire("C62.-", "G64.g");
wire("JB1.j", "JB1b.j");
wire("JB1b.j", "R70.1");
wire("R70.2", "JMD2.j");
wire("JMD.j", "JMD2.j");
wire("JMD2.j", "R71.1");
wire("R71.2", "G65.g");
wire("JB1b.j", "L1.1");
wire("L1.2", "JB2.j");
wire("JB2.j", "NB2c.n");
wire("JB2.j", "C63.+");
wire("C63.-", "G66.g");
wire("JB2.j", "R72.1");
wire("R72.2", "JB3.j");
wire("JB3.j", "NB3b.n");
wire("JB3.j", "C64.+");
wire("C64.-", "G67.g");
wire("JB3.j", "R73.1");
wire("R73.2", "JB4.j");
wire("JB4.j", "NB4c.n");
wire("JB4.j", "C65.+");
wire("C65.-", "G68.g");
wire("JB4.j", "R74.1");
wire("R74.2", "JB5.j");
wire("JB5.j", "NB5a.n");
wire("JB5.j", "C66.+");
wire("C66.-", "G69.g");

/* ---- Heaters ---- */
add(
  jn("JH2", 2680, 1320),
  R("R75", 2640, 1320, 0, "4.7", "Pilot lamp series resistor (used in some versions)."),
  p("lamp", "PL1", 2570, 1320, 0, { ref: "PL1", value: "Pilot lamp", role: "Pilot lamp on the heater winding." }),
  R("R76", 2640, 1410, 0, "4.7", "In series with the hum balance control (used in some versions)."),
  POT("VR9", 2570, 1410, "100", "Hum Balance", "Hum balance control (Fender 028421) across the heater winding, wiper to ground.", 180),
  gnd("G70", 2570, 1450),
  jn("JH1", 2510, 1410),
);
wire("PT.H2", "JH2.j");
wire("JH2.j", "R75.2");
wire("R75.1", "PL1.2");
wire("JH2.j", "R76.2", vh);
wire("R76.1", "VR9.cw");
wire("VR9.w", "G70.g");
wire("VR9.ccw", "JH1.j");
wire("PL1.1", "JH1.j", hv);
wire("PT.H1", "JH1.j", via([2700, 1230], [2700, 1490], [2510, 1490]));

/* ---- Bias supply and the +9.5V supply for the logic, both from the RED/BLU tap ---- */
add(
  jn("JBT", 2730, 1440),
  p("diode", "D1", 2800, 1440, 0, { ref: "D1", value: "1A 200V", role: "Rectifier for the +9.5V supply (Fender 064089)." }),
  R("R80", 2880, 1440, 0, "470", "Series resistor of the +9.5V supply.", "2W"),
  jn("J95", 2950, 1440),
  E("C70", 2950, 1490, 90, "1500µF", "15V", "+9.5V filter cap."),
  gnd("G71", 2950, 1540),
  nl("N95b", 2990, 1440, 0, "+9.5V"),
  p("diode", "D2", 2800, 1610, 180, { ref: "D2", value: "1A 200V", role: "Bias rectifier (Fender 064089)." }),
  R("R81", 2880, 1610, 0, "1K", "Bias supply series resistor."),
  jn("JBI1", 2950, 1610),
  E("C71", 2950, 1660, 270, "70µF", "100V", "First bias filter cap (+ end to ground); -61V here."),
  gnd("G72", 2950, 1710),
  R("R82", 3030, 1610, 0, "3.3K", "Second bias filter resistor."),
  jn("JBI2", 3100, 1610),
  E("C72", 3100, 1660, 270, "70µF", "100V", "Second bias filter cap (+ end to ground); -57V here."),
  gnd("G73", 3100, 1710),
  POT("VR10", 3220, 1660, "10K-L", "Bias", "Bias adjustment (Fender 017502): sets the grid voltage of both output tubes, -46V as printed."),
  R("R83", 3220, 1740, 90, "39K", "Bottom of the bias divider."),
  gnd("G74", 3220, 1790),
  nl("NBI2", 3270, 1660, 0, "BIAS", "-46V"),
);
wire("PT.BT", "JBT.j", hv);
wire("JBT.j", "D1.a");
wire("D1.k", "R80.1");
wire("R80.2", "J95.j");
wire("J95.j", "C70.+");
wire("C70.-", "G71.g");
wire("J95.j", "N95b.n");
wire("JBT.j", "D2.k", vh);
wire("D2.a", "R81.1");
wire("R81.2", "JBI1.j");
wire("JBI1.j", "C71.-");
wire("C71.+", "G72.g");
wire("JBI1.j", "R82.1");
wire("R82.2", "JBI2.j");
wire("JBI2.j", "C72.-");
wire("C72.+", "G73.g");
wire("JBI2.j", "VR10.cw", hv);
wire("VR10.ccw", "R83.1");
wire("R83.2", "G74.g");
wire("VR10.w", "NBI2.n");

/* ---- Channel-switching logic: 4093B quad NAND, three LED drivers and the opto LEDs ---- */
add(
  p("jack", "J8", 1940, 1800, 0, { ref: "J8", value: "Channel pedal", role: "Channel pedal jack (Fender 021824): the pedal grounds it to change channel." }),
  gnd("G80", 1970, 1840),
  jn("JP1", 2060, 1800),
  R("R90", 2060, 1740, 90, "560", "Pull-up from the pedal line to +9.5V."),
  nl("N95c", 2060, 1680, 270, "+9.5V"),
  jn("JP2", 2120, 1840),
  jn("JP3", 2120, 1860),
  p("switch", "SW1b", 1960, 1920, 0, { ref: "SW1b", value: "Channel", panel: "", role: "Logic pole of the DPDT channel switch, closed as drawn: +9.5V reaches the gates, so the pedal picks one channel at a time. Open (the other position), both channels are on." }),
  nl("N95d", 1910, 1920, 180, "+9.5V"),
  jn("JS1", 2060, 1920),
  R("R91", 2060, 1980, 90, "10K", "Pulls the gates low when the channel switch is open."),
  gnd("G81", 2060, 2030),
  jn("JS2", 2120, 1920),
  block("U1", 2200, 1900, "U1", "SYL ECG4093B", "Quad two-input NAND Schmitt trigger (Fender 017451). Gate 1,2→3 inverts the pedal line. Gate 5,6→4 lights the Normal channel's LED and opto B. Gate 8,9→10 lights the Reverb channel's LED and opto C. Gate 12,13→11 inverts the last one and lights opto A, which mutes the Reverb channel.", [
    ["1", "L", "1"], ["2", "L", "2"], ["8", "L", "8"], ["6", "L", "6"], ["9", "L", "9"],
    ["3", "R", "3"], ["5", "R", "5"], ["4", "R", "4"], ["10", "R", "10"], ["12", "R", "12"], ["13", "R", "13"], ["11", "R", "11"],
    ["14", "T", "14"], ["7", "B", "7"],
  ]),
  nl("N95e", 2190, 1770, 270, "+9.5V"),
  gnd("G82", 2190, 2020),
  jn("JQ1", 2280, 1900),
  jn("JQ2", 2280, 1920),
);
wire("J8.T", "JP1.j");
wire("J8.S", "G80.g");
wire("N95c.n", "R90.1");
wire("R90.2", "JP1.j");
wire("JP1.j", "JP2.j", vh);
wire("JP2.j", "U1.1");
wire("JP2.j", "JP3.j");
wire("JP3.j", "U1.2");
wire("JP3.j", "U1.8", vh);
wire("N95d.n", "SW1b.1");
wire("SW1b.2", "JS1.j");
wire("JS1.j", "R91.1");
wire("R91.2", "G81.g");
wire("JS1.j", "JS2.j");
wire("JS2.j", "U1.9");
wire("JS2.j", "U1.6", vh);
wire("U1.14", "N95e.n");
wire("U1.7", "G82.g");
wire("U1.3", "U1.5", via([2280, 1840], [2280, 1860]));
wire("U1.10", "JQ1.j");
wire("U1.12", "JQ2.j");
wire("JQ1.j", "JQ2.j");
wire("JQ2.j", "U1.13", vh);

const drivers: [string, number, string, string, string][] = [
  ["Q1", 1740, "B", "Normal channel", "opens the Normal channel's path into the phase inverter"],
  ["Q3", 1900, "C", "Reverb channel", "opens the Reverb channel's path into the phase inverter"],
  ["Q2", 2060, "A", "", "mutes the Reverb channel at the mixer grid"],
];
drivers.forEach(([q, y, o, led, what], i) => {
  add(
    block(q, 2400, y, q, "014409", `NPN emitter follower (Fender 014409) driving the LED of optocoupler ${o}${led ? " and the panel LED" : ""}.`, [["B", "L", "B"], ["C", "T", "C"], ["E", "R", "E"]]),
    nl(`N95${q}`, 2390, y - 60, 270, "+9.5V"),
    R(`R${92 + i}`, 2520, y, 0, "560", "LED series resistor."),
    block(`LED${o}`, 2740, y, `LED ${o}`, "Fender 016752", `LED half of optocoupler ${o}: lit, it ${what}.`, [["a", "L", "+"], ["k", "R", "−"]]),
    gnd(`GL${o}`, 2810, y + 20),
  );
  if (led) add(p("diode", `D${3 + i}`, 2620, y, 0, { ref: `D${3 + i}`, value: "LED", role: `${led} LED on the front panel.` }));
  wire(`${q}.C`, `N95${q}.n`);
  wire(`${q}.E`, `R${92 + i}.1`);
  if (led) {
    wire(`R${92 + i}.2`, `D${3 + i}.a`);
    wire(`D${3 + i}.k`, `LED${o}.a`);
  } else wire(`R${92 + i}.2`, `LED${o}.a`);
  wire(`LED${o}.k`, `GL${o}.g`, hv);
});
wire("U1.4", "Q1.B", via([2300, 1880], [2300, 1740]));
wire("JQ1.j", "Q3.B");
wire("U1.11", "Q2.B", via([2300, 1960], [2300, 2060]));

const schematic: Schematic = {
  title: "Fender 30 (drawing 017452)",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 40, y: 0, width: 900, text: "Fender notes: all resistors 1/2W ±10%. All capacitors 600V minimum. Six-digit numbers are Fender part numbers. Optocouplers A, B and C are P/N 016752. The drawing draws each optocoupler in two places, LED and light-dependent resistor, joined by its letter; so does this one. The leads around LDR C and into the phase inverter are shielded. The channel switch is shown as drawn, with both of its poles closed to the Reverb input and to +9.5V." },
    { id: "a2", x: 3000, y: 1900, width: 700, text: "6.3V heater winding: both ends to all heaters, balanced to ground by the 100Ω hum balance control. 100V 50/60Hz models use the same hookup with transformer 014955. Export versions (100 to 260V) use 014955 with a voltage selector, a two-pole AC switch and a 2A 250V fuse, and leave out the ground switch, its .047µF cap and the AC outlet. For 8 ohm outputs, reconnect lead A (to jack J5's rest contact) to GRN and lead B to GRN/YEL." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-30",
  name: "30 (30W Dual Channel)",
  maker: "Fender",
  family: "30",
  code: "017452",
  era: "Silverface",
  summary:
    "A 30W two-channel Fender with a clean Normal channel and a high-gain Reverb channel with pull switches for bass, treble and gain. Channels are switched by light-dependent resistors under CMOS logic, while the signal path stays all tube: two 6L6GCs with adjustable fixed bias and a 5U4GB rectifier.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender drawing 017452, \"30 Watts Dual Channel, Domestic, Export and Japan\" (one page, no layout, so this entry has no layout). The drawing letters the upper output tube V6A, already used by the phase inverter; it is V7 here. It draws the mixer V5 (pins 1, 2, 3) and the recovery stage V4 (pins 6, 7, 8) as separate 7025s with a shared cathode resistor; they may be the two halves of one tube. Check first: the extension speaker jack's contact (read as resting on GRN/YEL and moving to WHT with a plug in), the reverb driver's voltages (+315V plate, +4.8V cathode), the 1500µF 15V cap, and the wiring around pull switch S1 (S1A and S1B). The logic pole of the channel switch has an unused contact and is shown as an on/off switch. The drawing marks the two 4.7Ω heater resistors \"used in some versions\". It shows no speaker.",
  sources: [{ file: "Amps1/Fender/Misc/30.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] }],
  specs: {
    power: "30W",
    preamp: "2 × 7025 (channels), 1 × 12AT7 (reverb driver), 7025 (recovery V4, mixer V5), 1 × 12AT7 (phase inverter)",
    powerTubes: "2 × 6L6GC (push-pull, fixed bias)",
    rectifier: "5U4GB",
    bias: "fixed",
    controls: "Normal: Volume, Treble, Bass, Bright switch; Reverb: Preamp Gain (pull), Treble (pull), Bass (pull), Middle (mid boost), Reverb, Volume; Channel switch, Line Out Level, Bias, Hum Balance",
    speaker: "4Ω minimum, main and extension jacks (8Ω by reconnecting two leads); no speaker shown",
    difficulty: 5,
    buildHours: "50–70",
    approxCost: "$900–1400",
  },
  buildGuide: standardBuildGuide({
    rectifier: "tube",
    rectifierTube: "5U4GB",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 2,
    board: "pcb",
    standby: true,
    reverb: true,
    deathCap: true,
    extraSteps: [
      {
        title: "Bias supply first",
        body: "Wire and test the bias supply (RED/BLU tap → diode → 1K → 70µF, 3.3K, 70µF, 10K pot and 39K) before fitting the 6L6GCs: confirm about -46V at both grids and that the pot moves it.",
      },
      {
        title: "+9.5V supply and channel logic",
        body: "Test the +9.5V supply before fitting the 4093B: it is a CMOS part, so handle it with static precautions. Then check the logic without the high voltage. With the channel switch closed, one panel LED is lit, and grounding the pedal jack swaps to the other; with it open, both are lit.",
      },
      {
        title: "Optocouplers",
        body: "B and C are in series with the Normal and Reverb channels; A shunts the mixer grid to ground. Each LED's + side goes to its 560Ω resistor (through the panel LED for B and C). Keep the LDR leads short and shielded.",
      },
    ],
    finalNotes: "Ground switch and .047µF cap: omit both with a 3-prong cord.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 2,
    adjust: "pot",
    typicalGridBias: "-46V",
    typicalPlate: "about +415V (at the center tap)",
  }),
  mods: [
    { title: "No ground switch", body: "The amp already has a 3-prong cord: bond its earth to the chassis and remove the ground switch and its .047µF cap (C60). This is a safety upgrade, not a tone mod: do it on every build.", patch: { removeParts: ["GSW", "C60", "G62"] } },
  ],
  extraBom: standardHardware({
    board: "pcb",
    noval: 6,
    octal: 3,
    knobs: 11,
    footswitch: true,
    extra: [
      { item: "Switched input jacks", qty: 4 },
      { item: "DPDT channel switch", qty: 1 },
      { item: "4093B quad NAND Schmitt trigger", qty: 1 },
      { item: "LED/LDR optocouplers (Fender 016752)", qty: 3 },
      { item: "Reverb tank", qty: 1 },
      { item: "Reverb transformer 022921", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
