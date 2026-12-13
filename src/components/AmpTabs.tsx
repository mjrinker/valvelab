"use client";

import { useEffect, useState } from "react";
import type { AmpEntry } from "@/data/types";
import { buildBom, supplierLinks } from "@/lib/knowledge";
import { SYMBOLS } from "@/lib/schematic/symbols";
import SchematicViewer from "./SchematicViewer";
import BiasCalculator from "./BiasCalculator";

const TABS = ["Schematic", "Build guide", "Parts", "Biasing", "Mods"] as const;
type Tab = (typeof TABS)[number];

export default function AmpTabs({ amp }: { amp: AmpEntry }) {
  const [tab, setTab] = useState<Tab>("Schematic");
  return (
    <div>
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-stone-300">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap px-4 py-2 text-sm font-semibold border-b-2 -mb-px ${tab === t ? "border-amber-600 text-stone-900" : "border-transparent text-stone-500 hover:text-stone-800"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Schematic" && <SchematicViewer schematic={amp.schematic} editHref={`/editor?from=${amp.slug}`} />}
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
          {amp.mods.map((m) => (
            <div key={m.title} className="rounded-lg border border-stone-200 bg-white p-4">
              <h3 className="font-bold">{m.title}</h3>
              <p className="mt-1 text-sm text-stone-600">{m.body}</p>
            </div>
          ))}
          <p className="text-sm text-stone-500 md:col-span-2">
            Want to try one? Open the schematic in the editor, make the change, and save it to My designs.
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
  const bom = buildBom(amp.schematic);
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-3 py-2">Qty</th>
              <th className="px-3 py-2">Part</th>
              <th className="px-3 py-2">Refs</th>
              <th className="px-3 py-2">Find it</th>
            </tr>
          </thead>
          <tbody>
            {bom.map((l) => (
              <tr key={`${l.kind}${l.value}${l.rating}`} className="border-t border-stone-100 align-top">
                <td className="px-3 py-2 font-bold">{l.qty}</td>
                <td className="px-3 py-2">
                  <div className="font-semibold">{l.value} <span className="font-normal text-stone-500">{l.rating}</span></div>
                  <div className="text-xs text-stone-500">{SYMBOLS[l.kind].name}</div>
                </td>
                <td className="px-3 py-2 text-stone-600">{l.refs.join(", ")}</td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    {supplierLinks(l).map((s) => (
                      <a key={s.name} href={s.url} target="_blank" rel="noreferrer" className="rounded-full border border-stone-300 px-2 py-0.5 text-xs hover:bg-stone-100">
                        {s.name} ↗
                      </a>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
