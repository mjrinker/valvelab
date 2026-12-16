"use client";

import type { Schematic } from "@/lib/schematic/types";
import { usePrefs } from "@/lib/prefs";
import { buildBom, supplierLinks } from "@/lib/knowledge";
import { SYMBOLS } from "@/lib/schematic/symbols";

/** Bill of materials generated from a schematic, with supplier search links. */
export default function BomTable({ schematic }: { schematic: Schematic }) {
  const prefs = usePrefs();
  const bom = buildBom(schematic, prefs);
  if (!bom.length) return <p className="text-sm text-stone-500">No components yet.</p>;
  return (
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
  );
}
