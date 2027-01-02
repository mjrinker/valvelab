import type { Part } from "./types";

/** Socket pins of tubes with one section to a symbol, by the symbol's pin names */
type Pins = Record<string, string>;
const OCTAL_POWER: Pins = { P: "3", G1: "5", G2: "4", K: "8" };
const NOVAL_CATHODE: Pins = { P1: "1", P2: "7", K: "3", F1: "4", F2: "5" };
const OCTAL_FILAMENT: Pins = { P1: "4", P2: "6", F1: "2", F2: "8" };

const PINS: [RegExp, Part["kind"], Pins][] = [
  [/^(EF86|6267)/, "pentode", { P: "6", G1: "9", G2: "1", K: "3" }],
  [/^6SJ7/, "pentode", { P: "8", G1: "4", G2: "6", K: "5" }],
  [/^(EL84|6BQ5|7189)/, "pentode", { P: "7", G1: "2", G2: "9", K: "3" }],
  [/^(6V6|6L6|5881|6550|KT66|KT77|KT88|KT90|EL34|6CA7|6K6|6F6)/, "pentode", OCTAL_POWER],
  [/^(EZ80|EZ81|6V4|6CA4)/, "rectifier", NOVAL_CATHODE],
  [/^(EZ90|6X4)/, "rectifier", { P1: "1", P2: "6", K: "7", F1: "3", F2: "4" }],
  [/^6X5/, "rectifier", { P1: "3", P2: "5", K: "8", F1: "2", F2: "7" }],
  [/^(5Y3|5U4|5R4|5V4|5AR4|GZ34|GZ30|GZ32)/, "rectifier", OCTAL_FILAMENT],
];
const type = (value: string | undefined) => (value ?? "").toUpperCase().replace(/^\s*(JJ|TUNG-SOL)\s*/, "").trim();

export const tubePins = (p: Pick<Part, "kind" | "value">): Pins | undefined => PINS.find(([re, kind]) => kind === p.kind && re.test(type(p.value)))?.[2];

/** Rectifiers with a cathode of their own, apart from the heater */
export const hasCathode = (value: string | undefined) => /^(EZ80|EZ81|EZ90|6V4|6CA4|6X4|6X5)/.test(type(value));

const same = (a: Pins | undefined, b: Pins | undefined) => {
  const [x, y] = [a, b].map((o) => Object.entries(o ?? {}).filter(([, v]) => v).sort().join());
  return x === y;
};

/** The usual pin numbers, if this tube is marked with others (or none) */
export const otherPins = (p: Part): Pins | undefined => {
  const usual = tubePins(p);
  return usual && !same(p.pinNums, usual) ? usual : undefined;
};

/**
 * What else changes with a tube's type: its pin numbers, unless they've been set by hand, and
 * whether a rectifier's cathode is drawn.
 */
export function retube(p: Part, value: string): Partial<Part> {
  const next = { ...p, value };
  const [was, now] = [tubePins(p), tubePins(next)];
  const untouched = same(p.pinNums, undefined) || same(p.pinNums, was);
  return {
    value,
    ...(untouched && (now || was) && { pinNums: now && { ...now } }),
    ...(p.kind === "rectifier" && !p.cathode && hasCathode(value) && { cathode: true }),
  };
}
