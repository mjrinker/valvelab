"use client";

import { boxes, cabName, fromBoxes, MAX_CABS, MAX_SPEAKERS, PORT_RANGE, portTuning, speakerModel, SPEAKERS, type Box, type Cab } from "@/lib/sim/speakers";
import { ORIGINALLY, type OriginalCab } from "@/lib/sim/original-cabs";

const SIZES = [...new Set(SPEAKERS.map((s) => s.size))];
const describe = (c: Cab) =>
  boxes(c)
    .map((b) => [b.back, b.back === "ported" ? portTuning(b) : "", ...[...b.speakers].sort()].join())
    .join(";");
const same = (a: Cab, b: Cab) => describe(a) === describe(b);
const box = "rounded border border-stone-300 bg-white px-2 py-1";

/** One cabinet: how many speakers, which one in each position, and its back. */
function CabinetFields({ cab, name, narrow, onChange }: { cab: Box; name: string; narrow: boolean; onChange: (b: Box) => void }) {
  const setCount = (n: number) => onChange({ ...cab, speakers: Array.from({ length: n }, (_, i) => cab.speakers[i] ?? cab.speakers[cab.speakers.length - 1]) });
  const setOne = (i: number, id: string) => onChange({ ...cab, speakers: cab.speakers.map((s, k) => (k === i ? id : s)) });
  const of = name ? `${name}: ` : "";
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2">
          <span className={name ? "text-stone-600" : "font-semibold"}>Speakers</span>
          <select aria-label={`${of}Number of speakers`} value={cab.speakers.length} onChange={(e) => setCount(Number(e.target.value))} className={box}>
            {Array.from({ length: MAX_SPEAKERS }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          {!name && <span className="text-stone-600">Cabinet</span>}
          <select aria-label={`${of}Cabinet back`} value={cab.back} onChange={(e) => onChange({ ...cab, back: e.target.value as Box["back"] })} className={box}>
            <option value="open">Open back</option>
            <option value="closed">Closed back</option>
            <option value="ported">Ported</option>
          </select>
        </label>
        {cab.back === "ported" && (
          <label className="flex items-center gap-2">
            <span className="text-stone-600">Port tuned to</span>
            <input type="range" aria-label={`${of}Port tuning`} min={PORT_RANGE[0]} max={PORT_RANGE[1]} step={5} value={portTuning(cab)} onChange={(e) => onChange({ ...cab, port: Number(e.target.value) })} className="w-28" />
            <span className="w-12 tabular-nums">{portTuning(cab)}Hz</span>
          </label>
        )}
      </div>
      <div className={`grid gap-2 ${narrow ? "" : "sm:grid-cols-2"}`}>
        {cab.speakers.map((id, i) => (
          <label key={i} className="flex min-w-0 items-center gap-2">
            <span className="w-4 shrink-0 text-right text-stone-500">{i + 1}</span>
            <select aria-label={`${of}Speaker ${i + 1}`} value={speakerModel(id).id} onChange={(e) => setOne(i, e.target.value)} className={`${box} min-w-0 flex-1`}>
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
    </div>
  );
}

/** The cabinets the amp plays through. */
export default function SpeakerPicker({ cab, original, onChange, narrow = false }: { cab: Cab; original: OriginalCab | null; onChange: (c: Cab) => void; narrow?: boolean }) {
  const all = boxes(cab);
  const several = all.length > 1;
  const set = (next: Box[]) => onChange(fromBoxes(next));
  return (
    <div className={`space-y-2 text-sm ${narrow ? "pt-2" : "rounded-lg border border-stone-200 p-3"}`}>
      {all.map((b, i) => (
        <div key={i} className={several ? "space-y-2 border-b border-stone-200 pb-3" : ""}>
          {several && (
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">Cabinet {i + 1}</span>
              <button type="button" aria-label={`Remove cabinet ${i + 1}`} onClick={() => set(all.filter((_, k) => k !== i))} className="text-stone-600 underline hover:text-stone-900">
                Remove
              </button>
            </div>
          )}
          <CabinetFields cab={b} name={several ? `Cabinet ${i + 1}` : ""} narrow={narrow} onChange={(x) => set(all.map((y, k) => (k === i ? x : y)))} />
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {all.length < MAX_CABS && (
          <button type="button" onClick={() => set([...all, { ...all[all.length - 1] }])} className="rounded border border-stone-300 px-2 py-1 hover:bg-stone-100">
            + Add a cabinet
          </button>
        )}
        {several && <span className="text-xs text-stone-500">All play at once, each getting an equal part of the amp’s power.</span>}
      </div>
      {original && (
        <p className="text-stone-600">
          {ORIGINALLY[original.how]}: {cabName(original.cab)}.{" "}
          {!same(cab, original.cab) && (
            <button type="button" onClick={() => onChange(original.cab)} className="font-medium underline hover:text-stone-900">
              Use the original
            </button>
          )}
        </p>
      )}
      {all.some((b) => b.speakers.some((id) => speakerModel(id).est)) && <p className="text-xs text-stone-500">* Some of its specs are estimated from similar speakers.</p>}
    </div>
  );
}
