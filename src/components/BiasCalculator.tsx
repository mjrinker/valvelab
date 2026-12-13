"use client";

import { useState } from "react";
import { TUBES } from "@/lib/knowledge";

const POWER_TUBES = Object.entries(TUBES).filter(([, t]) => t.maxPlateDiss);

export default function BiasCalculator({ defaultTube = "6V6GT", defaultMode = "cathode", defaultRk = 470 }: { defaultTube?: string; defaultMode?: "cathode" | "fixed"; defaultRk?: number }) {
  const [mode, setMode] = useState<"cathode" | "fixed">(defaultMode);
  const [tube, setTube] = useState(defaultTube);
  const [vp, setVp] = useState(340);
  const [vk, setVk] = useState(20);
  const [rk, setRk] = useState(defaultRk);
  const [ma, setMa] = useState(35);
  const [screenPct, setScreenPct] = useState(5);

  const max = TUBES[tube]?.maxPlateDiss ?? 14;
  const ik = mode === "cathode" ? (vk / rk) * 1000 : ma; // mA
  const ia = ik * (1 - screenPct / 100);
  const vpk = mode === "cathode" ? vp - vk : vp;
  const pd = (vpk * ia) / 1000;
  const pct = (pd / max) * 100;
  const [lo, hi] = mode === "cathode" ? [70, 100] : [50, 70];
  const verdict = pct > 100 ? "too hot" : pct > hi ? "hot" : pct < lo - 15 ? "very cold" : pct < lo ? "cool" : "in range";
  const color = pct > 100 ? "bg-red-600" : pct > hi || pct < lo - 15 ? "bg-amber-500" : "bg-emerald-600";
  const targetMa = (p: number) => ((max * p) / 100 / vpk) * 1000 / (1 - screenPct / 100);

  const num = (label: string, v: number, set: (n: number) => void, unit: string, help?: string) => (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <div className="mt-1 flex items-center rounded-md border border-stone-300 bg-white">
        <input type="number" inputMode="decimal" value={Number.isFinite(v) ? v : ""} onChange={(e) => set(parseFloat(e.target.value))} className="w-full rounded-md px-3 py-2 outline-none" />
        <span className="px-3 text-stone-500 text-sm">{unit}</span>
      </div>
      {help && <span className="text-xs text-stone-500">{help}</span>}
    </label>
  );

  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["cathode", "fixed"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`rounded-full px-4 py-1.5 text-sm font-semibold border ${mode === m ? "bg-stone-900 text-white border-stone-900" : "bg-white border-stone-300"}`}>
            {m === "cathode" ? "Cathode bias" : "Fixed bias"}
          </button>
        ))}
        <select value={tube} onChange={(e) => setTube(e.target.value)} className="ml-auto rounded-md border border-stone-300 px-3 py-1.5 text-sm bg-white">
          {POWER_TUBES.map(([k, t]) => (
            <option key={k} value={k}>{t.name} ({t.maxPlateDiss}W)</option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {num("Plate voltage (pin to ground)", vp, setVp, "V DC")}
        {mode === "cathode" ? (
          <>
            {num("Cathode voltage", vk, setVk, "V DC", "Measured across the cathode resistor")}
            {num("Cathode resistor", rk, setRk, "Ω", "If two tubes share it, enter double the value")}
          </>
        ) : (
          num("Measured current per tube", ma, setMa, "mA", "1Ω cathode resistor: mV reading = mA")
        )}
        {num("Screen current allowance", screenPct, setScreenPct, "%", "Subtracted from cathode current (≈5% typical)")}
      </div>

      <div className="rounded-lg bg-white border border-stone-200 p-4">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
          <div><span className="text-stone-500 text-sm">Plate current</span> <span className="text-lg font-bold">{ia.toFixed(1)} mA</span></div>
          <div><span className="text-stone-500 text-sm">Dissipation</span> <span className="text-lg font-bold">{pd.toFixed(1)} W</span></div>
          <div><span className="text-stone-500 text-sm">of {max}W max</span> <span className="text-lg font-bold">{pct.toFixed(0)}%</span></div>
          <span className={`ml-auto rounded-full px-3 py-1 text-sm font-bold text-white ${color}`}>{verdict}</span>
        </div>
        <div className="mt-3 h-3 rounded-full bg-stone-200 overflow-hidden relative">
          <div className="absolute inset-y-0 bg-emerald-200" style={{ left: `${lo / 1.3}%`, width: `${(hi - lo) / 1.3}%` }} />
          <div className={`absolute inset-y-0 left-0 ${color}`} style={{ width: `${Math.min(pct, 130) / 1.3}%`, opacity: 0.85 }} />
        </div>
        <p className="mt-3 text-sm text-stone-600">
          {mode === "cathode"
            ? `Cathode-biased (class A) amps typically idle at ${lo}–${hi}% of max dissipation.`
            : `Fixed-bias push-pull amps typically idle at ${lo}–${hi}% of max. ${lo}% ≈ ${targetMa(lo).toFixed(0)} mA, ${hi}% ≈ ${targetMa(hi).toFixed(0)} mA per tube at this plate voltage.`}
        </p>
      </div>
    </div>
  );
}
