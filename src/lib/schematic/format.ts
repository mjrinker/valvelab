import { potValues } from "./gangs";
import type { Part } from "./types";

/**
 * Display values in standard notation. Transcriptions keep the value exactly as
 * printed on the original drawing (".0001", "47 MMFD", "1500", "1 MEG"); this turns
 * it into what a builder orders today ("100pF", "47pF", "1.5K", "1M").
 * Anything it can't parse is returned unchanged.
 */

/** How a reader likes values written (see the Preferences page). */
export interface DisplayPrefs {
  /** "engineering": pF, nF, µF. "vintage": pF below 1nF, µF above (no nF). "printed": as on the drawing. */
  caps: "engineering" | "vintage" | "printed";
  /** "K": 1.5K. "k": 1.5k. "rkm": 1k5, 470R. "printed": as on the drawing. */
  ohms: "K" | "k" | "rkm" | "printed";
  /** Wattage ratings: "fraction" (½W) or "decimal" (0.5W). */
  watts: "fraction" | "decimal";
}

export const DEFAULT_DISPLAY: DisplayPrefs = { caps: "engineering", ohms: "K", watts: "fraction" };

const CAP_KINDS = new Set(["capacitor", "ecap"]);
const RES_KINDS = new Set(["resistor", "pot"]);

/** "1.50" -> "1.5", 2.2000001 -> "2.2" */
function num(n: number): string {
  return String(Number(n.toPrecision(3)));
}

export function formatFarads(f: number, style: DisplayPrefs["caps"] = "engineering"): string {
  // Below 1nF is pF either way (1000pF counts as pF in vintage style too).
  if (f < 1e-9 || (style === "vintage" && f < 1.0001e-9)) return `${num(f * 1e12)}pF`;
  if (f < 1e-6 && style === "engineering") return `${num(f * 1e9)}nF`;
  return `${num(f * 1e6)}µF`;
}

function formatOhms(r: number, style: DisplayPrefs["ohms"] = "K"): string {
  const [v, unit] = r >= 1e6 ? [r / 1e6, "M"] : r >= 1e3 ? [r / 1e3, style === "K" ? "K" : "k"] : [r, style === "rkm" ? "R" : "Ω"];
  // RKM puts the unit where the decimal point goes: 1k5, 4M7, 2R2.
  if (style === "rkm") return num(v).replace(/^(\d+)\.(\d+)$/, `$1${unit}$2`).replace(/^(\d+)$/, `$1${unit}`);
  return `${num(v)}${unit}`;
}

const PART: Record<string, number> = { "¼": 0.25, "½": 0.5, "¾": 0.75 };
/** Old drawings' ways of writing numbers, made plain: "50,000" → "50000", "1½ Meg" → "1.5 Meg", "1 1/2 Meg" → "1.5 Meg" */
export const plainDigits = (v: string) =>
  v
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/^\s*(\d+)\s*([¼½¾])/, (_, n: string, f: string) => String(Number(n) + PART[f]))
    .replace(/^\s*(\d+)\s+([13])\/([24])(?=\s*(?:meg|m|k)\b)/i, (_, n: string, a: string, b: string) => String(Number(n) + Number(a) / Number(b)));

const NUM = String.raw`(\d+\.?\d*|\.\d+)`;
const CAP_RE = new RegExp(String.raw`^\s*${NUM}\s*(pf|mmfd|mmf|uuf|µµf|nf|µf|uf|mfd|mf)?\b\.?\s*(.*)$`, "i");
// The optional A/L after the unit is a pot taper ("1MA" = 1M audio).
const RES_RE = new RegExp(String.raw`^\s*${NUM}\s*(meg|m|k|r|ω|ohms?)?([al](?![a-z]))?(?![a-z])\.?\s*(.*)$`, "i");
const FRACTIONS: Record<string, string> = { "¼": ".25", "½": ".5", "¾": ".75" };

/** Keep "-LT"-style suffixes attached; separate words with a space. */
const suffix = (rest: string | undefined) => (!rest ? "" : /^[-/(,]/.test(rest) ? rest : ` ${rest}`);

/** Farads from a printed capacitor value, or null if it can't be read. */
export function parseFarads(value: string, electrolytic: boolean): number | null {
  const m = CAP_RE.exec(plainDigits(value));
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (!isFinite(n) || n <= 0) return null;
  const unit = (m[2] ?? "").toLowerCase();
  if (["pf", "mmfd", "mmf", "uuf", "µµf"].includes(unit)) return n * 1e-12;
  if (unit === "nf") return n * 1e-9;
  if (unit) return n * 1e-6; // µF, uF, MFD, MF (Fender's MFD means microfarads)
  // No unit: old drawings print µF values below 1 (".02") and pF values as whole numbers ("250"),
  // except electrolytics, whose whole numbers are µF ("25").
  return n < 1 || electrolytic ? n * 1e-6 : n * 1e-12;
}

/** Ohms (and a pot's A/L taper letter) from a printed resistance, or null. */
export function parseOhms(value: string): { ohms: number; taper?: "A" | "L" } | null {
  const m = RES_RE.exec(plainDigits(value).replace(/^\s*([¼½¾])/, (_, f: string) => FRACTIONS[f]));
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (!isFinite(n) || n <= 0) return null;
  const unit = (m[2] ?? "").toLowerCase();
  const mult = unit === "meg" || unit === "m" ? 1e6 : unit === "k" ? 1e3 : 1;
  const t = m[3]?.toUpperCase();
  return { ohms: n * mult, taper: t === "A" || t === "L" ? t : /\b(lin|linear)\b|-L\b/i.test(m[4] ?? "") ? "L" : undefined };
}

export function formatCapacitance(value: string, electrolytic: boolean, style: DisplayPrefs["caps"] = "engineering"): string {
  if (style === "printed") return value;
  const f = parseFarads(value, electrolytic);
  if (f === null) return value;
  return formatFarads(f, style) + suffix(CAP_RE.exec(plainDigits(value))![3]);
}

export function formatResistance(value: string, style: DisplayPrefs["ohms"] = "K"): string {
  if (style === "printed") return value;
  const m = RES_RE.exec(plainDigits(value).replace(/^\s*([¼½¾])/, (_, f: string) => FRACTIONS[f]));
  if (!m) return value;
  const n = parseFloat(m[1]);
  if (!isFinite(n)) return value;
  const unit = (m[2] ?? "").toLowerCase();
  const mult = unit === "meg" || unit === "m" ? 1e6 : unit === "k" ? 1e3 : 1;
  const taper = m[3] ? m[3].toUpperCase() : "";
  return formatOhms(n * mult, style) + taper + suffix(m[4]);
}

/** The range of a variable capacitor in farads, or null for a fixed one (or one that can't be read) */
export function capRange(p: Pick<Part, "kind"> & Partial<Pick<Part, "value" | "low">>): [number, number] | null {
  if (p.kind !== "capacitor" || !p.low) return null;
  const [a, b] = [parseFarads(p.low, false), parseFarads(p.value ?? "", false)];
  return a && b ? [Math.min(a, b), Math.max(a, b)] : null;
}

/** What a variable capacitor is set to with its knob at 0–10: each step changes it by the same proportion */
export const capAt = ([low, high]: [number, number], knob: number) => low * (high / low) ** (Math.min(10, Math.max(0, knob)) / 10);

/** A part's value in standard notation (unchanged for kinds it doesn't know). */
export function displayValue(p: Pick<Part, "kind" | "value"> & Partial<Pick<Part, "gangs" | "values" | "low">>, prefs: DisplayPrefs = DEFAULT_DISPLAY): string | undefined {
  if (p.kind === "pot" && p.values?.length) {
    // Sections of different values, first to last: "1M audio / 250K linear"
    const each = potValues(p).map((v) => displayValue({ kind: "pot", value: v }, prefs) ?? "");
    return new Set(each).size > 1 ? each.join(" / ") : each[0];
  }
  if (!p.value) return p.value;
  if (p.kind === "capacitor" && p.low) return [p.low, p.value].map((v) => formatCapacitance(v, false, prefs.caps)).join("–");
  if (CAP_KINDS.has(p.kind)) return formatCapacitance(p.value, p.kind === "ecap", prefs.caps);
  if (RES_KINDS.has(p.kind)) return formatResistance(p.value, prefs.ohms);
  return p.value;
}

const FRAC: [number, string][] = [
  [0.125, "⅛"],
  [0.25, "¼"],
  [0.5, "½"],
  [0.75, "¾"],
];

/** A rating such as "1/2W" or "0.5W, 600V" with wattages written the preferred way. */
export function displayRating(rating: string | undefined, prefs: DisplayPrefs = DEFAULT_DISPLAY): string | undefined {
  if (!rating) return rating;
  return rating.replace(/(?<![\d./])(\d+\s*\/\s*\d+|\d*\.\d+|\d+|[⅛¼½¾])\s*(w|watts?)\b/gi, (all, n: string) => {
    const glyph = FRAC.find(([, g]) => g === n);
    const v = glyph ? glyph[0] : n.includes("/") ? Number(n.split("/")[0]) / Number(n.split("/")[1]) : Number(n);
    if (!isFinite(v) || v <= 0) return all;
    if (prefs.watts === "decimal") return `${num(v)}W`;
    const whole = Math.floor(v);
    const f = FRAC.find(([x]) => Math.abs(v - whole - x) < 1e-6);
    if (v === whole) return `${whole}W`;
    return f ? `${whole || ""}${f[1]}W` : `${num(v)}W`;
  });
}
