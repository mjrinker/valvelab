"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { localDesignStore, type Design } from "@/lib/designs";
import { useDesignStore } from "./AuthProvider";
import Editor from "./Editor";

type State = { status: "loading" } | { status: "missing" } | { status: "error" } | { status: "ok"; design: Design };

export default function EditorLoader({ id }: { id: string }) {
  const { store, ready } = useDesignStore();
  const [state, setState] = useState<State>({ status: "loading" });
  useEffect(() => {
    if (!ready) return;
    let active = true;
    (async () => {
      // Signed in: look in the account first, then this browser (a design may not have migrated yet).
      const d = (await store.get(id)) ?? (store.kind === "account" ? await localDesignStore.get(id) : undefined);
      if (active) setState(d ? { status: "ok", design: d } : { status: "missing" });
    })().catch((e) => {
      console.error(e);
      if (active) setState({ status: "error" });
    });
    return () => {
      active = false;
    };
  }, [id, store, ready]);

  if (state.status === "loading") return <p className="text-stone-500">Loading design…</p>;
  if (state.status === "error") return <p className="text-red-700">Couldn’t load this design. Check your connection and refresh.</p>;
  if (state.status === "missing")
    return (
      <p>
        Design not found. It may belong to another account or browser. <Link href="/designs" className="underline">See my designs</Link>
      </p>
    );
  const d = state.design;
  return <Editor key={d.id} initial={d.schematic} designId={d.id} basedOn={d.basedOn} initialName={d.name} />;
}
