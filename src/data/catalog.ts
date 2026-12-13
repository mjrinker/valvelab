import { amp5F1 } from "./amps/5f1";
import type { AmpEntry, QueuedAmp } from "./types";

export const CATALOG: AmpEntry[] = [amp5F1];

export const getAmp = (slug: string) => CATALOG.find((a) => a.slug === slug);

export const QUEUE: QueuedAmp[] = [
  { name: "5E3-style 6V6 push-pull", inspiredBy: "Fender® Deluxe 5E3", notes: "Two channels, interactive volumes, cathode-biased 6V6s." },
  { name: "5F6-A-style 4×10 bass circuit", inspiredBy: "Fender® Bassman 5F6-A", notes: "Long-tail phase inverter, fixed bias 5881/6L6." },
  { name: "AB763-style blackface reverb amp", inspiredBy: "Fender® Deluxe Reverb AB763", notes: "Tone stack, tube-driven reverb and tremolo." },
  { name: "JTM45-style 4×12 head", inspiredBy: "Marshall® JTM45", notes: "KT66 / 6L6, GZ34 rectifier, fixed bias." },
  { name: "1959-style plexi 100W", inspiredBy: "Marshall® Super Lead 1959", notes: "EL34 quad, solid-state rectifier, fixed bias." },
  { name: "18-watt EL84 circuit", inspiredBy: "Marshall® 18-watt", notes: "Cathode-biased EL84 pair, two channels." },
  { name: "AC15-style top-boost", inspiredBy: "Vox® AC15", notes: "Cathode-biased EL84 pair with no negative feedback." },
  { name: "AC30-style top-boost", inspiredBy: "Vox® AC30", notes: "Four EL84s, cathode bias, top-boost circuit." },
  { name: "GA-5-style 6V6 single-ended", inspiredBy: "Gibson® GA-5 Skylark", notes: "Another simple first-build candidate." },
];
