"use server";

import { getLiveAmp, type LiveAmp } from "@/data/catalog";
import type { Schematic } from "@/lib/schematic/types";

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;

/** A catalog entry's schematic, for inserting it into a design in the editor. */
export async function catalogSchematic(slug: string): Promise<{ name: string; schematic: Schematic } | null> {
  if (!SLUG.test(slug)) return null;
  const live = await getLiveAmp(slug);
  if (!live) return null;
  const { mods: _mods, ...schematic } = live.amp.schematic; // eslint-disable-line @typescript-eslint/no-unused-vars -- stock circuit only
  return { name: live.amp.name, schematic };
}

/** Of the amps someone keeps offline (slug → revision), the ones that have changed since. */
export async function newerAmps(have: Record<string, number>): Promise<LiveAmp[]> {
  const slugs = Object.keys(have ?? {}).filter((s) => SLUG.test(s)).slice(0, 200);
  const live = await Promise.all(slugs.map(getLiveAmp));
  return live.filter((x): x is LiveAmp => !!x && x.revision !== have[x.amp.slug]);
}
