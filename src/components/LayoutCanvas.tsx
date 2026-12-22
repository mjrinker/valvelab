"use client";

import { DEFAULT_PREFS, usePrefs, type PartLooks } from "@/lib/prefs";
import { useMemo, type ReactNode } from "react";
import type { Part, Schematic } from "@/lib/schematic/types";
import type { Board, Fixture, Layout, LayoutWire, PartLook, WireColor } from "@/lib/layout/types";
import { effectiveLook, watts } from "@/lib/layout/looks";
import { displayValue, plainDigits } from "@/lib/schematic/format";
import { PPI, allTerminals, boardRect, boardTerminalAt, boardTerminalNames, fixtureTerminals, layoutBounds, rot, terminalPos, type LayoutModel, type Pt } from "@/lib/layout/geometry";
import PanZoomSvg, { type Hit, type PointerMods } from "./PanZoomSvg";

export type LayoutTarget =
  | { type: "part"; id: string }
  | { type: "fixture"; id: string }
  | { type: "term"; id: string }
  | { type: "wire"; id: string }
  /** Editor handles: a wire bend point, id "<wireId>:<index>" */
  | { type: "via"; id: string }
  /** Editor: a board (only when boards are selectable) */
  | { type: "board"; id: string }
  | { type: "bg" };

interface Props {
  schematic: Schematic;
  layout: Layout;
  model: LayoutModel;
  selectedPart?: string | null;
  /** Editor: the selected fixture, for ones that aren't a schematic part */
  selectedFixture?: string | null;
  highlightWires?: Set<string>;
  highlightTerms?: Set<string>;
  highlightParts?: Set<string>;
  onTap?: (t: LayoutTarget) => void;
  className?: string;
  /** Per-part mark colour (review mode) */
  partColors?: Map<string, string>;
  /** Pan to keep this part in view when it changes (review navigation) */
  focusPart?: string | null;
  /** Editor: gestures (return true from onDown to take over the drag instead of panning) */
  onDown?: (t: LayoutTarget, pt: Pt, mods: PointerMods) => boolean;
  onMove?: (pt: Pt) => void;
  onUp?: () => void;
  /** Editor: drawn on top of everything (handles, previews), in drawing units */
  overlay?: ReactNode;
  /** Editor: make every terminal clickable, not just the connected ones */
  allTerms?: boolean;
  cursor?: string;
  /** Editor: boards can be clicked and dragged; this one is selected */
  boardsSelectable?: boolean;
  selectedBoard?: string | null;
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
  if (["part", "fixture", "term", "wire", "via", "board"].includes(hit.kind)) return { type: hit.kind, id: hit.id } as LayoutTarget;
  return { type: "bg" };
}

/* ---------- Resistor color code ---------- */
const BAND = ["#000000", "#8b4513", "#dc2626", "#f97316", "#facc15", "#16a34a", "#2563eb", "#7c3aed", "#6b7280", "#f8fafc"];
function resistorBands(value?: string): string[] | null {
  if (!value) return null;
  const m = plainDigits(value).replace(/\s/g, "").match(/^([\d.]+)([kKmM]?)/);
  if (!m) return null;
  const ohms = parseFloat(m[1]) * (m[2].toLowerCase() === "k" ? 1e3 : m[2] === "M" || m[2] === "m" ? 1e6 : 1);
  if (!ohms || !isFinite(ohms)) return null;
  const exp = Math.floor(Math.log10(ohms)) - 1;
  const sig = Math.round(ohms / 10 ** exp);
  const d1 = Math.floor(sig / 10) % 10;
  const d2 = sig % 10;
  return [BAND[d1], BAND[d2], exp >= 0 ? BAND[exp] : "#d4a017", "#d4a017"];
}

/** Five-band (1%) code: three digits, multiplier, brown tolerance band. */
function resistorBands5(value?: string): string[] | null {
  const four = resistorBands(value);
  if (!four || !value) return null;
  const m = plainDigits(value).replace(/\s/g, "").match(/^([\d.]+)([kKmM]?)/)!;
  const ohms = parseFloat(m[1]) * (m[2].toLowerCase() === "k" ? 1e3 : m[2] === "M" || m[2] === "m" ? 1e6 : 1);
  const exp = Math.floor(Math.log10(ohms)) - 2;
  const sig = Math.round(ohms / 10 ** exp);
  const digits = [Math.floor(sig / 100) % 10, Math.floor(sig / 10) % 10, sig % 10];
  return [...digits.map((d) => BAND[d]), exp >= 0 ? BAND[exp] : exp === -1 ? "#d4a017" : "#c0c0c0", BAND[1]];
}

const FILM: Record<PartLooks["lookFilm"], { fill: string; edge: string; rx: number }> = {
  "orange-drop": { fill: "#ea7a2b", edge: "#9a3412", rx: 9 },
  mallory: { fill: "#e9c63b", edge: "#92740e", rx: 3 },
  mustard: { fill: "#c99a2e", edge: "#7c5a10", rx: 10 },
  "blue-molded": { fill: "#2f5fa8", edge: "#172554", rx: 5 },
};
const ECAP: Record<PartLooks["lookEcap"], { fill: string; stripe: string; text: string }> = {
  blue: { fill: "#1e3a8a", stripe: "#cbd5e1", text: "#f8fafc" },
  black: { fill: "#1c1917", stripe: "#a8a29e", text: "#f5f5f4" },
  silver: { fill: "#c7cbd1", stripe: "#1c1917", text: "#1c1917" },
};

/** Something drawn that the schematic doesn't have: shown as a plain box with its name. */
const stray = (id: string): Part => ({ id, ref: `${id}?`, kind: "block", x: 0, y: 0, rot: 0 });

export default function LayoutCanvas({
  schematic,
  layout,
  model,
  selectedPart,
  selectedFixture,
  highlightWires,
  highlightTerms,
  highlightParts,
  onTap,
  className,
  partColors,
  focusPart,
  onDown,
  onMove,
  onUp,
  overlay,
  allTerms,
  cursor,
  boardsSelectable,
  selectedBoard,
}: Props) {
  const prefs = usePrefs();
  const looks: PartLooks = prefs;
  const box = useMemo(() => layoutBounds(layout), [layout]);
  const cx0 = layout.chassis.x ?? 0;
  const cy0 = layout.chassis.y ?? 0;
  const parts = useMemo(() => new Map(schematic.parts.map((p) => [p.id, p])), [schematic]);
  const pos = (ref: string) => terminalPos(model.idx, ref);
  /** Parts across the same two terminals (a cathode resistor and its bypass cap) sit side by side, not on top of each other */
  const shifts = useMemo(() => {
    const groups = new Map<string, string[]>();
    for (const pl of layout.placements) {
      const key = Object.values(pl.leads).sort().join("|");
      groups.set(key, [...(groups.get(key) ?? []), pl.part]);
    }
    return new Map([...groups.values()].filter((g) => g.length > 1).flatMap((g) => g.map((id, i) => [id, (i - (g.length - 1) / 2) * 27] as const)));
  }, [layout]);
  /** A placed part's style, and for resistors the value to write on it (always on wirewounds: they have no bands) */
  const drawnAs = (part: Part, own?: PartLook) => {
    const look = effectiveLook(part, own, looks);
    const written = part.kind === "resistor" && (prefs.resistorMarks === "value" || look === "wirewound");
    return { look, written: written ? displayValue(part, prefs) : undefined };
  };
  const isHi = (partId?: string): boolean => !!partId && (partId === selectedPart || !!highlightParts?.has(partId));
  // Where the focused part sits in the drawing (fixture centre, or the middle of its leads)
  const focusAt = useMemo(() => {
    if (!focusPart) return null;
    const f = layout.fixtures.find((x) => x.part === focusPart);
    if (f) return { x: P(f.x), y: P(f.y) };
    const pl = layout.placements.find((x) => x.part === focusPart);
    const ends = pl ? Object.values(pl.leads).map((t) => terminalPos(model.idx, t)).filter((p): p is Pt => !!p) : [];
    return ends.length ? { x: P(ends.reduce((s, p) => s + p.x, 0) / ends.length), y: P(ends.reduce((s, p) => s + p.y, 0) / ends.length) } : null;
  }, [focusPart, layout, model]);

  return (
    <PanZoomSvg
      bounds={box}
      className={className}
      background="var(--lay-bg)"
      focus={focusAt}
      cursor={cursor}
      onTap={onTap && ((h) => onTap(toTarget(h)))}
      onDown={onDown && ((h, pt, m) => onDown(toTarget(h), { x: pt.x / PPI, y: pt.y / PPI }, m))}
      onMove={onMove && ((pt) => onMove({ x: pt.x / PPI, y: pt.y / PPI }))}
      onUp={onUp && (() => onUp())}
    >
      {/* chassis */}
      <rect x={P(cx0)} y={P(cy0)} width={P(layout.chassis.w)} height={P(layout.chassis.h)} rx={10} style={{ fill: "var(--lay-chassis)", stroke: "var(--lay-edge)" }} strokeWidth={4} />
      {layout.chassis.folds?.map((f, i) =>
        "y" in f ? (
          <line key={`fold${i}`} x1={P(cx0)} x2={P(cx0 + layout.chassis.w)} y1={P(f.y)} y2={P(f.y)} style={{ stroke: "var(--lay-edge)" }} strokeWidth={2.5} strokeDasharray="18 10" />
        ) : (
          <line key={`fold${i}`} y1={P(cy0)} y2={P(cy0 + layout.chassis.h)} x1={P(f.x)} x2={P(f.x)} style={{ stroke: "var(--lay-edge)" }} strokeWidth={2.5} strokeDasharray="18 10" />
        ),
      )}
      {layout.chassis.panels?.map((pn, i) => (
        <text
          key={`panel${i}`}
          x={P(pn.x)}
          y={P(pn.y)}
          fontSize={14}
          fontWeight={700}
          letterSpacing={1}
          style={{ fill: "var(--lay-edge)", stroke: "var(--lay-chassis)", textTransform: "uppercase" }}
          strokeWidth={5}
          paintOrder="stroke"
          pointerEvents="none"
        >
          {pn.label.toUpperCase()}
        </text>
      ))}
      {layout.chassis.rearLabel && (
        <text x={P(cx0 + layout.chassis.w / 2)} y={P(cy0) - 12} textAnchor="middle" fontSize={16} style={{ fill: "var(--lay-edge)" }} fontWeight={600}>
          {layout.chassis.rearLabel}
        </text>
      )}
      {layout.chassis.frontLabel && (
        <text x={P(cx0 + layout.chassis.w / 2)} y={P(cy0 + layout.chassis.h) + 28} textAnchor="middle" fontSize={16} style={{ fill: "var(--lay-edge)" }} fontWeight={600}>
          {layout.chassis.frontLabel}
        </text>
      )}

      {layout.notes?.map((n, i) => (
        <foreignObject key={i} x={P(n.x)} y={P(n.y)} width={P(n.w ?? 4)} height={60} pointerEvents="none">
          <div style={{ fontSize: 13, lineHeight: 1.3, color: "var(--lay-text)", fontStyle: "italic" }}>{n.text}</div>
        </foreignObject>
      ))}

      {layout.boards.map((b) => (
        <BoardView key={b.id} board={b} highlightTerms={highlightTerms} selectable={boardsSelectable} selected={b.id === selectedBoard} />
      ))}

      {layout.fixtures.map((f) => (
        <FixtureView key={f.id} f={f} hi={isHi(f.part)} selected={f.id === selectedFixture || (!!f.part && f.part === selectedPart)} highlightTerms={highlightTerms} part={f.part ? parts.get(f.part) : undefined} looks={looks} mark={f.part ? partColors?.get(f.part) : undefined} />
      ))}

      {/* board-mounted components */}
      {layout.placements.map((pl) => {
        const part = parts.get(pl.part) ?? stray(pl.part);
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
            {...drawnAs(part, pl.look)} shift={shifts.get(pl.part)}
            mark={partColors?.get(pl.part)}
          />
        );
      })}

      {/* wires on top */}
      {layout.wires.map((w) => (
        <WireView key={w.id} wire={w} pts={[pos(w.a), ...(w.via ?? []).map(([x, y]) => ({ x, y })), pos(w.b)]} hi={!!highlightWires?.has(w.id)} />
      ))}

      {/* labels on top of the wires, with a halo, so a wire never hides a name */}
      {layout.fixtures.map((f) => (
        <FixtureView key={`label-${f.id}`} f={f} hi={false} selected={f.id === selectedFixture || (!!f.part && f.part === selectedPart)} labelOnly />
      ))}
      {layout.placements.map((pl) => {
        const part = parts.get(pl.part) ?? stray(pl.part);
        const ends = Object.entries(pl.leads).map(([pin, t]) => ({ pin, at: pos(t) }));
        if (!part || ends.length < 2 || ends.some((e) => !e.at)) return null;
        const ordered = part.kind === "ecap" ? [...ends].sort((a) => (a.pin === "+" ? -1 : 1)) : ends;
        return <ComponentBody key={`label-${pl.part}`} part={part} a={ordered[0].at!} b={ordered[1].at!} hi={false} selected={pl.part === selectedPart} {...drawnAs(part, pl.look)} shift={shifts.get(pl.part)} labelOnly />;
      })}

      {/* clickable terminals */}
      {(allTerms ? allTerminals(layout) : [...model.netOfTerminal.keys()]).map((t) => {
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
      {overlay}
    </PanZoomSvg>
  );
}

function BoardView({
  board: b,
  highlightTerms,
  selectable,
  selected,
}: {
  board: Board;
  highlightTerms?: Set<string>;
  selectable?: boolean;
  selected?: boolean;
}) {
  const [rx, ry, rw, rh] = boardRect(b);
  const fill = b.kind === "eyelet" ? "#c8a46b" : b.kind === "turret" ? "#7c5a35" : "#d6d3d1";
  const grid = !b.terminals;
  return (
    <g pointerEvents={selectable ? undefined : "none"} {...(selectable && { "data-kind": "board", "data-id": b.id, style: { cursor: "move" } })}>
      <rect
        x={P(rx)}
        y={P(ry)}
        width={P(rw)}
        height={b.kind === "tagstrip" && grid ? P(0.25) : P(rh)}
        rx={6}
        fill={fill}
        stroke={selected ? "#2563eb" : "#6b4f2f"}
        strokeWidth={selected ? 5 : 2}
      />
      {b.label && (
        <text x={P(rx) + 6} y={P(ry) - 6} fontSize={13} fontWeight={700} style={{ fill: "var(--lay-text)", stroke: "var(--lay-halo)" }} strokeWidth={4} paintOrder="stroke">
          {b.label}
        </text>
      )}
      {boardTerminalNames(b).map((full) => {
        const name = full.slice(b.id.length + 1);
        const at = boardTerminalAt(b, name)!;
        const cx = P(at.x);
        const cy = P(at.y);
        const hot = highlightTerms?.has(full);
        const m = grid ? name.match(/^([a-z]+)(\d+)$/) : null;
        return (
          <g key={full}>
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
            {m && b.rows?.indexOf(m[1]) === 0 && (
              <text x={cx} y={cy - 13} textAnchor="middle" fontSize={9} fill="#57534e">
                {m[2]}
              </text>
            )}
          </g>
        );
      })}
      {grid &&
        b.groundCols?.map((c) => (
          <text key={c} x={P((b.x ?? 0) + (c - 1) * (b.pitch ?? 0.5))} y={P(ry + rh) + 14} textAnchor="middle" fontSize={10} style={{ fill: "var(--lay-text)" }}>
            ⏚
          </text>
        ))}
    </g>
  );
}

function FixtureView({
  f,
  hi,
  selected,
  highlightTerms,
  labelOnly,
  part,
  looks,
  mark,
}: {
  f: Fixture;
  /** The schematic part it is */
  part?: Part;
  hi: boolean;
  selected: boolean;
  highlightTerms?: Set<string>;
  looks?: PartLooks;
  /** Review-state colour, drawn as a ring around the fixture */
  mark?: string;
  /** Render only the name label (the top text layer), or everything but it */
  labelOnly?: boolean;
}) {
  const cx = P(f.x);
  const cy = P(f.y);
  const r0 = f.rot ?? 0;
  const stroke = selected ? "#2563eb" : hi ? "#d97706" : (mark ?? "#292524");
  const sw = selected || hi ? 5 : mark ? 4 : 2;
  /** terminal offsets with the fixture's rotation applied (inches) */
  const terms = Object.entries(fixtureTerminals(f)).map(([name, [dx, dy]]) => [name, rot(dx, dy, r0)] as [string, [number, number]]);
  const at = (name: string) => terms.find((t) => t[0] === name)?.[1] ?? [0, 0];
  /** body drawn in un-rotated local coords, rotated as a group (text inside stays with the body) */
  const rotated = (children: ReactNode) => <g transform={r0 ? `rotate(${r0}, ${cx}, ${cy})` : undefined}>{children}</g>;
  const termDot = (name: string, label?: ReactNode) => {
    const [dx, dy] = at(name);
    const hot = highlightTerms?.has(`${f.id}.${name}`);
    return (
      <g key={name}>
        <circle cx={cx + P(dx)} cy={cy + P(dy)} r={7} fill={hot ? "#fbbf24" : "#d6d3d1"} stroke="#44403c" strokeWidth={1.5} />
        {label}
      </g>
    );
  };
  /** label placed just outside a terminal, away from the fixture center, always upright */
  const outsideLabel = (name: string, text: string, dist = 15, size = 11) => {
    const [dx, dy] = at(name);
    const len = Math.hypot(dx, dy) || 1;
    return (
      <text x={cx + P(dx) + (dx / len) * dist} y={cy + P(dy) + (dy / len) * dist + size / 3} textAnchor="middle" fontSize={size} fontWeight={700} style={{ fill: "var(--lay-strong)" }}>
        {text}
      </text>
    );
  };
  const aboveLabel = (name: string, text: string, size = 10) => {
    const [dx, dy] = at(name);
    return (
      <text x={cx + P(dx)} y={cy + P(dy) - 12} textAnchor="middle" fontSize={size} fontWeight={700}>
        {text}
      </text>
    );
  };

  let body: ReactNode = null;
  switch (f.kind) {
    case "octal":
    case "noval":
    case "mini7": {
      const r = f.kind === "octal" ? 60 : f.kind === "noval" ? 48 : 44;
      body = (
        <>
          {rotated(
            <>
              <circle cx={cx} cy={cy} r={r} fill="#44403c" stroke={stroke} strokeWidth={sw} />
              {f.kind === "octal" ? <rect x={cx - 6} y={cy - r + 2} width={12} height={14} fill="#e7e5e4" /> : <circle cx={cx} cy={cy - r + 14} r={5} fill="#e7e5e4" />}
              <circle cx={cx} cy={cy} r={f.kind === "octal" ? 14 : 8} fill="#292524" />
            </>,
          )}
          {terms.map(([name]) => termDot(name, outsideLabel(name, name)))}
        </>
      );
      break;
    }
    case "pot":
      body = (
        <>
          {rotated(
            <>
              <circle cx={cx} cy={cy} r={45} fill="#a8a29e" stroke={stroke} strokeWidth={sw} />
              <rect x={cx - 34} y={cy - 56} width={68} height={14} rx={3} fill="#78716c" />
            </>,
          )}
          {terms.map(([name]) => termDot(name, aboveLabel(name, name, 11)))}
        </>
      );
      break;
    case "transformer": {
      const w = P(f.w ?? 2);
      const h = P(f.h ?? 1.5);
      const circle = f.shape === "circle";
      body = (
        <>
          {rotated(
            circle ? (
              <circle cx={cx} cy={cy} r={w / 2} fill="#3f3f46" stroke={stroke} strokeWidth={sw} />
            ) : (
              <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={8} fill="#3f3f46" stroke={stroke} strokeWidth={sw} />
            ),
          )}
          <text x={cx} y={cy + 5} textAnchor="middle" fontSize={Math.min(15, (w / Math.max(4, f.label.length)) * 1.7)} fontWeight={700} fill="#fafaf9" pointerEvents="none">
            {f.label}
          </text>
          {f.leads?.map((l) => {
            const [dx, dy] = at(l.name);
            const c = WIRE_COLORS[l.color];
            // lead runs from the body edge toward the terminal
            const len = Math.hypot(dx, dy) || 1;
            const edge = circle ? w / 2 : Math.min(w, h) / 2;
            const sx = l.at ? cx + (dx / len) * edge : cx + P(dx);
            const sy = l.at ? cy + (dy / len) * edge : cy + h / 2;
            return (
              <g key={l.name}>
                <line x1={sx} y1={sy} x2={cx + P(dx)} y2={cy + P(dy)} stroke="#44403c" strokeWidth={7} />
                <line x1={sx} y1={sy} x2={cx + P(dx)} y2={cy + P(dy)} stroke={c.fill} strokeWidth={5} />
                {c.stripe && <line x1={sx} y1={sy} x2={cx + P(dx)} y2={cy + P(dy)} stroke={c.stripe} strokeWidth={5} strokeDasharray="4 4" />}
                {termDot(l.name)}
              </g>
            );
          })}
        </>
      );
      break;
    }
    case "jack":
    case "jacksw":
      body = (
        <>
          {rotated(<JackBody cx={cx} cy={cy} w={50} h={60} look={f.look ?? looks?.lookJack ?? "switchcraft"} stroke={stroke} sw={sw} />)}
          {terms.map(([name]) => termDot(name, aboveLabel(name, name === "tip" ? "T" : name === "sleeve" ? "S" : "SW")))}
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
    case "joint":
      body = <circle cx={cx} cy={cy} r={6} fill="#a8a29e" stroke={stroke} strokeWidth={selected || hi ? 4 : 1.5} />;
      break;
    case "generic": {
      const w = P(f.w ?? 0.8);
      const h = P(f.h ?? 0.6);
      const jack = part?.kind === "jack" || part?.kind === "jacksw" ? effectiveLook(part, f.look, looks ?? { ...DEFAULT_PREFS }) : null;
      body = (
        <>
          {rotated(
            jack ? (
              <JackBody cx={cx} cy={cy} w={w} h={h} look={jack} stroke={stroke} sw={sw} />
            ) : f.shape === "circle" ? (
              <circle cx={cx} cy={cy} r={w / 2} fill="#a8a29e" stroke={stroke} strokeWidth={sw} />
            ) : (
              <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={6} fill="#a8a29e" stroke={stroke} strokeWidth={sw} />
            ),
          )}
          {terms.map(([name]) => termDot(name, aboveLabel(name, name, 9)))}
        </>
      );
      break;
    }
    default:
      body = (
        <>
          {rotated(<rect x={cx - (f.kind === "iec" ? 35 : 30)} y={cy - 32} width={f.kind === "iec" ? 70 : 60} height={64} rx={6} fill="#a8a29e" stroke={stroke} strokeWidth={sw} />)}
          {terms.map(([name]) => termDot(name, f.kind === "iec" ? aboveLabel(name, name) : undefined))}
        </>
      );
  }

  const labelY =
    f.kind === "octal" ? cy + 86 : f.kind === "noval" || f.kind === "mini7" ? cy + 72 : f.kind === "generic" ? cy + P((f.h ?? 0.6) / 2) + 18 : f.kind === "joint" ? cy + 18 : cy + 52;
  if (labelOnly) {
    if (f.kind === "transformer" || f.kind === "groundlug" || (f.kind === "joint" && !f.label)) return null;
    return (
      <text
        x={cx}
        y={labelY}
        textAnchor="middle"
        fontSize={f.kind === "joint" ? 10 : 13}
        fontWeight={700}
        style={{ fill: selected ? "#2563eb" : "var(--lay-strong)", stroke: "var(--lay-halo)" }}
        strokeWidth={4}
        strokeLinejoin="round"
        paintOrder="stroke"
        pointerEvents="none"
      >
        {f.label}
      </text>
    );
  }
  return (
    <g data-kind="fixture" data-id={f.id} style={{ cursor: "pointer" }}>
      {body}
    </g>
  );
}

/** A jack seen from the wiring side, filling a w × h box. */
function JackBody({ cx, cy, w, h, look, stroke, sw }: { cx: number; cy: number; w: number; h: number; look: PartLook; stroke: string; sw: number }) {
  const r = Math.min(w, h) / 2;
  if (look === "cliff")
    // Moulded black box with a plastic nut
    return (
      <>
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={4} fill="#292524" stroke={stroke} strokeWidth={sw} />
        <circle cx={cx} cy={cy} r={r * 0.52} fill="#44403c" stroke="#a8a29e" strokeWidth={1.5} />
        <circle cx={cx} cy={cy} r={r * 0.26} fill="#0c0a09" />
      </>
    );
  // Open frame: metal bushing and washers, with the tip contact's bent spring across it
  return (
    <>
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={r * 0.5} fill="#d6d3d1" stroke={stroke} strokeWidth={sw} />
      <circle cx={cx} cy={cy} r={r * 0.68} fill="#a8a29e" stroke="#57534e" strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={r * 0.32} fill="#292524" />
      <path d={`M${cx - r * 0.6},${cy - r * 0.75} L${cx - r * 0.6},${cy + r * 0.5} L${cx - r * 0.1},${cy + r * 0.15}`} fill="none" stroke="#b08d2e" strokeWidth={Math.max(3, r * 0.16)} strokeLinejoin="round" strokeLinecap="round" />
    </>
  );
}

function ComponentBody({
  part,
  a,
  b,
  hi,
  selected,
  labelOnly,
  look = null,
  written,
  shift = 0,
  mark,
}: {
  part: Part;
  a: Pt;
  b: Pt;
  hi: boolean;
  selected: boolean;
  labelOnly?: boolean;
  /** The style to draw it in (see effectiveLook) */
  look?: PartLook | null;
  /** Resistors: the value to print on the body, in place of colour bands */
  written?: string;
  /** Moves the body sideways off the line between its leads, drawing units (+ is right, or down) */
  shift?: number;
  mark?: string;
}) {
  const ax = P(a.x), ay = P(a.y), bx = P(b.x), by = P(b.y);
  const dist = Math.hypot(bx - ax, by - ay);
  const ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  // Sideways, always the same way whichever end is first
  const nx = dist ? -(by - ay) / dist : 0, ny = dist ? (bx - ax) / dist : 0;
  const side = nx > 0.01 || (Math.abs(nx) <= 0.01 && ny > 0) ? shift : -shift;
  const mx = (ax + bx) / 2 + nx * side, my = (ay + by) / 2 + ny * side;
  const fiveW = watts(part.rating) >= 2;
  const kind = part.kind;
  const len = Math.min(dist * (written ? 0.8 : 0.62), kind === "ecap" ? 60 : fiveW ? 58 : written ? 48 : 42);
  const thick = kind === "ecap" ? 26 : kind === "capacitor" ? 20 : fiveW ? 18 : written ? 16 : 12;
  // As big as fits along the body, and never upside down
  const writtenSize = written ? Math.min(12.5, (len - 4) / (written.length * 0.6)) : 0;
  const flip = ang > 90 || ang <= -90;
  const ring = selected ? "#2563eb" : hi ? "#f59e0b" : (mark ?? "transparent");
  const bands = kind === "resistor" && !written && look !== "wirewound" ? (look === "metal-film" ? resistorBands5(part.value) : resistorBands(part.value)) : null;
  const film = FILM[look as PartLooks["lookFilm"]] ?? FILM["orange-drop"];
  const ecap = ECAP[look as PartLooks["lookEcap"]] ?? ECAP.blue;
  const wirewound = look === "wirewound";
  const resFill = wirewound ? "#f5f5f4" : look === "metal-film" ? "#6b9bd8" : look === "carbon-film" ? "#e3c79a" : look === "metal-oxide" ? "#b9aeb4" : "#a87b52";
  const dogbone = kind === "resistor" && !wirewound && look !== "carbon-comp";
  const vertical = Math.abs(Math.abs(ang) - 90) < 30;

  if (labelOnly) {
    // The name goes beside the body, clear of it whatever its angle: to the right if it's steep, above if not
    const t = (ang * Math.PI) / 180;
    const steep = Math.abs(Math.sin(t)) > 0.6;
    const halfW = (Math.abs(Math.cos(t)) * len + Math.abs(Math.sin(t)) * thick) / 2;
    const halfH = (Math.abs(Math.sin(t)) * len + Math.abs(Math.cos(t)) * thick) / 2;
    // Slanted bodies leave their corners empty, so the name can tuck in closer
    const slant = Math.abs(Math.sin(2 * t));
    // Of two side by side, the left one is named on its left and the lower one below
    const leftOf = nx * side < 0;
    const below = ny * side > 0;
    return (
      <g pointerEvents="none">
        {written && (
          <text
            transform={`translate(${mx},${my}) rotate(${flip ? ang + 180 : ang})`}
            y={writtenSize * 0.35}
            textAnchor="middle"
            fontSize={writtenSize}
            fontWeight={800}
            fill={look === "carbon-comp" ? "#ffffff" : "#1c1917"}
            stroke={resFill}
            strokeWidth={2.5}
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            {written}
          </text>
        )}
        <text
          x={steep ? mx + (halfW * (1 - 0.3 * slant) + 8) * (leftOf ? -1 : 1) : mx}
          y={steep ? my + 4 : below ? my + halfH + 16 : my - halfH - 8 + 4 * slant}
          textAnchor={steep ? (leftOf ? "end" : "start") : "middle"}
          fontSize={12}
          fontWeight={700}
          style={{ fill: selected ? "#2563eb" : "var(--lay-strong)", stroke: "var(--lay-halo)" }}
          strokeWidth={3.5}
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          {part.ref}
        </text>
      </g>
    );
  }
  return (
    <g data-kind="part" data-id={part.id} style={{ cursor: "pointer" }}>
      {shift ? (
        <path
          d={`M${ax},${ay} L${mx - (len / 2 + 8) * ny},${my + (len / 2 + 8) * nx} L${mx + (len / 2 + 8) * ny},${my - (len / 2 + 8) * nx} L${bx},${by}`}
          fill="none"
          stroke="#9ca3af"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      ) : (
        <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#9ca3af" strokeWidth={2.5} />
      )}
      <g transform={`translate(${mx},${my}) rotate(${ang})`}>
        <rect x={-len / 2 - 6} y={-thick / 2 - 6} width={len + 12} height={thick + 12} rx={8} fill="transparent" stroke={ring} strokeWidth={4} />
        {kind === "resistor" && (
          <>
            {dogbone && (
              <>
                <rect x={-len / 2} y={-thick / 2 - 1.5} width={9} height={thick + 3} rx={4} fill={resFill} stroke="#78716c" strokeWidth={1.2} />
                <rect x={len / 2 - 9} y={-thick / 2 - 1.5} width={9} height={thick + 3} rx={4} fill={resFill} stroke="#78716c" strokeWidth={1.2} />
              </>
            )}
            <rect x={-len / 2 + (dogbone ? 3 : 0)} y={-thick / 2} width={len - (dogbone ? 6 : 0)} height={thick} rx={dogbone ? 3 : wirewound ? 2 : thick / 2.2} fill={resFill} stroke="#78716c" strokeWidth={1.2} />
            {bands?.map((c, i) => {
              const n = bands.length;
              const step = (len - 18) / n;
              return <rect key={i} x={-len / 2 + 7 + i * step + (i === n - 1 ? 4 : 0)} y={-thick / 2} width={n === 5 ? 3 : 3.5} height={thick} fill={c} />;
            })}
          </>
        )}
        {kind === "capacitor" &&
          (look === "ceramic" ? (
            <ellipse rx={thick * 0.72} ry={thick * 0.62} fill="#d08a4e" stroke="#7c4a1e" strokeWidth={1.2} />
          ) : look === "mica" ? (
            <rect x={-len / 2.6} y={-thick / 2} width={len / 1.3} height={thick} rx={5} fill="#b8bcc2" stroke="#57534e" strokeWidth={1.2} />
          ) : (
            <rect x={-len / 2} y={-thick / 2} width={len} height={thick} rx={film.rx} fill={film.fill} stroke={film.edge} strokeWidth={1.2} />
          ))}
        {kind === "ecap" && (
          <>
            <rect x={-len / 2} y={-thick / 2} width={len} height={thick} rx={5} fill={ecap.fill} stroke="#0f172a" strokeWidth={1.2} />
            {/* stripe marks the NEGATIVE end */}
            <rect x={len / 2 - 14} y={-thick / 2} width={9} height={thick} fill={ecap.stripe} />
            <text x={-len / 2 + 9} y={5} fontSize={14} fontWeight={800} fill={ecap.text} transform={vertical ? `rotate(${-ang}, ${-len / 2 + 9}, 0)` : undefined} textAnchor="middle">
              +
            </text>
          </>
        )}
        {!["resistor", "capacitor", "ecap"].includes(kind) && <rect x={-len / 2} y={-thick / 2} width={len} height={thick} rx={4} fill="#d6d3d1" stroke="#57534e" />}
      </g>
    </g>
  );
}

/** Deterministic ±1 from a wire id, so neighbouring wires bow different ways. */
function bowSign(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return h & 1 ? 1 : -1;
}

/**
 * SVG path for a wire, in drawing units. Real hookup wire drapes, so instead of straight
 * runs: a single span sags into a gentle arc, and a wire with bend points becomes a smooth
 * curve through them (Catmull-Rom). Bare jumpers stay straight.
 */
export function wirePath(pts: Pt[], wire: LayoutWire): string {
  const q = pts.map((p) => ({ x: P(p.x), y: P(p.y) }));
  const f = (n: number) => n.toFixed(1);
  const straight = () => "M" + q.map((p) => `${f(p.x)},${f(p.y)}`).join(" L");
  if (wire.color === "bare" || q.length < 2) return straight();
  if (q.length === 2) {
    const [a, b] = q;
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const k = wire.curve ?? 0.12 * bowSign(wire.id);
    if (!k || len < 1) return straight();
    // Quadratic control point: the arc's peak is half this offset (capped so long runs stay tidy).
    const off = Math.sign(k) * Math.min(Math.abs(k) * len * 2, 160);
    const cx = (a.x + b.x) / 2 - (dy / len) * off;
    const cy = (a.y + b.y) / 2 + (dx / len) * off;
    return `M${f(a.x)},${f(a.y)} Q${f(cx)},${f(cy)} ${f(b.x)},${f(b.y)}`;
  }
  let d = `M${f(q[0].x)},${f(q[0].y)}`;
  for (let i = 0; i < q.length - 1; i++) {
    const p0 = q[Math.max(0, i - 1)], p1 = q[i], p2 = q[i + 1], p3 = q[Math.min(q.length - 1, i + 2)];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${f(c1.x)},${f(c1.y)} ${f(c2.x)},${f(c2.y)} ${f(p2.x)},${f(p2.y)}`;
  }
  return d;
}

function WireView({ wire, pts, hi }: { wire: LayoutWire; pts: (Pt | null)[]; hi: boolean }) {
  if (pts.some((p) => !p)) return null;
  const d = wirePath(pts as Pt[], wire);
  const c = WIRE_COLORS[wire.color];
  const bare = wire.color === "bare";
  const width = bare ? 3 : 5;
  const round = { strokeLinejoin: "round", strokeLinecap: "round" } as const;
  return (
    <g data-kind="wire" data-id={wire.id} style={{ cursor: "pointer" }}>
      <path d={d} fill="none" stroke="transparent" strokeWidth={16} />
      {hi && <path d={d} fill="none" stroke="#f59e0b" strokeWidth={width + 10} strokeOpacity={0.55} {...round} />}
      {wire.style === "shielded" && <path d={d} fill="none" stroke="#57534e" strokeWidth={width + 6} strokeDasharray="2 3" {...round} />}
      <path d={d} fill="none" style={{ stroke: bare ? "#57534e" : "var(--lay-wire-edge)" }} strokeOpacity={0.55} strokeWidth={width + 2} {...round} />
      <path d={d} fill="none" stroke={c.fill} strokeWidth={width} {...round} />
      {c.stripe && <path d={d} fill="none" stroke={c.stripe} strokeWidth={width} strokeDasharray="6 6" strokeLinejoin="round" />}
      {wire.style === "twisted" && <path d={d} fill="none" style={{ stroke: "var(--lay-wire-edge)" }} strokeOpacity={0.45} strokeWidth={1.2} strokeDasharray="3 5" />}
    </g>
  );
}
