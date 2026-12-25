"use client";

import { useEffect, useState } from "react";
import { deletePreset, savePreset, syncPresets, useSavedPresets, type Preset, type SavedPreset } from "@/lib/sim/saved";
import { useAuth } from "./AuthProvider";

/** Save an amp's settings under a name, and load any saved ones into it. */
export default function SavedSettings({ suggest, make, onLoad }: { suggest: string; make: () => Preset; onLoad: (p: SavedPreset) => string }) {
  const { user } = useAuth();
  const saved = useSavedPresets();
  const [open, setOpen] = useState<"save" | "load" | null>(null);
  const [name, setName] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return undefined;
    const go = () => void syncPresets(userId);
    go();
    window.addEventListener("online", go);
    return () => window.removeEventListener("online", go);
  }, [userId]);

  const show = (what: "save" | "load") => {
    setNote(null);
    setOpen(open === what ? null : what);
    if (what === "save") {
      let n = suggest;
      for (let i = 2; saved.some((s) => s.name === n); i++) n = `${suggest} (${i})`;
      setName(n);
    }
  };
  const clean = name.trim().slice(0, 200);
  const replaces = saved.some((s) => s.name === clean);
  const save = () => {
    if (!clean) return;
    try {
      savePreset(clean, make(), userId);
      setNote(`Saved “${clean}”.`);
      setOpen(null);
    } catch {
      setNote("Couldn’t save: this browser’s storage is full.");
    }
  };

  const button = "rounded-md border bg-white px-3 py-1 font-medium hover:border-stone-400 disabled:opacity-50";
  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => show("save")} aria-expanded={open === "save"} className={`${button} ${open === "save" ? "border-amber-500" : "border-stone-300"}`}>
          Save settings
        </button>
        <button
          type="button"
          onClick={() => show("load")}
          aria-expanded={open === "load"}
          disabled={!saved.length}
          title={saved.length ? undefined : "Nothing saved yet"}
          className={`${button} ${open === "load" ? "border-amber-500" : "border-stone-300"}`}
        >
          Load settings
        </button>
      </div>
      {open === "save" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            autoFocus
            aria-label="Name for these settings"
            value={name}
            maxLength={200}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setName(e.target.value)}
            className="min-w-0 flex-1 rounded border border-stone-300 bg-white px-2 py-1"
          />
          <button type="submit" disabled={!clean} className="rounded-md bg-stone-900 px-3 py-1 font-semibold text-white disabled:opacity-50">
            {replaces ? "Replace" : "Save"}
          </button>
        </form>
      )}
      {open === "load" && saved.length > 0 && (
        <ul className="max-h-60 divide-y divide-stone-200 overflow-y-auto rounded-md border border-stone-200 bg-white">
          {saved.map((s) => (
            <li key={s.id} className="flex items-center gap-2 pr-2">
              <button
                type="button"
                onClick={() => {
                  setNote(onLoad(s));
                  setOpen(null);
                }}
                className="min-w-0 flex-1 px-3 py-1.5 text-left hover:bg-stone-100"
              >
                <span className="block truncate font-medium">{s.name}</span>
                <span className="block truncate text-xs text-stone-500">
                  {s.data.amp} · {new Date(s.savedAt).toLocaleDateString()}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Delete ${s.name}`}
                onClick={() => window.confirm(`Delete the saved settings “${s.name}”?`) && deletePreset(s.id, userId)}
                className="shrink-0 px-1 text-stone-500 underline hover:text-red-700"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
      {note && (
        <p role="status" className="text-stone-600">
          {note}
        </p>
      )}
    </div>
  );
}
