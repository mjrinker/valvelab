"use client";

import { useEffect, useRef, useState } from "react";
import { FS, MAX_SECONDS, session, wavUrl, type Clip } from "@/lib/sim/session";
import { testRiff } from "@/lib/sim/test-signal";

/** Decodes any audio file the browser can play to mono at 48 kHz. */
async function decode(buf: ArrayBuffer): Promise<Float32Array> {
  const ctx = new AudioContext();
  try {
    const audio = await ctx.decodeAudioData(buf);
    const off = new OfflineAudioContext(1, Math.ceil(audio.duration * FS), FS);
    const src = off.createBufferSource();
    src.buffer = audio;
    src.connect(off.destination); // mixes the channels down to mono
    src.start();
    return (await off.startRendering()).getChannelData(0);
  } finally {
    void ctx.close();
  }
}

let clips = 0;

/** Step 1 of listening: upload, record or pick the guitar recording to play through the amp. */
export default function GuitarClip({
  clip,
  onClip,
  busy,
  recording,
  onRecording,
  hint,
}: {
  clip: Clip | null;
  onClip: (c: Clip) => void;
  busy: boolean;
  recording: boolean;
  onRecording: (on: boolean) => void;
  hint: string;
}) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dryUrl, setDryUrl] = useState<string | null>(null);
  const samples = clip?.samples;
  useEffect(() => {
    if (!samples) return undefined;
    const url = wavUrl(samples);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address has to be made, and freed, in the browser
    setDryUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [samples]);
  useEffect(() => () => void (recorder.current?.state === "recording" && recorder.current.stop()), []);

  const take = (all: Float32Array, label: string) => {
    const max = MAX_SECONDS * FS;
    const trimmed = all.length > max;
    const c = { id: ++clips, samples: trimmed ? all.slice(0, max) : all, label, trimmed };
    session.clip = c;
    setLoadError(null);
    onClip(c);
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      take(await decode(await f.arrayBuffer()), f.name);
    } catch {
      setLoadError("Couldn’t read that file. Try a WAV, MP3 or M4A recording.");
    }
  };

  const record = async () => {
    if (recorder.current) {
      recorder.current.stop();
      return;
    }
    try {
      // Effects meant for voice calls would change the guitar's sound, so switch them off.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        recorder.current = null;
        onRecording(false);
        try {
          take(await decode(await new Blob(chunks, { type: rec.mimeType }).arrayBuffer()), "Your recording");
        } catch {
          setLoadError("Couldn’t read the recording.");
        }
      };
      rec.start();
      recorder.current = rec;
      onRecording(true);
      setTimeout(() => rec.state === "recording" && rec.stop(), MAX_SECONDS * 1000);
    } catch {
      setLoadError("No microphone or audio interface access. Check the browser’s permission for this site.");
    }
  };

  const button = "rounded-md border border-stone-300 bg-white px-3 py-1.5 font-medium hover:border-stone-400";
  return (
    <section className="space-y-2">
      <h3 className="font-bold">1. Guitar</h3>
      <p className="max-w-3xl text-sm text-stone-600">
        Use a clean recording straight from the guitar (a DI track, no amp or effects), up to {MAX_SECONDS} seconds. With an audio interface such as a Line 6 UX2, plug
        the guitar into its instrument input and record here or in your DAW.
      </p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className={`${button} cursor-pointer`}>
          Upload…
          <input type="file" accept="audio/*,.wav" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} disabled={busy} />
        </label>
        <button onClick={record} disabled={busy} className={recording ? "rounded-md border border-red-500 bg-red-50 px-3 py-1.5 font-medium text-red-700" : button}>
          {recording ? "■ Stop recording" : "● Record"}
        </button>
        <button onClick={() => take(testRiff(FS), "Sample riff")} disabled={busy} className={button}>
          Use a sample riff
        </button>
      </div>
      {loadError && <p className="text-sm text-red-700">{loadError}</p>}
      {clip && dryUrl && (
        <div className="max-w-3xl text-sm">
          <div>
            <strong>Your guitar, no amp</strong>{" "}
            <span className="text-stone-500">
              {clip.label}, {(clip.samples.length / FS).toFixed(1)}s{clip.trimmed ? ` (first ${MAX_SECONDS}s)` : ""}. {hint}
            </span>
          </div>
          <audio controls src={dryUrl} className="mt-1 w-full" />
        </div>
      )}
    </section>
  );
}
