"use client";

import { useMemo, type ReactNode } from "react";
import type { Part, Schematic } from "@/lib/schematic/types";
import type { Board, Fixture, Layout, LayoutWire, WireColor } from "@/lib/layout/types";
import { PPI, boardTerminalNames, fixtureTerminals, layoutBounds, terminalPos, type LayoutModel, type Pt } from "@/lib/layout/geometry";
import PanZoomSvg, { type Hit } from "./PanZoomSvg";

export type LayoutTarget =
  | { type: "part"; id: string } // schematic part (board-mounted or fixture's part)
  | { type: "fixture"; id: string }
  | { type: "term"; id: string }
  | { type: "wire"; id: string }
  | { type: "bg" };

interface Props {
  schematic: Schematic;
  layout: Layout;
  model: LayoutModel;
  selectedPart?: string | null;
  highlightWires?: Set<string>;
  highlightTerms?: Set<string>;
  highlightParts?: Set<string>;
  onTap?: (t: LayoutTarget) => void;
  className?: string;
}

const P = (v: number) => v * PPI;

export const WIRE_COLORS: Record<WireColor, { fill: string; stripe?: string; label: string }> = {
  red: { fill: "#dc2626", label: "B+ / high voltage" },
  black: { fill: "#1c1917", label: "Ground / return" },
  yellow: { fill: "#eab308", label: "Signal" },
  green: { fill: "#16a34a", label: "Heaters (6.3V AC)" },
  blue: { fill: "#2563eb", label: "OT plate lead" },
  white: { fill: "#f8fafc", label: "Mains neutral (PT lead)" },
  brown: { fill: "#92400e", label: "Mains line (hot)" },
  lightblue: { fill: "#60a5fa", label: "Mains neutral" },
  greenyellow: { fill: "#16a34a", stripe: "#facc15", label: "Safety earth" },
  redyellow: { fill: "#dc2626", stripe: "#facc15", label: "HV center tap" },
  orange: { fill: "#f97316", label: "Other" },
  bare: { fill: "#a8a29e", label: "Bare / tinned jumper" },
};

function toTarget(hit: Hit): LayoutTarget {
  if (!hit) return { type: "bg" };
  if (hit.kind === "part" || hit.kind === "fixture" || hit.kind === "term" || hit.kind === "wire") return { type: hit.kind, id: hit.id } as LayoutTarget;
  return { type: "bg" };
}

/** "1/2W" → 0.5, "5W" → 5, unknown → 0 */
function watts(rating?: string): number {
  if (!rating) return 0;
  const frac = rating.match(/(\d+)\s*\/\s*(\d+)\s*W/i);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const whole = rating.match(/(\d+(?:\.\d+)?)\s*W/i);
  return whole ? Number(whole[1]) : 0;
}

/* ---------- Resistor color code ---------- */
const BAND = ["#000000", "#8b4513", "#dc2626", "#f97316", "#facc15", "#16a34a", "#2563eb", "#7c3aed", "#6b7280", "#f8fafc"];
function resistorBands(value?: string): string[] | null {
  if (!value) return null;
  const m = value.replace(/\s/g, "").match(/^([\d.]+)([kKmM]?)/);
  if (!m) return null;
  const ohms = parseFloat(m[1]) * (m[2].toLowerCase() === "k" ? 1e3 : m[2] === "M" || m[2] === "m" ? 1e6 : 1);
  if (!ohms || !isFinite(ohms)) return null;
  const exp = Math.floor(Math.log10(ohms)) - 1;
  const sig = Math.round(ohms / 10 ** exp);
  const d1 = Math.floor(sig / 10) % 10;
  const d2 = sig % 10;
  return [BAND[d1], BAND[d2], exp >= 0 ? BAND[exp] : "#d4a017", "#d4a017"];
}

export default function LayoutCanvas({ schematic, layout, model, selectedPart, highlightWires, highlightTerms, highlightParts, onTap, className }: Props) {
  const box = useMemo(() => layoutBounds(layout), [layout]);
  const parts = useMemo(() => new Map(schematic.parts.map((p) => [p.id, p])), [schematic]);
  const pos = (ref: string) => terminalPos(model.idx, ref);
  const isHi = (partId?: string): boolean => !!partId && (partId === selectedPart || !!highlightParts?.has(partId));

  return (
    <PanZoomSvg bounds={box} className={className} background="#f5f5f4" onTap={onTap && ((h) => onTap(toTarget(h)))}>
      {/* chassis */}
      <rect x={0} y={0} width={P(layout.chassis.w)} height={P(layout.chassis.h)} rx={10} fill="#e7e5e4" stroke="#78716c" strokeWidth={4} />
      {layout.chassis.rearLabel && (
        <text x={P(layout.chassis.w) / 2} y={-12} textAnchor="middle" fontSize={16} fill="#78716c" fontWeight={600}>
          {layout.chassis.rearLabel}
        </text>
      )}
      {layout.chassis.frontLabel && (
        <text x={P(layout.chassis.w) / 2} y={P(layout.chassis.h) + 28} textAnchor="middle" fontSize={16} fill="#78716c" fontWeight={600}>
          {layout.chassis.frontLabel}
        </text>
      )}

      {layout.notes?.map((n, i) => (
        <foreignObject key={i} x={P(n.x)} y={P(n.y)} width={P(n.w ?? 4)} height={60} pointerEvents="none">
          <div style={{ fontSize: 13, lineHeight: 1.3, color: "#57534e", fontStyle: "italic" }}>{n.text}</div>
        </foreignObject>
      ))}

      {layout.boards.map((b) => (
        <BoardView key={b.id} board={b} highlightTerms={highlightTerms} />
      ))}

      {layout.fixtures.map((f) => (
        <FixtureView key={f.id} f={f} hi={isHi(f.part)} selected={!!f.part && f.part === selectedPart} highlightTerms={highlightTerms} />
      ))}

      {/* board-mounted components */}
      {layout.placements.map((pl) => {
        const part = parts.get(pl.part);
        const ends = Object.entries(pl.leads).map(([pin, t]) => ({ pin, at: pos(t) }));
        if (!part || ends.length < 2 || ends.some((e) => !e.at)) return null;
        // Electrolytics: draw from + to −
        const ordered = part.kind === "ecap" ? [...ends].sort((a) => (a.pin === "+" ? -1 : 1)) : ends;
        return (
          <ComponentBody
            key={pl.part}
            part={part}
            a={ordered[0].at!}
            b={ordered[1].at!}
            hi={isHi(pl.part)}
            selected={pl.part === selectedPart}
          />
        );
      })}

      {/* wires on top */}
      {layout.wires.map((w) => (
        <WireView key={w.id} wire={w} pts={[pos(w.a), ...(w.via ?? []).map(([x, y]) => ({ x, y })), pos(w.b)]} hi={!!highlightWires?.has(w.id)} />
      ))}

      {/* clickable terminals */}
      {[...model.netOfTerminal.keys()].map((t) => {
        const at = pos(t);
        if (!at) return null;
        const hot = highlightTerms?.has(t);
        return (
          <circle
            key={t}
            data-kind="term"
            data-id={t}
            cx={P(at.x)}
            cy={P(at.y)}
            r={hot ? 10 : 8}
            fill="transparent"
            stroke={hot ? "#f59e0b" : "transparent"}
            strokeWidth={3}
            style={{ cursor: "pointer" }}
          />
        );
      })}
    </PanZoomSvg>
  );
}

function BoardView({ board: b, highlightTerms }: { board: Board; highlightTerms?: Set<string> }) {
  const x1 = P(b.x - 0.35);
  const y1 = P(b.y - 0.3);
  const w = P((b.cols - 1) * b.pitch + 0.7);
  const h = P((b.rows.length - 1) * b.rowPitch + 0.6);
  const fill = b.kind === "eyelet" ? "#c8a46b" : b.kind === "turret" ? "#7c5a35" : "#d6d3d1";
  return (
    <g pointerEvents="none">
      <rect x={x1} y={y1} width={w} height={b.kind === "tagstrip" ? P(0.25) : h} rx={6} fill={fill} stroke="#6b4f2f" strokeWidth={2} />
      {b.label && (
        <text x={x1 + 6} y={y1 - 6} fontSize={13} fontWeight={700} fill="#57534e" stroke="#e7e5e4" strokeWidth={4} paintOrder="stroke">
          {b.label}
        </text>
      )}
      {boardTerminalNames(b).map((name) => {
        const [, t] = name.split(".");
        const m = t.match(/^([a-z]+)(\d+)$/)!;
        const r = b.rows.indexOf(m[1]);
        const c = Number(m[2]);
        const cx = P(b.x + (c - 1) * b.pitch);
        const cy = P(b.y + r * b.rowPitch);
        const hot = highlightTerms?.has(name);
        return (
          <g key={name}>
            {b.kind === "turret" ? (
              <circle cx={cx} cy={cy} r={9} fill="#e5e7eb" stroke={hot ? "#f59e0b" : "#6b7280"} strokeWidth={hot ? 4 : 2} />
            ) : b.kind === "tagstrip" ? (
              <rect x={cx - 6} y={cy - 10} width={12} height={20} rx={2} fill="#d4d4d8" stroke={hot ? "#f59e0b" : "#52525b"} strokeWidth={hot ? 4 : 1.5} />
            ) : (
              <>
                <circle cx={cx} cy={cy} r={7} fill="#e0b84a" stroke={hot ? "#f59e0b" : "#8a6d0b"} strokeWidth={hot ? 4 : 1.5} />
                <circle cx={cx} cy={cy} r={2.5} fill="#3b2f1b" />
              </>
            )}
            {r === 0 && (
              <text x={cx} y={cy - 13} textAnchor="middle" fontSize={9} fill="#57534e">
                {c}
              </text>
            )}
          </g>
        );
      })}
      {b.groundCols?.map((c) => (
        <text key={c} x={P(b.x + (c - 1) * b.pitch)} y={y1 + h + 14} textAnchor="middle" fontSize={10} fill="#57534e">
          ⏚
        </text>
      ))}
    </g>
  );
}

function FixtureView({ f, hi, selected, highlightTerms }: { f: Fixture; hi: boolean; selected: boolean; highlightTerms?: Set<string> }) {
  const cx = P(f.x);
  const cy = P(f.y);
  const stroke = selected ? "#2563eb" : hi ? "#d97706" : "#292524";
  const sw = selected || hi ? 5 : 2;
  const terms = Object.entries(fixtureTerminals(f));
  const termDot = (name: string, dx: number, dy: number, label?: ReactNode) => {
    const ref = `${f.id}.${name}`;
    const hot = highlightTerms?.has(ref);
    return (
      <g key={name}>
        <circle cx={cx + P(dx)} cy={cy + P(dy)} r={7} fill={hot ? "#fbbf24" : "#d6d3d1"} stroke="#44403c" strokeWidth={1.5} />
        {label}
      </g>
    );
  };

  let body: ReactNode = null;
  switch (f.kind) {
    case "octal":
    case "noval": {
      const r = f.kind === "octal" ? 60 : 48;
      body = (
        <>
          <circle cx={cx} cy={cy} r={r} fill="#44403c" stroke={stroke} strokeWidth={sw} />
          {f.kind === "octal" ? (
            <rect x={cx - 6} y={cy - r + 2} width={12} height={14} fill="#e7e5e4" />
          ) : (
            <circle cx={cx} cy={cy - 33} r={5} fill="#e7e5e4" />
          )}
          <circle cx={cx} cy={cy} r={f.kind === "octal" ? 14 : 8} fill="#292524" />
          {terms.map(([name, [dx, dy]]) => {
            // number just outside the pin, away from center
            const len = Math.hypot(dx, dy) || 1;
            const lx = cx + P(dx) + (dx / len) * 15;
            const ly = cy + P(dy) + (dy / len) * 15 + 4;
            return termDot(
              name,
              dx,
              dy,
              <text x={lx} y={ly} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1c1917">
                {name}
              </text>,
            );
          })}
        </>
      );
      break;
    }
    case "pot":
      body = (
        <>
          <circle cx={cx} cy={cy} r={45} fill="#a8a29e" stroke={stroke} strokeWidth={sw} />
          <rect x={cx - 34} y={cy - 56} width={68} height={14} rx={3} fill="#78716c" />
          {terms.map(([name, [dx, dy]]) =>
            termDot(
              name,
              dx,
              dy,
              <text x={cx + P(dx)} y={cy + P(dy) - 12} textAnchor="middle" fontSize={11} fontWeight={700}>
                {name}
              </text>,
            ),
          )}
        </>
      );
      break;
    case "transformer": {
      const w = P(f.w ?? 2);
      const h = P(f.h ?? 1.5);
      body = (
        <>
          <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={8} fill="#3f3f46" stroke={stroke} strokeWidth={sw} />
          <text x={cx} y={cy + 5} textAnchor="middle" fontSize={Math.min(15, (w / f.label.length) * 1.7)} fontWeight={700} fill="#fafaf9">
            {f.label}
          </text>
          {f.leads?.map((l) => {
            const [dx, dy] = fixtureTerminals(f)[l.name];
            const c = WIRE_COLORS[l.color];
            return (
              <g key={l.name}>
                <line x1={cx + P(dx)} y1={cy + h / 2} x2={cx + P(dx)} y2={cy + P(dy)} stroke="#44403c" strokeWidth={7} />
                <line x1={cx + P(dx)} y1={cy + h / 2} x2={cx + P(dx)} y2={cy + P(dy)} stroke={c.fill} strokeWidth={5} />
                {c.stripe && <line x1={cx + P(dx)} y1={cy + h / 2} x2={cx + P(dx)} y2={cy + P(dy)} stroke={c.stripe} strokeWidth={5} strokeDasharray="4 4" />}
                {termDot(l.name, dx, dy)}
              </g>
            );
          })}
        </>
      );
      break;
    }
    case "jack":
      body = (
        <>
          <rect x={cx - 25} y={cy - 30} width={50} height={60} rx={6} fill="#a8a29e" stroke={stroke} strokeWidth={sw} />
          {terms.map(([name, [dx, dy]]) =>
            termDot(
              name,
              dx,
              dy,
              <text x={cx + P(dx)} y={cy + P(dy) - 12} textAnchor="middle" fontSize={10}>
                {name === "tip" ? "T" : "S"}
              </text>,
            ),
          )}
        </>
      );
      break;
    case "groundlug":
      body = (
        <>
          <circle cx={cx} cy={cy} r={11} fill="#d6d3d1" stroke={stroke} strokeWidth={sw} />
          <path d={`M${cx - 7},${cy + 1} h14 M${cx - 4.5},${cy + 4.5} h9 M${cx - 2},${cy + 8} h4 M${cx},${cy + 1} v-8`} stroke="#292524" strokeWidth={1.6} />
        </>
      );
      break;
    default:
      body = (
        <>
          <rect x={cx - 30} y={cy - 32} width={f.kind === "iec" ? 70 : 60} height={64} rx={6} fill="#a8a29e" stroke={stroke} strokeWidth={sw} transform={f.kind === "iec" ? `translate(-5,0)` : undefined} />
          {terms.map(([name, [dx, dy]]) =>
            termDot(
              name,
              dx,
              dy,
              f.kind === "iec" ? (
                <text x={cx + P(dx)} y={cy + P(dy) - 12} textAnchor="middle" fontSize={10} fontWeight={700}>
                  {name}
                </text>
              ) : undefined,
            ),
          )}
        </>
      );
  }

  const labelY = f.kind === "octal" ? cy + 86 : f.kind === "noval" ? cy + 72 : cy + 52;
  return (
    <g data-kind="fixture" data-id={f.id} style={{ cursor: "pointer" }}>
      {body}
      {f.kind !== "transformer" && f.kind !== "groundlug" && (
        <text x={cx} y={labelY} textAnchor="middle" fontSize={13} fontWeight={700} fill={selected ? "#2563eb" : "#292524"} stroke="#e7e5e4" strokeWidth={4} paintOrder="stroke" pointerEvents="none">
          {f.label}
        </text>
      )}
    </g>
  );
}

function ComponentBody({ part, a, b, hi, selected }: { part: Part; a: Pt; b: Pt; hi: boolean; selected: boolean }) {
  const ax = P(a.x), ay = P(a.y), bx = P(b.x), by = P(b.y);
  const dist = Math.hypot(bx - ax, by - ay);
  const ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  const fiveW = watts(part.rating) >= 2;
  const kind = part.kind;
  const len = Math.min(dist * 0.62, kind === "ecap" ? 60 : fiveW ? 58 : 42);
  const thick = kind === "ecap" ? 26 : kind === "capacitor" ? 20 : fiveW ? 18 : 12;
  const ring = selected ? "#2563eb" : hi ? "#f59e0b" : "transparent";
  const bands = kind === "resistor" && !fiveW ? resistorBands(part.value) : null;
  const vertical = Math.abs(Math.abs(ang) - 90) < 30;

  return (
    <g data-kind="part" data-id={part.id} style={{ cursor: "pointer" }}>
      <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#9ca3af" strokeWidth={2.5} />
      <g transform={`translate(${mx},${my}) rotate(${ang})`}>
        <rect x={-len / 2 - 6} y={-thick / 2 - 6} width={len + 12} height={thick + 12} rx={8} fill="transparent" stroke={ring} strokeWidth={4} />
        {kind === "resistor" && (
          <>
            <rect x={-len / 2} y={-thick / 2} width={len} height={thick} rx={thick / 2.5} fill={fiveW ? "#f5f5f4" : "#d9c39a"} stroke="#78716c" strokeWidth={1.2} />
            {bands?.map((c, i) => (
              <rect key={i} x={-len / 2 + 7 + i * ((len - 18) / 4) + (i === 3 ? 5 : 0)} y={-thick / 2} width={3.5} height={thick} fill={c} />
            ))}
          </>
        )}
        {kind === "capacitor" && <rect x={-len / 2} y={-thick / 2} width={len} height={thick} rx={7} fill="#ea7a2b" stroke="#9a3412" strokeWidth={1.2} />}
        {kind === "ecap" && (
          <>
            <rect x={-len / 2} y={-thick / 2} width={len} height={thick} rx={5} fill="#1e3a8a" stroke="#0f172a" strokeWidth={1.2} />
            {/* stripe marks the NEGATIVE end */}
            <rect x={len / 2 - 14} y={-thick / 2} width={9} height={thick} fill="#cbd5e1" />
            <text x={-len / 2 + 9} y={5} fontSize={14} fontWeight={800} fill="#f8fafc" transform={vertical ? `rotate(${-ang}, ${-len / 2 + 9}, 0)` : undefined} textAnchor="middle">
              +
            </text>
          </>
        )}
        {!["resistor", "capacitor", "ecap"].includes(kind) && <rect x={-len / 2} y={-thick / 2} width={len} height={thick} rx={4} fill="#d6d3d1" stroke="#57534e" />}
      </g>
      <text
        x={vertical ? mx + thick / 2 + 8 : mx}
        y={vertical ? my + 4 : my - thick / 2 - 8}
        textAnchor={vertical ? "start" : "middle"}
        fontSize={12}
        fontWeight={700}
        fill={selected ? "#2563eb" : "#292524"}
        pointerEvents="none"
      >
        {part.ref}
      </text>
    </g>
  );
}

function WireView({ wire, pts, hi }: { wire: LayoutWire; pts: (Pt | null)[]; hi: boolean }) {
  if (pts.some((p) => !p)) return null;
  const d = (pts as Pt[]).map((p) => `${P(p.x)},${P(p.y)}`).join(" ");
  const c = WIRE_COLORS[wire.color];
  const bare = wire.color === "bare";
  const width = bare ? 3 : 5;
  return (
    <g data-kind="wire" data-id={wire.id} style={{ cursor: "pointer" }}>
      <polyline points={d} fill="none" stroke="transparent" strokeWidth={16} />
      {hi && <polyline points={d} fill="none" stroke="#f59e0b" strokeWidth={width + 10} strokeOpacity={0.55} strokeLinejoin="round" strokeLinecap="round" />}
      {wire.style === "shielded" && <polyline points={d} fill="none" stroke="#57534e" strokeWidth={width + 6} strokeLinejoin="round" strokeLinecap="round" strokeDasharray="2 3" />}
      <polyline points={d} fill="none" stroke={bare ? "#57534e" : "#1c1917"} strokeOpacity={0.55} strokeWidth={width + 2} strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={d} fill="none" stroke={c.fill} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round" />
      {c.stripe && <polyline points={d} fill="none" stroke={c.stripe} strokeWidth={width} strokeDasharray="6 6" strokeLinejoin="round" />}
      {wire.style === "twisted" && <polyline points={d} fill="none" stroke="#1c1917" strokeOpacity={0.45} strokeWidth={1.2} strokeDasharray="3 5" />}
    </g>
  );
}
