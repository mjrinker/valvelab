"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

export interface Track {
  id: number;
  name: string;
  /** What the number key and button say: "1", "2"… or "0" for the bare guitar */
  digit: string;
  audio: Float32Array;
  gain: number;
  /** Made with settings that have changed since */
  stale?: boolean;
}

const buffers = new WeakMap<Float32Array, AudioBuffer>();
function bufferOf(audio: Float32Array, length: number, fs: number): AudioBuffer {
  let b = buffers.get(audio);
  if (!b || b.length !== length) {
    b = new AudioBuffer({ length, sampleRate: fs });
    b.copyToChannel(audio.subarray(0, length) as Float32Array<ArrayBuffer>, 0);
    buffers.set(audio, b);
  }
  return b;
}

/** Plays several versions of one recording in step, one heard at a time, so switching doesn't lose the place. */
export default function SwitchPlayer({ tracks, fs, active, onActive }: { tracks: Track[]; fs: number; active: number; onActive: (id: number) => void }) {
  const ctx = useRef<AudioContext | null>(null);
  const nodes = useRef<{ id: number; src: AudioBufferSourceNode; gain: GainNode }[]>([]);
  /** Context time at which the recording's start would have played */
  const zero = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [jumps, setJumps] = useState(0);
  const heard = tracks.find((t) => t.id === active) ?? tracks[0];
  const length = Math.min(...tracks.map((t) => t.audio.length)) / fs;
  // Only a new render restarts the sources; a change of loudness just moves the gains.
  const latest = tracks.map((t) => t.audio);
  const [audios, setAudios] = useState(latest);
  if (audios.length !== latest.length || latest.some((a, i) => a !== audios[i])) setAudios(latest);

  const silence = () => {
    for (const n of nodes.current) {
      n.src.stop();
      n.gain.disconnect();
    }
    nodes.current = [];
  };
  const startAll = useEffectEvent(() => {
    const c = ctx.current;
    if (!c) return;
    silence();
    const at = pos % length;
    const when = c.currentTime + 0.03;
    zero.current = when - at;
    nodes.current = tracks.map((t) => {
      const src = c.createBufferSource();
      src.buffer = bufferOf(t.audio, Math.round(length * fs), fs);
      src.loop = true;
      const gain = c.createGain();
      gain.gain.value = t.id === heard.id ? t.gain : 0;
      src.connect(gain).connect(c.destination);
      src.start(when, at);
      return { id: t.id, src, gain };
    });
  });
  const tick = useEffectEvent(() => {
    const c = ctx.current;
    if (c) setPos((((c.currentTime - zero.current) % length) + length) % length);
  });

  useEffect(() => {
    if (!playing) return undefined;
    startAll();
    const t = setInterval(tick, 50);
    return () => {
      clearInterval(t);
      silence();
    };
  }, [playing, audios, jumps]);

  const level = useMemo(() => new Map(tracks.map((t) => [t.id, t.gain])), [tracks]);
  const heardId = heard.id;
  useEffect(() => {
    const c = ctx.current;
    if (c) for (const n of nodes.current) n.gain.gain.setTargetAtTime(n.id === heardId ? (level.get(n.id) ?? 0) : 0, c.currentTime, 0.006);
  }, [heardId, level]);
  // Leaving the page (which may be kept, hidden, to come back to) stops the sound.
  useEffect(
    () => () => {
      void ctx.current?.close();
      ctx.current = null;
      setPlaying(false);
    },
    [],
  );

  const play = async () => {
    if (playing) return setPlaying(false);
    ctx.current ??= new AudioContext();
    await ctx.current.resume();
    setPlaying(true);
  };
  const seek = (to: number) => {
    setPos(to);
    // Playing sources can't be moved: start new ones there.
    setJumps((n) => n + 1);
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target as HTMLElement;
    if (el.closest("select, textarea, input:not([type=range]):not([type=checkbox])")) return;
    const t = tracks.find((x) => x.digit === e.key);
    if (t) onActive(t.id);
  });
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  return (
    <div className="space-y-2">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Which amp you hear">
        {tracks.map((t) => (
          <button
            key={t.id}
            onClick={() => onActive(t.id)}
            aria-pressed={t.id === heard.id}
            className={`flex max-w-[70vw] shrink-0 items-center sm:max-w-full gap-2 rounded-md border px-3 py-2 text-sm font-semibold ${t.id === heard.id ? "border-amber-600 bg-amber-600 text-white" : "border-stone-300 bg-white hover:border-stone-400"}`}
          >
            <kbd className="font-mono opacity-70">{t.digit}</kbd>
            <span className="truncate">{t.name}</span>
            {t.stale && <span className="hidden font-normal opacity-80 sm:inline">(old settings)</span>}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 text-sm">
        <button onClick={play} className="w-24 shrink-0 rounded-md bg-stone-900 px-3 py-1.5 font-semibold text-white">
          {playing ? "❚❚ Pause" : "▶ Play"}
        </button>
        <input
          type="range"
          aria-label="Position"
          min={0}
          max={length}
          step={0.01}
          value={Math.min(pos, length)}
          onChange={(e) => seek(Number(e.target.value))}
          className="min-w-0 flex-1 accent-amber-600"
        />
        <span className="shrink-0 tabular-nums text-stone-500">
          {time(pos)} / {time(length)}
        </span>
      </div>
    </div>
  );
}
