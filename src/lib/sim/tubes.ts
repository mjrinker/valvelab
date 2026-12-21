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

const T = (mu: number, ex: number, kp: number, at: [number, number, number], cgp = 1.6e-12, cgk = 1.8e-12): TriodeModel => ({
  type: "triode",
  mu,
  ex,
  kp,
  kvb: 300,
  at,
  cgp,
  cgk,
});
const P = (mu: number, ex: number, kp: number, kvb: number, at: [number, number, number, number]): PentodeModel => ({
  type: "pentode",
  mu,
  ex,
  kp,
  kvb,
  at,
});

const AX7 = T(100, 1.4, 600, [250, -2, 1.2e-3], 1.7e-12, 1.6e-12);
const AT7 = T(60, 1.35, 300, [250, -2, 10e-3], 1.5e-12, 2.2e-12);
const AU7 = T(20, 1.3, 84, [250, -8.5, 10.5e-3], 1.5e-12, 1.6e-12);
const AY7 = T(44, 1.35, 300, [250, -4, 3e-3], 1.3e-12, 1.3e-12);
const SL7 = T(70, 1.4, 600, [250, -2, 2.3e-3], 2.8e-12, 3e-12);
const SN7 = T(20, 1.3, 84, [250, -8, 9e-3], 4e-12, 2.4e-12);
const N7 = T(35, 1.35, 200, [250, -5, 6e-3], 3e-12, 3e-12);
const AT6 = T(70, 1.4, 600, [250, -3, 1e-3], 2.1e-12, 2.3e-12);

const V6 = P(9.8, 1.31, 41, 12, [250, -12.5, 45e-3, 4.5e-3]);
const L6 = P(8.7, 1.35, 48, 12, [250, -14, 72e-3, 5e-3]);
const EL34 = P(11, 1.35, 60, 24, [250, -12.2, 100e-3, 15e-3]);
const EL84 = P(19, 1.35, 150, 20, [250, -7.3, 48e-3, 5.5e-3]);
const KT88 = P(7.9, 1.35, 60, 24, [250, -14, 140e-3, 12e-3]);
const F6 = P(7, 1.35, 40, 12, [250, -16.5, 34e-3, 6.5e-3]);
const SJ7 = P(19, 1.35, 50, 10, [100, -3, 3e-3, 0.8e-3]);

/** Tube type families: the first pattern that matches the part's value wins. */
const FAMILIES: [RegExp, Model, string][] = [
  [/12AX7|7025|ECC83|5751|7729|12AD7/i, AX7, "12AX7"],
  [/12AT7|ECC81|6201/i, AT7, "12AT7"],
  [/12AU7|ECC82|5814|6189|6C4/i, AU7, "12AU7"],
  [/12AY7|6072/i, AY7, "12AY7"],
  [/6SL7|6SC7|6SF5|6AV6/i, SL7, "6SL7"],
  [/6SN7|6J5|6C5|6F8/i, SN7, "6SN7"],
  [/6N7|6C8/i, N7, "6N7"],
  [/6AT6|6AQ6/i, AT6, "6AT6"],
  [/6V6|6AQ5|5V6|7408/i, V6, "6V6"],
  [/6L6|5881|7581|KT66|6BG6|1614/i, L6, "6L6"],
  [/EL34|6CA7/i, EL34, "EL34"],
  [/EL84|6BQ5|7189/i, EL84, "EL84"],
  [/6550|KT88|KT90/i, KT88, "6550"],
  [/6F6|6K6|42\b/i, F6, "6F6"],
  [/6SJ7|EF86|6267|6SH7|6AU6/i, SJ7, "6SJ7"],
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
const gridCurrent = (vgk: number, rg: number) => softplus(GRID_K * (vgk + 0.3)) / GRID_K / rg;
const spiceGrid = (rg: number) => `${spiceSoftplus(`${GRID_K}*(V(G,K)+0.3)`)}/${GRID_K * rg}`;

/** Plate and grid current of a triode, from its grid-cathode and plate-cathode voltages. */
export function triode(m: TriodeModel): (vgk: number, vpk: number, out: Float64Array) => void {
  const kg1 = fitTriode(m);
  const inv = 1 / m.mu;
  return (vgk, vpk, out) => {
    const e1 = vpk <= 0 ? 0 : (vpk / m.kp) * softplus(m.kp * (inv + vgk / Math.sqrt(m.kvb + vpk * vpk)));
    out[0] = e1 > 0 ? Math.pow(e1, m.ex) / kg1 : 0;
    out[1] = gridCurrent(vgk, 1500);
  };
}

/** Plate, screen and grid current of a pentode. */
export function pentode(m: PentodeModel): (vgk: number, vsk: number, vpk: number, out: Float64Array) => void {
  const [kg1, kg2] = fitPentode(m);
  const inv = 1 / m.mu;
  return (vgk, vsk, vpk, out) => {
    const e1 = vsk <= 0 ? 0 : (vsk / m.kp) * softplus(m.kp * (inv + vgk / Math.max(vsk, 1)));
    out[0] = e1 > 0 && vpk > 0 ? (Math.pow(e1, m.ex) / kg1) * Math.atan(vpk / m.kvb) : 0;
    const s = vsk * inv + vgk;
    out[1] = s > 0 ? Math.pow(s, m.ex) / kg2 : 0;
    out[2] = gridCurrent(vgk, 500);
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
  const pp: Record<string, number> = { "6V6": 8000, "6L6": 4000, EL34: 3400, EL84: 8000, "6550": 3000, "6F6": 10000 };
  const se: Record<string, number> = { "6V6": 5000, "6L6": 2500, EL34: 2000, EL84: 5000, "6550": 1500, "6F6": 7000 };
  const base = (pushPull ? pp : se)[tube] ?? (pushPull ? 6600 : 5000);
  return base / Math.max(1, perSide);
}
