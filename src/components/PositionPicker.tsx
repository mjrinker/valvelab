"use client";

import type { ReactNode } from "react";

/** A switch with several positions. */
export default function PositionPicker({ label, options, value, onChange, mark }: { label: string; options: string[]; value: number; onChange: (v: number) => void; mark?: ReactNode }) {
  return (
    <label className="flex items-center gap-1.5 rounded-full border border-stone-300 bg-white py-1 pl-3 pr-2">
      <span>
        {label}
        {mark}
      </span>
      <select value={Math.min(options.length - 1, Math.max(0, value))} onChange={(e) => onChange(Number(e.target.value))} className="max-w-40 rounded border border-stone-300 bg-white px-1">
        {options.map((o, i) => (
          <option key={i} value={i}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
