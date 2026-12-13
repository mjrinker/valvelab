import Link from "next/link";
import type { DesignState } from "./useDesign";

/** Loading / not-found / error messages shared by the design viewer and editor. Returns null once loaded. */
export default function DesignStatus({ state }: { state: DesignState }) {
  if (state.status === "loading") return <p className="text-stone-500">Loading design…</p>;
  if (state.status === "error") return <p className="text-red-700">Couldn’t load this design. Check your connection and refresh.</p>;
  if (state.status === "missing")
    return (
      <p>
        Design not found. It may belong to another account or browser, or you may need to sign in.{" "}
        <Link href="/designs" className="underline">See my designs</Link>
      </p>
    );
  return null;
}
