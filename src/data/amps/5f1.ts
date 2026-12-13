import type { Part, PartKind, Rotation, Schematic, Wire } from "@/lib/schematic/types";
import type { AmpEntry } from "../types";
import { layout5F1 } from "./5f1-layout";

let wn = 0;
const p = (kind: PartKind, id: string, x: number, y: number, rot: Rotation, extra: Partial<Part> = {}): Part => ({
  id, kind, x, y, rot, ...extra,
});
const w = (a: string, b: string, extra: Partial<Wire> = {}): Wire => ({ id: `w${++wn}`, a, b, ...extra });
const gnd = (id: string, x: number, y: number) => p("ground", id, x, y, 0);
const jn = (id: string, x: number, y: number) => p("junction", id, x, y, 0);
const nl = (id: string, x: number, y: number, rot: Rotation, label: string, voltage?: string) =>
  p("netlabel", id, x, y, rot, { label, voltages: voltage ? { net: voltage } : undefined });

const parts: Part[] = [
  /* ---------- Input & first gain stage ---------- */
  p("jack", "J1", 80, 300, 0, { ref: "J1", value: "Input", role: "Guitar input. The original 5F1 has two inputs (Hi/Lo). This version simplifies to one." }),
  gnd("G1", 110, 340),
  p("resistor", "R1", 170, 300, 0, {
    ref: "R1", value: "68k", rating: "1/2W",
    role: "Grid stopper. With the 1M (R2) it forms the input network, and it filters radio-frequency junk before V1a's grid.",
  }),
  p("resistor", "R2", 140, 360, 90, { ref: "R2", value: "1M", rating: "1/2W", role: "Input grid-leak. Gives V1a's grid a DC path to ground so it sits at 0V." }),
  gnd("G2", 140, 410),
  p("triode", "V1a", 260, 300, 0, {
    ref: "V1a", value: "12AX7",
    role: "First gain stage. Amplifies the guitar signal roughly 50×.",
    pinNums: { P: "1", G: "2", K: "3" },
    voltages: { P: "≈ 150–170V", K: "≈ 1.3–1.6V" },
  }),
  p("resistor", "R3", 260, 200, 90, { ref: "R3", value: "100k", rating: "1/2W", role: "Plate load for V1a. The signal voltage develops across it." }),
  nl("NB3a", 260, 150, 270, "B+3", "≈ 250V"),
  p("resistor", "R4", 260, 400, 90, {
    ref: "R4", value: "1.5k", rating: "1/2W",
    role: "Shared cathode resistor for both V1 triodes. It sets their bias (about 1.5V on the cathode).",
  }),
  p("ecap", "C1", 320, 400, 90, {
    ref: "C1", value: "25µF", rating: "25V",
    role: "Cathode bypass cap. It removes AC feedback at the cathode for maximum gain and fuller bass.",
  }),
  gnd("G3", 260, 450),
  gnd("G4", 320, 450),
  nl("NK1", 350, 370, 0, "V1 CATH"),

  /* ---------- Volume & second gain stage ---------- */
  p("capacitor", "C2", 330, 260, 0, { ref: "C2", value: "0.022µF", rating: "400V", role: "Coupling cap. Passes V1a's signal to the volume pot and blocks its plate DC." }),
  p("pot", "VR1", 400, 300, 90, { ref: "VR1", value: "1M audio", role: "Volume control. A voltage divider feeding the second gain stage." }),
  gnd("G5", 400, 350),
  p("triode", "V1b", 520, 300, 0, {
    ref: "V1b", value: "12AX7",
    role: "Second gain stage. Drives the power tube.",
    pinNums: { P: "6", G: "7", K: "8" },
    voltages: { P: "≈ 150–170V", K: "≈ 1.3–1.6V" },
  }),
  p("resistor", "R5", 520, 200, 90, { ref: "R5", value: "100k", rating: "1/2W", role: "Plate load for V1b." }),
  nl("NB3b", 520, 150, 270, "B+3", "≈ 250V"),
  nl("NK2", 520, 370, 90, "V1 CATH"),
  p("capacitor", "C3", 590, 260, 0, { ref: "C3", value: "0.022µF", rating: "400V", role: "Coupling cap to the power tube grid." }),
  jn("J2", 650, 300),
  p("resistor", "R6", 650, 360, 90, { ref: "R6", value: "220k", rating: "1/2W", role: "Power tube grid-leak. Holds the 6V6 grid at 0V DC." }),
  gnd("G6", 650, 410),

  /* ---------- Power stage ---------- */
  p("pentode", "V2", 720, 300, 0, {
    ref: "V2", value: "6V6GT",
    role: "Single-ended class-A power tube. Drives the output transformer. It is cathode-biased, so there's no bias pot to adjust.",
    pinNums: { P: "3", G1: "5", G2: "4", K: "8" },
    voltages: { P: "≈ 330–345V", K: "≈ 18–22V" },
  }),
  nl("NB2a", 800, 290, 0, "B+2", "≈ 340V"),
  p("resistor", "R7", 720, 400, 90, {
    ref: "R7", value: "470Ω", rating: "5W",
    role: "Power tube cathode resistor. Sets the 6V6 idle current. Measuring the voltage across it is how you check the bias.",
  }),
  p("ecap", "C4", 780, 400, 90, { ref: "C4", value: "25µF", rating: "50V", role: "Cathode bypass for the 6V6. More gain and output." }),
  gnd("G7", 720, 450),
  gnd("G8", 780, 450),
  p("ot", "OT", 860, 220, 0, {
    ref: "OT", value: "5k : 8Ω", rating: "SE, 5W+",
    role: "Single-ended output transformer, about 5kΩ primary. Couples the 6V6 plate to the speaker.",
    pinNums: { P: "blue", BP: "red", S1: "", S2: "" },
  }),
  nl("NB1a", 790, 240, 180, "B+1", "≈ 350V"),
  jn("J3", 940, 200),
  jn("J4", 940, 240),
  gnd("G9", 940, 270),
  p("speaker", "SPK", 1010, 220, 0, { ref: "SPK", value: "8Ω", role: "Original: 6\" or 8\" speaker. Many builders use a 10\" for fuller sound." }),
  p("resistor", "R8", 940, 150, 90, {
    ref: "R8", value: "22k", rating: "1/2W",
    role: "Negative feedback resistor. Feeds part of the speaker signal back to V1's cathodes, tightening the sound. Larger value = less feedback = more grit.",
  }),
  nl("NK3", 940, 100, 270, "V1 CATH"),

  /* ---------- Power supply ---------- */
  p("acin", "AC", 60, 620, 0, { ref: "AC", value: "IEC inlet", role: "Mains input. Use a 3-prong grounded inlet; the earth pin bolts straight to the chassis." }),
  gnd("G10", 50, 670),
  p("fuse", "F1", 150, 610, 0, { ref: "F1", value: "1A", rating: "slow-blow", role: "Mains fuse (120V). Use 0.5A slow-blow for 230V mains." }),
  p("switch", "SW1", 240, 610, 0, { ref: "SW1", value: "Power", role: "Power switch. It switches the hot (line) side." }),
  p("pt", "PT", 380, 640, 0, {
    ref: "PT", value: "325-0-325V @ 50mA", rating: "5V 2A, 6.3V 2A",
    role: "Power transformer. A Champ-replacement PT (e.g. Hammond 290 series or a Classic Tone / Mercury 5F1 type) fits.",
  }),
  gnd("G11", 450, 610),
  p("rectifier", "V3", 560, 480, 0, {
    ref: "V3", value: "5Y3GT",
    role: "Full-wave tube rectifier. B+ comes off the filament (pin 8).",
    pinNums: { P1: "4", P2: "6", F1: "2", F2: "8" },
  }),
  jn("J5", 570, 660),
  jn("J6", 650, 660),
  p("ecap", "C5", 650, 710, 90, { ref: "C5", value: "16µF", rating: "450V", role: "First filter (reservoir) cap. Feeds B+1 to the OT." }),
  gnd("G12", 650, 760),
  nl("NB1b", 650, 630, 270, "B+1", "≈ 350V"),
  p("resistor", "R9", 720, 660, 0, { ref: "R9", value: "10k", rating: "2W", role: "Dropping resistor. Decouples the screen supply (B+2) from B+1." }),
  jn("J7", 780, 660),
  p("ecap", "C6", 780, 710, 90, { ref: "C6", value: "16µF", rating: "450V", role: "Screen supply filter cap (B+2)." }),
  gnd("G13", 780, 760),
  nl("NB2b", 780, 630, 270, "B+2", "≈ 340V"),
  p("resistor", "R10", 850, 660, 0, { ref: "R10", value: "22k", rating: "1W", role: "Dropping resistor for the preamp supply (B+3)." }),
  jn("J8", 910, 660),
  p("ecap", "C7", 910, 710, 90, { ref: "C7", value: "8µF", rating: "450V", role: "Preamp supply filter cap (B+3). Keeps preamp hum low." }),
  gnd("G14", 910, 760),
  nl("NB3c", 910, 630, 270, "B+3", "≈ 250V"),
  nl("NH1", 470, 680, 0, "HTR A"),
  nl("NH2", 470, 700, 0, "HTR B"),
];

wn = 0;
const wires: Wire[] = [
  // input
  w("J1.T", "R1.1"),
  w("J1.S", "G1.g"),
  w("R1.1", "R2.1"),
  w("R2.2", "G2.g"),
  w("R1.2", "V1a.G"),
  // V1a
  w("V1a.P", "R3.2"),
  w("R3.1", "NB3a.n"),
  w("V1a.K", "R4.1"),
  w("R4.1", "C1.+"),
  w("C1.+", "NK1.n"),
  w("R4.2", "G3.g"),
  w("C1.-", "G4.g"),
  w("V1a.P", "C2.1"),
  w("C2.2", "VR1.cw"),
  w("VR1.ccw", "G5.g"),
  w("VR1.w", "V1b.G"),
  // V1b
  w("V1b.P", "R5.2"),
  w("R5.1", "NB3b.n"),
  w("V1b.K", "NK2.n"),
  w("V1b.P", "C3.1"),
  w("C3.2", "J2.j", { route: "vh" }),
  w("J2.j", "V2.G1"),
  w("J2.j", "R6.1"),
  w("R6.2", "G6.g"),
  // V2
  w("V2.G2", "NB2a.n"),
  w("V2.K", "R7.1"),
  w("R7.1", "C4.+"),
  w("R7.2", "G7.g"),
  w("C4.-", "G8.g"),
  w("V2.P", "OT.P", { route: "vh" }),
  w("OT.BP", "NB1a.n"),
  w("OT.S1", "J3.j"),
  w("J3.j", "SPK.+"),
  w("OT.S2", "J4.j"),
  w("J4.j", "SPK.-"),
  w("J4.j", "G9.g"),
  w("J3.j", "R8.2"),
  w("R8.1", "NK3.n"),
  // mains
  w("AC.L", "F1.1"),
  w("AC.E", "G10.g"),
  w("F1.2", "SW1.1"),
  w("SW1.2", "PT.L"),
  w("AC.N", "PT.N", { route: "vh" }),
  w("PT.HVCT", "G11.g"),
  w("PT.HV1", "V3.P1", { via: [[470, 580], [470, 420], [540, 420]] }),
  w("PT.HV2", "V3.P2", { via: [[490, 620], [490, 410], [580, 410]] }),
  w("PT.R1", "V3.F1", { via: [[520, 640], [520, 540], [550, 540]] }),
  w("PT.R2", "J5.j"),
  w("J5.j", "V3.F2"),
  w("PT.H1", "NH1.n"),
  w("PT.H2", "NH2.n"),
  // filter string
  w("J5.j", "J6.j"),
  w("J6.j", "C5.+"),
  w("J6.j", "NB1b.n"),
  w("C5.-", "G12.g"),
  w("J6.j", "R9.1"),
  w("R9.2", "J7.j"),
  w("J7.j", "C6.+"),
  w("J7.j", "NB2b.n"),
  w("C6.-", "G13.g"),
  w("J7.j", "R10.1"),
  w("R10.2", "J8.j"),
  w("J8.j", "C7.+"),
  w("J8.j", "NB3c.n"),
  w("C7.-", "G14.g"),
];

export const schematic5F1: Schematic = {
  title: "5F1-style single-ended 6V6",
  parts,
  wires,
  annotations: [
    {
      id: "a1",
      x: 40,
      y: 800,
      width: 900,
      text: "Heaters: run a tightly twisted pair from HTR A / HTR B to V1 pins 4+5 (tied) and pin 9, and to V2 pins 2 and 7. If the 6.3V winding has no center tap, add two 100Ω resistors from each heater leg to ground (artificial center tap). The 5Y3 filament is powered by the separate 5V winding.",
    },
    { id: "a2", x: 40, y: 80, width: 520, text: "Typical DC voltages are approximate (120V mains, unloaded speaker). Expect ±10–15%." },
  ],
};

export const amp5F1: AmpEntry = {
  slug: "5f1-single-ended-6v6",
  name: "5F1-Style Single-Ended 6V6",
  inspiredBy: "Fender® Champ, 5F1 circuit (1955–64)",
  era: "1950s tweed",
  summary:
    "The classic first build. One volume knob, one 12AX7, one 6V6 and a tube rectifier. About 5 watts of class-A tone that breaks up early and records beautifully. Few parts, a simple layout and cathode bias (nothing to adjust) make it the most recommended starter amp.",
  verification: "draft",
  verificationNote:
    "Transcribed by hand from the widely published 5F1 circuit, simplified to one input. Cross-check every value against a reference schematic before ordering parts. This entry is a demo of the format until it has been reviewed.",
  specs: {
    power: "≈ 5W",
    preamp: "1 × 12AX7",
    powerTubes: "1 × 6V6GT (single-ended, class A)",
    rectifier: "5Y3GT",
    bias: "cathode",
    controls: "Volume",
    speaker: "8Ω (6\"–10\")",
    difficulty: 1,
    buildHours: "10–20",
    approxCost: "$300–500",
  },
  buildGuide: [
    {
      title: "Read the safety page and gather tools",
      body: "Tools: a 40–60W temperature-controlled iron, 60/40 or 63/37 rosin-core solder, a digital multimeter with 600V+ rating and clip leads, a drain resistor or clip lead with a 10k 5W resistor, flush cutters, wire strippers, and a light-bulb limiter for the first power-up.",
      warning: "This amp has 350V+ DC inside. That's enough to kill you. Read the Safety page before you start.",
    },
    {
      title: "Order parts and plan the layout",
      body: "Order from the Parts tab. You'll also need a chassis (a 5F1-size tweed chassis or a punched kit chassis), an eyelet or turret board, 2 octal sockets and one 9-pin socket, 20–22 AWG cloth-push-back or PVC wire rated 600V, and hardware. Lay the parts out on the board to match a layout diagram before you solder anything.",
    },
    {
      title: "Mount hardware",
      body: "Mount the transformers, sockets (in the right orientation, pin 1 positions matter for short leads), jacks, pot, fuse holder, switch and IEC inlet. Use star washers on transformer bolts so they bond to the chassis.",
    },
    {
      title: "Wire the mains and safety ground",
      body: "IEC earth goes to its OWN chassis bolt, with a star washer and a lock nut, and nothing else on that bolt. Line goes from the IEC through the fuse, then the switch, then the PT primary (usually black). Neutral (usually white) goes to the other primary lead. Heat-shrink every mains joint.",
      warning: "Verify continuity from the IEC earth pin to bare chassis before moving on.",
    },
    {
      title: "Heaters",
      body: "Twist the 6.3V pair tightly and route it along the chassis edges, away from the input. On V1, tie pins 4 and 5 together for one leg and use pin 9 for the other. On V2, use pins 2 and 7. Ground the heater center tap, or fit 100Ω resistors from each leg to ground.",
    },
    {
      title: "Rectifier & power supply",
      body: "HV secondaries (usually red) go to 5Y3 pins 4 and 6. The red/yellow center tap goes to ground. The 5V winding (yellow) goes to pins 2 and 8. Take B+ from pin 8 to the first filter cap. Build the filter string C5 → R9 → C6 → R10 → C7. Double-check every electrolytic's polarity.",
      warning: "A reversed filter cap can vent or explode at power-up.",
    },
    {
      title: "Populate the board",
      body: "Solder the resistors and caps to the eyelet board, following the layout. Leave leads a little long and dress them neatly. Check each value with a meter before soldering.",
    },
    {
      title: "Wire the board to the sockets and controls",
      body: "Keep grid leads short. Use shielded wire for the input jack to V1 pin 2 if the run is longer than a couple of inches (ground the shield at one end only). Wire the volume pot: the cap from V1a goes to lug 3, lug 1 goes to ground, and the wiper goes to V1 pin 7.",
    },
    {
      title: "Output transformer & speaker",
      body: "OT primary: the plate lead (often blue or brown) goes to 6V6 pin 3, and the red lead goes to B+1. The secondary goes to the speaker jack. Connect the 22k feedback resistor from the speaker hot to V1's cathodes.",
      warning: "Never power the amp with tubes installed and no speaker (or a proper load resistor) connected.",
    },
    {
      title: "Pre-power checks",
      body: "Inspect every joint. Measure the resistance from B+1 to ground (with the meter's + lead on B+): it should climb slowly as the caps charge, not read near 0Ω. Confirm the heater wiring and that the fuse value is correct.",
    },
    {
      title: "First power-up (staged)",
      body: "1) Plug in through a light-bulb limiter (a 60–100W incandescent bulb in series), with no tubes installed. Measure the heater (≈6.3–7V AC) and 5V windings. 2) Power off, drain, then fit only the 5Y3. Expect high unloaded B+ (≈ 450V or more). 3) Power off, drain, fit all the tubes and connect the speaker. Compare your voltages with the values on the schematic (± 10–15%).",
    },
    {
      title: "Check the bias and play",
      body: "Follow the Biasing tab. If the amp squeals or howls as you turn up the volume, the feedback is positive: swap the two OT secondary leads.",
    },
  ],
  biasing: {
    method: "cathode",
    summary:
      "This amp is cathode-biased: the 470Ω resistor on the 6V6 cathode sets the idle current automatically, so there's no bias pot. You still verify that the tube is running within its rated plate dissipation.",
    steps: [
      "Warm the amp up for a few minutes with the speaker connected and volume at zero.",
      "Measure DC voltage from 6V6 pin 8 (cathode) to ground: Vk. Typical is 18–22V.",
      "Measure DC voltage from 6V6 pin 3 (plate) to ground: Vp. Typical is about 330–345V.",
      "Cathode current Ik = Vk ÷ 470Ω. The plate current is about 95% of that (the screen takes the rest).",
      "Plate dissipation ≈ (Vp − Vk) × Ia. Compare it with the 6V6's 14W rating using the calculator below.",
      "Champs commonly idle at 85–100% of max. If you're over 100%, change the cathode resistor to 560Ω.",
    ],
    tube: "6V6GT",
    cathodeResistor: 470,
  },
  mods: [
    {
      title: "Add a power-tube grid stopper",
      body: "Fit a 1.5k resistor directly at 6V6 pin 5, in series with the grid lead. It suppresses parasitic oscillation and cleans up breakup.",
    },
    {
      title: "Cooler bias / longer tube life",
      body: "Change R7 from 470Ω to 560Ω (5W). This lowers idle dissipation for a slightly earlier, softer breakup.",
    },
    {
      title: "Feedback switch",
      body: "Wire an SPST switch in series with R8 (22k). Opening it removes the feedback: more gain, looser bass, more raw breakup. Some builders use 47k–100k for a middle ground.",
    },
    {
      title: "Bigger speaker",
      body: "A 10\" speaker in a larger cab (a 'Vibro-Champ-style' build) gives far more low end than the original 6\" or 8\".",
    },
    {
      title: "5AR4 rectifier",
      body: "Gives higher B+ and less sag: more headroom and a louder amp. Only do this if the PT's 5V winding is rated for 1.9A, and recheck the bias afterwards (the voltages rise).",
    },
  ],
  extraBom: [
    { item: "Chassis (5F1-size, punched)", qty: 1 },
    { item: "Eyelet or turret board", qty: 1 },
    { item: "Octal tube socket (V2, V3)", qty: 2 },
    { item: "9-pin tube socket (V1) + shield", qty: 1 },
    { item: "Fuse holder (panel mount)", qty: 1 },
    { item: "Cap can or clamps for C5/C6/C7", qty: 1 },
    { item: "Knob, chicken-head or tweed-style", qty: 1 },
    { item: "Hookup wire, 20–22 AWG, 600V (several colors)", qty: 1 },
    { item: "Shielded cable for the input lead", qty: 1 },
    { item: "Heat-shrink, star washers, nuts & bolts", qty: 1 },
    { item: "Speaker cabinet / combo cab", qty: 1 },
  ],
  schematic: schematic5F1,
  layout: layout5F1,
};
