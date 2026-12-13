import type { Metadata } from "next";
import BiasCalculator from "@/components/BiasCalculator";

export const metadata: Metadata = { title: "Bias calculator" };

export default function BiasPage() {
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="text-3xl font-black">Bias calculator</h1>
      <p className="text-stone-700">
        A power tube’s <em>bias</em> is its idle current: how much current it draws with no signal. Too cold sounds thin and
        harsh. Too hot shortens tube life and can make the plates glow red (a “red-plating” tube is about to fail).
        The calculator turns your meter readings into plate dissipation, the number that matters.
      </p>
      <BiasCalculator />
      <div className="grid gap-4 sm:grid-cols-2 text-sm text-stone-700">
        <div className="rounded-lg bg-white border border-stone-200 p-4">
          <h2 className="font-bold mb-1">Cathode bias</h2>
          <p>A resistor on the cathode sets the current automatically, so there’s nothing to adjust. Measure the voltage across the resistor (Ohm’s law gives the current) and the plate voltage to confirm the tube is within its rating. If it isn’t, change the resistor value.</p>
        </div>
        <div className="rounded-lg bg-white border border-stone-200 p-4">
          <h2 className="font-bold mb-1">Fixed bias</h2>
          <p>A negative voltage on the grids, set by a bias pot or a fixed resistor, controls current. Measure it with 1Ω cathode resistors (the mV reading equals mA) or a bias probe, then adjust the pot to target. Always re-bias after changing power tubes.</p>
        </div>
      </div>
    </div>
  );
}
