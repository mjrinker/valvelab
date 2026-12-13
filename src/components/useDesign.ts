"use client";

import { useEffect, useState } from "react";
import { localDesignStore, type Design } from "@/lib/designs";
import { useDesignStore } from "./AuthProvider";

export type DesignState = { status: "loading" } | { status: "missing" } | { status: "error" } | { status: "ok"; design: Design };

/** Load one saved design from the account (when signed in) or this browser. */
export function useDesign(id: string): DesignState {
  const { store, ready } = useDesignStore();
  const [state, setState] = useState<DesignState>({ status: "loading" });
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
  return state;
}
