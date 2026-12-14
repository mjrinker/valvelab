/**
 * Fender Studio Bass (180W) — transcribed from the original Fender/Rogers/Rhodes schematic,
 * part no. 013606 rev A (Amps1/Fender/Misc/Studio Bass.pdf). Schematic only: the source has no layout page.
 *
 * Fender drawings have no reference designators; ours are assigned in signal order.
 */
import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { AmpEntry } from "../../types";
import { standardBiasing, standardBuildGuide, standardHardware } from "../../guides";

let wn = 0;
const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({ id, kind, x, y, rot, ...extra });
const w = (a: string, b: string, extra: Partial<Wire> = {}): Wire => ({ id: `w${++wn}`, a, b, ...extra });
const gnd = (id: string, x: number, y: number) => p("ground", id, x, y, 0);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string, voltage?: string) =>
  p("netlabel", id, x, y, rot, { label, voltages: voltage ? { net: voltage } : undefined });
const res = (id: string, x: number, y: number, rot: Rotation, value: string, role: string, rating = "1/2W") =>
  p("resistor", id, x, y, rot, { ref: id, value, rating, role });
const cap = (id: string, x: number, y: number, rot: Rotation, value: string, role: string, rating?: string) =>
  p("capacitor", id, x, y, rot, { ref: id, value, rating, role });
const ecap = (id: string, x: number, y: number, rot: Rotation, value: string, rating: string, role: string) =>
  p("ecap", id, x, y, rot, { ref: id, value, rating, role });

const VB1 = "+500V";
const VB2 = "+395V";
const VB3 = "+350V";
const VB4 = "+290V";

const parts: Part[] = [];
const wires: Wire[] = [];
const add = (...ps: Part[]) => parts.push(...ps);
const wire = (a: string, b: string, extra: Partial<Wire> = {}) => wires.push(w(a, b, extra));

/* ================= Inputs and V1a ================= */
add(
  p("jacksw", "J1", 60, 200, 0, { ref: "J1", value: "Input 1", role: "Input jack 1 (Fender 011028)." }),
  p("jacksw", "J2", 60, 380, 0, { ref: "J2", value: "Input 2", role: "Input jack 2 (Fender 011028). Its switch contact is drawn running to the V1b grid / volume wiper line." }),
  gnd("GJ1", 120, 260),
  gnd("GJ2", 120, 440),
  res("R1", 170, 200, 0, "33K", "Input 1 series grid resistor."),
  res("R2", 170, 380, 0, "33K", "Input 2 series grid resistor."),
  jn("NIN", 240, 200),
  res("R3", 240, 300, 90, "1M", "Grid leak for V1a (drawn on the input 2 row)."),
  gnd("G3", 240, 350),
  p("triode", "V1a", 330, 200, 0, { ref: "V1a", value: "7025", role: "First gain stage.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+190V", K: "+1.4V" } }),
  res("R4", 330, 300, 90, "1.5K", "V1a cathode resistor."),
  ecap("C1", 390, 300, 90, "750µF", "3V", "V1a cathode bypass (750 / 3V)."),
  gnd("G4", 330, 350),
  gnd("G5", 390, 350),
  jn("JP1", 330, 130),
  res("R5", 330, 70, 90, "100K", "V1a plate load.", "1W"),
  nl("NB4a", 330, 20, 270, "B+4", VB4),
  cap("C2", 420, 170, 90, ".0012µF", "Plate-to-ground cap on V1a's plate (.0012)."),
  gnd("G6", 420, 220),
);
wire("J1.T", "R1.1");
wire("J1.S", "GJ1.g", { via: [[120, 220]] });
wire("J1.SW", "GJ1.g", { via: [[100, 180], [100, 240], [120, 240]] });
wire("J2.T", "R2.1");
wire("J2.S", "GJ2.g", { via: [[120, 400]] });
wire("R1.2", "NIN.j");
wire("R2.2", "NIN.j", { via: [[210, 380], [210, 240], [240, 240]] });
wire("NIN.j", "R3.1", { via: [[260, 200], [260, 270], [240, 270]] });
wire("R3.2", "G3.g");
wire("NIN.j", "V1a.G", { via: [[270, 200]] });
wire("V1a.K", "R4.1");
wire("R4.1", "C1.+", { via: [[390, 240], [390, 270]] });
wire("R4.2", "G4.g");
wire("C1.-", "G5.g");
wire("V1a.P", "JP1.j");
wire("JP1.j", "R5.2", { via: [[330, 100]] });
wire("R5.1", "NB4a.n");
wire("JP1.j", "C2.1", { via: [[420, 130]] });
wire("C2.2", "G6.g");

/* ================= Tone stack, volume, V1b ================= */
add(
  cap("C3", 520, 130, 0, "330pF", "Treble cap."),
  jn("JS", 470, 130),
  res("R6", 470, 220, 90, "330K", "Tone-stack slope resistor."),
  jn("JS2", 470, 280),
  cap("C4", 530, 280, 0, ".1µF", "Bass cap."),
  cap("C5", 530, 380, 0, ".047µF", "Mid cap."),
  p("pot", "VR1", 600, 190, 90, { ref: "VR1", value: "250K-J", role: "Treble control (Fender 021857)." }),
  p("pot", "VR2", 600, 300, 90, { ref: "VR2", value: "250K-J", role: "Bass control (Fender 021857); wiper tied to its lower end." }),
  p("pot", "VR3", 600, 410, 90, { ref: "VR3", value: "10K-J", role: "Mid control (Fender 021899); wiper and lower end to ground." }),
  gnd("G7", 600, 460),
  p("pot", "VR4", 700, 250, 90, { ref: "VR4", value: "1M-J", role: "Volume control (Fender 013608)." }),
  gnd("G8", 700, 300),
  jn("JVW", 760, 250),
  p("triode", "V1b", 820, 250, 0, { ref: "V1b", value: "7025", role: "Second gain stage.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+215V", K: "+1.3V" } }),
  res("R7", 820, 350, 90, "2.7K", "V1b cathode resistor (unbypassed)."),
  gnd("G9", 820, 400),
  jn("JP2", 820, 160),
  res("R8", 820, 100, 90, "47K", "V1b plate load.", "1W"),
  nl("NB4b", 820, 50, 270, "B+4", VB4),
  cap("C6", 880, 220, 90, ".0012µF", "Plate-to-ground cap on V1b's plate (.0012)."),
  gnd("G10", 880, 270),
  cap("C7", 920, 160, 0, ".022µF", "Coupling cap from V1b to the V2 cathode follower."),
);
wire("JP1.j", "JS.j");
wire("JS.j", "C3.1");
wire("C3.2", "VR1.cw", { via: [[600, 130]] });
wire("JS.j", "R6.1");
wire("R6.2", "JS2.j");
wire("JS2.j", "C4.1");
wire("C4.2", "VR1.ccw", { via: [[570, 280], [570, 230], [600, 230]] });
wire("VR1.ccw", "VR2.cw");
wire("JS2.j", "C5.1", { via: [[470, 380]] });
wire("C5.2", "VR3.cw", { via: [[600, 380]] });
wire("VR2.ccw", "VR3.cw");
wire("VR2.w", "VR2.ccw", { via: [[640, 300], [640, 340], [600, 340]] });
wire("VR3.ccw", "G7.g");
wire("VR3.w", "G7.g", { via: [[640, 410], [640, 450], [600, 450]] });
wire("VR1.w", "VR4.cw", { via: [[700, 190]] });
wire("VR4.ccw", "G8.g");
wire("VR4.w", "JVW.j");
wire("JVW.j", "V1b.G", { via: [[780, 250]] });
wire("J2.SW", "JVW.j", { via: [[100, 360], [100, 480], [760, 480]] });
wire("V1b.K", "R7.1");
wire("R7.2", "G9.g");
wire("V1b.P", "JP2.j");
wire("JP2.j", "R8.2");
wire("R8.1", "NB4b.n");
wire("JP2.j", "C6.1", { via: [[880, 160]] });
wire("C6.2", "G10.g");
wire("JP2.j", "C7.1");

/* ================= V2 cathode follower and graphic equalizer ================= */
add(
  p("triode", "V2", 1040, 260, 0, { ref: "V2", value: "12AU7", role: "Both halves in parallel: equalizer driver (plate and cathode outputs).", pinNums: { P: "1,6", G: "2,7", K: "3,8" }, voltages: { P: "+215V", K: "+95V" } }),
  jn("JG2", 990, 260),
  res("R9", 1040, 120, 90, "22K", "V2 plate load.", "1W"),
  nl("NB4c", 1040, 70, 270, "B+4", VB4),
  jn("JP3", 1040, 190),
  res("R10", 990, 350, 90, "100K", "V2 grid resistor, returned to the +93V node below the 2.2K."),
  jn("JK2", 1040, 330),
  res("R11", 1100, 330, 0, "2.2K", "V2 cathode resistor to the +93V node."),
  jn("J93", 1160, 330),
  ecap("C8", 1100, 400, 0, "25µF", "25V", "Cap from V2 cathode to the +93V node (25 / 25V)."),
  jn("J93b", 1160, 400),
  res("R12", 1160, 460, 90, "22K", "V2 cathode load to ground.", "1W"),
  gnd("G11", 1160, 510),
  ecap("C9", 1230, 330, 0, "4µF", "450V", "Couples V2's cathode (+93V) into the equalizer drive line."),
  nl("NDRV1", 1300, 330, 0, "DRV"),
  ecap("C10", 1130, 190, 0, "4µF", "450V", "Couples V2's plate (+215V) into the equalizer wiper/output line (\"PRESENCE\" line)."),
  nl("NEQW1", 1200, 190, 0, "EQOUT"),
);
wire("C7.2", "JG2.j", { via: [[990, 160]] });
wire("JG2.j", "V2.G");
wire("JG2.j", "R10.1");
wire("R10.2", "J93b.j", { via: [[990, 420], [1180, 420], [1180, 400]] });
wire("V2.P", "JP3.j", { via: [[1040, 200]] });
wire("JP3.j", "R9.2", { via: [[1040, 160]] });
wire("R9.1", "NB4c.n");
wire("JP3.j", "C10.+", { via: [[1080, 190], [1100, 190]] });
wire("C10.-", "NEQW1.n");
wire("V2.K", "JK2.j", { via: [[1040, 310]] });
wire("JK2.j", "R11.1", { via: [[1060, 330]] });
wire("R11.2", "J93.j", { via: [[1140, 330]] });
wire("JK2.j", "C8.+", { via: [[1040, 400], [1060, 400]] });
wire("C8.-", "J93b.j", { via: [[1140, 400]] });
wire("J93.j", "J93b.j");
wire("J93b.j", "R12.1", { via: [[1160, 420]] });
wire("R12.2", "G11.g");
wire("J93.j", "C9.+", { via: [[1180, 330], [1200, 330]] });
wire("C9.-", "NDRV1.n", { via: [[1280, 330]] });

// Presence: 50K-RA rheostat (wiper tied to one end) from the drive line into .047 + inductor 011941 to ground
add(
  nl("NDRVp", 100, 600, 270, "DRV"),
  p("pot", "VR5", 100, 680, 90, { ref: "VR5", value: "50K-RA", role: "Presence (Fender 021915), wired as a rheostat: wiper tied to the lug that feeds the .047 cap." }),
  cap("C11", 100, 770, 90, ".047µF", "Presence series cap.", "200V"),
  p("choke", "L1", 100, 860, 90, { ref: "L1", value: "011941", role: "Presence inductor, Fender 011941 (leads GRN-BLK-BLK)." }),
  gnd("G12", 100, 910),
);
wire("NDRVp.n", "VR5.cw", { via: [[100, 630]] });
wire("VR5.ccw", "C11.1", { via: [[100, 720], [100, 740]] });
wire("VR5.w", "VR5.ccw", { via: [[140, 680], [140, 710], [100, 710]] });
wire("C11.2", "L1.1", { via: [[100, 810], [100, 830]] });
wire("L1.2", "G12.g", { via: [[100, 900]] });

// Five tuned bands: 50K-LT pot from EQ output line (top) to drive line (bottom); wiper → series C + L → EQ return line;
// the "LT" (tapped) pots have a lead from the wiper area straight to the EQ return line (read as a center tap).
const bands: Array<[string, string, string, string, string, string, string]> = [
  ["1850Hz", ".082µF", "200V", "011942", "BRN-BLK-BRN", "VR6", "L2"],
  ["1000Hz", ".15µF", "200V", "011943", "RD-BLK-BRN", "VR7", "L3"],
  ["390Hz", ".22µF", "200V", "011945", "BRN-BLK-RD", "VR8", "L4"],
  ["190Hz", ".68µF", "200V", "011945", "BRN-BLK-RD", "VR9", "L5"],
  ["80Hz", "1.0µF", "100V", "011946", "RD-GRN-RD", "VR10", "L6"],
];
bands.forEach(([hz, cv, cr, lpn, lcol, vr, lid], i) => {
  const x = 260 + i * 170;
  const cid = `C${12 + i}`;
  add(
    nl(`NEQW${vr}`, x, 580, 270, "EQOUT"),
    p("block", vr, x, 660, 0, {
      ref: vr,
      value: "50K-LT",
      role: `${hz} band level (Fender 011919, 50K linear, tapped).`,
      blockPins: [
        { name: "top", side: "T", label: "end" },
        { name: "bot", side: "B", label: "end" },
        { name: "w", side: "L", label: "wiper" },
        { name: "tap", side: "R", label: "tap" },
      ],
    }),
    nl(`NDRV${vr}`, x, 760, 90, "DRV"),
    cap(cid, x - 60, 720, 90, cv, `${hz} band series cap.`, cr),
    p("choke", lid, x - 60, 810, 90, { ref: lid, value: lpn, role: `${hz} band inductor, Fender ${lpn} (leads ${lcol}).` }),
    nl(`NER${vr}a`, x - 60, 880, 90, "ER"),
    nl(`NER${vr}b`, x + 60, 720, 90, "ER"),
  );
  wire(`NEQW${vr}.n`, `${vr}.top`);
  wire(`${vr}.bot`, `NDRV${vr}.n`);
  wire(`${vr}.w`, `${cid}.1`, { via: [[x - 60, 660]] });
  wire(`${cid}.2`, `${lid}.1`);
  wire(`${lid}.2`, `NER${vr}a.n`);
  wire(`${vr}.tap`, `NER${vr}b.n`, { via: [[x + 60, 660]] });
});
// EQ return: 33K to ground, and 5µF to the foot-pedal jack (470K across it)
add(
  nl("NER1", 1150, 620, 270, "ER"),
  res("R13", 1150, 680, 90, "33K", "EQ return line to ground."),
  gnd("G13", 1150, 730),
  ecap("C17", 1230, 620, 0, "5µF", "50V", "Couples the EQ return line to the foot-pedal jack (5 / 50V)."),
  jn("JPD", 1300, 620),
  res("R14", 1300, 690, 90, "470K", "Across the foot-pedal jack."),
  gnd("G14", 1300, 740),
  p("jacksw", "J3", 1420, 640, 180, { ref: "J3", value: "Foot pedal", role: "Foot pedal jack for equalizer control (Fender 068270)." }),
  gnd("G15", 1360, 700),
);
wire("NER1.n", "R13.1");
wire("R13.2", "G13.g");
wire("NER1.n", "C17.+", { via: [[1150, 620], [1200, 620]] });
wire("C17.-", "JPD.j");
wire("JPD.j", "R14.1", { via: [[1300, 660]] });
wire("R14.2", "G14.g");
wire("JPD.j", "J3.T", { via: [[1340, 620], [1340, 640], [1390, 640]] });
wire("J3.S", "G15.g", { via: [[1360, 620]] });
wire("J3.SW", "G15.g", { via: [[1370, 660], [1370, 690], [1360, 690]] });

/* ================= V3, output level, phase inverter ================= */
add(
  nl("NEQW2", 60, 1060, 0, "EQOUT"),
  cap("C18", 130, 1060, 0, ".1µF", "Couples the equalizer output line to V3's grid.", "200V"),
  jn("JG3", 190, 1060),
  res("R15", 190, 1150, 90, "47K", "V3 grid resistor, returned to the bottom of the 2.7K (see note)."),
  res("R16", 250, 1150, 90, "2.7K", "Second V3 grid-return resistor."),
  jn("JGR", 220, 1210),
  p("triode", "V3", 330, 1060, 0, { ref: "V3", value: "12AX7A", role: "Recovery stage after the equalizer.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+250V", G: "-2.4V" } }),
  res("R17", 330, 1160, 90, "1.5K", "V3 cathode resistor."),
  ecap("C19", 390, 1160, 90, "750µF", "3V", "V3 cathode bypass (750 / 3V)."),
  gnd("G16", 330, 1210),
  jn("JK3", 330, 1110),
  jn("JP4", 330, 990),
  res("R18", 330, 930, 90, "47K", "V3 plate load."),
  nl("NB4d", 330, 880, 270, "B+4", VB4),
  cap("C20", 400, 990, 0, ".033µF", "Coupling cap from V3 to the output level control."),
  p("pot", "VR11", 480, 1060, 90, { ref: "VR11", value: "100K-L", role: "Output level control (Fender 021873)." }),
  jn("JLG", 480, 1130),
  gnd("G17", 480, 1180),
  res("R19", 560, 1130, 0, "100", "From the grounded level-control end to the feedback node (tail return)."),
  nl("NFB1", 620, 1130, 0, "FB"),
  cap("C21", 560, 1010, 0, ".022µF", "Coupling cap from the level wiper to V4b's grid."),
);
wire("NEQW2.n", "C18.1");
wire("C18.2", "JG3.j");
wire("JG3.j", "V3.G", { via: [[290, 1060]] });
wire("JG3.j", "R15.1");
wire("JG3.j", "R16.1", { via: [[250, 1060], [250, 1120]] });
wire("R15.2", "JGR.j", { via: [[190, 1210]] });
wire("R16.2", "JGR.j", { via: [[250, 1210]] });
wire("JGR.j", "JK3.j", { via: [[220, 1240], [300, 1240], [300, 1110]] });
wire("V3.K", "JK3.j", { via: [[330, 1100]] });
wire("JK3.j", "R17.1", { via: [[330, 1130]] });
wire("JK3.j", "C19.+", { via: [[390, 1110], [390, 1130]] });
wire("R17.2", "G16.g");
wire("C19.-", "G16.g", { via: [[390, 1200], [330, 1200]] });
wire("V3.P", "JP4.j", { via: [[330, 1000]] });
wire("JP4.j", "R18.2", { via: [[330, 960]] });
wire("R18.1", "NB4d.n");
wire("JP4.j", "C20.1", { via: [[370, 990]] });
wire("C20.2", "VR11.cw", { via: [[480, 990], [480, 1030]] });
wire("VR11.ccw", "JLG.j", { via: [[480, 1110]] });
wire("JLG.j", "G17.g");
wire("JLG.j", "R19.1");
wire("R19.2", "NFB1.n");
wire("VR11.w", "C21.1", { via: [[510, 1060], [510, 1010]] });

// Long-tailed pair: V4b (top, pins 1-2-3) and V4a (bottom, pins 6-7-8)
add(
  jn("JG4b", 760, 1010),
  p("triode", "V4b", 820, 1010, 0, { ref: "V4b", value: "12AX7A", role: "Phase inverter, driven half.", pinNums: { P: "1", G: "2", K: "3" }, voltages: { P: "+270V", K: "+85V" } }),
  p("triode", "V4a", 820, 1260, 0, { ref: "V4a", value: "12AX7A", role: "Phase inverter, feedback half.", pinNums: { P: "6", G: "7", K: "8" }, voltages: { P: "+270V", K: "+85V" } }),
  res("R20", 760, 1080, 90, "330K", "V4b grid leak to the tail node."),
  jn("JTL", 740, 1140),
  res("R21", 760, 1200, 90, "330K", "V4a grid leak to the tail node."),
  res("R22", 680, 1140, 0, "120K", "Tail resistor from the tail node to the feedback node."),
  nl("NFB2", 620, 1140, 180, "FB"),
  jn("JK4", 880, 1140),
  res("R23", 810, 1140, 0, "2.7K", "Cathode resistor, shared cathodes to the tail node."),
  jn("JG4a", 760, 1260),
  cap("C22", 680, 1260, 0, ".1µF", "Feedback node to V4a's grid.", "200V"),
  nl("NFB3", 620, 1260, 180, "FB"),
  jn("JP5", 900, 940),
  jn("JP6", 900, 1190),
  res("R24", 960, 1010, 90, "220K", "V4b plate load."),
  res("R25", 960, 1120, 90, "220K", "V4a plate load."),
  jn("JPL", 960, 1060),
  nl("NB3a", 1000, 1060, 0, "B+3", VB3),
);
wire("C21.2", "JG4b.j", { via: [[760, 1010]] });
wire("JG4b.j", "V4b.G");
wire("JG4b.j", "R20.1", { via: [[760, 1040]] });
wire("R20.2", "JTL.j", { via: [[760, 1140]] });
wire("JTL.j", "R21.1", { via: [[760, 1140]] });
wire("R21.2", "JG4a.j");
wire("JG4a.j", "V4a.G");
wire("JTL.j", "R22.2", { via: [[720, 1140]] });
wire("R22.1", "NFB2.n");
wire("C22.1", "NFB3.n");
wire("C22.2", "JG4a.j");
wire("V4b.K", "JK4.j", { via: [[820, 1080], [880, 1080]] });
wire("V4a.K", "JK4.j", { via: [[820, 1320], [880, 1320]] });
wire("JK4.j", "R23.2", { via: [[850, 1140]] });
wire("R23.1", "JTL.j", { via: [[770, 1140]] });
wire("V4b.P", "JP5.j", { via: [[820, 940]] });
wire("V4a.P", "JP6.j", { via: [[820, 1190], [860, 1190]] });
wire("JP5.j", "R24.1", { via: [[960, 940]] });
wire("R24.2", "JPL.j", { via: [[960, 1050]] });
wire("JPL.j", "R25.1", { via: [[960, 1080]] });
wire("R25.2", "JP6.j", { via: [[960, 1190]] });
wire("JPL.j", "NB3a.n");

// Cathode-follower drivers: V5b (12AT7 pins 1-2-3) and V5a (pins 6-7-8)
const drivers: Array<[string, string, string, number, Record<string, string>, string, string, string]> = [
  ["V5b", "JP5", "C23", 940, { P: "1", G: "2", K: "3" }, "R26", "R27", "R28"],
  ["V5a", "JP6", "C24", 1190, { P: "6", G: "7", K: "8" }, "R29", "R30", "R31"],
];
drivers.forEach(([v, jp, c, y, pins, rg, rk, rl], i) => {
  const x = 1140;
  add(
    cap(c, 1040, y, 0, ".022µF", `Coupling cap from the phase inverter to ${v}'s grid.`),
    jn(`JG${v}`, 1090, y),
    p("triode", v, x + 50, y, 0, { ref: v, value: "12AT7", role: "Cathode follower driving one side of the output stage.", pinNums: pins, voltages: { P: VB2, K: "+75V" } }),
    nl(`NB2${v}`, x + 50, y - 70, 270, "B+2", VB2),
    res(rg, 1090, y + 70, 90, "470K", `${v} grid resistor, bootstrapped to the +70V node.`),
    res(rk, x + 50, y + 70, 90, "2.2K", `${v} cathode resistor to the +70V node.`),
    jn(`J70${v}`, x + 50, y + 120),
    res(rl, x + 100, y + 160, 90, "33K", `${v} load to ground (+70V node).`),
    gnd(`G70${v}`, x + 100, y + 210),
    cap(`C${25 + i}`, x + 150, y + 120, 0, "0.22µF", `Couples ${v}'s +70V node to the output-tube grid line.`, "200V"),
    jn(`JOG${i}`, x + 230, y + 120),
    nl(`NOG${i}`, x + 290, y + 120, 0, i === 0 ? "GA" : "GB"),
    res(`R${32 + i}`, x + 230, y + 190, 90, "33K", "Bias feed resistor to the output-tube grid line."),
    nl(`NBIAS${i}`, x + 230, y + 240, 90, i === 0 ? "BIASA" : "BIASB"),
  );
  wire(`${jp}.j`, `${c}.1`);
  wire(`${c}.2`, `JG${v}.j`);
  wire(`JG${v}.j`, `${v}.G`);
  wire(`JG${v}.j`, `${rg}.1`);
  wire(`${rg}.2`, `J70${v}.j`, { via: [[1090, y + 120]] });
  wire(`${v}.P`, `NB2${v}.n`);
  wire(`${v}.K`, `${rk}.1`);
  wire(`${rk}.2`, `J70${v}.j`);
  wire(`J70${v}.j`, `${rl}.1`, { via: [[x + 100, y + 120]] });
  wire(`${rl}.2`, `G70${v}.g`);
  wire(`J70${v}.j`, `C${25 + i}.1`, { via: [[x + 100, y + 120]] });
  wire(`C${25 + i}.2`, `JOG${i}.j`);
  wire(`JOG${i}.j`, `NOG${i}.n`);
  wire(`JOG${i}.j`, `R${32 + i}.1`);
  wire(`R${32 + i}.2`, `NBIAS${i}.n`);
});

/* ================= Output stage: 6 × 6L6GC, ultralinear OT ================= */
const tubes = ["V6", "V7", "V8", "V9", "V10", "V11"];
tubes.forEach((v, i) => {
  const top = i < 3;
  const x = 1560 + (i % 3) * 170;
  const y = top ? 960 : 1260;
  const gR = `R${34 + i}`;
  const sR = `R${40 + i}`;
  add(
    nl(`NG${v}`, x - 130, y, 180, top ? "GA" : "GB"),
    res(gR, x - 70, y, 0, "1500", `${v} grid stopper (one per tube, \"(3)\").`),
    p("pentode", v, x, y, 0, { ref: v, value: "6L6GC", role: `Power tube (${top ? "upper" : "lower"} bank of three in parallel).`, pinNums: { P: "3", G1: "5", G2: "4", K: "8" } }),
    res(sR, x + 70, y - 60, 90, "470", `${v} screen resistor to the ultralinear tap.`, "1W"),
    nl(`NS${v}`, x + 70, y - 110, 270, top ? "UL-A" : "UL-B"),
    nl(`NP${v}`, x, y - 70, 270, top ? "PA" : "PB"),
    gnd(`GK${v}`, x, y + 60),
  );
  wire(`NG${v}.n`, `${gR}.1`);
  wire(`${gR}.2`, `${v}.G1`);
  wire(`${v}.G2`, `${sR}.2`, { via: [[x + 70, y - 10]] });
  wire(`${sR}.1`, `NS${v}.n`);
  wire(`${v}.P`, `NP${v}.n`);
  wire(`${v}.K`, `GK${v}.g`);
});
add(
  nl("NPA", 2050, 1060, 180, "PA"),
  nl("NULA", 2050, 1080, 180, "UL-A"),
  nl("NB1a", 2050, 1100, 180, "B+1", VB1),
  nl("NULB", 2050, 1120, 180, "UL-B"),
  nl("NPB", 2050, 1140, 180, "PB"),
  p("xfmr", "OT", 2150, 1100, 0, {
    ref: "OT",
    value: "012413",
    role: "Output transformer, Fender 012413: plates on BLU and BRN, screen (ultralinear) taps BLU-WHT and BRN-WHT, center tap RED; secondary GRN (hot) and BLK. 180W RMS into 8Ω total load.",
    windings: [
      { side: "L", pins: ["BLU", "BLUWHT", "RED", "BRNWHT", "BRN"], label: "Primary" },
      { side: "R", pins: ["GRN", "BLK"], label: "8Ω" },
    ],
  }),
  jn("JOUT", 2260, 1080),
  nl("NOUT", 2260, 1020, 270, "SPK"),
  gnd("GOT", 2260, 1180),
  p("jack", "J4", 2380, 1100, 180, { ref: "J4", value: "Speaker", role: "Speaker jack (Fender 010699); total load 8Ω." }),
  res("R46", 2380, 940, 0, "3.3K", "Series resistor to the line/recording output."),
  jn("JLO", 2440, 940),
  res("R47", 2440, 1000, 90, "270", "Line-out divider resistor to ground."),
  gnd("GLO", 2440, 1050),
  p("jack", "J5", 2540, 940, 180, { ref: "J5", value: "Line/Recording", role: "Output jack, line/recording (Fender 021956)." }),
  gnd("GJ5", 2500, 1000),
  nl("NSPK2", 2300, 940, 180, "SPK"),
  nl("NSPK3", 2300, 860, 180, "SPK"),
  res("R48", 2380, 860, 0, "820", "Negative feedback resistor from the speaker output to the phase-inverter tail (FB).", "1W"),
  nl("NFB4", 2440, 860, 0, "FB"),
);
wire("NPA.n", "OT.BLU");
wire("NULA.n", "OT.BLUWHT");
wire("NB1a.n", "OT.RED");
wire("NULB.n", "OT.BRNWHT");
wire("NPB.n", "OT.BRN");
wire("OT.GRN", "JOUT.j");
wire("JOUT.j", "NOUT.n");
wire("JOUT.j", "J4.T", { via: [[2300, 1080], [2300, 1100]] });
wire("OT.BLK", "GOT.g", { via: [[2260, 1120]] });
wire("J4.S", "GOT.g", { via: [[2320, 1120], [2320, 1170], [2260, 1170]] });
wire("NSPK2.n", "R46.1");
wire("R46.2", "JLO.j");
wire("JLO.j", "R47.1");
wire("R47.2", "GLO.g");
wire("JLO.j", "J5.T", { via: [[2510, 940]] });
wire("J5.S", "GJ5.g", { via: [[2500, 960]] });
wire("NSPK3.n", "R48.1");
wire("R48.2", "NFB4.n");

/* ================= Mains ================= */
add(
  p("acin", "AC", 80, 1620, 0, { ref: "AC", value: "120V 60Hz", role: "Three-wire A.C. cord (Fender 010766)." }),
  gnd("GE", 70, 1700),
  p("fuse", "F1", 200, 1610, 0, { ref: "F1", value: "6¼A 125V", role: "Mains fuse (6¼A 125V)." }),
  p("switch", "SW1", 300, 1610, 0, { ref: "SW1", value: "Power", role: "Power switch (Fender 010703)." }),
  p("fuse", "F2", 400, 1610, 0, { ref: "F2", value: "Thermal fuse", role: "Thermal fuse (Fender 013146), in series with the primary." }),
  p("fuse", "F3", 400, 1700, 0, { ref: "F3", value: "Internal thermal fuse", role: "Internal thermal fuse in the power transformer's YEL primary lead." }),
  jn("JNN", 160, 1630),
  p("block", "ACC", 260, 1760, 0, { ref: "ACC", value: "Accessory outlet", role: "Accessory outlet 023737 (120 volts 60Hz), on the switched mains.", blockPins: [{ name: "L", side: "T", label: "L" }, { name: "N", side: "L", label: "N" }] }),
  p("spdt", "SW2", 200, 1880, 0, { ref: "SW2", value: "Ground switch", role: "Ground switch (Fender 010023): selects which mains leg the .047 cap goes to." }),
  cap("C27", 300, 1880, 0, ".047µF", "Line-to-chassis \"death cap\" via the ground switch (.047 125V). Omit it with a grounded cord.", "125V"),
  gnd("G18", 360, 1900),
);
parts[parts.length - 2] = { ...parts[parts.length - 2], deathCap: true };
wire("AC.L", "F1.1", { via: [[110, 1610]] });
wire("F1.2", "SW1.1");
wire("SW1.2", "F2.1");
wire("AC.N", "JNN.j", { via: [[110, 1630]] });
wire("AC.E", "GE.g", { via: [[70, 1650]] });
wire("SW1.2", "ACC.L", { via: [[340, 1640], [260, 1640]] });
wire("JNN.j", "ACC.N", { via: [[160, 1760]] });
wire("JNN.j", "F3.1", { via: [[160, 1680], [370, 1680], [370, 1700]] });
wire("SW2.A", "AC.L", { via: [[240, 1850], [140, 1850], [140, 1600], [110, 1600]] });
wire("SW2.B", "JNN.j", { via: [[250, 1890], [250, 1960], [120, 1960], [120, 1640], [160, 1640]] });
wire("SW2.C", "C27.1", { via: [[150, 1880], [150, 1940], [270, 1940], [270, 1880]] });
wire("C27.2", "G18.g", { via: [[360, 1880]] });

/* ================= Power transformer, rectifier, B+ ================= */
add(
  p("xfmr", "PT", 560, 1700, 0, {
    ref: "PT",
    value: "014679",
    role: "Power transformer, Fender 014679: primary BLK / YEL (via internal thermal fuse), alternate taps RED/BLK, GRN/BLK, YEL/BLK; HV 190V + 190V (RED, R/Y center tap, RED); 60V bias winding (BRN); 6.5V (GRN/YEL, GRN) and 6.1V (WHT, WHT) heater windings.",
    windings: [
      { side: "L", pins: ["P1", "P2"], label: "Primary 120V" },
      { side: "R", pins: ["HV1", "HVCT", "HV2"], label: "190V-190V" },
      { side: "R", pins: ["B1", "B2"], label: "60V" },
      { side: "R", pins: ["H1a", "H1b"], label: "6.5V" },
      { side: "R", pins: ["H2a", "H2b"], label: "6.1V" },
    ],
  }),
);
wire("F2.2", "PT.P1", { via: [[460, 1610]] });
wire("F3.2", "PT.P2", { via: [[460, 1700]] });
// bridge
const diodes: Array<[string, number, number, string, string]> = [
  ["D1", 760, 1560, "HV1", "+"],
  ["D2", 760, 1640, "HV2", "+"],
  ["D3", 760, 1720, "HV1", "-"],
  ["D4", 760, 1800, "HV2", "-"],
];
add(jn("JHV1", 700, 1560), jn("JHV2", 700, 1640), jn("JDP", 820, 1560), jn("JDN", 820, 1720), gnd("GDN", 820, 1860));
wire("PT.HV1", "JHV1.j", { via: [[660, 1560]] });
wire("PT.HV2", "JHV2.j", { via: [[680, 1640]] });
diodes.forEach(([d, x, y, hv, pol], i) => {
  const cid = `C${28 + i}`;
  if (pol === "+") {
    add(p("diode", d, x, y, 0, { ref: d, value: "1A 800V", role: "Bridge rectifier diode (Fender 026730, 1A 800V)." }), cap(cid, x, y + 30, 0, ".002µF", "Across the rectifier diode (.002 1KV).", "1KV"));
    wire(`J${hv}.j`, `${d}.a`);
    wire(`${d}.k`, "JDP.j", { via: [[820, y]] });
    wire(`${cid}.1`, `${d}.a`, { via: [[730, y + 30], [730, y]] });
    wire(`${cid}.2`, `${d}.k`, { via: [[790, y + 30], [790, y]] });
  } else {
    add(p("diode", d, x, y, 180, { ref: d, value: "1A 800V", role: "Bridge rectifier diode (Fender 026730, 1A 800V)." }), cap(cid, x, y + 30, 0, ".002µF", "Across the rectifier diode (.002 1KV).", "1KV"));
    wire(`J${hv}.j`, `${d}.k`, { via: hv === "HV1" ? [[720, 1560], [720, y]] : [[700, y]] });
    wire(`${d}.a`, "JDN.j", { via: [[820, y]] });
    wire(`${cid}.1`, `${d}.k`, { via: [[730, y + 30], [730, y]] });
    wire(`${cid}.2`, `${d}.a`, { via: [[790, y + 30], [790, y]] });
  }
});
wire("JDN.j", "GDN.g", { via: [[840, 1720], [840, 1860]] });
add(
  p("switch", "SW3", 900, 1500, 0, { ref: "SW3", value: "Standby", role: "Standby switch (Fender 010703), between the rectifier output and the +500V node." }),
  jn("JRX", 860, 1500),
  nl("NB1b", 980, 1460, 270, "B+1", VB1),
  jn("J500", 980, 1500),
  ecap("C32", 900, 1590, 90, "220µF", "285V", "Upper half of the series reservoir pair (220 / 285V)."),
  res("R49", 960, 1590, 90, "39K", "Bleeder across the upper reservoir cap.", "2W"),
  jn("JMID", 930, 1640),
  ecap("C33", 900, 1690, 90, "220µF", "285V", "Lower half of the series reservoir pair (220 / 285V)."),
  res("R50", 960, 1690, 90, "39K", "Bleeder across the lower reservoir cap.", "2W"),
  gnd("G19", 930, 1760),
  res("R51", 1060, 1500, 0, "5K", "Dropping resistor, +500V to +395V.", "10W"),
  jn("J395", 1120, 1500),
  nl("NB2a", 1120, 1460, 270, "B+2", VB2),
  res("R52", 1120, 1560, 90, "30K", "Bleeder / load from +395V to ground.", "20W"),
  gnd("G20", 1120, 1610),
  ecap("C34", 1180, 1560, 90, "20µF", "500V", "+395V filter cap (20 / 500V)."),
  gnd("G21", 1180, 1610),
  res("R53", 1240, 1500, 0, "2.2K", "Dropping resistor, +395V to +350V.", "1W"),
  jn("J350", 1300, 1500),
  nl("NB3b", 1300, 1460, 270, "B+3", VB3),
  ecap("C35", 1300, 1560, 90, "20µF", "500V", "+350V filter cap (20 / 500V)."),
  gnd("G22", 1300, 1610),
  res("R54", 1360, 1500, 0, "10K", "Dropping resistor, +350V to +290V.", "1W"),
  jn("J290", 1420, 1500),
  nl("NB4e", 1420, 1460, 270, "B+4", VB4),
  ecap("C36", 1420, 1560, 90, "20µF", "500V", "+290V filter cap (20 / 500V)."),
  gnd("G23", 1420, 1610),
);
wire("JDP.j", "JRX.j", { via: [[820, 1500]] });
wire("JRX.j", "SW3.1");
wire("SW3.2", "J500.j", { via: [[950, 1500]] });
wire("J500.j", "NB1b.n");
wire("JRX.j", "C32.+", { via: [[860, 1540], [900, 1540]] });
wire("C32.+", "R49.1", { via: [[900, 1550], [960, 1550]] });
wire("C32.-", "JMID.j", { via: [[900, 1640]] });
wire("R49.2", "JMID.j", { via: [[960, 1640]] });
wire("JMID.j", "C33.+", { via: [[900, 1640]] });
wire("JMID.j", "R50.1", { via: [[960, 1640], [960, 1660]] });
wire("C33.-", "G19.g", { via: [[900, 1740], [930, 1740]] });
wire("R50.2", "G19.g", { via: [[960, 1740], [930, 1740]] });
wire("PT.HVCT", "JMID.j", { via: [[680, 1600], [680, 1650], [930, 1650]] });
wire("J500.j", "R51.1");
wire("R51.2", "J395.j");
wire("J395.j", "NB2a.n");
wire("J395.j", "R52.1");
wire("R52.2", "G20.g");
wire("J395.j", "C34.+", { via: [[1180, 1500]] });
wire("C34.-", "G21.g");
wire("J395.j", "R53.1", { via: [[1180, 1500]] });
wire("R53.2", "J350.j");
wire("J350.j", "NB3b.n");
wire("J350.j", "C35.+");
wire("C35.-", "G22.g");
wire("J350.j", "R54.1");
wire("R54.2", "J290.j");
wire("J290.j", "NB4e.n");
wire("J290.j", "C36.+");
wire("C36.-", "G23.g");

/* ================= Bias supply ================= */
add(
  p("diode", "D5", 760, 1900, 180, { ref: "D5", value: "035604", role: "Bias rectifier (Fender 035604), cathode to the 60V winding." }),
  res("R55", 860, 1900, 0, "100", "Bias supply series resistor.", "1W"),
  jn("JM66", 940, 1900),
  ecap("C37", 940, 1970, 270, "80µF", "75V", "Bias filter at -66V (+ to ground)."),
  gnd("G24", 940, 2030),
  res("R56", 1000, 1900, 0, "220", "Bias filter resistor, -66V to -61V."),
  jn("JM61", 1060, 1900),
  ecap("C38", 1060, 1970, 270, "80µF", "75V", "Bias filter at -61V (+ to ground)."),
  gnd("G25", 1060, 2030),
  res("R57", 1140, 1970, 90, "2.7K", "Bias network resistor (2.7K 2W), read as -61V node to ground.", "2W"),
  gnd("G26", 1140, 2030),
  p("pot", "VR12", 1240, 1900, 0, { ref: "VR12", value: "400", role: "Output tubes matching (bias balance) pot, Fender 028439: wiper on -61V, ends to the two banks' 33K bias feeds." }),
  nl("NBA", 1180, 1850, 270, "BIASA"),
  nl("NBB", 1300, 1850, 270, "BIASB"),
);
wire("PT.B1", "D5.k", { via: [[700, 1680], [700, 1900]] });
wire("PT.B2", "GDN.g", { via: [[690, 1700], [690, 1870], [820, 1870]] });
wire("D5.a", "R55.1");
wire("R55.2", "JM66.j");
wire("JM66.j", "C37.-");
wire("C37.+", "G24.g");
wire("JM66.j", "R56.1");
wire("R56.2", "JM61.j");
wire("JM61.j", "C38.-");
wire("C38.+", "G25.g");
wire("JM61.j", "R57.1", { via: [[1140, 1900]] });
wire("R57.2", "G26.g");
wire("JM61.j", "VR12.w", { via: [[1100, 1900], [1100, 1880], [1240, 1880]] });
wire("VR12.cw", "NBA.n", { via: [[1180, 1900]] });
wire("VR12.ccw", "NBB.n", { via: [[1300, 1900]] });

/* ================= Heaters ================= */
add(
  gnd("GH1", 720, 1980),
  p("block", "HT1", 560, 2000, 0, { ref: "HT1", value: "6.5V", role: "6.5V winding: to the 6L6GC and 6CX8 filaments; one end grounded.", blockPins: [{ name: "h", side: "R", label: "6.5V" }] }),
  p("lamp", "LP", 480, 2080, 0, { ref: "LP", value: "#47", role: "Pilot lamp #47." }),
  res("R58", 400, 2080, 0, "4.7", "Series resistor in the pilot lamp feed."),
  p("block", "HT2", 560, 2160, 0, { ref: "HT2", value: "6.1V", role: "6.1V winding: to the rest of the filaments (preamp tubes), balanced to ground by the hum balance pot.", blockPins: [{ name: "a", side: "T", label: "WHT" }, { name: "b", side: "B", label: "WHT" }] }),
  p("pot", "VR13", 700, 2240, 0, { ref: "VR13", value: "100-L", role: "Hum balance pot (Fender 028421), across the 6.1V winding, wiper to ground." }),
  res("R59", 700, 2300, 0, "4.7", "Resistor across the hum balance pot (4.7)."),
  gnd("GH2", 780, 2260),
  cap("C39", 620, 2290, 90, "5000pF", "Heater-line bypass to ground (5000 pF)."),
  gnd("GH3", 620, 2340),
);
wire("PT.H1a", "HT1.h", { via: [[660, 1720], [660, 2000]] });
wire("PT.H1b", "GH1.g", { via: [[720, 1740]] });
wire("HT1.h", "R58.1", { via: [[600, 2040], [370, 2040], [370, 2080]] });
wire("R58.2", "LP.1");
wire("LP.2", "GH1.g", { via: [[540, 2080], [540, 2060], [720, 2060]] });
wire("PT.H2a", "HT2.a", { via: [[640, 1760], [640, 2110], [560, 2110]] });
wire("PT.H2b", "HT2.b", { via: [[650, 1780], [650, 2200], [560, 2200]] });
wire("HT2.a", "VR13.cw", { via: [[560, 2110], [610, 2110], [610, 2240]] });
wire("HT2.b", "VR13.ccw", { via: [[560, 2270], [760, 2270], [760, 2240]] });
wire("VR13.w", "GH2.g", { via: [[700, 2210], [780, 2210]] });
wire("VR13.cw", "R59.1", { via: [[670, 2300]] });
wire("VR13.ccw", "R59.2", { via: [[730, 2300]] });
wire("VR13.cw", "C39.1", { via: [[620, 2240]] });
wire("C39.2", "GH3.g");

const schematic: Schematic = {
  title: "Fender 180W Studio Bass",
  parts,
  wires,
  annotations: [
    { id: "a1", x: 1500, y: 1700, width: 520, text: "Heaters: 6.5V winding (GRN/YEL, GRN) feeds the six 6L6GC and the 6CX8 filaments; 6.1V winding (WHT, WHT) feeds the rest, with a 100Ω hum-balance pot to ground. No heater pin numbers are printed: use standard wiring (12AX7/12AU7/12AT7 pins 4+5 / 9, 6L6GC pins 2 and 7)." },
    { id: "a2", x: 1500, y: 1820, width: 520, text: "Source notes: all resistors 1/2W 10% unless marked; all caps at least 600 VDC unless marked; \"(3)\" means three, one per tube in each bank. 500 volts available: allow 30 seconds for the bleeders." },
    { id: "a3", x: 1500, y: 1940, width: 520, text: "Alternate primary connections for 210/250V 50/60Hz use the RED/BLK, GRN/BLK, YEL/BLK primary taps: remove the .047 cap, grounding switch and accessory outlet; use a 3A 250V fuse and A.C. cord 013002." },
  ],
};

const entry: AmpEntry = {
  slug: "fender-studio-bass",
  name: "Studio Bass",
  maker: "Fender",
  family: "Studio Bass",
  code: "013606",
  era: "Silverface",
  summary:
    "Fender's 180W Studio Bass head: 7025 preamp with treble/bass/mid stack, a 12AU7-driven five-band graphic equalizer with presence, 12AX7 recovery and long-tailed-pair phase inverter, 12AT7 cathode followers, and six 6L6GC in ultralinear push-pull on a bridge-rectified 500V supply with adjustable fixed bias.",
  verification: "needs-review",
  verificationNote:
    "Transcribed from the single-page schematic 013606 rev A (no layout). Uncertain readings: input jack switch wiring (J1 switch read as to ground, J2 switch drawn to the V1b grid line); the 50K-LT EQ pots read as tapped pots with the tap on the EQ return line (drawn as blocks), presence pot read as a rheostat; V3 grid network (47K and 2.7K) read as returning to V3's cathode node; V2 grid 100K and 25µF read as returning to the +93V node; bias network (2.7K 2W, 220, 80µF caps) reading is uncertain, especially where the 2.7K 2W ends; output-tube matching pot 400Ω with its ends to the two 33K bias feeds; OT center tap (RED) read as on +500V; the 6.1V hum balance wiring (100-L pot, 4.7Ω, 5000pF) approximate; tube pin numbers for heaters not printed. Code field uses the drawing number 013606. Years not on the source.",
  sources: [{ file: "Amps1/Fender/Misc/Studio Bass.pdf", pages: "1", contains: ["schematic", "voltages"] }],
  specs: {
    power: "180W RMS into 8Ω",
    preamp: "2 × 7025/12AX7A, 1 × 12AU7, 1 × 12AT7",
    powerTubes: "6 × 6L6GC (push-pull, ultralinear)",
    rectifier: "Solid-state bridge (4 × 1A 800V)",
    bias: "fixed",
    controls: "Volume, Treble, Bass, Mid, Presence, 5-band EQ (80/190/390/1000/1850Hz), Output Level; Standby, Power, Ground switch",
    speaker: "8Ω total load",
    difficulty: 5,
    buildHours: "50–80",
    approxCost: "$1200–1800",
  },
  buildGuide: standardBuildGuide({
    rectifier: "solid-state",
    bias: "fixed",
    powerTube: "6L6GC",
    powerTubeCount: 6,
    board: "eyelet",
    deathCap: true,
    extraSteps: [
      { title: "Graphic equalizer", body: "V2 (12AU7, both halves in parallel) drives the equalizer: plate via 4µF onto the band-pot output line and cathode via 4µF onto the drive line. Each band is a 50K pot with a series cap and Fender inductor; the EQ return line goes to ground through 33K and to the foot-pedal jack." },
      { title: "Bias balance", body: "The 400Ω \"output tubes matching\" pot sets the balance between the two banks of three 6L6GC on a -61V bias supply." },
    ],
    finalNotes: "500V B+ with a 220µF/285V series reservoir pair: wait for the 39K bleeders before working. The .047 ground-switch cap is a death cap: omit it with a grounded cord.",
  }),
  biasing: standardBiasing({
    method: "fixed",
    tube: "6L6GC",
    tubeCount: 6,
    platePin: "3",
    cathodePin: "8",
    typicalPlate: "about +500V",
  }),
  mods: [],
  extraBom: standardHardware({ board: "eyelet", octal: 6, noval: 4, knobs: 12, extra: [{ item: "EQ inductors (011941, 011942, 011943, 2 × 011945, 011946)", qty: 6 }] }),
  schematic,
};

export default entry;
