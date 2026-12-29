"use client";

import { setPrefs, usePrefs, type Prefs } from "@/lib/prefs";
import { displayRating, displayValue } from "@/lib/schematic/format";
import { useAuth } from "./AuthProvider";
import { ratingFor } from "@/lib/schematic/ratings";
import PartLooksPicker from "./PartLooksPicker";
import RatingFields from "./RatingFields";
import { useTheme, type ThemePref } from "./ThemeProvider";

const EXAMPLE_CAPS = [".0001", ".022", ".1", "500"];
const EXAMPLE_OHMS = ["470", "1500", "4.7K", "1 MEG"];

function Choice<K extends keyof Prefs>({
  name,
  value,
  options,
  onChange,
}: {
  name: K;
  value: Prefs[K];
  options: { value: Prefs[K]; label: string; example?: string }[];
  onChange: (v: Prefs[K]) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <label
          key={String(o.value)}
          className={`flex cursor-pointer items-start gap-2 rounded-md border p-2 text-sm ${value === o.value ? "border-amber-500 bg-amber-50" : "border-stone-200 bg-white"}`}
        >
          <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} className="mt-1 accent-amber-600" />
          <span>
            <span className="font-medium">{o.label}</span>
            {o.example && <span className="block text-xs text-stone-500">{o.example}</span>}
          </span>
        </label>
      ))}
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 rounded-lg border border-stone-200 bg-white p-4">
      <h2 className="font-bold">{title}</h2>
      {hint && <p className="text-sm text-stone-600">{hint}</p>}
      {children}
    </section>
  );
}

export default function PreferencesForm() {
  const prefs = usePrefs();
  const { user } = useAuth();
  const { pref: theme, setPref: setTheme, lightDrawings, setLightDrawings } = useTheme();
  const set = (patch: Partial<Prefs>) => setPrefs(patch, user?.id);
  const caps = (style: Prefs["caps"]) => EXAMPLE_CAPS.map((v) => displayValue({ kind: "capacitor", value: v }, { ...prefs, caps: style })).join(" · ");
  const ohms = (style: Prefs["ohms"]) => EXAMPLE_OHMS.map((v) => displayValue({ kind: "resistor", value: v }, { ...prefs, ohms: style })).join(" · ");
  const watts = (style: Prefs["watts"]) => ["1/4W", "1/2W", "1W"].map((v) => displayRating(v, { ...prefs, watts: style })).join(" · ");

  return (
    <div className="space-y-4">
      <p className="text-sm text-stone-600">
        {user ? "Saved to your account, so they follow you to any device you sign in on." : "Saved in this browser. Sign in to keep them with your account."}{" "}
        Changes apply straight away.
      </p>

      <Section title="Capacitor values" hint="How capacitance is written on schematics, part lists and reviews.">
        <Choice
          name="caps"
          value={prefs.caps}
          onChange={(caps) => set({ caps })}
          options={[
            { value: "engineering", label: "pF, nF and µF", example: caps("engineering") },
            { value: "vintage", label: "pF and µF only (no nF)", example: caps("vintage") },
            { value: "printed", label: "As printed on the original drawing", example: caps("printed") },
          ]}
        />
      </Section>

      <Section title="Resistor values">
        <Choice
          name="ohms"
          value={prefs.ohms}
          onChange={(ohms) => set({ ohms })}
          options={[
            { value: "K", label: "Capital K", example: ohms("K") },
            { value: "k", label: "Lowercase k (SI)", example: ohms("k") },
            { value: "rkm", label: "Unit as the decimal point (as printed on many parts)", example: ohms("rkm") },
            { value: "printed", label: "As printed on the original drawing", example: ohms("printed") },
          ]}
        />
      </Section>

      <Section title="Wattage ratings">
        <Choice
          name="watts"
          value={prefs.watts}
          onChange={(watts) => set({ watts })}
          options={[
            { value: "fraction", label: "Fractions", example: watts("fraction") },
            { value: "decimal", label: "Decimals", example: watts("decimal") },
          ]}
        />
      </Section>

      <Section title="Schematic viewer" hint="What's switched on when you open an amp. You can still flip them on the page.">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={prefs.showVoltages} onChange={(e) => set({ showVoltages: e.target.checked })} className="accent-amber-600" />
          Show operating voltages
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={prefs.showPinNumbers} onChange={(e) => set({ showPinNumbers: e.target.checked })} className="accent-amber-600" />
          Show tube pin numbers
        </label>
      </Section>

      <Section title="Wiring diagram parts" hint="How components are drawn in wiring diagrams. The parts list will use the same choices when pricing parts.">
        <PartLooksPicker inline={false} />
        <Choice
          name="resistorMarks"
          value={prefs.resistorMarks}
          onChange={(resistorMarks) => set({ resistorMarks })}
          options={[
            { value: "bands", label: "Resistors show their color code" },
            { value: "value", label: "Resistors show their value in writing" },
          ]}
        />
      </Section>

      <Section title="Review order" hint="The order parts come up in when you review a schematic.">
        <Choice
          name="reviewOrder"
          value={prefs.reviewOrder}
          onChange={(reviewOrder) => set({ reviewOrder })}
          options={[
            { value: "signal-then-power-back", label: "Signal path, then power supply back", example: "Input → speaker, then right to left toward the AC plug" },
            { value: "signal-then-power", label: "Signal path, then power supply", example: "Both left to right, signal first" },
            { value: "power-then-signal", label: "Power supply, then signal path", example: "Both left to right, power first" },
            { value: "columns", label: "Left to right across the drawing", example: "Column by column, top to bottom" },
            { value: "rows", label: "Top to bottom across the drawing", example: "Row by row, left to right" },
            { value: "alpha", label: "By reference", example: "C1, C2… F1, J1, J2… R1, R2… V1a, V1b" },
          ]}
        />
      </Section>

      <Section title="Editor">
        <p className="text-sm text-stone-600">“Renumber them” on a selection uses:</p>
        <Choice
          name="renumberOrder"
          value={prefs.renumberOrder}
          onChange={(renumberOrder) => set({ renumberOrder })}
          options={[
            { value: "columns", label: "Left to right (signal flow)" },
            { value: "rows", label: "Top to bottom, then left to right" },
          ]}
        />
      </Section>

      <Section title="Default ratings" hint="What each new part in the editor starts with. You can change it on the part, and a design can have its own defaults.">
        <RatingFields value={prefs.ratings} inherited={(kind) => ratingFor(kind, undefined, {})} onChange={(ratings) => set({ ratings })} className="max-w-md" />
      </Section>

      <Section title="Appearance" hint="Kept in this browser.">
        <div className="flex flex-wrap gap-2 text-sm">
          {(["system", "light", "dark"] as ThemePref[]).map((t) => (
            <label key={t} className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 ${theme === t ? "border-amber-500 bg-amber-50" : "border-stone-200"}`}>
              <input type="radio" name="theme" checked={theme === t} onChange={() => setTheme(t)} className="accent-amber-600" />
              {t === "system" ? "Match my device" : t === "light" ? "Light" : "Dark"}
            </label>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={lightDrawings} onChange={(e) => setLightDrawings(e.target.checked)} className="accent-amber-600" />
          In dark mode, keep schematics and wiring diagrams on a light background
        </label>
      </Section>
    </div>
  );
}
