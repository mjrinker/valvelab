/**
 * A fixed-step circuit solver for amp circuits, built for speed.
 *
 * Everything in an amp except the tubes (and the odd diode) is linear, and with a
 * fixed time step the linear part's nodal matrix G never changes. So G is inverted
 * once, and each sample only solves a small nonlinear system for the tube currents
 * ("K-method", as used in real-time amp simulators):
 *
 *   node voltages   x = x0 + Z·i      x0 = G⁻¹·b (sources and capacitor/inductor history)
 *   tube voltages   v = p + K·i       p = Pᵀ·x0,  K = Pᵀ·Z
 *   tube currents   i = f(v)          solved by Newton's method in a few iterations
 *
 * Capacitors and inductors use the trapezoidal rule while rendering, and backward
 * Euler with large steps to find the idle operating point first.
 *
 * Node voltages themselves are never needed while rendering, only the tube
 * voltages, the voltage across each capacitor and inductor, and the output. So the
 * step works directly from the circuit's state ("state-space" form):
 *
 *   u = [capacitor and inductor history, supply currents, input]
 *   p = Pu·u                 tube voltages before the tubes draw current
 *   y = Yu·u + Yi·i          capacitor and inductor voltages, output, supply nodes
 *
 * Newton's method reuses one factorisation of its Jacobian for all its iterations
 * in a step, refreshing it only when convergence slows.
 */
import type { Element, SimCircuit } from "./netlist";
import { pentode, triode, tubeConstants, type TubeEval } from "./tubes";
import type { SolverWasm } from "./wasm";

type Method = "trap" | "be";

interface Device {
  /** Port voltages: pairs of node indices (-1 = ground) */
  ports: [number, number][];
  /** Output currents, each flowing from node a to node b through the device */
  outs: [number, number][];
  eval: TubeEval;
  /** For the WebAssembly solver: [kind (0 diode, 1 triode, 2 pentode), kg1, kg2, 1/mu, ex, kp, kvb] */
  consts: number[];
}

const VT = 0.02585 * 1.75;
const diode: TubeEval = (v, out, jac) => {
  const x = v[0];
  // Exponential up to 0.9V, then straight on, so Newton can't overflow.
  const lim = 0.9;
  if (x < lim) {
    const e = 2.5e-9 * Math.exp(x / VT);
    out[0] = e - 2.5e-9;
    if (jac) jac[0] = e / VT;
  } else {
    const e = 2.5e-9 * Math.exp(lim / VT);
    out[0] = e * (1 + (x - lim) / VT);
    if (jac) jac[0] = e / VT;
  }
};

/** In-place inverse of an n×n row-major matrix (Gauss–Jordan with partial pivoting). */
function invert(a: Float64Array, n: number): Float64Array {
  const inv = new Float64Array(n * n);
  for (let i = 0; i < n; i++) inv[i * n + i] = 1;
  for (let c = 0; c < n; c++) {
    let piv = c;
    let best = Math.abs(a[c * n + c]);
    for (let r = c + 1; r < n; r++) {
      const v = Math.abs(a[r * n + c]);
      if (v > best) {
        best = v;
        piv = r;
      }
    }
    if (best === 0) throw new Error("The circuit can't be solved (a node with no path anywhere).");
    if (piv !== c) {
      for (let k = 0; k < n; k++) {
        let t = a[c * n + k];
        a[c * n + k] = a[piv * n + k];
        a[piv * n + k] = t;
        t = inv[c * n + k];
        inv[c * n + k] = inv[piv * n + k];
        inv[piv * n + k] = t;
      }
    }
    const d = 1 / a[c * n + c];
    for (let k = 0; k < n; k++) {
      a[c * n + k] *= d;
      inv[c * n + k] *= d;
    }
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = a[r * n + c];
      if (f === 0) continue;
      for (let k = 0; k < n; k++) {
        a[r * n + k] -= f * a[c * n + k];
        inv[r * n + k] -= f * inv[c * n + k];
      }
    }
  }
  return inv;
}

/** LU factorisation with partial pivoting, in place. */
function luFactor(A: Float64Array, piv: Int32Array, n: number) {
  for (let c = 0; c < n; c++) {
    let p = c;
    let best = Math.abs(A[c * n + c]);
    for (let r = c + 1; r < n; r++) {
      const v = Math.abs(A[r * n + c]);
      if (v > best) {
        best = v;
        p = r;
      }
    }
    piv[c] = p;
    if (p !== c)
      for (let k = 0; k < n; k++) {
        const t = A[c * n + k];
        A[c * n + k] = A[p * n + k];
        A[p * n + k] = t;
      }
    const d = A[c * n + c] || 1e-30;
    for (let r = c + 1; r < n; r++) {
      const f = (A[r * n + c] /= d);
      if (f === 0) continue;
      for (let k = c + 1; k < n; k++) A[r * n + k] -= f * A[c * n + k];
    }
  }
}

/** Solves with a factorisation from luFactor; b becomes the solution. */
function luSolve(A: Float64Array, piv: Int32Array, b: Float64Array, n: number) {
  // Rows were swapped whole while factoring, so apply every swap before substituting.
  for (let c = 0; c < n; c++) {
    const p = piv[c];
    if (p !== c) {
      const t = b[c];
      b[c] = b[p];
      b[p] = t;
    }
  }
  for (let c = 0; c < n; c++) {
    const bc = b[c];
    if (bc !== 0) for (let r = c + 1; r < n; r++) b[r] -= A[r * n + c] * bc;
  }
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r];
    for (let k = r + 1; k < n; k++) s -= A[r * n + k] * b[k];
    b[r] = s / (A[r * n + r] || 1e-30);
  }
}

export class AmpSolver {
  readonly n: number;
  private idx = new Map<string, number>();
  private res: { a: number; b: number; g: number }[] = [];
  private caps: { a: number; b: number; c: number; v: number; i: number }[] = [];
  /** Groups of coupled inductors */
  private coils: { a: number[]; b: number[]; gamma: Float64Array; i: Float64Array; v: Float64Array; vn: Float64Array }[] = [];
  private devs: Device[] = [];
  private supplies: { node: number; r: number; volts: number }[] = [];
  private inNode: number;
  private inRef: number;
  private outP: number;
  private outM: number;
  /** Tube ports, tube currents, inductor branches, state inputs, state outputs */
  private m = 0;
  private d = 0;
  private nl = 0;
  private nu = 0;
  private ny = 0;
  private portA!: Int32Array;
  private portB!: Int32Array;
  private Ginv!: Float64Array;
  private Z!: Float64Array;
  private K!: Float64Array;
  private Pu!: Float64Array;
  private Yu!: Float64Array;
  private Yi!: Float64Array;
  private h = 0;
  private method: Method = "trap";
  /** Device currents (the Newton unknowns), kept between samples as the next guess */
  private cur: Float64Array;
  private u: Float64Array;
  /** Capacitor voltages, inductor voltages, output, supply node voltages */
  y: Float64Array;
  private p: Float64Array;
  private dv: Float64Array;
  private vPort: Float64Array;
  private fOut: Float64Array;
  private J: Float64Array;
  private A: Float64Array;
  private piv: Int32Array;
  private F: Float64Array;
  private rowQ0: Int32Array;
  private rowQ1: Int32Array;
  private vViews: Float64Array[] = [];
  private fViews: Float64Array[] = [];
  private jViews: Float64Array[] = [];
  /** Newton iterations and Jacobian refreshes used, for diagnostics */
  iterations = 0;
  factorizations = 0;
  private haveLU = false;
  unconverged = 0;

  constructor(c: SimCircuit) {
    const node = (name: string) => {
      if (name === "0") return -1;
      let i = this.idx.get(name);
      if (i === undefined) this.idx.set(name, (i = this.idx.size));
      return i;
    };
    const inductors = new Map<string, { a: number; b: number; l: number }>();
    const couplings: { l1: string; l2: string; k: number }[] = [];
    for (const e of c.elements) this.add(e, node, inductors, couplings);
    for (const s of c.supplies) this.supplies.push({ node: node(s.node), r: s.rs, volts: s.volts });
    this.inNode = node(c.input.node);
    this.inRef = node(c.input.ref);
    this.outP = node(c.output.plus);
    this.outM = node(c.output.minus);

    // Coupled inductors: group them, then invert each group's inductance matrix.
    const names = [...inductors.keys()];
    const parent = new Map(names.map((n) => [n, n]));
    const find = (n: string): string => (parent.get(n) === n ? n : find(parent.get(n)!));
    for (const k of couplings) if (parent.has(k.l1) && parent.has(k.l2)) parent.set(find(k.l1), find(k.l2));
    const groups = new Map<string, string[]>();
    for (const n of names) groups.set(find(n), [...(groups.get(find(n)) ?? []), n]);
    for (const g of groups.values()) {
      const k = g.length;
      const M = new Float64Array(k * k);
      for (let i = 0; i < k; i++) M[i * k + i] = inductors.get(g[i])!.l;
      for (const cp of couplings) {
        const i = g.indexOf(cp.l1);
        const j = g.indexOf(cp.l2);
        if (i < 0 || j < 0) continue;
        const mij = cp.k * Math.sqrt(inductors.get(g[i])!.l * inductors.get(g[j])!.l);
        M[i * k + j] = M[j * k + i] = mij;
      }
      this.coils.push({
        a: g.map((n) => inductors.get(n)!.a),
        b: g.map((n) => inductors.get(n)!.b),
        gamma: invert(M, k),
        i: new Float64Array(k),
        v: new Float64Array(k),
        vn: new Float64Array(k),
      });
    }

    this.n = this.idx.size;
    this.m = this.devs.reduce((s, d) => s + d.ports.length, 0);
    this.d = this.devs.reduce((s, d) => s + d.outs.length, 0);
    this.nl = this.coils.reduce((s, c) => s + c.a.length, 0);
    this.nu = this.caps.length + this.nl + this.supplies.length + 1;
    this.ny = this.caps.length + this.nl + 1 + this.supplies.length;
    this.portA = new Int32Array(this.m);
    this.portB = new Int32Array(this.m);
    let q = 0;
    for (const dv of this.devs)
      for (const [a, b] of dv.ports) {
        this.portA[q] = a;
        this.portB[q++] = b;
      }
    this.cur = new Float64Array(this.d);
    this.u = new Float64Array(this.nu);
    this.y = new Float64Array(this.ny);
    this.rowQ0 = new Int32Array(this.d);
    this.rowQ1 = new Int32Array(this.d);
    let qq = 0;
    let rr = 0;
    for (const dv of this.devs) {
      for (let o = 0; o < dv.outs.length; o++) {
        this.rowQ0[rr] = qq;
        this.rowQ1[rr++] = qq + dv.ports.length;
      }
      qq += dv.ports.length;
    }
    this.p = new Float64Array(this.m);
    this.dv = new Float64Array(this.m);
    this.vPort = new Float64Array(this.m);
    this.fOut = new Float64Array(this.d);
    this.J = new Float64Array(this.d * this.m);
    let vq = 0;
    let fo = 0;
    for (const dv of this.devs) {
      this.vViews.push(this.vPort.subarray(vq, vq + dv.ports.length));
      this.fViews.push(this.fOut.subarray(fo, fo + dv.outs.length));
      this.jViews.push(new Float64Array(dv.ports.length * dv.outs.length));
      vq += dv.ports.length;
      fo += dv.outs.length;
    }
    this.A = new Float64Array(this.d * this.d);
    this.piv = new Int32Array(this.d);
    this.F = new Float64Array(this.d);
  }

  private add(e: Element, node: (n: string) => number, inductors: Map<string, { a: number; b: number; l: number }>, couplings: { l1: string; l2: string; k: number }[]) {
    switch (e.t) {
      case "R":
        if (e.a !== e.b) this.res.push({ a: node(e.a), b: node(e.b), g: 1 / Math.max(e.v, 1e-3) });
        break;
      case "C":
        if (e.a !== e.b) this.caps.push({ a: node(e.a), b: node(e.b), c: e.v, v: 0, i: 0 });
        break;
      case "L":
        inductors.set(e.name, { a: node(e.a), b: node(e.b), l: e.v });
        break;
      case "K":
        couplings.push({ l1: e.l1, l2: e.l2, k: e.k });
        break;
      case "D":
        this.devs.push({ ports: [[node(e.a), node(e.b)]], outs: [[node(e.a), node(e.b)]], eval: diode, consts: [0, 0, 0, 0, 0, 0, 0] });
        break;
      case "triode": {
        const [P, G, K] = [node(e.p), node(e.g), node(e.k)];
        this.devs.push({ ports: [[G, K], [P, K]], outs: [[P, K], [G, K]], eval: triode(e.model as never), consts: [1, ...tubeConstants(e.model)] });
        break;
      }
      case "pentode": {
        const [P, G, S, K] = [node(e.p), node(e.g), node(e.s), node(e.k)];
        this.devs.push({ ports: [[G, K], [S, K], [P, K]], outs: [[P, K], [S, K], [G, K]], eval: pentode(e.model as never), consts: [2, ...tubeConstants(e.model)] });
        break;
      }
    }
  }

  /** Builds and inverts the linear system for a time step and integration method. */
  setStep(h: number, method: Method) {
    this.haveLU = false;
    this.h = h;
    this.method = method;
    const n = this.n;
    const G = new Float64Array(n * n);
    const stamp = (a: number, b: number, g: number) => {
      if (a >= 0) G[a * n + a] += g;
      if (b >= 0) G[b * n + b] += g;
      if (a >= 0 && b >= 0) {
        G[a * n + b] -= g;
        G[b * n + a] -= g;
      }
    };
    for (let i = 0; i < n; i++) G[i * n + i] += 1e-9;
    for (const r of this.res) stamp(r.a, r.b, r.g);
    for (const c of this.caps) stamp(c.a, c.b, (method === "trap" ? 2 : 1) * (c.c / h));
    for (const s of this.supplies) stamp(s.node, -1, 1 / s.r);
    stamp(this.inNode, this.inRef, 1 / 1000);
    const k = method === "trap" ? h / 2 : h;
    for (const cg of this.coils) {
      const m = cg.a.length;
      for (let i = 0; i < m; i++)
        for (let j = 0; j < m; j++) {
          const g = k * cg.gamma[i * m + j];
          const [ai, bi, aj, bj] = [cg.a[i], cg.b[i], cg.a[j], cg.b[j]];
          if (ai >= 0 && aj >= 0) G[ai * n + aj] += g;
          if (ai >= 0 && bj >= 0) G[ai * n + bj] -= g;
          if (bi >= 0 && aj >= 0) G[bi * n + aj] -= g;
          if (bi >= 0 && bj >= 0) G[bi * n + bj] += g;
        }
    }
    const Gi = (this.Ginv = invert(G, n));
    const col = (r: number, a: number, b: number) => (a >= 0 ? Gi[r * n + a] : 0) - (b >= 0 ? Gi[r * n + b] : 0);

    // Z = G⁻¹·N: node voltage per unit of each device current (leaving node a, entering b).
    const d = this.d;
    const Z = new Float64Array(n * d);
    let c = 0;
    for (const dv of this.devs)
      for (const [a, b] of dv.outs) {
        for (let r = 0; r < n; r++) Z[r * d + c] = col(r, b, a);
        c++;
      }
    this.Z = Z;

    // X0u: node voltages per unit of each state input.
    const nu = this.nu;
    const X0u = new Float64Array(n * nu);
    for (let r = 0; r < n; r++) {
      let j = 0;
      for (const cp of this.caps) X0u[r * nu + j++] = col(r, cp.a, cp.b);
      for (const cg of this.coils) for (let i = 0; i < cg.a.length; i++) X0u[r * nu + j++] = col(r, cg.b[i], cg.a[i]);
      for (const sp of this.supplies) X0u[r * nu + j++] = col(r, sp.node, -1);
      X0u[r * nu + j] = col(r, this.inNode, this.inRef) / 1000;
    }

    // Rows that are differences of two nodes: tube ports, and the state outputs.
    const diffRows = (pairs: [number, number][], src: Float64Array, w: number) => {
      const out = new Float64Array(pairs.length * w);
      pairs.forEach(([a, b], q) => {
        for (let j = 0; j < w; j++) out[q * w + j] = (a >= 0 ? src[a * w + j] : 0) - (b >= 0 ? src[b * w + j] : 0);
      });
      return out;
    };
    const ports: [number, number][] = [];
    for (let q = 0; q < this.m; q++) ports.push([this.portA[q], this.portB[q]]);
    const outs: [number, number][] = [
      ...this.caps.map((cp) => [cp.a, cp.b] as [number, number]),
      ...this.coils.flatMap((cg) => cg.a.map((a, i) => [a, cg.b[i]] as [number, number])),
      [this.outP, this.outM],
      ...this.supplies.map((sp) => [sp.node, -1] as [number, number]),
    ];
    this.K = diffRows(ports, Z, d);
    this.Pu = diffRows(ports, X0u, nu);
    this.Yu = diffRows(outs, X0u, nu);
    this.Yi = diffRows(outs, Z, d);
    if (this.wasm) this.loadWasmStep();
  }

  /* ---------- WebAssembly ---------- */

  private wasm: { w: SolverWasm; handle: number; buf: number; bufLen: number } | null = null;

  /**
   * Hands the per-sample loop to the WebAssembly build of this solver (Rust,
   * wasm/ampsolver), which runs the same method several times faster. Call before
   * the first setStep or settle; the circuit's state then lives there.
   */
  useWasm(w: SolverWasm) {
    const cfg = this.wasmConfig();
    const p = w.alloc(cfg.length);
    w.f64(p, cfg.length).set(cfg);
    const handle = w.init(p, cfg.length);
    w.dealloc(p, cfg.length);
    const bufLen = Math.max(4096, 2 + this.m * this.d + this.m * this.nu + this.ny * this.nu + this.ny * this.d, w.state_len(handle));
    this.wasm = { w, handle, buf: w.alloc(bufLen), bufLen };
    if (this.h) this.loadWasmStep();
  }

  /** The circuit packed for the WebAssembly `init`. */
  private wasmConfig(): Float64Array {
    const cfg: number[] = [this.d, this.m, this.nu, this.ny, this.caps.length, this.coils.length, this.devs.length, this.supplies.length];
    for (const c of this.caps) cfg.push(c.c);
    for (const cg of this.coils) cfg.push(cg.a.length, ...cg.gamma);
    let q0 = 0;
    let o0 = 0;
    for (const dv of this.devs) {
      const [kind, ...k] = dv.consts;
      cfg.push(kind, q0, o0, ...k);
      q0 += dv.ports.length;
      o0 += dv.outs.length;
    }
    cfg.push(...this.rowQ0, ...this.rowQ1, ...this.supplies.map((s) => s.volts / s.r));
    return Float64Array.from(cfg);
  }

  /** The time step's matrices packed for the WebAssembly `load_step`. */
  private wasmStep(): Float64Array {
    const parts = [this.K, this.Pu, this.Yu, this.Yi];
    const v = new Float64Array(2 + parts.reduce((s, a) => s + a.length, 0));
    v[0] = this.h;
    v[1] = this.method === "trap" ? 1 : 0;
    let at = 2;
    for (const a of parts) {
      v.set(a, at);
      at += a.length;
    }
    return v;
  }

  private loadWasmStep() {
    const { w, handle, buf } = this.wasm!;
    const v = this.wasmStep();
    w.f64(buf, v.length).set(v);
    w.load_step(handle, buf);
  }

  /** Everything another WebAssembly instance needs to carry on from this moment. */
  snapshot(): { cfg: Float64Array; step: Float64Array; state: Float64Array } {
    if (!this.wasm) throw new Error("Snapshots need the WebAssembly solver.");
    const { w, handle, buf } = this.wasm;
    w.save_state(handle, buf);
    return { cfg: this.wasmConfig(), step: this.wasmStep(), state: w.f64(buf, w.state_len(handle)).slice() };
  }

  /** Frees the WebAssembly side, if any. */
  dispose() {
    if (!this.wasm) return;
    const { w, handle, buf, bufLen } = this.wasm;
    w.dealloc(buf, bufLen);
    w.free_solver(handle);
    this.wasm = null;
  }

  /** Steps through a block of input samples, writing the speaker voltage for each. */
  process(input: Float64Array, output: Float64Array) {
    if (!this.wasm) {
      for (let i = 0; i < input.length; i++) output[i] = this.step(input[i]);
      return;
    }
    const { w, handle, buf, bufLen } = this.wasm;
    const half = bufLen >> 1;
    for (let o = 0; o < input.length; o += half) {
      const n = Math.min(half, input.length - o);
      w.f64(buf, n).set(input.subarray(o, o + n));
      w.process(handle, buf, buf + half * 8, n);
      output.set(w.f64(buf + half * 8, n), o);
    }
  }

  /** Iterations, factorisations and unconverged steps so far. */
  counters(): [number, number, number] {
    if (!this.wasm) return [this.iterations, this.factorizations, this.unconverged];
    const { w, handle } = this.wasm;
    return [w.counter(handle, 0), w.counter(handle, 1), w.counter(handle, 2)];
  }

  /** Capacitor and inductor voltages, output and supply nodes after the last step. */
  private outputs(): Float64Array {
    if (!this.wasm) return this.y;
    return this.wasm.w.f64(this.wasm.w.y_ptr(this.wasm.handle), this.ny);
  }

  setSupply(i: number, volts: number) {
    this.supplies[i].volts = volts;
    if (this.wasm) this.wasm.w.set_supply(this.wasm.handle, i, volts / this.supplies[i].r);
  }

  supplyNodeVolts(i: number) {
    return this.outputs()[this.caps.length + this.nl + 1 + i];
  }

  /** Every node's voltage now, by node name (for diagnostics). */
  nodeVolts(): Map<string, number> {
    const { n, d, Z, cur } = this;
    // Rebuild b from the state inputs and solve: x = G⁻¹·b + Z·i.
    const b = new Float64Array(n);
    let j = 0;
    const u = this.u;
    for (const cp of this.caps) {
      const h = u[j++];
      if (cp.a >= 0) b[cp.a] += h;
      if (cp.b >= 0) b[cp.b] -= h;
    }
    for (const cg of this.coils)
      for (let i = 0; i < cg.a.length; i++) {
        const h = u[j++];
        if (cg.b[i] >= 0) b[cg.b[i]] += h;
        if (cg.a[i] >= 0) b[cg.a[i]] -= h;
      }
    for (const sp of this.supplies) b[sp.node] += u[j++];
    if (this.inNode >= 0) b[this.inNode] += u[j] / 1000;
    if (this.inRef >= 0) b[this.inRef] -= u[j] / 1000;
    const out = new Map<string, number>();
    for (const [name, r] of this.idx) {
      let s = 0;
      for (let c = 0; c < n; c++) s += this.Ginv[r * n + c] * b[c];
      for (let k = 0; k < d; k++) s += Z[r * d + k] * cur[k];
      out.set(name, s);
    }
    return out;
  }

  /** Evaluates every tube at the current port voltages (and their Jacobian rows if `withJac`). */
  private evalDevices(withJac: boolean) {
    const { J, m } = this;
    let qo = 0;
    let jo = 0;
    for (let di = 0; di < this.devs.length; di++) {
      const dv = this.devs[di];
      const np = dv.ports.length;
      const no = dv.outs.length;
      const jac = withJac ? this.jViews[di] : null;
      dv.eval(this.vViews[di], this.fViews[di], jac);
      if (jac) for (let r = 0; r < no; r++) for (let a = 0; a < np; a++) J[(jo + r) * m + qo + a] = jac[r * np + a];
      qo += np;
      jo += no;
    }
  }

  /**
   * Newton with every tube voltage limited separately, as SPICE does: the tubes are
   * linearised at `vPort`, the whole circuit solved, and each voltage then moves
   * towards its answer by at most 20V (less if it keeps bouncing). One stage's big
   * swing doesn't hold the others back. Returns the iterations used in all.
   */
  private solveLimited(it: number): number {
    const { d, m, p, K, cur, vPort, fOut, J, A, F, piv, rowQ0, rowQ1 } = this;
    let lim = 20;
    let consistent = false;
    const start = it;
    const target = (q: number) => {
      let s = p[q];
      for (let c = 0; c < d; c++) s += K[q * d + c] * cur[c];
      return s;
    };
    while (it < 60) {
      this.evalDevices(true);
      if (consistent) {
        let err = 0;
        for (let r = 0; r < d; r++) err = Math.max(err, Math.abs(fOut[r] - cur[r]) / (1e-9 + 1e-5 * Math.abs(cur[r])));
        if (err < 1) break;
      }
      // (I − J·K)·i = f(v) + J·(p − v)
      for (let r = 0; r < d; r++) {
        let s = fOut[r];
        for (let q = rowQ0[r]; q < rowQ1[r]; q++) s += J[r * m + q] * (p[q] - vPort[q]);
        F[r] = s;
        for (let c = 0; c < d; c++) {
          let a = r === c ? 1 : 0;
          for (let q = rowQ0[r]; q < rowQ1[r]; q++) a -= J[r * m + q] * K[q * d + c];
          A[r * d + c] = a;
        }
      }
      luFactor(A, piv, d);
      this.factorizations++;
      luSolve(A, piv, F, d);
      cur.set(F);
      consistent = true;
      for (let q = 0; q < m; q++) {
        const dv = target(q) - vPort[q];
        if (Math.abs(dv) > lim) {
          vPort[q] += lim * Math.sign(dv);
          consistent = false;
        } else vPort[q] += dv;
      }
      it++;
      if ((it - start) % 12 === 0) lim *= 0.5;
    }
    this.haveLU = false;
    // Out of iterations: at least make the voltages agree with the currents.
    if (!consistent) for (let q = 0; q < m; q++) vPort[q] = target(q);
    return it;
  }

  /** Advances one time step with `vin` volts at the input jack; returns the speaker voltage. */
  step(vin: number): number {
    if (this.wasm) return this.wasm.w.step(this.wasm.handle, vin);
    const { d, m, nu, ny, u, p, Pu, Yu, Yi, K, cur, vPort, fOut, J, A, F, piv, rowQ0, rowQ1 } = this;
    const trap = this.method === "trap";
    const h = this.h;
    let j = 0;
    for (const c of this.caps) {
      const g = ((trap ? 2 : 1) * c.c) / h;
      u[j++] = trap ? g * c.v + c.i : g * c.v;
    }
    for (const cg of this.coils) {
      const k = cg.a.length;
      for (let i = 0; i < k; i++) {
        let hist = cg.i[i];
        if (trap) for (let l = 0; l < k; l++) hist += (h / 2) * cg.gamma[i * k + l] * cg.v[l];
        u[j++] = hist;
      }
    }
    for (const s of this.supplies) u[j++] = s.volts / s.r;
    u[j] = vin;

    for (let q = 0; q < m; q++) {
      let s = 0;
      const o = q * nu;
      for (let c = 0; c < nu; c++) s += Pu[o + c] * u[c];
      p[q] = s;
    }

    // Newton's method on the tube currents. The factored Jacobian carries over from
    // sample to sample (they're close together) and is refreshed when convergence slows.
    let it = 0;
    let useOld = this.haveLU;
    let lastErr = Infinity;
    let limited = false;
    for (let q = 0; q < m; q++) {
      let s = p[q];
      const o = q * d;
      for (let c = 0; c < d; c++) s += K[o + c] * cur[c];
      vPort[q] = s;
    }
    const dv = this.dv;
    for (; it < 60; it++) {
      this.evalDevices(!useOld);
      let err = 0;
      for (let r = 0; r < d; r++) {
        F[r] = fOut[r] - cur[r];
        err = Math.max(err, Math.abs(F[r]) / (1e-9 + 1e-5 * Math.abs(cur[r])));
      }
      if (err < 1) break;
      if (useOld && it > 0 && (err > 0.5 * lastErr || it >= 10)) {
        // Converging too slowly on the old Jacobian: take a fresh one here.
        this.evalDevices(true);
        useOld = false;
      }
      // The straight Newton steps are getting nowhere (a hard-driven, high-gain
      // circuit): finish this sample with each tube voltage limited on its own.
      if (limited || it >= 12) {
        it = this.solveLimited(it);
        break;
      }
      if (!useOld) {
        // A = I − J·K
        for (let r = 0; r < d; r++)
          for (let c = 0; c < d; c++) {
            let s = r === c ? 1 : 0;
            for (let q = rowQ0[r]; q < rowQ1[r]; q++) s -= J[r * m + q] * K[q * d + c];
            A[r * d + c] = s;
          }
        luFactor(A, piv, d);
        this.factorizations++;
        this.haveLU = true;
        useOld = true;
      }
      lastErr = err;
      luSolve(A, piv, F, d);
      // Keep any tube voltage from moving more than 20V in one iteration.
      let scale = 1;
      for (let q = 0; q < m; q++) {
        let s = 0;
        const o = q * d;
        for (let c = 0; c < d; c++) s += K[o + c] * F[c];
        dv[q] = s;
        if (Math.abs(s) > 20) scale = Math.min(scale, 20 / Math.abs(s));
      }
      limited = scale < 1;
      for (let c = 0; c < d; c++) cur[c] += scale * F[c];
      for (let q = 0; q < m; q++) vPort[q] += scale * dv[q];
    }
    this.iterations += it;
    if (it >= 60) this.unconverged++;

    // State outputs: y = Yu·u + Yi·i
    const y = this.y;
    for (let r = 0; r < ny; r++) {
      let s = 0;
      const ou = r * nu;
      for (let c = 0; c < nu; c++) s += Yu[ou + c] * u[c];
      const oi = r * d;
      for (let c = 0; c < d; c++) s += Yi[oi + c] * cur[c];
      y[r] = s;
    }
    j = 0;
    for (const c of this.caps) {
      const v = y[j++];
      const g = ((trap ? 2 : 1) * c.c) / h;
      c.i = trap ? g * (v - c.v) - c.i : g * (v - c.v);
      c.v = v;
    }
    for (const cg of this.coils) {
      const k = cg.a.length;
      const vn = cg.vn;
      for (let i = 0; i < k; i++) vn[i] = y[j++];
      for (let i = 0; i < k; i++) {
        let s = 0;
        for (let l = 0; l < k; l++) s += cg.gamma[i * k + l] * (trap ? (h / 2) * (vn[l] + cg.v[l]) : h * vn[l]);
        cg.i[i] += s;
      }
      cg.vn = cg.v;
      cg.v = vn;
    }
    return y[j];
  }

  /**
   * Finds the idle operating point: big backward-Euler steps with no input until
   * nothing moves. Returns false if it didn't settle.
   */
  settle(seconds = 4): boolean {
    const keep: [number, Method] = [this.h, this.method];
    this.setStep(1e-3, "be");
    const prev = new Float64Array(this.ny);
    let settled = false;
    for (let t = 0; t < seconds * 1000; t++) {
      prev.set(this.outputs());
      this.step(0);
      let mx = 0;
      const y = this.outputs();
      for (let i = 0; i < this.ny; i++) mx = Math.max(mx, Math.abs(y[i] - prev[i]));
      if (t > 200 && mx < 1e-5) {
        settled = true;
        break;
      }
    }
    // At rest capacitors carry no current and inductors see no voltage.
    for (const c of this.caps) c.i = 0;
    for (const cg of this.coils) cg.v.fill(0);
    if (this.wasm) this.wasm.w.rest(this.wasm.handle);
    if (keep[0]) this.setStep(keep[0], keep[1]);
    return settled;
  }
}
