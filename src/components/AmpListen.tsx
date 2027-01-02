"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Schematic } from "@/lib/schematic/types";
import { buildCircuit, toSpice, type SimSettings } from "@/lib/sim/netlist";
import { peakOf } from "@/lib/sim/dsp";
import { controlRoles, type ControlRole } from "@/lib/sim/controls";
import { describeFit, fitPreset, makePreset, type SavedPreset } from "@/lib/sim/saved";
import { FS, LEVELS, session, wavUrl, type Clip } from "@/lib/sim/session";
import { originalCab } from "@/lib/sim/original-cabs";
import { DEFAULT_CAB, type Cab } from "@/lib/sim/speakers";
import AmpLive from "./AmpLive";
import GuitarClip from "./GuitarClip";
import Knob from "./Knob";
import PositionPicker from "./PositionPicker";
import SavedSettings from "./SavedSettings";
import SpeakerPicker from "./SpeakerPicker";
import type { SimMessage, SimRequest } from "@/lib/sim/sim.worker";

type Status =
  | { s: "idle" }
  | { s: "rendering"; pct: number; started: number }
  | { s: "done"; url: string; key: string; cut: number; seconds: number; peakVolts: number; problems: string[]; warnings: string[]; supplies: { name: string; volts: number; target?: number }[] }
  | { s: "error"; message: string };

/**
 * "Listen" tab: plays a guitar recording through the schematic, simulated part by
 * part in the browser. Upload a clean (direct-in) recording, record one, or use
 * the built-in riff.
 */
export default function AmpListen({
  schematic,
  name,
  slug,
  stockTubes,
  live = false,
  compareKey,
  mods,
}: {
  schematic: Schematic;
  name: string;
  /** The catalog amp this is, or is based on: decides the speakers it starts with */
  slug?: string;
  /** The original amp's power tubes, e.g. "2 × 6V6GT": its output transformer was made for them */
  stockTubes?: string;
  /** Offer playing live (only for amps light enough to run in real time) */
  live?: boolean;
  /** What the comparison page calls this: "amp:<slug>" or "design:<id>" */
  compareKey?: string;
  /** Titles of the catalog mods switched on */
  mods?: string[];
}) {
  const probe = useMemo(() => {
    try {
      return { circuit: buildCircuit(schematic, { stockTubes }) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    }
  }, [schematic, stockTubes]);
  const [clip, setClip] = useState<Clip | null>(session.clip);
  const [knobs, setKnobs] = useState<Record<string, number>>({});
  const [switches, setSwitches] = useState<Record<string, boolean | number>>({});
  const [input, setInput] = useState<string>("");
  const [level, setLevel] = useState(1);
  const [cabinet, setCabinet] = useState(true);
  const original = originalCab(slug);
  const [cab, setCab] = useState<Cab>(original?.cab ?? DEFAULT_CAB);
  const [quick, setQuick] = useState(false);
  const [even, setEven] = useState(false);
  const [matched, setMatched] = useState(false);
  const [status, setStatus] = useState<Status>({ s: "idle" });
  const [recording, setRecording] = useState(false);
  const worker = useRef<Worker | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => () => worker.current?.terminate(), []);
  const renderStart = status.s === "rendering" ? status.started : 0;
  useEffect(() => {
    if (!renderStart) return undefined;
    const t = setInterval(() => setElapsed(Math.round((Date.now() - renderStart) / 1000)), 500);
    return () => clearInterval(t);
  }, [renderStart]);
  useEffect(() => () => void (status.s === "done" && URL.revokeObjectURL(status.url)), [status]);

  if ("error" in probe) {
    return <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">This schematic can’t be simulated yet: {probe.error}</p>;
  }
  const c = probe.circuit;
  const settings: SimSettings = { knobs, switches, input: input || undefined, stockTubes, matchedTransformer: matched || undefined, cab };
  /** What a render depends on, to tell when the one on screen is out of date */
  const key = JSON.stringify([settings, level, cabinet, quick, even]);

  const takeClip = (x: Clip) => {
    setClip(x);
    setStatus({ s: "idle" });
  };

  const render = () => {
    if (!clip) return;
    worker.current?.terminate();
    const w = new Worker(new URL("../lib/sim/sim.worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    const started = Date.now();
    setStatus({ s: "rendering", pct: 0, started });
    setElapsed(0);
    w.onmessage = (e: MessageEvent<SimMessage>) => {
      const m = e.data;
      if (m.type === "progress") setStatus({ s: "rendering", pct: m.done / m.total, started });
      else if (m.type === "error") setStatus({ s: "error", message: m.message });
      else if (m.type === "done") {
        setStatus({ s: "done", url: wavUrl(m.audio), key, cut: m.cut, seconds: m.seconds, peakVolts: m.peakVolts, warnings: m.warnings, problems: m.problems, supplies: m.supplies });
        w.terminate();
      }
    };
    w.onerror = () => setStatus({ s: "error", message: "The simulator stopped unexpectedly." });
    const samples = clip.samples.slice();
    const req: SimRequest = {
      type: "render",
      schematic,
      settings,
      samples,
      fs: FS,
      inputPeak: LEVELS[level].volts / (peakOf(samples) || 1),
      cabinet,
      quick,
      even,
    };
    w.postMessage(req, [samples.buffer]);
  };

  const stop = () => {
    worker.current?.terminate();
    worker.current = null;
    setStatus({ s: "idle" });
  };

  const rolesNow = () => controlRoles(schematic, c, input || c.input.id);
  const valueOf = (r: ControlRole) => (r.control.kind === "pot" ? (knobs[r.control.id] ?? 5) : (switches[r.control.id] ?? r.control.value));
  const load = ({ name: title, data }: SavedPreset) => {
    const sameInput = !!compareKey && data.source === compareKey && c.inputs.some((i) => i.id === data.input) ? data.input : undefined;
    const fit = fitPreset(data, controlRoles(schematic, c, sameInput ?? (input || c.input.id)), compareKey);
    const at = (pot: boolean) => Object.fromEntries(fit.set.filter((x) => (x.role.control.kind === "pot") === pot).map((x) => [x.role.control.id, x.value]));
    setKnobs((k) => ({ ...k, ...(at(true) as Record<string, number>) }));
    setSwitches((k) => ({ ...k, ...at(false) }));
    setCab(data.cab);
    if (sameInput) setInput(sameInput);
    if (fit.same) setMatched(!!data.matched);
    return describeFit(title, fit);
  };

  /** Takes this amp, as it's set now, to the comparison page. */
  const toCompare = () => {
    if (!compareKey) return;
    const values = Object.fromEntries(rolesNow().map((r) => [r.key, valueOf(r)]));
    session.slots = [
      { uid: 1, key: compareKey, mirror: false, values, cab, input: input || undefined, matched, mods: Object.fromEntries((mods ?? []).map((m) => [m, true])) },
      { uid: 2, key: "", mirror: false, values: {}, mods: {} },
    ];
    Object.assign(session, { level, cabinet, quick, sent: true });
  };

  const downloadSpice = () => {
    const text = toSpice(buildCircuit(schematic, settings), { title: name });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    a.download = `${name.replace(/[^\w.-]+/g, "-")}.cir`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const pots = c.controls.filter((x) => x.kind === "pot");
  const sws = c.controls.filter((x) => x.kind !== "pot");
  const busy = status.s === "rendering";

  return (
    <div className="grid max-w-5xl gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-5">
        <GuitarClip clip={clip} onClip={takeClip} busy={busy} recording={recording} onRecording={setRecording} hint={`To hear the ${name}, use step 3.`} />

        <fieldset disabled={playing} className="space-y-3 disabled:opacity-60">
          <h3 className="font-bold">2. Settings{playing ? " (fixed while playing live)" : ""}</h3>
          <SavedSettings
            suggest={[name, ...(mods ?? [])].join(" + ").slice(0, 190)}
            make={() => makePreset(rolesNow(), valueOf, { source: compareKey, amp: [name, ...(mods ?? [])].join(" + "), cab, input: input || c.input.id, matched })}
            onLoad={load}
          />
          {c.inputs.length > 1 && (
            <label className="flex items-center gap-2 text-sm">
              <span className="w-28 text-stone-600">Input</span>
              <select value={input || c.input.id} onChange={(e) => setInput(e.target.value)} className="rounded border border-stone-300 bg-white px-2 py-1">
                {c.inputs.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="flex items-center gap-2 text-sm">
            <span className="w-28 text-stone-600">Pickups</span>
            <select value={level} onChange={(e) => setLevel(Number(e.target.value))} className="rounded border border-stone-300 bg-white px-2 py-1">
              {LEVELS.map((l, i) => (
                <option key={l.label} value={i}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          {pots.length > 0 && (
            <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {pots.map((p) => (
                <Knob key={p.id} label={p.label} farads={p.farads} value={knobs[p.id] ?? 5} onChange={(v) => setKnobs((k) => ({ ...k, [p.id]: v }))} />
              ))}
            </div>
          )}
          {sws.length > 0 && (
            <div className="flex flex-wrap gap-2 text-sm">
              {sws.map((s) => s.options ? (
                <PositionPicker key={s.id} label={s.label} options={s.options} value={Number(switches[s.id] ?? s.value)} onChange={(v) => setSwitches((x) => ({ ...x, [s.id]: v }))} />
              ) : (
                <label key={s.id} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1">
                  <input type="checkbox" checked={!!(switches[s.id] ?? true)} onChange={(e) => setSwitches((x) => ({ ...x, [s.id]: e.target.checked }))} />
                  {s.label}
                  {s.kind === "spdt" ? (switches[s.id] ?? true ? " (A)" : " (B)") : ""}
                </label>
              ))}
            </div>
          )}
          {c.transformer && c.transformer.own !== c.transformer.matched && (
            <label className="flex flex-wrap items-center gap-2 text-sm">
              <span className="w-28 text-stone-600">Output transf.</span>
              <select value={matched ? "m" : ""} onChange={(e) => setMatched(e.target.value === "m")} className="rounded border border-stone-300 bg-white px-2 py-1">
                <option value="">
                  {c.transformer.typed ? "As written on the schematic" : `The amp’s own, made for ${c.transformer.ownTube}`} ({c.transformer.own / 1000}K)
                </option>
                <option value="m">
                  One made for {c.transformer.tube} ({c.transformer.matched / 1000}K)
                </option>
              </select>
            </label>
          )}
          <SpeakerPicker cab={cab} original={original} onChange={setCab} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={cabinet} onChange={(e) => setCabinet(e.target.checked)} />
            Hear it through these speakers (off: the raw signal at their terminals, for use with your own cabinet simulator)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={even} onChange={(e) => setEven(e.target.checked)} />
            Even out loudness (off: a louder amp or change sounds louder, as it would in the room)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={quick} onChange={(e) => setQuick(e.target.checked)} />
            Quick preview (about 1.5× as fast; a little harsher when the amp distorts)
          </label>
        </fieldset>

        <section className="space-y-2">
          <h3 className="font-bold">3. Listen</h3>
          <div className="flex flex-wrap items-center gap-2">
            {busy ? (
              <button onClick={stop} className="rounded-md bg-stone-200 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-300">
                Stop
              </button>
            ) : (
              <button onClick={render} disabled={!clip || playing} className="rounded-md bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-40">
                Play it through the {name}
              </button>
            )}
            {!clip && !busy && <span className="text-sm text-stone-600">Load a recording in step 1 first (the sample riff is quickest).</span>}
            {compareKey && (
              <Link
                href={`/compare/sound?amps=${encodeURIComponent(compareKey)}`}
                onClick={toCompare}
                className="rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-semibold hover:border-stone-400"
              >
                Compare with other amps
              </Link>
            )}
            <button onClick={downloadSpice} className="text-sm text-stone-500 underline hover:text-stone-800">
              Download the SPICE netlist
            </button>
          </div>
          {busy && status.s === "rendering" && (
            <div className="text-sm text-stone-600">
              <div className="h-2 w-full overflow-hidden rounded bg-stone-200">
                <div className="h-full bg-amber-500 transition-[width]" style={{ width: `${Math.round(status.pct * 100)}%` }} />
              </div>
              Simulating every part… {Math.round(status.pct * 100)}% · {elapsed}s
            </div>
          )}
          {status.s === "error" && <p className="text-sm text-red-700">{status.message}</p>}
          {status.s === "done" && (
            <div className="space-y-1 text-sm">
              <div>
                <strong>Through the {name}</strong>
                {status.key !== key && <span className="text-amber-800"> with your earlier settings. Press the button again to hear the new ones.</span>}
              </div>
              <audio controls autoPlay src={status.url} className="w-full" />
              {(status.problems.length > 0 || status.peakVolts < 0.1) && (
                <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-amber-900">
                  <strong>{status.peakVolts < 0.1 ? "No sound came out." : "Worth checking in the schematic:"}</strong>
                  {status.peakVolts < 0.1 && (status.problems.length ? " What looks wrong:" : " Follow the signal from the input jack to the speaker, looking for a missing wire.")}
                  <ul className="list-disc pl-5">
                    {status.problems.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
              {status.cut > 0.5 && <p className="text-stone-500">Very loud: turned down {status.cut.toFixed(0)}dB to fit.</p>}
              <div className="flex flex-wrap gap-x-4 text-stone-500">
                <a href={status.url} download={`${name.replace(/[^\w.-]+/g, "-")}.wav`} className="underline hover:text-stone-800">
                  Download WAV
                </a>
                <span>
                  Peak {status.peakVolts.toFixed(1)}V at the speaker · rendered in {status.seconds.toFixed(0)}s
                </span>
              </div>
              {status.warnings.length > 0 && (
                <ul className="list-disc pl-5 text-stone-500">
                  {status.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        {live && (
          <AmpLive schematic={schematic} settings={settings} cabinet={cabinet} name={name} disabled={busy || recording} onActive={setPlaying} />
        )}
      </div>
      <aside className="space-y-2 rounded-lg border border-stone-200 bg-white p-4 text-sm text-stone-600">
        <h3 className="font-bold text-stone-900">How this works</h3>
        <p>
          Every part in the schematic is simulated, tubes included, so changing a value in a design (or switching on a mod) changes the sound. It runs in your browser; nothing
          is uploaded.
        </p>
        <p>It’s an approximation:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Tubes use published models matched to datasheet points, not a particular tube.</li>
          <li>B+ comes from an ideal supply set to the printed voltage, with resistance for sag; the power transformer and rectifier aren’t simulated.</li>
          <li>The output transformer is generic, with the impedance written on it (such as “8k : 8Ω”) or, if there’s none, one that suits the power tubes.</li>
          <li>
            Speakers load the amp as real ones do and use published specs where we have them; their tone is an approximation, and they don’t break up when pushed. Mixed speakers are
            wired in parallel, with impedances that suit the amp.
          </li>
          <li>Reverb tanks aren’t simulated yet, nor is vibrato that uses an optocoupler (as in blackface Fenders). Tremolo made only from tubes, such as bias tremolo, is.</li>
        </ul>
        <p>Rendering takes from a fraction of a second to about a second per second of audio, depending on the amp.</p>
      </aside>
    </div>
  );
}
