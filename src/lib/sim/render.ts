/**
 * Runs a guitar recording through a schematic: builds the circuit, finds its idle
 * operating point (with the supplies trimmed to the printed B+), then steps the
 * solver through the recording at twice its sample rate and filters the result
 * back down, which keeps distortion products from folding back as aliasing.
 */
import { buildCircuit, type SimCircuit, type SimSettings } from "./netlist";
import { AmpSolver } from "./solver";
import type { Schematic } from "../schematic/types";

export interface RenderOptions {
  /** Volts at the input jack for a full-scale sample (default 1) */
  inputPeak?: number;
  /** Oversampling factor (default 2) */
  oversample?: number;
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

/** Builds the solver and brings it to its idle operating point. */
export function prepare(c: SimCircuit): { solver: AmpSolver; supplies: RenderResult["supplies"] } {
  const solver = new AmpSolver(c);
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

/** Output level for a small 400 Hz tone, or Infinity if the circuit runs away. */
function smallSignalGain(c: SimCircuit): number {
  const { solver } = prepare(c);
  const fs = 48000;
  solver.setStep(1 / fs, "trap");
  let sum = 0;
  for (let i = 0; i < fs * 0.05; i++) {
    const v = solver.step(0.005 * Math.sin((2 * Math.PI * 400 * i) / fs));
    if (!isFinite(v) || Math.abs(v) > 1e4) return Infinity;
    if (i > fs * 0.03) sum += v * v;
  }
  return sum;
}

/** Builds the circuit, with the output transformer phased for negative feedback. */
export function buildPhased(schematic: Schematic, settings: SimSettings): SimCircuit {
  const c = buildCircuit(schematic, settings);
  if (!c.feedback) return c;
  const flipped = buildCircuit(schematic, settings, true);
  return smallSignalGain(flipped) < smallSignalGain(c) ? flipped : c;
}

export async function renderCircuit(c: SimCircuit, samples: Float32Array, fs: number, opts: RenderOptions = {}): Promise<RenderResult> {
  const started = Date.now();
  const { solver, supplies } = prepare(c);
  const os = Math.max(1, Math.round(opts.oversample ?? 2));
  solver.setStep(1 / (fs * os), "trap");
  const peak = opts.inputPeak ?? 1;
  // A moment of silence first, so the switch of integration method has settled.
  for (let i = 0; i < Math.round(0.02 * fs * os); i++) solver.step(0);

  const N = samples.length;
  const fir = os > 1 ? lowpass(15 * os + 1, 0.45 / os) : new Float64Array([1]);
  const T = fir.length;
  const ring = new Float64Array(T);
  let rp = 0;
  const delay = (T - 1) / 2;
  const total = N * os + delay;
  const out = new Float32Array(N);
  let steps = 0;
  const block = 4096;
  for (let k = 0; k < total; k++) {
    // Linear interpolation between input samples at the oversampled rate.
    const t = k / os;
    const i0 = Math.floor(t);
    const f = t - i0;
    const a = i0 < N ? samples[i0] : 0;
    const b = i0 + 1 < N ? samples[i0 + 1] : 0;
    const v = solver.step((a + (b - a) * f) * peak);
    if (!isFinite(v)) throw new Error("The simulation blew up (a value became infinite).");
    ring[rp] = v;
    rp = (rp + 1) % T;
    steps++;
    const j = k - delay;
    if (j >= 0 && j % os === 0 && j / os < N) {
      let s = 0;
      for (let q = 0; q < T; q++) s += fir[q] * ring[(rp + q) % T];
      out[j / os] = s;
    }
    if (k % block === block - 1) {
      opts.onProgress?.(Math.min(N, Math.floor(k / os)), N);
      if (opts.signal?.aborted) throw new DOMException("Stopped", "AbortError");
      await Promise.resolve();
    }
  }
  opts.onProgress?.(N, N);
  return { out, circuit: c, supplies, seconds: (Date.now() - started) / 1000, iterations: solver.iterations / steps, factorizations: solver.factorizations / steps, unconverged: solver.unconverged };
}

export function render(schematic: Schematic, settings: SimSettings, samples: Float32Array, fs: number, opts?: RenderOptions) {
  return renderCircuit(buildPhased(schematic, settings), samples, fs, opts);
}
