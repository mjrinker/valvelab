/** Styles a part can be drawn in on a wiring diagram, and which one applies. */
import { LOOK_OPTIONS, type PartLooks } from "../prefs";
import { parseFarads } from "../schematic/format";
import type { Part } from "../schematic/types";
import type { PartLook } from "./types";

type Option = { value: PartLook; label: string };

const RESISTOR: Option[] = [
  ...LOOK_OPTIONS.lookResistor,
  { value: "metal-oxide", label: "Metal oxide (flameproof power)" },
  { value: "wirewound", label: "Wirewound (ceramic, 5W and up)" },
];
const CAPACITOR: Option[] = [...LOOK_OPTIONS.lookFilm, { value: "ceramic", label: "Ceramic disc" }, { value: "mica", label: "Silver mica" }];

/** The styles that suit a kind of part; none if it's only drawn one way. */
export function lookOptions(kind: Part["kind"] | undefined): readonly Option[] {
  if (kind === "resistor") return RESISTOR;
  if (kind === "capacitor") return CAPACITOR;
  if (kind === "ecap") return LOOK_OPTIONS.lookEcap;
  if (kind === "jack" || kind === "jacksw") return LOOK_OPTIONS.lookJack;
  return [];
}

/** "1/2W" → 0.5, "5W" → 5, unknown → 0 */
export function watts(rating?: string): number {
  if (!rating) return 0;
  const frac = rating.match(/(\d+)\s*\/\s*(\d+)\s*W/i);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const whole = rating.match(/(\d+(?:\.\d+)?)\s*W/i);
  return whole ? Number(whole[1]) : 0;
}

/** Parts of a kind that come in different families: power resistors, and picofarad caps. */
export function lookClass(p: Part): string {
  if (p.kind === "resistor") return watts(p.rating) >= 2 ? "power resistors" : "resistors under 2W";
  if (p.kind === "capacitor") return (parseFarads(p.value ?? "", false) ?? 1) < 0.999e-9 ? "capacitors under 1nF" : "coupling and tone capacitors";
  if (p.kind === "ecap") return "electrolytics";
  if (p.kind === "jack" || p.kind === "jacksw") return "jacks";
  return p.kind;
}

/** The style to draw: the layout's own choice for this part, or the reader's preference. */
export function effectiveLook(part: Part | undefined, own: PartLook | undefined, prefs: PartLooks): PartLook | null {
  const kind = part?.kind;
  if (own && lookOptions(kind).some((o) => o.value === own)) return own;
  if (kind === "resistor") return watts(part!.rating) >= 2 ? "wirewound" : prefs.lookResistor;
  if (kind === "capacitor") return lookClass(part!) === "capacitors under 1nF" ? "mica" : prefs.lookFilm;
  if (kind === "ecap") return prefs.lookEcap;
  if (kind === "jack" || kind === "jacksw") return prefs.lookJack;
  return null;
}
