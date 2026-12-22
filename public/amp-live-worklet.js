/**
 * The live amp: runs the WebAssembly circuit solver (wasm/ampsolver) on the browser's
 * audio thread. src/lib/sim/live.ts sets it up with a circuit that has already been
 * settled at its idle point (LiveAmp in src/lib/sim/render.ts).
 *
 * Served as is from public/ (audio worklets load by URL), so it's plain JavaScript
 * with no imports. process() must never allocate: everything is made up front.
 */
const MAX_BLOCK = 2048;
/** Speaker volts that count as full scale, before the limiter and volume. */
const FULL_SCALE_VOLTS = 20;
const CEILING = 0.9;

/** Runs one sample through a chain of biquads. */
function chain(y, n, bq, bz) {
  for (let f = 0; f < n; f++) {
    const c = f * 5;
    const z = f * 4;
    let v = bq[c] * y + bq[c + 1] * bz[z] + bq[c + 2] * bz[z + 1] - bq[c + 3] * bz[z + 2] - bq[c + 4] * bz[z + 3];
    if (v < 1e-20 && v > -1e-20) v = 0; // very small numbers are slow
    bz[z + 1] = bz[z];
    bz[z] = y;
    bz[z + 3] = bz[z + 2];
    bz[z + 2] = v;
    y = v;
  }
  return y;
}

class AmpLive extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const o = options.processorOptions;
    const w = new WebAssembly.Instance(new WebAssembly.Module(o.amp.wasm), {}).exports;
    const { cfg, step, state, os, fir, filters, branches } = o.amp;
    const put = (a) => {
      const p = w.alloc(a.length);
      new Float64Array(w.memory.buffer, p, a.length).set(a);
      return p;
    };
    this.h = w.init(put(cfg), cfg.length);
    w.load_step(this.h, put(step));
    w.load_state(this.h, put(state));
    w.set_max_iter(this.h, o.maxIter);
    this.w = w;
    this.os = os;
    this.inPtr = w.alloc(MAX_BLOCK * os);
    this.outPtr = w.alloc(MAX_BLOCK * os);
    // Views stay valid: nothing allocates in the module after this.
    this.inBuf = new Float64Array(w.memory.buffer, this.inPtr, MAX_BLOCK * os);
    this.outBuf = new Float64Array(w.memory.buffer, this.outPtr, MAX_BLOCK * os);

    this.fir = Float64Array.from(fir);
    this.ring = new Float64Array(fir.length);
    this.rp = 0;
    this.nf = filters.length;
    this.bq = Float64Array.from(filters.flat());
    this.bz = new Float64Array(this.nf * 4);
    // One chain per kind of speaker
    this.branches = branches.map((b) => ({ n: b.length, bq: Float64Array.from(b.flat()), bz: new Float64Array(b.length * 4) }));
    this.last = 0;

    this.gain = o.gain;
    this.volume = o.volume;
    this.channel = o.channel;
    this.g = o.gain;
    this.v = 0; // fades in
    this.lim = 1;
    this.smooth = 1 - Math.exp(-1 / (0.02 * sampleRate));
    this.release = 1 - Math.exp(-1 / (0.15 * sampleRate));
    this.dead = false;

    this.frames = 0;
    this.busy = 0;
    this.inPeak = 0;
    this.outPeak = 0;
    this.clipped = false;
    this.limited = false;
    this.port.onmessage = (e) => {
      const m = e.data;
      if (m.gain !== undefined) this.gain = m.gain;
      if (m.volume !== undefined) this.volume = m.volume;
      if (m.channel !== undefined) this.channel = m.channel;
    };
  }

  fail(message) {
    this.dead = true;
    this.port.postMessage({ error: message });
  }

  process(inputs, outputs) {
    const outs = outputs[0];
    if (this.dead) return false; // outputs start out silent
    const t0 = Date.now();
    const n = outs[0].length;
    const chans = inputs[0];
    const x = chans.length ? chans[Math.min(this.channel, chans.length - 1)] : null;
    const { os, inBuf, outBuf } = this;

    let peak = 0;
    for (let i = 0; i < n; i++) {
      const raw = x ? x[i] : 0;
      if (raw > 0.99 || raw < -0.99) this.clipped = true;
      this.g += (this.gain - this.g) * this.smooth;
      const s = raw * this.g;
      const a = s < 0 ? -s : s;
      if (a > peak) peak = a;
      // Straight line from the previous sample, at the oversampled rate.
      for (let k = 1; k <= os; k++) inBuf[i * os + k - 1] = this.last + ((s - this.last) * k) / os;
      this.last = s;
    }
    if (peak > this.inPeak) this.inPeak = peak;

    try {
      this.w.process(this.h, this.inPtr, this.outPtr, n * os);
    } catch {
      this.fail("The amp simulation stopped.");
      return false;
    }

    const { fir, ring, bq, bz, nf, branches } = this;
    const T = fir.length;
    const L = outs[0];
    for (let i = 0; i < n; i++) {
      let y = 0;
      for (let k = 0; k < os; k++) {
        ring[this.rp] = outBuf[i * os + k];
        this.rp = this.rp + 1 === T ? 0 : this.rp + 1;
        if (k > 0) continue;
        // Low-pass and keep one sample in `os` (this one, so the delay is whole samples).
        let r = this.rp;
        for (let q = 0; q < T; q++) {
          y += fir[q] * ring[r];
          r = r + 1 === T ? 0 : r + 1;
        }
      }
      y = chain(y, nf, bq, bz);
      if (branches.length) {
        let sum = 0;
        for (let b = 0; b < branches.length; b++) sum += chain(y, branches[b].n, branches[b].bq, branches[b].bz);
        y = sum;
      }
      if (!Number.isFinite(y)) {
        for (const ch of outs) ch.fill(0);
        this.fail("The amp simulation became unstable, so it was stopped.");
        return false;
      }
      y /= FULL_SCALE_VOLTS;
      // Limiter: drops at once, recovers slowly, so nothing gets past the volume setting.
      const a = y < 0 ? -y : y;
      this.lim += (1 - this.lim) * this.release;
      if (a * this.lim > CEILING) {
        this.lim = CEILING / a;
        this.limited = true;
      }
      this.v += (this.volume - this.v) * this.smooth;
      y *= this.lim * this.v;
      L[i] = y;
      const b = y < 0 ? -y : y;
      if (b > this.outPeak) this.outPeak = b;
    }
    for (let c = 1; c < outs.length; c++) outs[c].set(L);

    // The clock here only has whole milliseconds, but over many blocks it averages out.
    this.busy += Date.now() - t0;
    this.frames += n;
    if (this.frames >= sampleRate / 5) {
      this.port.postMessage({
        load: this.busy / ((this.frames / sampleRate) * 1000),
        inPeak: this.inPeak,
        outPeak: this.outPeak,
        clipped: this.clipped,
        limited: this.limited,
      });
      this.frames = this.busy = this.inPeak = this.outPeak = 0;
      this.clipped = this.limited = false;
    }
    return true;
  }
}

registerProcessor("amp-live", AmpLive);
