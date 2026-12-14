import index from "./catalog-index.json";
import type { AmpSummary } from "./types";

/** Lightweight catalog for client components (no schematics). */
export const CATALOG_INDEX = index as AmpSummary[];

export const getAmpSummary = (slug: string) => CATALOG_INDEX.find((a) => a.slug === slug);
