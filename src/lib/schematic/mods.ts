import type { Part, Schematic, SchematicMod, SchematicPatch, Wire } from "./types";

type PartSet = NonNullable<SchematicPatch["changeParts"]>[number]["set"];

const touches = (w: Wire, ids: Set<string>) => ids.has(w.a.slice(0, w.a.indexOf("."))) || ids.has(w.b.slice(0, w.b.indexOf(".")));

/**
 * Apply a patch. Returns the new schematic and the patch that undoes it, worked out
 * against this schematic (so it also restores things the user changed in between).
 * Steps that no longer fit (a part already gone, an id already taken) are skipped.
 */
export function applyPatch(s: Schematic, patch: SchematicPatch): { schematic: Schematic; undo: SchematicPatch } {
  let parts = s.parts;
  let wires = s.wires;
  const undo: Required<SchematicPatch> = { removeWires: [], removeParts: [], changeParts: [], addParts: [], addWires: [] };

  const dropW = new Set(
    (patch.removeWires ?? []).flatMap((r) =>
      typeof r === "string" ? [r] : wires.filter((w) => (w.a === r.a && w.b === r.b) || (w.a === r.b && w.b === r.a)).map((w) => w.id),
    ),
  );
  const dropP = new Set((patch.removeParts ?? []).filter((id) => parts.some((p) => p.id === id)));
  for (const w of wires) if (dropW.has(w.id) || touches(w, dropP)) undo.addWires.push(w);
  wires = wires.filter((w) => !dropW.has(w.id) && !touches(w, dropP));
  for (const p of parts) if (dropP.has(p.id)) undo.addParts.push(p);
  parts = parts.filter((p) => !dropP.has(p.id));

  for (const c of patch.changeParts ?? []) {
    const i = parts.findIndex((p) => p.id === c.id);
    if (i < 0) continue;
    const before: Record<string, unknown> = {};
    const next: Record<string, unknown> = { ...parts[i] };
    for (const [k, v] of Object.entries(c.set)) {
      before[k] = k in next ? next[k] : null;
      if (v === null || v === undefined) delete next[k];
      else next[k] = v;
    }
    parts = parts.map((p, j) => (j === i ? (next as unknown as Part) : p));
    undo.changeParts.unshift({ id: c.id, set: before as PartSet });
  }

  const haveP = new Set(parts.map((p) => p.id));
  for (const p of patch.addParts ?? [])
    if (!haveP.has(p.id)) {
      parts = [...parts, structuredClone(p)];
      haveP.add(p.id);
      undo.removeParts.push(p.id);
    }
  const haveW = new Set(wires.map((w) => w.id));
  for (const w of patch.addWires ?? [])
    if (!haveW.has(w.id)) {
      wires = [...wires, structuredClone(w)];
      haveW.add(w.id);
      undo.removeWires.push(w.id);
    }

  return { schematic: { ...s, parts, wires }, undo };
}

/** The stock schematic with the chosen mods (by index) switched on, for viewing. */
export function withMods(s: Schematic, mods: SchematicMod[], on: number[]): Schematic {
  return on.reduce((acc, i) => (mods[i]?.patch ? applyPatch(acc, mods[i].patch!).schematic : acc), s);
}

/** Switch mod `i` of a design on or off. */
export function toggleMod(s: Schematic, i: number): Schematic {
  const mods = s.mods ?? [];
  const m = mods[i];
  if (!m?.patch) return s;
  if (m.on) {
    const out = m.undo ? applyPatch(s, m.undo).schematic : s;
    return { ...out, mods: mods.map((x, j) => (j === i ? { ...x, on: false, undo: undefined } : x)) };
  }
  const { schematic, undo } = applyPatch(s, m.patch);
  return { ...schematic, mods: mods.map((x, j) => (j === i ? { ...x, on: true, undo } : x)) };
}

/** Carry a catalog entry's mods into a new design, switching on the chosen ones. */
export function copyWithMods(s: Schematic, mods: SchematicMod[], on: number[]): Schematic {
  const withList: Schematic = { ...structuredClone(s), mods: mods.filter((m) => m.patch).map((m) => ({ ...structuredClone(m), on: false })) };
  const idx = mods.map((m, i) => (m.patch ? i : -1)).filter((i) => i >= 0);
  return on.reduce((acc, i) => (idx.includes(i) ? toggleMod(acc, idx.indexOf(i)) : acc), withList);
}

