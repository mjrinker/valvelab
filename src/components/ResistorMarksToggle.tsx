"use client";

import { setPrefs, usePrefs } from "@/lib/prefs";
import { useAuth } from "./AuthProvider";

/** Wiring diagrams: resistors with their colour bands, or with the value written on them. Remembered per reader. */
export default function ResistorMarksToggle() {
  const { resistorMarks } = usePrefs();
  const { user } = useAuth();
  return (
    <div role="group" aria-label="Resistor markings" className="flex items-center rounded-full border border-stone-300 bg-white p-0.5 text-sm">
      <span className="pl-2.5 pr-1 text-stone-500">Resistors</span>
      {(
        [
          ["bands", "Color code"],
          ["value", "Values"],
        ] as const
      ).map(([v, label]) => (
        <button
          key={v}
          onClick={() => setPrefs({ resistorMarks: v }, user?.id)}
          aria-pressed={resistorMarks === v}
          className={`rounded-full px-2.5 py-0.5 font-medium ${resistorMarks === v ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
