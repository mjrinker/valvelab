import type { Part } from "./types";

/**
 * Display values in standard notation. Transcriptions keep the value exactly as
 * printed on the original drawing (".0001", "47 MMFD", "1500", "1 MEG"); this turns
 * it into what a builder orders today ("100pF", "47pF", "1.5K", "1M").
 * Anything it can't parse is returned unchanged.
 */

const CAP_KINDS = new Set(["capacitor", "ecap"]);
const RES_KINDS = new Set(["resistor", "pot"]);

/** "1.50" -> "1.5", 2.2000001 -> "2.2" */
function num(n: number): string {
  return String(Number(n.toPrecision(3)));
}

function formatFarads(f: number): string {
  if (f < 1e-9) return `${num(f * 1e12)}pF`;
  if (f < 1e-6) return `${num(f * 1e9)}nF`;
  return `${num(f * 1e6)}µF`;
}

function formatOhms(r: number): string {
  if (r >= 1e6) return `${num(r / 1e6)}M`;
  if (r >= 1e3) return `${num(r / 1e3)}K`;
  return `${num(r)}Ω`;
}

const NUM = String.raw`(\d+\.?\d*|\.\d+)`;
const CAP_RE = new RegExp(String.raw`^\s*${NUM}\s*(pf|mmfd|mmf|uuf|µµf|nf|µf|uf|mfd|mf)?\b\.?\s*(.*)$`, "i");
// The optional A/L after the unit is a pot taper ("1MA" = 1M audio).
const RES_RE = new RegExp(String.raw`^\s*${NUM}\s*(meg|m|k|r|ω|ohms?)?([al](?![a-z]))?(?![a-z])\.?\s*(.*)$`, "i");
const FRACTIONS: Record<string, string> = { "¼": ".25", "½": ".5", "¾": ".75" };

/** Keep "-LT"-style suffixes attached; separate words with a space. */
const suffix = (rest: string | undefined) => (!rest ? "" : /^[-/(,]/.test(rest) ? rest : ` ${rest}`);

export function formatCapacitance(value: string, electrolytic: boolean): string {
  const m = CAP_RE.exec(value);
  if (!m) return value;
  const n = parseFloat(m[1]);
  if (!isFinite(n) || n <= 0) return value;
  const unit = (m[2] ?? "").toLowerCase();
  let f: number;
  if (["pf", "mmfd", "mmf", "uuf", "µµf"].includes(unit)) f = n * 1e-12;
  else if (unit === "nf") f = n * 1e-9;
  else if (unit) f = n * 1e-6; // µF, uF, MFD, MF (Fender's MFD means microfarads)
  // No unit: old drawings print µF values below 1 (".02") and pF values as whole numbers ("250"),
  // except electrolytics, whose whole numbers are µF ("25").
  else f = n < 1 || electrolytic ? n * 1e-6 : n * 1e-12;
  return formatFarads(f) + suffix(m[3]);
}

export function formatResistance(value: string): string {
  const m = RES_RE.exec(value.replace(/^\s*([¼½¾])/, (_, f: string) => FRACTIONS[f]));
  if (!m) return value;
  const n = parseFloat(m[1]);
  if (!isFinite(n)) return value;
  const unit = (m[2] ?? "").toLowerCase();
  const mult = unit === "meg" || unit === "m" ? 1e6 : unit === "k" ? 1e3 : 1;
  const taper = m[3] ? m[3].toUpperCase() : "";
  return formatOhms(n * mult) + taper + suffix(m[4]);
}

/** A part's value in standard notation (unchanged for kinds it doesn't know). */
export function displayValue(p: Pick<Part, "kind" | "value">): string | undefined {
  if (!p.value) return p.value;
  if (CAP_KINDS.has(p.kind)) return formatCapacitance(p.value, p.kind === "ecap");
  if (RES_KINDS.has(p.kind)) return formatResistance(p.value);
  return p.value;
}
