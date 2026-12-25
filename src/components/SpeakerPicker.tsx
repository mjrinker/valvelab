"use client";

import { cabName, MAX_SPEAKERS, speakerModel, SPEAKERS, type Cab } from "@/lib/sim/speakers";

const SIZES = [...new Set(SPEAKERS.map((s) => s.size))];
const same = (a: Cab, b: Cab) => a.back === b.back && [...a.speakers].sort().join() === [...b.speakers].sort().join();

/** How many speakers, which one in each position, and an open or closed back. */
export default function SpeakerPicker({ cab, original, onChange, narrow = false }: { cab: Cab; original: { cab: Cab; sure: boolean } | null; onChange: (c: Cab) => void; narrow?: boolean }) {
  const setCount = (n: number) => onChange({ ...cab, speakers: Array.from({ length: n }, (_, i) => cab.speakers[i] ?? cab.speakers[cab.speakers.length - 1]) });
  const setOne = (i: number, id: string) => onChange({ ...cab, speakers: cab.speakers.map((s, k) => (k === i ? id : s)) });
  const box = "rounded border border-stone-300 bg-white px-2 py-1";
  return (
    <div className={`space-y-2 text-sm ${narrow ? "pt-2" : "rounded-lg border border-stone-200 p-3"}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2">
          <span className="font-semibold">Speakers</span>
          <select aria-label="Number of speakers" value={cab.speakers.length} onChange={(e) => setCount(Number(e.target.value))} className={box}>
            {Array.from({ length: MAX_SPEAKERS }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="text-stone-600">Cabinet</span>
          <select aria-label="Cabinet back" value={cab.back} onChange={(e) => onChange({ ...cab, back: e.target.value as Cab["back"] })} className={box}>
            <option value="open">Open back</option>
            <option value="closed">Closed back</option>
          </select>
        </label>
      </div>
      <div className={`grid gap-2 ${narrow ? "" : "sm:grid-cols-2"}`}>
        {cab.speakers.map((id, i) => (
          <label key={i} className="flex min-w-0 items-center gap-2">
            <span className="w-4 shrink-0 text-right text-stone-500">{i + 1}</span>
            <select aria-label={`Speaker ${i + 1}`} value={speakerModel(id).id} onChange={(e) => setOne(i, e.target.value)} className={`${box} min-w-0 flex-1`}>
              {SIZES.map((size) => (
                <optgroup key={size} label={`${size}″`}>
                  {SPEAKERS.filter((s) => s.size === size).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id === "f6" ? s.name : `${s.size}″ ${s.name}`}
                      {s.est ? " *" : ""}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        ))}
      </div>
      {original && (
        <p className="text-stone-600">
          {original.sure ? "Originally" : "Originally, as far as we know"}: {cabName(original.cab)}.{" "}
          {!same(cab, original.cab) && (
            <button type="button" onClick={() => onChange(original.cab)} className="font-medium underline hover:text-stone-900">
              Use the original
            </button>
          )}
        </p>
      )}
      {cab.speakers.some((id) => speakerModel(id).est) && <p className="text-xs text-stone-500">* Some of its specs are estimated from similar speakers.</p>}
    </div>
  );
}
