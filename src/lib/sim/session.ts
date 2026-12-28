import { encodeWav } from "./dsp";
import type { Cab } from "./speakers";

export const FS = 48000;
export const MAX_SECONDS = 20;
export const LEVELS = [
  { label: "Low (vintage single coils)", volts: 0.3 },
  { label: "Medium", volts: 0.6 },
  { label: "Hot (humbuckers)", volts: 1.2 },
];

export type Clip = { id: number; samples: Float32Array; label: string; trimmed: boolean };

/** One amp in the sound comparison */
export interface Slot {
  uid: number;
  /** "amp:<slug>", "design:<id>", "file:<n>", or "" until one is chosen */
  key: string;
  /** Shares its settings with the other mirrored amps */
  mirror: boolean;
  /** Control key (see controls.ts) → position */
  values: Record<string, number | boolean>;
  /** Left out: the amp's original speakers */
  cab?: Cab;
  input?: string;
  matched?: boolean;
  /** Mod title → on, where it differs from how the schematic comes */
  mods: Record<string, boolean>;
}

/**
 * Kept while moving between pages, so a recording and a comparison aren't lost.
 * `sent`: the slots were just set by a Listen tab, for the comparison to pick up.
 */
export const session: { clip: Clip | null; slots: Slot[] | null; sent: boolean; level: number; cabinet: boolean; quick: boolean; autoNext: boolean } = {
  clip: null,
  slots: null,
  sent: false,
  level: 1,
  cabinet: true,
  quick: false,
  autoNext: false,
};

export const wavUrl = (x: Float32Array) => URL.createObjectURL(new Blob([encodeWav(x, FS)], { type: "audio/wav" }));
