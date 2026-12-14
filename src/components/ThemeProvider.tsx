"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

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

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Server render and first client render use defaults; the inline script has already
  // set the real classes on <html>, and the effect below syncs state from storage.
  const [pref, setPrefState] = useState<ThemePref>("system");
  const [systemDark, setSystemDark] = useState(false);
  const [lightDrawings, setLightDrawingsState] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") setPrefState(stored);
    setLightDrawingsState(localStorage.getItem(DRAWINGS_KEY) === "1");
    const mq = matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    setLoaded(true);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const dark = pref === "dark" || (pref === "system" && systemDark);

  useEffect(() => {
    if (!loaded) return; // don't undo the inline script before storage has been read
    const c = document.documentElement.classList;
    c.toggle("dark", dark);
    c.toggle("light-drawings", lightDrawings);
  }, [loaded, dark, lightDrawings]);

  const setPref = useCallback((p: ThemePref) => {
    setPrefState(p);
    try {
      localStorage.setItem(THEME_KEY, p);
    } catch {}
  }, []);

  const setLightDrawings = useCallback((v: boolean) => {
    setLightDrawingsState(v);
    try {
      localStorage.setItem(DRAWINGS_KEY, v ? "1" : "0");
    } catch {}
  }, []);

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
