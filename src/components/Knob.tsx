"use client";

import type { ReactNode } from "react";
import { usePrefs } from "@/lib/prefs";
import { capAt, formatFarads } from "@/lib/schematic/format";

/** A 0–10 control. */
export default function Knob({ label, value, onChange, mark, farads }: { label: string; value: number; onChange: (v: number) => void; mark?: ReactNode; /** A variable capacitor's range: shows its value rather than 0–10 */ farads?: [number, number] }) {
  const prefs = usePrefs();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="w-28 shrink-0 truncate text-stone-600" title={label}>
        {label}
        {mark}
      </span>
      <input type="range" min={0} max={10} step={0.5} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={farads && formatFarads(capAt(farads, value), prefs.caps)} className="min-w-0 flex-1 accent-amber-600" />
      <span className={`${farads ? "w-16" : "w-8"} text-right tabular-nums`}>{farads ? formatFarads(capAt(farads, value), prefs.caps) : value}</span>
    </label>
  );
}
