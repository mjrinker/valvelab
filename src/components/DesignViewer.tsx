"use client";

import { useState } from "react";
import Link from "next/link";
import { getAmpSummary } from "@/data/catalog-client";
import SchematicViewer from "./SchematicViewer";
import BomTable from "./BomTable";
import AmpListen from "./AmpListen";
import DesignStatus from "./DesignStatus";
import { KeepOffline } from "./OfflinePanel";
import { useDesign } from "./useDesign";
import PromoteToCatalog from "./PromoteToCatalog";
import { useAuth } from "./AuthProvider";
import { useIsAdmin } from "@/lib/reviews";

export default function DesignViewer({ id }: { id: string }) {
  const state = useDesign(id);
  const [tab, setTab] = useState<"Schematic" | "Listen" | "Parts">("Schematic");
  const { user } = useAuth();
  const isAdmin = useIsAdmin(user?.id);
  if (state.status !== "ok") return <DesignStatus state={state} />;
  const d = state.design;
  const base = d.basedOn ? getAmpSummary(d.basedOn) : undefined;

  return (
    <div className="space-y-4">
      <div>
        <Link href="/designs" className="text-sm text-stone-500 hover:underline">← My designs</Link>
        <h1 className="text-3xl font-black tracking-tight">{d.name}</h1>
        <p className="text-sm text-stone-500">
          Updated {new Date(d.updatedAt).toLocaleString()}
          {d.basedOn && (
            <>
              {" · based on "}
              {base ? <Link href={`/amps/${base.slug}`} className="underline">{base.name}</Link> : d.basedOn}
            </>
          )}
          {" · "}
          <Link href={`/compare?${base ? `a=amp:${base.slug}&` : ""}b=design:${d.id}`} className="underline">
            {base ? "See what’s changed from the original" : "Compare with another schematic"}
          </Link>
        </p>
        <div className="mt-2"><KeepOffline design={d} /></div>
        {isAdmin && (
          <div className="mt-3">
            <PromoteToCatalog key={d.id} design={d} />
          </div>
        )}
      </div>
      <div className="flex gap-1 border-b border-stone-300">
        {(["Schematic", "Listen", "Parts"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px ${tab === t ? "border-amber-600 text-stone-900" : "border-transparent text-stone-500 hover:text-stone-800"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Schematic" ? (
        <SchematicViewer schematic={d.schematic} editHref={`/editor?id=${d.id}`} editLabel="Edit" />
      ) : tab === "Listen" ? (
        <AmpListen schematic={d.schematic} name={d.name} slug={d.basedOn} stockTubes={base?.powerTubes} compareKey={`design:${d.id}`} />
      ) : (
        <div className="max-w-5xl">
          <BomTable schematic={d.schematic} />
        </div>
      )}
    </div>
  );
}
