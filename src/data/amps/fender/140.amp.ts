/**
 * Fender 140: transcribed from Fender drawing 016651, "140W Lead Amp with Reverb, Domestic, Export
 * & Japan", model "140 Lead Amp" (Amps1/Fender/Misc/140.pdf, one page), voltages as printed.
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

const VB1 = "+395V";
const VB2 = "+370V";
const VB3 = "+310V";
const NEG = "−6.2V";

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
  T("V1a", 490, 280, "7025", "First gain stage.", "1,2,3", { P: "+200V", K: "+1.5V" }),
  jn("K1", 490, 340),
  R("R4", 490, 390, 90, "1500", "First-stage cathode resistor."),
  gnd("GR4", 490, 440),
  E("C1", 410, 390, 90, "750µF", "3V", "First-stage cathode bypass."),
  gnd("GC1", 410, 440),
  R("R5", 490, 170, 90, "100K", "First-stage plate load.", "1W"),
  nl("B3a", 490, 110, 270, "B+3", VB3),
  jn("P1", 570, 240),
  C("C2", 570, 290, 90, "500pF", "", "From plate to cathode: rolls off the extreme highs."),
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
wire("C2.2", "K1.j", vh);

/* ---- Tone stack with middle boost ---- */
add(
  jn("P1b", 670, 240),
  C("C3", 740, 240, 0, "250pF", "", "Treble cap."),
  POT("VR1", 800, 300, "250K-J", "Treble", "Treble control (Fender 013404), with the treble boost pull switch."),
  R("R6", 670, 300, 90, "100K", "Tone-stack slope resistor."),
  jn("TX", 670, 360),
  C("C4", 740, 360, 0, ".1µF", "", "Bass cap."),
  jn("TT", 800, 360),
  POT("VR2", 800, 420, "249K-J", "Bass", "Bass control (Fender 016911), wired as a variable resistor, with the bass boost pull switch."),
  jn("TM", 800, 480),
  C("C5", 740, 480, 0, ".047µF", "", "Mid cap."),
  POT("VR3", 800, 540, "10K-J", "Middle", "Middle control (Fender 017324), wired as a variable resistor, with the middle boost pull switch."),
  jn("TB", 800, 600),
  C("C6", 800, 640, 90, ".0047µF", "", "Under the Middle control: with the boost switch open, it lifts the tone stack off ground."),
  gnd("GC6", 800, 690),
  jn("TB2", 720, 600),
  R("R7", 720, 640, 90, "47K", "Across the middle boost cap."),
  gnd("GR7", 720, 690),
  p("switch", "SW3", 640, 640, 90, { ref: "SW3", value: "Mid Boost", role: "Middle boost switch on the Middle control: closed, it grounds the bottom of the tone stack; open (as drawn), the mids are boosted." }),
  gnd("GS3", 640, 690),
);
wire("P1.j", "P1b.j");
wire("P1b.j", "C3.1");
wire("C3.2", "VR1.cw", hv);
wire("P1b.j", "R6.1");
wire("R6.2", "TX.j");
wire("TX.j", "C4.1");
wire("C4.2", "TT.j");
wire("VR1.ccw", "TT.j");
wire("TT.j", "VR2.cw");
wire("VR2.ccw", "TM.j");
wire("VR2.w", "TM.j", via([835, 420], [835, 480]));
wire("TX.j", "C5.1", vh);
wire("C5.2", "TM.j");
wire("TM.j", "VR3.cw");
wire("VR3.ccw", "TB.j");
wire("VR3.w", "TB.j", via([835, 540], [835, 600]));
wire("TB.j", "C6.1");
wire("C6.2", "GC6.g");
wire("TB.j", "TB2.j");
wire("TB2.j", "R7.1");
wire("R7.2", "GR7.g");
wire("TB2.j", "SW3.1", hv);
wire("SW3.2", "GS3.g");

/* ---- Volume, bright switch and second stage (V1B) ---- */
add(
  jn("W1", 880, 300),
  jn("W2", 880, 230),
  R("R8", 940, 300, 0, "820K", "Between the Treble wiper and the Volume control."),
  C("C7", 940, 230, 0, "120pF", "", "Across the 820K: keeps the highs."),
  C("C8", 940, 150, 0, "500pF", "", "Bright cap, from the Treble wiper to the bright switch."),
  jn("VT", 1000, 300),
  POT("VR4", 1000, 360, "999K-HD", "Volume", "Volume control (Fender 014031), with the bright pull switch."),
  gnd("GV4", 1000, 410),
  jn("BR1", 1010, 150),
  p("switch", "SW4", 1080, 150, 0, { ref: "SW4", value: "Bright", panel: "", role: "Bright switch, a pull switch on the Volume control (Fender 014031)." }),
  R("R9", 1080, 90, 0, "10M", "Across the bright switch, so it does not pop."),
  jn("BR2", 1150, 150),
  jn("GV", 1150, 360),
  p("switch", "J2S", 1150, 430, 90, { ref: "J2 contact", value: "opens with plug", panel: "", role: "Isolated extra contact on input jack 2, closed with no plug in. In series with jack 1's contact, it mutes the amp when both inputs are empty." }),
  p("switch", "J1S", 1150, 510, 90, { ref: "J1 contact", value: "opens with plug", panel: "", role: "Isolated extra contact on input jack 1, closed with no plug in." }),
  gnd("GJS", 1150, 560),
  T("V1b", 1290, 360, "7025", "Second gain stage: feeds the clean mix, the Lead stage and the reverb.", "6,7,8", { P: "+200V", K: "+1.5V" }),
  jn("K2", 1290, 420),
  R("R10", 1290, 470, 90, "1500", "Second-stage cathode resistor."),
  gnd("GR10", 1290, 520),
  jn("P2", 1370, 320),
  C("C9", 1370, 370, 90, "500pF", "", "From plate to cathode: rolls off the extreme highs."),
  jn("K2b", 1370, 420),
  E("C10", 1370, 470, 90, "25µF", "25V", "Second-stage cathode bypass."),
  gnd("GC10", 1370, 520),
  R("R11", 1290, 250, 90, "100K", "Second-stage plate load.", "1W"),
  nl("B3b", 1290, 190, 270, "B+3", VB3),
  jn("P2b", 1450, 320),
);
wire("VR1.w", "W1.j");
wire("W1.j", "R8.1");
wire("R8.2", "VT.j");
wire("W1.j", "W2.j");
wire("W2.j", "C7.1");
wire("C7.2", "VT.j", hv);
wire("W2.j", "C8.1", vh);
wire("C8.2", "BR1.j");
wire("BR1.j", "SW4.1");
wire("BR1.j", "R9.1", vh);
wire("R9.2", "BR2.j", hv);
wire("SW4.2", "BR2.j");
wire("BR2.j", "GV.j");
wire("VT.j", "VR4.cw");
wire("VR4.ccw", "GV4.g");
wire("VR4.w", "GV.j");
wire("GV.j", "J2S.1");
wire("J2S.2", "J1S.1");
wire("J1S.2", "GJS.g");
wire("GV.j", "V1b.G");
wire("V1b.K", "K2.j");
wire("K2.j", "R10.1");
wire("R10.2", "GR10.g");
wire("K2.j", "K2b.j");
wire("K2b.j", "C10.+");
wire("C10.-", "GC10.g");
wire("C9.2", "K2b.j");
wire("P2.j", "C9.1");
wire("V1b.P", "P2.j");
wire("V1b.P", "R11.2");
wire("R11.1", "B3b.n");
wire("P2.j", "P2b.j");

/* ---- Clean mix network and third stage (V2B) ---- */
add(
  C("C11", 1520, 320, 0, ".0047µF", "", "Second-stage output cap."),
  jn("DN1", 1580, 320),
  jn("DN2", 1580, 390),
  R("R12", 1650, 320, 0, "1.5M", "Clean mixing resistor, first half."),
  C("C12", 1650, 390, 0, "220pF", "", "Across the first 1.5M: keeps the highs."),
  jn("E1", 1720, 320),
  jn("E2", 1720, 390),
  jn("E3", 1720, 440),
  R("R13", 1720, 490, 90, "220K", "Shunts the clean mix to ground."),
  gnd("GR13", 1720, 540),
  C("C13", 1640, 490, 90, ".0022µF", "", "Across the 220K."),
  gnd("GC13", 1640, 540),
  R("R14", 1790, 320, 0, "1.5M", "Clean mixing resistor, second half."),
  jn("M1", 1860, 320),
  jn("M2", 1860, 640),
  R("R15", 1950, 640, 0, "68K", "Lead mixing resistor."),
  T("V2b", 1970, 320, "7025", "Mixer stage: clean, lead and reverb signals meet at its grid.", "6,7,8", { P: "+200V", K: "+1.5V" }),
  jn("K3", 1970, 380),
  R("R16", 1970, 430, 90, "1500", "Mixer cathode resistor."),
  gnd("GR16", 1970, 480),
  jn("P3", 2050, 280),
  C("C14", 2050, 330, 90, "500pF", "", "From plate to cathode: rolls off the extreme highs."),
  jn("K3b", 2050, 380),
  E("C15", 2050, 430, 90, "25µF", "25V", "Mixer cathode bypass."),
  gnd("GC15", 2050, 480),
  R("R17", 1970, 210, 90, "100K", "Mixer plate load.", "1W"),
  nl("B3c", 1970, 150, 270, "B+3", VB3),
);
wire("P2b.j", "C11.1");
wire("C11.2", "DN1.j");
wire("DN1.j", "R12.1");
wire("R12.2", "E1.j");
wire("DN1.j", "DN2.j");
wire("DN2.j", "C12.1");
wire("C12.2", "E2.j");
wire("E1.j", "E2.j");
wire("E2.j", "E3.j");
wire("E3.j", "R13.1");
wire("R13.2", "GR13.g");
wire("E3.j", "C13.1", hv);
wire("C13.2", "GC13.g");
wire("E1.j", "R14.1");
wire("R14.2", "M1.j");
wire("M1.j", "V2b.G");
wire("M1.j", "M2.j");
wire("M2.j", "R15.1");
wire("V2b.K", "K3.j");
wire("K3.j", "R16.1");
wire("R16.2", "GR16.g");
wire("K3.j", "K3b.j");
wire("K3b.j", "C15.+");
wire("C15.-", "GC15.g");
wire("C14.2", "K3b.j");
wire("P3.j", "C14.1");
wire("V2b.P", "P3.j");
wire("V2b.P", "R17.2");
wire("R17.1", "B3c.n");

/* ---- Effects loop ---- */
add(
  C("C16", 2140, 280, 0, ".022µF", "", "Effects send coupling cap."),
  jn("N1", 2220, 280),
  R("R18", 2400, 200, 0, "100K", "Joins send and return, so some dry signal always passes."),
  block("J3", 2400, 290, "J3", "Effects In/Out", "Effects jack (Fender 013171), a stereo jack: ring is the send, tip is the return. With nothing plugged in, its contact joins the ring to the next stage, so the signal goes straight on.", [["R", "L", "ring"], ["SW", "R", "rest"], ["T", "R", "tip"], ["S", "B", "slv"]]),
  gnd("GJ3", 2360, 360),
  POT("VR11", 2640, 350, "50K-L", "Effects Level", "Effects Output Level control (Fender 012787) for the signal coming back from the effect."),
  gnd("GV11", 2640, 400),
  R("R19", 2710, 350, 0, "100K", "Mixes the returned signal in."),
);
wire("P3.j", "C16.1");
wire("C16.2", "N1.j");
wire("N1.j", "J3.R");
wire("N1.j", "R18.1", vh);
wire("R18.2", "Q1.j", hv);
wire("J3.SW", "Q1.j");
wire("J3.S", "GJ3.g");
wire("J3.T", "VR11.cw", hv);
wire("VR11.ccw", "GV11.g");
wire("VR11.w", "R19.1");
wire("R19.2", "Q2.j");

/* ---- Treble and bass boost network, V4B ---- */
add(
  jn("Q1", 2780, 280),
  jn("Q2", 2780, 350),
  R("R21", 2910, 280, 0, "470K", "Into the V4B grid."),
  R("R22", 2850, 350, 0, "10M", "Across the treble boost switch, so it does not pop."),
  p("switch", "SW5", 2850, 420, 0, { ref: "SW5", value: "Treble Boost", panel: "", role: "Pull switch on the Treble control: closed, it puts the 330pF across the 470K." }),
  jn("Q3", 2910, 350),
  C("C19", 2980, 350, 0, "330pF", "", "Treble boost cap."),
  jn("H1", 3060, 280),
  jn("H2", 3060, 350),
  R("R23", 3060, 470, 90, "47K", "Top of the divider at V4B's grid."),
  jn("H3", 3060, 560),
  R("R24", 3060, 620, 90, "100K", "Bottom of the divider, in with the bass boost switch open."),
  gnd("GR24", 3060, 670),
  jn("H4", 3110, 560),
  C("C20", 3160, 500, 0, ".01µF", "", "Across the bass boost switch: with it open, this cap lets the lows through at full level."),
  p("switch", "SW6", 3160, 560, 0, { ref: "SW6", value: "Bass Boost", panel: "", role: "Pull switch on the Bass control: open, the divider is grounded only through .01µF, so the lows are boosted; closed, it is grounded directly." }),
  jn("H5", 3210, 560),
  gnd("GS6", 3240, 580),
  T("V4b", 3200, 280, "12AT7", "Gain stage after the effects loop.", "6,7,8", { P: "+145V", K: "+2V" }),
  jn("K5", 3200, 340),
  R("R25", 3200, 390, 90, "1K", "Cathode resistor."),
  gnd("GR25", 3200, 440),
  jn("P5", 3280, 240),
  C("C21", 3280, 290, 90, "500pF", "", "From plate to cathode: rolls off the extreme highs."),
  jn("K5b", 3280, 340),
  E("C22", 3280, 390, 90, "25µF", "25V", "Cathode bypass."),
  gnd("GC22", 3280, 440),
  R("R26", 3200, 170, 90, "100K", "Plate load."),
  nl("B2e", 3200, 110, 270, "B+2", VB2),
  jn("HC", 3060, 400),
  C("C23", 3000, 450, 90, ".001µF", "", "From V4B's grid to ground: rolls off the extreme highs."),
  gnd("GC23", 3000, 500),
);
wire("Q1.j", "R21.1");
wire("Q1.j", "Q2.j");
wire("Q2.j", "R22.1");
wire("R22.2", "Q3.j");
wire("Q2.j", "SW5.1", vh);
wire("SW5.2", "Q3.j", hv);
wire("Q3.j", "C19.1");
wire("C19.2", "H2.j");
wire("R21.2", "H1.j");
wire("H1.j", "H2.j");
wire("H2.j", "HC.j");
wire("HC.j", "R23.1");
wire("R23.2", "H3.j");
wire("H3.j", "R24.1");
wire("R24.2", "GR24.g");
wire("H3.j", "H4.j");
wire("H4.j", "SW6.1");
wire("H4.j", "C20.1", vh);
wire("C20.2", "H5.j", hv);
wire("SW6.2", "H5.j");
wire("H5.j", "GS6.g", hv);
wire("H1.j", "V4b.G");
wire("V4b.K", "K5.j");
wire("K5.j", "R25.1");
wire("R25.2", "GR25.g");
wire("K5.j", "K5b.j");
wire("K5b.j", "C22.+");
wire("C22.-", "GC22.g");
wire("C21.2", "K5b.j");
wire("P5.j", "C21.1");
wire("V4b.P", "P5.j");
wire("V4b.P", "R26.2");
wire("R26.1", "B2e.n");
wire("HC.j", "C23.1", hv);
wire("C23.2", "GC23.g");

/* ---- Master volumes, with the opto that brings in the Lead Master ---- */
add(
  C("C24", 3360, 240, 0, ".022µF", "", "Coupling cap to the Master Volume."),
  POT("VR5", 3440, 290, "100K-L", "Master Volume", "Master Volume (Fender 021873)."),
  gnd("GV5", 3440, 340),
  jn("L1", 3530, 290),
  C("C25", 3530, 350, 90, ".003µF", "", "Across the Lead Master."),
  jn("L2", 3530, 420),
  POT("VR6", 3670, 340, "100K-L", "Lead Master", "Lead Master (Fender 021873). It works only while the optocoupler grounds its lower end; otherwise it is just in series with the signal."),
  block("U1", 3620, 480, "U1", "013556", "Optocoupler (Fender 013556): a light source and a light-dependent resistor. Lit through the lead pedal, it grounds the bottom of the Lead Master.", [["a", "L", "LDR"], ["b", "R", "LDR"], ["n", "B", "−"], ["p", "B", "+"]]),
  gnd("GU1", 3690, 500),
  R("R27", 3600, 590, 90, "270", "Current-limiting resistor for U1's light source."),
  jn("L3", 3600, 650),
  nl("NEGa", 3600, 670, 90, NEG),
  block("J6", 3800, 600, "J6", "Lead pedal", "Pedal jack with the red washer (Fender 013043), a stereo jack: grounding the tip lights U1. The ring carries −6.2V for the pedal.", [["T", "L", "tip"], ["R", "L", "ring"], ["S", "L", "slv"]]),
  gnd("GJ6", 3740, 660),
);
wire("P5.j", "C24.1");
wire("C24.2", "VR5.cw", hv);
wire("VR5.ccw", "GV5.g");
wire("VR5.w", "L1.j");
wire("L1.j", "C25.1");
wire("L1.j", "VR6.cw", hv);
wire("C25.2", "L2.j");
wire("VR6.ccw", "L2.j", vh);
wire("L2.j", "U1.a", vh);
wire("U1.b", "GU1.g", hv);
wire("U1.n", "R27.1");
wire("R27.2", "L3.j");
wire("L3.j", "NEGa.n");
wire("U1.p", "J6.T", via([3620, 540], [3710, 540], [3710, 580]));
wire("J6.R", "L3.j", via([3725, 600], [3725, 650]));
wire("J6.S", "GJ6.g", hv);

/* ---- Five-band equalizer (V4A) and its pedal jack ---- */
add(
  C("C60", 2560, 920, 0, ".0022µF", "", "Coupling cap into the equalizer stage."),
  jn("EG", 2630, 920),
  R("R75", 2630, 1000, 90, "220K", "Equalizer stage grid resistor."),
  T("V4a", 2730, 920, "12AT7", "Equalizer stage. The five sliders sit between its plate and cathode circuits: toward the plate cuts a band, toward the cathode boosts it.", "1,2,3", { P: "+285V", K: "+29V" }),
  jn("EP", 2730, 880),
  R("R76", 2730, 810, 90, "3.9K", "Equalizer stage plate load."),
  nl("B3h", 2730, 760, 270, "B+3", VB3),
  R("R77", 2730, 1020, 90, "330", "Equalizer stage bias resistor."),
  jn("EK", 2730, 1080),
  R("R78", 2730, 1130, 90, "3.9K", "Equalizer stage cathode load (+27V at its top)."),
  gnd("GR78", 2730, 1180),
  E("C61", 2810, 880, 0, "4µF", "450V", "From the plate to the equalizer's output line."),
  E("C62", 2810, 1080, 0, "4µF", "450V", "From the cathode circuit to the equalizer's lower line."),
  R("R79", 2830, 1220, 0, "33K", "Returns the equalizer's common line to ground: with the pedal switch open, all five bands are flat."),
  gnd("GR79", 2790, 1240),
  jn("EO", 3900, 880),
);
wire("VR6.w", "C60.1", via([3860, 340], [3860, 710], [2500, 710], [2500, 920]));
wire("C60.2", "EG.j");
wire("EG.j", "V4a.G");
wire("EG.j", "R75.1");
wire("R75.2", "EK.j", vh);
wire("V4a.P", "EP.j");
wire("EP.j", "R76.2");
wire("R76.1", "B3h.n");
wire("V4a.K", "R77.1");
wire("R77.2", "EK.j");
wire("EK.j", "R78.1");
wire("R78.2", "GR78.g");
wire("EP.j", "C61.+");
wire("EK.j", "C62.+");
wire("R79.1", "GR79.g", hv);

const bands: [string, string, string, string][] = [
  ["6200", ".022µF", "600V", "011941"],
  ["2300", ".1µF", "200V", "011942"],
  ["750", ".10µF", "200V", "011944"],
  ["240", ".47µF", "200V", "011945"],
  ["90", "1.0µF", "100V", "011946"],
];
bands.forEach(([hz, cap, volts, coil], i) => {
  const x = 2940 + i * 170;
  add(
    block(`EQ${i}`, x, 940, `${hz}Hz`, "50K-LT", `${hz}Hz slider (Fender 014012), a 50K linear pot with a grounded center tap: middle is flat. Its wiper feeds a series capacitor and coil tuned to the band.`, [["a", "T", " "], ["w", "L", "wip"], ["t", "R", "tap"], ["b", "B", " "]]),
    jn(`EA${i}`, x - 20, 880),
    jn(`EB${i}`, x - 20, 1010),
    C(`C${63 + i}`, x - 60, 1080, 90, cap, volts, `Tunes the ${hz}Hz band with its coil.`),
    p("choke", `LQ${i + 1}`, x - 60, 1160, 90, { ref: `L${i + 1}`, value: coil, role: `Coil of the ${hz}Hz band (Fender ${coil}).` }),
    jn(`EC${i}`, x - 60, 1220),
    jn(`ED${i}`, x + 60, 1220),
  );
  wire(`EA${i}.j`, `EQ${i}.a`);
  wire(`EQ${i}.b`, `EB${i}.j`);
  wire(`EQ${i}.w`, `C${63 + i}.1`);
  wire(`C${63 + i}.2`, `LQ${i + 1}.1`);
  wire(`LQ${i + 1}.2`, `EC${i}.j`);
  wire(`EQ${i}.t`, `ED${i}.j`);
  wire(`EC${i}.j`, `ED${i}.j`);
  if (i) {
    wire(`EA${i - 1}.j`, `EA${i}.j`);
    wire(`EB${i - 1}.j`, `EB${i}.j`);
    wire(`ED${i - 1}.j`, `EC${i}.j`);
  }
});
wire("C61.-", "EA0.j");
wire("C62.-", "EB0.j", via([2860, 1080], [2860, 1010]));
wire("R79.2", "EC0.j");
wire("EA4.j", "EO.j");

add(
  R("R80", 3730, 1220, 0, "680", "In series with the equalizer pedal line."),
  E("C68", 3820, 1220, 0, "5µF", "50V", "Grounds the equalizer's common line for signals only, through the pedal jack."),
  jn("EJ", 3890, 1220),
  R("R81", 3890, 1290, 90, "470K", "Keeps the 5µF charged when the pedal switch is open."),
  gnd("GR81", 3890, 1340),
  block("J9", 4060, 1240, "J9", "EQ pedal", "Equalizer pedal jack (Fender 013171), a stereo jack. With nothing plugged in, its contact grounds the tip and the equalizer is on; a pedal switches it by grounding the tip. The ring carries −6.2V through 680Ω.", [["T", "L", "tip"], ["SW", "L", "rest"], ["S", "L", "slv"], ["R", "R", "ring"]]),
  jn("ES", 3970, 1260),
  gnd("GJ9", 3970, 1290),
  R("R82", 4170, 1220, 0, "680", "Feeds −6.2V to the equalizer pedal jack's ring."),
  nl("NEGd", 4220, 1220, 0, NEG),
);
wire("ED4.j", "R80.1");
wire("R80.2", "C68.+");
wire("C68.-", "EJ.j");
wire("EJ.j", "R81.1");
wire("R81.2", "GR81.g");
wire("EJ.j", "J9.T");
wire("J9.SW", "ES.j", hv);
wire("J9.S", "ES.j");
wire("ES.j", "GJ9.g");
wire("J9.R", "R82.1");
wire("R82.2", "NEGd.n");

/* ---- Phase inverter (12AT7, V5) ---- */
add(
  C("C26", 4010, 340, 0, ".01µF", "", "Coupling cap into the phase inverter."),
  jn("I1", 4070, 340),
  R("R30", 4070, 420, 90, "330K", "Phase-inverter grid resistor."),
  jn("I2", 4070, 480),
  R("R31", 4070, 540, 90, "330K", "Phase-inverter grid resistor."),
  jn("I3", 4070, 600),
  T("V5a", 4150, 340, "12AT7", "Long-tailed-pair phase inverter, driven half.", "1,2,3", { P: "+270V", K: "+105V" }),
  T("V5b", 4150, 600, "12AT7", "Long-tailed-pair phase inverter, other half.", "6,7,8", { P: "+270V", K: "+105V" }),
  R("R32", 4160, 480, 0, "470", "Phase-inverter cathode resistor (sets the grid bias)."),
  jn("I4", 4230, 480),
  R("R33", 4000, 480, 0, "22K", "Phase-inverter tail resistor.", "1W"),
  jn("F1", 3940, 480),
  C("C27", 4000, 600, 0, ".1µF", "200V", "Ties the lower grid to the feedback node for AC."),
  jn("F2", 3940, 600),
  R("R34", 3940, 660, 90, "100", "Bottom of the tail; the negative feedback is injected across it."),
  gnd("GR34", 3940, 710),
  R("R35", 4290, 360, 90, "47K", "Phase-inverter plate load, driven half."),
  jn("I5", 4290, 300),
  jn("I6", 4290, 430),
  nl("B2a", 4320, 430, 0, "B+2", VB2),
  R("R36", 4290, 500, 90, "47K", "Phase-inverter plate load, other half."),
  jn("I7", 4290, 560),
  R("R37", 4760, 60, 0, "820", "Negative-feedback resistor, from the output transformer's GRN/YEL tap to the phase inverter's tail.", "1W"),
);
wire("EO.j", "C26.1", vh);
wire("C26.2", "I1.j");
wire("I1.j", "V5a.G");
wire("I1.j", "R30.1");
wire("R30.2", "I2.j");
wire("I2.j", "R31.1");
wire("R31.2", "I3.j");
wire("I3.j", "V5b.G");
wire("I2.j", "R32.1");
wire("R32.2", "I4.j");
wire("V5a.K", "I4.j", via([4150, 400], [4230, 400]));
wire("V5b.K", "I4.j", via([4150, 660], [4230, 660]));
wire("I2.j", "R33.2");
wire("R33.1", "F1.j");
wire("I3.j", "C27.2");
wire("C27.1", "F2.j");
wire("F1.j", "F2.j");
wire("F2.j", "R34.1");
wire("R34.2", "GR34.g");
wire("F1.j", "R37.1", vh);
wire("V5a.P", "I5.j");
wire("I5.j", "R35.1");
wire("R35.2", "I6.j");
wire("I6.j", "B2a.n");
wire("I6.j", "R36.1");
wire("R36.2", "I7.j");
wire("V5b.P", "I7.j");

/* ---- Output stage (4 x 6L6GC, V6 to V9) ---- */
add(
  C("C29", 4390, 300, 0, ".022µF", "", "Coupling cap to V6 and V7."),
  jn("O1", 4550, 300),
  R("R40", 4550, 350, 90, "82K", "V6 and V8 and V9 grid resistor, to the matching control."),
  C("C30", 4390, 560, 0, ".022µF", "", "Coupling cap to V8 and V9."),
  jn("O2", 4550, 560),
  R("R41", 4550, 510, 90, "100K", "V8 and V9 grid resistor, to the matching control."),
  block("VR7", 4560, 430, "VR7", "10K", "Output tubes matching control (Fender 010437), a 10K linear pot with a fixed tap. The bias supply enters at the tap; the wiper goes to ground through 33K. Moving it lowers one tube's bias or the other's, for minimum hum.", [["a", "T", " "], ["w", "L", "wip"], ["t", "R", "tap"], ["b", "B", " "]]),
  R("R42", 4460, 480, 90, "33K", "From the matching control's wiper to ground."),
  gnd("GR42", 4460, 520),
  nl("NBIa", 4620, 430, 0, "BIAS"),
  p("pentode", "V6", 4780, 180, 0, { ref: "V6", value: "6L6GC", role: "Output tube, push-pull parallel (V6 with V7), fixed bias, cathode grounded.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  p("pentode", "V7", 4780, 340, 180, { ref: "V7", value: "6L6GC", mirror: true, role: "Output tube, push-pull parallel (V6 with V7), fixed bias, cathode grounded.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  p("pentode", "V8", 4780, 520, 0, { ref: "V8", value: "6L6GC", role: "Output tube, push-pull parallel (V8 with V9), fixed bias, cathode grounded.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  p("pentode", "V9", 4780, 680, 180, { ref: "V9", value: "6L6GC", mirror: true, role: "Output tube, push-pull parallel (V8 with V9), fixed bias, cathode grounded.", pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
  jn("GA", 4640, 300),
  jn("GB", 4640, 560),
  jn("KA", 4780, 260),
  gnd("GKA", 4830, 280),
  jn("KB", 4780, 600),
  gnd("GKB", 4830, 620),
  R("R38", 4690, 180, 0, "1500", "Grid stopper, V6."),
  R("R39", 4690, 340, 0, "1500", "Grid stopper, V7."),
  R("R83", 4690, 520, 0, "1500", "Grid stopper, V8."),
  R("R84", 4690, 680, 0, "1500", "Grid stopper, V9."),
  R("R43", 4880, 170, 0, "470", "Screen resistor, V6, to its ultralinear tap.", "1W"),
  R("R44", 4880, 350, 0, "470", "Screen resistor, V7, to its ultralinear tap.", "1W"),
  R("R85", 4880, 510, 0, "470", "Screen resistor, V8, to its ultralinear tap.", "1W"),
  R("R86", 4880, 690, 0, "470", "Screen resistor, V9, to its ultralinear tap.", "1W"),
  jn("SA", 4940, 350),
  jn("SB", 4940, 510),
  jn("PA", 5040, 390),
  jn("PB", 5040, 470),
  p("xfmr", "OT", 5190, 430, 0, {
    ref: "T1",
    value: "013691",
    role: "Output transformer (Fender 013691): BLU and BRN to the plates, screen taps BLU/YEL and BRN/YEL, RED center tap to the Hi-Lo switch. Secondary: BLK grounded, GRN for 8 ohms, and a GRN/YEL tap for a lower load and the feedback.",
    windings: [
      { side: "L", pins: ["BLU", "BLUY", "RED", "BRNY", "BRN"], label: "Primary" },
      { side: "R", pins: ["GRN", "GRNYEL", "BLK"], label: "Sec." },
    ],
  }),
  nl("NCTa", 5080, 430, 180, "OT CT"),
);
wire("I5.j", "C29.1");
wire("C29.2", "O1.j");
wire("O1.j", "GA.j");
wire("GA.j", "R38.1", vh);
wire("GA.j", "R39.1", vh);
wire("O1.j", "R40.1");
wire("R40.2", "VR7.a");
wire("VR7.b", "R41.1");
wire("R41.2", "O2.j");
wire("I7.j", "C30.1");
wire("C30.2", "O2.j");
wire("O2.j", "GB.j");
wire("GB.j", "R83.1", vh);
wire("GB.j", "R84.1", vh);
wire("VR7.w", "R42.1", hv);
wire("R42.2", "GR42.g");
wire("VR7.t", "NBIa.n");
wire("R38.2", "V6.G1");
wire("R39.2", "V7.G1");
wire("R83.2", "V8.G1");
wire("R84.2", "V9.G1");
wire("V6.K", "KA.j");
wire("V7.K", "KA.j");
wire("KA.j", "GKA.g", hv);
wire("V8.K", "KB.j");
wire("V9.K", "KB.j");
wire("KB.j", "GKB.g", hv);
wire("V6.G2", "R43.1");
wire("V7.G2", "R44.1");
wire("V8.G2", "R85.1");
wire("V9.G2", "R86.1");
wire("R43.2", "SA.j", hv);
wire("R44.2", "SA.j");
wire("R85.2", "SB.j");
wire("R86.2", "SB.j", hv);
wire("SA.j", "OT.BLUY", vh);
wire("SB.j", "OT.BRNY", vh);
wire("V6.P", "PA.j", via([4780, 110], [5040, 110]));
wire("V7.P", "PA.j", vh);
wire("PA.j", "OT.BLU");
wire("V8.P", "PB.j", vh);
wire("V9.P", "PB.j", via([4780, 750], [5040, 750]));
wire("PB.j", "OT.BRN");
wire("NCTa.n", "OT.RED");

/* ---- Speaker jacks and line output ---- */
add(
  jn("S1", 5290, 430),
  jn("S2", 5290, 60),
  R("R45", 5370, 60, 0, "2.2K", "Line output divider, top."),
  jn("S3", 5450, 60),
  R("R46", 5450, 110, 90, "270", "Line output divider, bottom."),
  gnd("GR46", 5450, 160),
  p("jack", "J7", 5580, 60, 0, { ref: "J7", value: "Line out", mirror: true, role: "Line/recording output jack (Fender 021956)." }),
  gnd("GJ7", 5550, 100),
  p("jacksw", "J4", 5520, 300, 0, { ref: "J4", value: "Speaker", mirror: true, role: "Speaker jack (Fender 068270), 8 ohms minimum; its switch shorts the output with no plug." }),
  gnd("GJ4", 5490, 350),
  block("J5", 5480, 420, "J5", "Ext. spkr.", "Extension speaker jack (Fender 014143), 8 ohms minimum, in parallel with the speaker jack. With nothing plugged in, its contact joins the tip to the GRN lead; a plug moves the tip to the GRN/YEL tap, for the lower load.", [["T", "L", "tip"], ["A", "L", "rest"], ["B", "L", "plug in"], ["S", "L", "sleeve"]]),
  jn("S4", 5310, 450),
  gnd("GOT", 5310, 480),
);
wire("OT.GRNYEL", "S1.j");
wire("S1.j", "S2.j");
wire("R37.2", "S2.j");
wire("S2.j", "R45.1");
wire("R45.2", "S3.j");
wire("S3.j", "R46.1");
wire("R46.2", "GR46.g");
wire("S3.j", "J7.T");
wire("J7.S", "GJ7.g");
wire("OT.GRN", "J5.A");
wire("S1.j", "J5.B");
wire("OT.BLK", "S4.j");
wire("S4.j", "J5.S");
wire("S4.j", "GOT.g");
wire("J5.T", "J4.T", via([5390, 390], [5390, 300]));
wire("J4.SW", "J4.S", via([5470, 280], [5470, 320]));
wire("J4.S", "GJ4.g");

/* ---- Reverb: driver (V3A), tank, recovery (V2A), Reverb control ---- */
add(
  C("C31", 150, 880, 90, "500pF", "", "Feeds the second stage's output to the reverb driver."),
  jn("RV1", 150, 1000),
  R("R50", 150, 1060, 90, "1M", "Reverb driver grid resistor."),
  gnd("GR50", 150, 1110),
  T("V3a", 250, 1000, "12AT7", "Reverb driver.", "1,2,3", { P: "+365V", K: "+4.1V" }),
  jn("RV2", 250, 1080),
  R("R51", 250, 1130, 90, "1K", "Reverb driver cathode resistor."),
  gnd("GR51", 250, 1180),
  jn("RV3", 350, 960),
  C("C32", 350, 1020, 90, "560pF", "3KV", "From the reverb driver's plate to its cathode: rolls off the extreme highs."),
  p("xfmr", "TR", 520, 970, 0, {
    ref: "T3",
    value: "022921",
    role: "Reverb driver transformer (Fender 022921): primary BLU to the plate, RED to +395V; secondary GRN to the reverb unit input, BLK grounded.",
    windings: [
      { side: "L", pins: ["P", "B"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Sec." },
    ],
  }),
  nl("B1b", 440, 1030, 90, "B+1", VB1),
  gnd("GTR", 600, 1010),
  block("TANK", 710, 960, "TANK", "Reverb unit", "Spring reverb tank (dashed on the drawing), connected through two phono jacks (Fender 021824) with the cable shields grounded.", [["in", "L", "input"], ["out", "R", "output"]]),
  jn("RV4", 810, 960),
  R("R52", 810, 1030, 90, "220K", "Recovery grid resistor."),
  gnd("GR52", 810, 1080),
  jn("RV5", 890, 960),
  C("C33", 890, 1030, 90, ".0022µF", "", "Across the recovery grid resistor."),
  gnd("GC33", 890, 1080),
  T("V2a", 1010, 960, "7025", "Reverb recovery stage.", "1,2,3", { P: "+230V", K: "+1.5V" }),
  jn("RV6", 1010, 1030),
  R("R53", 1010, 1080, 90, "1500", "Recovery stage cathode resistor."),
  gnd("GR53", 1010, 1130),
  E("C34", 1090, 1080, 90, "25µF", "25V", "Recovery stage cathode bypass."),
  gnd("GC34", 1090, 1130),
  jn("RV7", 1010, 900),
  R("R54", 1010, 840, 90, "100K", "Recovery stage plate load.", "1W"),
  nl("B3f", 1010, 790, 270, "B+3", VB3),
  C("C35", 1110, 900, 0, ".003µF", "", "Recovery output cap to the Reverb control."),
  POT("VR8", 1200, 950, "100K-L", "Reverb", "Reverb control (Fender 021873)."),
  gnd("GV8", 1200, 1000),
  jn("RV8", 1310, 950),
  R("R55", 1310, 800, 90, "1.2M", "Reverb mixing resistor into V2B's grid."),
  block("J8", 1450, 970, "J8", "Rev./Lead pedal", "Pedal jack (Fender 013043), a stereo jack: grounding the tip kills the reverb, grounding the ring lights U2 and mutes the Lead signal.", [["T", "L", "tip"], ["R", "L", "ring"], ["S", "L", "slv"]]),
  gnd("GJ8", 1370, 1010),
);
wire("DN2.j", "C31.1", via([1580, 730], [150, 730]));
wire("C31.2", "RV1.j");
wire("RV1.j", "V3a.G");
wire("RV1.j", "R50.1");
wire("R50.2", "GR50.g");
wire("V3a.K", "RV2.j");
wire("RV2.j", "R51.1");
wire("R51.2", "GR51.g");
wire("V3a.P", "RV3.j");
wire("RV3.j", "C32.1");
wire("C32.2", "RV2.j", vh);
wire("RV3.j", "TR.P");
wire("TR.B", "B1b.n", hv);
wire("TR.S1", "TANK.in");
wire("TR.S2", "GTR.g", hv);
wire("TANK.out", "RV4.j");
wire("RV4.j", "R52.1");
wire("R52.2", "GR52.g");
wire("RV4.j", "RV5.j");
wire("RV5.j", "C33.1");
wire("C33.2", "GC33.g");
wire("RV5.j", "V2a.G");
wire("V2a.K", "RV6.j");
wire("RV6.j", "R53.1");
wire("R53.2", "GR53.g");
wire("RV6.j", "C34.+", hv);
wire("C34.-", "GC34.g");
wire("V2a.P", "RV7.j");
wire("RV7.j", "R54.2");
wire("R54.1", "B3f.n");
wire("RV7.j", "C35.1");
wire("C35.2", "VR8.cw", hv);
wire("VR8.ccw", "GV8.g");
wire("VR8.w", "RV8.j");
wire("RV8.j", "R55.2");
wire("R55.1", "M2.j", vh);
wire("RV8.j", "J8.T");
wire("J8.S", "GJ8.g", hv);

/* ---- Lead cathode follower (V3B), Lead control and its opto ---- */
add(
  C("C36", 1520, 800, 0, ".001µF", "", "Coupling cap to the Lead stage."),
  jn("X1", 1600, 800),
  T("V3b", 1700, 800, "12AT7", "Cathode follower that drives the Lead control.", "6,7,8", { P: "+310V" }),
  nl("B3i", 1700, 730, 270, "B+3", VB3),
  R("R56", 1600, 870, 90, "68K", "Lead stage grid resistor."),
  R("R57", 1700, 880, 90, "1K", "Lead stage bias resistor."),
  jn("X2", 1700, 940),
  R("R58", 1700, 990, 90, "68K", "Lead stage cathode load (+150V at its top)."),
  gnd("GR58", 1700, 1040),
  C("C37", 1790, 940, 0, "250pF", "", "Lead stage output cap."),
  jn("X3", 1860, 940),
  C("C38", 1930, 940, 0, "47pF", "", "In series with the output cap: rolls off the lows of the Lead signal."),
  R("R59", 1930, 880, 0, "6.8M", "Across the 47pF."),
  jn("X4", 2000, 940),
  POT("VR9", 2050, 990, "999K-HD", "Lead", "Lead control (Fender 014038)."),
  gnd("GV9", 2050, 1040),
  jn("X5", 2150, 990),
  block("U2", 2250, 990, "U2", "013556", "Optocoupler (Fender 013556): a light source and a light-dependent resistor. Lit through the pedal, it grounds the Lead signal.", [["a", "L", "LDR"], ["b", "R", "LDR"], ["p", "B", "+"], ["n", "B", "−"]]),
  gnd("GU2", 2320, 1010),
  R("R60", 2250, 1080, 90, "270", "Current-limiting resistor for U2's light source."),
  nl("NEGb", 2250, 1130, 90, NEG),
);
wire("P2b.j", "C36.1", vh);
wire("C36.2", "X1.j");
wire("X1.j", "V3b.G");
wire("V3b.P", "B3i.n");
wire("X1.j", "R56.1");
wire("R56.2", "X2.j", vh);
wire("V3b.K", "R57.1");
wire("R57.2", "X2.j");
wire("X2.j", "R58.1");
wire("R58.2", "GR58.g");
wire("X2.j", "C37.1");
wire("C37.2", "X3.j");
wire("X3.j", "C38.1");
wire("X3.j", "R59.1", vh);
wire("R59.2", "X4.j", hv);
wire("C38.2", "X4.j");
wire("X4.j", "VR9.cw", hv);
wire("VR9.ccw", "GV9.g");
wire("VR9.w", "X5.j");
wire("R15.2", "X5.j", hv);
wire("X5.j", "U2.a");
wire("U2.b", "GU2.g", hv);
wire("U2.n", "R60.1");
wire("R60.2", "NEGb.n");
wire("U2.p", "J8.R", via([2230, 1100], [1350, 1100], [1350, 970]));

/* ---- Mains ---- */
add(
  block("AC", 640, 1680, "AC", "120V 60Hz", "Grounded 3-wire AC cord (Fender 010766), green to the chassis.", [["N", "R", "white"], ["L", "R", "black"], ["E", "R", "green"]]),
  gnd("GAC", 710, 1790),
  jn("A1", 810, 1610),
  jn("A2", 810, 1750),
  block("REC", 840, 1680, "REC", "AC receptacle", "Accessory outlet, 250W maximum, wired across the line ahead of the fuse and switch.", [["a", "T"], ["b", "B"], ["g", "R"]]),
  gnd("GRE", 910, 1710),
  jn("A3", 1010, 1610),
  p("spdt", "GSW", 1040, 1680, 0, { ref: "SW7", value: "Gnd sw.", mirror: true, role: "Ground switch (Fender 010023), three positions with the middle one open: puts the .047µF cap from either side of the mains to the chassis. Omit it in a build with a grounded cord." }),
  C("C40", 1120, 1680, 0, ".047µF", "125V AC", "Ground-switch \"death cap\": leave it out of a modern build with a grounded cord."),
  gnd("GC40", 1170, 1690),
  p("fuse", "FU", 960, 1750, 0, { ref: "F1", value: "4A SLO BLO", role: "Mains fuse, 4A slow-blow (5A on 100V models)." }),
  jn("A4", 1010, 1750),
  p("switch", "SW8", 1190, 1750, 0, { ref: "SW8", value: "A.C.", role: "AC switch (Fender 037960)." }),
  p("xfmr", "PT", 1360, 1680, 0, {
    ref: "T2",
    value: "016315",
    role: "Power transformer (Fender 016315; 016365 on 100V and export models): bias winding (BLK, BRN), high-voltage winding (RED, RED/GRN) with a center tap (RED/YEL), and a 6.3V heater winding (YEL, GRN).",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary" },
      { side: "R", pins: ["BR1", "BR2"], label: "Bias" },
      { side: "R", pins: ["HV1", "CT", "HV2"], label: "HV" },
      { side: "R", pins: ["H1", "H2"], label: "6.3V" },
    ],
  }),
);
wire("AC.N", "A1.j", via([740, 1660], [740, 1610]));
wire("AC.L", "A2.j", via([740, 1680], [740, 1750]));
wire("AC.E", "GAC.g", hv);
wire("REC.a", "A1.j", vh);
wire("REC.b", "A2.j", vh);
wire("REC.g", "GRE.g", hv);
wire("A1.j", "A3.j");
wire("A3.j", "GSW.A");
wire("A2.j", "FU.1");
wire("FU.2", "A4.j");
wire("A4.j", "GSW.B");
wire("A4.j", "SW8.1");
wire("GSW.C", "C40.1");
wire("C40.2", "GC40.g", hv);
wire("A3.j", "PT.P1", via([1260, 1610], [1260, 1670]));
wire("SW8.2", "PT.P2", via([1260, 1750], [1260, 1690]));

/* ---- Bias supply, −6.2V supply and the bias half of the Hi-Lo switch ---- */
add(
  gnd("GBR", 1500, 1620),
  R("R61", 1550, 1480, 0, "22", "Bias supply series resistor."),
  p("diode", "D5", 1640, 1480, 180, { ref: "D5", value: "1A 800V", role: "Bias rectifier." }),
  jn("Y1", 1720, 1480),
  E("C41", 1720, 1530, 270, "70µF", "100V", "First bias filter cap (+ end to ground); −68V here."),
  gnd("GC41", 1720, 1580),
  R("R62", 1800, 1480, 0, "220", "Second bias filter resistor.", "1W"),
  jn("Y2", 1880, 1480),
  E("C42", 1880, 1530, 270, "70µF", "100V", "Second bias filter cap (+ end to ground); −58V here."),
  gnd("GC42", 1880, 1580),
  R("R63", 1980, 1480, 0, "820", "Divider from −58V to −24V.", "2W"),
  jn("Y3", 2060, 1480),
  R("R64", 2150, 1480, 0, "390", "Divider from −24V to the zener.", "1W"),
  jn("Y4", 2230, 1480),
  p("diode", "D6", 2230, 1530, 90, { ref: "D6", value: "6.2V zener", role: "Zener diode (Fender 015003): holds the optocouplers' and equalizer pedal's supply at −6.2V." }),
  gnd("GD6", 2230, 1580),
  nl("NEGc", 2280, 1480, 0, NEG),
  jn("Y5", 1880, 1380),
  R("R65", 1930, 1380, 0, "100K", "Keeps the bias present while S1B changes over."),
  jn("Y6", 1980, 1380),
  nl("NBIb", 1980, 1410, 90, "BIAS"),
  p("spdt", "S1B", 2030, 1380, 0, { ref: "S1B", value: "Hi-Lo", role: "Bias half of the Hi-Lo power switch (Fender 017011). High: −58V. Low: about −24V, for the lower plate voltage. The drawing shows it in Low." }),
);
wire("PT.BR1", "GBR.g", hv);
wire("PT.BR2", "R61.1", via([1460, 1630], [1460, 1480]));
wire("R61.2", "D5.k");
wire("D5.a", "Y1.j");
wire("Y1.j", "C41.-");
wire("C41.+", "GC41.g");
wire("Y1.j", "R62.1");
wire("R62.2", "Y2.j");
wire("Y2.j", "C42.-");
wire("C42.+", "GC42.g");
wire("Y2.j", "R63.1");
wire("R63.2", "Y3.j");
wire("Y3.j", "R64.1");
wire("R64.2", "Y4.j");
wire("Y4.j", "D6.a");
wire("D6.k", "GD6.g");
wire("Y4.j", "NEGc.n");
wire("Y2.j", "Y5.j");
wire("Y5.j", "R65.1");
wire("R65.2", "Y6.j");
wire("Y6.j", "NBIb.n");
wire("Y6.j", "S1B.C");
wire("S1B.B", "Y3.j");
wire("S1B.A", "Y5.j", via([2090, 1370], [2090, 1320], [1880, 1320]));

/* ---- Bridge rectifier, reservoir, standby and Hi-Lo switches ---- */
const cols: [string, number, string, string, string, string][] = [
  ["1", 1660, "D1", "D2", "C43", "C44"],
  ["2", 1900, "D3", "D4", "C45", "C46"],
];
cols.forEach(([n, x, du, dl, cu, cl]) => {
  add(
    p("diode", du, x, 1660, 270, { ref: du, value: "1A 800V", role: "HV bridge rectifier." }),
    p("diode", dl, x, 1780, 270, { ref: dl, value: "1A 800V", role: "HV bridge rectifier." }),
    C(cu, x + 100, 1660, 90, ".002µF", "1KV", "Across a bridge diode: absorbs switching noise."),
    C(cl, x + 100, 1780, 90, ".002µF", "1KV", "Across a bridge diode: absorbs switching noise."),
    jn(`U${n}a`, x, 1620),
    jn(`U${n}b`, x + 100, 1620),
    jn(`H${n}a`, x, 1720),
    jn(`H${n}b`, x + 100, 1720),
    jn(`W${n}a`, x, 1830),
    jn(`W${n}b`, x + 100, 1830),
  );
  wire(`${du}.k`, `U${n}a.j`);
  wire(`${cu}.1`, `U${n}b.j`);
  wire(`${du}.a`, `H${n}a.j`);
  wire(`${cu}.2`, `H${n}b.j`);
  wire(`H${n}a.j`, `H${n}b.j`);
  wire(`${dl}.k`, `H${n}a.j`);
  wire(`${cl}.1`, `H${n}b.j`);
  wire(`${dl}.a`, `W${n}a.j`);
  wire(`${cl}.2`, `W${n}b.j`);
  wire(`U${n}a.j`, `U${n}b.j`);
  wire(`W${n}a.j`, `W${n}b.j`);
});
add(
  gnd("GBG", 2000, 1850),
  jn("Z1", 2110, 1620),
  nl("N510", 2110, 1590, 270, "+510V"),
  E("C47", 2110, 1670, 90, "220µF", "285V", "Reservoir cap, upper of two in series."),
  jn("Z2", 2110, 1750),
  E("C48", 2110, 1800, 90, "220µF", "285V", "Reservoir cap, lower of two in series."),
  gnd("GC48", 2110, 1850),
  jn("Z3", 2210, 1620),
  R("R66", 2210, 1670, 90, "100K", "Voltage-sharing resistor across the upper reservoir cap.", "1W"),
  jn("Z4", 2210, 1750),
  R("R67", 2210, 1800, 90, "100K", "Voltage-sharing resistor across the lower reservoir cap.", "1W"),
  gnd("GR67", 2210, 1850),
  jn("Z5", 2290, 1750),
  p("switch", "S2A", 2320, 1620, 0, { ref: "S2A", value: "Standby", role: "Standby switch (Fender 017011), +510V pole." }),
  p("switch", "S2B", 2350, 1750, 0, { ref: "S2B", value: "Standby", role: "Standby switch, +255V pole." }),
  jn("Z6", 2410, 1620),
  p("spdt", "S1A", 2500, 1680, 0, { ref: "S1A", value: "Hi-Lo", mirror: true, role: "Plate-supply half of the Hi-Lo power switch (Fender 017011). High: +510V on the output tubes. Low: +255V, from the middle of the reservoir string. The drawing shows it in Low." }),
  nl("NCTb", 2560, 1680, 0, "OT CT"),
  R("R68", 2640, 1620, 0, "2700", "Dropping resistor to B+1.", "10W"),
  jn("Z7", 2720, 1620),
  nl("B1a", 2720, 1590, 270, "B+1", VB1),
  R("R69", 2720, 1670, 90, "30K", "Bleeder.", "20W"),
  gnd("GR69", 2720, 1720),
  jn("Z8", 2810, 1620),
  E("C49", 2810, 1670, 90, "20µF", "500V", "B+1 filter cap."),
  gnd("GC49", 2810, 1720),
  R("R70", 2890, 1620, 0, "1K", "Dropping resistor to B+2."),
  jn("Z9", 2970, 1620),
  nl("B2d", 2970, 1590, 270, "B+2", VB2),
  E("C50", 2970, 1670, 90, "20µF", "500V", "B+2 filter cap (phase inverter, V4B)."),
  gnd("GC50", 2970, 1720),
  R("R71", 3050, 1620, 0, "4.7K", "Dropping resistor to B+3.", "1W"),
  jn("Z10", 3130, 1620),
  nl("B3g", 3130, 1590, 270, "B+3", VB3),
  E("C51", 3130, 1670, 90, "20µF", "500V", "B+3 filter cap (preamp, Lead and equalizer stages)."),
  gnd("GC51", 3130, 1720),
);
wire("PT.HV1", "H1a.j", via([1580, 1660], [1580, 1720]));
wire("PT.HV2", "H2a.j", via([1540, 1700], [1540, 1870], [1870, 1870], [1870, 1720]));
wire("PT.CT", "Z5.j", via([1560, 1680], [1560, 1910], [2290, 1910]));
wire("U1b.j", "U2a.j");
wire("W1b.j", "W2a.j");
wire("W2b.j", "GBG.g");
wire("U2b.j", "Z1.j");
wire("Z1.j", "N510.n");
wire("Z1.j", "C47.+");
wire("C47.-", "Z2.j");
wire("Z2.j", "C48.+");
wire("C48.-", "GC48.g");
wire("Z1.j", "Z3.j");
wire("Z3.j", "R66.1");
wire("R66.2", "Z4.j");
wire("Z2.j", "Z4.j");
wire("Z4.j", "R67.1");
wire("R67.2", "GR67.g");
wire("Z4.j", "Z5.j");
wire("Z3.j", "S2A.1");
wire("Z5.j", "S2B.1");
wire("S2A.2", "Z6.j");
wire("Z6.j", "S1A.A", vh);
wire("S2B.2", "S1A.B", via([2430, 1750], [2430, 1690]));
wire("S1A.C", "NCTb.n");
wire("Z6.j", "R68.1");
wire("R68.2", "Z7.j");
wire("Z7.j", "B1a.n");
wire("Z7.j", "R69.1");
wire("R69.2", "GR69.g");
wire("Z7.j", "Z8.j");
wire("Z8.j", "C49.+");
wire("C49.-", "GC49.g");
wire("Z8.j", "R70.1");
wire("R70.2", "Z9.j");
wire("Z9.j", "B2d.n");
wire("Z9.j", "C50.+");
wire("C50.-", "GC50.g");
wire("Z9.j", "R71.1");
wire("R71.2", "Z10.j");
wire("Z10.j", "B3g.n");
wire("Z10.j", "C51.+");
wire("C51.-", "GC51.g");

/* ---- Heaters ---- */
add(
  jn("HA", 1440, 1860),
  R("R72", 1380, 1860, 0, "4.7", "Pilot lamp series resistor (used in some versions)."),
  p("lamp", "PL1", 1290, 1860, 0, { ref: "PL1", value: "Pilot lamp", role: "Pilot lamp on the heater winding." }),
  jn("HA2", 1440, 1950),
  R("R73", 1380, 1950, 0, "4.7", "In series with the hum balance control (used in some versions)."),
  POT("VR10", 1290, 1950, "100", "Hum Balance", "Hum balance control (Fender 028421) across the heater winding, wiper to ground.", 180),
  gnd("GV10", 1290, 1990),
  jn("HB", 1200, 1950),
);
wire("PT.H2", "HA.j", hv);
wire("HA.j", "R72.2");
wire("R72.1", "PL1.2");
wire("PL1.1", "HB.j", hv);
wire("HA.j", "HA2.j");
wire("HA2.j", "R73.2");
wire("R73.1", "VR10.cw");
wire("VR10.w", "GV10.g");
wire("VR10.ccw", "HB.j");
wire("PT.H1", "HB.j", via([1470, 1730], [1470, 2050], [1200, 2050]));

const schematic: Schematic = {
  title: "Fender 140 (drawing 016651)",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 3500, y: 1480, width: 900, text: "Fender notes: voltages read to ground with a VTVM, no signal. All resistors 1/2W ±10%. All capacitors at least 600V. Six-digit numbers are Fender part numbers. When installing new 6L6s, reset the output tube matching control for minimum hum. Boosts are about 9dB at 100Hz and 12dB at 5kHz. CAUTION: 500 volts available. Disconnect the power supply and allow at least 20 seconds for voltages to bleed off before servicing." },
    { id: "a2", x: 3500, y: 1680, width: 900, text: "6.3V heater winding: both ends to all heaters. 100V 50/60Hz models use the same hookup with transformer 016365 and a 5A fuse. Export versions (100 to 260V) use 016365 with a voltage selector, a two-pole AC switch and a 5A fuse, and leave out the ground switch, its .047µF cap and the AC receptacle." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-140",
  name: "140 (140W Lead Amp with Reverb)",
  maker: "Fender",
  family: "140",
  code: "016651",
  era: "Silverface",
  summary:
    "The bigger sibling of the 75, drawn in 1980: a clean path and a cascaded Lead path meet at a mixer stage, followed by an effects loop, pull boosts on the tone controls, Master Volume and Lead Master, and a five-band equalizer built around one triode with real coils. Four 6L6GCs run ultralinear for 140W, with a Hi-Lo switch that halves the plate voltage.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender drawing 016651, \"140W Lead Amp with Reverb, Domestic, Export & Japan\", model 140 Lead Amp (one page, no layout, so this entry has no layout). The scan is small but readable. Check first: the reservoir voltage, almost erased and read as +510V (its midpoint is +255V); the 750µF 3V bypass at V1A; the Lead stage's 250pF, 47pF and 6.8M; two of the equalizer sliders, printed \"50-LT\" and read as 50K like the others; and the extension speaker jack's contact (read as resting on GRN and moving to GRN/YEL with a plug in). The output tube matching control and the sliders are read as tapped pots and drawn as boxes. The drawing shows V6 & 7 and V8 & 9 as one symbol each, with their grid and screen resistors marked (2); all four tubes are drawn here. Each input jack's extra contact is drawn as a separate switch at V1B's grid. The unused contacts of the standby switch are left out. The sheet shows no speaker and marks the two 4.7Ω heater resistors \"used in some versions\".",
  sources: [{ file: "Amps1/Fender/Misc/140.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] }],
  specs: {
    power: "140W",
    preamp: "7025 × 2 (V1, V2), 12AT7 (V3, reverb driver and Lead stage), 12AT7 (V4, equalizer and gain stage), 12AT7 (V5, phase inverter)",
    powerTubes: "4 × 6L6GC (push-pull parallel, ultralinear, fixed bias)",
    rectifier: "Solid-state bridge",
    bias: "fixed",
    controls: "Volume (pull bright), Treble (pull boost), Middle (pull boost), Bass (pull boost), Reverb, Lead, Lead Master, Master Volume, Effects Output Level, five-band equalizer (6200, 2300, 750, 240, 90Hz), Hi-Lo power switch, Output Tubes Matching, Hum Balance",
    speaker: "8Ω minimum, main and extension jacks; no speaker shown",
    difficulty: 5,
    buildHours: "60–80",
    approxCost: "$1100–1700",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 4,
    board: "pcb",
    standby: true,
    reverb: true,
    deathCap: true,
    extraSteps: [
      {
        title: "Bias and −6.2V supplies first",
        body: "Wire and test the bias supply (BRN winding → 22Ω → diode → 70µF, 220Ω, 70µF, then 820Ω, 390Ω and the 6.2V zener) before fitting the 6L6GCs. Confirm about −58V, −24V and −6.2V, and that S1B sends −58V to the grids in High and −24V in Low.",
      },
      {
        title: "Hi-Lo switch",
        body: "S1A and S1B must change together: +510V on the plates with only −24V of bias will destroy the output tubes. Check the switch with a meter in both positions before fitting the tubes, and change it only in standby.",
      },
    ],
    finalNotes: "The supply reaches about +510V. Ground switch and .047µF cap: omit both with a 3-prong cord.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 4,
    adjust: "balance",
    typicalGridBias: "about -58V at the supply in High, -24V in Low",
    typicalPlate: "about +510V in High, +255V in Low",
  }),
  mods: [
    { title: "No ground switch", body: "The amp already has a 3-prong cord: bond its earth to the chassis and remove the ground switch and its .047µF cap (C40). This is a safety upgrade, not a tone mod: do it on every build.", patch: { removeParts: ["GSW", "C40", "GC40"] } },
  ],
  extraBom: standardHardware({
    board: "pcb",
    noval: 5,
    octal: 4,
    knobs: 9,
    footswitch: true,
    extra: [
      { item: "Input jacks with isolated contact", qty: 2 },
      { item: "DPDT switches (Hi-Lo, standby)", qty: 2 },
      { item: "Equalizer coils (Fender 011941, 011942, 011944, 011945, 011946)", qty: 5 },
      { item: "50K center-tapped slide pots", qty: 5 },
      { item: "Optocouplers (Fender 013556)", qty: 2 },
      { item: "Reverb tank", qty: 1 },
      { item: "Reverb transformer 022921", qty: 1 },
    ],
  }),
  schematic,
};

export default entry;
