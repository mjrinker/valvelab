import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { AMPS } from "./registry";
import type { AmpEntry, AmpSummary } from "./types";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "@/lib/supabase/config";

/**
 * Server-side catalog. The live catalog is the `amps` table in Supabase (edited by
 * maintainers in the app, seeded and extended by migrations). The entries bundled from
 * src/data/amps are the fallback when Supabase isn't configured (local dev) or can't be
 * reached, and before the catalog migration has run.
 *
 * Reads are cached; maintainer edits call updateTag("catalog") / updateTag(`amp:<slug>`).
 */

export interface LiveAmp {
  amp: AmpEntry;
  /** Live revision, needed to save an edit (0 = bundled copy, not editable) */
  revision: number;
}

/** Plain client without cookies: catalog reads are public and must be cacheable. */
const db = () => (supabaseConfigured ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }) : null);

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

const bundled = () => AMPS.map(summarize);

export async function listAmps(): Promise<AmpSummary[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("days");
  const client = db();
  if (!client) return bundled();
  const { data, error } = await client
    .from("amps")
    .select(
      "slug, name, maker, family, verification, code:entry->>code, years:entry->>years, era:entry->>era, summary:entry->>summary, specs:entry->specs, chassis:entry->layout->chassis",
    )
    .order("slug");
  if (error || !data?.length) {
    if (error) console.error("catalog: falling back to bundled entries:", error.message);
    return bundled();
  }
  const live: AmpSummary[] = data.map((r) => {
    const specs = (r.specs ?? {}) as AmpEntry["specs"];
    return {
      slug: r.slug,
      name: r.name,
      maker: r.maker,
      family: r.family,
      code: r.code ?? undefined,
      years: r.years ?? undefined,
      era: r.era ?? "",
      summary: r.summary ?? "",
      power: specs.power,
      powerTubes: specs.powerTubes,
      bias: specs.bias,
      difficulty: specs.difficulty,
      verification: r.verification === "verified" ? "verified" : "needs-review",
      hasLayout: Boolean(r.chassis),
    } satisfies AmpSummary;
  });
  // Entries in the repo whose migration hasn't reached the database yet (deploys can run first).
  const have = new Set(live.map((a) => a.slug));
  return [...live, ...bundled().filter((a) => !have.has(a.slug))];
}

export async function getLiveAmp(slug: string): Promise<LiveAmp | null> {
  "use cache";
  cacheTag("catalog", `amp:${slug}`);
  cacheLife("days");
  const client = db();
  const fallback = () => {
    const a = AMPS.find((x) => x.slug === slug);
    return a ? { amp: a, revision: 0 } : null;
  };
  if (!client) return fallback();
  const { data, error } = await client.from("amps").select("entry, revision").eq("slug", slug).maybeSingle();
  if (error) {
    console.error(`catalog: falling back to bundled ${slug}:`, error.message);
    return fallback();
  }
  if (!data) return fallback();
  return { amp: data.entry as AmpEntry, revision: data.revision as number };
}

export const getAmp = async (slug: string) => (await getLiveAmp(slug))?.amp;

/** Display order of manufacturers; others follow alphabetically. */
export const MAKER_ORDER = ["Fender", "Marshall", "Vox", "Weber", "Gibson"];

export function makerRank(maker: string): number {
  const i = MAKER_ORDER.indexOf(maker);
  return i >= 0 ? i : MAKER_ORDER.length;
}
