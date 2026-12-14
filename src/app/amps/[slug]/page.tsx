import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getLiveAmp, listAmps } from "@/data/catalog";
import { reviewStatus } from "@/data/types";
import AmpTabs from "@/components/AmpTabs";

export async function generateStaticParams() {
  return (await listAmps()).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/amps/[slug]">): Promise<Metadata> {
  const amp = (await getLiveAmp((await params).slug))?.amp;
  return { title: amp?.name ?? "Not found", description: amp?.summary };
}

export default async function AmpPage({ params }: PageProps<"/amps/[slug]">) {
  const live = await getLiveAmp((await params).slug);
  if (!live) notFound();
  const { amp, revision } = live;
  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs uppercase tracking-wide text-stone-500">
          {amp.maker} · {amp.family}
          {amp.years ? ` · ${amp.years}` : ""} · {amp.era}
          {amp.inspiredBy ? ` · based on ${amp.inspiredBy}` : ""}
        </div>
        <h1 className="text-3xl font-black tracking-tight">{amp.name}</h1>
        <p className="mt-2 max-w-3xl text-stone-600">{amp.summary}</p>
      </div>
      <p className="text-xs text-stone-500">
        Transcribed from: {amp.sources.map((s) => `${s.file.split("/").pop()}${s.pages ? ` (p. ${s.pages})` : ""}`).join(", ")}
      </p>
      {reviewStatus(amp.verification) === "needs-review" ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>Needs review.</strong> This entry was transcribed from the original documents but hasn&apos;t been checked by the community yet.
          Compare it against your own copy of the schematic and use <strong>Review</strong> on the Schematic tab to confirm parts or report mistakes.
          {amp.verificationNote && <span className="mt-1 block text-amber-800">Transcriber&apos;s notes: {amp.verificationNote}</span>}
        </div>
      ) : (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
          <strong>✓ Verified.</strong> Checked by the community and signed off against the source documents.
        </div>
      )}
      <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-sm">
        {[
          ["Output", amp.specs.power],
          ["Preamp", amp.specs.preamp],
          ["Power tubes", amp.specs.powerTubes],
          ["Rectifier", amp.specs.rectifier],
          ["Build time", `${amp.specs.buildHours} hrs`],
          ["Parts cost", amp.specs.approxCost],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-white border border-stone-200 px-3 py-2">
            <dt className="text-xs text-stone-500">{k}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <AmpTabs amp={amp} revision={revision} />
    </div>
  );
}
