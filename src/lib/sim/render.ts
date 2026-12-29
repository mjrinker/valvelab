/**
 * Runs a guitar recording through a schematic: builds the circuit, finds its idle
 * operating point (with the supplies trimmed to the printed B+), then steps the
 * solver through the recording at twice its sample rate and filters the result
 * back down, which keeps distortion products from folding back as aliasing.
 */
import { buildCircuit, type SimCircuit, type SimSettings } from "./netlist";
import { pentode, tubeModel, type PentodeModel } from "./tubes";
import { AmpSolver } from "./solver";
import { loadSolverWasm, solverWasmBytes, type SolverWasm } from "./wasm";
import { dcStages, type Biquad, type CabFilters } from "./dsp";
import { cabFilters, DEFAULT_CAB } from "./speakers";
import type { Schematic } from "../schematic/types";

export interface RenderOptions {
  /** Volts at the input jack for a full-scale sample (default 1) */
  inputPeak?: number;
  /** Oversampling factor (default 2) */
  oversample?: number;
  /** Force the TypeScript solver instead of WebAssembly (for testing) */
  engine?: "wasm" | "ts";
  onProgress?: (done: number, total: number) => void;
  signal?: AbortSignal;
}

export interface RenderResult {
  /** Volts across the speaker */
  out: Float32Array;
  circuit: SimCircuit;
  /** Idle voltage at each supply */
  supplies: { name: string; volts: number; target?: number }[];
  seconds: number;
  /** Average Newton iterations per step */
  iterations: number;
  /** Jacobian factorisations per step */
  factorizations: number;
  /** Steps where Newton's method hit its iteration limit */
  unconverged: number;
  /** When no sound comes out: what the idle voltages say is wrong */
  silent: string[];
  engine: "wasm" | "ts";
}

/** Windowed-sinc low-pass FIR, cutoff as a fraction of the sample rate. */
function lowpass(taps: number, cutoff: number): Float64Array {
  const h = new Float64Array(taps);
  const mid = (taps - 1) / 2;
  let sum = 0;
  for (let i = 0; i < taps; i++) {
    const x = i - mid;
    const sinc = x === 0 ? 2 * cutoff : Math.sin(2 * Math.PI * cutoff * x) / (Math.PI * x);
    const w = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / (taps - 1)) + 0.08 * Math.cos((4 * Math.PI * i) / (taps - 1));
    h[i] = sinc * w;
    sum += h[i];
  }
  for (let i = 0; i < taps; i++) h[i] /= sum;
  return h;
}

/** The filter that brings the oversampled output back down. */
const decimator = (os: number) => (os > 1 ? lowpass(15 * os + 1, 0.45 / os) : new Float64Array([1]));

/** Builds the solver and brings it to its idle operating point. */
export function prepare(c: SimCircuit, wasm?: SolverWasm | null): { solver: AmpSolver; supplies: RenderResult["supplies"] } {
  const solver = new AmpSolver(c);
  if (wasm) solver.useWasm(wasm);
  solver.settle();
  for (let pass = 0; pass < 4; pass++) {
    let off = 0;
    c.supplies.forEach((sp, i) => {
      if (sp.target === undefined) return;
      const at = solver.supplyNodeVolts(i);
      off = Math.max(off, Math.abs(at - sp.target));
      sp.volts = Math.min(sp.volts + (sp.target - at), sp.target * 2);
      solver.setSupply(i, sp.volts);
    });
    if (off < 0.5) break;
    solver.settle(2);
  }
  return { solver, supplies: c.supplies.map((sp, i) => ({ name: sp.name, volts: solver.supplyNodeVolts(i), target: sp.target })) };
}

/** What an output tube can dissipate, in watts */
const PLATE_WATTS: Record<string, number> = { EL34: 25, "6L6": 25, "6550": 40, "6V6": 13, EL84: 12, "6K6": 8.5, "6F6": 11 };

/** The grid voltage at which a tube idles at 60% of its rated dissipation */
function idleGrid(model: PentodeModel, name: string, plate: number, screen: number): number {
  const run = pentode(model);
  const out = new Float64Array(3);
  const want = (0.6 * (PLATE_WATTS[name] ?? 14)) / Math.max(50, plate);
  let [lo, hi] = [-150, 0];
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    run(Float64Array.of(mid, screen, plate), out, null);
    if (out[0] > want) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/** Sets `c`'s bias supplies whose voltage nobody gives, from the idle voltages of `at`. */
function setIdleBias(c: SimCircuit, at: SimCircuit) {
  const v = prepare(at).solver.nodeVolts();
  at.supplies.forEach((sp, i) => {
    const tubes = (sp.idle ?? []).filter((t) => (v.get(t.grid) ?? 0) < -2);
    if (!tubes.length || !c.supplies[i]?.idle) return;
    // No current flows in the grids, so they follow their supply in proportion
    const ratio = tubes.reduce((sum, t) => sum + idleGrid(t.model, tubeModel("pentode", t.tube).name, v.get(t.plate) ?? 0, v.get(t.screen) ?? 0) / v.get(t.grid)!, 0) / tubes.length;
    c.supplies[i].volts = Math.max(-250, sp.volts * ratio);
  });
}

/** Output level for a small 400 Hz tone, or Infinity if the circuit runs away. */
function smallSignalGain(c: SimCircuit, wasm: SolverWasm | null): number {
  const { solver } = prepare(c, wasm);
  const fs = 48000;
  solver.setStep(1 / fs, "trap");
  const n = fs * 0.05;
  const input = new Float64Array(n).map((_, i) => 0.005 * Math.sin((2 * Math.PI * 400 * i) / fs));
  const out = new Float64Array(n);
  solver.process(input, out);
  solver.dispose();
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const v = out[i];
    if (!isFinite(v) || Math.abs(v) > 1e4) return Infinity;
    if (i > fs * 0.03) sum += v * v;
  }
  return sum;
}

/** Builds the circuit with its supply set and the output transformer phased for negative feedback. */
export async function buildPhased(schematic: Schematic, settings: SimSettings): Promise<SimCircuit> {
  const c = await phased(schematic, settings);
  const t = c.transformer;
  if (!t || t.ownTube === t.tube) {
    // Found with the knobs at their usual places, so a bias control still does something
    if (c.supplies.some((sp) => sp.idle)) setIdleBias(c, buildCircuit(schematic, { ...settings, knobs: {} }));
    return c;
  }
  // The printed B+ is with the original power tubes. Find the supply that gives it with
  // those, then leave the supply alone: with the new ones B+ lands where it lands.
  const tubes = new Set(c.elements.flatMap((e) => (e.t === "pentode" && e.tube === t.tube ? [e.name.slice(1)] : [])));
  const stock = { ...schematic, parts: schematic.parts.map((p) => (p.kind === "pentode" && tubes.has((p.ref || p.id).replace(/[^A-Za-z0-9_]/g, "_")) ? { ...p, value: t.ownTube } : p)) };
  const before = buildCircuit(stock, { ...settings, matchedTransformer: false });
  if (before.supplies.some((sp) => sp.idle)) setIdleBias(before, buildCircuit(stock, { ...settings, knobs: {}, matchedTransformer: false }));
  prepare(before, await loadSolverWasm()).solver.dispose();
  c.supplies.forEach((sp, i) => {
    sp.volts = before.supplies[i]?.volts ?? sp.volts;
    delete sp.target;
  });
  return c;
}

async function phased(schematic: Schematic, settings: SimSettings): Promise<SimCircuit> {
  const c = buildCircuit(schematic, settings);
  if (!c.feedback) return c;
  const wasm = await loadSolverWasm();
  const flipped = buildCircuit(schematic, settings, true);
  return smallSignalGain(flipped, wasm) < smallSignalGain(c, wasm) ? flipped : c;
}

/** Looks at every tube's idle voltages for a reason an amp makes no sound. */
function explainSilence(c: SimCircuit): string[] {
  const { solver } = prepare(c); // the TypeScript solver: it can report every node
  const v = solver.nodeVolts();
  const V = (n: string) => (n === "0" ? 0 : (v.get(n) ?? 0));
  const why: string[] = [];
  const top = Math.max(0, ...c.supplies.map((s) => s.volts));
  for (const e of c.elements) {
    if (e.t !== "triode" && e.t !== "pentode") continue;
    const name = e.name.slice(1);
    const [p, g, k] = [V(e.p), V(e.g), V(e.k)];
    if (top > 50 && p < 10) why.push(`${name}: no B+ on its plate.`);
    if (k > 0.4 * top && p < k + 20 && top > 50) why.push(`${name}: its cathode has no path to ground.`);
    if (g > 60 && g > k - 1) why.push(`${name}: its ${e.t === "pentode" ? "control grid" : "grid"} is at B+ (${Math.round(g)}V)${e.t === "pentode" ? ". Are its screen and control grid swapped?" : "."}`);
    if (e.t === "pentode" && top > 50 && V(e.s) < 10) why.push(`${name}: no voltage on its screen.`);
  }
  return why;
}

export async function renderCircuit(c: SimCircuit, samples: Float32Array, fs: number, opts: RenderOptions = {}): Promise<RenderResult> {
  const started = Date.now();
  // The WebAssembly solver when it loads (it should everywhere); otherwise the same method in TypeScript.
  const wasm = opts.engine === "ts" ? null : await loadSolverWasm();
  const { solver, supplies } = prepare(c, wasm);
  const os = Math.max(1, Math.round(opts.oversample ?? 2));
  solver.setStep(1 / (fs * os), "trap");
  const peak = opts.inputPeak ?? 1;
  // A moment of silence first, so the switch of integration method has settled.
  const quiet = Math.round(0.02 * fs * os);
  solver.process(new Float64Array(quiet), new Float64Array(quiet));
  const [it0, fz0, un0] = solver.counters();

  const N = samples.length;
  const fir = decimator(os);
  const T = fir.length;
  const ring = new Float64Array(T);
  let rp = 0;
  const delay = (T - 1) / 2;
  const total = N * os + delay;
  const out = new Float32Array(N);
  const block = 4096;
  const inBlock = new Float64Array(block);
  const outBlock = new Float64Array(block);
  for (let k0 = 0; k0 < total; k0 += block) {
    const n = Math.min(block, total - k0);
    // Linear interpolation between input samples at the oversampled rate.
    for (let i = 0; i < n; i++) {
      const t = (k0 + i) / os;
      const i0 = Math.floor(t);
      const f = t - i0;
      const a = i0 < N ? samples[i0] : 0;
      const b = i0 + 1 < N ? samples[i0 + 1] : 0;
      inBlock[i] = (a + (b - a) * f) * peak;
    }
    solver.process(inBlock.subarray(0, n), outBlock.subarray(0, n));
    for (let i = 0; i < n; i++) {
      const k = k0 + i;
      const v = outBlock[i];
      if (!isFinite(v)) throw new Error("The simulation blew up (a value became infinite).");
      ring[rp] = v;
      rp = (rp + 1) % T;
      const j = k - delay;
      if (j >= 0 && j % os === 0 && j / os < N) {
        let s = 0;
        for (let q = 0; q < T; q++) s += fir[q] * ring[(rp + q) % T];
        out[j / os] = s;
      }
    }
    opts.onProgress?.(Math.min(N, Math.floor((k0 + n) / os)), N);
    if (opts.signal?.aborted) throw new DOMException("Stopped", "AbortError");
    await Promise.resolve();
  }
  opts.onProgress?.(N, N);
  let heard = 0;
  for (const v of out) heard = Math.max(heard, Math.abs(v));
  let fed = 0;
  for (const v of samples) fed = Math.max(fed, Math.abs(v));
  const silent = fed > 0.001 && heard < 0.5 ? explainSilence(c) : [];
  const [it1, fz1, un1] = solver.counters();
  solver.dispose();
  return {
    out,
    circuit: c,
    supplies,
    seconds: (Date.now() - started) / 1000,
    iterations: (it1 - it0) / total,
    factorizations: (fz1 - fz0) / total,
    unconverged: un1 - un0,
    silent,
    engine: wasm ? "wasm" : "ts",
  };
}

/** A settled circuit plus its filters, ready for public/amp-live-worklet.js to play. */
export interface LiveAmp {
  wasm: Uint8Array;
  cfg: Float64Array;
  step: Float64Array;
  state: Float64Array;
  /** Sample rate it was prepared for, and oversampling factor */
  fs: number;
  os: number;
  fir: Float64Array;
  /** Filters after the amp: DC removal and, if wanted, the speaker cabinet */
  filters: Biquad[];
  /** Then one chain per kind of speaker, added together (none: the raw signal) */
  branches: Biquad[][];
}

/** Settles the circuit at its idle point and packs it for the audio thread. */
export async function prepareLive(schematic: Schematic, settings: SimSettings, fs: number, cabinet: boolean): Promise<LiveAmp> {
  const wasm = await loadSolverWasm();
  if (!wasm) throw new Error("This browser can’t run the live amp (it needs WebAssembly with SIMD).");
  const os = 2;
  const { solver } = prepare(await buildPhased(schematic, settings), wasm);
  solver.setStep(1 / (fs * os), "trap");
  const quiet = Math.round(0.02 * fs * os);
  solver.process(new Float64Array(quiet), new Float64Array(quiet));
  const snap = solver.snapshot();
  solver.dispose();
  const cab: CabFilters = cabinet ? cabFilters(settings.cab ?? DEFAULT_CAB, fs) : { serial: [], branches: [] };
  return { ...snap, wasm: solverWasmBytes(), fs, os, fir: decimator(os), filters: [...dcStages(fs), ...cab.serial], branches: cab.branches };
}

export async function render(schematic: Schematic, settings: SimSettings, samples: Float32Array, fs: number, opts?: RenderOptions) {
  return renderCircuit(await buildPhased(schematic, settings), samples, fs, opts);
}
