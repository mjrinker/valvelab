import type { Schematic } from "@/lib/schematic/types";
import type { Layout } from "@/lib/layout/types";

export interface AmpEntry {
  slug: string;
  name: string;
  /** Descriptive reference to the original design. Trademarks belong to their owners. */
  inspiredBy: string;
  era: string;
  summary: string;
  /** "verified" only after a human has checked every value against a reference schematic */
  verification: "draft" | "verified";
  verificationNote?: string;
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
  buildGuide: { title: string; body: string; warning?: string }[];
  biasing: {
    method: "cathode" | "fixed";
    summary: string;
    steps: string[];
    tube: string;
    cathodeResistor?: number;
  };
  mods: { title: string; body: string }[];
  extraBom: { item: string; qty: number }[];
  schematic: Schematic;
  /** Physical wiring layout linked to the schematic */
  layout?: Layout;
}

/** Circuits planned for the catalog but not yet transcribed. */
export interface QueuedAmp {
  name: string;
  inspiredBy: string;
  notes: string;
}
