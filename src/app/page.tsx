import Link from "next/link";
import CatalogBrowser from "@/components/CatalogBrowser";
import { listAmps } from "@/data/catalog";

export default async function Home() {
  const amps = await listAmps();
  return (
    <div className="space-y-10">
      <section className="theme-fixed rounded-2xl bg-gradient-to-br from-stone-900 to-stone-700 text-stone-100 p-6 sm:p-10">
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight max-w-3xl">Pick a classic amp. Build it yourself.</h1>
        <p className="mt-4 max-w-2xl text-stone-300 sm:text-lg">
          Interactive schematics and wiring layouts you can click through part by part, with step-by-step build guides, biasing help and
          parts sourcing. Fork any circuit to modify it, or design your own from scratch.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#catalog" className="rounded-lg bg-amber-500 px-5 py-2.5 font-semibold text-stone-900 hover:bg-amber-400">Browse the catalog</a>
          <Link href="/editor" className="rounded-lg border border-stone-500 px-5 py-2.5 font-semibold hover:bg-stone-800">Start a blank design</Link>
        </div>
      </section>

      <section id="catalog">
        <h2 className="text-2xl font-bold mb-4">Catalog</h2>
        <CatalogBrowser amps={amps} />
      </section>
    </div>
  );
}
