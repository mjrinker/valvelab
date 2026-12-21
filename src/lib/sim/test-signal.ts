/**
 * A synthesized clean-guitar riff for trying the simulator without a recording:
 * Karplus–Strong plucked strings (single notes, then a chord), peaking around
 * half of full scale like a typical direct-in recording.
 */
export function testRiff(fs: number): Float32Array {
  const notes: [number, number[]][] = [
    // [start seconds, MIDI notes]
    [0, [40]],
    [0.5, [47]],
    [1.0, [52]],
    [1.5, [55]],
    [2.0, [40, 47, 52, 55, 59, 64]],
    [4.0, [45, 52, 57, 61, 64]],
  ];
  const len = Math.round(fs * 6);
  const out = new Float32Array(len);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
  for (const [start, chord] of notes) {
    chord.forEach((midi, i) => {
      const f = 440 * Math.pow(2, (midi - 69) / 12);
      const period = fs / f;
      const n = Math.floor(period);
      const frac = period - n;
      const buf = new Float32Array(n + 2);
      // Pluck: noise, softened, nearer the bridge for a brighter attack.
      for (let k = 0; k < buf.length; k++) buf[k] = rnd();
      for (let k = 1; k < buf.length; k++) buf[k] = 0.5 * (buf[k] + buf[k - 1]);
      const at = Math.round((start + i * 0.012) * fs);
      let p = 0;
      const decay = 0.996;
      for (let t = at; t < len; t++) {
        const a = buf[p % buf.length];
        const b = buf[(p + 1) % buf.length];
        const y = a + frac * (b - a);
        out[t] += y * 0.25;
        buf[p % buf.length] = decay * 0.5 * (a + b);
        p++;
      }
    });
  }
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  return out.map((v) => (v / peak) * 0.5);
}
