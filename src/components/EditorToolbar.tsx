"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Line icons for the editor's tools, on a 20 × 20 grid */
const ICONS = {
  select: <path d="M5 3l10 7-4.6.9L13 16l-2 .9-2.5-5L5 15z" />,
  several: <path d="M3.5 6.5v-3h3M9 3.5h2M13.5 3.5h3v3M3.5 9v2M3.5 13.5v3h3M9.5 9l7.5 4.2-3.2.7-1.6 2.9z" />,
  hand: <path d="M6 11V5.5a1.2 1.2 0 012.4 0V9 4.2a1.2 1.2 0 012.4 0V9 5a1.2 1.2 0 012.4 0v5-2.5a1.2 1.2 0 012.3 0V12c0 3-2 5-4.7 5-2.2 0-3.3-.8-4.3-2.4L3.8 11.4a1.2 1.2 0 012-1.3z" />,
  wire: <path d="M5.5 15.5H10v-11h4.5M4 14a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM16 3a1.5 1.5 0 100 3 1.5 1.5 0 000-3z" />,
  undo: <path d="M7.5 4L4 7.5 7.5 11M4 7.5h7.5a4.25 4.25 0 010 8.5H8" />,
  redo: <path d="M12.5 4L16 7.5 12.5 11M16 7.5H8.5a4.25 4.25 0 000 8.5H12" />,
  rotate: <path d="M15.5 10a5.5 5.5 0 11-1.8-4.1L16 8M16 3.5V8h-4.5" />,
  flipH: <path d="M10 3v14M8 6v8H3zM12 6v8h5z" />,
  flipV: <path d="M3 10h14M6 8h8V3zM6 12h8v5z" />,
  cut: <path d="M6 3.5l7.2 9.7M14 3.5L6.8 13.2M5.5 12.5a2 2 0 100 4 2 2 0 000-4zM14.5 12.5a2 2 0 100 4 2 2 0 000-4z" />,
  copy: <path d="M7.5 7.5h9v9h-9zM12.5 7.5v-4h-9v9h4" />,
  paste: <path d="M7 4.5H4.5v12h11v-12H13M7 3h6v3H7zM7.5 10h5M7.5 13h5" />,
  trash: <path d="M3.5 5.5h13M8 5.5v-2h4v2M5.5 5.5l.7 11h7.6l.7-11M8.5 8.5v5M11.5 8.5v5" />,
};
export type IconName = keyof typeof ICONS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICONS[name]}
    </svg>
  );
}

/** A tool: an icon with its name on hover, or beside it when `text` is set */
export function Tool({ icon, name, keys, text, active, disabled, onClick }: { icon: IconName; name: string; keys?: string; text?: boolean; active?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={name}
      aria-pressed={active}
      title={keys ? `${name} (${keys})` : name}
      className={`flex h-8 items-center gap-1.5 rounded-md px-1.5 text-sm font-medium disabled:opacity-30 ${active ? "bg-stone-900 text-white" : "text-stone-700 enabled:hover:bg-stone-100"}`}
    >
      <Icon name={icon} />
      {text && <span className="hidden pr-1 sm:inline">{name}</span>}
    </button>
  );
}

/** Tools that belong together, set off from the next group by a line */
export const ToolGroup = ({ label, children }: { label: string; children: ReactNode }) => (
  <div role="group" aria-label={label} className="flex items-center gap-0.5 border-stone-200 pr-1 not-last:border-r sm:pr-2">
    {children}
  </div>
);

/** A button that opens a panel under it. It closes on Escape, a click elsewhere, or `close`. */
export function Menu({ name, wide, children }: { name: string; wide?: boolean; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    // Keep it on the screen
    const r = panel.current!.getBoundingClientRect();
    const over = r.right - (document.documentElement.clientWidth - 8);
    if (over > 0) setShift(-over);
    const down = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("keydown", key);
      setShift(0);
    };
  }, [open]);
  return (
    <div ref={root} className="relative text-sm">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className={`flex h-8 items-center gap-1 rounded-md px-2.5 font-medium ${open ? "bg-stone-200" : "hover:bg-stone-200"}`}>
        {name}
        <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden>
          <path d="M2 3.5l3 3 3-3" />
        </svg>
      </button>
      {open && (
        <div
          ref={panel}
          style={{ transform: `translateX(${shift}px)` }}
          className={`absolute left-0 top-full z-30 mt-1 max-h-[70vh] max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border border-stone-200 bg-white p-1.5 shadow-lg ${wide ? "w-80" : "w-64"}`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ onClick, note, disabled, children }: { onClick: () => void; note?: string; disabled?: boolean; children: ReactNode }) {
  return (
    <button onClick={onClick} disabled={disabled} className="block w-full rounded-md px-2.5 py-1.5 text-left enabled:hover:bg-stone-100 disabled:opacity-40">
      {children}
      {note && <span className="block text-xs text-stone-500">{note}</span>}
    </button>
  );
}

export const MenuTitle = ({ children }: { children: ReactNode }) => <p className="px-2.5 pb-0.5 pt-2 text-xs font-bold uppercase tracking-wide text-stone-500">{children}</p>;
