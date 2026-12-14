"use client";

import { panelLabel } from "@/lib/schematic/panel";
import { useState } from "react";
import type { Part } from "@/lib/schematic/types";
import type { AmpEntry } from "@/data/types";
import { useCatalogEdit, type CatalogRef } from "@/lib/catalog-edit";
import { isOpenIssue, type PartReview } from "@/lib/reviews";

const FIELDS = [
  ["ref", "Reference"],
  ["value", "Value"],
  ["rating", "Rating"],
  ["panel", "Panel label"],
] as const;

/** Maintainer-only: edit one part of a live catalog entry, or apply a reviewer's suggestion. */
export default function AdminPartEditor({ catalog, part, reviews }: { catalog: CatalogRef; part: Part; reviews: PartReview[] }) {
  const edit = useCatalogEdit(catalog);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ ref: part.ref ?? "", value: part.value ?? "", rating: part.rating ?? "", panel: panelLabel(part) ?? "", role: part.role ?? "" });
  const applicable = reviews.filter((r) => isOpenIssue(r) && (r.field === "value" || r.field === "rating") && r.suggestion?.trim());

  if (!edit.editable)
    return <p className="text-xs text-stone-500">Editing is available once this entry is served from the database.</p>;

  const save = async () => {
    const entry: AmpEntry = structuredClone(catalog.amp);
    const p = entry.schematic.parts.find((x) => x.id === part.id);
    if (!p) return;
    const changes: string[] = [];
    for (const k of ["ref", "value", "rating", "panel", "role"] as const) {
      const next = draft[k].trim();
      const current = k === "panel" ? (panelLabel(p) ?? "") : (p[k] ?? "");
      if (current === next) continue;
      if (k === "panel") {
        changes.push(`panel label ${current || "(none)"} → ${next || "(none)"}`);
        p.panel = next; // "" hides a label derived from the description
        continue;
      }
      changes.push(k === "role" ? "description" : `${k} ${p[k] || "(none)"} → ${next || "(none)"}`);
      if (next) p[k] = next;
      else delete p[k];
    }
    if (!changes.length) return setOpen(false);
    if (await edit.save(entry, `${part.ref || part.id}: ${changes.join(", ")}`)) setOpen(false);
  };

  return (
    <div className="space-y-2 rounded-md border border-dashed border-amber-400 p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">Maintainer · catalog r{catalog.revision}</div>
      {applicable.map((r) => (
        <button
          key={r.id}
          disabled={edit.busy}
          onClick={() => edit.applySuggestion(r.id)}
          className="block w-full rounded-md bg-emerald-700 px-3 py-1.5 text-left text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          Apply {r.profiles?.display_name ?? "reviewer"}&apos;s fix: {r.field} {part[r.field as "value" | "rating"] || "(none)"} → {r.suggestion}
        </button>
      ))}
      {open ? (
        <div className="space-y-1.5">
          {FIELDS.map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 text-xs">
              <span className="w-20 font-semibold">{label}</span>
              <input
                value={draft[k]}
                onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
                className="flex-1 rounded border border-stone-300 bg-white px-2 py-1 text-sm"
              />
            </label>
          ))}
          <label className="block text-xs">
            <span className="font-semibold">What it does</span>
            <textarea
              value={draft.role}
              rows={3}
              onChange={(e) => setDraft({ ...draft, role: e.target.value })}
              className="mt-0.5 w-full rounded border border-stone-300 bg-white px-2 py-1 text-sm"
            />
          </label>
          <div className="flex gap-2">
            <button disabled={edit.busy} onClick={save} className="rounded-md bg-stone-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-stone-700 disabled:opacity-50">
              {edit.busy ? "Saving…" : "Save to catalog"}
            </button>
            <button onClick={() => setOpen(false)} className="rounded-md border border-stone-300 px-3 py-1.5 text-sm">
              Cancel
            </button>
          </div>
          <p className="text-[11px] text-stone-500">Wiring changes: use “Open a copy in the editor”, then “Save to catalog”.</p>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="text-sm font-semibold text-amber-800 underline">
          Edit this part
        </button>
      )}
      {edit.error && <p className="text-xs text-red-700">{edit.error}</p>}
    </div>
  );
}

/** Maintainer-only: flip an entry between "needs review" and "verified". */
export function AdminVerifyToggle({ catalog, approvals, openIssues }: { catalog: CatalogRef; approvals: number; openIssues: number }) {
  const edit = useCatalogEdit(catalog);
  if (!edit.editable) return null;
  const verified = catalog.amp.verification === "verified";
  return (
    <div className="space-y-1 rounded-md border border-dashed border-amber-400 p-3 text-sm">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">Maintainer · catalog r{catalog.revision}</div>
      <p className="text-xs text-stone-600">
        {verified ? "This entry is verified." : `${approvals} approval${approvals === 1 ? "" : "s"}, ${openIssues} open issue${openIssues === 1 ? "" : "s"}.`}
      </p>
      <button
        disabled={edit.busy}
        onClick={() => {
          if (!verified && openIssues > 0 && !window.confirm(`There ${openIssues === 1 ? "is 1 open issue" : `are ${openIssues} open issues`}. Mark verified anyway?`)) return;
          edit.save({ ...catalog.amp, verification: verified ? "needs-review" : "verified" }, verified ? "Marked needs review" : "Marked verified");
        }}
        className={`rounded-md px-3 py-1.5 font-semibold disabled:opacity-50 ${verified ? "border border-stone-300 bg-white" : "bg-emerald-700 text-white hover:bg-emerald-800"}`}
      >
        {verified ? "Back to needs review" : "Mark verified"}
      </button>
      {edit.error && <p className="text-xs text-red-700">{edit.error}</p>}
    </div>
  );
}
