import { Suspense } from "react";
import type { Metadata } from "next";
import OfflineShell from "@/components/OfflineShell";

export const metadata: Metadata = { title: "ValveLab", robots: { index: false } };

/** Saved on the device and shown in place of other pages when there's no connection (public/sw.js). */
export default function OfflinePage() {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading…</p>}>
      <OfflineShell />
    </Suspense>
  );
}
