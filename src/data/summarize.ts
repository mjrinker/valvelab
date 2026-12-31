import type { AmpEntry, AmpSummary } from "./types";

/** What the catalog page shows of an entry */
export function summarize(a: AmpEntry): AmpSummary {
  return {
    slug: a.slug,
    name: a.name,
    maker: a.maker,
    family: a.family,
    code: a.code,
    years: a.years,
    era: a.era,
    summary: a.summary,
    power: a.specs.power,
    powerTubes: a.specs.powerTubes,
    bias: a.specs.bias,
    difficulty: a.specs.difficulty,
    verification: a.verification === "verified" ? "verified" : "needs-review",
    hasLayout: Boolean(a.layout),
  };
}
