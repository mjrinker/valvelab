import type { Part } from "../schematic/types";

/**
 * What each lead of an output transformer's tapped secondary is for, in ohms (0 for the
 * common). A tap's turns go with the square root of its impedance, so this also says how far
 * along the winding it is.
 */
type Winding = { pins: string[]; label?: string };

const COLORS: [RegExp, string][] = [
  [/^GR[EA]?Y$|^GY$/i, "gr[ae]y"],
  [/^YEL?$/i, "yellow"],
  [/^GRN$|^GN$/i, "green"],
  [/^WHT?$/i, "white"],
];
const plausible = (n: number) => n >= 1 && n <= 32;

/** "S16", "16", "Z8", "8Ω" → ohms */
export function ohmsInName(name: string | undefined): number | undefined {
  const m = /^[SZ]?(\d+(?:\.\d+)?)\s*(?:\u03a9|\u2126|ohms?)?$/i.exec((name ?? "").trim());
  return m && plausible(Number(m[1])) ? Number(m[1]) : undefined;
}

/** "Secondary: yellow 16Ω, green 8Ω", choosing the part about these tubes where it gives several */
function ohmsByColor(role: string, pin: string, tubes: string[]): number | undefined {
  const color = COLORS.find(([re]) => re.test(pin))?.[1];
  if (!color) return undefined;
  const text = role.slice(Math.max(0, role.search(/secondary/i)));
  const clauses = text.split(";");
  const about = clauses.find((c) => tubes.some((t) => t && new RegExp(`with ${t.replace(/[^A-Za-z0-9]/g, "")}\\b`, "i").test(c)));
  for (const c of about ? [about] : [...clauses].reverse()) {
    const m = new RegExp(`\\b${color} (\\d+)\\s*(?:\u03a9|\u2126|ohms?)`, "i").exec(c);
    if (m && plausible(Number(m[1]))) return Number(m[1]);
  }
  return undefined;
}

export function tapOhms(
  part: Part,
  w: Winding,
  o: {
    isGround: (pin: string) => boolean;
    /** Names given to this lead by whatever it's connected to ("Z16", "8Ω") */
    names: (pin: string) => (string | undefined)[];
    tubes: string[];
    watts: number;
  },
): number[] | null {
  const n = w.pins.length;
  if (n < 3) return null;
  const common = (pin: string) => /^(COM|S?0|BLK|BK)$/i.test(pin);
  const ends = [n - 1, 0];
  const com = ends.find((i) => o.isGround(w.pins[i])) ?? ends.find((i) => common(w.pins[i]));
  if (com === undefined) return null;
  // From the common upward
  const order = w.pins.map((_, i) => i);
  if (com !== 0) order.reverse();
  const listed = /\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)+/.exec(w.label ?? "")?.[0].split("/").map(Number).filter((x) => x > 0);
  const known: (number | undefined)[] = order.slice(1).map((i) => {
    const pin = w.pins[i];
    // A 100V line: the load that draws full power
    if (/^[SZV]?100V?$/i.test(pin)) return 1e4 / o.watts;
    const at = w.pins.filter((_, k) => k !== com).indexOf(pin);
    return ohmsInName(pin) ?? (listed?.length === n - 1 && listed.every(plausible) ? listed[at] : undefined) ?? o.names(pin).map(ohmsInName).find(Boolean) ?? ohmsByColor(part.role ?? "", pin, o.tubes);
  });
  // Unmarked taps are each worth double the one below. With none marked, the top is 16Ω, or 8Ω of two.
  if (!known.some((x) => x !== undefined)) known[known.length - 1] = known.length > 2 ? 16 : 8;
  for (let i = 1; i < known.length; i++) known[i] ??= known[i - 1] && known[i - 1]! * 2;
  for (let i = known.length - 2; i >= 0; i--) known[i] ??= known[i + 1]! / 2;
  if (known.some((x, i) => x! <= (i ? known[i - 1]! : 0))) return null;
  const out = Array<number>(n).fill(0);
  order.slice(1).forEach((i, k) => (out[i] = known[k]!));
  return out;
}
