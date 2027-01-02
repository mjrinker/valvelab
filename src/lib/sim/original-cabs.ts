/**
 * The speakers each catalog amp came with, by slug. Makers bought what they could get, so the
 * same amp can turn up with others, and a speaker that isn't modelled is stood in for by the
 * nearest that is (field-coil Jensens by alnico ones, for example).
 *
 * New catalog amps need a line here: `npm run validate` warns when one has none.
 */
import type { Box, Cab } from "./speakers";

/**
 * How we know. `fitted`: its usual speakers, from the drawing, or from catalogs and surviving
 * amps. `guess`: a best guess from similar amps. `paired`: sold without speakers (a head or a
 * kit), so this is what it was usually, or would suitably be, played through.
 */
type How = "fitted" | "guess" | "paired";
export interface OriginalCab {
  cab: Cab;
  how: How;
}

const open = (n: number, id: string): Box => ({ speakers: Array<string>(n).fill(id), back: "open" });
const closed = (n: number, id: string): Box => ({ ...open(n, id), back: "closed" });
const mix = (...speakers: string[]): Box => ({ speakers, back: "open" });

const TWEED_12 = open(1, "p12r");
const BASSMAN = open(4, "p10r");
const MARSHALL_60s = closed(4, "g12m");
const MARSHALL_80s = closed(4, "g12t");

/** First match wins. null: an effect unit, with no speaker of its own. */
const CABS: [RegExp, Cab | null, How?][] = [
  /* ---------- Fender ---------- */
  [/^fender-reverb-unit/, null],
  [/^fender-champ-(800|5b1|5c1|5d1)$/, open(1, "f6"), "guess"],
  [/^fender-(champ|vibro-champ|bronco)/, open(1, "8ev"), "fitted"],
  [/^fender-princeton-5/, open(1, "p8r"), "guess"],
  [/^fender-princeton-6g2$/, open(1, "10j4"), "guess"],
  [/^fender-princeton/, open(1, "10j4"), "fitted"],
  [/^fender-harvard/, open(1, "p10r"), "guess"],
  [/^fender-deluxe-26$/, open(1, "p10r"), "guess"], // a field-coil Jensen
  [/^fender-deluxe-5/, TWEED_12, "fitted"],
  [/^fender-deluxe-(reverb-sf|6g3)$/, open(1, "12k5"), "guess"],
  [/^fender-deluxe/, open(1, "12k5"), "fitted"],
  [/^fender-tremolux-5/, TWEED_12, "fitted"],
  [/^fender-tremolux-6g9a$/, closed(1, "10k5"), "guess"], // drawn with one speaker
  [/^fender-tremolux/, closed(2, "10k5"), "guess"],
  [/^fender-vibrolux-5/, open(1, "p10r"), "guess"],
  [/^fender-vibrolux-reverb/, open(2, "10k5"), "fitted"],
  [/^fender-vibrolux/, open(1, "12k5"), "guess"],
  [/^fender-super-5/, open(2, "p10r"), "fitted"],
  [/^fender-super-6g4/, open(2, "p10q"), "guess"],
  [/^fender-super-reverb/, open(4, "c10r"), "fitted"],
  [/^fender-super-six-reverb$/, open(6, "10k5"), "guess"],
  [/^fender-super-twin/, open(2, "12t6"), "guess"],
  [/^fender-pro-5/, open(1, "p15n"), "fitted"],
  [/^fender-pro-6g5/, open(1, "p15n"), "guess"],
  [/^fender-pro-reverb/, open(2, "12m6"), "guess"],
  [/^fender-pro-a[ab]763$/, open(1, "c15n"), "guess"],
  [/^fender-concert-6g12/, open(4, "p10r"), "guess"],
  [/^fender-concert/, open(4, "10k5"), "guess"],
  [/^fender-bassman-5b6$/, closed(1, "p15n"), "guess"],
  [/^fender-bassman-5/, BASSMAN, "fitted"],
  [/^fender-bassman-6g6$/, closed(1, "12m6"), "fitted"],
  [/^fender-bassman-aa(270|371)$/, closed(2, "12m6"), "guess"],
  [/^fender-bassman/, closed(2, "12m6"), "fitted"],
  [/^fender-bandmaster-5/, open(3, "p10r"), "fitted"],
  [/^fender-bandmaster-6g7$/, closed(1, "12m6"), "guess"],
  [/^fender-bandmaster/, closed(2, "12m6"), "fitted"],
  [/^fender-twin-5[cd]8/, open(2, "p12q"), "guess"],
  [/^fender-twin-5/, open(2, "p12n"), "fitted"],
  [/^fender-twin-6g8/, open(2, "12t6"), "guess"],
  [/^fender-twin-reverb/, open(2, "c12n"), "fitted"],
  [/^fender-vibroverb-6/, open(2, "10k5"), "fitted"],
  [/^fender-vibroverb/, open(1, "c15n"), "fitted"],
  [/^fender-vibrasonic/, open(1, "d130f"), "fitted"],
  [/^fender-dual-showman/, closed(2, "d130f"), "fitted"],
  [/^fender-showman/, closed(1, "d130f"), "fitted"],
  [/^fender-quad-reverb/, open(4, "12t6"), "guess"],
  [/^fender-musicmaster-bass$/, open(1, "12k5"), "guess"],
  [/^fender-studio-bass$/, closed(1, "l1518"), "guess"],
  [/^fender-bantam-bass$/, closed(1, "c15n"), "guess"],
  [/^fender-30$/, open(1, "l1258"), "guess"],
  [/^fender-75$/, open(1, "l1518"), "guess"],
  [/^fender-140$/, open(2, "l1258"), "paired"],
  [/^fender-300ps$/, closed(4, "l1258"), "paired"],
  [/^fender-400ps$/, { ...closed(2, "l1518"), also: [closed(2, "l1518"), closed(2, "l1518")] }, "paired"],
  [/^fender-tonemaster$/, closed(4, "v30"), "paired"],

  /* ---------- Gibson ---------- */
  [/^gibson-(ga-3rv|ga-4re|gav-1|lp-1-preamp|eh-195)$/, null], // eh-195: only its vibrato circuit
  [/^gibson-ga-100/, closed(1, "p12n"), "fitted"],
  [/^gibson-ga-(200|400)/, open(2, "p12n"), "fitted"],
  [/^gibson-ga-300rvt/, open(2, "p12n"), "guess"],
  [/^gibson-br-[134]$/, open(1, "p12r"), "guess"], // mostly field-coil speakers, as are the next few
  [/^gibson-br-6/, open(1, "p10r"), "guess"],
  [/^gibson-br-9$/, open(1, "p8r"), "guess"],
  [/^gibson-eh-100/, open(1, "p10r"), "guess"],
  [/^gibson-eh-/, open(1, "p12r"), "guess"],
  [/^gibson-ga-1rv?t$/, open(1, "p8r"), "guess"],
  [/^gibson-ga-2rvt$/, open(1, "c12q"), "fitted"],
  [/^gibson-ga-5t-skylark$/, open(1, "p10r"), "fitted"],
  [/^gibson-ga-5-crest$/, open(1, "p10r"), "guess"],
  [/^gibson-ga-5-/, open(1, "p8r"), "fitted"],
  [/^gibson-ga-(8|9|8t|15)(-|$)/, open(1, "p10r"), "guess"],
  [/^gibson-ga-14$/, TWEED_12, "fitted"],
  [/^gibson-ga-16t/, open(1, "p10r"), "fitted"],
  [/^gibson-ga-15rvt/, open(1, "c10r"), "fitted"],
  [/^gibson-ga-17rvt/, open(1, "c10r"), "fitted"],
  [/^gibson-ga-18t/, TWEED_12, "fitted"],
  [/^gibson-falcon$/, open(1, "c12q"), "fitted"], // 12 inches on the sheet
  [/^gibson-reverb-12$/, open(1, "c12q"), "guess"],
  [/^gibson-keh(-r)?$/, open(1, "p10r"), "guess"], // field-coil speakers
  [/^gibson-clavioline$/, open(1, "p12r"), "guess"],
  [/^gibson-tr-1000rvt$/, open(1, "c12q"), "fitted"], // a 12-inch Jensen C12P on the sheet
  [/^gibson-super-20-medalist$/, open(2, "c12q"), "fitted"], // two 12-inch on the sheet
  [/^gibson-duo-medalist$/, open(1, "c12q"), "fitted"], // one 12-inch on the sheet
  [/^gibson-mercury-i-ii$/, closed(2, "c12q"), "fitted"], // the Mercury I's two 12-inch; the Mercury II had a 15 and a 10
  [/^gibson-titan-1-3-5$/, closed(2, "d130f"), "fitted"], // the Titan 5's two JBL D130Fs; the 1 had two 12-inch, the 3 a 15 and two 10s
  [/^gibson-(mercury|titan)-medalist$/, { ...mix("c15n", "c10q"), back: "closed" }, "fitted"], // a 15-inch and a 10-inch on the sheet, with a crossover
  [/^gibson-ga-(19rvt|20rvt|35rvt)/, open(1, "c12q"), "fitted"],
  [/^gibson-ga-20/, TWEED_12, "fitted"],
  [/^gibson-ga-25rvt/, open(1, "c10q"), "guess"],
  [/^gibson-ga-25$/, mix("p8r", "p12r"), "fitted"],
  [/^gibson-ga-30-invader-50s$/, mix("p8r", "p12r"), "fitted"],
  [/^gibson-ga-30rvt/, mix("p10r", "c12q"), "fitted"],
  [/^gibson-ga-30/, mix("p10r", "p12r"), "guess"],
  [/^gibson-ga-40/, open(1, "p12q"), "fitted"],
  [/^gibson-ga-45rvt/, open(2, "c10q"), "fitted"],
  [/^gibson-ga-46$/, closed(2, "c12n"), "paired"],
  [/^gibson-ga-50/, mix("p8r", "p12q"), "guess"],
  [/^gibson-ga-55rvt/, open(4, "c10q"), "fitted"],
  [/^gibson-ga-55/, open(2, "p12q"), "guess"],
  [/^gibson-ga-60/, open(1, "p15n"), "guess"],
  [/^gibson-ga-(75-recording-60s|77ret)/, open(2, "c10q"), "fitted"],
  [/^gibson-ga-(70|75|77-|80)/, open(1, "p15n"), "fitted"],
  [/^gibson-ga-77rv-/, open(1, "c15n"), "fitted"],
  [/^gibson-ga-77rvt/, open(1, "c15n"), "guess"],
  [/^gibson-ga-79/, open(2, "p10q"), "fitted"],
  [/^gibson-ga-78/, open(2, "p10q"), "guess"],
  [/^gibson-ga-83s/, mix("p12r", "p8r", "p8r", "p8r", "p8r"), "fitted"],
  [/^gibson-ga-85$/, open(1, "p12q"), "guess"],
  [/^gibson-ga-86$/, open(1, "p12n"), "guess"],
  [/^gibson-ga-88s/, { ...open(1, "p12q"), also: [open(1, "p12q")] }, "fitted"],
  [/^gibson-ga-90$/, open(6, "p8r"), "fitted"],
  [/^gibson-ba-15rv$/, closed(1, "c15n"), "guess"],
  [/^gibson-atlas/, closed(1, "c15n"), "fitted"],
  [/^gibson-thor/, closed(2, "c10q"), "fitted"],

  /* ---------- Ampeg ---------- */
  [/^ampeg-m-12-/, open(1, "c12q"), "guess"], // a 12-inch by its model number
  [/^ampeg-m-15-/, open(1, "c15n"), "guess"], // a 15-inch by its model number
  [/^ampeg-j-12-/, open(1, "c12q"), "guess"], // a 12-inch by its model number; the sheets say only 8 ohms
  [/^ampeg-ac-12$/, open(1, "c12q"), "guess"], // a 12-inch by its model number; the sheet says only 8 ohms

  /* ---------- Marshall ---------- */
  [/^marshall-(10w-1930|18w-1974|mercury-2060)$/, open(1, "g12m"), "fitted"],
  [/^marshall-20w-/, closed(4, "g10"), "paired"],
  [/^marshall-artiste/, open(2, "g12m"), "guess"],
  [/^marshall-specialist/, open(1, "p15n"), "guess"],
  [/^marshall-jtm45-1961$/, open(4, "g10"), "fitted"],
  [/^marshall-jcm800-4001$/, open(1, "v30"), "fitted"],
  [/^marshall-jcm800-4010$/, open(1, "g12t"), "guess"],
  [/^marshall-jcm800-4140$/, open(2, "g12t"), "guess"],
  [/^marshall-jmp100-2150$/, open(1, "g12t"), "guess"],
  [/^marshall-jmp100-4150$/, closed(4, "g10"), "guess"],
  [/^marshall-(jcm800|2000|2001)/, MARSHALL_80s, "paired"],
  [/^marshall-/, MARSHALL_60s, "paired"],

  /* ---------- Supro ---------- */
  [/^supro-dual-tone-1624t$/, open(1, "c12q"), "guess"],

  /* ---------- Vox ---------- */
  [/^vox-ac4$/, open(1, "c8r"), "guess"],
  [/^vox-ac10$/, open(1, "g10gold"), "guess"],
  [/^vox-ac15/, open(1, "blue"), "fitted"],
  [/^vox-ac30(tb)?$/, open(2, "blue"), "fitted"],
  [/^vox-ac30/, open(2, "g12m"), "guess"],
  [/^vox-ac50-1965$/, closed(2, "blue"), "paired"],
  [/^vox-ac50/, closed(2, "g12m"), "paired"],
  [/^vox-ac100/, closed(4, "blue"), "paired"],
  [/^vox-ac120$/, open(2, "g12h"), "guess"],
  [/^vox-berkeley$/, closed(2, "g10"), "fitted"],
  [/^vox-(cambridge-reverb|pacemaker)$/, open(1, "g10"), "fitted"],

  /* ---------- Weber: kits came without speakers, so these are the amps they copy ---------- */
  [/^weber-(5g15|add-a-verb|revibe)/, null],
  [/^weber-5c1$/, open(1, "f6"), "paired"],
  [/^weber-5f1$/, open(1, "p8r"), "paired"],
  [/^weber-(5f2a|smokin-joe-i)$/, open(1, "p8r"), "paired"],
  [/^weber-(5f2h|lauren|maggie|smokin-joe-ii)$/, TWEED_12, "paired"],
  [/^weber-5e3x2$/, open(2, "p12r"), "paired"],
  [/^weber-5(c3|e3)/, TWEED_12, "paired"],
  [/^weber-5c5$/, open(1, "p15n"), "paired"],
  [/^weber-5e7/, open(3, "p10r"), "paired"],
  [/^weber-5f6a$/, BASSMAN, "paired"],
  [/^weber-5[ef]8a$/, open(2, "p12n"), "paired"],
  [/^weber-lenora/, open(1, "12k5"), "paired"],
  [/^weber-6a14/, open(1, "12k5"), "paired"],
  [/^weber-6a20x2$/, open(2, "c12n"), "paired"],
  [/^weber-6a20/, open(1, "12k5"), "paired"],
  [/^weber-[56]a[48]0$/, open(2, "c12n"), "paired"],
  [/^weber-6g13a$/, open(1, "p15n"), "paired"],
  [/^weber-6g16$/, open(2, "10k5"), "paired"],
  [/^weber-(6d30|6v30)$/, open(2, "blue"), "paired"],
  [/^weber-6m18/, open(1, "g12m"), "paired"],
  [/^weber-6m(36|40)$/, open(2, "g12m"), "paired"],
  [/^weber-(6s100|8cm100|java|halle|heather)$/, closed(4, "v30"), "paired"],
  [/^weber-/, MARSHALL_60s, "paired"],
];

/** undefined: nothing recorded. null: it has no speaker of its own. */
export function findOriginalCab(slug: string): OriginalCab | null | undefined {
  const m = CABS.find(([re]) => re.test(slug));
  return m && (m[1] ? { cab: m[1], how: m[2]! } : null);
}

/** The speakers an amp came with, if known. */
export const originalCab = (slug: string | undefined): OriginalCab | null => (slug && findOriginalCab(slug)) || null;

export const ORIGINALLY: Record<How, string> = {
  fitted: "Originally",
  guess: "Originally, as far as we know",
  paired: "It was sold without speakers, so this is a typical match",
};
