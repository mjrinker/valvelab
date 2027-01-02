/**
 * Renders a guitar recording through a catalog amp (offline amp simulation).
 *
 *   npm run sim -- <amp-slug> <in.wav | --test> <out.wav> [options]
 *
 * Options:
 *   --knob <id|ref|panel>=<0-10>   pot setting (repeatable; default 5)
 *   --switch <id|ref>=<on|off>      switch setting (spdt: on = throw A)
 *   --input <id|ref|label>          input jack (default: the first "1"/high input)
 *   --seconds <n>                   only the first n seconds
 *   --level <volts>                 volts at the jack for a full-scale sample (default 1)
 *   --speakers <id,id,...>          speakers in the cabinet, e.g. p10r,p12q (default: the amp's own)
 *   --back open|closed              cabinet back
 *   --no-cab                        skip the speaker cabinet filter
 *   --engine ts                     use the TypeScript solver instead of WebAssembly
 *   --quick                         no oversampling: about 1.5x as fast, a little harsher when clipping
 *   --even                          same loudness for every amp (default: true to the amp)
 *   --raw                           also write the unprocessed speaker voltage (out.raw.wav)
 *   --netlist                       print the SPICE netlist and controls, then stop
 *   --mod <title>                   switch a catalog mod on (repeatable)
 *
 * --test uses a synthesized plucked-guitar riff instead of a recording.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { AMPS } from "../src/data/registry";
import { buildCircuit, toSpice } from "../src/lib/sim/netlist";
import { buildPhased, renderCircuit } from "../src/lib/sim/render";
import { cabFilters, cabName, DEFAULT_CAB, SPEAKERS, type Cab } from "../src/lib/sim/speakers";
import { originalCab } from "../src/lib/sim/original-cabs";
import { decodeWav, encodeWav, finish, peakOf } from "../src/lib/sim/dsp";
import { testRiff } from "../src/lib/sim/test-signal";
import { withMods } from "../src/lib/schematic/mods";

const args = process.argv.slice(2);
const flags = new Map<string, string[]>();
const pos: string[] = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a.startsWith("--")) {
    const boolFlag = ["--no-cab", "--raw", "--netlist", "--test", "--quick", "--even"].includes(a);
    const val = boolFlag ? "1" : args[++i];
    flags.set(a, [...(flags.get(a) ?? []), val]);
    if (a === "--test") pos.push("--test");
  } else pos.push(a);
}
const [slug, inPath, outPath] = pos;
const amp = AMPS.find((a) => a.slug === slug || a.slug === `fender-${slug}`);
if (!amp) {
  console.error(`No amp "${slug}". Try one of: ${AMPS.slice(0, 8).map((a) => a.slug).join(", ")}…`);
  process.exit(1);
}
const modTitles = flags.get("--mod") ?? [];
const schematic = modTitles.length
  ? withMods(
      amp.schematic,
      amp.mods ?? [],
      (amp.mods ?? []).flatMap((m, i) => (modTitles.some((t) => m.title.toLowerCase().includes(t.toLowerCase())) ? [i] : [])),
    )
  : amp.schematic;

const findPart = (key: string) =>
  schematic.parts.find((p) => p.id === key || p.ref === key) ?? schematic.parts.find((p) => (p.panel ?? "").toLowerCase() === key.toLowerCase());

const probe = buildCircuit(schematic);
const knobs: Record<string, number> = {};
for (const kv of flags.get("--knob") ?? []) {
  const [k, v] = kv.split("=");
  const c = probe.controls.find((c) => c.kind === "pot" && (c.id === k || c.label.toLowerCase() === k.toLowerCase())) ?? (findPart(k) ? { id: findPart(k)!.id } : null);
  if (!c) throw new Error(`No pot "${k}"`);
  knobs[c.id] = Number(v);
}
const switches: Record<string, boolean | number> = {};
for (const kv of flags.get("--switch") ?? []) {
  const [k, v] = kv.split("=");
  const p = findPart(k);
  if (!p) throw new Error(`No switch "${k}"`);
  // A switch with several positions: its number from 1, or its name
  const options = probe.controls.find((c) => c.id === p.id)?.options;
  const at = options ? (/^\d+$/.test(v) ? Number(v) - 1 : options.findIndex((o) => o.toLowerCase() === v.toLowerCase())) : 0;
  if (options && !options[at]) throw new Error(`"${k}" has no position "${v}". It has: ${options.join(", ")}`);
  switches[p.id] = options ? at : v === "on";
}
const inKey = flags.get("--input")?.[0];
const input = inKey ? (probe.inputs.find((i) => i.id === inKey || i.label.toLowerCase() === inKey.toLowerCase())?.id ?? findPart(inKey)?.id) : undefined;
const stockCab = originalCab(amp.slug)?.cab ?? DEFAULT_CAB;
const cab: Cab = { ...stockCab, speakers: flags.get("--speakers")?.[0]?.split(",") ?? stockCab.speakers, back: (flags.get("--back")?.[0] as Cab["back"]) ?? stockCab.back };
const unknown = cab.speakers.find((id) => !SPEAKERS.some((s) => s.id === id));
if (unknown !== undefined) throw new Error(`No speaker "${unknown}". Try: ${SPEAKERS.map((s) => s.id).join(", ")}`);
const circuit = await buildPhased(schematic, { knobs, switches, input, stockTubes: amp.specs.powerTubes, cab });

console.log(`${amp.name}: input ${circuit.input.label}, output across ${circuit.output.ref}`);
console.log(`Speakers: ${cabName(cab)}`);
console.log(`Controls: ${circuit.controls.map((c) => `${c.label} (${c.id})`).join(", ") || "none"}`);
console.log(`Inputs: ${circuit.inputs.map((i) => `${i.label} (${i.id})`).join(", ")}`);
for (const w of circuit.warnings) console.log(`  note: ${w}`);
for (const w of circuit.problems) console.log(`  check: ${w}`);

if (flags.has("--netlist")) {
  console.log(toSpice(circuit, { title: amp.name }));
  process.exit(0);
}
if (!inPath || !outPath) {
  console.error("Usage: npm run sim -- <amp-slug> <in.wav | --test> <out.wav> [options]");
  process.exit(1);
}

let fs = 48000;
let samples: Float32Array;
if (inPath === "--test") samples = testRiff(fs);
else ({ samples, fs } = decodeWav(readFileSync(inPath).buffer as ArrayBuffer));
const secs = Number(flags.get("--seconds")?.[0] ?? 0);
if (secs) samples = samples.slice(0, Math.round(secs * fs));

let last = 0;
const result = await renderCircuit(circuit, samples, fs, {
  inputPeak: Number(flags.get("--level")?.[0] ?? 1),
  oversample: flags.has("--quick") ? 1 : 2,
  engine: flags.get("--engine")?.[0] === "ts" ? "ts" : undefined,
  onProgress: (done, total) => {
    const pct = Math.floor((100 * done) / total);
    if (pct >= last + 10) {
      last = pct;
      process.stdout.write(`${pct}% `);
    }
  },
});
console.log();
for (const s of result.supplies) console.log(`  ${s.name}: ${s.volts.toFixed(1)}V at idle${s.target ? ` (printed ${s.target}V)` : ""}`);
const audio = samples.length / fs;
console.log(`Rendered ${audio.toFixed(1)}s of audio in ${result.seconds.toFixed(1)}s (${result.engine}, ${result.iterations.toFixed(1)} iterations a step); speaker peak ${peakOf(result.out).toFixed(2)}V`);
writeFileSync(outPath, Buffer.from(encodeWav(finish(result.out, fs, flags.has("--no-cab") ? null : cabFilters(cab, fs), flags.has("--even")).audio, fs)));
if (flags.has("--raw")) writeFileSync(outPath.replace(/\.wav$/i, "") + ".raw.wav", Buffer.from(encodeWav(finish(result.out, fs, null, flags.has("--even")).audio, fs)));
if (inPath === "--test") writeFileSync(outPath.replace(/\.wav$/i, "") + ".dry.wav", Buffer.from(encodeWav(samples, fs)));
console.log(`Wrote ${outPath}`);
process.exit(0);
