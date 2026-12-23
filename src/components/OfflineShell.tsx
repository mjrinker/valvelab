"use client";

import { useEffect, useState } from "react";
import DesignsPage from "@/app/designs/page";
import DesignViewer from "./DesignViewer";
import EditorLoader from "./EditorLoader";
import FreshEditor from "./FreshEditor";

/**
 * Shows the page the address asks for, when that can be done without the server.
 * The address is read once: the editor changes it after a first save, and must stay
 * as it is.
 */
export default function OfflineShell() {
  const [url, setUrl] = useState<URL | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- this page is prerendered without knowing the address
  useEffect(() => setUrl(new URL(window.location.href)), []);
  if (!url) return <p className="text-stone-500">Loading…</p>;

  const design = /^\/designs\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  if (design) return <DesignViewer id={decodeURIComponent(design)} />;
  if (url.pathname === "/editor" && !url.searchParams.has("from")) {
    const id = url.searchParams.get("id");
    return id ? <EditorLoader id={id} /> : <FreshEditor initialName="Untitled design" />;
  }
  return (
    <div className="space-y-4">
      {!["/designs", "/offline"].includes(url.pathname) && (
        <p className="max-w-4xl rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {url.pathname === "/" ? "The catalog needs" : "That page needs"} a connection. Your designs are here:
        </p>
      )}
      <DesignsPage />
    </div>
  );
}
