"use client";

import { useState } from "react";
import type { PartReview } from "@/lib/reviews";

/** Shows how a maintainer dealt with a reported issue. */
export function ResolutionBadge({ review }: { review: PartReview }) {
  if (review.status !== "issue") return null;
  if (!review.resolution)
    return <div className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Open: waiting for a maintainer</div>;
  return (
    <div
      className={`mt-1 rounded-md border px-2 py-1 text-xs ${review.resolution === "fixed" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-stone-200 bg-stone-50 text-stone-700"}`}
    >
      <span className="font-semibold">{review.resolution === "fixed" ? "✓ Fixed by a maintainer" : "Declined by a maintainer"}</span>
      {review.resolved_at && ` · ${new Date(review.resolved_at).toLocaleDateString()}`}
      {review.resolution_note && <div className="whitespace-pre-wrap">{review.resolution_note}</div>}
    </div>
  );
}

/** Maintainer controls on one reported issue. */
export function ResolveControls({
  review,
  onResolve,
}: {
  review: PartReview;
  onResolve: (resolution: "fixed" | "declined" | null, note: string) => Promise<unknown>;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (review.status !== "issue") return null;
  const act = async (r: "fixed" | "declined" | null) => {
    setBusy(true);
    await onResolve(r, note);
    setBusy(false);
    setNote("");
  };
  if (review.resolution)
    return (
      <button disabled={busy} onClick={() => act(null)} className="mt-1 text-xs text-stone-600 underline">
        Reopen
      </button>
    );
  return (
    <div className="mt-2 space-y-1 rounded-md border border-dashed border-stone-300 p-2">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">Maintainer</div>
      <input
        value={note}
        maxLength={2000}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note for the reporter (optional)"
        className="w-full rounded border border-stone-300 bg-white px-2 py-1 text-xs"
      />
      <div className="flex gap-2">
        <button disabled={busy} onClick={() => act("fixed")} className="rounded bg-emerald-700 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">
          Mark fixed
        </button>
        <button disabled={busy} onClick={() => act("declined")} className="rounded border border-stone-300 bg-white px-2 py-1 text-xs font-semibold hover:bg-stone-100 disabled:opacity-50">
          Decline
        </button>
      </div>
    </div>
  );
}
