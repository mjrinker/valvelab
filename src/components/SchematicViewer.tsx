"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Schematic } from "@/lib/schematic/types";
import { computeNets, describePin, splitRef } from "@/lib/schematic/geometry";
import SchematicCanvas, { type Target } from "./SchematicCanvas";
import { PartInfo, Section } from "./PartInfo";

type Sel = { type: "part"; id: string } | { type: "net"; id: string } | null;

export default function SchematicViewer({
  schematic,
  editHref,
  editLabel = "Open a copy in the editor",
}: {
  schematic: Schematic;
  editHref?: string;
  editLabel?: string;
}) {
  const [sel, setSel] = useState<Sel>(null);
  const [volts, setVolts] = useState(true);
  const [pinNums, setPinNums] = useState(true);
  const { nets, netOfPin, netOfWire } = useMemo(() => computeNets(schematic), [schematic]);

  const onTap = (t: Target) => {
    if (t.type === "part") setSel({ type: "part", id: t.id });
    else if (t.type === "wire") setSel({ type: "net", id: netOfWire.get(t.id)! });
    else setSel(null);
  };

  // Highlight everything electrically connected to the selection.
  const { hiWires, hiParts } = useMemo(() => {
    const hiWires = new Set<string>();
    const hiParts = new Set<string>();
    const netIds = new Set<string>();
    if (sel?.type === "net") netIds.add(sel.id);
    if (sel?.type === "part") {
      for (const [ref, nid] of netOfPin) if (splitRef(ref)[0] === sel.id) netIds.add(nid);
    }
    for (const n of nets) {
      if (!netIds.has(n.id)) continue;
      // Ground connects nearly everything; don't flood the drawing.
      if (sel?.type === "part" && n.name === "Ground") continue;
      n.wires.forEach((w) => hiWires.add(w));
      if (sel?.type === "net") n.pins.forEach((p) => hiParts.add(splitRef(p)[0]));
    }
    return { hiWires, hiParts };
  }, [sel, nets, netOfPin]);

  const part = sel?.type === "part" ? schematic.parts.find((p) => p.id === sel.id) : undefined;
  const net = sel?.type === "net" ? nets.find((n) => n.id === sel.id) : undefined;
  const netVoltage = net
    ? net.pins
        .map((r) => schematic.parts.find((p) => p.id === splitRef(r)[0]))
        .find((p) => p?.kind === "netlabel" && p.voltages?.net)?.voltages?.net
    : undefined;

  return (
    <div className="flex flex-col lg:flex-row gap-4">
      <div className="flex-1 min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
          <Toggle on={volts} set={setVolts}>Voltages</Toggle>
          <Toggle on={pinNums} set={setPinNums}>Pin numbers</Toggle>
          <span className="text-stone-500 hidden sm:inline">Click a part for details · click a wire to trace its node · scroll/pinch to zoom · drag to pan</span>
          {editHref && (
            <Link href={editHref} className="ml-auto rounded-md bg-stone-900 px-3 py-1.5 font-medium text-white hover:bg-stone-700">
              {editLabel}
            </Link>
          )}
        </div>
        <SchematicCanvas
          schematic={schematic}
          className="h-[60vh] lg:h-[72vh] rounded-lg border border-stone-300 shadow-inner"
          selectedPart={part?.id}
          highlightWires={hiWires}
          highlightParts={hiParts}
          showVoltages={volts}
          showPinNumbers={pinNums}
          onTap={onTap}
        />
      </div>
      <aside className="lg:w-96 shrink-0 rounded-lg border border-stone-200 bg-white p-4 lg:max-h-[78vh] lg:overflow-y-auto">
        {part ? (
          <PartInfo part={part} schematic={schematic} />
        ) : net ? (
          <div className="space-y-3 text-sm">
            <div>
              <div className="text-xs uppercase tracking-wide text-stone-500">Electrical node</div>
              <h3 className="text-xl font-bold">{net.name}</h3>
              {netVoltage && <div className="font-semibold text-sky-800">Typical: {netVoltage}</div>}
            </div>
            <Section title="Everything on this node">
              <ul className="list-disc pl-5 space-y-0.5">
                {[...new Set(net.pins.map((r) => describePin(schematic, r)).filter((d) => d !== "junction"))].map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </Section>
            <p className="text-stone-500">Everything listed here is one physical node. Your meter should read about 0Ω between any two of these points with the amp off and drained.</p>
          </div>
        ) : (
          <div className="text-sm text-stone-600 space-y-2">
            <h3 className="text-lg font-bold text-stone-900">Explore the circuit</h3>
            <p>Click any component to see what it does in this circuit, its typical voltages, tube pin numbers, what it connects to, and where to buy it.</p>
            <p>Click any wire to highlight everything on that node. This is useful for checking your wiring with a meter.</p>
          </div>
        )}
      </aside>
    </div>
  );
}

function Toggle({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <button
      onClick={() => set(!on)}
      className={`rounded-full border px-3 py-1 font-medium ${on ? "border-amber-600 bg-amber-50 text-amber-800" : "border-stone-300 text-stone-600"}`}
    >
      {on ? "✓ " : ""}{children}
    </button>
  );
}
