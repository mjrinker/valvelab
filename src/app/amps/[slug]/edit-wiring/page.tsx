import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLiveAmp } from "@/data/catalog";
import LayoutEditor from "@/components/LayoutEditor";

export const metadata: Metadata = { title: "Wiring editor" };

export default function EditWiringPage({ params }: PageProps<"/amps/[slug]/edit-wiring">) {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading the wiring editor…</p>}>
      <EditWiring params={params} />
    </Suspense>
  );
}

async function EditWiring({ params }: { params: PageProps<"/amps/[slug]/edit-wiring">["params"] }) {
  const live = await getLiveAmp((await params).slug);
  if (!live) notFound();
  if (!live.amp.layout) return <p className="text-stone-600">This entry has no wiring layout yet.</p>;
  if (live.revision === 0) return <p className="text-stone-600">Editing is available once this entry is served from the database.</p>;
  return <LayoutEditor key={`${live.amp.slug}:${live.revision}`} catalog={live} />;
}
