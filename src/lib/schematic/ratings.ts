import type { Part, PartKind } from "./types";

/** Kinds of part that get a rating as they're added, and what it is unless someone chooses otherwise. */
export const RATED = [
  { kind: "resistor", name: "Resistors", rating: "1/2W" },
  { kind: "capacitor", name: "Capacitors", rating: "400V" },
  { kind: "ecap", name: "Electrolytic capacitors", rating: "450V" },
  { kind: "pot", name: "Potentiometers", rating: "1/2W" },
  { kind: "diode", name: "Diodes", rating: "1A, 1000V" },
  { kind: "switch", name: "Switches", rating: "3A, 250V" },
  { kind: "choke", name: "Chokes", rating: "100mA" },
  { kind: "fuse", name: "Fuses", rating: "slow-blow" },
] as const satisfies readonly { kind: PartKind; name: string; rating: string }[];

export type RatedKind = (typeof RATED)[number]["kind"];
/** Chosen ratings by kind of part. "" is a choice too: no rating. */
export type Ratings = Partial<Record<RatedKind, string>>;

const MAX = 40;
/** Keeps what's usable of something read from storage or a file */
export function cleanRatings(x: unknown): Ratings {
  if (!x || typeof x !== "object") return {};
  const o = x as Record<string, unknown>;
  return Object.fromEntries(RATED.flatMap(({ kind }) => (typeof o[kind] === "string" ? [[kind, (o[kind] as string).trim().slice(0, MAX)]] : [])));
}

const ratedKind = (kind: PartKind): RatedKind | undefined => (kind === "spdt" || kind === "mswitch" ? "switch" : RATED.find((r) => r.kind === kind)?.kind);

/** The rating a kind of part starts with: the design's, else the person's own, else the usual one. */
export function ratingFor(kind: RatedKind, design: Ratings | undefined, own: Ratings): string {
  return design?.[kind] ?? own[kind] ?? RATED.find((r) => r.kind === kind)!.rating;
}

/** The rating for a new part, or undefined for none. `fallback` is for kinds that aren't in the list. */
export function newPartRating(part: Pick<Part, "kind">, design: Ratings | undefined, own: Ratings, fallback?: string): string | undefined {
  const kind = ratedKind(part.kind);
  return (kind ? ratingFor(kind, design, own) : fallback) || undefined;
}
