"use client";

import { LOOK_OPTIONS, setPrefs, usePrefs, type PartLooks } from "@/lib/prefs";
import { useAuth } from "./AuthProvider";

const LABELS: Record<keyof PartLooks, string> = {
  lookResistor: "Resistors",
  lookFilm: "Film caps",
  lookEcap: "Electrolytics",
  lookJack: "Jacks",
};

/** How parts look in wiring diagrams; the same setting as on the Preferences page. */
export default function PartLooksPicker({ className = "", inline = true }: { className?: string; inline?: boolean }) {
  const prefs = usePrefs();
  const { user } = useAuth();
  const body = (
    <div className="grid gap-2 sm:grid-cols-2">
      {(Object.keys(LABELS) as (keyof PartLooks)[]).map((k) => (
        <label key={k} className="block text-sm">
          <span className="text-xs font-bold uppercase text-stone-500">{LABELS[k]}</span>
          <select
            value={prefs[k]}
            onChange={(e) => setPrefs({ [k]: e.target.value } as Partial<PartLooks>, user?.id)}
            className="mt-0.5 w-full rounded-md border border-stone-300 bg-white px-2 py-1"
          >
            {LOOK_OPTIONS[k].map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
  if (!inline) return <div className={className}>{body}</div>;
  return (
    <details className={`rounded-md border border-stone-200 bg-white p-2 text-sm ${className}`}>
      <summary className="cursor-pointer select-none font-semibold">Parts look</summary>
      <p className="mb-2 mt-1 text-xs text-stone-500">How resistors, caps and jacks are drawn here. Saved with your preferences.</p>
      {body}
    </details>
  );
}
