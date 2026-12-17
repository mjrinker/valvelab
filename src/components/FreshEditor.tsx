"use client";

import { useState, type ComponentProps } from "react";
import { useSearchParams } from "next/navigation";
import Editor from "./Editor";

/**
 * A new (or copied-from-catalog) design. After its first save the editor puts the
 * design's id in the address without reloading, to keep undo history. If the address
 * then loses that id again (e.g. "New design" is clicked), start over with a fresh
 * editor rather than keeping the one just saved.
 */
export default function FreshEditor(props: ComponentProps<typeof Editor>) {
  const hasId = useSearchParams().has("id");
  const [seenId, setSeenId] = useState(hasId);
  const [generation, setGeneration] = useState(0);
  if (seenId !== hasId) {
    setSeenId(hasId);
    if (!hasId) setGeneration((g) => g + 1);
  }
  return <Editor key={generation} {...props} />;
}
