"use server";

import { getLiveAmp, type LiveAmp } from "@/data/catalog";
import type { CatalogSchematic } from "@/data/types";

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;

/** A catalog entry's stock schematic, with the mods that can be switched on, for the editor and comparing. */
export async function catalogSchematic(slug: string): Promise<CatalogSchematic | null> {
  if (!SLUG.test(slug)) return null;
  const live = await getLiveAmp(slug);
  if (!live) return null;
  const { mods: _mods, ...schematic } = live.amp.schematic; // eslint-disable-line @typescript-eslint/no-unused-vars -- stock circuit only
  return { name: live.amp.name, schematic, stockTubes: live.amp.specs.powerTubes, mods: live.amp.mods.filter((m) => m.patch) };
}

/** A whole catalog entry, to keep offline. */
export async function wholeAmp(slug: string): Promise<LiveAmp | null> {
  return SLUG.test(slug) ? getLiveAmp(slug) : null;
}

/** Of the amps someone keeps offline (slug → revision), the ones that have changed since. */
export async function newerAmps(have: Record<string, number>): Promise<LiveAmp[]> {
  const slugs = Object.keys(have ?? {}).filter((s) => SLUG.test(s)).slice(0, 200);
  const live = await Promise.all(slugs.map(getLiveAmp));
  return live.filter((x): x is LiveAmp => !!x && x.revision !== have[x.amp.slug]);
}
