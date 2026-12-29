import type { Part } from "./types";

/** Parts that are controls on the amp's panel and can carry a panel label. */
export const PANEL_KINDS = new Set<Part["kind"]>(["pot", "switch", "spdt", "mswitch", "jack", "jacksw"]);

/** Keywords in a pot's description and the panel name they stand for. */
const POT_NAMES: [RegExp, string][] = [
  [/\bmaster\b/i, "Master"],
  [/\boutput level\b/i, "Output"],
  [/\bpresence\b/i, "Presence"],
  [/\breverb\b/i, "Reverb"],
  [/\b(?:mid|middle)\b/i, "Middle"],
  [/\btreble\b/i, "Treble"],
  [/\bbass\b/i, "Bass"],
  [/\btone\b/i, "Tone"],
  [/\bvolume\b/i, "Volume"],
  [/\b(?:speed|rate)\b/i, "Speed"],
  [/\bintensity\b/i, "Intensity"],
  [/\bdepth\b/i, "Depth"],
  [/\bhum[- ]?balance\b|\bbalance\b/i, "Hum balance"],
  [/\bbias\b/i, "Bias adj."],
];

/**
 * The name printed on the panel for this control, or undefined.
 * An explicit `panel` wins ("" means none); otherwise pots get the panel name
 * mentioned first in their description ("Volume control (1M audio)" → "Volume").
 */
export function panelLabel(p: Part): string | undefined {
  if (p.panel !== undefined) return p.panel.trim() || undefined;
  if (p.kind !== "pot" || !p.role) return undefined;
  let best: { at: number; name: string } | undefined;
  for (const [re, name] of POT_NAMES) {
    const m = re.exec(p.role);
    if (m && (!best || m.index < best.at)) best = { at: m.index, name };
  }
  return best?.name;
}
