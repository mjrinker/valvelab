"use server";

import { getLiveAmp } from "@/data/catalog";
import type { Schematic } from "@/lib/schematic/types";

/** A catalog entry's schematic, for inserting it into a design in the editor. */
export async function catalogSchematic(slug: string): Promise<{ name: string; schematic: Schematic } | null> {
  if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(slug)) return null;
  const live = await getLiveAmp(slug);
  if (!live) return null;
  const { mods: _mods, ...schematic } = live.amp.schematic; // eslint-disable-line @typescript-eslint/no-unused-vars -- stock circuit only
  return { name: live.amp.name, schematic };
}
