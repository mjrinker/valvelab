/**
 * Fender Super Twin Reverb: transcribed from Fender drawing 013606, "180 Watt Super Twin
 * Reverb" (Amps1/Fender/Super/SuperTwinBFRev.pdf), voltages as printed.
 *
 * Tube numbers are Fender's; the other reference designators are ours.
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

const T = (id: string, x: number, y: number, value: string, role: string, pins: string, voltages: Record<string, string> = {}) => {
  const [P, G, K] = pins.split(",");
  return p("triode", id, x, y, 0, { ref: id, value, role, pinNums: { P, G, K }, voltages });
};
const POT = (id: string, x: number, y: number, value: string, panel: string, role: string, rot: Rotation = 90, extra: Partial<Part> = {}) =>
  p("pot", id, x, y, rot, { ref: id, value, panel, role, ...extra });

const VB1 = "+500V";
const VB2 = "+395V";
const VB3 = "+350V";
const VB4 = "+290V";

const parts: Part[] = [];
const wires: Wire[] = [];
const add = (...ps: Part[]) => parts.push(...ps);
const wire = (a: string, b: string, extra: Partial<Wire> = {}) => wires.push(w(a, b, extra));
const via = (...pts: [number, number][]): Partial<Wire> => ({ via: pts });
const hv: Partial<Wire> = { route: "hv" };
const vh: Partial<Wire> = { route: "vh" };

/* ---- Inputs, V1a, tone stack, volume, V1b ---- */
add(
  p("jack", "J1", 60, 200, 0, { ref: "J1", value: "Input 1", role: "Input jack 1 (Fender 011028), with an isolated switch contact (drawn at the V1b grid)." }),
  p("jack", "J2", 60, 480, 0, { ref: "J2", value: "Input 2", role: "Input jack 2 (Fender 011028), with an isolated switch contact (drawn at the V1b grid)." }),
  gnd("G1", 100, 240),
  R("R1", 150, 200, 0, "33K", "Input 1 series grid resistor."),
  R("R2", 150, 480, 0, "33K", "Input 2 series grid resistor."),
  jn("NIN", 200, 200),
  jn("NIN2", 200, 480),
  jn("JS2", 100, 530),
  R("R3", 150, 530, 0, "1M", "Input grid-leak."),
  gnd("G2", 100, 560),
  T("V1a", 290, 200, "7025", "First gain stage.", "6,7,8", { P: "+190V", K: "+1.4V" }),
  jn("JK1", 290, 260),
  R("R4", 290, 310, 90, "1500", "V1a cathode resistor."),
  gnd("G3", 290, 350),
  E("C1", 370, 310, 90, "750µF", "3V", "V1a cathode bypass."),
  gnd("G4", 370, 350),
  jn("JP1", 290, 130),
  R("R5", 290, 70, 90, "100K", "V1a plate load.", "1W"),
  nl("NB4a", 290, 30, 270, "B+4", VB4),
  jn("JP1b", 370, 130),
  C("C2", 370, 180, 90, "330pF", "", "From V1a's plate to ground: rolls off the extreme highs."),
  gnd("G5", 370, 220),
  jn("JS", 450, 130),
  R("R6", 450, 190, 90, "100K", "Tone-stack slope resistor."),
  jn("JSX", 450, 250),
  C("C3", 510, 130, 0, "330pF", "", "Treble cap."),
  C("C4", 510, 250, 0, ".1µF", "", "Bass cap."),
  C("C5", 510, 370, 0, ".047µF", "", "Mid cap."),
  POT("VR1", 580, 190, "250K-J", "Treble", "Treble control (Fender 021857)."),
  jn("JT1", 580, 250),
  POT("VR2", 580, 310, "250K-J", "Bass", "Bass control (Fender 021857), wired as a variable resistor."),
  jn("JT2", 580, 370),
  POT("VR3", 580, 430, "10K-J", "Mid", "Mid control (Fender 021899), wired as a variable resistor to ground."),
  gnd("G6", 580, 480),
  POT("VR4", 690, 220, "1M-J", "Volume", "Volume control (Fender 013608)."),
  gnd("G7", 690, 270),
  C("C6", 740, 110, 0, "120pF", "", "Bright cap."),
  p("switch", "SW1", 830, 110, 0, { ref: "SW1", value: "Bright", role: "Pull-on bright switch on the volume control: puts the 120pF across the control's upper section." }),
  jn("JVW", 890, 220),
  p("block", "MUTE", 920, 340, 0, {
    ref: "J1/J2 sw.",
    value: "mute contacts",
    role: "Isolated switch contacts on the two input jacks, in series: with nothing plugged into either jack they ground the volume control's wiper. Plugging into either one opens the path.",
    blockPins: [
      { name: "vol", side: "T", label: "J2" },
      { name: "gnd", side: "B", label: "J1" },
    ],
  }),
  gnd("G8", 890, 400),
  T("V1b", 1060, 220, "7025", "Second gain stage.", "1,2,3", { P: "+215V", K: "+1.3V" }),
  R("R7", 1060, 310, 90, "820", "V1b cathode resistor (not bypassed)."),
  gnd("G9", 1060, 350),
  jn("JP2", 1060, 150),
  R("R8", 1060, 90, 90, "47K", "V1b plate load.", "1W"),
  nl("NB4b", 1060, 50, 270, "B+4", VB4),
  C("C7", 1110, 150, 0, ".022µF", "", "Coupling cap from V1b to the equalizer and reverb drivers."),
);
wire("J1.T", "R1.1");
wire("J1.S", "G1.g", hv);
wire("J2.T", "R2.1");
wire("J2.S", "JS2.j", hv);
wire("JS2.j", "R3.1");
wire("JS2.j", "G2.g");
wire("R3.2", "NIN2.j", hv);
wire("R1.2", "NIN.j");
wire("R2.2", "NIN2.j");
wire("NIN.j", "NIN2.j");
wire("NIN.j", "V1a.G");
wire("V1a.K", "JK1.j");
wire("JK1.j", "R4.1");
wire("R4.2", "G3.g");
wire("JK1.j", "C1.+", hv);
wire("C1.-", "G4.g");
wire("V1a.P", "JP1.j");
wire("JP1.j", "R5.2");
wire("R5.1", "NB4a.n");
wire("JP1.j", "JP1b.j");
wire("JP1b.j", "C2.1");
wire("C2.2", "G5.g");
wire("JP1b.j", "JS.j");
wire("JS.j", "R6.1");
wire("R6.2", "JSX.j");
wire("JS.j", "C3.1");
wire("C3.2", "VR1.cw", hv);
wire("JSX.j", "C4.1");
wire("C4.2", "JT1.j");
wire("JSX.j", "C5.1", vh);
wire("C5.2", "JT2.j");
wire("VR1.ccw", "JT1.j");
wire("JT1.j", "VR2.cw");
wire("VR2.ccw", "JT2.j");
wire("VR2.w", "JT2.j", via([610, 310], [610, 370]));
wire("JT2.j", "VR3.cw");
wire("VR3.w", "JT2.j", via([620, 430], [620, 370]));
wire("VR3.ccw", "G6.g");
wire("VR1.w", "VR4.cw");
wire("VR4.ccw", "G7.g");
wire("VR4.cw", "C6.1", vh);
wire("C6.2", "SW1.1");
wire("SW1.2", "JVW.j", hv);
wire("VR4.w", "JVW.j");
wire("JVW.j", "MUTE.vol");
wire("MUTE.gnd", "G8.g");
wire("JVW.j", "V1b.G");
wire("V1b.K", "R7.1");
wire("R7.2", "G9.g");
wire("V1b.P", "JP2.j");
wire("JP2.j", "R8.2");
wire("R8.1", "NB4b.n");
wire("JP2.j", "C7.1");

/* ---- Equalizer driver (V2) ---- */
add(
  jn("JG2", 150, 840),
  T("V2a", 240, 840, "6CX8", "Equalizer driver (triode section): the plate drives the top of the equalizer pots, the cathode the bottom.", "3,2,1", { P: "+215V", K: "+95V" }),
  jn("JP3", 240, 720),
  R("R9", 240, 660, 90, "22K", "V2 plate load.", "1W"),
  nl("NB4c", 240, 620, 270, "B+4", VB4),
  R("R10", 150, 960, 90, "100K", "V2 grid resistor, returned to the +93V node."),
  jn("JK2", 240, 960),
  R("R11", 310, 960, 0, "470", "V2a cathode bias resistor."),
  jn("J93", 380, 960),
  E("C8", 240, 1040, 90, "25µF", "25V", "Bypasses the 470."),
  jn("J93b", 240, 1140),
  jn("J93c", 380, 1140),
  R("R12", 420, 1140, 0, "22K", "V2 cathode load to ground.", "1W"),
  E("C9", 380, 920, 270, "4µF", "450V", "Couples V2's cathode side (+93V node) to the equalizer's lower line."),
  E("C10", 310, 720, 0, "4µF", "450V", "Couples V2's plate to the equalizer's upper line."),
);
wire("C7.2", "JG2.j", via([1150, 150], [1150, 570], [150, 570]));
wire("JG2.j", "V2a.G");
wire("JG2.j", "R10.1");
wire("R10.2", "J93b.j", vh);
wire("V2a.P", "JP3.j");
wire("JP3.j", "R9.2");
wire("R9.1", "NB4c.n");
wire("JP3.j", "C10.+");
wire("V2a.K", "JK2.j");
wire("JK2.j", "R11.1");
wire("R11.2", "J93.j");
wire("JK2.j", "C8.+");
wire("C8.-", "J93b.j");
wire("J93b.j", "J93c.j");
wire("J93.j", "J93c.j");
wire("J93c.j", "R12.1");
wire("J93.j", "C9.+");

/* ---- Presence and five-band equalizer ---- */
add(
  jn("JD0", 540, 880),
  POT("VR5", 540, 820, "50K-RA", "Presence", "Presence control (Fender 021915, 50K reverse audio), wired as a variable resistor.", 270, { mirror: true }),
  jn("JPR", 470, 820),
  R("R13", 470, 930, 90, "470", "Presence series resistor."),
  C("C11", 470, 1000, 90, ".033µF", "200V", "Presence series cap."),
  p("choke", "L1", 470, 1080, 90, { ref: "L1", value: "011941", role: "Presence inductor (Fender 011941, leads GRN-BLK-BLK)." }),
  jn("JGB", 470, 1140),
  gnd("G10", 470, 1160),
  R("R14", 530, 1140, 0, "33K", "Holds the equalizer's return line at ground."),
);
wire("C9.-", "JD0.j", vh);
wire("JD0.j", "VR5.ccw");
wire("VR5.w", "JPR.j");
wire("VR5.cw", "JPR.j", via([540, 770], [470, 770]));
wire("JPR.j", "R13.1");
wire("R13.2", "C11.1");
wire("C11.2", "L1.1");
wire("L1.2", "JGB.j");
wire("R12.2", "JGB.j");
wire("JGB.j", "G10.g");
wire("JGB.j", "R14.1");

const bands: [string, string, string, string, string, boolean][] = [
  ["2300Hz", ".047µF", "200V", "011942", "BRN-BLK-BRN", true],
  ["1250Hz", ".082µF", "200V", "011943", "RD-BLK-BRN", true],
  ["485Hz", ".22µF", "200V", "011944", "GRN-BLK-BRN", false],
  ["235Hz", ".47µF", "200V", "011945", "BRN-BLK-RD", false],
  ["100Hz", "1.0µF", "100V", "011946", "RD-GRN-RD", false],
];
let top = "C10.-";
let drive = "JD0.j";
let ret = "R14.2";
bands.forEach(([hz, cv, cr, part, leads, capFirst], i) => {
  const cx = 700 + i * 190;
  const n = i + 1;
  const vr = `VR${5 + n}`;
  const cid = `C${11 + n}`;
  const lid = `L${1 + n}`;
  const last = i === bands.length - 1;
  add(
    ...(last ? [] : [jn(`JQ${n}`, cx - 20, 720), jn(`JD${n}`, cx - 20, 880)]),
    p("block", vr, cx, 800, 0, {
      ref: vr,
      value: "50K-LT",
      panel: hz,
      role: `${hz} equalizer level (Fender 011919, 50K linear with a center tap): the tap goes to the return line, the wiper to the band's series cap and inductor.`,
      blockPins: [
        { name: "top", side: "T", label: "top" },
        { name: "bot", side: "B", label: "bot" },
        { name: "w", side: "L", label: "wiper" },
        { name: "tap", side: "R", label: "tap" },
      ],
    }),
    C(cid, cx - 60, capFirst ? 960 : 1070, 90, cv, cr, `${hz} band series cap.`),
    p("choke", lid, cx - 60, capFirst ? 1050 : 960, 90, { ref: lid, value: part, role: `${hz} band inductor (Fender ${part}, leads ${leads}).` }),
    jn(`JE${n}`, cx - 60, 1140),
    jn(`JEt${n}`, cx + 60, 1140),
  );
  const [first, second] = capFirst ? [cid, lid] : [lid, cid];
  const q = last ? `${vr}.top` : `JQ${n}.j`;
  const d = last ? `${vr}.bot` : `JD${n}.j`;
  wire(top, q, hv);
  wire(drive, d, hv);
  if (!last) {
    wire(q, `${vr}.top`);
    wire(d, `${vr}.bot`);
  }
  wire(`${vr}.w`, `${first}.1`);
  wire(`${first}.2`, `${second}.1`);
  wire(`${second}.2`, `JE${n}.j`);
  wire(ret, `JE${n}.j`);
  wire(`JE${n}.j`, `JEt${n}.j`);
  wire(`${vr}.tap`, `JEt${n}.j`);
  top = i === 2 ? "JEQ.j" : q;
  if (i === 2) {
    add(jn("JEQ", 1200, 720));
    wire(q, "JEQ.j");
  }
  drive = d;
  ret = `JEt${n}.j`;
});
add(
  E("C80", 1520, 1190, 90, "5µF", "50V", "Couples the equalizer's return line to the pedal jack, so switching makes no pop."),
  jn("JPD", 1520, 1240),
  R("R80", 1520, 1290, 90, "470K", "Keeps the 5µF charged when the pedal is open."),
  gnd("G40", 1520, 1330),
  p("jacksw", "J3", 1650, 1240, 0, { ref: "J3", value: "Eq. pedal", mirror: true, role: "Foot pedal jack for the equalizer (Fender 068270): with no plug its switch grounds the return line; an open pedal lifts it and turns the equalizer off." }),
  gnd("G11", 1620, 1290),
);
wire("JEt5.j", "C80.+");
wire("C80.-", "JPD.j");
wire("JPD.j", "R80.1");
wire("R80.2", "G40.g");
wire("JPD.j", "J3.T");
wire("J3.SW", "J3.S", via([1600, 1220], [1600, 1260]));
wire("J3.S", "G11.g");

/* ---- Equalizer recovery (V3c), distortion stage (V3a) and output level ---- */
add(
  C("C17", 1200, 650, 90, ".1µF", "200V", "Couples the equalizer's upper line to V3c."),
  R("R15", 1200, 560, 90, "33K", "Series resistor into V3c's grid network."),
  jn("JM", 1200, 480),
  jn("JM2", 1290, 480),
  R("R16", 1290, 530, 90, "1.8K", "Lower leg of V3c's grid divider."),
  gnd("G12", 1290, 570),
  R("R83", 1350, 480, 0, "33K", "Feeds V3c's negative grid bias."),
  jn("JBF", 1400, 480),
  E("C18", 1400, 530, 270, "5µF", "50V", "Filters V3c's bias."),
  gnd("G14", 1400, 570),
  R("R17", 1450, 480, 0, "10K", "Feeds V3c's bias from the switched bias node."),
  nl("NDS1", 1490, 480, 0, "DIST"),
  R("R84", 1200, 310, 90, "12K", "From the grid divider to V3c's grid; the reverb mixes in at the top."),
  jn("JG3", 1200, 220),
  T("V3c", 1400, 220, "6C10", "Recovery stage after the equalizer; the reverb joins here. Cathode grounded, bias on the grid.", "10,9,4", { P: "+250V" }),
  gnd("G13", 1400, 280),
  jn("JP4", 1400, 150),
  R("R18", 1400, 90, 90, "47K", "V3c plate load."),
  nl("NB4d", 1400, 50, 270, "B+4", VB4),
  C("C19", 1470, 150, 0, ".047µF", "", "Coupling cap to the distortion stage."),
  jn("JG4", 1570, 220),
  T("V3a", 1660, 220, "6C10", "Cathode follower. With the distortion switch on, its bias is shifted so it clips.", "2,11,3", { K: "+3.5V" }),
  nl("NB4e", 1660, 150, 270, "B+4", VB4),
  jn("JK4", 1660, 280),
  R("R19", 1570, 320, 90, "68K", "V3a grid resistor, to the distortion control."),
  C("C81", 1510, 320, 90, ".0047µF", "", "Across the 68K: passes the highs to the distortion control."),
  jn("JVD", 1570, 390),
  R("R20", 1660, 350, 90, "4.7K", "V3a cathode bias resistor."),
  E("C20", 1740, 350, 90, "25µF", "25V", "Bypasses the 4.7K."),
  jn("JN6", 1660, 420),
  jn("JN6b", 1740, 420),
  POT("VR11", 1610, 420, "100K-L", "Distortion", "Distortion control (Fender 012561, 100K linear, with switch S1): the wiper picks between V3a's grid side and its cathode side.", 180),
  R("R21", 1660, 520, 90, "2.2K", "From V3a's cathode network toward the bias-shift node."),
  p("diode", "D7", 1740, 520, 90, { ref: "D7", value: "035604", role: "Diode (Fender 035604) across the 2.2K." }),
  jn("JLT", 1660, 570),
  p("choke", "L7", 1660, 620, 90, { ref: "L7", value: "011944", role: "Inductor (Fender 011944) in V3a's cathode path: shapes the distortion's tone." }),
  jn("JN1", 1660, 680),
  jn("JDD", 1600, 680),
  p("diode", "D6", 1600, 730, 90, { ref: "D6", value: "035604", role: "Clamp diode (Fender 035604) from the bias-shift node to ground; it conducts with the distortion on." }),
  gnd("G15", 1600, 770),
  R("R22", 1540, 680, 0, "470K", "Pulls the bias-shift node up toward B+4."),
  nl("NB4f", 1480, 680, 180, "B+4", VB4),
  R("R23", 1730, 680, 0, "22K", "From the switched bias voltage to V3a's bias-shift node."),
  jn("JX", 1820, 680),
  R("R24", 1820, 740, 90, "4.7K", "Pulls the switched bias down when S1 is on."),
  p("switch", "S1", 1820, 830, 90, { ref: "S1", value: "Distortion", role: "Switch S1 on the distortion control: closed turns the distortion on (the switched bias goes from -30V to -11V)." }),
  p("jacksw", "J4", 1910, 900, 0, { ref: "J4", value: "Dist. pedal (tip)", mirror: true, role: "Foot pedal jack for distortion and volume boost (Fender 013171, stereo), tip contact: with no plug its switch grounds S1; an open pedal turns the distortion off." }),
  gnd("G16", 1880, 950),
  p("jack", "J4R", 1880, 1040, 0, { ref: "J4", value: "Boost (ring)", role: "The same stereo pedal jack's ring contact: the pedal grounds the feedback node, which removes the negative feedback and boosts the volume." }),
  gnd("G42", 1910, 1080),
  E("C21", 1900, 730, 270, "5µF", "50V", "Filters the switched bias voltage, so the change is gradual."),
  jn("JX2", 1900, 680),
  nl("NDS2", 1900, 640, 270, "DIST"),
  gnd("G17", 1900, 770),
  R("R25", 1960, 680, 0, "15K", "Feeds the switched bias from the -61V supply."),
  nl("NBS1", 2020, 680, 0, "BIAS"),
  C("C22", 1840, 330, 90, ".047µF", "200V", "Couples the distortion control's wiper to the output level control."),
  POT("VR12", 1960, 240, "100K-L", "Output Level", "Output level control (Fender 021873), the amp's master volume."),
  gnd("G18", 1960, 290),
);
wire("JEQ.j", "C17.2");
wire("C17.1", "R15.2");
wire("R15.1", "JM.j");
wire("JM.j", "JM2.j");
wire("JM2.j", "R16.1");
wire("R16.2", "G12.g");
wire("JM2.j", "R83.1");
wire("R83.2", "JBF.j");
wire("JBF.j", "C18.-");
wire("C18.+", "G14.g");
wire("JBF.j", "R17.1");
wire("R17.2", "NDS1.n");
wire("JM.j", "R84.2");
wire("R84.1", "JG3.j");
wire("JG3.j", "V3c.G");
wire("V3c.K", "G13.g");
wire("V3c.P", "JP4.j");
wire("JP4.j", "R18.2");
wire("R18.1", "NB4d.n");
wire("JP4.j", "C19.1");
wire("C19.2", "JG4.j", hv);
wire("JG4.j", "V3a.G");
wire("JG4.j", "R19.1");
wire("JG4.j", "C81.1", hv);
wire("R19.2", "JVD.j");
wire("C81.2", "JVD.j", vh);
wire("JVD.j", "VR11.ccw", vh);
wire("V3a.P", "NB4e.n");
wire("V3a.K", "JK4.j");
wire("JK4.j", "R20.1");
wire("R20.2", "JN6.j");
wire("JK4.j", "C20.+", hv);
wire("C20.-", "JN6b.j");
wire("JN6b.j", "JN6.j");
wire("JN6b.j", "D7.a");
wire("D7.k", "JLT.j", vh);
wire("VR11.cw", "JN6.j");
wire("VR11.w", "C22.2", via([1610, 460], [1840, 460]));
wire("C22.1", "VR12.cw", via([1840, 190], [1960, 190]));
wire("VR12.ccw", "G18.g");
wire("JN6.j", "R21.1");
wire("R21.2", "JLT.j");
wire("JLT.j", "L7.1");
wire("L7.2", "JN1.j");
wire("JN1.j", "JDD.j");
wire("JDD.j", "D6.a");
wire("D6.k", "G15.g");
wire("JDD.j", "R22.2");
wire("R22.1", "NB4f.n");
wire("JN1.j", "R23.1");
wire("R23.2", "JX.j");
wire("JX.j", "R24.1");
wire("R24.2", "S1.1");
wire("S1.2", "J4.T", vh);
wire("J4.SW", "J4.S", via([1860, 880], [1860, 920]));
wire("J4.S", "G16.g");
wire("JF2.j", "J4R.T", via([2000, 500], [2000, 1040]));
wire("J4R.S", "G42.g");
wire("JX.j", "JX2.j");
wire("JX2.j", "NDS2.n");
wire("JX2.j", "C21.-");
wire("C21.+", "G17.g");
wire("JX2.j", "R25.1");
wire("R25.2", "NBS1.n");

/* ---- Reverb: driver (V2b), transformer, tank, recovery (V3b) and Reverb control ---- */
add(
  C("C82", 160, 1500, 0, ".0005µF", "", "Feeds V1b's signal to the reverb driver."),
  jn("JGR", 220, 1500),
  R("R85", 220, 1560, 90, "1M", "Reverb driver grid resistor."),
  gnd("G43", 220, 1600),
  p("pentode", "V2b", 320, 1500, 0, { ref: "V2b", value: "6CX8", role: "Reverb driver (pentode section).", pinNums: { P: "9", G1: "7", G2: "8", K: "6" }, voltages: { P: "+335V", G2: "+105V", K: "+3.0V" } }),
  jn("JSR", 410, 1490),
  R("R86", 410, 1350, 90, "100K", "Reverb driver screen resistor.", "1W"),
  nl("NB4h", 410, 1310, 270, "B+4", VB4),
  C("C83", 410, 1550, 90, ".022µF", "", "Reverb driver screen bypass."),
  gnd("G44", 410, 1590),
  jn("JCT", 500, 1410),
  C("C84", 500, 1510, 90, "560pF", "3KV", "From the reverb driver's plate to its cathode."),
  jn("JKR", 320, 1630),
  R("R87", 320, 1690, 90, "270", "Reverb driver cathode resistor, returned to the reverb transformer's secondary for local feedback."),
  p("xfmr", "TR4", 660, 1420, 0, {
    ref: "TR4",
    value: "022921",
    role: "Reverb driver transformer (Fender 022921): primary BLU to the plate and RED to the supply (marked +360V), secondary GRN and BLK to the reverb unit input.",
    windings: [
      { side: "L", pins: ["P", "B"], label: "Primary" },
      { side: "R", pins: ["S1", "S2"], label: "Sec." },
    ],
  }),
  nl("NB3r", 590, 1460, 90, "B+3", VB3),
  gnd("G45", 730, 1460),
  jn("JTS", 750, 1410),
  p("block", "TANK", 860, 1410, 0, {
    ref: "TANK",
    value: "Reverb unit",
    role: "Spring reverb unit, connected by shielded cables with their shields grounded.",
    blockPins: [
      { name: "in", side: "L", label: "input" },
      { name: "out", side: "R", label: "output" },
    ],
  }),
  jn("JRV", 970, 1410),
  jn("JRVb", 1050, 1410),
  R("R88", 970, 1470, 90, "220K", "Recovery grid resistor."),
  gnd("G46", 970, 1510),
  C("C85", 1050, 1470, 90, ".0022µF", "", "Across the recovery grid resistor."),
  gnd("G47", 1050, 1510),
  T("V3b", 1130, 1410, "6C10", "Reverb recovery stage.", "5,7,6", { P: "+190V", K: "+1.5V" }),
  jn("JKB", 1130, 1470),
  R("R89", 1130, 1530, 90, "1500", "Recovery stage cathode resistor."),
  gnd("G48", 1130, 1570),
  E("C86", 1210, 1530, 90, "25µF", "25V", "Recovery stage cathode bypass."),
  gnd("G49", 1210, 1570),
  jn("JPB", 1130, 1340),
  R("R90", 1130, 1280, 90, "100K", "Recovery stage plate load."),
  nl("NB4i", 1130, 1240, 270, "B+4", VB4),
  C("C87", 1200, 1340, 0, ".005µF", "", "Recovery output cap to the Reverb control."),
  POT("VR15", 1290, 1400, "100K-L", "Reverb", "Reverb control (Fender 021873, 100K linear)."),
  gnd("G50", 1290, 1450),
  jn("JRW", 1350, 1400),
  C("C88", 1350, 1350, 90, ".0022µF", "", "From the Reverb control's wiper toward V3c's grid."),
  R("R91", 1350, 1280, 90, "47K", "Reverb mixing resistor into V3c's grid."),
  p("jack", "J7", 1440, 1400, 0, { ref: "J7", value: "Reverb pedal", mirror: true, role: "Foot pedal jack for the reverb (Fender 021956): the pedal grounds the Reverb control's wiper." }),
  gnd("G51", 1410, 1440),
);
wire("JG2.j", "C82.1", via([100, 840], [100, 1500]));
wire("C82.2", "JGR.j");
wire("JGR.j", "R85.1");
wire("R85.2", "G43.g");
wire("JGR.j", "V2b.G1");
wire("V2b.P", "JCT.j", vh);
wire("JCT.j", "TR4.P");
wire("JCT.j", "C84.1");
wire("C84.2", "JKR.j", vh);
wire("V2b.G2", "JSR.j");
wire("JSR.j", "R86.2");
wire("R86.1", "NB4h.n");
wire("JSR.j", "C83.1");
wire("C83.2", "G44.g");
wire("V2b.K", "JKR.j");
wire("JKR.j", "R87.1");
wire("R87.2", "JTS.j", via([320, 1740], [750, 1740]));
wire("TR4.B", "NB3r.n", hv);
wire("TR4.S1", "JTS.j");
wire("TR4.S2", "G45.g", hv);
wire("JTS.j", "TANK.in");
wire("TANK.out", "JRV.j");
wire("JRV.j", "R88.1");
wire("R88.2", "G46.g");
wire("JRV.j", "JRVb.j");
wire("JRVb.j", "C85.1");
wire("C85.2", "G47.g");
wire("JRVb.j", "V3b.G");
wire("V3b.K", "JKB.j");
wire("JKB.j", "R89.1");
wire("R89.2", "G48.g");
wire("JKB.j", "C86.+", hv);
wire("C86.-", "G49.g");
wire("V3b.P", "JPB.j");
wire("JPB.j", "R90.2");
wire("R90.1", "NB4i.n");
wire("JPB.j", "C87.1");
wire("C87.2", "VR15.cw", hv);
wire("VR15.ccw", "G50.g");
wire("VR15.w", "JRW.j");
wire("JRW.j", "J7.T");
wire("J7.S", "G51.g");
wire("JRW.j", "C88.2");
wire("C88.1", "R91.2");
wire("R91.1", "JG3.j", via([1350, 1200], [1180, 1200], [1180, 220]));

/* ---- Phase inverter (12AX7A, V4) ---- */
add(
  C("C23", 2020, 240, 0, ".022µF", "", "Coupling cap into the phase inverter."),
  jn("JGu", 2200, 240),
  R("R26", 2200, 320, 90, "330K", "Phase-inverter grid resistor."),
  jn("JT", 2200, 380),
  R("R27", 2200, 440, 90, "330K", "Phase-inverter grid resistor."),
  jn("JGl", 2200, 500),
  T("V4b", 2280, 240, "12AX7A", "Long-tailed-pair phase inverter, driven half.", "1,2,3", { P: "+270V", K: "+85V" }),
  T("V4a", 2280, 500, "12AX7A", "Long-tailed-pair phase inverter, other half.", "6,7,8", { P: "+270V", K: "+85V" }),
  R("R28", 2290, 380, 0, "2.7K", "Phase-inverter cathode resistor (sets the grid bias)."),
  jn("JC", 2360, 380),
  R("R29", 2130, 380, 0, "120K", "Phase-inverter tail resistor."),
  jn("JF", 2070, 380),
  C("C24", 2130, 500, 0, ".1µF", "200V", "Ties the lower grid to the feedback node for AC."),
  jn("JF2", 2070, 500),
  R("R30", 2070, 560, 90, "100", "Bottom of the tail; the negative feedback is injected across it."),
  gnd("G19", 2070, 610),
  R("R45", 2700, 20, 0, "820", "Negative-feedback resistor, from the speaker output to the phase inverter's tail.", "1W"),
  jn("JPu", 2420, 200),
  R("R31", 2420, 260, 90, "220K", "Phase-inverter plate load, driven half."),
  jn("JB3p", 2420, 330),
  nl("NB3a", 2450, 330, 0, "B+3", VB3),
  R("R32", 2420, 400, 90, "220K", "Phase-inverter plate load, other half."),
  jn("JPl", 2420, 460),
);
wire("VR12.w", "C23.1");
wire("C23.2", "JGu.j");
wire("JGu.j", "V4b.G");
wire("JGu.j", "R26.1");
wire("R26.2", "JT.j");
wire("JT.j", "R27.1");
wire("R27.2", "JGl.j");
wire("JGl.j", "V4a.G");
wire("JT.j", "R28.1");
wire("R28.2", "JC.j");
wire("V4b.K", "JC.j", via([2280, 300], [2360, 300]));
wire("V4a.K", "JC.j", via([2280, 560], [2360, 560]));
wire("JT.j", "R29.2");
wire("R29.1", "JF.j");
wire("JGl.j", "C24.2");
wire("C24.1", "JF2.j");
wire("JF.j", "JF2.j");
wire("JF2.j", "R30.1");
wire("R30.2", "G19.g");
wire("JF.j", "R45.1", vh);
wire("R45.2", "JS4.j", hv);
wire("V4b.P", "JPu.j");
wire("JPu.j", "R31.1");
wire("R31.2", "JB3p.j");
wire("JB3p.j", "NB3a.n");
wire("JB3p.j", "R32.1");
wire("R32.2", "JPl.j");
wire("V4a.P", "JPl.j");

/* ---- Cathode-follower drivers (12AT7, V5) ---- */
const drivers: [string, string, string, number, number, string][] = [
  ["V5b", "1,2,3", "JPu", 200, 0, "A"],
  ["V5a", "6,7,8", "JPl", 600, 1, "B"],
];
drivers.forEach(([v, pins, from, y, i, side]) => {
  const n = i * 3;
  const what = i ? "lower" : "upper";
  const [cc, co] = [`C${25 + i * 2}`, `C${26 + i * 2}`];
  const [rg, rk, rl, rb] = [`R${33 + n + i}`, `R${34 + n + i}`, `R${35 + n + i}`, `R${36 + n + i}`];
  add(
    C(cc, 2510, y, 0, ".022µF", "", `Coupling cap from the phase inverter to ${v}.`),
    jn(`JG${v}`, 2590, y),
    T(v, 2670, y, "12AT7", `Cathode follower driving the ${what} bank of 6L6GCs.`, pins, { K: "+75V" }),
    nl(`NB2${v}`, 2670, y - 80, 270, "B+2", VB2),
    R(rg, 2590, y + 80, 90, "470K", `${v} grid resistor, returned to its cathode load.`),
    R(rk, 2670, y + 100, 90, "2.2K", `${v} bias resistor.`),
    jn(`JO${v}`, 2670, y + 160),
    jn(`JL${v}`, 2590, y + 160),
    R(rl, 2590, y + 220, 90, "33K", `${v} cathode load to ground; +70V at the top.`),
    gnd(`GL${v}`, 2590, y + 270),
    C(co, 2750, y + 160, 0, ".22µF", "200V", `Couples ${v} to the ${what} bank's grids.`),
    jn(`JB${v}`, 2830, y + 160),
    R(rb, 2830, y + 220, 90, "33K", `Grid resistor for the ${what} bank, to one end of the balance pot.`),
    nl(`NBI${side}`, 2810, y + 270, 180, `BIAS ${side}`),
  );
  wire(`${from}.j`, `${cc}.1`, vh);
  wire(`${cc}.2`, `JG${v}.j`);
  wire(`JG${v}.j`, `${v}.G`);
  wire(`JG${v}.j`, `${rg}.1`);
  wire(`${rg}.2`, `JL${v}.j`);
  wire(`${v}.P`, `NB2${v}.n`);
  wire(`${v}.K`, `${rk}.1`);
  wire(`${rk}.2`, `JO${v}.j`);
  wire(`JL${v}.j`, `JO${v}.j`);
  wire(`JL${v}.j`, `${rl}.1`);
  wire(`${rl}.2`, `GL${v}.g`);
  wire(`JO${v}.j`, `${co}.1`);
  wire(`${co}.2`, `JB${v}.j`);
  wire(`JB${v}.j`, `${rb}.1`);
  wire(`${rb}.2`, `NBI${side}.n`, vh);
});

/* ---- Output stage (6 x 6L6GC, V6-V11), screens on the output transformer's taps ---- */
["V6", "V7", "V8", "V9", "V10", "V11"].forEach((v, i) => {
  const lower = i >= 3;
  const c = i % 3;
  const x = 3060 + c * 220;
  const y = lower ? 700 : 300;
  const s = lower ? "l" : "u";
  const last = c === 2;
  const [rg, rs] = [`R${46 + i}`, `R${52 + i}`];
  add(
    R(rg, x - 80, y, 0, "1500", `Grid stopper, ${v}.`),
    p("pentode", v, x, y, 0, { ref: v, value: "6L6GC", role: `Output tube, ${lower ? "lower" : "upper"} bank of three in parallel; fixed bias, cathode grounded.`, pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
    gnd(`GK${v}`, x, y + 50),
    R(rs, x + 70, y - 60, 90, "470", `Screen resistor, ${v}, to the output transformer's screen tap.`, "1W"),
    ...(last ? [] : [jn(`JG${s}${c}`, x - 120, y + 100)]),
    ...(c === 0 ? [] : [jn(`JPL${s}${c}`, x, y - 140)]),
    ...(c === 0 ? [] : [jn(`JSC${s}${c}`, x + 70, y - 100)]),
  );
  const prev = c === 0 ? `JB${lower ? "V5a" : "V5b"}.j` : `JG${s}${c - 1}.j`;
  if (last) wire(prev, `${rg}.1`, via([x - 120, y + 100], [x - 120, y]));
  else {
    wire(prev, `JG${s}${c}.j`, c === 0 ? hv : {});
    wire(`JG${s}${c}.j`, `${rg}.1`, vh);
  }
  wire(`${rg}.2`, `${v}.G1`);
  wire(`${v}.K`, `GK${v}.g`);
  wire(`${v}.G2`, `${rs}.2`, hv);
  if (c === 0) {
    wire(`${v}.P`, `JPL${s}1.j`, vh);
    wire(`${rs}.1`, `JSC${s}1.j`, vh);
  } else {
    wire(`${v}.P`, `JPL${s}${c}.j`);
    wire(`${rs}.1`, `JSC${s}${c}.j`);
    if (c === 1) {
      wire(`JPL${s}1.j`, `JPL${s}2.j`);
      wire(`JSC${s}1.j`, `JSC${s}2.j`);
    }
  }
});
add(
  p("xfmr", "OT", 3800, 430, 0, {
    ref: "TR3",
    value: "012413",
    role: "Output transformer TR3 (Fender 012413): plates on BLU and BRN, the screens on taps BLU/WHT and BRN/WHT (ultralinear), center tap RED to +500V; 4 ohm total load.",
    windings: [
      { side: "L", pins: ["BLU", "BLUWHT", "RED", "BRNWHT", "BRN"], label: "Primary" },
      { side: "R", pins: ["GRN", "BLK"], label: "Sec." },
    ],
  }),
  nl("NB1a", 3730, 430, 180, "B+1", VB1),
  gnd("G20", 3860, 480),
  jn("JS1", 3890, 420),
  jn("JS4", 3890, 240),
  R("R81", 3950, 240, 0, "2.2K", "Line-output divider, upper part."),
  jn("JLO", 4010, 240),
  R("R82", 4010, 290, 90, "270", "Line-output divider, lower part."),
  gnd("G41", 4010, 330),
  p("jack", "J5", 4120, 240, 0, { ref: "J5", value: "Line/Rec.", mirror: true, role: "Output jack for line or recording (Fender 021956)." }),
  gnd("G21", 4090, 280),
  p("jacksw", "J6", 3990, 420, 0, { ref: "J6", value: "Spkr.", mirror: true, role: "Speaker jack (Fender 010699); its switch shorts the output with no plug. Total load 4 ohms." }),
  gnd("G22", 3960, 470),
);
wire("JPLu2.j", "OT.BLU", via([3700, 160], [3700, 390]));
wire("JSCu2.j", "OT.BLUWHT", via([3680, 200], [3680, 410]));
wire("JSCl2.j", "OT.BRNWHT", via([3680, 600], [3680, 450]));
wire("JPLl2.j", "OT.BRN", via([3700, 560], [3700, 470]));
wire("NB1a.n", "OT.RED");
wire("OT.BLK", "G20.g", hv);
wire("OT.GRN", "JS1.j");
wire("JS1.j", "JS4.j");
wire("JS4.j", "R81.1");
wire("R81.2", "JLO.j");
wire("JLO.j", "R82.1");
wire("R82.2", "G41.g");
wire("JLO.j", "J5.T");
wire("J5.S", "G21.g");
wire("JS1.j", "J6.T");
wire("J6.SW", "J6.S", via([3940, 400], [3940, 440]));
wire("J6.S", "G22.g");

/* ---- Mains ---- */
add(
  p("block", "AC", 2060, 1100, 0, {
    ref: "AC",
    value: "120V 60Hz",
    role: "Grounded 3-wire AC cord, green to the chassis.",
    blockPins: [
      { name: "N", side: "R", label: "white" },
      { name: "L", side: "R", label: "black" },
      { name: "E", side: "R", label: "green" },
    ],
  }),
  gnd("G23", 2130, 1210),
  jn("JN", 2230, 1030),
  jn("JL", 2230, 1170),
  p("block", "REC", 2260, 1100, 0, {
    ref: "REC",
    value: "AC receptacle",
    role: "Accessory outlet (Fender 023737), wired across the line ahead of the fuse and switch.",
    blockPins: [
      { name: "a", side: "T" },
      { name: "b", side: "B" },
      { name: "g", side: "R" },
    ],
  }),
  gnd("G24", 2330, 1130),
  jn("JNg", 2400, 1030),
  jn("JLg", 2400, 1170),
  p("spdt", "GSW", 2430, 1100, 0, { ref: "SW3", value: "Gnd sw.", mirror: true, role: "Ground switch (Fender 010023): puts the .047µF cap from either side of the mains to the chassis. Omit it in a build with a grounded cord." }),
  C("C60", 2520, 1100, 0, ".047µF", "125V", "Ground-switch \"death cap\": leave it out of a modern build with a grounded cord."),
  gnd("G25", 2570, 1120),
  p("fuse", "F1", 2470, 1170, 0, { ref: "F1", value: "6¼A 125V", role: "Mains fuse (3A 250V for the 210/250V connection)." }),
  p("fuse", "F2", 2550, 1170, 0, { ref: "F2", value: "Thermal", role: "Thermal fuse inside the power transformer (YEL leads)." }),
  p("fuse", "F3", 2630, 1170, 0, { ref: "F3", value: "Thermal", role: "Separate thermal fuse (Fender 013146), used in some versions." }),
  p("switch", "SW4", 2710, 1170, 0, { ref: "SW4", value: "Power", role: "Power switch (Fender 010703)." }),
  jn("JH1", 2780, 1170),
  jn("JH2", 2820, 1130),
  p("xfmr", "PT", 2900, 1150, 0, {
    ref: "TR1",
    value: "012405",
    role: "Power transformer (Fender 012405): two 120V primaries in parallel (in series for 210/250V), 190V-0-190V HV winding, 60V bias winding, 6.5V winding for the 6L6GC and 6CX8 heaters and 6.1V winding for the rest.",
    windings: [
      { side: "L", pins: ["RB", "GB"], label: "Pri. 1" },
      { side: "L", pins: ["YB", "BK"], label: "Pri. 2" },
      { side: "R", pins: ["HV1", "CT", "HV2"], label: "HV" },
      { side: "R", pins: ["B1", "B2"], label: "60V" },
      { side: "R", pins: ["H1", "H2"], label: "6.5V" },
      { side: "R", pins: ["W1", "W2"], label: "6.1V" },
    ],
  }),
);
wire("AC.N", "JN.j", via([2160, 1080], [2160, 1030]));
wire("AC.L", "JL.j", via([2160, 1100], [2160, 1170]));
wire("AC.E", "G23.g");
wire("REC.a", "JN.j");
wire("REC.b", "JL.j");
wire("REC.g", "G24.g", hv);
wire("JN.j", "JNg.j");
wire("JL.j", "JLg.j");
wire("JNg.j", "GSW.A");
wire("JLg.j", "GSW.B");
wire("GSW.C", "C60.1");
wire("C60.2", "G25.g", hv);
wire("JLg.j", "F1.1");
wire("F1.2", "F2.1");
wire("F2.2", "F3.1");
wire("F3.2", "SW4.1");
wire("SW4.2", "JH1.j");
wire("JH1.j", "PT.RB", vh);
wire("JH1.j", "PT.YB", via([2800, 1170], [2800, 1160]));
wire("JNg.j", "JH2.j", hv);
wire("JH2.j", "PT.GB");
wire("JH2.j", "PT.BK", vh);

/* ---- Bridge rectifier ---- */
const bridge: [string, number, number, string][] = [
  ["HV1", 3080, 1050, "A"],
  ["HV2", 3280, 1090, "B"],
];
bridge.forEach(([pin, x, yn, s], i) => {
  const [du, dl, cu, cl] = [`D${1 + i * 2}`, `D${2 + i * 2}`, `C${30 + i * 2}`, `C${31 + i * 2}`];
  add(
    p("diode", du, x, 1000, 270, { ref: du, value: "1A 800V", role: "Bridge rectifier diode (Fender 026730, 1A 800V)." }),
    p("diode", dl, x, 1140, 270, { ref: dl, value: "1A 800V", role: "Bridge rectifier diode (Fender 026730, 1A 800V)." }),
    C(cu, x + 80, 1000, 90, ".002µF", "1KV", `Across ${du}, against switching noise.`),
    C(cl, x + 80, 1140, 90, ".002µF", "1KV", `Across ${dl}, against switching noise.`),
    jn(`JHV${s}`, x, yn),
    jn(`JHC${s}`, x + 80, yn),
    jn(`JR${s}`, x + 80, 950),
    gnd(`GD${s}`, x, 1180),
    gnd(`GC${s}`, x + 80, 1180),
  );
  wire(`PT.${pin}`, `JHV${s}.j`);
  wire(`JHV${s}.j`, `JHC${s}.j`);
  wire(`${du}.a`, `JHV${s}.j`);
  wire(`${dl}.k`, `JHV${s}.j`);
  wire(`${dl}.a`, `GD${s}.g`);
  wire(`${cu}.2`, `JHC${s}.j`);
  wire(`${cl}.1`, `JHC${s}.j`);
  wire(`${cl}.2`, `GC${s}.g`);
  wire(`${cu}.1`, `JR${s}.j`);
});
add(jn("JRC", 3280, 950));
wire("D1.k", "JRA.j", vh);
wire("JRA.j", "JRC.j");
wire("D3.k", "JRC.j");
wire("JRC.j", "JRB.j");

/* ---- Reservoir, standby and filter string ---- */
add(
  jn("JR1", 3490, 950),
  E("C34", 3490, 1000, 90, "220µF", "285V", "Reservoir cap, upper of two in series."),
  jn("JMD", 3490, 1050),
  E("C35", 3490, 1100, 90, "220µF", "285V", "Reservoir cap, lower of two in series."),
  gnd("G26", 3490, 1150),
  jn("JR2", 3590, 950),
  R("R58", 3590, 1000, 90, "39K", "Bleeder across the upper reservoir cap.", "2W"),
  jn("JMD2", 3590, 1050),
  R("R59", 3590, 1100, 90, "39K", "Bleeder across the lower reservoir cap.", "2W"),
  gnd("G27", 3590, 1150),
  p("switch", "SW5", 3680, 950, 0, { ref: "SW5", value: "Standby", role: "Standby switch (Fender 010703) in the B+ line." }),
  jn("JB1", 3770, 950),
  nl("NB1b", 3770, 920, 270, "B+1", VB1),
  R("R60", 3840, 950, 0, "2700", "Dropping resistor to B+2 (drivers).", "10W"),
  jn("JB2", 3910, 950),
  nl("NB2c", 3910, 920, 270, "B+2", VB2),
  R("R61", 3910, 1010, 90, "30K", "Bleeder from B+2.", "20W"),
  gnd("G28", 3910, 1060),
  jn("JB2b", 4010, 950),
  E("C36", 4010, 1010, 90, "20µF", "500V", "B+2 filter cap."),
  gnd("G29", 4010, 1060),
  R("R63", 4090, 950, 0, "1.5K", "Dropping resistor to B+3 (phase inverter).", "1W"),
  jn("JB3", 4170, 950),
  nl("NB3c", 4170, 920, 270, "B+3", VB3),
  E("C37", 4170, 1010, 90, "20µF", "500V", "B+3 filter cap."),
  gnd("G30", 4170, 1060),
  R("R64", 4250, 950, 0, "4.7K", "Dropping resistor to B+4 (preamp).", "1W"),
  jn("JB4", 4330, 950),
  nl("NB4g", 4330, 920, 270, "B+4", VB4),
  E("C38", 4330, 1010, 90, "20µF", "500V", "B+4 filter cap."),
  gnd("G31", 4330, 1060),
);
wire("JRB.j", "JR1.j");
wire("JR1.j", "C34.+");
wire("C34.-", "JMD.j");
wire("JMD.j", "C35.+");
wire("C35.-", "G26.g");
wire("PT.CT", "JMD.j", via([2980, 1070], [2980, 910], [3440, 910], [3440, 1050]));
wire("JR1.j", "JR2.j");
wire("JR2.j", "R58.1");
wire("R58.2", "JMD2.j");
wire("JMD.j", "JMD2.j");
wire("JMD2.j", "R59.1");
wire("R59.2", "G27.g");
wire("JR2.j", "SW5.1");
wire("SW5.2", "JB1.j");
wire("JB1.j", "NB1b.n");
wire("JB1.j", "R60.1");
wire("R60.2", "JB2.j");
wire("JB2.j", "NB2c.n");
wire("JB2.j", "R61.1");
wire("R61.2", "G28.g");
wire("JB2.j", "JB2b.j");
wire("JB2b.j", "C36.+");
wire("C36.-", "G29.g");
wire("JB2b.j", "R63.1");
wire("R63.2", "JB3.j");
wire("JB3.j", "NB3c.n");
wire("JB3.j", "C37.+");
wire("C37.-", "G30.g");
wire("JB3.j", "R64.1");
wire("R64.2", "JB4.j");
wire("JB4.j", "NB4g.n");
wire("JB4.j", "C38.+");
wire("C38.-", "G31.g");

/* ---- Heaters ---- */
add(
  gnd("G32", 3020, 1140),
  gnd("G33", 3020, 1210),
  p("lamp", "PL1", 3110, 1250, 0, { ref: "PL1", value: "#47", role: "Pilot lamp on the 6.5V heater winding." }),
  R("R65", 3200, 1250, 0, "4.7", "Pilot lamp series resistor."),
  gnd("G34", 3250, 1270),
  jn("JW1", 3000, 1450),
  C("C39", 3000, 1500, 90, "5000pF", "", "From the 6.1V heater line to ground."),
  gnd("G35", 3000, 1550),
  POT("VR14", 3120, 1450, "100-L", "Hum Balance", "Hum balance control (Fender 028421) across the 6.1V heater winding, wiper to ground.", 180),
  gnd("G36", 3120, 1490),
  R("R66", 3120, 1590, 0, "4.7", "In series with the hum balance control."),
);
wire("PT.B1", "G32.g", hv);
wire("PT.H2", "G33.g", hv);
wire("PT.H1", "PL1.1", via([3050, 1170], [3050, 1250]));
wire("PL1.2", "R65.1");
wire("R65.2", "G34.g", hv);
wire("PT.W1", "JW1.j", via([2970, 1220], [2970, 1450]));
wire("JW1.j", "VR14.ccw");
wire("JW1.j", "C39.1");
wire("C39.2", "G35.g");
wire("VR14.w", "G36.g");
wire("PT.W2", "R66.1", via([2960, 1240], [2960, 1590]));
wire("R66.2", "VR14.cw", via([3180, 1590], [3180, 1450]));

/* ---- Bias supply ---- */
add(
  p("diode", "D5", 3120, 1340, 180, { ref: "D5", value: "035604", role: "Bias rectifier (Fender 035604), fed from the 60V winding." }),
  R("R67", 3200, 1340, 0, "100", "Bias supply series resistor.", "1W"),
  jn("J67", 3270, 1340),
  E("C40", 3270, 1400, 270, "80µF", "75V", "First bias filter cap (+ end to ground); -66V here."),
  gnd("G37", 3270, 1450),
  R("R68", 3350, 1340, 0, "220", "Second bias filter resistor."),
  jn("J57", 3420, 1340),
  E("C41", 3420, 1400, 270, "80µF", "75V", "Second bias filter cap (+ end to ground); -61V here."),
  gnd("G38", 3420, 1450),
  jn("J57b", 3500, 1340),
  nl("NBS2", 3500, 1290, 270, "BIAS"),
  p("block", "VR13", 3630, 1340, 0, {
    ref: "VR13",
    value: "400, tapped",
    panel: "Tube Matching",
    role: "Output tubes matching control (Fender 028439, 400 ohms, tapped): the -61V supply feeds the tap, each end feeds one bank's 33K grid resistor, and the wiper pulls down whichever side it is turned toward through 2.7K.",
    blockPins: [
      { name: "tap", side: "L", label: "tap" },
      { name: "w", side: "R", label: "wiper" },
      { name: "top", side: "T", label: "top" },
      { name: "bot", side: "B", label: "bot" },
    ],
  }),
  nl("NBIB2", 3590, 1280, 270, "BIAS B"),
  nl("NBIA2", 3590, 1400, 90, "BIAS A"),
  R("R69", 3760, 1340, 0, "2.7K", "From the balance control's wiper to ground.", "2W"),
  gnd("G39", 3810, 1360),
);
wire("PT.B2", "D5.k", via([2990, 1140], [2990, 1340]));
wire("D5.a", "R67.1");
wire("R67.2", "J67.j");
wire("J67.j", "C40.-");
wire("C40.+", "G37.g");
wire("J67.j", "R68.1");
wire("R68.2", "J57.j");
wire("J57.j", "C41.-");
wire("C41.+", "G38.g");
wire("J57.j", "J57b.j");
wire("J57b.j", "NBS2.n");
wire("J57b.j", "VR13.tap");
wire("VR13.top", "NBIB2.n");
wire("VR13.bot", "NBIA2.n");
wire("VR13.w", "R69.1");
wire("R69.2", "G39.g", hv);

const schematic: Schematic = {
  title: "Fender Super Twin Reverb",
  parts,
  wires,
  annotations: [
    ...bands.map(([hz], i) => ({ id: `ab${i}`, x: 692 + i * 190, y: 742, width: 60, text: hz })),
    { id: "a1", x: 40, y: 1830, width: 900, text: "Fender notes: all resistors 1/2W 10% and all capacitors at least 600V DC unless marked. D.C. voltages read with no signal and the distortion off. The switched bias (node DIST) reads -30V with the distortion off and -11V with it on; the clamp diode D6 conducts only with it on. V3c's grid reads -2.4V, the driver outputs +70V, the phase inverter's tail +83V, the bias supply -66V and -61V." },
    { id: "a2", x: 40, y: 1920, width: 900, text: "CAUTION: 500 volts available. Disconnect the power supply before servicing and allow 30 seconds minimum for the bleeders to dissipate the B+ voltages." },
    { id: "a3", x: 3300, y: 1520, width: 700, text: "6.5V winding: 6L6GC heaters (pins 2 and 7) and the 6CX8's, one side grounded, and the pilot lamp. 6.1V winding: the other tubes' heaters, balanced to ground by the hum control. For 210/250V the two primaries go in series: remove the ground switch, its cap and the outlet, and use a 3A 250V fuse." },
  ],
};

/* ======================= Entry ======================= */

const entry: AmpEntry = {
  slug: "fender-super-twin-reverb",
  name: "Super Twin Reverb",
  maker: "Fender",
  family: "Super Twin",
  code: "013606",
  era: "Silverface",
  summary:
    "The 180W Super Twin with reverb: a redrawn preamp around a 6CX8 (equalizer and reverb drivers) and a triple-triode 6C10 (reverb recovery, equalizer recovery and distortion), the same five-band inductor equalizer, a line output, and six 6L6GCs with their screens on output transformer taps.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from Fender drawing 013606, \"180 Watt Super Twin Reverb\" (one page, no layout). The scan is small but mostly clear. Read with care: the reverb transformer's supply is marked \"to +360V\", but the only matching supply point reads +350V, so it goes to B+3 here; V2b's screen reads as +105V; the switched bias reads -30V with the distortion off and about -11V with it on; the equalizer recovery stage's 5µF 50V bias filter is partly overprinted. The two input jacks' isolated switch contacts are drawn as one block in series, the distortion pedal's stereo jack as two jacks (tip and ring), and the reverb unit's two jacks are not drawn separately. The equalizer and tube matching pots are tapped and drawn as blocks, and no speakers are drawn on the source. Resistors 1/2W unless marked. Check every value against the source before ordering parts.",
  sources: [{ file: "Amps1/Fender/Super/SuperTwinBFRev.pdf", pages: "1", contains: ["schematic", "voltages", "notes"] }],
  specs: {
    power: "180W RMS",
    preamp: "1 × 7025 (preamp), 1 × 6CX8 (equalizer and reverb drivers), 1 × 6C10 (reverb recovery, equalizer recovery, distortion), 1 × 12AX7A (phase inverter), 1 × 12AT7 (cathode-follower drivers)",
    powerTubes: "6 × 6L6GC (push-pull parallel, ultralinear, fixed bias)",
    rectifier: "Solid-state bridge (4 × 1A 800V)",
    bias: "fixed",
    controls: "Volume, Treble, Bass, Mid, pull-on Bright switch; Presence, five-band equalizer (2300, 1250, 485, 235, 100Hz); Reverb; Distortion with switch, Output Level",
    speaker: "4Ω total load, plus a line/recording output",
    difficulty: 5,
    buildHours: "60–90",
    approxCost: "$1300–2000",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 6,
    board: "eyelet",
    standby: true,
    reverb: true,
    deathCap: true,
    extraSteps: [
      {
        title: "Bias supply first",
        body: "Wire and test the bias supply (60V winding → diode → 100Ω → 80µF, 220Ω, second 80µF, balance pot tap) before fitting the 6L6s: confirm about -61V at all six 6L6 grids. The pot balances the two banks; it does not set the overall bias. The same supply feeds the distortion circuit through 15K.",
      },
      {
        title: "Equalizer",
        body: "V2a's plate and cathode drive opposite ends of the equalizer pots. Each band's wiper goes through its cap and inductor to the return line, and each pot's center tap goes straight to that line. The return line needs the pedal jack's switch closed to ground for the equalizer to work.",
      },
      {
        title: "Reverb",
        body: "V2b (the 6CX8's pentode) drives the reverb transformer; its 270Ω cathode resistor returns to the transformer's secondary for local feedback. V3b recovers the tank's output, and the Reverb control mixes it in at V3c's grid.",
      },
      {
        title: "Distortion",
        body: "Closing S1 pulls the switched bias from about -30V to -11V, which shifts the bias of V3a and V3c so it clips. The Distortion control then blends from the clean side to the clipped side; Output Level sets the drive into the phase inverter.",
      },
    ],
    finalNotes: "The +500V supply holds its charge: wait for the bleeders and check with a meter before working. Ground switch and .047µF cap: omit both with a 3-prong cord.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 6,
    platePin: "3",
    cathodePin: "8",
    adjust: "balance",
    typicalGridBias: "-61V",
    typicalPlate: "about +500V",
  }),
  mods: [
    { title: "No ground switch", body: "The amp already has a 3-prong cord: bond its earth to the chassis and remove the ground switch and its .047µF cap (C60). This is a safety upgrade, not a tone mod: do it on every build.", patch: { removeParts: ["GSW", "C60", "G25"] } },
    { title: "Brighter first stage", body: "Take out the 330pF from V1a's plate to ground (C2) for more highs ahead of the tone controls. Check for oscillation afterwards.", patch: { removeParts: ["C2", "G5"] } },
  ],
  extraBom: standardHardware({
    board: "eyelet",
    noval: 4,
    octal: 6,
    knobs: 13,
    footswitch: true,
    extra: [
      { item: "Input jacks with isolated switch contacts", qty: 2 },
      { item: "Volume pot with pull switch", qty: 1 },
      { item: "Compactron 12-pin socket (6C10)", qty: 1 },
      { item: "Reverb transformer 022921", qty: 1 },
      { item: "Reverb tank", qty: 1 },
      { item: "Equalizer inductors (011941 to 011946, second 011944)", qty: 7 },
      { item: "Standby switch (SPST)", qty: 1 },
      { item: "Line output jack", qty: 1 },
      { item: "Foot pedal jacks", qty: 3 },
    ],
  }),
  schematic,
};

export default entry;
