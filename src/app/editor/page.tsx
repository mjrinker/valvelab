import { Suspense } from "react";
import type { Metadata } from "next";
import FreshEditor from "@/components/FreshEditor";
import EditorLoader from "@/components/EditorLoader";
import { getLiveAmp } from "@/data/catalog";
import { copyWithMods } from "@/lib/schematic/mods";

export const metadata: Metadata = { title: "Schematic editor" };

export default function EditorPage({ searchParams }: PageProps<"/editor">) {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading editor…</p>}>
      <EditorFromParams searchParams={searchParams} />
    </Suspense>
  );
}

async function EditorFromParams({ searchParams }: { searchParams: PageProps<"/editor">["searchParams"] }) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : undefined;
  const from = typeof sp.from === "string" ? sp.from : undefined;
  const mods = typeof sp.mods === "string" ? sp.mods.split(",").map(Number).filter((n) => Number.isInteger(n) && n >= 0) : [];
  if (id) return <EditorLoader id={id} />;
  const live = from ? await getLiveAmp(from) : null;
  const amp = live?.amp;
  return (
    <FreshEditor
      key={from ? `${from}:${mods.join(",")}` : "blank"}
      initial={amp ? copyWithMods(amp.schematic, amp.mods, mods) : undefined}
      basedOn={amp?.slug}
      initialName={amp ? `My ${amp.name}` : "Untitled design"}
      catalog={live ?? undefined}
    />
  );
}
