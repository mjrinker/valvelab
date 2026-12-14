/**
 * Writes a migration for catalog entries (src/data/amps/**) that are new or have
 * changed since they were last written to a migration.
 *
 *   npm run catalog:migration                  # every new/changed entry
 *   npm run catalog:migration -- fender-champ  # only slugs starting with this
 *
 * New entries are imported at r1. A changed entry becomes an update based on
 * the last committed revision. If the live database has moved on since (a
 * maintainer edited it in the app and that edit hasn't been pulled into the
 * repo yet), the update is parked as an import conflict for a maintainer
 * instead of overwriting their edit. Run `npm run catalog:pull` first to avoid that.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { canonical, committedRevisions, hashOf, importStatement, migrationsDir, nextTimestamp, normalize } from "./lib/catalog-sql.mjs";

const filter = process.argv[2];
const { AMPS } = await import("../src/data/registry");
const committed = committedRevisions();

const parts: string[] = [];
const done: { slug: string; line: string }[] = [];
for (const amp of AMPS as { slug: string; verification?: string }[]) {
  if (filter && !amp.slug.startsWith(filter)) continue;
  const json = canonical(normalize(amp));
  const prev = committed.get(amp.slug);
  if (prev && prev.sha === hashOf(json)) continue;
  const revision = prev ? prev.revision + 1 : 1;
  parts.push(importStatement(amp.slug, json, revision, prev ? prev.revision : null));
  done.push({ slug: amp.slug, line: `${prev ? "update" : "new"} ${amp.slug} r${revision}` });
}

if (!parts.length) {
  console.log("catalog: every entry is already in a migration");
  process.exit(0);
}
const label = done.length === 1 ? done[0].slug : filter ? filter.replace(/[^a-z0-9-]/g, "") : "batch";
const file = join(migrationsDir, `${nextTimestamp()}_catalog_${label}.sql`);
writeFileSync(file, ["-- Catalog entries generated from src/data/amps by scripts/catalog-migration.mts. Do not edit by hand.", "", ...parts].join("\n"));
console.log(`catalog: wrote ${file.replace(/.*supabase/, "supabase")}\n  ${done.map((d) => d.line).join("\n  ")}`);
