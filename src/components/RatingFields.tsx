"use client";

import { RATED, type RatedKind, type Ratings } from "@/lib/schematic/ratings";

/** A box for each kind of part's default rating. An empty box means what's shown greyed; "none" means no rating. */
export default function RatingFields({ value, inherited, onChange, className = "" }: { value: Ratings; inherited: (kind: RatedKind) => string; onChange: (next: Ratings) => void; className?: string }) {
  const save = (kind: RatedKind, text: string) => {
    const t = text.trim();
    const next = { ...value };
    if (!t) delete next[kind];
    else next[kind] = /^none$/i.test(t) ? "" : t;
    if (next[kind] !== value[kind]) onChange(next);
  };
  return (
    <div className={`grid grid-cols-1 gap-2 ${className}`}>
      {RATED.map(({ kind, name }) => (
        <label key={kind} className="flex items-center gap-2 text-sm">
          <span className="w-40 shrink-0">{name}</span>
          <input
            key={value[kind] ?? "inherited"}
            defaultValue={value[kind] === "" ? "none" : (value[kind] ?? "")}
            placeholder={inherited(kind) || "none"}
            maxLength={40}
            onBlur={(e) => save(kind, e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className="min-w-0 flex-1 rounded-md border border-stone-300 px-2 py-1"
          />
        </label>
      ))}
      <p className="text-xs text-stone-500">Leave a box empty to use the one shown in grey, or type “none” for no rating.</p>
    </div>
  );
}
