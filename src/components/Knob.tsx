"use client";

import type { ReactNode } from "react";

/** A 0–10 control. */
export default function Knob({ label, value, onChange, mark }: { label: string; value: number; onChange: (v: number) => void; mark?: ReactNode }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="w-28 shrink-0 truncate text-stone-600" title={label}>
        {label}
        {mark}
      </span>
      <input type="range" min={0} max={10} step={0.5} value={value} onChange={(e) => onChange(Number(e.target.value))} className="min-w-0 flex-1 accent-amber-600" />
      <span className="w-8 text-right tabular-nums">{value}</span>
    </label>
  );
}
