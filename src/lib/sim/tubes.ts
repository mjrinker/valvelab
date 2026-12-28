/**
 * Vacuum tube models for the circuit simulator: Norman Koren's equations, written
 * as SPICE behavioural sources. Each model is pinned to one published operating
 * point (plate voltage, grid voltage, plate current) so the gain constant matches
 * that tube's datasheet. These are approximations, good for hearing how a circuit
 * behaves, not for matching a particular tube.
 */

export interface TriodeModel {
  type: "triode";
  mu: number;
  ex: number;
  kp: number;
  kvb: number;
  /** Datasheet point used to fit the gain constant: Va, Vg, Ia (A) */
  at: [number, number, number];
  cgp: number;
  cgk: number;
}

export interface PentodeModel {
  type: "pentode";
  mu: number;
  ex: number;
  kp: number;
  kvb: number;
  /** Datasheet point: Vg2, Vg1, Ia, Ig2 (A) */
  at: [number, number, number, number];
}

export type Model = TriodeModel | PentodeModel;

const T = (mu: number, ex: number, kp: number, kvb: number, at: [number, number, number], cgp: number, cgk: number): TriodeModel => ({ type: "triode", mu, ex, kp, kvb, at, cgp, cgk });
const P = (mu: number, ex: number, kp: number, kvb: number, at: [number, number, number, number]): PentodeModel => ({
  type: "pentode",
  mu,
  ex,
  kp,
  kvb,
  at,
});

// Triodes: fitted to published plate current, transconductance and plate resistance together
// (at 100V and 250V where both are given). `mu` is a fitting constant, a little above the
// tube's actual gain.
const AX7 = T(133.8, 1.01, 472, 7994, [250, -2, 1.22e-3], 1.7e-12, 1.6e-12);
const T5751 = T(76.4, 1.3, 454, 8445, [100, -1, 0.8e-3], 1.4e-12, 1.4e-12);
const AT7 = T(60, 1.35, 300, 300, [250, -2, 10e-3], 1.5e-12, 2.2e-12);
const AU7 = T(20, 1.3, 84, 300, [250, -8.5, 10.5e-3], 1.5e-12, 1.6e-12);
const AY7 = T(44, 1.35, 300, 300, [250, -4, 3e-3], 1.3e-12, 1.3e-12);
const SL7 = T(87, 1.25, 268, 7288, [250, -2, 2.3e-3], 2.8e-12, 3e-12);
const SN7 = T(22.3, 1.333, 116.5, 1673, [250, -8, 9e-3], 4e-12, 2.4e-12);
const N7 = T(47.6, 1.308, 151.6, 5126, [250, -5, 3e-3], 3e-12, 3e-12); // one of its two triodes
const AT6 = T(81, 1.275, 368, 6792, [250, -3, 1e-3], 2.1e-12, 2.3e-12);

const V6 = P(9.8, 1.31, 41, 12, [250, -12.5, 45e-3, 4.5e-3]);
const L6 = P(8.7, 1.35, 48, 12, [250, -14, 72e-3, 5e-3]);
const EL34 = P(11, 1.35, 60, 24, [250, -12.2, 100e-3, 15e-3]);
const EL84 = P(19, 1.35, 150, 20, [250, -7.3, 48e-3, 5.5e-3]);
const KT88 = P(7.9, 1.35, 60, 24, [250, -14, 140e-3, 12e-3]);
// Its three class A points and the push-pull idle current (285V, -25.5V) all come out right.
const K6 = P(6.6, 1.42, 40, 12, [250, -18, 32e-3, 5.5e-3]);
const F6 = P(7, 1.35, 40, 12, [250, -16.5, 34e-3, 6.5e-3]);
// Small-signal pentodes
const SJ7 = P(19, 1.35, 106.6, 10, [100, -3, 3e-3, 0.8e-3]);
const EF86 = P(38, 1.35, 169, 10, [140, -2.2, 3e-3, 0.6e-3]);
const AU6 = P(38.6, 1.388, 598, 10, [150, -1, 10.6e-3, 4.3e-3]);

/** Tube type families: the first pattern that matches the part's value wins. */
const FAMILIES: [RegExp, Model, string][] = [
  [/5751/i, T5751, "5751"],
  [/12AX7|7025|ECC83|7729|12AD7|6AV6|6SF5/i, AX7, "12AX7"],
  [/12AT7|ECC81|6201/i, AT7, "12AT7"],
  [/12AU7|ECC82|5814|6189|6C4/i, AU7, "12AU7"],
  [/12AY7|6072/i, AY7, "12AY7"],
  [/6SL7|6SC7/i, SL7, "6SL7"],
  [/6SN7|6J5|6C5|6F8/i, SN7, "6SN7"],
  [/6N7|6C8/i, N7, "6N7"],
  [/6AT6|6AQ6/i, AT6, "6AT6"],
  [/6V6|6AQ5|5V6|7408/i, V6, "6V6"],
  [/6L6|5881|7581|KT66|6BG6|1614/i, L6, "6L6"],
  [/EL34|6CA7/i, EL34, "EL34"],
  [/EL84|6BQ5|7189/i, EL84, "EL84"],
  [/6550|KT88|KT90/i, KT88, "6550"],
  [/6K6/i, K6, "6K6"],
  [/6F6|42\b/i, F6, "6F6"],
  [/6SJ7/i, SJ7, "6SJ7"],
  [/EF86|6267/i, EF86, "EF86"],
  [/6AU6|6SH7/i, AU6, "6AU6"],
];

export function tubeModel(kind: "triode" | "pentode", value: string | undefined): { model: Model; name: string; known: boolean } {
  for (const [re, model, name] of FAMILIES) if (value && re.test(value) && model.type === kind) return { model, name, known: true };
  return kind === "triode" ? { model: AX7, name: "12AX7", known: false } : { model: V6, name: "6V6", known: false };
}

/** softplus(x) = ln(1+e^x), written so it can't overflow. */
const spiceSoftplus = (x: string) => `max(${x},ln(1+exp(min(${x},30))))`;
export const softplus = (x: number) => (x > 30 ? x : Math.log1p(Math.exp(x)));

function fitTriode(m: TriodeModel): number {
  const [va, vg, ia] = m.at;
  const e1 = (va / m.kp) * softplus(m.kp * (1 / m.mu + vg / Math.sqrt(m.kvb + va * va)));
  return Math.pow(e1, m.ex) / ia;
}

function fitPentode(m: PentodeModel): [number, number] {
  const [vg2, vg1, ia, ig2] = m.at;
  const e1 = (vg2 / m.kp) * softplus(m.kp * (1 / m.mu + vg1 / vg2));
  // Ia is quoted at Va = Vg2, so include the knee term at that point.
  const kg1 = (Math.pow(e1, m.ex) * Math.atan(vg2 / m.kvb)) / ia;
  const kg2 = Math.pow(Math.max(vg2 / m.mu + vg1, 1e-3), m.ex) / ig2;
  return [kg1, kg2];
}

/**
 * Grid current once the grid nears the cathode voltage: a smooth knee into roughly
 * `rg` ohms. Small tubes conduct through about 1.5K, power tubes about 500 ohms.
 */
const GRID_K = 6;
const spiceGrid = (rg: number) => `${spiceSoftplus(`${GRID_K}*(V(G,K)+0.3)`)}/${GRID_K * rg}`;

/**
 * softplus and its slope (the logistic sigmoid) from a lookup table: cubic Hermite
 * interpolation between points 1/16 apart, so value and slope stay consistent for
 * Newton's method. Much cheaper than exp and log on every evaluation.
 */
const SP_MIN = -40;
const SP_MAX = 40;
const SP_STEP = 1 / 16;
const SP_N = Math.round((SP_MAX - SP_MIN) / SP_STEP) + 1;
const SP_V = new Float64Array(SP_N);
const SP_D = new Float64Array(SP_N);
for (let i = 0; i < SP_N; i++) {
  const x = SP_MIN + i * SP_STEP;
  SP_V[i] = softplus(x);
  SP_D[i] = 1 / (1 + Math.exp(-x));
}
/** Writes softplus(x) to SP[0] and its slope to SP[1]. */
const SP = new Float64Array(2);
function softplusTable(x: number) {
  if (x <= SP_MIN) {
    const e = Math.exp(x);
    SP[0] = e;
    SP[1] = e;
    return;
  }
  if (x >= SP_MAX) {
    SP[0] = x;
    SP[1] = 1;
    return;
  }
  const t = (x - SP_MIN) / SP_STEP;
  const i = Math.min(SP_N - 2, Math.floor(t));
  const f = t - i;
  const v0 = SP_V[i];
  const v1 = SP_V[i + 1];
  const m0 = SP_D[i] * SP_STEP;
  const m1 = SP_D[i + 1] * SP_STEP;
  const f2 = f * f;
  const f3 = f2 * f;
  SP[0] = (2 * f3 - 3 * f2 + 1) * v0 + (f3 - 2 * f2 + f) * m0 + (-2 * f3 + 3 * f2) * v1 + (f3 - f2) * m1;
  SP[1] = ((6 * f2 - 6 * f) * v0 + (3 * f2 - 4 * f + 1) * m0 + (-6 * f2 + 6 * f) * v1 + (3 * f2 - 2 * f) * m1) / SP_STEP;
}

/**
 * A tube as the solver sees it: from its port voltages, the currents it draws and
 * (when `jac` is given) their derivatives, row-major, one row per current.
 */
export type TubeEval = (v: Float64Array, out: Float64Array, jac: Float64Array | null) => void;

/** Triode. Ports: [Vgk, Vpk]. Currents: [plate, grid]. */
/** The fitted constants the WebAssembly solver needs: [kg1, kg2, 1/mu, ex, kp, kvb]. */
export function tubeConstants(m: Model): number[] {
  if (m.type === "triode") return [fitTriode(m), 0, 1 / m.mu, m.ex, m.kp, m.kvb];
  const [kg1, kg2] = fitPentode(m);
  return [kg1, kg2, 1 / m.mu, m.ex, m.kp, m.kvb];
}

export function triode(m: TriodeModel): TubeEval {
  const kg1 = fitTriode(m);
  const inv = 1 / m.mu;
  const { kp, kvb, ex } = m;
  const rg = 1500;
  return (v, out, jac) => {
    const vgk = v[0];
    const vpk = v[1];
    let ip = 0;
    let dg = 0;
    let dp = 0;
    if (vpk > 0) {
      const S = Math.sqrt(kvb + vpk * vpk);
      softplusTable(kp * (inv + vgk / S));
      const sp = SP[0];
      const sg = SP[1];
      const e1 = (vpk / kp) * sp;
      if (e1 > 0) {
        ip = Math.pow(e1, ex) / kg1;
        if (jac) {
          const dI = (ex * ip) / e1;
          dg = (dI * vpk * sg) / S;
          dp = dI * (sp / kp - (sg * vgk * vpk * vpk) / (S * S * S));
        }
      }
    }
    softplusTable(GRID_K * (vgk + 0.3));
    out[0] = ip;
    out[1] = SP[0] / GRID_K / rg;
    if (jac) {
      jac[0] = dg;
      jac[1] = dp;
      jac[2] = SP[1] / rg;
      jac[3] = 0;
    }
  };
}

/** Pentode. Ports: [Vg1k, Vg2k, Vpk]. Currents: [plate, screen, grid]. */
export function pentode(m: PentodeModel): TubeEval {
  const [kg1, kg2] = fitPentode(m);
  const inv = 1 / m.mu;
  const { kp, kvb, ex } = m;
  const rg = 500;
  return (v, out, jac) => {
    const vgk = v[0];
    const vsk = v[1];
    const vpk = v[2];
    let ip = 0;
    let dIg = 0;
    let dIs = 0;
    let dIp = 0;
    if (vsk > 0 && vpk > 0) {
      const S = vsk > 1 ? vsk : 1;
      softplusTable(kp * (inv + vgk / S));
      const sp = SP[0];
      const sg = SP[1];
      const e1 = (vsk / kp) * sp;
      if (e1 > 0) {
        const at = Math.atan(vpk / kvb);
        const pe = Math.pow(e1, ex) / kg1;
        ip = pe * at;
        if (jac) {
          const dE = (ex * ip) / e1;
          dIg = (dE * vsk * sg) / S;
          dIs = dE * (sp / kp - (vsk > 1 ? (sg * vgk * vsk) / (S * S) : 0));
          const r = vpk / kvb;
          dIp = (pe / kvb) / (1 + r * r);
        }
      }
    }
    const s = vsk * inv + vgk;
    const is = s > 0 ? Math.pow(s, ex) / kg2 : 0;
    softplusTable(GRID_K * (vgk + 0.3));
    out[0] = ip;
    out[1] = is;
    out[2] = SP[0] / GRID_K / rg;
    if (jac) {
      jac[0] = dIg;
      jac[1] = dIs;
      jac[2] = dIp;
      const ds = s > 0 ? (ex * is) / s : 0;
      jac[3] = ds;
      jac[4] = ds * inv;
      jac[5] = 0;
      jac[6] = SP[1] / rg;
      jac[7] = 0;
      jac[8] = 0;
    }
  };
}

const g = (n: number) => Number(n.toPrecision(5));

/** The same models as SPICE subcircuits, for the netlist export. */
export function tubeSubckt(name: string, m: Model): string {
  if (m.type === "triode") {
    const kg1 = fitTriode(m);
    const vpk = "V(P,K)";
    const e1 = `(${vpk}/${m.kp})*${spiceSoftplus(`${m.kp}*(${g(1 / m.mu)}+V(G,K)/sqrt(${m.kvb}+${vpk}*${vpk}))`)}`;
    return [`.subckt T_${name} P G K`, `Bp P K I = (uramp(${e1})**${m.ex})/${g(kg1)}`, `Bg G K I = ${spiceGrid(1500)}`, `.ends`].join("\n");
  }
  const [kg1, kg2] = fitPentode(m);
  const e1 = `(V(S,K)/${m.kp})*${spiceSoftplus(`${m.kp}*(${g(1 / m.mu)}+V(G,K)/max(V(S,K),1))`)}`;
  return [
    `.subckt P_${name} P G S K`,
    `Bp P K I = (uramp(${e1})**${m.ex})/${g(kg1)}*atan(uramp(V(P,K))/${m.kvb})`,
    `Bs S K I = (uramp(V(S,K)/${m.mu}+V(G,K))**${m.ex})/${g(kg2)}`,
    `Bg G K I = ${spiceGrid(500)}`,
    `.ends`,
  ].join("\n");
}

/** Default primary impedance (plate to plate for push-pull) for an output stage. */
export function defaultPrimaryImpedance(tube: string, pushPull: boolean, perSide: number): number {
  const pp: Record<string, number> = { "6V6": 8000, "6L6": 4000, EL34: 3400, EL84: 8000, "6550": 3000, "6F6": 10000, "6K6": 12000 };
  const se: Record<string, number> = { "6V6": 5000, "6L6": 2500, EL34: 2000, EL84: 5000, "6550": 1500, "6F6": 7000, "6K6": 7600 };
  const base = (pushPull ? pp : se)[tube] ?? (pushPull ? 6600 : 5000);
  return base / Math.max(1, perSide);
}
