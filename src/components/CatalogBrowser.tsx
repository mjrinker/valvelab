"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useOfflineApp } from "@/lib/offline/app";
import { useOnline } from "@/lib/offline/net";
import { KeepAmpOffline } from "./OfflinePanel";
import type { AmpSummary } from "@/data/types";

const ORDER = ["Fender", "Marshall", "Vox", "Weber", "Gibson"];
const rank = (m: string) => (ORDER.includes(m) ? ORDER.indexOf(m) : ORDER.length);

/** The catalog. Without a connection, only the amps kept on this device. */
export default function CatalogBrowser({ amps: all, saved = false }: { amps: AmpSummary[]; /** This page came from the device, as the site couldn't be reached */ saved?: boolean }) {
  const online = useOnline() && !saved;
  const kept = useOfflineApp().amps;
  const amps = useMemo(() => (online ? all : all.filter((a) => kept?.[a.slug] !== undefined)), [all, online, kept]);
  const [q, setQ] = useState("");
  const [maker, setMaker] = useState<string>("All");

  const makers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of amps) counts.set(a.maker, (counts.get(a.maker) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]));
  }, [amps]);

  const groups = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = amps.filter((a) => {
      if (maker !== "All" && a.maker !== maker) return false;
      const hay = `${a.maker} ${a.family} ${a.name} ${a.code ?? ""} ${a.era} ${a.powerTubes} ${a.years ?? ""}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
    const byMaker = new Map<string, Map<string, AmpSummary[]>>();
    for (const a of hits) {
      const fam = byMaker.get(a.maker) ?? new Map<string, AmpSummary[]>();
      fam.set(a.family, [...(fam.get(a.family) ?? []), a]);
      byMaker.set(a.maker, fam);
    }
    return [...byMaker.entries()]
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]))
      .map(([m, fams]) => ({ maker: m, families: [...fams.entries()].sort((a, b) => a[0].localeCompare(b[0])), count: [...fams.values()].flat().length }));
  }, [q, maker, amps]);

  const total = groups.reduce((n, g) => n + g.count, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search: model, circuit code, tube, era… (e.g. 5E3, EL84, blackface)"
          className="w-full sm:w-[28rem] rounded-lg border border-stone-300 bg-white px-4 py-2.5"
          aria-label="Search the catalog"
        />
        <select value={maker} onChange={(e) => setMaker(e.target.value)} className="rounded-lg border border-stone-300 bg-white px-3 py-2.5" aria-label="Manufacturer">
          <option value="All">All makers ({amps.length})</option>
          {makers.map(([m, n]) => (
            <option key={m} value={m}>
              {m} ({n})
            </option>
          ))}
        </select>
        <span className="text-sm text-stone-500">{total} circuit{total === 1 ? "" : "s"}</span>
      </div>

      {!online && amps.length > 0 && <p className="text-sm text-stone-500">Only the amps kept on this device are shown while you’re offline.</p>}
      {groups.length === 0 && (
        <p className="text-stone-500">
          {!online && !amps.length ? "No catalog amps are kept on this device. When you’re online, use “Keep offline” on the ones you want." : "No circuits match that search."}
        </p>
      )}

      {groups.map((g) => (
        <section key={g.maker}>
          <h3 className="text-xl font-black mb-3">
            {g.maker} <span className="text-sm font-normal text-stone-500">{g.count}</span>
          </h3>
          <div className="space-y-4">
            {g.families.map(([family, amps]) => (
              <div key={family}>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-500">{family}</h4>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {amps
                    .sort((a, b) => (a.years ?? "").localeCompare(b.years ?? "") || a.name.localeCompare(b.name))
                    .map((a) => (
                      <div key={a.slug} className="group relative rounded-xl border border-stone-200 bg-white p-4 shadow-sm hover:shadow-md hover:border-amber-400 transition">
                        <div className="flex items-start justify-between gap-2">
                          {/* the link covers the whole card, under the button */}
                          <Link href={`/amps/${a.slug}`} className="font-bold group-hover:text-amber-700 after:absolute after:inset-0 after:rounded-xl">{a.name}</Link>
                          {a.verification === "needs-review" ? <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Needs review</span> : <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">✓ Verified</span>}
                        </div>
                        <div className="text-xs text-stone-500">
                          {[a.years, a.era].filter(Boolean).join(" · ")}
                        </div>
                        <div className="mt-2 flex items-end justify-between gap-2">
                        <div className="flex flex-wrap gap-1 text-[11px]">
                          <span className="rounded bg-stone-100 px-1.5 py-0.5">{a.power}</span>
                          <span className="rounded bg-stone-100 px-1.5 py-0.5">{a.powerTubes}</span>
                          <span className="rounded bg-stone-100 px-1.5 py-0.5">{a.bias} bias</span>
                          {a.hasLayout && <span className="rounded bg-emerald-50 text-emerald-800 px-1.5 py-0.5">wiring layout</span>}
                        </div>
                        <div className="relative z-10 shrink-0"><KeepAmpOffline slug={a.slug} name={a.name} /></div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
