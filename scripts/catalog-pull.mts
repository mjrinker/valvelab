/**
 * Brings catalog edits made in the app (by maintainers, or applied reviewer
 * suggestions) back into the repo:
 *
 *   1. writes a snapshot migration with every entry whose live revision is newer
 *      than its committed one, so a fresh database rebuilds to the same state;
 *   2. replaces that entry's source file with an exact JSON copy
 *      (src/data/amps/<maker>/<file>.amp.json), so later edits in the repo start
 *      from what's live instead of overwriting it.
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or
 * _ANON_KEY) in the environment or .env.local; the catalog is public to read.
 *
 *   npm run catalog:pull
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { canonical, importStatement, migrationsDir, nextTimestamp, root } from "./lib/catalog-sql.mjs";

function env(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  const f = join(root, ".env.local");
  if (!existsSync(f)) return undefined;
  const m = readFileSync(f, "utf8").match(new RegExp(`^${name}=(.*)$`, "m"));
  return m?.[1].trim().replace(/^["']|["']$/g, "");
}

const url = env("NEXT_PUBLIC_SUPABASE_URL");
const key = env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") ?? env("NEXT_PUBLIC_SUPABASE_ANON_KEY");
if (!url || !key) {
  console.error("catalog:pull needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (env or .env.local)");
  process.exit(1);
}

const res = await fetch(`${new URL(url).origin}/rest/v1/amps?select=slug,maker,entry,revision,committed_revision&order=slug`, {
  headers: { apikey: key, Authorization: `Bearer ${key}` },
});
if (!res.ok) {
  console.error(`catalog:pull: ${res.status} ${await res.text()}`);
  process.exit(1);
}
const rows = (await res.json()) as { slug: string; maker: string; entry: Record<string, unknown>; revision: number; committed_revision: number }[];
const changed = rows.filter((r) => r.revision > r.committed_revision);
if (!changed.length) {
  console.log(`catalog: all ${rows.length} live entries are already committed`);
  process.exit(0);
}

/* Find the source file of each slug. */
const ampsDir = join(root, "src/data/amps");
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : /\.amp\.(ts|json)$/.test(n) ? [p] : [];
  });
const fileOf = new Map<string, string>();
for (const f of walk(ampsDir)) {
  const mod = f.endsWith(".json") ? JSON.parse(readFileSync(f, "utf8")) : (await import(pathToFileURL(f).href)).default;
  if (mod?.slug) fileOf.set(mod.slug, f);
}

const statements: string[] = [];
for (const r of changed) {
  const json = canonical(r.entry);
  statements.push(importStatement(r.slug, json, r.revision, null));
  const src = fileOf.get(r.slug);
  const dest = src ? src.replace(/\.amp\.ts$/, ".amp.json") : join(ampsDir, r.maker.toLowerCase().replace(/[^a-z0-9]+/g, "-"), `${r.slug}.amp.json`);
  mkdirSync(dirname(dest), { recursive: true }); // a new maker gets its own folder
  writeFileSync(dest, JSON.stringify(JSON.parse(json), null, 1) + "\n");
  if (src && src !== dest) unlinkSync(src);
  console.log(`  ${r.slug} r${r.committed_revision} → r${r.revision}: ${relative(root, dest)}`);
}
const file = join(migrationsDir, `${nextTimestamp()}_catalog_snapshot.sql`);
writeFileSync(
  file,
  ["-- Snapshot of catalog edits made in the app, written by scripts/catalog-pull.mts. Do not edit by hand.", "", ...statements].join("\n"),
);
console.log(`catalog: wrote ${relative(root, file)} (${changed.length} entr${changed.length === 1 ? "y" : "ies"})`);
