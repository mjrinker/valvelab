/**
 * Validates every catalog entry (or those whose slug starts with an argument):
 *   npm run validate                 # everything
 *   npm run validate -- fender-champ # just matching slugs
 *
 * ERRORS (exit 1): broken references, duplicate ids/slugs, missing required data,
 *   wiring-layout mismatches against the schematic, missing source files,
 *   schematics whose parts are mostly joined by labels instead of wires.
 * WARNINGS: things that make a drawing misleading (wires crossing unrelated pins,
 *   stacked parts, dangling net labels, unconnected pins).
 *
 * Source files are looked up under $AMP_SOURCES (default /home/user/amp-sources).
 */
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

execSync("tsx scripts/gen-catalog.mts", { stdio: "inherit", cwd: join(import.meta.dirname, "..") });

const { AMPS } = await import("../src/data/registry");
const { pinNames, pinPos, resolvePin, wirePoints, splitRef } = await import("../src/lib/schematic/geometry");
const { buildLayoutModel, terminalPos } = await import("../src/lib/layout/geometry");
const { linkedParts, linksWith } = await import("../src/lib/schematic/gangs");
const { TUBES } = await import("../src/lib/knowledge");
const { findOriginalCab } = await import("../src/lib/sim/original-cabs");
const { applyPatch } = await import("../src/lib/schematic/mods");
type AmpEntry = import("../src/data/types").AmpEntry;

const filter = process.argv[2] ?? "";
const sourcesRoot = process.env.AMP_SOURCES ?? "/home/user/amp-sources";
const checkSources = existsSync(sourcesRoot);

let errors = 0;
let warnings = 0;
const slugs = new Map<string, number>();
for (const a of AMPS as AmpEntry[]) slugs.set(a.slug, (slugs.get(a.slug) ?? 0) + 1);

const VIRTUAL = new Set(["ground", "junction", "netlabel"]);

function onSegment(p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }, tol: number) {
  const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  if (len2 === 0) return false;
  const t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len2;
  if (t <= 0.001 || t >= 0.999) return false;
  const px = a.x + t * (b.x - a.x);
  const py = a.y + t * (b.y - a.y);
  return Math.hypot(p.x - px, p.y - py) <= tol;
}

for (const amp of AMPS as AmpEntry[]) {
  if (filter && !amp.slug.startsWith(filter)) continue;
  const errs: string[] = [];
  const warns: string[] = [];
  const s = amp.schematic;

  // ---- entry metadata ----
  if ((slugs.get(amp.slug) ?? 0) > 1) errs.push(`duplicate slug "${amp.slug}"`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(amp.slug)) errs.push(`slug "${amp.slug}" must be lowercase words separated by hyphens`);
  for (const k of ["name", "maker", "family", "era", "summary"] as const) if (!amp[k]) errs.push(`missing ${k}`);
  if (!amp.sources?.length) errs.push("no sources listed");
  if (amp.kit && !(amp.kit.seller && /^https:\/\/[^\s"]+$/.test(amp.kit.url))) errs.push("kit needs a seller and an https:// address");
  if (checkSources) for (const src of amp.sources ?? []) if (!existsSync(join(sourcesRoot, src.file))) errs.push(`source file not found: ${src.file}`);
  if (!amp.buildGuide?.length) errs.push("empty build guide");
  if (!TUBES[amp.biasing.tube]) warns.push(`biasing.tube "${amp.biasing.tube}" has no entry in TUBES (bias calculator default won't match)`);
  if (findOriginalCab(amp.slug) === undefined) warns.push("no original speakers: add a line to src/lib/sim/original-cabs.ts");

  // ---- mods with a schematic patch: must apply cleanly to the stock circuit ----
  for (const m of amp.mods ?? []) {
    if (!m.patch) continue;
    const P = m.patch;
    const where = `mod "${m.title}"`;
    for (const r of P.removeWires ?? []) {
      const hit = typeof r === "string" ? s.wires.some((w) => w.id === r) : s.wires.some((w) => (w.a === r.a && w.b === r.b) || (w.a === r.b && w.b === r.a));
      if (!hit) errs.push(`${where}: removeWires ${JSON.stringify(r)} matches no wire`);
    }
    for (const id of [...(P.removeParts ?? []), ...(P.changeParts ?? []).map((c) => c.id)])
      if (!s.parts.some((p) => p.id === id)) errs.push(`${where}: no part "${id}" to remove or change`);
    for (const p of P.addParts ?? []) if (s.parts.some((x) => x.id === p.id)) errs.push(`${where}: added part id "${p.id}" is already used`);
    for (const w of P.addWires ?? []) if (s.wires.some((x) => x.id === w.id)) errs.push(`${where}: added wire id "${w.id}" is already used`);
    const { schematic: out } = applyPatch(s, P);
    for (const w of P.addWires ?? []) for (const end of [w.a, w.b]) if (!resolvePin(out, end)) errs.push(`${where}: wire ${w.id} end "${end}" is not a valid part.pin`);
    const refs = new Map<string, number>();
    for (const p of out.parts) if (p.ref) refs.set(p.ref, (refs.get(p.ref) ?? 0) + 1);
    for (const p of P.addParts ?? []) if (p.ref && (refs.get(p.ref) ?? 0) > 1) warns.push(`${where}: ref ${p.ref} is also used in the stock circuit`);
  }

  // ---- schematic ----
  const ids = new Map<string, number>();
  for (const p of s.parts) ids.set(p.id, (ids.get(p.id) ?? 0) + 1);
  for (const [id, n] of ids) if (n > 1) errs.push(`duplicate part id "${id}"`);
  const wireIds = new Set<string>();
  for (const w of s.wires) {
    if (wireIds.has(w.id)) errs.push(`duplicate wire id "${w.id}"`);
    wireIds.add(w.id);
    for (const end of [w.a, w.b]) if (!resolvePin(s, end)) errs.push(`wire ${w.id}: "${end}" is not a valid part.pin`);
    if (w.a === w.b) errs.push(`wire ${w.id} connects a pin to itself`);
  }
  for (const p of s.parts) {
    if (!p.link) continue;
    const mates = linkedParts(p, s.parts).filter((q) => q.id !== p.id);
    if (!mates.length) errs.push(`${p.ref ?? p.id}: link "${p.link}" is on no other ${p.kind === "pot" ? "pot" : "switch"}`);
    for (const q of mates) if (!linksWith(p, q)) errs.push(`${p.ref ?? p.id} and ${q.ref ?? q.id} are linked but don't have the same positions`);
  }
  if (errs.length === 0) {
    // connected pins
    const touched = new Set(s.wires.flatMap((w) => [w.a, w.b]));
    const unconnected: string[] = [];
    for (const p of s.parts) {
      if (VIRTUAL.has(p.kind) && p.kind !== "netlabel") continue;
      for (const pin of pinNames(p)) if (!touched.has(`${p.id}.${pin}`)) unconnected.push(`${p.ref ?? p.id}.${pin}`);
    }
    if (unconnected.length) warns.push(`unconnected pins (OK only if truly N/C): ${unconnected.slice(0, 15).join(", ")}${unconnected.length > 15 ? ` …+${unconnected.length - 15}` : ""}`);

    // dangling net labels
    const labels = new Map<string, number>();
    for (const p of s.parts) if (p.kind === "netlabel") labels.set(p.label ?? "", (labels.get(p.label ?? "") ?? 0) + 1);
    for (const [l, n] of labels) if (n === 1) warns.push(`net label "${l}" appears only once (connects to nothing else)`);

    // readability: parts must be wired to each other, not each left on its own with a label on every pin
    const next = new Map<string, string[]>();
    for (const w of s.wires) {
      const [a, b] = [splitRef(w.a)[0], splitRef(w.b)[0]];
      next.set(a, [...(next.get(a) ?? []), b]);
      next.set(b, [...(next.get(b) ?? []), a]);
    }
    const kindOf = new Map(s.parts.map((p) => [p.id, p.kind]));
    const real = s.parts.filter((p) => !VIRTUAL.has(p.kind));
    const alone = real.filter((p) => {
      const visited = new Set([p.id]);
      const queue = [p.id];
      for (let id = queue.pop(); id !== undefined; id = queue.pop())
        for (const n of next.get(id) ?? []) {
          if (visited.has(n)) continue;
          visited.add(n);
          if (!VIRTUAL.has(kindOf.get(n) ?? "")) return false;
          if (kindOf.get(n) === "junction") queue.push(n);
        }
      return true;
    });
    if (real.length > 15 && alone.length / real.length > 0.15)
      errs.push(
        `unreadable schematic: ${alone.length} of ${real.length} parts connect only through labels (${alone.slice(0, 8).map((p) => p.ref ?? p.id).join(", ")}…). Wire parts to each other as the source draws them`,
      );

    // stacked parts
    const seen = new Map<string, string>();
    for (const p of s.parts) {
      if (p.kind === "junction") continue;
      const k = `${p.x},${p.y}`;
      if (seen.has(k)) warns.push(`parts ${seen.get(k)} and ${p.ref ?? p.id} are at the same position`);
      seen.set(k, p.ref ?? p.id);
    }

    // wires that run over an unrelated pin (looks like a connection that isn't)
    const pinsAt: { ref: string; at: { x: number; y: number } }[] = [];
    for (const p of s.parts) for (const pin of pinNames(p)) pinsAt.push({ ref: `${p.id}.${pin}`, at: pinPos(p, pin)! });
    let crossings = 0;
    const examples: string[] = [];
    for (const w of s.wires) {
      const pts = wirePoints(s, w);
      for (let i = 1; i < pts.length; i++)
        for (const pa of pinsAt) {
          if (pa.ref === w.a || pa.ref === w.b) continue;
          if (onSegment(pa.at, pts[i - 1], pts[i], 2)) {
            crossings++;
            if (examples.length < 6) examples.push(`${w.id} over ${pa.ref}`);
          }
        }
    }
    if (crossings) warns.push(`${crossings} wire segment(s) run over unrelated pins: ${examples.join(", ")}`);
  }

  // ---- wiring layout ----
  if (amp.layout && errs.length === 0) {
    const m = buildLayoutModel(s, amp.layout);
    for (const i of m.issues) (i.severity === "error" ? errs : warns).push(`layout: ${i.message}`);
    if (!amp.layout.source) errs.push("layout has no source");
    // layout wires passing over unrelated terminals
    let over = 0;
    const ex: string[] = [];
    const terms = [...m.netOfTerminal.keys()].map((t) => ({ t, at: terminalPos(m.idx, t)! })).filter((x) => x.at);
    for (const w of amp.layout.wires) {
      const pts = [terminalPos(m.idx, w.a), ...(w.via ?? []).map(([x, y]) => ({ x, y })), terminalPos(m.idx, w.b)];
      if (pts.some((p) => !p)) continue;
      for (let i = 1; i < pts.length; i++)
        for (const tt of terms) {
          if (tt.t === w.a || tt.t === w.b) continue;
          if (m.netOfTerminal.get(tt.t) === m.netOfWire.get(w.id)) continue;
          if (onSegment(tt.at, pts[i - 1]!, pts[i]!, 0.04)) {
            over++;
            if (ex.length < 12) ex.push(`${w.id} (${w.a}→${w.b}) over ${tt.t}`);
          }
        }
    }
    if (over) warns.push(`layout: ${over} wire(s) pass directly over unrelated terminals: ${ex.join(", ")}`);
  }

  // part refs inside the schematic that the layout doesn't place are reported by the layout check.
  void splitRef;

  if (errs.length || warns.length) {
    console.log(`\n${errs.length ? "✗" : "⚠"} ${amp.slug}`);
    errs.forEach((e) => console.log(`   ERROR   ${e}`));
    warns.forEach((w) => console.log(`   warning ${w}`));
  }
  errors += errs.length;
  warnings += warns.length;
}

/* Is every entry (as it is now) in a migration? The live catalog only changes through migrations. */
{
  const { canonical, committedRevisions, hashOf, normalize } = await import("./lib/catalog-sql.mjs");
  const committed = committedRevisions();
  const stale = (AMPS as AmpEntry[]).filter((a) => (!filter || a.slug.startsWith(filter)) && committed.get(a.slug)?.sha !== hashOf(canonical(normalize(a))));
  if (stale.length) {
    console.log(`\nNot in a migration yet (the live site won't show these changes): ${stale.map((a) => a.slug).join(", ")}`);
    console.log("   run: npm run catalog:migration" + (filter ? ` -- ${filter}` : ""));
  }
}

/* Type-check: the validator runs without types, but the production build rejects type errors. */
try {
  execSync("npx tsc --noEmit -p .", { cwd: join(import.meta.dirname, ".."), stdio: "pipe" });
} catch (e) {
  const out = String((e as { stdout?: Buffer }).stdout ?? "");
  const lines = out.split("\n").filter((l) => /error TS/.test(l) && (!filter || l.includes("src/data/amps/")));
  if (lines.length) {
    errors += lines.length;
    console.log("\nType errors (the deploy fails on these; fix them before publishing):");
    lines.slice(0, 30).forEach((l) => console.log(`   ${l}`));
  }
}

const n = (AMPS as AmpEntry[]).filter((a) => !filter || a.slug.startsWith(filter)).length;
console.log(`\nValidated ${n} entr${n === 1 ? "y" : "ies"}: ${errors} error(s), ${warnings} warning(s).${checkSources ? "" : " (source files not checked: AMP_SOURCES not found)"}`);
process.exit(errors ? 1 : 0);
