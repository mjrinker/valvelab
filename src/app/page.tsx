import Link from "next/link";
import { CATALOG, QUEUE } from "@/data/catalog";

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-gradient-to-br from-stone-900 to-stone-700 text-stone-100 p-6 sm:p-10">
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight max-w-3xl">Pick a classic amp. Build it yourself.</h1>
        <p className="mt-4 max-w-2xl text-stone-300 sm:text-lg">
          Interactive schematics you can click through part by part, with step-by-step build guides, biasing help and
          parts sourcing. Fork any circuit to modify it, or design your own from scratch.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#catalog" className="rounded-lg bg-amber-500 px-5 py-2.5 font-semibold text-stone-900 hover:bg-amber-400">Browse the catalog</a>
          <Link href="/editor" className="rounded-lg border border-stone-500 px-5 py-2.5 font-semibold hover:bg-stone-800">Start a blank design</Link>
        </div>
      </section>

      <section id="catalog">
        <h2 className="text-2xl font-bold mb-4">Catalog</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {CATALOG.map((a) => (
            <Link key={a.slug} href={`/amps/${a.slug}`} className="group rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-amber-400 transition">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs uppercase tracking-wide text-stone-500">{a.era} · inspired by {a.inspiredBy}</div>
                  <h3 className="mt-1 text-xl font-bold group-hover:text-amber-700">{a.name}</h3>
                </div>
                {a.verification === "draft" && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Draft</span>}
              </div>
              <p className="mt-2 text-sm text-stone-600 line-clamp-3">{a.summary}</p>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
                <Spec k="Power" v={a.specs.power} />
                <Spec k="Bias" v={a.specs.bias} />
                <Spec k="Difficulty" v={"●".repeat(a.specs.difficulty) + "○".repeat(5 - a.specs.difficulty)} />
              </dl>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold mb-1">Coming next</h2>
        <p className="text-sm text-stone-500 mb-4">Circuits queued to be turned into interactive schematics.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {QUEUE.map((q) => (
            <div key={q.name} className="rounded-lg border border-dashed border-stone-300 p-4">
              <div className="font-semibold">{q.name}</div>
              <div className="text-xs text-stone-500">inspired by {q.inspiredBy}</div>
              <p className="mt-1 text-sm text-stone-600">{q.notes}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Spec({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-md bg-stone-50 px-2 py-1.5">
      <dt className="text-stone-500">{k}</dt>
      <dd className="font-semibold capitalize">{v}</dd>
    </div>
  );
}
