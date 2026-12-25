/** Audio helpers for the amp simulator: WAV files, a speaker-cabinet filter and levels. */

/** Reads a PCM (8/16/24/32-bit) or float WAV and mixes it to mono. */
export function decodeWav(buf: ArrayBuffer): { samples: Float32Array; fs: number } {
  const v = new DataView(buf);
  const tag = (o: number) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  if (tag(0) !== "RIFF" || tag(8) !== "WAVE") throw new Error("Not a WAV file.");
  let o = 12;
  let fmt: { format: number; channels: number; fs: number; bits: number } | null = null;
  while (o + 8 <= v.byteLength) {
    const id = tag(o);
    const size = v.getUint32(o + 4, true);
    if (id === "fmt ") {
      let format = v.getUint16(o + 8, true);
      if (format === 0xfffe) format = v.getUint16(o + 32, true);
      fmt = { format, channels: v.getUint16(o + 10, true), fs: v.getUint32(o + 12, true), bits: v.getUint16(o + 22, true) };
    } else if (id === "data" && fmt) {
      const bytes = fmt.bits / 8;
      const frames = Math.floor(Math.min(size, v.byteLength - o - 8) / (bytes * fmt.channels));
      const out = new Float32Array(frames);
      let p = o + 8;
      for (let i = 0; i < frames; i++) {
        let sum = 0;
        for (let ch = 0; ch < fmt.channels; ch++, p += bytes) {
          if (fmt.format === 3) sum += bytes === 8 ? v.getFloat64(p, true) : v.getFloat32(p, true);
          else if (bytes === 1) sum += (v.getUint8(p) - 128) / 128;
          else if (bytes === 2) sum += v.getInt16(p, true) / 32768;
          else if (bytes === 3) sum += ((v.getUint8(p) | (v.getUint8(p + 1) << 8) | (v.getInt8(p + 2) << 16)) / 8388608);
          else sum += v.getInt32(p, true) / 2147483648;
        }
        out[i] = sum / fmt.channels;
      }
      return { samples: out, fs: fmt.fs };
    }
    o += 8 + size + (size & 1);
  }
  throw new Error("The WAV file has no audio data.");
}

/** 16-bit mono WAV. */
export function encodeWav(samples: Float32Array, fs: number): ArrayBuffer {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, fs, true);
  v.setUint32(28, fs * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
  return buf;
}

export type Biquad = [number, number, number, number, number];

/** RBJ cookbook biquads, normalised: [b0, b1, b2, a1, a2]. */
export function biquad(type: "hp" | "lp" | "peak" | "lowshelf", f: number, q: number, fs: number, gainDb = 0): Biquad {
  const w = (2 * Math.PI * f) / fs;
  const cs = Math.cos(w);
  const al = Math.sin(w) / (2 * q);
  const A = Math.pow(10, gainDb / 40);
  let b: [number, number, number];
  let a: [number, number, number];
  if (type === "lp") {
    b = [(1 - cs) / 2, 1 - cs, (1 - cs) / 2];
    a = [1 + al, -2 * cs, 1 - al];
  } else if (type === "hp") {
    b = [(1 + cs) / 2, -(1 + cs), (1 + cs) / 2];
    a = [1 + al, -2 * cs, 1 - al];
  } else if (type === "lowshelf") {
    const r = 2 * Math.sqrt(A) * al;
    b = [A * (A + 1 - (A - 1) * cs + r), 2 * A * (A - 1 - (A + 1) * cs), A * (A + 1 - (A - 1) * cs - r)];
    a = [A + 1 + (A - 1) * cs + r, -2 * (A - 1 + (A + 1) * cs), A + 1 + (A - 1) * cs - r];
  } else {
    b = [1 + al * A, -2 * cs, 1 - al * A];
    a = [1 + al / A, -2 * cs, 1 - al / A];
  }
  return [b[0] / a[0], b[1] / a[0], b[2] / a[0], a[1] / a[0], a[2] / a[0]];
}

function filter(x: Float32Array, stages: Biquad[]): Float32Array {
  let y = x;
  for (const [b0, b1, b2, a1, a2] of stages) {
    const out = new Float32Array(y.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) {
      const xi = y[i];
      const yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = xi;
      y2 = y1;
      y1 = yi;
      out[i] = yi;
    }
    y = out;
  }
  return y;
}

/** Filters for a speaker cabinet: `serial` ones, then parallel `branches` added together. */
export interface CabFilters {
  serial: Biquad[];
  branches: Biquad[][];
}

function throughCab(x: Float32Array, c: CabFilters): Float32Array {
  const y = filter(x, c.serial);
  const parts = c.branches.map((b) => filter(y, b));
  return parts.length === 1 ? parts[0] : y.map((_, i) => parts.reduce((sum, p) => sum + p[i], 0));
}

/** Removes DC (the output can carry a small offset) with a 10 Hz high-pass. */
export function dcBlock(x: Float32Array, fs: number): Float32Array {
  return filter(x, dcStages(fs));
}

export const dcStages = (fs: number): Biquad[] => [biquad("hp", 10, 0.7, fs)];

export function peakOf(x: Float32Array): number {
  let p = 0;
  for (const v of x) p = Math.max(p, Math.abs(v));
  return p;
}

/** Average level, ignoring the low bass (which the ear hardly counts) and the silences. */
export function loudness(x: Float32Array, fs: number): number {
  const y = filter(x, [biquad("hp", 100, 0.7, fs)]);
  const n = Math.round(fs * 0.05);
  const blocks: number[] = [];
  for (let i = 0; i + n <= y.length; i += n) {
    let e = 0;
    for (let k = i; k < i + n; k++) e += y[k] * y[k];
    blocks.push(e / n);
  }
  const gate = Math.max(0, ...blocks) / 1000;
  const loud = blocks.filter((e) => e > gate);
  return loud.length ? Math.sqrt(loud.reduce((a, b) => a + b, 0) / loud.length) : 0;
}

/** Scales to a peak of -1 dBFS. */
export function normalize(x: Float32Array): Float32Array {
  const p = peakOf(x);
  if (!p) return x;
  const k = 0.89 / p;
  return x.map((v) => v * k);
}

/** Linear-interpolation resampler (for recordings at an unusual rate). */
export function resample(x: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return x;
  const n = Math.floor((x.length * to) / from);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = (i * from) / to;
    const k = Math.floor(t);
    const f = t - k;
    out[i] = (x[k] ?? 0) * (1 - f) + (x[k + 1] ?? x[k] ?? 0) * f;
  }
  return out;
}

/** Volts at the speaker that play back at full level: about 80W into 8Ω. */
const PLAYBACK_VOLTS = 36;

/**
 * Final mix for listening: DC removed, optional cabinet. The level is true to the amp,
 * so a louder circuit sounds louder; `even` brings every clip to the same peak instead.
 * `cut` is how far (dB) an extra-loud clip had to be turned down to fit.
 */
export function finish(raw: Float32Array, fs: number, cab: CabFilters | null, even = false): { audio: Float32Array; cut: number } {
  const d = dcBlock(raw, fs);
  const y = cab ? throughCab(d, cab) : d;
  if (even) return { audio: normalize(y), cut: 0 };
  const fit = 0.89 / (peakOf(y) || 1);
  const k = Math.min(1 / PLAYBACK_VOLTS, fit);
  return { audio: y.map((v) => v * k), cut: -20 * Math.log10(k * PLAYBACK_VOLTS) };
}
