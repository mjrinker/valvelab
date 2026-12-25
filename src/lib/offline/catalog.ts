"use client";

import { catalogSchematic } from "@/app/actions/schematics";
import type { CatalogSchematic } from "@/data/types";
import { getAmpCopy } from "./app";
import { isNetworkError, online } from "./net";

/** A catalog amp's stock schematic: from the server, or from the copy on this device without a connection. */
export async function loadCatalogSchematic(slug: string): Promise<CatalogSchematic | null> {
  try {
    return await online(() => catalogSchematic(slug));
  } catch (e) {
    const copy = isNetworkError(e) ? await getAmpCopy(slug) : null;
    if (!copy) throw e;
    const { mods: _mods, ...schematic } = copy.amp.schematic; // eslint-disable-line @typescript-eslint/no-unused-vars -- stock circuit only
    return { name: copy.amp.name, schematic, stockTubes: copy.amp.specs.powerTubes, mods: copy.amp.mods.filter((m) => m.patch) };
  }
}
