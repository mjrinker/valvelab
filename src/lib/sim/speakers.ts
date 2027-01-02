/**
 * Guitar speakers and cabinets: what each speaker looks like to the amp (a
 * resonance and a rising treble impedance) and how it sounds.
 *
 * Resonance, Q, inductance and sensitivity are published figures where they could be
 * found (`est` marks the rest). The `voice` curves are approximations of each
 * speaker's character, not measurements. Speaker breakup isn't modelled.
 */
import { biquad, type Biquad } from "./dsp";

export type SpeakerSize = 6 | 8 | 10 | 12 | 15;

export interface SpeakerModel {
  id: string;
  name: string;
  size: SpeakerSize;
  /** Free-air resonance, Hz */
  fs: number;
  qms: number;
  qes: number;
  /** Voice coil inductance of the 8Ω version, mH */
  le: number;
  /** Sensitivity, dB at 1W/1m */
  sens: number;
  /** Tone above the resonance: [Hz, Q, dB] peaks and dips */
  voice: [number, number, number][];
  /** Where the treble falls away, Hz */
  top: number;
  /** Resonance, Q or sensitivity estimated from similar speakers */
  est?: boolean;
}

export const SPEAKERS: SpeakerModel[] = [
  { id: "f6", name: "Small 6″ (early Champ type)", size: 6, fs: 150, qms: 7, qes: 2.6, le: 0.35, sens: 89, voice: [[700, 1, 2], [3000, 1.2, 4]], top: 5500, est: true },

  { id: "p8r", name: "Jensen P8R (alnico)", size: 8, fs: 135, qms: 8.67, qes: 3.09, le: 0.45, sens: 91, voice: [[650, 1, 1.5], [2900, 1.2, 4.5]], top: 5800, est: true },
  { id: "c8r", name: "Jensen C8R (ceramic)", size: 8, fs: 130, qms: 8, qes: 2.4, le: 0.45, sens: 92, voice: [[650, 1, 0.5], [3200, 1.3, 5.5]], top: 6000, est: true },
  { id: "8ev", name: "Oxford 8EV", size: 8, fs: 125, qms: 7, qes: 2.6, le: 0.45, sens: 91, voice: [[600, 1, 1], [2500, 1.1, 3.5]], top: 5200, est: true },

  { id: "p10r", name: "Jensen P10R (alnico)", size: 10, fs: 97, qms: 14.83, qes: 1.82, le: 0.55, sens: 94.2, voice: [[480, 1, -1.5], [2700, 1.2, 4.5]], top: 5400 },
  { id: "p10q", name: "Jensen P10Q (alnico)", size: 10, fs: 98, qms: 12, qes: 1.5, le: 0.6, sens: 95, voice: [[480, 1, -2], [2900, 1.2, 5]], top: 5600, est: true },
  { id: "c10r", name: "Jensen C10R (ceramic)", size: 10, fs: 96.6, qms: 9, qes: 1.76, le: 0.55, sens: 93.6, voice: [[500, 1, -2.5], [3000, 1.3, 5]], top: 5600 },
  { id: "c10q", name: "Jensen C10Q (ceramic)", size: 10, fs: 96, qms: 9.78, qes: 1.5, le: 0.6, sens: 94.5, voice: [[500, 1, -2.5], [3100, 1.3, 5.5]], top: 5700 },
  { id: "10j4", name: "Oxford 10J4", size: 10, fs: 95, qms: 8, qes: 1.9, le: 0.55, sens: 93, voice: [[500, 1, -1.5], [2400, 1.1, 3.5]], top: 5000, est: true },
  { id: "10k5", name: "Oxford 10K5", size: 10, fs: 92, qms: 8, qes: 1.6, le: 0.6, sens: 94.5, voice: [[480, 1, -2], [2500, 1.1, 4]], top: 5100, est: true },
  { id: "l1058", name: "Eminence Legend 1058", size: 10, fs: 97, qms: 17.78, qes: 1.21, le: 0.6, sens: 98.7, voice: [[500, 1, -2], [2700, 1.2, 4.5]], top: 5200 },
  { id: "g10", name: "Celestion G10 Greenback", size: 10, fs: 85, qms: 10, qes: 1.4, le: 0.6, sens: 95, voice: [[1200, 1, 1.5], [2500, 1.3, 5]], top: 5000, est: true },
  { id: "g10gold", name: "Celestion G10 Gold (alnico)", size: 10, fs: 98, qms: 8, qes: 1, le: 0.7, sens: 98, voice: [[900, 1, 1], [2700, 1.3, 5.5]], top: 5600, est: true },
  { id: "pup", name: "Weber Blue Pup (alnico)", size: 10, fs: 116, qms: 8, qes: 1.3, le: 0.55, sens: 95, voice: [[1000, 1, 1], [2800, 1.3, 5.5]], top: 5600, est: true },

  { id: "p12r", name: "Jensen P12R (alnico)", size: 12, fs: 80, qms: 13.07, qes: 2.5, le: 0.6, sens: 93.7, voice: [[450, 1, -1.5], [2400, 1.2, 4]], top: 4900 },
  { id: "p12q", name: "Jensen P12Q (alnico)", size: 12, fs: 90.5, qms: 11.57, qes: 2.46, le: 0.67, sens: 95.2, voice: [[450, 1, -2], [2500, 1.2, 4.5]], top: 5000 },
  { id: "p12n", name: "Jensen P12N (alnico)", size: 12, fs: 90, qms: 4.36, qes: 0.935, le: 0.8, sens: 97.5, voice: [[430, 1, -2], [2700, 1.2, 5]], top: 5300 },
  { id: "c12q", name: "Jensen C12Q (ceramic)", size: 12, fs: 95, qms: 10, qes: 1.8, le: 0.7, sens: 95, voice: [[480, 1, -2.5], [2800, 1.3, 5]], top: 5200, est: true },
  { id: "c12n", name: "Jensen C12N (ceramic)", size: 12, fs: 113, qms: 7.52, qes: 1.18, le: 0.9, sens: 97.5, voice: [[500, 1, -3], [3000, 1.3, 6]], top: 5500 },
  { id: "c12k", name: "Jensen C12K (ceramic)", size: 12, fs: 113, qms: 17.41, qes: 0.9, le: 1, sens: 98, voice: [[480, 1, -2.5], [2800, 1.3, 5]], top: 5300 },
  { id: "12k5", name: "Oxford 12K5", size: 12, fs: 90, qms: 8, qes: 1.8, le: 0.7, sens: 95, voice: [[500, 1, -2], [2200, 1.1, 3.5]], top: 4700, est: true },
  { id: "12m6", name: "Oxford 12M6", size: 12, fs: 80, qms: 8, qes: 1.4, le: 0.8, sens: 96, voice: [[450, 1, -1], [2000, 1.1, 3]], top: 4500, est: true },
  { id: "12t6", name: "Oxford 12T6", size: 12, fs: 82, qms: 8, qes: 1.2, le: 0.85, sens: 97, voice: [[450, 1, -2], [2200, 1.1, 3.5]], top: 4800, est: true },
  { id: "l1258", name: "Eminence Legend 1258", size: 12, fs: 94, qms: 6.15, qes: 1.18, le: 0.8, sens: 100.1, voice: [[480, 1, -2], [2500, 1.2, 4.5]], top: 4900 },
  { id: "g12m", name: "Celestion G12M Greenback", size: 12, fs: 75, qms: 9, qes: 1.2, le: 0.8, sens: 98, voice: [[1200, 0.9, 2], [2400, 1.4, 5]], top: 4700, est: true },
  { id: "v30", name: "Celestion Vintage 30", size: 12, fs: 75, qms: 9, qes: 0.6, le: 0.9, sens: 100, voice: [[400, 1, -1], [2300, 1.6, 7]], top: 5000, est: true },
  { id: "g12h", name: "Celestion G12H Anniversary", size: 12, fs: 85, qms: 9, qes: 0.8, le: 0.85, sens: 100, voice: [[450, 1, -1.5], [2700, 1.4, 5.5]], top: 5200, est: true },
  { id: "blue", name: "Celestion Alnico Blue", size: 12, fs: 75, qms: 8, qes: 0.8, le: 0.75, sens: 100, voice: [[1000, 1, 1], [2600, 1.3, 6.5]], top: 5600, est: true },
  { id: "gold", name: "Celestion Alnico Gold", size: 12, fs: 75, qms: 8, qes: 0.85, le: 0.8, sens: 100, voice: [[900, 1, 1.5], [2500, 1.3, 5.5]], top: 5300, est: true },
  { id: "bluedog", name: "Weber Blue Dog (alnico)", size: 12, fs: 82, qms: 8, qes: 0.9, le: 0.8, sens: 98, voice: [[1000, 1, 1], [2500, 1.3, 5.5]], top: 5300, est: true },

  { id: "p15n", name: "Jensen P15N (alnico)", size: 15, fs: 67, qms: 7, qes: 1.28, le: 0.9, sens: 97, voice: [[400, 1, -1], [2000, 1.1, 3.5]], top: 4200, est: true },
  { id: "c15n", name: "Jensen C15N (ceramic)", size: 15, fs: 73, qms: 6.8, qes: 1.33, le: 0.95, sens: 95.8, voice: [[400, 1, -1.5], [2200, 1.1, 4]], top: 4400 },
  { id: "l1518", name: "Eminence Legend 1518", size: 15, fs: 82, qms: 10.12, qes: 1.02, le: 1, sens: 98, voice: [[400, 1, -1], [2000, 1.1, 3.5]], top: 4200, est: true },
];

const BY_ID = new Map(SPEAKERS.map((s) => [s.id, s]));
export const speakerModel = (id: string): SpeakerModel => BY_ID.get(id) ?? BY_ID.get("c12n")!;

/** One cabinet: one entry in `speakers` for each speaker, in any mix. They're wired in parallel. */
export interface Box {
  speakers: string[];
  back: "open" | "closed" | "ported";
  /** Ported: what the port is tuned to, Hz. Left out: `portTuning` */
  port?: number;
}

/** What the amp plays through: a cabinet, and any others alongside it. */
export interface Cab extends Box {
  also?: Box[];
}

export const MAX_SPEAKERS = 8;
export const MAX_CABS = 4;
/** Hz */
export const PORT_RANGE: [number, number] = [35, 130];
export const DEFAULT_CAB: Cab = { speakers: ["c12n"], back: "open" };

export const boxes = (c: Cab): Box[] => [{ speakers: c.speakers, back: c.back, port: c.port }, ...(c.also ?? [])];
export const fromBoxes = ([first, ...also]: Box[]): Cab => ({ ...first, also: also.length ? also : undefined });

/** A usual port tuning for a cabinet: a little under its largest speaker's own resonance. */
export const portTuning = (b: Box): number => b.port ?? { 6: 110, 8: 100, 10: 80, 12: 70, 15: 55 }[Math.max(...b.speakers.map((id) => speakerModel(id).size)) as SpeakerSize];

const cab = (n: number, id: string, back: Cab["back"] = "open"): Cab => ({ speakers: Array<string>(n).fill(id), back });

/**
 * What Fender fitted, by catalog slug. Fender bought what it could get, so the same amp
 * can turn up with others; `sure: false` marks a best guess rather than a documented fit.
 */
const FENDER: [RegExp, Cab, boolean][] = [
  [/^champ-(800|5b1|5c1|5d1)$/, cab(1, "f6"), false],
  [/^(champ|vibro-champ|bronco)/, cab(1, "8ev"), true],
  [/^princeton-5/, cab(1, "p8r"), false],
  [/^princeton-6g2$/, cab(1, "10j4"), false],
  [/^princeton/, cab(1, "10j4"), true],
  [/^harvard/, cab(1, "p10r"), false],
  [/^deluxe-26$/, cab(1, "p10r"), false], // a field-coil Jensen; the P10R is the nearest here
  [/^deluxe-5/, cab(1, "p12r"), true],
  [/^deluxe-reverb-sf$/, cab(1, "12k5"), false],
  [/^deluxe-6g3$/, cab(1, "12k5"), false],
  [/^deluxe/, cab(1, "12k5"), true],
  [/^vibrolux-5/, cab(1, "p10r"), false],
  [/^tremolux-6g9$/, cab(2, "10k5", "closed"), false],
  [/^concert-6g12/, cab(4, "p10r"), false],
  [/^concert/, cab(4, "10k5"), false],
  [/^bassman-5b6$/, cab(1, "p15n", "closed"), false],
  [/^bassman-5/, cab(4, "p10r"), true],
  [/^bassman-6g6$/, cab(1, "12m6", "closed"), true],
  [/^bassman-6g6/, cab(2, "12m6", "closed"), true],
  [/^studio-bass$/, cab(1, "l1518", "closed"), false],
  [/^musicmaster-bass$/, cab(1, "12k5"), false],
];

/** The speakers an amp came with, if known. */
export function originalCab(slug: string | undefined): { cab: Cab; sure: boolean } | null {
  const m = slug?.startsWith("fender-") ? FENDER.find(([re]) => re.test(slug.slice(7))) : undefined;
  return m ? { cab: m[1], sure: m[2] } : null;
}

/** "4 × 10″ Jensen P10R (alnico), open back"; several cabinets are joined with "and" */
export function cabName(c: Cab): string {
  const one = (b: Box) => {
    const n = new Map<SpeakerModel, number>();
    for (const id of b.speakers) n.set(speakerModel(id), (n.get(speakerModel(id)) ?? 0) + 1);
    const back = b.back === "ported" ? `ported (${portTuning(b)}Hz)` : `${b.back} back`;
    return `${[...n].map(([model, k]) => `${k} × ${model.id === "f6" ? "" : `${model.size}″ `}${model.name}`).join(" + ")}, ${back}`;
  };
  return boxes(c).map(one).join("; and ");
}

/** Speakers that behave alike: the same model in the same sort of cabinet. */
export interface Group {
  model: SpeakerModel;
  back: Box["back"];
  port: number;
  /** Open back: how many speakers the cabinet holds, which its size goes by (otherwise 1) */
  size: number;
  /**
   * Their part of the amp's power. Cabinets plugged in together are taken to have the same
   * impedance, so each gets as much as the next, however many speakers it has.
   */
  share: number;
}

export function groups(c: Cab): Group[] {
  const all = boxes(c);
  const found = new Map<string, Group>();
  for (const b of all) {
    const port = b.back === "ported" ? portTuning(b) : 0;
    for (const id of b.speakers) {
      const model = speakerModel(id);
      // Each speaker has the same air to itself however many there are, so size only matters to an open back
      const size = b.back === "open" ? b.speakers.length : 1;
      const key = `${model.id} ${b.back} ${port} ${size}`;
      const g = found.get(key) ?? { model, back: b.back, port, size, share: 0 };
      g.share += 1 / (b.speakers.length * all.length);
      found.set(key, g);
    }
  }
  return [...found.values()];
}

/** How much stiffer the air in a cabinet makes the cone's suspension (1 = twice as stiff). The cabinet grows with the number of speakers. */
const AIR: Record<SpeakerSize, number> = { 6: 0.5, 8: 0.6, 10: 0.8, 12: 0.9, 15: 1 };
/** Q of a port, from the air leaking and rubbing in it */
const PORT_Q = 8;

/**
 * Resonance and Q in the cabinet. Air sealed in behind the cone stiffens it, raising both.
 * A port lets that air move, so there it's left out here and added where it matters.
 */
function mounted(m: SpeakerModel, back: Box["back"]) {
  const k = back === "closed" ? Math.sqrt(1 + AIR[m.size]) : 1;
  // Air load and cabinet losses damp a real cone more than its free-air figure
  const qms = 1 / (1 / (m.qms * k) + 1 / 12);
  return { fs: m.fs * k, qms, qes: m.qes * k };
}

/** s² + a·s + b pairs that multiply to s⁴ + c3·s³ + c2·s² + c1·s + c0 (Bairstow's method). */
function quadratics([c3, c2, c1, c0]: number[]): [number, number][] {
  let a = c3 / 2;
  let b = Math.sqrt(c0);
  for (let i = 0; i < 200; i++) {
    // Divide out s² + a·s + b; what's left over is r1·s + r0
    const p = c3 - a;
    const q = c2 - b - a * p;
    const r1 = c1 - a * q - b * p;
    const r0 = c0 - b * q;
    if (Math.abs(r1) + Math.abs(r0) < 1e-13) break;
    // Newton step on (a, b)
    const r1a = -q - a * (-p + a) + b;
    const r1b = a - p;
    const r0a = -b * (-p + a);
    const r0b = -q + b;
    const d = r1a * r0b - r1b * r0a;
    if (!d) {
      a *= 1.01;
      continue;
    }
    a -= (r1 * r0b - r1b * r0) / d;
    b -= (r1a * r0 - r1 * r0a) / d;
  }
  return [
    [a, b],
    [c3 - a, c2 - b - a * (c3 - a)],
  ];
}

/**
 * The bass end of a speaker in its cabinet, as high-pass filters. Open and closed backs roll
 * off at 12dB an octave. With a port (Small's vented-box response) the port carries on below
 * the cone's own range, then the two cancel and it drops at 24dB an octave.
 */
function bassEnd(g: Group, fs: number): Biquad[] {
  const b = mounted(g.model, g.back);
  const q = 1 / (1 / b.qms + 1 / b.qes);
  if (g.back !== "ported") return [biquad("hp", b.fs, q, fs)];
  const h = g.port / b.fs; // everything relative to the cone's resonance
  const poly = [1 / q + h / PORT_Q, 1 + AIR[g.model.size] + h * h + h / (q * PORT_Q), (h * h) / q + h / PORT_Q, h * h];
  return quadratics(poly).map(([a, w2]) => biquad("hp", b.fs * Math.sqrt(w2), Math.sqrt(w2) / a, fs));
}

const REFERENCE_SENS = 97;

/**
 * How the cabinets sound together, given the voltage across them: `serial` filters for
 * everything, then one chain per kind of speaker, added together.
 */
export function cabFilters(c: Cab, fs: number): { serial: Biquad[]; branches: Biquad[][] } {
  const N = boxes(c).reduce((n, b) => n + b.speakers.length, 0);
  // Speakers close together push on the same air, which helps the bass most
  const serial = N > 1 ? [biquad("lowshelf", 350, 0.5, fs, 5 * Math.log10(N))] : [];
  const branches = groups(c).map((group) => {
    const m = group.model;
    const stages = [
      ...bassEnd(group, fs),
      // With no back, sound from behind the cone cancels some of the bass. In a bigger cabinet it
      // has further to come round, so that starts lower: with four speakers, twice as far.
      ...(group.back === "open" ? [biquad("lowshelf", 160 / Math.sqrt(group.size), 0.5, fs, -6)] : []),
      ...m.voice.map(([f, vq, db]) => biquad("peak", f, vq, fs, db)),
      biquad("lp", m.top, 0.7, fs),
      biquad("lp", m.top * 1.3, 0.6, fs),
    ];
    // The amp's power is shared out, so each speaker plays its part of the total
    const g = group.share * Math.pow(10, (m.sens - REFERENCE_SENS) / 20);
    const [b0, b1, b2, a1, a2] = stages[0];
    stages[0] = [b0 * g, b1 * g, b2 * g, a1, a2];
    return stages;
  });
  return { serial, branches };
}

/** Load of the same speakers together: values for a nominal `ohms`. */
export function speakerLoad({ model: m, back, port }: Group, ohms: number) {
  const k = ohms / 8;
  const re = 6.2 * k;
  const b = mounted(m, back);
  const w = 2 * Math.PI * b.fs;
  const les = re / (w * b.qes);
  // The air in a ported cabinet is a spring to the cone, and the plug of air in the port a
  // weight on it: in series across the cone, they hold it still where the port is tuned.
  const lair = les / AIR[m.size];
  const wp = 2 * Math.PI * port;
  return {
    re,
    // Eddy currents make the treble rise gentler than a plain coil's
    le1: 0.5e-3 * m.le * k,
    le2: 1e-3 * m.le * k,
    r2: 25 * k,
    // The moving cone, seen electrically
    res: (re * b.qms) / b.qes,
    ces: b.qes / (w * re),
    les,
    port: back === "ported" ? { l: lair, c: 1 / (wp * wp * lair), r: (wp * lair) / PORT_Q } : null,
  };
}
