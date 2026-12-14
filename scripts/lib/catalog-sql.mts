/**
 * Shared helpers for turning catalog entries into migration SQL.
 *
 * Every entry written to a migration carries a marker comment:
 *   -- catalog: <slug> r<revision> sha=<hash>
 * so later runs know the newest revision already in a migration, and the hash
 * of its content, without asking the database.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const root = join(import.meta.dirname, "../..");
export const migrationsDir = join(root, "supabase/migrations");

/** JSON with keys sorted at every level (jsonb ignores key order; hashes must too). */
export function canonical(v: unknown): string {
  return JSON.stringify(sortKeys(JSON.parse(JSON.stringify(v))));
}
function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.keys(v as object)
        .sort()
        .map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]),
    );
  return v;
}

/** The entry as stored: plain JSON, legacy "draft" normalized to "needs-review". */
export function normalize<T extends { verification?: string }>(entry: T): T {
  const e = JSON.parse(JSON.stringify(entry));
  if (e.verification !== "verified") e.verification = "needs-review";
  return e;
}

export const hashOf = (json: string) => createHash("sha256").update(json).digest("hex").slice(0, 16);

export interface Committed {
  revision: number;
  sha: string;
  file: string;
}

/** Newest committed revision of each slug, from the marker comments in all migrations. */
export function committedRevisions(): Map<string, Committed> {
  const out = new Map<string, Committed>();
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    const text = readFileSync(join(migrationsDir, file), "utf8");
    for (const m of text.matchAll(/^-- catalog: (\S+) r(\d+) sha=([0-9a-f]+)$/gm)) {
      const rev = Number(m[2]);
      const prev = out.get(m[1]);
      if (!prev || rev >= prev.revision) out.set(m[1], { revision: rev, sha: m[3], file });
    }
  }
  return out;
}

/** One import_amp() call, dollar-quoted so the JSON needs no escaping. */
export function importStatement(slug: string, json: string, revision: number, base: number | null): string {
  let tag = "amp";
  while (json.includes(`$${tag}$`)) tag += "x";
  return [`-- catalog: ${slug} r${revision} sha=${hashOf(json)}`, `select public.import_amp($${tag}$${json}$${tag}$::jsonb, ${revision}, ${base ?? "null"});`, ""].join(
    "\n",
  );
}

/** Migration timestamp (UTC, yyyymmddhhmmss), strictly after every existing migration. */
export function nextTimestamp(): string {
  const now = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const last =
    readdirSync(migrationsDir)
      .filter((f) => /^\d{14}_/.test(f))
      .map((f) => f.slice(0, 14))
      .sort()
      .pop() ?? "0";
  return now > last ? now : String(Number(last) + 1);
}
