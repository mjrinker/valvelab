"use client";

import Editor from "./Editor";
import DesignStatus from "./DesignStatus";
import { useDesign } from "./useDesign";

export default function EditorLoader({ id }: { id: string }) {
  const state = useDesign(id);
  if (state.status !== "ok") return <DesignStatus state={state} />;
  const d = state.design;
  return <Editor key={d.id} initial={d.schematic} designId={d.id} basedOn={d.basedOn} initialName={d.name} folder={d.folder} />;
}
