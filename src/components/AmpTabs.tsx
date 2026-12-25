"use client";

import { useEffect, useState } from "react";
import type { AmpEntry } from "@/data/types";
import BomTable from "./BomTable";
import SchematicViewer from "./SchematicViewer";
import BiasCalculator from "./BiasCalculator";
import AmpListen from "./AmpListen";
import { withMods } from "@/lib/schematic/mods";

const TABS = ["Schematic", "Wiring", "Listen", "Build guide", "Parts", "Biasing", "Mods"] as const;
type Tab = (typeof TABS)[number];

/** Amps that can be played live: checked to run comfortably within real time. */
const LIVE_AMPS = new Set(["fender-champ-5f1"]);

export default function AmpTabs({ amp, revision }: { amp: AmpEntry; revision: number }) {
  const [tab, setTab] = useState<Tab>("Schematic");
  // Mods (by index) switched on in the schematic view; shared with the Mods tab.
  const [on, setOn] = useState<number[]>([]);
  const toggle = (i: number) => setOn((xs) => (xs.includes(i) ? xs.filter((x) => x !== i) : [...xs, i]));
  const togglable = amp.mods.map((m, i) => (m.patch ? i : -1)).filter((i) => i >= 0);
  const modded = (tab === "Schematic" || tab === "Listen") && on.length > 0;
  const modToggles = togglable.length > 0 && (
    <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold text-stone-600">Mods:</span>
      {togglable.map((i) => (
        <label
          key={i}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 ${on.includes(i) ? "border-amber-500 bg-amber-50 text-amber-900" : "border-stone-300 bg-white"}`}
        >
          <input type="checkbox" checked={on.includes(i)} onChange={() => toggle(i)} className="accent-amber-600" />
          {amp.mods[i].title}
        </label>
      ))}
    </div>
  );
  return (
    <div>
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-stone-300">
        {TABS.filter((t) => (t !== "Wiring" || amp.layout) && (t !== "Mods" || amp.mods.length > 0)).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap px-4 py-2 text-sm font-semibold border-b-2 -mb-px ${tab === t ? "border-amber-600 text-stone-900" : "border-transparent text-stone-500 hover:text-stone-800"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {(tab === "Schematic" || tab === "Listen") && modToggles}
      {tab === "Wiring" && on.length > 0 && <p className="mb-3 text-sm text-stone-500">The wiring diagram shows the stock circuit; mods are drawn on the Schematic tab.</p>}
      {(tab === "Schematic" || tab === "Wiring") && (
        <SchematicViewer
          key={`${tab}:${modded ? on.join(",") : ""}`}
          schematic={modded ? withMods(amp.schematic, amp.mods, on) : amp.schematic}
          layout={amp.layout}
          initialView={tab === "Wiring" ? "layout" : "schematic"}
          editHref={`/editor?from=${amp.slug}${on.length ? `&mods=${on.join(",")}` : ""}`}
          // Reviews and maintainer edits apply to the stock circuit only.
          reviewSlug={modded ? undefined : amp.slug}
          catalog={modded ? undefined : { amp, revision }}
        />
      )}
      {tab === "Listen" && <AmpListen key={on.join(",")} schematic={modded ? withMods(amp.schematic, amp.mods, on) : amp.schematic} name={amp.name} slug={amp.slug} stockTubes={amp.specs.powerTubes} live={LIVE_AMPS.has(amp.slug)} compareKey={`amp:${amp.slug}`} mods={on.map((i) => amp.mods[i].title)} />}
      {tab === "Build guide" && <BuildGuide amp={amp} />}
      {tab === "Parts" && <Parts amp={amp} />}
      {tab === "Biasing" && (
        <div className="max-w-3xl space-y-4">
          <p className="text-stone-700">{amp.biasing.summary}</p>
          <ol className="list-decimal pl-6 space-y-1.5 text-stone-700">
            {amp.biasing.steps.map((s) => <li key={s}>{s}</li>)}
          </ol>
          <div className="rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-800">
            <strong>⚠ Measuring live:</strong> keep one hand in your pocket, clip the meter’s black lead to chassis ground
            before you power up, and probe with one hand only.
          </div>
          <BiasCalculator defaultTube={amp.biasing.tube} defaultMode={amp.biasing.method} defaultRk={amp.biasing.cathodeResistor} />
        </div>
      )}
      {tab === "Mods" && (
        <div className="grid gap-3 md:grid-cols-2 max-w-5xl">
          {amp.mods.map((m, i) => (
            <div key={m.title} className={`rounded-lg border bg-white p-4 ${on.includes(i) ? "border-amber-400" : "border-stone-200"}`}>
              <h3 className="font-bold">{m.title}</h3>
              <p className="mt-1 text-sm text-stone-600">{m.body}</p>
              {m.patch && (
                <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={on.includes(i)} onChange={() => toggle(i)} className="accent-amber-600" />
                  Show on the schematic
                </label>
              )}
            </div>
          ))}
          <p className="text-sm text-stone-500 md:col-span-2">
            {togglable.length
              ? "Switch mods on here or above the schematic. “Open a copy in the editor” takes the switched-on mods with it, and you can toggle them there too."
              : "Want to try one? Open the schematic in the editor, make the change, and save it to My designs."}
          </p>
        </div>
      )}
    </div>
  );
}

function BuildGuide({ amp }: { amp: AmpEntry }) {
  const key = `valvelab.progress.${amp.slug}`;
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage after mount
      setDone(JSON.parse(localStorage.getItem(key) ?? "[]"));
    } catch {}
  }, [key]);
  const toggle = (i: number) => {
    const next = done.includes(i) ? done.filter((d) => d !== i) : [...done, i];
    setDone(next);
    localStorage.setItem(key, JSON.stringify(next));
  };
  return (
    <div className="max-w-3xl">
      <div className="mb-4 text-sm text-stone-600">
        Progress: <strong>{done.length}</strong> / {amp.buildGuide.length} steps. Your progress is saved in this browser.
      </div>
      <ol className="space-y-3">
        {amp.buildGuide.map((s, i) => (
          <li key={s.title} className={`rounded-lg border bg-white p-4 ${done.includes(i) ? "border-emerald-300 opacity-70" : "border-stone-200"}`}>
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={done.includes(i)} onChange={() => toggle(i)} className="mt-1.5 h-4 w-4 accent-emerald-600" />
              <div>
                <h3 className="font-bold">
                  <span className="text-stone-400 mr-1">{i + 1}.</span> {s.title}
                </h3>
                <p className="mt-1 text-sm text-stone-700">{s.body}</p>
                {s.warning && <p className="mt-2 rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-800">⚠ {s.warning}</p>}
              </div>
            </label>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Parts({ amp }: { amp: AmpEntry }) {
  return (
    <div className="space-y-6 max-w-5xl">
      <BomTable schematic={amp.schematic} />
      <div>
        <h3 className="font-bold mb-2">Also needed (not on the schematic)</h3>
        <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm text-stone-700 list-disc pl-5">
          {amp.extraBom.map((e) => <li key={e.item}>{e.qty > 1 ? `${e.qty}× ` : ""}{e.item}</li>)}
        </ul>
      </div>
      <p className="text-sm text-stone-500">
        Kit suppliers (Mojotone, Weber, Amplified Parts, Tube Depot and others) sell complete parts kits for many classic circuits. Buying a kit is often
        the easiest way to get the chassis, board and transformers right.
      </p>
    </div>
  );
}
