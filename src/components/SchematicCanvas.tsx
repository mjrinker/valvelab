"use client";

import { usePrefs } from "@/lib/prefs";
import { useMemo, type ReactNode } from "react";
import PanZoomSvg, { type Hit, type PointerMods } from "./PanZoomSvg";
import type { Part, Schematic } from "@/lib/schematic/types";
import { linkedParts } from "@/lib/schematic/gangs";
import { labelText, placeLabels, type Labels } from "@/lib/schematic/labels";
import { symbolFor } from "@/lib/schematic/symbols";
import { bounds, pinNames, pinPos, wireCounts, wirePoints, type Pt } from "@/lib/schematic/geometry";

export type Target = { type: "part"; id: string } | { type: "pin"; ref: string } | { type: "wire"; id: string } | { type: "bg" };

interface Props {
  schematic: Schematic;
  selectedPart?: string | null;
  /** Pan to keep this part in view when it changes (review navigation) */
  focusPart?: string | null;
  /** See PanZoomSvg */
  focusWidth?: number;
  focusKey?: unknown;
  selectedWire?: string | null;
  highlightWires?: Set<string>;
  highlightParts?: Set<string>;
  /** Per-part ink color (review mode); selection and highlight still win */
  partColors?: Map<string, string>;
  /** Per-wire color (comparisons); selection and highlight still win */
  wireColors?: Map<string, string>;
  showPins?: boolean;
  showVoltages?: boolean;
  showPinNumbers?: boolean;
  /** Extra SVG drawn in schematic coordinates (editor previews) */
  overlay?: ReactNode;
  /** Return true to take over this gesture (prevents panning). */
  onDown?: (t: Target, pt: Pt, mods: PointerMods) => boolean;
  onMove?: (pt: Pt) => void;
  onUp?: (pt: Pt) => void;
  onCancel?: () => void;
  onTap?: (t: Target, pt: Pt, mods: PointerMods) => void;
  cursor?: string;
  className?: string;
}

/** CSS variables (see globals.css) so drawings follow the light/dark theme without re-rendering. */
const COLORS = {
  ink: "var(--sch-ink)",
  wire: "var(--sch-wire)",
  hi: "var(--sch-hi)",
  sel: "var(--sch-sel)",
  volt: "var(--sch-volt)",
  pinNum: "var(--sch-muted)",
};

function toTarget(hit: Hit): Target {
  if (!hit) return { type: "bg" };
  if (hit.kind === "part") return { type: "part", id: hit.id };
  if (hit.kind === "pin") return { type: "pin", ref: hit.id };
  if (hit.kind === "wire") return { type: "wire", id: hit.id };
  return { type: "bg" };
}

export default function SchematicCanvas({
  schematic,
  selectedPart,
  focusPart,
  focusWidth,
  focusKey,
  selectedWire,
  highlightWires,
  highlightParts,
  partColors,
  wireColors,
  showPins,
  showVoltages,
  showPinNumbers = true,
  overlay,
  onDown,
  onMove,
  onUp,
  onCancel,
  onTap,
  cursor,
  className,
}: Props) {
  const prefs = usePrefs();
  const labels = useMemo(() => placeLabels(schematic, prefs, { voltages: showVoltages, pinNumbers: showPinNumbers }), [schematic, prefs, showVoltages, showPinNumbers]);
  const sheet = useMemo(() => bounds(schematic), [schematic]);
  const keySize = labels.key.length ? keyLayout(labels.key.length, sheet.w) : null;
  const box = useMemo(() => (keySize ? { ...sheet, h: sheet.h + keySize.h } : sheet), [sheet, keySize?.h]); // eslint-disable-line react-hooks/exhaustive-deps -- its height is all that matters

  /* ---------- derived drawing data ---------- */
  const counts = useMemo(() => wireCounts(schematic), [schematic]);
  const partMap = useMemo(() => new Map(schematic.parts.map((p) => [p.id, p])), [schematic]);

  const strokeFor = (p: Part) =>
    p.id === selectedPart ? COLORS.sel : highlightParts?.has(p.id) ? COLORS.hi : (partColors?.get(p.id) ?? COLORS.ink);

  return (
    <PanZoomSvg
      bounds={box}
      focus={focusPart ? partMap.get(focusPart) : null}
      focusWidth={focusWidth}
      focusKey={focusKey}
      className={className}
      cursor={cursor}
      backdrop={(vb) => (
        <>
          <defs>
            <pattern id="grid" width={10} height={10} patternUnits="userSpaceOnUse">
              <circle cx={0} cy={0} r={0.6} style={{ fill: "var(--sch-grid)" }} />
            </pattern>
          </defs>
          <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="url(#grid)" />
        </>
      )}
      onDown={onDown && ((h, pt, m) => onDown(toTarget(h), pt, m))}
      onMove={onMove}
      onUp={onUp}
      onCancel={onCancel}
      onTap={onTap && ((h, pt, m) => onTap(toTarget(h), pt, m))}
    >
        {/* annotations */}
        {schematic.annotations.map((a) => (
          <foreignObject key={a.id} x={a.x} y={a.y - 12} width={a.width ?? 300} height={80} pointerEvents="none">
            <div style={{ fontSize: 11, lineHeight: 1.35, color: "var(--sch-note)", fontStyle: "italic" }}>{a.text}</div>
          </foreignObject>
        ))}

        {/* wires */}
        {schematic.wires.map((w) => {
          const pts = wirePoints(schematic, w);
          if (pts.length < 2) return null;
          const d = pts.map((p) => `${p.x},${p.y}`).join(" ");
          const hi = w.id === selectedWire ? COLORS.sel : highlightWires?.has(w.id) ? COLORS.hi : (wireColors?.get(w.id) ?? COLORS.wire);
          const wide = w.id === selectedWire || highlightWires?.has(w.id) || wireColors?.has(w.id);
          return (
            <g key={w.id} data-kind="wire" data-id={w.id} style={{ cursor: "pointer" }}>
              <polyline points={d} fill="none" stroke="transparent" strokeWidth={12} />
              <polyline points={d} fill="none" style={{ stroke: hi }} strokeWidth={wide ? 3 : 1.8} strokeLinejoin="round" />
            </g>
          );
        })}

        {/* the symbols that are one part with the selected one */}
        {(() => {
          const p = selectedPart && partMap.get(selectedPart);
          const mates = p ? linkedParts(p, schematic.parts) : [];
          return mates.length > 1 ? (
            <polyline points={mates.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" style={{ stroke: COLORS.sel }} strokeWidth={1.4} strokeDasharray="6 5" pointerEvents="none" />
          ) : null;
        })()}

        {/* parts */}
        {schematic.parts.map((p) => {
          const sym = symbolFor(p);
          const color = strokeFor(p);
          if (p.kind === "netlabel") return <NetLabel key={p.id} part={p} color={color} showVoltage={showVoltages} />;
          const e = sym.extent;
          const [bx, by, bw, bh] = sym.box ?? [-e, -e * 0.7, e * 2, e * 1.4];
          return (
            <g key={p.id} data-kind="part" data-id={p.id} style={{ cursor: "pointer", color }}>
              <g transform={`translate(${p.x},${p.y}) rotate(${p.rot})${p.mirror ? " scale(-1,1)" : ""}`} className={p.mirror ? "sch-mirror" : undefined}>
                <rect x={bx} y={by} width={bw} height={bh} fill="transparent" />
                <g fill="none" stroke="currentColor" strokeWidth={p.id === selectedPart ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round">
                  {sym.draw(p)}
                </g>
              </g>
            </g>
          );
        })}

        {/* junction dots where 3+ things meet at a pin */}
        {[...counts.entries()].map(([ref, n]) => {
          const [pid, pin] = [ref.slice(0, ref.indexOf(".")), ref.slice(ref.indexOf(".") + 1)];
          const part = partMap.get(pid);
          if (!part || part.kind === "junction" || n < 2) return null;
          const pos = pinPos(part, pin);
          return pos ? <circle key={ref} cx={pos.x} cy={pos.y} r={3.2} style={{ fill: COLORS.wire }} pointerEvents="none" /> : null;
        })}

        {/* text layer: drawn last, with a halo in the background colour, so wires and
            part bodies never hide a label */}
        <g style={{ stroke: "var(--sch-bg)" }} strokeWidth={3.5} strokeLinejoin="round" paintOrder="stroke">
          {schematic.parts.map((p) => {
            if (p.kind === "netlabel") return null;
            const lab = labels.at.get(p.id);
            const t = lab && labelText(p, prefs);
            return (
              <g key={p.id} data-kind="part" data-id={p.id} style={{ cursor: "pointer", color: strokeFor(p) }}>
                {lab && t && (
                  <text x={lab.x} y={lab.y} textAnchor={lab.anchor} fontSize={11} fill="currentColor">
                    <tspan fontWeight={700}>{t.ref}</tspan>
                    {!lab.short && <tspan x={lab.x} dy={12}>{t.value}</tspan>}
                    {!lab.short && t.rating && <tspan fontSize={9} style={{ fill: "var(--sch-muted)" }}>{` ${t.rating}`}</tspan>}
                    {t.panel && (
                      <tspan x={lab.x} dy={12} fontSize={9.5} fontWeight={700} letterSpacing={0.5}>
                        {t.panel}
                      </tspan>
                    )}
                  </text>
                )}
                {showPinNumbers &&
                  p.pinNums &&
                  Object.entries(p.pinNums).map(([pin, num]) => {
                    const pos = pinPos(p, pin);
                    if (!pos || !num) return null;
                    return (
                      <text key={pin} x={pos.x + 3} y={pos.y - 3} fontSize={8.5} style={{ fill: COLORS.pinNum }}>
                        {num}
                      </text>
                    );
                  })}
                {showVoltages &&
                  p.voltages &&
                  Object.entries(p.voltages).map(([pin, v]) => {
                    const pos = pinPos(p, pin);
                    if (!pos) return null;
                    return (
                      <text key={pin} x={pos.x + 5} y={pos.y + 11} fontSize={9} fontWeight={600} style={{ fill: COLORS.volt }}>
                        {v}
                      </text>
                    );
                  })}
              </g>
            );
          })}
        </g>

        {keySize && <Key items={labels.key} x={sheet.x + 40} y={sheet.y + sheet.h} columns={keySize.columns} color={(id) => strokeFor(partMap.get(id)!)} />}

        {/* editable pin targets */}
        {showPins &&
          schematic.parts.flatMap((p) =>
            pinNames(p).map((pin) => {
              const pos = pinPos(p, pin)!;
              return (
                <circle
                  key={`${p.id}.${pin}`}
                  data-kind="pin"
                  data-id={`${p.id}.${pin}`}
                  cx={pos.x}
                  cy={pos.y}
                  r={5}
                  fill="rgba(37,99,235,0.15)"
                  stroke="rgba(37,99,235,0.7)"
                  strokeWidth={1}
                  style={{ cursor: "crosshair" }}
                />
              );
            }),
          )}

        {overlay}
    </PanZoomSvg>
  );
}

const KEY = { column: 190, row: 15, head: 22 };
const keyLayout = (n: number, w: number) => {
  const columns = Math.max(1, Math.min(n, Math.floor((w - 80) / KEY.column)));
  return { columns, h: KEY.head + Math.ceil(n / columns) * KEY.row + 25 };
};

/** Values that had no room next to their parts, below the drawing */
function Key({ items, x, y, columns, color }: { items: Labels["key"]; x: number; y: number; columns: number; color: (id: string) => string }) {
  const rows = Math.ceil(items.length / columns);
  return (
    <g fontSize={11}>
      <text x={x} y={y + 8} fontWeight={700} style={{ fill: COLORS.ink }}>
        Values without room on the drawing
      </text>
      {items.map((k, i) => (
        <g key={k.id} data-kind="part" data-id={k.id} style={{ cursor: "pointer" }}>
          <text x={x + Math.floor(i / rows) * KEY.column} y={y + KEY.head + 6 + (i % rows) * KEY.row} style={{ fill: color(k.id) }}>
            <tspan fontWeight={700}>{k.ref}</tspan>
            {`  ${k.text}`}
          </text>
        </g>
      ))}
    </g>
  );
}

function NetLabel({ part, color, showVoltage }: { part: Part; color: string; showVoltage?: boolean }) {
  const text = part.label ?? "";
  const v = showVoltage ? part.voltages?.net : undefined;
  const full = v ? `${text}  ${v}` : text;
  const w = full.length * 6.2 + 12;
  const h = 16;
  let rx = part.x, ry = part.y - h / 2;
  if (part.rot === 0) rx = part.x + 4;
  else if (part.rot === 180) rx = part.x - 4 - w;
  else if (part.rot === 90) { rx = part.x - w / 2; ry = part.y + 4; }
  else { rx = part.x - w / 2; ry = part.y - 4 - h; }
  return (
    <g data-kind="part" data-id={part.id} style={{ cursor: "pointer" }}>
      <circle cx={part.x} cy={part.y} r={2} style={{ fill: color }} />
      <rect x={rx} y={ry} width={w} height={h} rx={3} style={{ fill: "var(--sch-label-bg)", stroke: color }} strokeWidth={1.2} />
      <text x={rx + w / 2} y={ry + h / 2 + 3.8} textAnchor="middle" fontSize={10.5} fontWeight={700} style={{ fill: color }}>
        {text}
        {v && <tspan fontWeight={600} style={{ fill: COLORS.volt }}>{`  ${v}`}</tspan>}
      </text>
    </g>
  );
}
