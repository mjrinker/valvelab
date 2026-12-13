"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { designStore, type Design } from "@/lib/designs";
import Editor from "./Editor";

export default function EditorLoader({ id }: { id: string }) {
  const [state, setState] = useState<{ status: "loading" } | { status: "missing" } | { status: "ok"; design: Design }>({ status: "loading" });
  useEffect(() => {
    designStore.get(id).then((d) => setState(d ? { status: "ok", design: d } : { status: "missing" }));
  }, [id]);
  if (state.status === "loading") return <p className="text-stone-500">Loading design…</p>;
  if (state.status === "missing")
    return (
      <p>
        Design not found in this browser. <Link href="/designs" className="underline">See my designs</Link>
      </p>
    );
  const d = state.design;
  return <Editor key={d.id} initial={d.schematic} designId={d.id} basedOn={d.basedOn} initialName={d.name} />;
}
