"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export type Pt = { x: number; y: number };
export type Box = { x: number; y: number; w: number; h: number };
/** What was under the pointer: the nearest ancestor with data-kind / data-id, or null for background. */
export type Hit = { kind: string; id: string } | null;

interface Props {
  /** Initial / "Fit" view box */
  bounds: Box;
  children: ReactNode;
  background?: string;
  cursor?: string;
  className?: string;
  /** Rendered first, inside the SVG, sized to the current view (e.g. grid patterns). */
  backdrop?: (vb: Box) => ReactNode;
  /** Return true to take over this gesture (prevents panning). */
  /** `mods` says how the gesture started: return true to take it over (no pan). */
  onDown?: (hit: Hit, pt: Pt, mods: PointerMods) => boolean;
  onMove?: (pt: Pt) => void;
  onUp?: (pt: Pt) => void;
  /** A second finger landed: the gesture is now a pinch, and `onUp` won't follow */
  onCancel?: () => void;
  onTap?: (hit: Hit, pt: Pt, mods: PointerMods) => void;
  /** When this point changes and is out of view (or near the edge), glide it to the centre. */
  focus?: Pt | null;
  /** Also zoom in to at most this width (drawing units) when focusing */
  focusWidth?: number;
  /** Change this to focus the same point again */
  focusKey?: unknown;
}

export interface PointerMods {
  shift: boolean;
  /** Alt, Ctrl or Cmd held: callers should let the drag pan */
  panKey: boolean;
  /** "mouse", "pen" or "touch" */
  pointer: string;
}

function resolveHit(el: EventTarget | null): Hit {
  const node = (el as Element | null)?.closest?.("[data-kind]");
  if (!node) return null;
  return { kind: node.getAttribute("data-kind")!, id: node.getAttribute("data-id") ?? "" };
}

/**
 * SVG with mouse-wheel zoom, drag-to-pan, pinch-zoom on touch, tap detection,
 * and zoom/fit buttons. Shared by the schematic and wiring-layout canvases.
 */
/** Height of a drawing on the page: the same in the viewer and the editors. */
export const CANVAS_HEIGHT = "h-[60vh] lg:h-[72vh]";

export default function PanZoomSvg({ bounds, children, background, cursor, className, backdrop, onDown, onMove, onUp, onCancel, onTap, focus, focusWidth, focusKey }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [vb, setVb] = useState<Box>(bounds);
  const minW = bounds.w / 12;
  const maxW = bounds.w * 4;

  const fit = useCallback(() => setVb(bounds), [bounds]);

  const toSvg = useCallback((cx: number, cy: number): Pt => {
    const ctm = svgRef.current?.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = new DOMPoint(cx, cy).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }, []);

  const zoomAt = useCallback(
    (pt: Pt, factor: number, shift: Pt = { x: 0, y: 0 }) => {
      setVb((v) => {
        const w = Math.min(Math.max(v.w * factor, minW), maxW);
        const f = w / v.w;
        return { x: pt.x - (pt.x - v.x) * f + shift.x, y: pt.y - (pt.y - v.y) * f + shift.y, w, h: v.h * f };
      });
    },
    [minW, maxW],
  );

  // Bring the focus point into view, keeping the zoom unless asked to move in.
  const vbRef = useRef(vb);
  useEffect(() => {
    vbRef.current = vb;
  }, [vb]);
  const fx = focus?.x;
  const fy = focus?.y;
  useEffect(() => {
    if (fx === undefined || fy === undefined) return;
    const from = vbRef.current;
    const k = focusWidth ? Math.min(1, focusWidth / from.w) : 1;
    const mx = from.w * 0.1;
    const my = from.h * 0.1;
    if (k === 1 && fx > from.x + mx && fx < from.x + from.w - mx && fy > from.y + my && fy < from.y + from.h - my) return;
    const to = { x: fx - (from.w * k) / 2, y: fy - (from.h * k) / 2, w: from.w * k, h: from.h * k };
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 250);
      const e = 1 - (1 - t) ** 3; // ease out
      setVb({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e });
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [fx, fy, focusWidth, focusKey]);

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

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{
    mode: "none" | "pan" | "item" | "pinch";
    hit: Hit;
    start?: { x: number; y: number };
    last: { x: number; y: number };
    /** Farthest it has been from where it began, in screen pixels */
    moved: number;
    pinchDist?: number;
    pinchMid?: { x: number; y: number };
    mods?: PointerMods;
  }>({ mode: "none", hit: null, last: { x: 0, y: 0 }, moved: 0 });

  const handleDown = (e: React.PointerEvent) => {
    // Left button: normal gestures. Middle button: always pans.
    if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 1) return;
    const middle = e.pointerType === "mouse" && e.button === 1;
    if (middle) e.preventDefault();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    svgRef.current?.setPointerCapture(e.pointerId);
    if (pointers.current.size === 2) {
      onCancel?.();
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
    const hit = resolveHit(e.target);
    const mods = { shift: e.shiftKey, panKey: e.altKey || e.ctrlKey || e.metaKey, pointer: e.pointerType };
    const captured = !middle && (onDown?.(hit, toSvg(e.clientX, e.clientY), mods) ?? false);
    gesture.current = { mode: captured ? "item" : "pan", hit, start: { x: e.clientX, y: e.clientY }, last: { x: e.clientX, y: e.clientY }, moved: middle ? 999 : 0, mods };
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
        zoomAt(toSvg(mid.x, mid.y), g.pinchDist / dist, { x: (g.pinchMid.x - mid.x) / ctm.a, y: (g.pinchMid.y - mid.y) / ctm.d });
      }
      g.pinchDist = dist;
      g.pinchMid = mid;
      return;
    }
    if (g.mode !== "none" && g.start) g.moved = Math.max(g.moved, Math.hypot(e.clientX - g.start.x, e.clientY - g.start.y));
    if (g.mode === "pan") {
      const ctm = svgRef.current?.getScreenCTM();
      if (ctm) {
        const dx = (e.clientX - g.last.x) / ctm.a;
        const dy = (e.clientY - g.last.y) / ctm.d;
        setVb((v) => ({ ...v, x: v.x - dx, y: v.y - dy }));
      }
    } else if (g.mode === "none" || g.mods?.pointer !== "touch" || g.moved >= 6) {
      // (a finger never rests quite still, so a tap or a hold mustn't drag)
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
    if (g.moved < 6) onTap?.(g.hit, pt, g.mods ?? { shift: false, panKey: false, pointer: "mouse" });
    onUp?.(pt);
    g.mode = "none";
  };

  const center = { x: vb.x + vb.w / 2, y: vb.y + vb.h / 2 };
  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      <svg
        ref={svgRef}
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full select-none"
        style={{ touchAction: "none", WebkitTouchCallout: "none", cursor: cursor ?? "grab", background: background ?? "var(--sch-bg)" }}
        onPointerDown={handleDown}
        onContextMenu={(e) => gesture.current.mods?.pointer === "touch" && e.preventDefault()}
        onMouseDown={(e) => e.button === 1 && e.preventDefault()}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {backdrop?.(vb)}
        {children}
      </svg>
      <div className="absolute right-2 bottom-2 flex gap-1">
        {[
          { label: "+", title: "Zoom in", f: () => zoomAt(center, 0.8) },
          { label: "−", title: "Zoom out", f: () => zoomAt(center, 1.25) },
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
