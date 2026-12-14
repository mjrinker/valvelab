import { AMPS } from "./registry";
import type { AmpEntry } from "./types";

/** Server-side catalog (full entries). Client code should use catalog-index.json instead. */
export const CATALOG: AmpEntry[] = AMPS;

export const getAmp = (slug: string) => CATALOG.find((a) => a.slug === slug);

/** Display order of manufacturers; others follow alphabetically. */
export const MAKER_ORDER = ["Fender", "Marshall", "Vox", "Weber", "Gibson"];

export function makerRank(maker: string): number {
  const i = MAKER_ORDER.indexOf(maker);
  return i >= 0 ? i : MAKER_ORDER.length;
}
