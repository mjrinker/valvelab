import type { Schematic, SchematicMod } from "@/lib/schematic/types";
import type { Layout } from "@/lib/layout/types";

export interface BuildStep {
  title: string;
  body: string;
  warning?: string;
}

/** A source document the entry was transcribed from (path inside the uploaded archive set). */
export interface SourceDoc {
  /** e.g. "Amps1/Fender/Champ/5F1 NPTw2.pdf" */
  file: string;
  /** e.g. "1" or "1-2" */
  pages?: string;
  contains: ("schematic" | "layout" | "voltages" | "parts-list" | "notes")[];
}

export interface AmpEntry {
  /** URL slug, unique: "<maker>-<family>-<code>", e.g. "fender-champ-5f1" */
  slug: string;
  /** Display name, e.g. "Champ 5F1" */
  name: string;
  /** Manufacturer, e.g. "Fender", "Marshall", "Weber" */
  maker: string;
  /** Model family, e.g. "Champ", "Deluxe Reverb", "JTM45" */
  family: string;
  /** Circuit / model code, e.g. "5F1", "AB763", "1987" */
  code?: string;
  /** Production years, e.g. "1958–1964" */
  years?: string;
  /** Era/style tag, e.g. "Narrow-panel tweed", "Blackface", "Plexi" */
  era: string;
  /** Where to buy it as a kit: the seller's own product page. Only addresses seen on their site, never guessed. */
  kit?: { seller: string; url: string };
  /** For clones/derivatives: the circuit it is based on */
  inspiredBy?: string;
  summary: string;
  /**
   * "needs-review": published, but not yet checked by the community against the source documents.
   * "verified": a maintainer signed off after review. "draft" is an older alias for "needs-review".
   */
  verification: Verification;
  verificationNote?: string;
  sources: SourceDoc[];
  specs: {
    power: string;
    preamp: string;
    powerTubes: string;
    rectifier: string;
    bias: "cathode" | "fixed";
    controls: string;
    speaker: string;
    difficulty: 1 | 2 | 3 | 4 | 5;
    buildHours: string;
    approxCost: string;
  };
  buildGuide: BuildStep[];
  biasing: {
    method: "cathode" | "fixed";
    summary: string;
    steps: string[];
    tube: string;
    cathodeResistor?: number;
  };
  /** Give a mod a `patch` so readers can switch it on in the schematic */
  mods: SchematicMod[];
  extraBom: { item: string; qty: number }[];
  schematic: Schematic;
  /** Physical wiring layout linked to the schematic */
  layout?: Layout;
}

/** Lightweight summary used by the home page and client code (generated: src/data/catalog-index.json). */
export interface AmpSummary {
  slug: string;
  name: string;
  maker: string;
  family: string;
  code?: string;
  years?: string;
  era: string;
  summary: string;
  power: string;
  powerTubes: string;
  bias: "cathode" | "fixed";
  difficulty: number;
  verification: "needs-review" | "verified";
  hasLayout: boolean;
}

export type Verification = "needs-review" | "verified" | "draft";

/** Normalize legacy "draft" to "needs-review". */
export function reviewStatus(v: Verification): "needs-review" | "verified" {
  return v === "verified" ? "verified" : "needs-review";
}

/** A catalog amp's stock circuit and what can be done to it, for the editor and comparing */
export interface CatalogSchematic {
  name: string;
  schematic: Schematic;
  stockTubes: string;
  /** Its mods that can be switched on */
  mods: SchematicMod[];
}
