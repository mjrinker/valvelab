import { Suspense } from "react";
import type { Metadata } from "next";
import Editor from "@/components/Editor";
import EditorLoader from "@/components/EditorLoader";
import { getLiveAmp } from "@/data/catalog";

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
  if (id) return <EditorLoader id={id} />;
  const live = from ? await getLiveAmp(from) : null;
  const amp = live?.amp;
  return (
    <Editor
      key={from ?? "blank"}
      initial={amp?.schematic}
      basedOn={amp?.slug}
      initialName={amp ? `My ${amp.name}` : "Untitled design"}
      catalog={live ?? undefined}
    />
  );
}
