"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { Schematic } from "@/lib/schematic/types";
import { usePrefs } from "@/lib/prefs";
import PartLooksPicker from "./PartLooksPicker";
import { CANVAS_HEIGHT } from "./PanZoomSvg";
import ResistorMarksToggle from "./ResistorMarksToggle";
import type { Layout } from "@/lib/layout/types";
import { computeNets, describePin, splitRef } from "@/lib/schematic/geometry";
import { buildLayoutModel, describeTerminal } from "@/lib/layout/geometry";
import SchematicCanvas, { type Target } from "./SchematicCanvas";
import { LightDrawingsToggle } from "./ThemeProvider";
import LayoutCanvas, { WIRE_COLORS, type LayoutTarget } from "./LayoutCanvas";
import { PartInfo, Section } from "./PartInfo";
import { symbolFor } from "@/lib/schematic/symbols";
import ReviewPanel, { Legend as ReviewLegend } from "./ReviewPanel";
import { REVIEW_COLORS, partState, useIsAdmin, useReviews } from "@/lib/reviews";
import { useAuth } from "./AuthProvider";
import type { CatalogRef } from "@/lib/catalog-edit";

type View = "schematic" | "layout" | "split";

const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
type Sel =
  | { type: "part"; id: string }
  | { type: "net"; id: string } // schematic net
  | { type: "lnet"; id: string } // physical (layout) net with no schematic node
  | { type: "issues" }
  | null;

export default function SchematicViewer({
  schematic,
  layout,
  initialView = "schematic",
  editHref,
  editLabel = "Open a copy in the editor",
  reviewSlug,
  catalog,
}: {
  schematic: Schematic;
  layout?: Layout;
  initialView?: View;
  editHref?: string;
  editLabel?: string;
  /** Catalog slug: enables community review mode */
  reviewSlug?: string;
  /** Live catalog entry, for maintainer edits in review mode */
  catalog?: CatalogRef;
}) {
  const [view, setView] = useState<View>(layout ? initialView : "schematic");
  const [sel, setSel] = useState<Sel>(null);
  // null = follow the reader's preference until they flip the switch here.
  const prefs = usePrefs();
  const [voltsSet, setVolts] = useState<boolean | null>(null);
  const [pinNumsSet, setPinNums] = useState<boolean | null>(null);
  const volts = voltsSet ?? prefs.showVoltages;
  const pinNums = pinNumsSet ?? prefs.showPinNumbers;
  const [review, setReview] = useState(false);
  const reviews = useReviews(reviewSlug ?? "", review && !!reviewSlug);
  const { user } = useAuth();
  const isAdmin = useIsAdmin(user?.id);

  // Deep link: #review opens review mode, #review=R5 also selects that part (used by the maintainer inbox).
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const [seenHash, setSeenHash] = useState("");
  if (hash !== seenHash) {
    setSeenHash(hash);
    const m = /^#review(?:=(.+))?$/.exec(hash);
    if (m && reviewSlug) {
      setReview(true);
      setView("schematic");
      setSel(m[1] ? { type: "part", id: decodeURIComponent(m[1]) } : null);
    }
  }
  const reviewColors = useMemo(() => {
    if (!review) return undefined;
    const m = new Map<string, string>();
    for (const [pid, rs] of reviews.byPart) {
      const st = partState(rs, user?.id);
      if (st !== "none") m.set(pid, REVIEW_COLORS[st]);
    }
    return m;
  }, [review, reviews.byPart, user?.id]);
  const { nets, netOfPin, netOfWire } = useMemo(() => computeNets(schematic), [schematic]);
  const model = useMemo(() => (layout ? buildLayoutModel(schematic, layout) : null), [schematic, layout]);
  const netById = useMemo(() => new Map(nets.map((n) => [n.id, n])), [nets]);

  /** Schematic net for a physical net, if any pin landing in it maps to the schematic. */
  const schematicNetOfLnet = (lnet: string): string | undefined => {
    if (!model) return undefined;
    for (const t of model.netTerminals.get(lnet) ?? []) for (const pin of model.pinsOfTerminal.get(t) ?? []) return netOfPin.get(pin);
    return undefined;
  };

  /* ---------- taps ---------- */
  const onSchematicTap = (t: Target) => {
    if (t.type === "part") setSel({ type: "part", id: t.id });
    else if (t.type === "wire") setSel({ type: "net", id: netOfWire.get(t.id)! });
    else setSel(null);
  };
  const selectLnet = (lnet?: string) => {
    if (!lnet) return setSel(null);
    const sn = schematicNetOfLnet(lnet);
    setSel(sn ? { type: "net", id: sn } : { type: "lnet", id: lnet });
  };
  const onLayoutTap = (t: LayoutTarget) => {
    if (!model) return;
    if (t.type === "part") setSel({ type: "part", id: t.id });
    else if (t.type === "fixture") {
      const f = model.idx.fixtures.get(t.id);
      if (f?.part) setSel({ type: "part", id: f.part });
      else if (f) selectLnet(model.netOfTerminal.get(`${f.id}.g`) ?? model.netOfTerminal.get(Object.keys(f.pinMap)[0]));
    } else if (t.type === "term") selectLnet(model.netOfTerminal.get(t.id));
    else if (t.type === "wire") selectLnet(model.netOfWire.get(t.id));
    else setSel(null);
  };

  /* ---------- highlighting (both views) ---------- */
  const hi = useMemo(() => {
    const sWires = new Set<string>();
    const sParts = new Set<string>();
    const lWires = new Set<string>();
    const lTerms = new Set<string>();
    const lParts = new Set<string>();
    const sNets = new Set<string>();
    const lNets = new Set<string>();

    if (sel?.type === "part") {
      for (const [ref, nid] of netOfPin) if (splitRef(ref)[0] === sel.id) sNets.add(nid);
    } else if (sel?.type === "net") sNets.add(sel.id);
    else if (sel?.type === "lnet") lNets.add(sel.id);
    else if (sel?.type === "issues" && model) {
      for (const i of model.issues) for (const p of i.pins) sParts.add(splitRef(p)[0]);
    }

    for (const nid of sNets) {
      const n = netById.get(nid);
      if (!n) continue;
      if (sel?.type === "part" && n.name === "Ground") continue; // don't flood the drawing
      n.wires.forEach((w) => sWires.add(w));
      if (sel?.type === "net") n.pins.forEach((p) => sParts.add(splitRef(p)[0]));
      if (model)
        for (const p of n.pins) {
          const t = model.terminalOfPin.get(p);
          if (t) lNets.add(model.netOfTerminal.get(t)!);
          if (t && sel?.type === "net") lParts.add(splitRef(p)[0]);
        }
    }
    if (model) {
      for (const ln of lNets) {
        for (const [w, n] of model.netOfWire) if (n === ln) lWires.add(w);
        for (const t of model.netTerminals.get(ln) ?? []) lTerms.add(t);
      }
    }
    return { sWires, sParts, lWires, lTerms, lParts };
  }, [sel, netOfPin, netById, model]);

  const part = sel?.type === "part" ? schematic.parts.find((p) => p.id === sel.id) : undefined;
  const net = sel?.type === "net" ? netById.get(sel.id) : undefined;
  const netVoltage = net
    ? net.pins.map((r) => schematic.parts.find((p) => p.id === splitRef(r)[0])).find((p) => p?.kind === "netlabel" && p.voltages?.net)?.voltages?.net
    : undefined;
  const errors = model?.issues.filter((i) => i.severity === "error").length ?? 0;
  const warnings = model?.issues.filter((i) => i.severity === "warning").length ?? 0;

  const schematicCanvas = (
    <SchematicCanvas
      schematic={schematic}
      className={`${view === "split" ? "h-[50vh] lg:h-[70vh]" : CANVAS_HEIGHT} rounded-lg border border-stone-300 shadow-inner`}
      selectedPart={part?.id}
      focusPart={part?.id}
      highlightWires={hi.sWires}
      highlightParts={hi.sParts}
      partColors={reviewColors}
      showVoltages={volts}
      showPinNumbers={pinNums}
      onTap={onSchematicTap}
    />
  );
  const layoutCanvas = layout && model && (
    <LayoutCanvas
      schematic={schematic}
      layout={layout}
      model={model}
      className={`${view === "split" ? "h-[50vh] lg:h-[70vh]" : CANVAS_HEIGHT} rounded-lg border border-stone-300 shadow-inner`}
      selectedPart={part?.id}
      highlightWires={hi.lWires}
      highlightTerms={hi.lTerms}
      highlightParts={hi.lParts}
      onTap={onLayoutTap}
      partColors={reviewColors}
      focusPart={part?.id}
    />
  );

  return (
    <div className="flex flex-col lg:flex-row gap-4">
      <div className="flex-1 min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
          {layout && (
            <div className="flex rounded-lg border border-stone-300 bg-white p-0.5">
              {(
                [
                  ["schematic", "Schematic"],
                  ["layout", "Wiring"],
                  ["split", "Side by side"],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`rounded-md px-3 py-1 font-medium ${view === v ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100"} ${v === "split" ? "hidden lg:block" : ""}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {view !== "layout" && (
            <>
              <Toggle on={volts} set={setVolts}>Voltages</Toggle>
              <Toggle on={pinNums} set={setPinNums}>Pin numbers</Toggle>
            </>
          )}
          {view !== "schematic" && layout && <ResistorMarksToggle />}
          {reviewSlug && (
            <button
              onClick={() => {
                const on = !review;
                setReview(on);
                if (on && view === "layout") setView("schematic");
                if (on && sel?.type !== "part") setSel(null);
              }}
              aria-pressed={review}
              className={`rounded-full border px-3 py-1 font-semibold ${review ? "border-emerald-600 bg-emerald-600 text-white" : "border-stone-300 bg-white text-stone-700 hover:border-stone-400"}`}
              title="Check this drawing part by part against the original documents"
            >
              {review ? "✓ Review mode" : "Review"}
            </button>
          )}
          <LightDrawingsToggle />
          {model && view !== "schematic" && (
            <button
              onClick={() => setSel({ type: "issues" })}
              className={`rounded-full px-3 py-1 font-semibold ${errors ? "bg-red-100 text-red-800" : warnings ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}
              title="Compares every connection in the wiring layout with the schematic"
            >
              {errors ? `✗ ${errors} wiring error${errors > 1 ? "s" : ""}` : warnings ? `⚠ ${warnings} warning${warnings > 1 ? "s" : ""}` : "✓ Wiring matches schematic"}
            </button>
          )}
          {isAdmin && catalog && catalog.revision > 0 && layout && view !== "schematic" && (
            <Link
              href={`/amps/${catalog.amp.slug}/edit-wiring`}
              className={`${editHref ? "" : "ml-auto "}rounded-md border border-amber-500 bg-amber-50 px-3 py-1.5 font-medium text-amber-900 hover:bg-amber-100`}
              title="Maintainers: move fixtures, reroute and recolour wires, then save to the catalog"
            >
              Edit wiring
            </Link>
          )}
          {editHref && (
            <Link href={editHref} className="ml-auto rounded-md bg-stone-900 px-3 py-1.5 font-medium text-white hover:bg-stone-700">
              {editLabel}
            </Link>
          )}
        </div>

        {view !== "schematic" && layout && (
          <div className="mb-2 text-xs text-stone-600">
            {layout.source.kind === "manufacturer" ? (
              <>
                <span className="font-semibold text-stone-800">Layout source:</span> original {layout.source.maker} layout ({layout.source.reference}).
              </>
            ) : (
              <>
                <span className="font-semibold text-stone-800">Layout source:</span> ValveLab{layout.source.note ? `. ${layout.source.note}` : "."}
              </>
            )}
          </div>
        )}
        {view === "schematic" && schematicCanvas}
        {view === "layout" && layoutCanvas}
        {view === "split" && (
          <div className="grid gap-3 lg:grid-cols-2">
            {schematicCanvas}
            {layoutCanvas}
          </div>
        )}

        <p className="mt-2 text-xs text-stone-500">
          Tap a part for details. Tap a wire to trace everything connected to it{layout ? " (it highlights in both views)" : ""}. Scroll or pinch to zoom, drag to pan.
        </p>
        {review && (
          <div className="mt-1">
            <ReviewLegend />
          </div>
        )}
        {view !== "schematic" && layout && (
          <>
            <WireLegend layout={layout} />
            <PartLooksPicker className="mt-2" />
          </>
        )}
      </div>

      <aside className="lg:w-96 shrink-0 rounded-lg border border-stone-200 bg-white p-4 lg:max-h-[78vh] lg:overflow-y-auto">
        {review && reviewSlug ? (
          <ReviewPanel
            schematic={schematic}
            api={reviews}
            catalog={catalog}
            selectedPart={part?.id}
            onSelectPart={(id) => setSel(id ? { type: "part", id } : null)}
            wiring={view === "layout"}
          />
        ) : sel?.type === "issues" && model ? (
          <div className="space-y-3 text-sm">
            <h3 className="text-lg font-bold">Wiring check</h3>
            <p className="text-stone-600">
              Every connection in the wiring layout is compared with the schematic: missing connections, shorts, and parts that aren’t placed.
            </p>
            {model.issues.length === 0 ? (
              <p className="rounded-md bg-emerald-50 border border-emerald-200 p-3 text-emerald-800">
                ✓ All {model.terminalOfPin.size} component leads are wired exactly as the schematic shows.
              </p>
            ) : (
              <ul className="space-y-2">
                {model.issues.map((i, n) => (
                  <li key={n} className={`rounded-md border p-2 ${i.severity === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
                    {i.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : part ? (
          <>
            <PartInfo part={part} schematic={schematic} />
            {model && <WhereItGoes partId={part.id} schematic={schematic} model={model} />}
          </>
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
            {model && <PhysicalNode schematic={schematic} model={model} lnets={[...new Set(net.pins.map((p) => model.terminalOfPin.get(p)).filter(Boolean).map((t) => model.netOfTerminal.get(t!)!))]} />}
            <p className="text-stone-500">With the amp off and drained, your meter should read about 0Ω between any two of these points.</p>
          </div>
        ) : sel?.type === "lnet" && model ? (
          <div className="space-y-3 text-sm">
            <div className="text-xs uppercase tracking-wide text-stone-500">Physical connection</div>
            <PhysicalNode schematic={schematic} model={model} lnets={[sel.id]} />
          </div>
        ) : (
          <div className="text-sm text-stone-600 space-y-2">
            <h3 className="text-lg font-bold text-stone-900">Explore the circuit</h3>
            <p>Tap any component to see what it does in this circuit, its typical voltages, tube pin numbers, what it connects to, and where to buy it.</p>
            <p>Tap any wire to highlight everything on that node. Useful when checking your wiring with a meter.</p>
            {layout && <p>Use <strong>Wiring</strong> to see where every part and wire physically goes, or <strong>Side by side</strong> to see both at once.</p>}
          </div>
        )}
      </aside>
    </div>
  );
}

function WhereItGoes({ partId, schematic, model }: { partId: string; schematic: Schematic; model: NonNullable<ReturnType<typeof buildLayoutModel>> }) {
  const rows = [...model.terminalOfPin.entries()].filter(([pin]) => splitRef(pin)[0] === partId);
  if (!rows.length) return null;
  return (
    <div className="mt-4">
      <Section title="In the wiring layout">
        <ul className="space-y-0.5">
          {rows.map(([pin, t]) => (
            <li key={pin}>
              <span className="font-medium">{leadName(schematic, pin)}</span>
              <span className="text-stone-500"> → {describeTerminal(model.idx, t)}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

/** "Lead 1", "plate (pin 3)", "positive (+)": how one of a part's own pins is described. */
function leadName(schematic: Schematic, pin: string): string {
  const [pid, name] = splitRef(pin);
  const part = schematic.parts.find((p) => p.id === pid);
  if (!part) return pin;
  const label = symbolFor(part).pinLabels?.[name] ?? `Lead ${name}`;
  const num = part.pinNums?.[name];
  return num ? `${label} (${/^\d+$/.test(num) ? `pin ${num}` : `${num} lead`})` : label;
}

function PhysicalNode({ schematic, model, lnets }: { schematic: Schematic; model: NonNullable<ReturnType<typeof buildLayoutModel>>; lnets: string[] }) {
  const isChassis = (t: string) => model.idx.fixtures.get(splitRef(t)[0])?.kind === "groundlug";
  return (
    <Section title={lnets.length > 1 ? "In the wiring layout (⚠ split into separate pieces)" : "In the wiring layout"}>
      {lnets.map((ln) => {
        const terms = (model.netTerminals.get(ln) ?? []).filter((t) => (model.pinsOfTerminal.get(t)?.length ?? 0) > 0 || [...model.netOfWire.entries()].some(([, n]) => n === ln) || isChassis(t));
        const wires = [...model.netOfWire.entries()].filter(([, n]) => n === ln).map(([w]) => w);
        const chassis = terms.some(isChassis);
        return (
          <div key={ln} className="mb-2">
            <ul className="list-disc pl-5 space-y-0.5">
              {chassis && <li className="font-medium">Chassis ground</li>}
              {terms
                .filter((t) => !isChassis(t))
                .slice(0, 30)
                .map((t) => {
                  const pins = model.pinsOfTerminal.get(t) ?? [];
                  return (
                    <li key={t}>
                      {describeTerminal(model.idx, t)}
                      {pins.length > 0 && <span className="text-stone-500"> ({pins.map((p) => describePin(schematic, p)).join(", ")})</span>}
                    </li>
                  );
                })}
            </ul>
            <p className="mt-1 text-xs text-stone-500">{wires.length} wire{wires.length === 1 ? "" : "s"} in this connection.</p>
          </div>
        );
      })}
    </Section>
  );
}

function WireLegend({ layout }: { layout: Layout }) {
  const used = [...new Set(layout.wires.map((w) => w.color))];
  const notes = layout.wires.filter((w) => w.note);
  return (
    <div className="mt-3 space-y-2 text-xs text-stone-600">
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {used.map((c) => (
          <span key={c} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-6 rounded-full border border-stone-400" style={{ background: WIRE_COLORS[c].stripe ? `repeating-linear-gradient(90deg, ${WIRE_COLORS[c].fill} 0 6px, ${WIRE_COLORS[c].stripe} 6px 12px)` : WIRE_COLORS[c].fill }} />
            {WIRE_COLORS[c].label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-6 rounded-full border-2 border-dashed border-stone-500" /> Shielded
        </span>
      </div>
      {notes.length > 0 && (
        <details>
          <summary className="cursor-pointer font-medium text-stone-700">Wiring notes ({notes.length})</summary>
          <ul className="mt-1 list-disc pl-5 space-y-0.5">
            {notes.map((w) => (
              <li key={w.id}>{w.note}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Toggle({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <button
      onClick={() => set(!on)}
      className={`rounded-full border px-3 py-1 font-medium ${on ? "border-amber-600 bg-amber-50 text-amber-800" : "border-stone-300 text-stone-600"}`}
    >
      {on ? "✓ " : ""}
      {children}
    </button>
  );
}
