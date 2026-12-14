import type { AmpEntry, BuildStep } from "./types";

/**
 * Shared, parameterized build-guide and biasing text. Each catalog entry calls
 * these with its own facts and adds amp-specific steps/notes, so guidance stays
 * consistent (and safe) across hundreds of circuits.
 */

export interface GuideOptions {
  rectifier: "tube" | "solid-state";
  /** e.g. "5Y3GT" */
  rectifierTube?: string;
  bias: "cathode" | "fixed";
  /** e.g. "6V6GT" */
  powerTube: string;
  powerTubeCount: number;
  board: "eyelet" | "turret" | "tagstrip" | "pcb" | "point-to-point";
  standby?: boolean;
  reverb?: boolean;
  /** How the tremolo/vibrato works, if any */
  tremolo?: "bias" | "opto" | "cathode" | "other";
  /** The original has a line-to-ground "death cap" (and/or a 2-prong cord) */
  deathCap?: boolean;
  /** Approximate unloaded B+ at first power-up with only the rectifier, e.g. "≈ 450V" */
  unloadedBPlus?: string;
  /** Extra steps inserted before "Pre-power checks" */
  extraSteps?: BuildStep[];
  /** Extra notes appended to the final step */
  finalNotes?: string;
}

export function standardBuildGuide(o: GuideOptions): BuildStep[] {
  const boardWord = { eyelet: "eyelet board", turret: "turret board", tagstrip: "tag strips", pcb: "circuit board", "point-to-point": "point-to-point terminals" }[o.board];
  const pt = o.powerTubeCount > 1 ? `${o.powerTubeCount} × ${o.powerTube}` : o.powerTube;
  const steps: BuildStep[] = [
    {
      title: "Read the safety page and gather tools",
      body: "You need a 40–60W temperature-controlled iron, 60/40 or 63/37 rosin-core solder, a digital multimeter rated 600V+ with clip leads, a capacitor drain tool (a 10k–100k 5W resistor on clip leads), flush cutters, wire strippers, and a light-bulb limiter for the first power-up.",
      warning: "This amp runs at several hundred volts DC. That can kill you, even after it's unplugged. Read the Safety page first.",
    },
    {
      title: "Order parts and plan the layout",
      body: `Order from the Parts tab, then lay the components out on the ${boardWord} following the Wiring view before soldering anything. Use 600V-rated hookup wire (cloth push-back or PVC) in several colors so the wiring stays readable.`,
    },
    {
      title: "Mount the hardware",
      body: "Mount the transformers, tube sockets (oriented as in the Wiring view so leads stay short), jacks, pots, switches, fuse holder and power inlet. Use star washers so hardware bonds to the chassis.",
    },
    {
      title: "Wire the mains and safety earth",
      body:
        "Use a 3-prong IEC inlet or cord. Earth goes to its own chassis bolt with a star washer and lock nut, with nothing else on that bolt. Line (hot) goes through the fuse, then the power switch, to the power transformer primary." +
        (o.deathCap ? " The original used a line-to-chassis capacitor (\"death cap\") and a ground switch: leave both out of a modern build." : ""),
      warning: "Confirm continuity from the earth pin to bare chassis before moving on. Heat-shrink every mains joint.",
    },
    {
      title: "Heaters",
      body: "Twist the 6.3V heater pair tightly and run it along the chassis edges, away from signal wiring, to every tube's heater pins and the pilot light. Ground the heater center tap, or fit two 100Ω resistors from each heater leg to ground if the transformer has no center tap.",
    },
    {
      title: o.rectifier === "tube" ? "Rectifier and power supply" : "Rectifier diodes and power supply",
      body:
        (o.rectifier === "tube"
          ? `Wire the high-voltage secondaries to the ${o.rectifierTube ?? "rectifier"} plates and the 5V winding to its filament; B+ comes off the filament. `
          : "Install the rectifier diodes with the banded (cathode) ends toward B+. ") +
        "Build the filter string as drawn: each electrolytic's + lead toward B+. Fit a bleeder resistor across the first filter cap if the schematic doesn't have one: it makes draining safer." +
        (o.standby ? " Wire the standby switch in series with B+ as shown." : ""),
      warning: "A reversed electrolytic can vent or explode at power-up. Check every one.",
    },
    {
      title: `Populate the ${boardWord}`,
      body: "Solder the resistors and capacitors in place following the Wiring view. Check every value with a meter (or the color bands) before soldering, and keep leads neat.",
    },
    {
      title: "Wire the board to the sockets and controls",
      body: "Keep grid leads short and away from plate and heater wiring. Use shielded cable for long runs from the input jack or to the volume pot, grounded at one end only. Tap any wire in the Wiring view to see exactly where both ends go.",
    },
  ];
  if (o.reverb)
    steps.push({
      title: "Reverb circuit",
      body: "Wire the reverb driver and recovery stages as shown, using shielded cable to the tank's RCA jacks. Mount the tank in its bag/cabinet, input and output the right way round (check the tank's markings).",
    });
  if (o.tremolo)
    steps.push({
      title: o.tremolo === "opto" ? "Vibrato (opto) circuit" : "Tremolo circuit",
      body:
        o.tremolo === "opto"
          ? "The vibrato uses a neon bulb + light-dependent resistor (the \"roach\"). Wire it as shown and dress its leads away from the input stage; the oscillator can tick into the signal if they run together."
          : "Wire the tremolo oscillator as shown and keep its wiring away from the input stage to avoid ticking.",
    });
  steps.push(
    {
      title: "Output transformer and speaker",
      body: "Connect the output transformer primary to the power tube plate(s) and B+ as shown, and the secondary to the speaker jack. If the amp has negative feedback, it comes from the speaker jack to the phase inverter or preamp as drawn.",
      warning: "Never power the amp with tubes installed and no speaker (or a proper load resistor) connected.",
    },
    ...(o.extraSteps ?? []),
    {
      title: "Pre-power checks",
      body: "Inspect every joint. With the meter's + lead on B+, measure resistance to ground: it should climb as the caps charge, never sit near 0Ω. Check heater wiring, fuse value and that the Wiring view's check shows no errors for your build.",
    },
    {
      title: "First power-up (staged)",
      body: `Use a light-bulb limiter. 1) No tubes: check heater (≈6.3–7V AC) and ${o.rectifier === "tube" ? "5V and HV" : "HV"} AC voltages. 2) Power off and drain, then ${o.rectifier === "tube" ? `fit only the ${o.rectifierTube ?? "rectifier"}` : "power up with no tubes"}: expect high unloaded B+${o.unloadedBPlus ? ` (${o.unloadedBPlus})` : ""}. 3) Power off and drain, fit all tubes, connect the speaker, and compare voltages with the schematic (±10–20%).`,
    },
    {
      title: o.bias === "fixed" ? "Set the bias and play" : "Check the bias and play",
      body:
        `Follow the Biasing tab for the ${pt}. If the amp squeals or howls as you turn it up, the negative feedback is positive: swap the two output transformer secondary leads.` +
        (o.finalNotes ? ` ${o.finalNotes}` : ""),
    },
  );
  return steps;
}

export interface BiasOptions {
  method: "cathode" | "fixed";
  /** e.g. "6L6GC" (must match a TUBES key for the calculator default) */
  tube: string;
  tubeCount: number;
  /** pin numbers for the measurement instructions */
  platePin?: string;
  cathodePin?: string;
  /** cathode bias: resistor value (Ω) and whether all power tubes share it */
  cathodeResistor?: number;
  sharedCathodeResistor?: boolean;
  /** fixed bias: how it's adjusted */
  adjust?: "pot" | "balance" | "fixed-resistor";
  /** typical readings from the schematic, e.g. "≈ 20V" */
  typicalCathode?: string;
  typicalPlate?: string;
  /** e.g. "-48V" */
  typicalGridBias?: string;
}

export function standardBiasing(o: BiasOptions): AmpEntry["biasing"] {
  const pp = o.platePin ? ` (pin ${o.platePin})` : "";
  const kp = o.cathodePin ? ` (pin ${o.cathodePin})` : "";
  if (o.method === "cathode") {
    const shared = o.sharedCathodeResistor && o.tubeCount > 1;
    return {
      method: "cathode",
      tube: o.tube,
      cathodeResistor: o.cathodeResistor,
      summary: `This amp is cathode-biased: the ${o.cathodeResistor ? `${o.cathodeResistor}Ω ` : ""}cathode resistor sets the idle current automatically, so there's no bias adjustment. You still check that the ${o.tube}${o.tubeCount > 1 ? "s run" : " runs"} within ${o.tubeCount > 1 ? "their" : "its"} plate dissipation rating.`,
      steps: [
        "Warm the amp up for a few minutes with the speaker connected and the volume down.",
        `Measure DC volts from the ${o.tube} cathode${kp} to ground: Vk.${o.typicalCathode ? ` Typical: ${o.typicalCathode}.` : ""}`,
        `Measure DC volts from the plate${pp} to ground: Vp.${o.typicalPlate ? ` Typical: ${o.typicalPlate}.` : ""}`,
        `Cathode current = Vk ÷ the cathode resistor${shared ? `, divided by ${o.tubeCount} because the tubes share it (enter double the resistor value in the calculator for a pair)` : ""}. Plate current is about 95% of that.`,
        "Plate dissipation ≈ (Vp − Vk) × plate current. Check it with the calculator below.",
        "Class-A cathode-biased amps commonly idle at 70–100% of max. Above 100%, increase the cathode resistor value.",
      ],
    };
  }
  const how =
    o.adjust === "pot"
      ? "Adjust the bias pot until each tube sits at the target current."
      : o.adjust === "balance"
        ? "This amp has a bias balance control rather than a level control: it balances the pair. To change the overall level, change the bias supply's fixed resistor (many builders convert to an adjustable bias pot)."
        : "The bias is set by a fixed resistor in the bias supply. To change it, change that resistor (or convert to an adjustable bias pot, a common and recommended mod).";
  return {
    method: "fixed",
    tube: o.tube,
    summary: `This amp is fixed-bias: a negative voltage on the ${o.tube} grids${o.typicalGridBias ? ` (about ${o.typicalGridBias})` : ""} sets the idle current. It must be checked and set whenever power tubes are changed.`,
    steps: [
      "Fit 1Ω 1W resistors between each power tube cathode and ground (or use a bias probe). The millivolt reading across each one equals its cathode current in mA.",
      "Before fitting power tubes, power up and confirm there is negative voltage on every power tube grid. No bias voltage means runaway current: stop and fix it.",
      "Warm up with the speaker connected and volume down. Measure each tube's current and its plate voltage" + (pp ? pp : "") + ".",
      "Use the calculator below to find the dissipation. Push-pull class AB amps usually idle at 50–70% of max.",
      how,
      "Re-check after 15 minutes of playing; values drift as the amp warms up.",
    ],
  };
}

/** Typical hardware not drawn on the schematic. */
export function standardHardware(o: {
  board: GuideOptions["board"];
  octal?: number;
  noval?: number;
  mini7?: number;
  knobs?: number;
  capCan?: boolean;
  reverbTank?: boolean;
  footswitch?: boolean;
  extra?: { item: string; qty: number }[];
}): { item: string; qty: number }[] {
  const out: { item: string; qty: number }[] = [{ item: "Chassis (punched for this model)", qty: 1 }];
  out.push({ item: { eyelet: "Eyelet board", turret: "Turret board", tagstrip: "Tag strips", pcb: "Circuit board", "point-to-point": "Terminal strips" }[o.board], qty: 1 });
  if (o.octal) out.push({ item: "Octal tube socket", qty: o.octal });
  if (o.noval) out.push({ item: "9-pin (noval) tube socket + shield", qty: o.noval });
  if (o.mini7) out.push({ item: "7-pin miniature tube socket", qty: o.mini7 });
  if (o.knobs) out.push({ item: "Knobs", qty: o.knobs });
  if (o.capCan) out.push({ item: "Filter cap can / doghouse with clamps", qty: 1 });
  if (o.reverbTank) out.push({ item: "Reverb tank (matching input/output impedance)", qty: 1 });
  if (o.footswitch) out.push({ item: "Footswitch + cable", qty: 1 });
  out.push(
    { item: "Fuse holder (panel mount)", qty: 1 },
    { item: "3-prong IEC inlet or cord with strain relief", qty: 1 },
    { item: "Pilot light assembly", qty: 1 },
    { item: "Hookup wire 20–22 AWG, 600V, several colors", qty: 1 },
    { item: "Shielded cable for input / long grid runs", qty: 1 },
    { item: "Heat-shrink, star washers, nuts & bolts", qty: 1 },
    { item: "Speaker cabinet / combo cab", qty: 1 },
    ...(o.extra ?? []),
  );
  return out;
}
