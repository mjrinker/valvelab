import { linkedName, linkedParts, linkedRef } from "./schematic/gangs";
import type { Part, PartKind, Schematic } from "./schematic/types";
import { displayRating, displayValue, type DisplayPrefs } from "./schematic/format";
import { SYMBOLS, symbolFor } from "./schematic/symbols";

export interface KindInfo {
  what: string;
  buying: string;
  tips?: string[];
  danger?: string;
}

export const VARIABLE_CAP: KindInfo = {
  what: "A capacitor you can adjust. In the sound simulator it has a knob, so you can hear what different values do and then fit a fixed one.",
  buying: "Real variable capacitors stop at about 500pF, and most aren't made for tube plate voltages. To try values in an amp, use fixed 600V caps on a rotary switch, or solder in one at a time. Once you've chosen, order that value as a film or silver mica cap.",
  danger: "On a tube's plate its frame and shaft can be at full B+ voltage.",
};

export const KIND_INFO: Partial<Record<PartKind, KindInfo>> = {
  resistor: {
    what: "Resistors set operating voltages and currents: plate loads set a gain stage's gain, cathode resistors set bias, grid-leak resistors give the grid a DC path to ground, and dropping resistors split the power supply into stages.",
    buying:
      "Metal film is quiet and fine nearly everywhere. Carbon film or carbon comp give a vintage look but comp is noisier. Watch the wattage: resistors near the power supply or a power tube cathode need 1–5W.",
    tips: [
      "Read the color bands, then confirm the value with a meter before you solder it in.",
      "Plate resistors in the preamp drop over 100V. Use a part rated for at least 1/2W and 350V+.",
    ],
  },
  capacitor: {
    what: "Film capacitors pass AC signal while blocking DC. Coupling caps carry signal from one stage's plate (at a high DC voltage) to the next stage's grid (near 0V). Their value shapes bass response.",
    buying: "Use film (polyester or polypropylene) caps rated for at least 400V, more if the B+ is higher. Orange Drops, Mallory 150s and similar are common choices.",
    tips: ["A leaky coupling cap puts DC on the next grid and can cook a power tube. Use new caps, not old stock."],
  },
  ecap: {
    what: "Electrolytic caps store charge. In the power supply they smooth rectified AC into steady DC (filter caps). On a cathode they bypass the cathode resistor, raising gain (bypass caps).",
    buying:
      "Choose a voltage rating comfortably above the voltage the cap sees (filter caps: 450–500V, more for higher B+). Use 105 °C parts from a reputable brand (F&T, JJ, Nichicon, Kemet, CE).",
    tips: [
      "They are POLARIZED. The + side goes toward the higher voltage. A reversed filter cap can burst.",
      "The stripe on the can usually marks the NEGATIVE lead.",
    ],
    danger: "Filter caps hold a lethal charge long after the amp is unplugged. Always drain them and measure 0V before you touch anything.",
  },
  pot: {
    what: "Potentiometers are variable resistors used for volume and tone. The wiper slides along the resistance track.",
    buying: "Use 'audio' (log, A) taper for volume and most tone controls, and 'linear' (B) where a schematic calls for it. Full-size 24mm pots (CTS, Alpha) fit vintage-style chassis.",
    tips: ["Lug 1 is the counter-clockwise end, lug 2 the wiper, lug 3 the clockwise end. With the shaft pointing at you and the lugs down, lug 1 is on the left. Confirm with a meter: turn the shaft fully counter-clockwise and lug 1 to lug 2 reads near 0Ω."],
  },
  diode: {
    what: "Silicon diodes let current flow one way only. In amps they're used as solid-state rectifiers or as protection for tube rectifiers.",
    buying: "1N4007 (1000V, 1A) is the go-to rectifier diode for amps.",
    tips: ["The banded end is the cathode."],
  },
  triode: {
    what: "A triode is the basic amplifying tube. A small voltage on the grid controls a large current from cathode to plate, so the signal comes out bigger (and inverted) at the plate. Preamp tubes like the 12AX7 hold two triodes in one envelope.",
    buying: "Current-production tubes (JJ, Tung-Sol reissue, Sovtek, Electro-Harmonix) are fine. Buy from a seller that tests tubes (Tube Depot, Amplified Parts).",
    tips: ["Check the pin numbers against the socket from the BOTTOM (solder side). Pin 1 is clockwise of the gap.", "Use shielded wire for long grid runs."],
    danger: "The plate pins carry B+ (hundreds of volts) whenever the amp is on, and until the caps drain.",
  },
  pentode: {
    what: "The power tube converts the preamp's signal into enough current to drive the output transformer and speaker. The screen grid (G2) needs its own supply. The bias (idle current) has to be correct, or the tube runs cold and sounds thin, or runs hot and wears out fast.",
    buying: "Buy matched pairs or quads for push-pull amps. Single-ended amps can use any good tube.",
    tips: ["Check the bias after building and every time you change power tubes (see the Biasing tab)."],
    danger: "The plate and screen are at full B+.",
  },
  rectifier: {
    what: "The rectifier tube turns the transformer's high-voltage AC into pulsating DC. A tube rectifier 'sags' under load, which is part of the classic vintage feel.",
    buying: "5Y3, 5AR4/GZ34 and GZ34 differ in voltage drop and current. Only substitute where the power transformer's 5V winding can supply the filament current.",
    danger: "The filament pin (B+ out) is at full B+ voltage.",
  },
  ot: {
    what: "The output transformer matches the power tube's high-impedance plate circuit to the low-impedance speaker. It largely defines an amp's character.",
    buying: "Match the primary impedance, power rating and topology (single-ended or push-pull) to the circuit. Hammond, Mercury Magnetics, Heyboer, Classic Tone and Magnetic Components all make vintage-correct replacements.",
    danger: "Never run a tube amp without a speaker or load connected. The OT's voltage can spike and arc, killing the transformer or tubes.",
  },
  pt: {
    what: "The power transformer steps wall voltage up for the B+ supply (HV winding) and down for the tube heaters (6.3V) and rectifier filament (5V).",
    buying: "Match secondary voltages and current ratings to the schematic. Use the correct primary for your country's mains voltage.",
    danger: "The primary is at mains potential. The HV secondary is lethal.",
  },
  choke: {
    what: "A choke is an inductor in the power supply that filters ripple better than a resistor, with less voltage drop.",
    buying: "Match the inductance (henries) and current rating.",
  },
  jack: {
    what: "Signal in and out. Input jacks often use switched contacts that ground the input when no cable is plugged in.",
    buying: "Switchcraft or Cliff-style jacks are standard.",
    tips: ["Use shielded cable from the input jack to the first grid if the run is long."],
  },
  speaker: {
    what: "The load. Its impedance must match the OT secondary tap.",
    buying: "Match impedance (Ω) and power handling. Speaker choice changes the tone a lot.",
  },
  fuse: {
    what: "Protects the transformer and your house wiring if something fails.",
    buying: "Use the rated value and slow-blow type. A bigger fuse doesn't fix a problem, it just lets things burn.",
    danger: "Mains voltage.",
  },
  switch: { what: "Turns the amp on or off (power), or puts it in standby (B+ only).", buying: "Use a switch rated for mains voltage and current." },
  acin: {
    what: "Brings mains power in. A modern IEC inlet with a three-prong (grounded) cord is strongly recommended over vintage two-prong cords.",
    buying: "A 3-pin IEC C14 inlet, or a strain-relieved 3-conductor cord.",
    danger: "Earth goes straight to the chassis on its own dedicated bolt. This is the single most important safety connection in the amp.",
  },
  jacksw: {
    what: "A jack with an extra switch contact that touches the tip when nothing is plugged in. Fender used these on the inputs so an unused input grounds or reconfigures the input network.",
    buying: "Switchcraft 12A-style switched jacks (or Cliff-style with a switch).",
    tips: ["Check which lug is the switch contact with a meter: it reads 0Ω to the tip with no plug inserted, and open with a plug in."],
  },
  spdt: { what: "A switch that connects a common terminal to one of two others, e.g. a standby, bright or voltage selector.", buying: "Use a switch rated for the voltage and current it handles. Standby switches see full B+." },
  mswitch: {
    what: "A switch with several poles (separate circuits switched together) and throws (positions). The dashed line shows that one lever or knob moves every pole.",
    buying: "Two or three positions: a toggle or slide switch. More: a rotary switch. Check its voltage and current ratings, and whether it's make-before-break if pops matter.",
    tips: ["Find the lugs with a meter: in each position every common should read 0Ω to one throw, and nothing between poles."],
  },
  xfmr: {
    what: "A transformer with the windings shown: primaries on the left, secondaries on the right, with any taps. Power transformers step mains up and down; output transformers match the tubes to the speaker; others drive reverb tanks or provide bias.",
    buying: "Match every winding's voltage/impedance and current rating. Classic Tone, Mercury Magnetics, Heyboer and Hammond make replacements for most vintage amps.",
    danger: "Primaries are at mains potential and high-voltage secondaries are lethal.",
  },
  block: {
    what: "A sub-assembly drawn as a box with its connections: for example a reverb tank, a vibrato opto-coupler (neon bulb + light-dependent resistor), a solid-state device or a footswitch.",
    buying: "See the part notes for the specific type.",
  },
  lamp: { what: "Pilot light, usually powered from the 6.3V heater winding.", buying: "#47 bulb or an LED replacement." },
  ground: { what: "The common 0V reference, tied to the chassis. Grounding layout (star or bus) affects hum.", buying: "—" },
  junction: { what: "Wires that cross with a dot are connected.", buying: "—" },
  netlabel: {
    what: "Net labels connect points with the same name without drawing a wire, e.g. every 'B+3' point is one node.",
    buying: "—",
  },
};

export interface TubeInfo {
  name: string;
  type: string;
  maxPlateDiss?: number; // watts
  pinout: string;
  subs?: string;
}

export const TUBES: Record<string, TubeInfo> = {
  "12AX7": {
    name: "12AX7 / ECC83",
    type: "High-gain dual triode (µ≈100)",
    pinout: "1 plate A, 2 grid A, 3 cathode A, 4+5 heater (12.6V) / tie together for 6.3V, 6 plate B, 7 grid B, 8 cathode B, 9 heater center tap",
    subs: "12AT7 (less gain), 12AY7, 5751 (lower gain), 12AU7 (much lower gain)",
  },
  "6V6GT": {
    name: "6V6GT",
    type: "Beam power tetrode",
    maxPlateDiss: 14,
    pinout: "2 heater, 3 plate, 4 screen, 5 grid, 7 heater, 8 cathode",
    subs: "6V6S, 6V6GTA. A 6L6/5881 is only OK if the PT heater winding and OT can handle it.",
  },
  "5Y3GT": {
    name: "5Y3GT",
    type: "Full-wave rectifier",
    pinout: "2+8 filament (5V, 2A), 4 plate, 6 plate. B+ is taken from pin 8",
    subs: "5AR4/GZ34 gives higher B+ and less sag (draws 1.9A, check the PT); 5V4 is in between.",
  },
  EL84: { name: "EL84 / 6BQ5", type: "Power pentode", maxPlateDiss: 12, pinout: "2 grid, 3 cathode+g3, 4+5 heater, 7 plate, 9 screen" },
  "6L6GC": { name: "6L6GC", type: "Beam power tetrode", maxPlateDiss: 30, pinout: "2 heater, 3 plate, 4 screen, 5 grid, 7 heater, 8 cathode" },
  "5881": { name: "5881 / 6L6WGB", type: "Beam power tetrode", maxPlateDiss: 23, pinout: "same as 6L6" },
  EL34: { name: "EL34 / 6CA7", type: "Power pentode", maxPlateDiss: 25, pinout: "1 g3, 2 heater, 3 plate, 4 screen, 5 grid, 7 heater, 8 cathode" },
  KT66: { name: "KT66", type: "Beam tetrode", maxPlateDiss: 25, pinout: "same as 6L6" },
  KT88: { name: "KT88", type: "Beam tetrode", maxPlateDiss: 42, pinout: "same as 6L6" },
  "6550": { name: "6550", type: "Beam tetrode", maxPlateDiss: 35, pinout: "same as 6L6" },
};

export function tubeInfo(value?: string): TubeInfo | undefined {
  if (!value) return undefined;
  const v = value.toUpperCase().replace(/\s/g, "");
  return Object.entries(TUBES).find(([k]) => v.startsWith(k.toUpperCase()))?.[1];
}

/* ---------- Suppliers ---------- */

export interface SupplierLink {
  name: string;
  url: string;
}

const enc = encodeURIComponent;

export function supplierLinks(part: Pick<Part, "kind" | "value" | "rating">, name = SYMBOLS[part.kind].name): SupplierLink[] {
  const sym = SYMBOLS[part.kind];
  const q = [part.value, part.rating, part.kind === "ecap" ? "electrolytic capacitor" : name.toLowerCase()]
    .filter(Boolean)
    .join(" ");
  const tubeish = ["triode", "pentode", "rectifier"].includes(part.kind);
  const magnetic = ["ot", "pt", "choke"].includes(part.kind);
  const links: SupplierLink[] = [];
  if (tubeish) {
    links.push({ name: "Tube Depot", url: `https://www.tubedepot.com/search?q=${enc(part.value ?? "")}` });
    links.push({ name: "Amplified Parts", url: `https://www.amplifiedparts.com/search?keywords=${enc(part.value ?? "")}` });
  } else if (magnetic) {
    links.push({ name: "Amplified Parts", url: `https://www.amplifiedparts.com/search?keywords=${enc(`${sym.name} ${part.value ?? ""}`)}` });
    links.push({ name: "Mojotone", url: `https://www.mojotone.com/search?q=${enc(sym.name)}` });
    links.push({ name: "Hammond Mfg.", url: "https://www.hammfg.com/electronics/transformers/guitar" });
  } else {
    links.push({ name: "Mouser", url: `https://www.mouser.com/c/?q=${enc(q)}` });
    links.push({ name: "Digi-Key", url: `https://www.digikey.com/en/products/result?keywords=${enc(q)}` });
    links.push({ name: "Amplified Parts", url: `https://www.amplifiedparts.com/search?keywords=${enc(q)}` });
  }
  return links;
}

/* ---------- Bill of materials ---------- */

export interface BomLine {
  kind: PartKind;
  /** "Resistor", "Potentiometer (dual)", "Switch (DPDT)" */
  name: string;
  value: string;
  rating: string;
  refs: string[];
  qty: number;
}

const BOM_ORDER: PartKind[] = [
  "resistor", "capacitor", "ecap", "pot", "diode", "triode", "pentode", "rectifier",
  "pt", "ot", "xfmr", "choke", "jack", "jacksw", "speaker", "fuse", "switch", "spdt", "mswitch", "acin", "lamp", "block",
];

export function buildBom(s: Schematic, prefs?: DisplayPrefs): BomLine[] {
  const map = new Map<string, BomLine>();
  const dualTriodesSeen = new Set<string>();
  for (const p of s.parts) {
    if (!BOM_ORDER.includes(p.kind)) continue;
    // Two triode halves (V1a / V1b) are one physical tube.
    let ref = p.ref ?? "?";
    if (p.kind === "triode") {
      const base = ref.replace(/[ab]$/i, "");
      if (dualTriodesSeen.has(base)) {
        const line = map.get(`${p.kind}|${symbolFor(p).name}|${p.value}|${p.rating ?? ""}`);
        if (line && !line.refs.includes(base)) line.refs.push(base);
        continue;
      }
      dualTriodesSeen.add(base);
      ref = base;
    }
    // So are a dual pot's halves or a switch's poles drawn apart.
    const mates = linkedParts(p, s.parts);
    if (mates.length > 1) {
      if (mates[0].id !== p.id) continue;
      ref = linkedRef(mates);
    }
    const each = (f: (q: Part) => string | undefined) => [...new Set(mates.map((q) => f(q) ?? "").filter(Boolean))].join(" / ");
    // Group on the standard notation, so ".02" and ".02µF" are one line.
    const grouped = each((q) => displayValue(q));
    const groupedRating = each((q) => displayRating(q.rating));
    const name = mates.length > 1 ? linkedName(mates) : symbolFor(p).name;
    const key = `${p.kind}|${name}|${grouped}|${groupedRating}`;
    const line = map.get(key) ?? { kind: p.kind, name, value: each((q) => displayValue(q, prefs)), rating: each((q) => displayRating(q.rating, prefs)), refs: [], qty: 0 };
    line.refs.push(ref);
    line.qty++;
    map.set(key, line);
  }
  return [...map.values()].sort(
    (a, b) => BOM_ORDER.indexOf(a.kind) - BOM_ORDER.indexOf(b.kind) || a.value.localeCompare(b.value, undefined, { numeric: true }),
  );
}
