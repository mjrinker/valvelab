import { Suspense } from "react";
import type { Metadata } from "next";
import CompareTabs from "@/components/CompareTabs";
import SoundCompare from "@/components/SoundCompare";

export const metadata: Metadata = {
  title: "Compare sounds",
  description: "Play one guitar recording through up to four tube amps and switch between them as it plays.",
};

export default function CompareSoundPage() {
  return (
    <div className="space-y-4">
      <CompareTabs on="sound" />
      <div>
        <h1 className="text-3xl font-black tracking-tight">Compare sounds</h1>
        <p className="mt-1 max-w-3xl text-sm text-stone-600">
          Play one guitar recording through up to four amps, simulated part by part, and switch between them while it plays. Use catalog amps, your own
          designs, or the same amp twice with different settings or mods.
        </p>
      </div>
      <Suspense fallback={<p className="text-stone-500">Loading…</p>}>
        <SoundCompare />
      </Suspense>
    </div>
  );
}
