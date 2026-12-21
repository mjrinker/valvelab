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
 */
import type { Element, SimCircuit } from "./netlist";
import { pentode, triode } from "./tubes";

type Method = "trap" | "be";

interface Device {
  /** Port voltages: pairs of node indices (-1 = ground) */
  ports: [number, number][];
  /** Output currents, each flowing from node a to node b through the device */
  outs: [number, number][];
  eval: (v: Float64Array, out: Float64Array) => void;
}

const VT = 0.02585 * 1.75;
function diode(v: Float64Array, out: Float64Array) {
  const x = v[0];
  // Exponential up to 0.9V, then straight on, so Newton can't overflow.
  const lim = 0.9;
  out[0] = x < lim ? 2.5e-9 * (Math.exp(x / VT) - 1) : 2.5e-9 * Math.exp(lim / VT) * (1 + (x - lim) / VT);
}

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

/** Solves the small dense system A·x = b in place (b becomes x). */
function solveSmall(A: Float64Array, b: Float64Array, n: number) {
  for (let c = 0; c < n; c++) {
    let piv = c;
    let best = Math.abs(A[c * n + c]);
    for (let r = c + 1; r < n; r++) {
      const v = Math.abs(A[r * n + c]);
      if (v > best) {
        best = v;
        piv = r;
      }
    }
    if (piv !== c) {
      for (let k = c; k < n; k++) {
        const t = A[c * n + k];
        A[c * n + k] = A[piv * n + k];
        A[piv * n + k] = t;
      }
      const t = b[c];
      b[c] = b[piv];
      b[piv] = t;
    }
    const d = A[c * n + c] || 1e-30;
    for (let r = c + 1; r < n; r++) {
      const f = A[r * n + c] / d;
      if (f === 0) continue;
      for (let k = c; k < n; k++) A[r * n + k] -= f * A[c * n + k];
      b[r] -= f * b[c];
    }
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
  private m = 0;
  private d = 0;
  private portA!: Int32Array;
  private portB!: Int32Array;
  private Ginv!: Float64Array;
  private Z!: Float64Array;
  private K!: Float64Array;
  private h = 0;
  private method: Method = "trap";
  /** Device currents (the Newton unknowns), kept between samples as the next guess */
  private cur: Float64Array;
  x: Float64Array;
  private b: Float64Array;
  private x0: Float64Array;
  private p: Float64Array;
  private vPort: Float64Array;
  private fOut: Float64Array;
  private J: Float64Array;
  private A: Float64Array;
  private F: Float64Array;
  private tmp = new Float64Array(4);
  private prevCur: Float64Array;
  private rowQ0: Int32Array;
  private rowQ1: Int32Array;
  private vViews: Float64Array[] = [];
  private fViews: Float64Array[] = [];
  /** Newton iterations used, for diagnostics */
  iterations = 0;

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
    this.portA = new Int32Array(this.m);
    this.portB = new Int32Array(this.m);
    let q = 0;
    for (const dv of this.devs)
      for (const [a, b] of dv.ports) {
        this.portA[q] = a;
        this.portB[q++] = b;
      }
    this.cur = new Float64Array(this.d);
    this.prevCur = new Float64Array(this.d);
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
    this.x = new Float64Array(this.n);
    this.b = new Float64Array(this.n);
    this.x0 = new Float64Array(this.n);
    this.p = new Float64Array(this.m);
    this.vPort = new Float64Array(this.m);
    this.fOut = new Float64Array(this.d);
    let vq = 0;
    let fo = 0;
    for (const dv of this.devs) {
      this.vViews.push(this.vPort.subarray(vq, (vq += dv.ports.length)));
      this.fViews.push(this.fOut.subarray(fo, (fo += dv.outs.length)));
    }
    this.J = new Float64Array(this.d * this.m);
    this.A = new Float64Array(this.d * this.d);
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
        this.devs.push({ ports: [[node(e.a), node(e.b)]], outs: [[node(e.a), node(e.b)]], eval: diode });
        break;
      case "triode": {
        const [P, G, K] = [node(e.p), node(e.g), node(e.k)];
        const f = triode(e.model as never);
        this.devs.push({ ports: [[G, K], [P, K]], outs: [[P, K], [G, K]], eval: (v, out) => f(v[0], v[1], out) });
        break;
      }
      case "pentode": {
        const [P, G, S, K] = [node(e.p), node(e.g), node(e.s), node(e.k)];
        const f = pentode(e.model as never);
        this.devs.push({ ports: [[G, K], [S, K], [P, K]], outs: [[P, K], [S, K], [G, K]], eval: (v, out) => f(v[0], v[1], v[2], out) });
        break;
      }
    }
  }

  /** Builds and inverts the linear system for a time step and integration method. */
  setStep(h: number, method: Method) {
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
    this.Ginv = invert(G, n);
    // Z = G⁻¹·N: node voltage per unit of each device current.
    const d = this.d;
    const Z = new Float64Array(n * d);
    let col = 0;
    for (const dv of this.devs)
      for (const [a, b] of dv.outs) {
        // Current leaves node a and enters node b.
        for (let r = 0; r < n; r++) Z[r * d + col] = (b >= 0 ? this.Ginv[r * n + b] : 0) - (a >= 0 ? this.Ginv[r * n + a] : 0);
        col++;
      }
    this.Z = Z;
    const m = this.m;
    const K = new Float64Array(m * d);
    for (let q = 0; q < m; q++)
      for (let j = 0; j < d; j++) K[q * d + j] = (this.portA[q] >= 0 ? Z[this.portA[q] * d + j] : 0) - (this.portB[q] >= 0 ? Z[this.portB[q] * d + j] : 0);
    this.K = K;
  }

  setSupply(i: number, volts: number) {
    this.supplies[i].volts = volts;
  }

  supplyNodeVolts(i: number) {
    return this.x[this.supplies[i].node];
  }

  /** Advances one time step with `vin` volts at the input jack; returns the speaker voltage. */
  step(vin: number): number {
    const { n, d, m, b, x0, p, Ginv, Z, K, cur, vPort, fOut, J, A, F } = this;
    b.fill(0);
    for (const s of this.supplies) b[s.node] += s.volts / s.r;
    if (this.inNode >= 0) b[this.inNode] += vin / 1000;
    if (this.inRef >= 0) b[this.inRef] -= vin / 1000;
    const trap = this.method === "trap";
    for (const c of this.caps) {
      const g = ((trap ? 2 : 1) * c.c) / this.h;
      const hist = trap ? g * c.v + c.i : g * c.v;
      if (c.a >= 0) b[c.a] += hist;
      if (c.b >= 0) b[c.b] -= hist;
    }
    for (const cg of this.coils) {
      const k = cg.a.length;
      for (let i = 0; i < k; i++) {
        let hist = cg.i[i];
        if (trap) for (let j = 0; j < k; j++) hist += (this.h / 2) * cg.gamma[i * k + j] * cg.v[j];
        if (cg.a[i] >= 0) b[cg.a[i]] -= hist;
        if (cg.b[i] >= 0) b[cg.b[i]] += hist;
      }
    }
    // x0 = G⁻¹·b
    for (let r = 0; r < n; r++) {
      let s = 0;
      const o = r * n;
      for (let c = 0; c < n; c++) s += Ginv[o + c] * b[c];
      x0[r] = s;
    }
    for (let q = 0; q < m; q++) p[q] = (this.portA[q] >= 0 ? x0[this.portA[q]] : 0) - (this.portB[q] >= 0 ? x0[this.portB[q]] : 0);

    // Newton's method on the device currents, starting from a straight-line guess.
    const prev = this.prevCur;
    for (let j = 0; j < d; j++) {
      const c = cur[j];
      cur[j] = c;
      prev[j] = c;
    }
    const rowQ0 = this.rowQ0;
    const rowQ1 = this.rowQ1;
    let it = 0;
    for (; it < 50; it++) {
      for (let q = 0; q < m; q++) {
        let s = p[q];
        const o = q * d;
        for (let j = 0; j < d; j++) s += K[o + j] * cur[j];
        vPort[q] = s;
      }
      let qo = 0;
      let jo = 0;
      for (let di = 0; di < this.devs.length; di++) {
        const dv = this.devs[di];
        const np = dv.ports.length;
        const no = dv.outs.length;
        const v = this.vViews[di];
        const f0 = this.fViews[di];
        dv.eval(v, f0);
        const tmp = this.tmp;
        for (let a = 0; a < np; a++) {
          const keep = v[a];
          const dlt = 1e-6 * Math.max(1, Math.abs(keep));
          v[a] = keep + dlt;
          dv.eval(v, tmp);
          v[a] = keep;
          for (let r = 0; r < no; r++) J[(jo + r) * m + qo + a] = (tmp[r] - f0[r]) / dlt;
        }
        qo += np;
        jo += no;
      }
      // A = I − J·K,  F = f(v) − i
      let err = 0;
      for (let r = 0; r < d; r++) {
        F[r] = fOut[r] - cur[r];
        err = Math.max(err, Math.abs(F[r]) / (1e-8 + 1e-4 * Math.abs(cur[r])));
        for (let c = 0; c < d; c++) {
          let s = r === c ? 1 : 0;
          for (let q = rowQ0[r]; q < rowQ1[r]; q++) s -= J[r * m + q] * K[q * d + c];
          A[r * d + c] = s;
        }
      }
      if (err < 1) break;
      solveSmall(A, F, d);
      // Keep any tube voltage from moving more than 20V in one iteration.
      let scale = 1;
      for (let q = 0; q < m; q++) {
        let dv = 0;
        for (let j = 0; j < d; j++) dv += K[q * d + j] * F[j];
        if (Math.abs(dv) > 20) scale = Math.min(scale, 20 / Math.abs(dv));
      }
      for (let j = 0; j < d; j++) cur[j] += scale * F[j];
    }
    this.iterations += it;

    // x = x0 + Z·i
    const x = this.x;
    for (let r = 0; r < n; r++) {
      let s = x0[r];
      const o = r * d;
      for (let j = 0; j < d; j++) s += Z[o + j] * cur[j];
      x[r] = s;
    }
    const V = (i: number) => (i >= 0 ? x[i] : 0);
    for (const c of this.caps) {
      const v = V(c.a) - V(c.b);
      const g = ((trap ? 2 : 1) * c.c) / this.h;
      c.i = trap ? g * (v - c.v) - c.i : g * (v - c.v);
      c.v = v;
    }
    for (const cg of this.coils) {
      const k = cg.a.length;
      const vn = cg.vn;
      for (let i = 0; i < k; i++) vn[i] = V(cg.a[i]) - V(cg.b[i]);
      for (let i = 0; i < k; i++) {
        let s = 0;
        for (let j = 0; j < k; j++) s += cg.gamma[i * k + j] * (trap ? (this.h / 2) * (vn[j] + cg.v[j]) : this.h * vn[j]);
        cg.i[i] += s;
      }
      cg.vn = cg.v;
      cg.v = vn;
    }
    return V(this.outP) - V(this.outM);
  }

  /**
   * Finds the idle operating point: big backward-Euler steps with no input until
   * nothing moves. Returns false if it didn't settle.
   */
  settle(seconds = 4): boolean {
    const keep: [number, Method] = [this.h, this.method];
    this.setStep(1e-3, "be");
    const prev = new Float64Array(this.n);
    let settled = false;
    for (let t = 0; t < seconds * 1000; t++) {
      prev.set(this.x);
      this.step(0);
      let mx = 0;
      for (let i = 0; i < this.n; i++) mx = Math.max(mx, Math.abs(this.x[i] - prev[i]));
      if (t > 200 && mx < 1e-5) {
        settled = true;
        break;
      }
    }
    // At rest capacitors carry no current and inductors see no voltage.
    for (const c of this.caps) c.i = 0;
    for (const cg of this.coils) cg.v.fill(0);
    if (keep[0]) this.setStep(keep[0], keep[1]);
    return settled;
  }
}
