import type { Metadata } from "next";

export const metadata: Metadata = { title: "Safety" };

const RULES = [
  ["Filter caps hold a lethal charge after you unplug the amp", "Drain them every time before you work: clip a 10k–100k, 5W resistor from B+ (the first filter cap's + terminal) to chassis for 30+ seconds, then MEASURE 0V DC on every filter cap. Never trust a bleeder resistor or the passage of time."],
  ["One hand in your pocket", "When the amp is live, probe with one hand only. Current from hand to hand passes through your heart."],
  ["Clip, don't hold", "Clip the meter's black lead to chassis ground before you power up. Then probe with the red lead only."],
  ["Use a light-bulb limiter for the first power-up", "A 60–100W incandescent bulb in series with the mains limits current if there's a short. A bright, steady glow means power off and look for the fault."],
  ["Earth ground is non-negotiable", "Use a 3-prong cord. Earth goes to the chassis on its own bolt with a star washer and lock nut. Remove 'death caps' (line-to-chassis caps) from vintage amps."],
  ["Never run without a load", "Always connect a speaker or a properly rated load resistor before powering a tube amp with tubes installed."],
  ["Fuse correctly", "Use the specified value and type. A fuse that blows means there's a fault to find. Don't fit a bigger fuse."],
  ["Work sober, rested, and with someone nearby", "Don't work on a live amp alone if you can avoid it, and know where the breaker is."],
  ["Wear eye protection", "Electrolytic caps and tubes can fail violently."],
];

export default function Safety() {
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-3xl font-black">Safety first</h1>
      <p className="text-stone-700">
        Tube amplifiers run at 300–500+ volts DC. That can stop your heart, and it can stay stored in the capacitors
        long after the amp is unplugged. Building one is very doable with basic soldering skills, but only if you follow
        these rules every single time.
      </p>
      <ol className="space-y-3">
        {RULES.map(([t, b], i) => (
          <li key={t} className="rounded-lg border border-stone-200 bg-white p-4">
            <h2 className="font-bold"><span className="text-red-600 mr-1">{i + 1}.</span>{t}</h2>
            <p className="mt-1 text-sm text-stone-700">{b}</p>
          </li>
        ))}
      </ol>
      <p className="text-sm text-stone-500">
        This guide doesn’t replace hands-on instruction. If you’re unsure about anything, ask an experienced builder or a
        qualified tech before you power up.
      </p>
    </div>
  );
}
