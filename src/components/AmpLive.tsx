"use client";

import { useEffect, useRef, useState } from "react";
import type { Schematic } from "@/lib/schematic/types";
import type { SimSettings } from "@/lib/sim/netlist";
import { startLive, type LiveMeter, type LiveSession } from "@/lib/sim/live";

type State = { s: "off" } | { s: "starting" } | { s: "on"; rate: number; latency: number } | { s: "error"; message: string };

/** Volume slider 0–100 → gain. Squared, so the low end is easy to set. */
const volumeGain = (v: number) => (v / 100) ** 2;

/** "Play live": the guitar through the amp in real time, with the settings as they are. */
export default function AmpLive({
  schematic,
  settings,
  cabinet,
  name,
  disabled,
  onActive,
}: {
  schematic: Schematic;
  settings: SimSettings;
  cabinet: boolean;
  name: string;
  disabled?: boolean;
  /** Playing (or starting): the amp's settings are fixed meanwhile */
  onActive: (active: boolean) => void;
}) {
  const [state, setState] = useState<State>({ s: "off" });
  const [meter, setMeter] = useState<LiveMeter | null>(null);
  const [devices, setDevices] = useState<{ id: string; label: string }[]>([]);
  const [device, setDevice] = useState("");
  const [channel, setChannel] = useState(0);
  const [gain, setGain] = useState(1);
  const [volume, setVolume] = useState(40);
  const session = useRef<LiveSession | null>(null);
  const starting = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      starting.current?.abort();
      session.current?.stop();
    },
    [],
  );
  const on = state.s === "on";
  useEffect(() => {
    if (!on) return undefined;
    // The browser's delay figure settles a little after sound starts.
    const t = setInterval(() => {
      const latency = session.current?.latency() ?? 0;
      setState((s) => (s.s === "on" ? { ...s, latency } : s));
    }, 1000);
    return () => clearInterval(t);
  }, [on]);

  const finish = (next: State) => {
    session.current = null;
    starting.current = null;
    setMeter(null);
    setState(next);
    onActive(false);
  };

  const start = async () => {
    const ac = new AbortController();
    starting.current = ac;
    setState({ s: "starting" });
    onActive(true);
    try {
      const s = await startLive(
        {
          schematic,
          settings,
          cabinet,
          deviceId: device || undefined,
          controls: { gain, volume: volumeGain(volume), channel },
          onMeter: setMeter,
          onEnd: (message) => finish(message ? { s: "error", message } : { s: "off" }),
        },
        ac.signal,
      );
      session.current = s;
      setState({ s: "on", rate: s.sampleRate, latency: s.latency() });
      // Device names are only visible once access has been allowed.
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(list.filter((d) => d.kind === "audioinput").map((d, i) => ({ id: d.deviceId, label: d.label || `Input ${i + 1}` })));
    } catch (e) {
      // Stopped by the user while starting: stop() has already tidied up.
      if (ac.signal.aborted) return;
      const n = e instanceof Error ? e.name : "";
      const message =
        n === "NotAllowedError"
          ? "The browser wasn’t allowed to use the audio input. Allow the microphone for this site and try again."
          : n === "NotFoundError" || n === "OverconstrainedError"
            ? "That audio input isn’t available. Check that the interface is plugged in."
            : e instanceof Error
              ? e.message
              : String(e);
      finish({ s: "error", message });
    }
  };

  const stop = () => {
    starting.current?.abort();
    session.current?.stop();
    finish({ s: "off" });
  };

  const active = on || state.s === "starting";
  const select = "min-w-0 rounded border border-stone-300 bg-white px-2 py-1 disabled:opacity-60";
  return (
    <section className="space-y-3 rounded-lg border border-stone-200 bg-white p-4">
      <h3 className="font-bold">Play live (beta)</h3>
      <p className="text-sm text-stone-600">
        Plug in and play through the {name} in real time, with the settings above. To change a knob, stop, move it and start again.
      </p>
      <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <strong>Use headphones, and start with the volume low.</strong> Through speakers, a microphone input can howl.
      </p>
      <div className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <label className="flex items-center gap-2">
          <span className="w-24 shrink-0 text-stone-600">Interface</span>
          <select value={device} onChange={(e) => setDevice(e.target.value)} disabled={active} className={`${select} flex-1`}>
            <option value="">Default input</option>
            {devices
              .filter((d) => d.id && d.id !== "default")
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="w-24 shrink-0 text-stone-600">Guitar is on</span>
          <select
            value={channel}
            onChange={(e) => {
              const c = Number(e.target.value);
              setChannel(c);
              session.current?.set({ channel: c });
            }}
            className={select}
          >
            <option value={0}>Left / input 1</option>
            <option value={1}>Right / input 2</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="w-24 shrink-0 text-stone-600">Guitar level</span>
          <input
            type="range"
            min={0.1}
            max={4}
            step={0.1}
            value={gain}
            onChange={(e) => {
              const g = Number(e.target.value);
              setGain(g);
              session.current?.set({ gain: g });
            }}
            className="min-w-0 flex-1 accent-amber-600"
          />
          <span className="w-10 text-right tabular-nums">×{gain.toFixed(1)}</span>
        </label>
        <label className="flex items-center gap-2">
          <span className="w-24 shrink-0 text-stone-600">Output volume</span>
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              session.current?.set({ volume: volumeGain(v) });
            }}
            className="min-w-0 flex-1 accent-amber-600"
          />
          <span className="w-10 text-right tabular-nums">{volume}%</span>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={active ? stop : start}
          disabled={!active && disabled}
          className={`rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-40 ${active ? "bg-red-600 text-white hover:bg-red-700" : "bg-amber-600 text-white hover:bg-amber-700"}`}
        >
          {on ? "■ Stop" : state.s === "starting" ? "Starting… (cancel)" : "▶ Play live"}
        </button>
        {state.s === "on" && (
          <span className="text-sm text-stone-500">
            {state.latency > 0 ? `Delay: at least ${Math.round(state.latency)}ms · ` : ""}
            {state.rate / 1000}kHz{meter ? ` · using ${Math.round(meter.load * 100)}% of the time available` : ""}
          </span>
        )}
      </div>
      {on && (
        <div className="space-y-1.5 text-sm">
          <Meter label="Guitar" value={(meter?.inPeak ?? 0) / 1.5} text={`${(meter?.inPeak ?? 0).toFixed(2)}V`} warn={!!meter?.clipped} />
          <Meter label="Output" value={meter?.outPeak ?? 0} text={meter?.limited ? "limiting" : ""} warn={false} />
          <p className="text-stone-500">
            {meter?.clipped
              ? "The interface’s own input is overloading: turn its input gain down."
              : "Strum hard and set the guitar level so it peaks around 0.3V for vintage single coils, 0.6V for medium pickups or 1.2V for humbuckers."}
          </p>
          {meter && meter.load > 0.8 && <p className="text-amber-800">This computer is barely keeping up, so you may hear crackles. Closing other tabs can help.</p>}
        </div>
      )}
      {state.s === "error" && <p className="text-sm text-red-700">{state.message}</p>}
      <details className="text-sm text-stone-600">
        <summary className="cursor-pointer">Setting up a Line 6 UX2 or another interface</summary>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>Plug the guitar into the instrument input and headphones into the interface, and make it the computer’s default sound output so you hear the amp there.</li>
          <li>The amp needs a dry guitar. If your interface’s software adds its own amp or effects (POD Farm does), bypass them there, and mute its direct monitoring so you don’t hear both.</li>
          <li>The first time you press Play live, the browser asks to use the microphone. After that you can choose the interface by name here.</li>
        </ul>
      </details>
    </section>
  );
}

function Meter({ label, value, text, warn }: { label: string; value: number; text: string; warn: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 shrink-0 text-stone-600">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded bg-stone-200">
        <div className={`h-full ${warn ? "bg-red-600" : "bg-emerald-600"}`} style={{ width: `${Math.min(100, value * 100)}%` }} />
      </div>
      <span className="w-16 text-right tabular-nums text-stone-500">{text}</span>
    </div>
  );
}
