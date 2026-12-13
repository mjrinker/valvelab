"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Part, Schematic } from "@/lib/schematic/types";
import { SYMBOLS } from "@/lib/schematic/symbols";
import { bounds, pinNames, pinPos, wireCounts, wirePoints, type Pt } from "@/lib/schematic/geometry";

export type Target = { type: "part"; id: string } | { type: "pin"; ref: string } | { type: "wire"; id: string } | { type: "bg" };

type VB = { x: number; y: number; w: number; h: number };

interface Props {
  schematic: Schematic;
  selectedPart?: string | null;
  selectedWire?: string | null;
  highlightWires?: Set<string>;
  highlightParts?: Set<string>;
  showPins?: boolean;
  showVoltages?: boolean;
  showPinNumbers?: boolean;
  /** Extra SVG drawn in schematic coordinates (editor previews) */
  overlay?: ReactNode;
  /** Return true to take over this gesture (prevents panning). */
  onDown?: (t: Target, pt: Pt) => boolean;
  onMove?: (pt: Pt) => void;
  onUp?: (pt: Pt) => void;
  onTap?: (t: Target, pt: Pt) => void;
  cursor?: string;
  className?: string;
}

const COLORS = {
  ink: "#1c1917",
  wire: "#292524",
  hi: "#d97706",
  sel: "#2563eb",
  volt: "#0369a1",
  pinNum: "#78716c",
};

function resolveTarget(el: EventTarget | null): Target {
  const node = (el as Element | null)?.closest?.("[data-kind]");
  if (!node) return { type: "bg" };
  const kind = node.getAttribute("data-kind");
  if (kind === "part") return { type: "part", id: node.getAttribute("data-id")! };
  if (kind === "pin") return { type: "pin", ref: node.getAttribute("data-ref")! };
  if (kind === "wire") return { type: "wire", id: node.getAttribute("data-id")! };
  return { type: "bg" };
}

export default function SchematicCanvas({
  schematic,
  selectedPart,
  selectedWire,
  highlightWires,
  highlightParts,
  showPins,
  showVoltages,
  showPinNumbers = true,
  overlay,
  onDown,
  onMove,
  onUp,
  onTap,
  cursor,
  className,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [vb, setVb] = useState<VB>(() => bounds(schematic));

  const fit = useCallback(() => setVb(bounds(schematic)), [schematic]);

  const toSvg = useCallback((cx: number, cy: number): Pt => {
    const svg = svgRef.current!;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = new DOMPoint(cx, cy).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }, []);

  const zoomAt = useCallback((pt: Pt, factor: number) => {
    setVb((v) => {
      const w = Math.min(Math.max(v.w * factor, 120), 6000);
      const f = w / v.w;
      return { x: pt.x - (pt.x - v.x) * f, y: pt.y - (pt.y - v.y) * f, w, h: v.h * f };
    });
  }, []);

  // Wheel zoom needs a non-passive listener to stop page scroll.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(toSvg(e.clientX, e.clientY), Math.exp(e.deltaY * 0.0015));
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [toSvg, zoomAt]);

  /* ---------- gestures ---------- */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{
    mode: "none" | "pan" | "item" | "pinch";
    target: Target;
    startClient: { x: number; y: number };
    last: { x: number; y: number };
    moved: number;
    pinchDist?: number;
    pinchMid?: { x: number; y: number };
  }>({ mode: "none", target: { type: "bg" }, startClient: { x: 0, y: 0 }, last: { x: 0, y: 0 }, moved: 0 });

  const handleDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    svgRef.current?.setPointerCapture(e.pointerId);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = {
        ...gesture.current,
        mode: "pinch",
        moved: 999,
        pinchDist: Math.hypot(a.x - b.x, a.y - b.y),
        pinchMid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      };
      return;
    }
    const target = resolveTarget(e.target);
    const pt = toSvg(e.clientX, e.clientY);
    const captured = onDown?.(target, pt) ?? false;
    gesture.current = {
      mode: captured ? "item" : "pan",
      target,
      startClient: { x: e.clientX, y: e.clientY },
      last: { x: e.clientX, y: e.clientY },
      moved: 0,
    };
  };

  const handleMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.mode === "pinch" && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const ctm = svgRef.current?.getScreenCTM();
      if (ctm && g.pinchDist && g.pinchMid) {
        const factor = g.pinchDist / dist;
        const dx = (g.pinchMid.x - mid.x) / ctm.a;
        const dy = (g.pinchMid.y - mid.y) / ctm.d;
        const pt = toSvg(mid.x, mid.y);
        setVb((v) => {
          const w = Math.min(Math.max(v.w * factor, 120), 6000);
          const f = w / v.w;
          return { x: pt.x - (pt.x - v.x) * f + dx, y: pt.y - (pt.y - v.y) * f + dy, w, h: v.h * f };
        });
      }
      g.pinchDist = dist;
      g.pinchMid = mid;
      return;
    }
    if (g.mode !== "none") g.moved += Math.hypot(e.clientX - g.last.x, e.clientY - g.last.y);
    if (g.mode === "pan") {
      const ctm = svgRef.current?.getScreenCTM();
      if (ctm) {
        const dx = (e.clientX - g.last.x) / ctm.a;
        const dy = (e.clientY - g.last.y) / ctm.d;
        setVb((v) => ({ ...v, x: v.x - dx, y: v.y - dy }));
      }
    } else {
      onMove?.(toSvg(e.clientX, e.clientY));
    }
    g.last = { x: e.clientX, y: e.clientY };
  };

  const handleUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (g.mode === "pinch") {
      if (pointers.current.size === 0) g.mode = "none";
      return;
    }
    if (g.mode === "none") return;
    const pt = toSvg(e.clientX, e.clientY);
    if (g.moved < 6) onTap?.(g.target, pt);
    onUp?.(pt);
    g.mode = "none";
  };

  /* ---------- derived drawing data ---------- */
  const counts = useMemo(() => wireCounts(schematic), [schematic]);
  const partMap = useMemo(() => new Map(schematic.parts.map((p) => [p.id, p])), [schematic]);

  const strokeFor = (p: Part) =>
    p.id === selectedPart ? COLORS.sel : highlightParts?.has(p.id) ? COLORS.hi : COLORS.ink;

  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      <svg
        ref={svgRef}
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full select-none"
        style={{ touchAction: "none", cursor: cursor ?? "grab", background: "#fdfbf5" }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        <defs>
          <pattern id="grid" width={10} height={10} patternUnits="userSpaceOnUse">
            <circle cx={0} cy={0} r={0.6} fill="#d6d3cb" />
          </pattern>
        </defs>
        <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="url(#grid)" />

        {/* annotations */}
        {schematic.annotations.map((a) => (
          <foreignObject key={a.id} x={a.x} y={a.y - 12} width={a.width ?? 300} height={80} pointerEvents="none">
            <div style={{ fontSize: 11, lineHeight: 1.35, color: "#57534e", fontStyle: "italic" }}>{a.text}</div>
          </foreignObject>
        ))}

        {/* wires */}
        {schematic.wires.map((w) => {
          const pts = wirePoints(schematic, w);
          if (pts.length < 2) return null;
          const d = pts.map((p) => `${p.x},${p.y}`).join(" ");
          const hi = w.id === selectedWire ? COLORS.sel : highlightWires?.has(w.id) ? COLORS.hi : COLORS.wire;
          const wide = w.id === selectedWire || highlightWires?.has(w.id);
          return (
            <g key={w.id} data-kind="wire" data-id={w.id} style={{ cursor: "pointer" }}>
              <polyline points={d} fill="none" stroke="transparent" strokeWidth={12} />
              <polyline points={d} fill="none" stroke={hi} strokeWidth={wide ? 3 : 1.8} strokeLinejoin="round" />
            </g>
          );
        })}

        {/* parts */}
        {schematic.parts.map((p) => {
          const sym = SYMBOLS[p.kind];
          const color = strokeFor(p);
          if (p.kind === "netlabel") return <NetLabel key={p.id} part={p} color={color} showVoltage={showVoltages} />;
          const lab = sym.label?.(p.rot);
          const e = sym.extent;
          return (
            <g key={p.id} data-kind="part" data-id={p.id} style={{ cursor: "pointer", color }}>
              <g transform={`translate(${p.x},${p.y}) rotate(${p.rot})`}>
                <rect x={-e} y={-e * 0.7} width={e * 2} height={e * 1.4} fill="transparent" />
                <g fill="none" stroke="currentColor" strokeWidth={p.id === selectedPart ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round">
                  {sym.draw()}
                </g>
              </g>
              {lab && (p.ref || p.value) && (
                <text x={p.x + lab.x} y={p.y + lab.y} textAnchor={lab.anchor} fontSize={11} fill="currentColor">
                  <tspan fontWeight={700}>{p.ref}</tspan>
                  <tspan x={p.x + lab.x} dy={12}>{p.value}</tspan>
                  {p.rating && <tspan fontSize={9} fill="#78716c">{` ${p.rating}`}</tspan>}
                </text>
              )}
              {showPinNumbers &&
                p.pinNums &&
                Object.entries(p.pinNums).map(([pin, num]) => {
                  const pos = pinPos(p, pin);
                  if (!pos || !num) return null;
                  return (
                    <text key={pin} x={pos.x + 3} y={pos.y - 3} fontSize={8.5} fill={COLORS.pinNum}>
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
                    <text key={pin} x={pos.x + 5} y={pos.y + 11} fontSize={9} fontWeight={600} fill={COLORS.volt}>
                      {v}
                    </text>
                  );
                })}
            </g>
          );
        })}

        {/* junction dots where 3+ things meet at a pin */}
        {[...counts.entries()].map(([ref, n]) => {
          const [pid, pin] = [ref.slice(0, ref.indexOf(".")), ref.slice(ref.indexOf(".") + 1)];
          const part = partMap.get(pid);
          if (!part || part.kind === "junction" || n < 2) return null;
          const pos = pinPos(part, pin);
          return pos ? <circle key={ref} cx={pos.x} cy={pos.y} r={3.2} fill={COLORS.wire} pointerEvents="none" /> : null;
        })}

        {/* editable pin targets */}
        {showPins &&
          schematic.parts.flatMap((p) =>
            pinNames(p).map((pin) => {
              const pos = pinPos(p, pin)!;
              return (
                <circle
                  key={`${p.id}.${pin}`}
                  data-kind="pin"
                  data-ref={`${p.id}.${pin}`}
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
      </svg>

      <div className="absolute right-2 bottom-2 flex gap-1">
        {[
          { label: "+", title: "Zoom in", f: () => zoomAt({ x: vb.x + vb.w / 2, y: vb.y + vb.h / 2 }, 0.8) },
          { label: "−", title: "Zoom out", f: () => zoomAt({ x: vb.x + vb.w / 2, y: vb.y + vb.h / 2 }, 1.25) },
          { label: "Fit", title: "Fit to screen", f: fit },
        ].map((b) => (
          <button
            key={b.label}
            title={b.title}
            onClick={b.f}
            className="min-w-9 h-9 px-2 rounded-md bg-white/90 border border-stone-300 text-stone-700 text-sm font-semibold shadow-sm hover:bg-white"
          >
            {b.label}
          </button>
        ))}
      </div>
    </div>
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
      <circle cx={part.x} cy={part.y} r={2} fill={color} />
      <rect x={rx} y={ry} width={w} height={h} rx={3} fill="#fff7e6" stroke={color} strokeWidth={1.2} />
      <text x={rx + w / 2} y={ry + h / 2 + 3.8} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={color}>
        {text}
        {v && <tspan fontWeight={600} fill={COLORS.volt}>{`  ${v}`}</tspan>}
      </text>
    </g>
  );
}
