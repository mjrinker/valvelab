"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { AmpEntry } from "@/data/types";
import type { Design } from "@/lib/designs";
import { CATALOG_INDEX, getAmpSummary } from "@/data/catalog-client";
import { getSupabase } from "@/lib/supabase/client";
import { refreshCatalogEntry } from "@/app/actions/catalog";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

const input = "mt-0.5 w-full rounded-md border border-stone-300 bg-white px-2 py-1";

/**
 * Maintainers only: publish one of their designs as a new catalog entry under a maker
 * and model family (e.g. Fender › Bassman). It goes live as "needs review" and, like
 * any in-app catalog edit, reaches the repo with `npm run catalog:pull`.
 */
export default function PromoteToCatalog({ design }: { design: Design }) {
  const router = useRouter();
  const base = design.basedOn ? getAmpSummary(design.basedOn) : undefined;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [f, setF] = useState({
    maker: base?.maker ?? "",
    family: base?.family ?? "",
    name: design.name,
    code: "",
    years: "",
    era: base?.era ?? "",
    summary: "",
    power: base?.power ?? "",
    preamp: "",
    powerTubes: base?.powerTubes ?? "",
    rectifier: "",
    bias: (base?.bias ?? "cathode") as "cathode" | "fixed",
    slug: "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((x) => ({ ...x, [k]: e.target.value }));

  const makers = useMemo(() => [...new Set(CATALOG_INDEX.map((a) => a.maker))].sort(), []);
  const families = useMemo(
    () => [...new Set(CATALOG_INDEX.filter((a) => a.maker.toLowerCase() === f.maker.trim().toLowerCase()).map((a) => a.family))].sort(),
    [f.maker],
  );
  const autoSlug = slugify(`${f.maker} ${f.name.toLowerCase().startsWith(f.family.toLowerCase()) ? "" : f.family} ${f.name}`);
  const slug = f.slug.trim() || autoSlug;
  const taken = CATALOG_INDEX.some((a) => a.slug === slug);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabase();
    if (!supabase) return setError("Accounts aren't configured");
    if (!f.maker.trim() || !f.family.trim() || !f.name.trim()) return setError("Maker, model and name are required");
    setBusy(true);
    setError(null);
    const { ratings: _ratings, ...stock } = design.schematic; // eslint-disable-line @typescript-eslint/no-unused-vars -- only for designs
    const entry: AmpEntry = {
      slug,
      name: f.name.trim(),
      maker: f.maker.trim(),
      family: f.family.trim(),
      ...(f.code.trim() && { code: f.code.trim() }),
      ...(f.years.trim() && { years: f.years.trim() }),
      era: f.era.trim(),
      ...(base && { inspiredBy: base.name }),
      summary: f.summary.trim(),
      verification: "needs-review",
      verificationNote: "Added from a maintainer's design; not yet checked against source documents.",
      sources: [],
      specs: {
        power: f.power.trim() || "—",
        preamp: f.preamp.trim() || "—",
        powerTubes: f.powerTubes.trim() || "—",
        rectifier: f.rectifier.trim() || "—",
        bias: f.bias,
        controls: "—",
        speaker: "—",
        difficulty: 3,
        buildHours: "—",
        approxCost: "—",
      },
      buildGuide: [],
      biasing: { method: f.bias, summary: "", steps: [], tube: f.powerTubes.trim() },
      mods: [],
      extraBom: [],
      schematic: { ...stock, title: f.name.trim() },
    };
    const { error: err } = await supabase.rpc("admin_create_amp", { p_entry: entry, p_summary: `Added from design "${design.name}"` });
    if (err) {
      setBusy(false);
      return setError(err.message);
    }
    await refreshCatalogEntry(slug);
    router.push(`/amps/${slug}`);
  };

  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="rounded-md border border-amber-400 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-900">
        Add to catalog…
      </button>
    );

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-3 rounded-lg border border-amber-300 bg-amber-50/50 p-4 text-sm">
      <p className="font-semibold">Add this design to the catalog</p>
      <p className="text-xs text-stone-600">
        It goes live straight away, marked <em>needs review</em>. Specs left blank show as “—”; fill them in later in the repo after
        <code className="mx-1">npm run catalog:pull</code>.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">Maker</span>
          <input list="promote-makers" value={f.maker} onChange={set("maker")} placeholder="Fender" required className={input} />
          <datalist id="promote-makers">{makers.map((m) => <option key={m} value={m} />)}</datalist>
        </label>
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">Model</span>
          <input list="promote-families" value={f.family} onChange={set("family")} placeholder="Bassman" required className={input} />
          <datalist id="promote-families">{families.map((m) => <option key={m} value={m} />)}</datalist>
        </label>
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">Name</span>
          <input value={f.name} onChange={set("name")} placeholder="Bassman 5F6-A" required className={input} />
        </label>
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">Circuit code</span>
          <input value={f.code} onChange={set("code")} placeholder="5F6-A" className={input} />
        </label>
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">Years</span>
          <input value={f.years} onChange={set("years")} placeholder="1958–1960" className={input} />
        </label>
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">Era</span>
          <input value={f.era} onChange={set("era")} placeholder="Narrow-panel tweed" className={input} />
        </label>
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">Output</span>
          <input value={f.power} onChange={set("power")} placeholder="40W" className={input} />
        </label>
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">Preamp tubes</span>
          <input value={f.preamp} onChange={set("preamp")} placeholder="2× 12AY7, 12AX7" className={input} />
        </label>
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">Power tubes</span>
          <input value={f.powerTubes} onChange={set("powerTubes")} placeholder="2× 5881" className={input} />
        </label>
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">Rectifier</span>
          <input value={f.rectifier} onChange={set("rectifier")} placeholder="2× 5AR4" className={input} />
        </label>
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">Bias</span>
          <select value={f.bias} onChange={set("bias")} className={input}>
            <option value="cathode">Cathode</option>
            <option value="fixed">Fixed</option>
          </select>
        </label>
        <label>
          <span className="text-xs font-bold uppercase text-stone-500">URL slug</span>
          <input value={f.slug} onChange={set("slug")} placeholder={autoSlug} className={input} />
        </label>
      </div>
      <label className="block">
        <span className="text-xs font-bold uppercase text-stone-500">Summary</span>
        <textarea value={f.summary} onChange={set("summary")} rows={2} className={input} />
      </label>
      <p className="text-xs text-stone-600">
        Will be published at <code>/amps/{slug || "…"}</code>
        {taken && <strong className="ml-1 text-red-700">— that slug is taken; change the name or slug.</strong>}
      </p>
      {error && <p className="text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy || taken || !slug} className="rounded-md bg-stone-900 px-3 py-1.5 font-semibold text-white disabled:opacity-50">
          {busy ? "Adding…" : "Add to catalog"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-stone-300 px-3 py-1.5">
          Cancel
        </button>
      </div>
    </form>
  );
}
