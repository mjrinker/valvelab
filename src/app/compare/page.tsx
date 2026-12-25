import { Suspense } from "react";
import type { Metadata } from "next";
import CompareTabs from "@/components/CompareTabs";
import CompareView from "@/components/CompareView";

export const metadata: Metadata = {
  title: "Compare schematics",
  description: "See what changed between two tube-amp schematics: parts, values and connections.",
};

export default function ComparePage() {
  return (
    <div className="space-y-4">
      <CompareTabs on="schematics" />
      <div>
        <h1 className="text-3xl font-black tracking-tight">Compare schematics</h1>
        <p className="mt-1 max-w-3xl text-sm text-stone-600">
          Pick any two: your designs, catalog amps or exported files. They&apos;re compared as circuits, so moving or redrawing a part doesn&apos;t
          count, but connecting it somewhere else does.
        </p>
      </div>
      <Suspense fallback={<p className="text-stone-500">Loading…</p>}>
        <CompareView />
      </Suspense>
    </div>
  );
}
