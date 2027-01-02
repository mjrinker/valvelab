"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Schematic } from "@/lib/schematic/types";
import { copyWithMods, toggleMod } from "@/lib/schematic/mods";
import { buildCircuit, type SimCircuit, type SimSettings } from "@/lib/sim/netlist";
import { controlRoles, type ControlRole } from "@/lib/sim/controls";
import { loudness, peakOf } from "@/lib/sim/dsp";
import { originalCab } from "@/lib/sim/original-cabs";
import { cabName, DEFAULT_CAB, type Cab } from "@/lib/sim/speakers";
import { FS, LEVELS, session, wavUrl, type Clip, type Slot } from "@/lib/sim/session";
import type { SimMessage, SimRequest } from "@/lib/sim/sim.worker";
import { describeFit, fitPreset, makePreset, type SavedPreset } from "@/lib/sim/saved";
import GuitarClip from "./GuitarClip";
import Knob from "./Knob";
import PositionPicker from "./PositionPicker";
import SavedSettings from "./SavedSettings";
import SpeakerPicker from "./SpeakerPicker";
import SwitchPlayer, { type Track } from "./SwitchPlayer";
import { SourcePicker, useDesignList, useSources, type Loaded, type Named } from "./sources";

const MAX_AMPS = 4;

type Amp = { schematic: Schematic; circuit: SimCircuit; roles: ControlRole[] } | { error: string };
type Result = { key: string; audio: Float32Array; cut: number; loud: number; peak: number; peakVolts: number; problems: string[] };
type Run = { pct: number } | { error: string };

const empty = (uid: number, key = ""): Slot => ({ uid, key, mirror: false, values: {}, mods: {} });

/** A source with its mods set, simulated far enough to know its controls. Kept, as it's needed on every change of a knob. */
const built = new WeakMap<Schematic, Map<string, Amp>>();
function ampFor(source: Named, slot: Slot): Amp {
  const id = JSON.stringify([slot.mods, slot.input]);
  const known = built.get(source.schematic) ?? new Map<string, Amp>();
  built.set(source.schematic, known);
  let amp = known.get(id);
  if (!amp) {
    try {
      let s = source.mods ? copyWithMods(source.schematic, source.mods, []) : source.schematic;
      s.mods?.forEach((m, i) => {
        if (m.patch && (slot.mods[m.title] ?? !!m.on) !== !!m.on) s = toggleMod(s, i);
      });
      const circuit = buildCircuit(s, { stockTubes: source.stockTubes, input: slot.input });
      amp = { schematic: s, circuit, roles: controlRoles(s, circuit, circuit.input.id) };
    } catch (e) {
      amp = { error: e instanceof Error ? e.message : String(e) };
    }
    known.set(id, amp);
  }
  return amp;
}

const valueOf = (slot: Slot, r: ControlRole) => slot.values[r.key] ?? r.control.value;
const cabOf = (slot: Slot, source: Loaded): Cab => slot.cab ?? (source.status === "ok" ? originalCab(source.slug)?.cab : undefined) ?? DEFAULT_CAB;

/** Mirroring needs at least two. */
const settle = (slots: Slot[]) => (slots.filter((s) => s.mirror).length === 1 ? slots.map((s) => ({ ...s, mirror: false })) : slots);

export default function SoundCompare() {
  const params = useSearchParams();
  const [slots, setSlots] = useState<Slot[]>(() => {
    const keys = (params.get("amps") ?? "").split(",").filter(Boolean).slice(0, MAX_AMPS);
    const kept = session.slots;
    // Back from another page, or sent here from an amp's Listen tab with its settings.
    if (kept && (!keys.length || kept.map((s) => s.key).filter(Boolean).join() === keys.join())) return kept.map((s) => (s.key.startsWith("file:") ? { ...s, key: "" } : s));
    const all = keys.map((k, i) => empty(i + 1, k));
    while (all.length < 2) all.push(empty(all.length + 1));
    return all;
  });
  const [files, setFiles] = useState<Named[]>([]);
  const designs = useDesignList();
  const sources = useSources(slots.map((s) => s.key), files);
  const [clip, setClip] = useState<Clip | null>(session.clip);
  const [recording, setRecording] = useState(false);
  const [level, setLevel] = useState(session.level);
  const [cabinet, setCabinet] = useState(session.cabinet);
  const [quick, setQuick] = useState(session.quick);
  const [even, setEven] = useState(true);
  const [autoNext, setAutoNext] = useState(session.autoNext);
  const [results, setResults] = useState<Record<number, Result>>({});
  const [runs, setRuns] = useState<Record<number, Run>>({});
  const [active, setActive] = useState(1);
  const workers = useRef(new Set<Worker>());
  const waiting = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    // Runs each time the page is shown: it's kept, hidden, when you go elsewhere.
    if (session.sent && session.slots) {
      /* eslint-disable react-hooks/set-state-in-effect -- picks up what a Listen tab sent */
      setSlots(session.slots);
      setLevel(session.level);
      setCabinet(session.cabinet);
      setQuick(session.quick);
      setResults({});
      setActive(1);
      /* eslint-enable react-hooks/set-state-in-effect */
      session.sent = false;
    }
    setClip((c) => {
      if (c !== session.clip) setResults({});
      return session.clip;
    });
    const all = workers.current;
    const later = waiting.current;
    return () => {
      all.forEach((w) => w.terminate());
      all.clear();
      later.forEach(clearTimeout);
      later.clear();
      setRuns({});
    };
  }, []);
  useEffect(() => {
    Object.assign(session, { slots, level, cabinet, quick });
  }, [slots, level, cabinet, quick]);
  const address = slots.map((s) => s.key).filter((k) => k && !k.startsWith("file:")).join(",");
  useEffect(() => {
    window.history.replaceState(null, "", address ? `?amps=${address}` : window.location.pathname);
  }, [address]);

  const amps = slots.map((s, i) => {
    const src = sources[i];
    return src.status === "ok" ? ampFor(src, s) : null;
  });
  const rolesOf = (i: number) => {
    const a = amps[i];
    return a && "roles" in a ? a.roles : [];
  };
  const busy = Object.values(runs).some((r) => "pct" in r);

  /* ---------- Settings ---------- */

  const patch = (uid: number, p: Partial<Slot>) => setSlots((all) => all.map((s) => (s.uid === uid ? { ...s, ...p } : s)));
  /** Change a slot and, when it's mirrored, the others mirrored with it. */
  const patchGroup = (slot: Slot, change: (s: Slot) => Partial<Slot>) =>
    setSlots((all) => all.map((s) => (s.uid === slot.uid || (slot.mirror && s.mirror) ? { ...s, ...change(s) } : s)));
  const setValue = (slot: Slot, r: ControlRole, v: number | boolean) =>
    r.shared ? patchGroup(slot, (s) => ({ values: { ...s.values, [r.key]: v } })) : patch(slot.uid, { values: { ...slot.values, [r.key]: v } });

  const setMirror = (slot: Slot, on: boolean) => {
    if (!on) return setSlots(settle(slots.map((s) => (s.uid === slot.uid ? { ...s, mirror: false } : s))));
    let group = slots.filter((s) => s.mirror);
    if (group.length) group = [...group, slot];
    else {
      // The first to be mirrored: pair it with the first other amp. The earlier one's settings are used.
      const partner = slots.find((s, i) => s.uid !== slot.uid && rolesOf(i).length > 0);
      if (!partner) return;
      group = slots.filter((s) => s === slot || s === partner);
    }
    const values: Slot["values"] = {};
    for (const s of group) for (const r of rolesOf(slots.indexOf(s))) if (r.shared && !(r.key in values)) values[r.key] = valueOf(s, r);
    const cab = cabOf(group[0], sources[slots.indexOf(group[0])]);
    setSlots(slots.map((s) => (group.includes(s) ? { ...s, mirror: true, values: { ...s.values, ...values }, cab } : s)));
  };

  const load = (slot: Slot, i: number, { name, data }: SavedPreset) => {
    const a = amps[i];
    if (!a || "error" in a) return "";
    const fit = fitPreset(data, a.roles, slot.key);
    const all = Object.fromEntries(fit.set.map((x) => [x.role.key, x.value]));
    const shared = Object.fromEntries(fit.set.filter((x) => x.role.shared).map((x) => [x.role.key, x.value]));
    const input = fit.same && a.circuit.inputs.some((x) => x.id === data.input) ? data.input : slot.input;
    // Mirrored amps follow in what they share, as if the knobs had been turned.
    patchGroup(slot, (s) =>
      s.uid === slot.uid
        ? { values: { ...s.values, ...all }, cab: data.cab, input, matched: fit.same ? data.matched : s.matched }
        : { values: { ...s.values, ...shared }, cab: data.cab },
    );
    return describeFit(name, fit);
  };

  const choose = (slot: Slot, key: string) =>
    patch(slot.uid, {
      key,
      mods: {},
      input: undefined,
      matched: undefined,
      // Knobs stay where they were, for a like-for-like comparison; the speakers are the new amp's own.
      values: Object.fromEntries(Object.entries(slot.values).filter(([k]) => !k.startsWith("own:"))),
      cab: slot.mirror ? slot.cab : undefined,
    });
  const add = () => setSlots([...slots, empty(Math.max(0, ...slots.map((s) => s.uid)) + 1)]);
  const remove = (uid: number) => {
    setSlots(settle(slots.filter((s) => s.uid !== uid)));
    setResults(({ [uid]: _gone, ...rest }) => rest); // eslint-disable-line @typescript-eslint/no-unused-vars -- dropped
    setRuns(({ [uid]: _gone, ...rest }) => rest); // eslint-disable-line @typescript-eslint/no-unused-vars -- dropped
  };

  /* ---------- Rendering ---------- */

  const settingsOf = (i: number): SimSettings | null => {
    const a = amps[i];
    const src = sources[i];
    if (!a || "error" in a || src.status !== "ok") return null;
    const pick = (pot: boolean) => Object.fromEntries(a.roles.filter((r) => (r.control.kind === "pot") === pot).map((r) => [r.control.id, valueOf(slots[i], r)]));
    return {
      knobs: pick(true) as Record<string, number>,
      switches: pick(false),
      input: a.circuit.input.id,
      stockTubes: src.stockTubes,
      matchedTransformer: slots[i].matched || undefined,
      cab: cabOf(slots[i], src),
    };
  };
  const keys = slots.map((s, i) => {
    const settings = settingsOf(i);
    return settings && clip ? JSON.stringify([s.key, s.mods, settings, clip.id, level, cabinet, quick]) : null;
  });
  const todo = slots.flatMap((s, i) => (keys[i] && results[s.uid]?.key !== keys[i] ? [i] : []));
  const ready = keys.filter(Boolean).length;

  const render = () => {
    if (!clip) return;
    const jobs = todo.map((i) => {
      const samples = clip.samples.slice();
      const a = amps[i] as Extract<Amp, { schematic: Schematic }>;
      const req: SimRequest = { type: "render", schematic: a.schematic, settings: settingsOf(i)!, samples, fs: FS, inputPeak: LEVELS[level].volts / (peakOf(samples) || 1), cabinet, quick, even: false };
      return { uid: slots[i].uid, key: keys[i]!, req };
    });
    setRuns(Object.fromEntries(jobs.map((j) => [j.uid, { pct: 0 }])));
    const next = () => {
      const job = jobs.shift();
      if (job) start(job, 6);
    };
    const start = (job: (typeof jobs)[number], tries: number) => {
      const w = new Worker(new URL("../lib/sim/sim.worker.ts", import.meta.url), { type: "module" });
      workers.current.add(w);
      let began = false;
      const end = (run: Run | null) => {
        w.terminate();
        workers.current.delete(w);
        setRuns(({ [job.uid]: _done, ...rest }) => (run ? { ...rest, [job.uid]: run } : rest)); // eslint-disable-line @typescript-eslint/no-unused-vars -- dropped
        next();
      };
      w.onmessage = (e: MessageEvent<SimMessage>) => {
        const m = e.data;
        began = true;
        if (m.type === "progress") setRuns((r) => (r[job.uid] ? { ...r, [job.uid]: { pct: m.done / m.total } } : r));
        else if (m.type === "error") end({ error: m.message });
        else if (m.type === "done") {
          const { audio, cut, peakVolts, problems } = m;
          setResults((r) => ({ ...r, [job.uid]: { key: job.key, audio, cut, peakVolts, problems, loud: loudness(audio, FS), peak: peakOf(audio) } }));
          end(null);
        }
      };
      w.onerror = () => {
        // Offline, Safari can't load the simulator for several amps at the same moment: only the first gets it, so try again.
        if (began || !tries) return end({ error: "The simulator stopped unexpectedly." });
        w.terminate();
        workers.current.delete(w);
        const again = setTimeout(() => {
          waiting.current.delete(again);
          start(job, tries - 1);
        }, 200 + Math.random() * 600);
        waiting.current.add(again);
      };
      w.postMessage(job.req); // copied, not handed over, in case it has to be sent again
    };
    // Side by side, leaving the computer something to run the page with.
    const atOnce = Math.max(1, Math.min(MAX_AMPS, (navigator.hardwareConcurrency || 2) - 1));
    for (let i = 0; i < atOnce; i++) next();
  };
  const stop = () => {
    workers.current.forEach((w) => w.terminate());
    workers.current.clear();
    waiting.current.forEach(clearTimeout);
    waiting.current.clear();
    setRuns({});
  };

  const names = slots.map((s, i) => {
    const src = sources[i];
    if (src.status !== "ok") return `Amp ${i + 1}`;
    const a = amps[i];
    const mods = a && "schematic" in a ? (a.schematic.mods ?? []).filter((m) => m.on && slots[i].mods[m.title]).map((m) => m.title) : [];
    return [src.name, ...mods].join(" + ");
  });

  const guitar = clip?.samples;
  const guitarLevel = useMemo(() => (guitar ? { loud: loudness(guitar, FS), peak: peakOf(guitar) } : null), [guitar]);
  const tracks: Track[] = (() => {
    const done = slots.flatMap((s, i) => (results[s.uid] ? [{ s, i, r: results[s.uid] }] : []));
    if (!done.length || !guitar || !guitarLevel) return [];
    // Evened out: the loudest level all of them can reach without clipping. Otherwise their true levels.
    const heard = done.filter(({ r }) => r.loud > 0);
    const target = Math.min(...heard.map(({ r }) => (0.89 * r.loud) / r.peak));
    const most = Math.max(...done.map(({ r }) => r.cut));
    const out: Track[] = done.map(({ s, i, r }) => ({
      id: s.uid,
      name: names[i],
      digit: String(i + 1),
      audio: r.audio,
      gain: r.peakVolts < 0.1 ? 1 : even ? (r.loud > 0 ? target / r.loud : 1) : 10 ** ((r.cut - most) / 20),
      stale: r.key !== keys[i],
    }));
    const dry = guitarLevel.peak ? 0.89 / guitarLevel.peak : 1;
    out.push({ id: 0, name: "Guitar, no amp", digit: "0", audio: guitar, gain: heard.length ? Math.min(dry, target / (guitarLevel.loud || 1)) : dry });
    return out;
  })();

  const box = "rounded border border-stone-300 bg-white px-2 py-1";
  const columns = slots.length >= 4 ? "sm:grid-cols-2 xl:grid-cols-4" : slots.length === 3 ? "sm:grid-cols-2 xl:grid-cols-3" : "sm:grid-cols-2";
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_26rem]">
        <GuitarClip clip={clip} onClip={(c) => { setClip(c); setResults({}); }} busy={busy} recording={recording} onRecording={setRecording} hint="To hear the amps, use step 3." />
        <fieldset disabled={busy} className="space-y-2 text-sm">
          <legend className="mb-2 text-base font-bold">For all the amps</legend>
          <label className="flex items-center gap-2">
            <span className="text-stone-600">Pickups</span>
            <select value={level} onChange={(e) => setLevel(Number(e.target.value))} className={box}>
              {LEVELS.map((l, i) => (
                <option key={l.label} value={i}>{l.label}</option>
              ))}
            </select>
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={cabinet} onChange={(e) => setCabinet(e.target.checked)} className="mt-1" />
            Hear them through their speakers (off: the raw signal at the speaker terminals)
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={quick} onChange={(e) => setQuick(e.target.checked)} className="mt-1" />
            Quick preview (about 1.5× as fast; a little harsher when an amp distorts)
          </label>
        </fieldset>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h3 className="font-bold">2. Amps</h3>
          <span className="text-sm text-stone-600">Amps with “Mirror settings” on share their speakers and every control they have in common (marked ⇄).</span>
        </div>
        <fieldset disabled={busy} className={`grid items-start gap-4 ${columns}`}>
          {slots.map((s, i) => {
            const others = new Set(s.mirror ? slots.flatMap((o, k) => (o.mirror && o.uid !== s.uid ? rolesOf(k).map((r) => r.key) : [])) : []);
            const run = runs[s.uid];
            const r = results[s.uid];
            return (
              <AmpCard
                key={s.uid}
                n={i + 1}
                slot={s}
                source={sources[i]}
                amp={amps[i]}
                linked={(x) => x.shared && others.has(x.key)}
                canMirror={rolesOf(i).length > 0 && slots.some((o, k) => o.uid !== s.uid && rolesOf(k).length > 0)}
                heard={tracks.length > 0 && active === s.uid}
                picker={<SourcePicker label={`Amp ${i + 1}`} value={s.key} onChange={(k) => choose(s, k)} onFile={(f) => { setFiles([...files, f]); choose(s, `file:${files.length}`); }} designs={designs} files={files} state={sources[i]} />}
                onMirror={(on) => setMirror(s, on)}
                onValue={(x, v) => setValue(s, x, v)}
                onCab={(cab) => patchGroup(s, () => ({ cab }))}
                onPatch={(p) => patch(s.uid, p)}
                onLoad={(p) => load(s, i, p)}
                title={names[i]}
                onRemove={slots.length > 2 ? () => remove(s.uid) : undefined}
              >
                {run && "pct" in run && (
                  <div className="text-sm text-stone-600">
                    <div className="h-2 w-full overflow-hidden rounded bg-stone-200">
                      <div className="h-full bg-amber-500 transition-[width]" style={{ width: `${Math.round(run.pct * 100)}%` }} />
                    </div>
                    {run.pct ? `Simulating… ${Math.round(run.pct * 100)}%` : "Waiting…"}
                  </div>
                )}
                {run && "error" in run && <p className="text-sm text-red-700">{run.error}</p>}
                {r && !run && (
                  <div className="space-y-1 text-sm text-stone-500">
                    {(r.peakVolts < 0.1 || r.problems.length > 0) && (
                      <details className="rounded-md border border-amber-300 bg-amber-50 p-2 text-amber-900" open={r.peakVolts < 0.1}>
                        <summary className="cursor-pointer font-semibold">{r.peakVolts < 0.1 ? "No sound came out" : "Worth checking in the schematic"}</summary>
                        <ul className="list-disc pl-5">
                          {r.problems.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                    <div className="flex flex-wrap gap-x-3">
                      <span>Peak {r.peakVolts.toFixed(1)}V at the speaker</span>
                      <button
                        onClick={() => {
                          const a = document.createElement("a");
                          a.href = wavUrl(r.audio);
                          a.download = `${names[i].replace(/[^\w.-]+/g, "-")}.wav`;
                          a.click();
                          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                        }}
                        className="underline hover:text-stone-800"
                      >
                        Download WAV
                      </button>
                    </div>
                  </div>
                )}
              </AmpCard>
            );
          })}
        </fieldset>
        {slots.length < MAX_AMPS && (
          <button onClick={add} disabled={busy} className="rounded-md border border-dashed border-stone-400 px-4 py-2 text-sm font-semibold hover:bg-white disabled:opacity-50">
            + Add an amp
          </button>
        )}
      </section>

      <section className="sticky bottom-0 z-10 -mx-4 space-y-2 border-t border-stone-300 bg-stone-100 px-4 py-2 sm:space-y-3 sm:py-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:gap-x-4">
          <h3 className="text-base font-bold">3. Listen</h3>
          {busy ? (
            <button onClick={stop} className="rounded-md bg-stone-200 px-4 py-2 font-semibold text-stone-800 hover:bg-stone-300">Stop</button>
          ) : (
            (todo.length > 0 || !tracks.length) && (
              <button onClick={render} disabled={!todo.length || recording} className="rounded-md bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-700 disabled:opacity-40">
                {tracks.length ? `Update ${todo.length === 1 ? "1 amp" : `${todo.length} amps`}` : "Play it through the amps"}
              </button>
            )
          )}
          {!clip ? (
            <span className="text-stone-600">Load a recording in step 1 first (the sample riff is quickest).</span>
          ) : (
            ready < 1 && <span className="text-stone-600">Choose the amps in step 2.</span>
          )}
          {tracks.length > 0 && (
            <>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={even} onChange={(e) => setEven(e.target.checked)} />
                Even out loudness
              </label>
              {tracks.length > 2 && (
                <label className="flex items-center gap-2" title="Each time the recording ends, play it again through the next amp">
                  <input
                    type="checkbox"
                    checked={autoNext}
                    onChange={(e) => {
                      session.autoNext = e.target.checked;
                      setAutoNext(e.target.checked);
                    }}
                  />
                  Auto-play next
                </label>
              )}
              <span className="hidden text-stone-500 md:inline">Press the number keys to switch amps.</span>
            </>
          )}
        </div>
        {tracks.length > 0 && <SwitchPlayer tracks={tracks} fs={FS} active={active} onActive={setActive} autoNext={autoNext} />}
      </section>
    </div>
  );
}

function AmpCard({
  n,
  slot,
  source,
  amp,
  linked,
  canMirror,
  heard,
  picker,
  onMirror,
  onValue,
  onCab,
  onPatch,
  onLoad,
  title,
  onRemove,
  children,
}: {
  n: number;
  slot: Slot;
  source: Loaded;
  amp: Amp | null;
  /** Whether a control is shared with another mirrored amp */
  linked: (r: ControlRole) => boolean;
  canMirror: boolean;
  heard: boolean;
  picker: React.ReactNode;
  onMirror: (on: boolean) => void;
  onValue: (r: ControlRole, v: number | boolean) => void;
  onCab: (c: Cab) => void;
  onPatch: (p: Partial<Slot>) => void;
  onLoad: (p: SavedPreset) => string;
  /** The amp and its mods */
  title: string;
  onRemove?: () => void;
  children: React.ReactNode;
}) {
  const ok = amp && "circuit" in amp ? amp : null;
  const box = "min-w-0 flex-1 rounded border border-stone-300 bg-white px-2 py-1";
  const mark = (r: ControlRole) => linked(r) && <span title="Mirrored" className="text-amber-700"> ⇄</span>;
  const controls = (list: ControlRole[]) => (
    <div className="space-y-2">
      {list.filter((r) => r.control.kind === "pot").map((r) => (
        <Knob key={r.control.id} label={r.label} farads={r.control.farads} mark={mark(r)} value={Number(valueOf(slot, r))} onChange={(v) => onValue(r, v)} />
      ))}
      <div className="flex flex-wrap gap-2 text-sm empty:hidden">
        {list.filter((r) => r.control.kind !== "pot").map((r) => r.control.options ? (
          <PositionPicker key={r.control.id} label={r.label} mark={mark(r)} options={r.control.options} value={Number(valueOf(slot, r))} onChange={(v) => onValue(r, v)} />
        ) : (
          <label key={r.control.id} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1">
            <input type="checkbox" checked={!!valueOf(slot, r)} onChange={(e) => onValue(r, e.target.checked)} />
            <span>
              {r.label}
              {r.control.kind === "spdt" ? (valueOf(slot, r) ? " (A)" : " (B)") : ""}
              {mark(r)}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
  const other = ok?.roles.filter((r) => r.otherChannel) ?? [];
  const mods = ok?.schematic.mods?.filter((m) => m.patch) ?? [];
  const cab = cabOf(slot, source);
  const t = ok?.circuit.transformer;
  return (
    <div className={`min-w-0 space-y-3 rounded-lg border bg-white p-4 ${heard ? "border-amber-500 ring-1 ring-amber-500" : "border-stone-200"}`}>
      {picker}
      <div className="flex items-center justify-between gap-2 text-sm">
        <label className={`flex items-center gap-2 font-semibold ${canMirror || slot.mirror ? "cursor-pointer" : "opacity-50"}`} title={canMirror ? undefined : "Choose another amp to mirror first"}>
          <input type="checkbox" checked={slot.mirror} disabled={!canMirror && !slot.mirror} onChange={(e) => onMirror(e.target.checked)} />
          ⇄ Mirror settings
        </label>
        {onRemove && (
          <button onClick={onRemove} aria-label={`Remove amp ${n}`} className="text-stone-500 underline hover:text-stone-800">
            Remove
          </button>
        )}
      </div>
      {source.status === "loading" && <p className="text-sm text-stone-500">Loading…</p>}
      {amp && "error" in amp && <p className="rounded-md border border-amber-200 bg-amber-50 p-2 text-sm text-amber-900">This schematic can’t be simulated yet: {amp.error}</p>}
      {ok && (
        <>
          <SavedSettings
            key={slot.key}
            suggest={title.slice(0, 190)}
            make={() => makePreset(ok.roles, (r) => valueOf(slot, r), { source: slot.key.startsWith("file:") ? undefined : slot.key, amp: title, cab, input: ok.circuit.input.id, matched: slot.matched })}
            onLoad={onLoad}
          />
          {ok.circuit.inputs.length > 1 && (
            <label className="flex items-center gap-2 text-sm">
              <span className="w-28 shrink-0 text-stone-600">Input</span>
              <select value={ok.circuit.input.id} onChange={(e) => onPatch({ input: e.target.value })} className={box}>
                {ok.circuit.inputs.map((x) => (
                  <option key={x.id} value={x.id}>{x.label}</option>
                ))}
              </select>
            </label>
          )}
          {controls(ok.roles.filter((r) => !r.otherChannel))}
          {other.length > 0 && (
            <details className="text-sm">
              <summary className="mb-2 cursor-pointer text-stone-600">Other channel (not plugged in)</summary>
              {controls(other)}
            </details>
          )}
          {mods.length > 0 && (
            <details className="text-sm" open={mods.some((m) => slot.mods[m.title])}>
              <summary className="cursor-pointer text-stone-600">Mods ({mods.filter((m) => m.on).length} of {mods.length} on)</summary>
              <div className="mt-2 space-y-1">
                {mods.map((m) => (
                  <label key={m.title} className="flex cursor-pointer items-start gap-2">
                    <input type="checkbox" checked={!!m.on} onChange={(e) => onPatch({ mods: { ...slot.mods, [m.title]: e.target.checked } })} className="mt-1" />
                    {m.title}
                  </label>
                ))}
              </div>
            </details>
          )}
          {t && t.own !== t.matched && (
            <label className="flex items-center gap-2 text-sm">
              <span className="w-28 shrink-0 text-stone-600">Output transf.</span>
              <select value={slot.matched ? "m" : ""} onChange={(e) => onPatch({ matched: e.target.value === "m" })} className={box}>
                <option value="">
                  {t.typed ? "As written on the schematic" : `The amp’s own, made for ${t.ownTube}`} ({t.own / 1000}K)
                </option>
                <option value="m">One made for {t.tube} ({t.matched / 1000}K)</option>
              </select>
            </label>
          )}
          <details className="text-sm">
            <summary className="cursor-pointer text-stone-600">
              Speakers{slot.mirror && <span className="text-amber-700"> ⇄</span>}: {cabName(cab)}
            </summary>
            <SpeakerPicker narrow cab={cab} original={originalCab(source.status === "ok" ? source.slug : undefined)} onChange={onCab} />
          </details>
        </>
      )}
      {children}
    </div>
  );
}
