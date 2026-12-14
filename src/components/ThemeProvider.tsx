"use client";

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";

export type ThemePref = "system" | "light" | "dark";

const THEME_KEY = "valvelab.theme";
const DRAWINGS_KEY = "valvelab.lightDrawings";

/**
 * Runs in <head> before first paint so the page never flashes the wrong theme.
 * Keep it tiny and dependency-free; it is inlined as a string.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var c=document.documentElement.classList;c.toggle("dark",d);c.toggle("light-drawings",localStorage.getItem("${DRAWINGS_KEY}")==="1")}catch(e){}})()`;

interface ThemeState {
  pref: ThemePref;
  /** The theme actually in effect */
  dark: boolean;
  /** In dark mode, keep schematics and wiring drawings light */
  lightDrawings: boolean;
  setPref: (p: ThemePref) => void;
  setLightDrawings: (v: boolean) => void;
}

const ThemeContext = createContext<ThemeState>({
  pref: "system",
  dark: false,
  lightDrawings: false,
  setPref: () => {},
  setLightDrawings: () => {},
});

export const useTheme = () => useContext(ThemeContext);

/* Theme preferences live in localStorage; read them through useSyncExternalStore so the
   server render (and hydration) use defaults and the client switches right after. */
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
function subscribe(l: () => void) {
  listeners.add(l);
  const mq = matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    mq.removeEventListener("change", l);
    window.removeEventListener("storage", l);
  };
}
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, v: string) {
  try {
    localStorage.setItem(key, v);
  } catch {}
  notify();
}
const prefSnapshot = (): ThemePref => {
  const v = read(THEME_KEY);
  return v === "light" || v === "dark" ? v : "system";
};
const systemDarkSnapshot = () => matchMedia("(prefers-color-scheme: dark)").matches;
const lightDrawingsSnapshot = () => read(DRAWINGS_KEY) === "1";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pref = useSyncExternalStore(subscribe, prefSnapshot, () => "system" as ThemePref);
  const systemDark = useSyncExternalStore(subscribe, systemDarkSnapshot, () => false);
  const lightDrawings = useSyncExternalStore(subscribe, lightDrawingsSnapshot, () => false);
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);

  const dark = pref === "dark" || (pref === "system" && systemDark);

  useEffect(() => {
    if (!hydrated) return; // don't undo the inline script with server defaults
    const c = document.documentElement.classList;
    c.toggle("dark", dark);
    c.toggle("light-drawings", lightDrawings);
  }, [hydrated, dark, lightDrawings]);

  const setPref = useCallback((p: ThemePref) => write(THEME_KEY, p), []);
  const setLightDrawings = useCallback((v: boolean) => write(DRAWINGS_KEY, v ? "1" : "0"), []);

  return (
    <ThemeContext.Provider value={{ pref, dark, lightDrawings, setPref, setLightDrawings }}>{children}</ThemeContext.Provider>
  );
}

const NEXT: Record<ThemePref, ThemePref> = { system: "light", light: "dark", dark: "system" };
const ICON: Record<ThemePref, string> = { system: "◐", light: "☀", dark: "☾" };
const LABEL: Record<ThemePref, string> = { system: "Theme: system", light: "Theme: light", dark: "Theme: dark" };

/** Header button that cycles system → light → dark. */
export function ThemeToggle() {
  const { pref, setPref } = useTheme();
  return (
    <button
      type="button"
      onClick={() => setPref(NEXT[pref])}
      title={`${LABEL[pref]} (click to change)`}
      aria-label={`${LABEL[pref]}. Click to switch to ${NEXT[pref]}.`}
      className="rounded-md border border-stone-700 px-2 py-1 text-sm text-stone-300 hover:text-white hover:border-stone-500"
    >
      <span aria-hidden>{ICON[pref]}</span>
      <span className="ml-1 hidden sm:inline capitalize">{pref}</span>
    </button>
  );
}

/** Only shown in dark mode: keeps the drawings on a light background. */
export function LightDrawingsToggle({ className = "" }: { className?: string }) {
  const { dark, lightDrawings, setLightDrawings } = useTheme();
  if (!dark) return null;
  return (
    <label className={`flex items-center gap-1.5 text-sm text-stone-600 ${className}`} title="Keep the schematic and wiring drawings light while the rest of the app stays dark">
      <input type="checkbox" checked={lightDrawings} onChange={(e) => setLightDrawings(e.target.checked)} />
      Light drawing
    </label>
  );
}
