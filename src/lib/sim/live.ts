/**
 * Playing live through an amp: guitar in → the circuit solver on the audio thread
 * (public/amp-live-worklet.js) → headphones.
 */
import type { Schematic } from "../schematic/types";
import type { SimSettings } from "./netlist";
import type { LiveAmp } from "./render";
import type { LiveRequest, SimMessage } from "./sim.worker";

export interface LiveControls {
  /** Volts at the amp's input jack for a full-scale input sample */
  gain: number;
  /** Output level, 0–1 (never louder than this: a limiter sits in front of it) */
  volume: number;
  /** Which of the interface's inputs the guitar is on: 0 left, 1 right */
  channel: number;
}

export interface LiveMeter {
  /** Share of the available time the simulation is using */
  load: number;
  /** Peak volts at the input jack, and peak output (1 = full scale) */
  inPeak: number;
  outPeak: number;
  /** The interface's own input is overloading */
  clipped: boolean;
  /** The output limiter is working */
  limited: boolean;
}

export interface LiveSession {
  set(c: Partial<LiveControls>): void;
  stop(): void;
  /** Delay the browser reports, in ms (it can't see all of the interface's own delay) */
  latency(): number;
  sampleRate: number;
}

/** Newton rounds per step: enough to match the offline render, few enough to stay on time. */
const MAX_ITER = 8;

function prepare(req: LiveRequest, signal: AbortSignal): Promise<LiveAmp> {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    const done = () => w.terminate();
    signal.addEventListener("abort", () => {
      done();
      reject(new DOMException("Stopped", "AbortError"));
    });
    w.onmessage = (e: MessageEvent<SimMessage>) => {
      if (e.data.type === "live") resolve(e.data.amp);
      else if (e.data.type === "error") reject(new Error(e.data.message));
      else return;
      done();
    };
    w.onerror = () => {
      done();
      reject(new Error("The simulator stopped unexpectedly."));
    };
    w.postMessage(req);
  });
}

/**
 * Starts playing. Call straight from a click, so the browser allows sound.
 * Aborting `signal` cancels a start in progress and releases everything.
 */
export async function startLive(
  opts: { schematic: Schematic; settings: SimSettings; cabinet: boolean; deviceId?: string; controls: LiveControls; onMeter: (m: LiveMeter) => void; onEnd: (error?: string) => void },
  signal: AbortSignal,
): Promise<LiveSession> {
  // latencyHint 0 asks for the smallest buffers the browser will give.
  const ctx = new AudioContext({ latencyHint: 0 });
  let stream: MediaStream | null = null;
  let node: AudioWorkletNode | null = null;
  let over = false;
  const release = () => {
    if (over) return;
    over = true;
    stream?.getTracks().forEach((t) => t.stop());
    void ctx.close();
  };
  const alive = () => {
    if (signal.aborted) throw new DOMException("Stopped", "AbortError");
  };
  try {
    if (!ctx.audioWorklet) throw new Error("This browser can’t play live (it has no AudioWorklet).");
    stream = await navigator.mediaDevices.getUserMedia({
      // Voice-call effects would ruin the guitar and add delay.
      audio: {
        deviceId: opts.deviceId ? { exact: opts.deviceId } : undefined,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: { ideal: 2 },
      },
    });
    alive();
    const [amp] = await Promise.all([
      prepare({ type: "live", schematic: opts.schematic, settings: opts.settings, fs: ctx.sampleRate, cabinet: opts.cabinet }, signal),
      ctx.audioWorklet.addModule("/amp-live-worklet.js"),
      ctx.resume(),
    ]);
    alive();
    node = new AudioWorkletNode(ctx, "amp-live", {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [2],
      // Keep the interface's left and right inputs apart.
      channelCount: 2,
      channelCountMode: "explicit",
      channelInterpretation: "discrete",
      processorOptions: { amp, maxIter: MAX_ITER, ...opts.controls },
    });
    const end = (message: string) => {
      if (over) return;
      release();
      opts.onEnd(message);
    };
    node.port.onmessage = (e: MessageEvent<LiveMeter | { error: string }>) => {
      if ("error" in e.data) end(e.data.error);
      else if (!over) opts.onMeter(e.data);
    };
    node.onprocessorerror = () => end("The live amp stopped unexpectedly.");
    const track = stream.getAudioTracks()[0];
    track.onended = () => end("The audio input was disconnected.");
    ctx.createMediaStreamSource(stream).connect(node).connect(ctx.destination);
    const n = node;
    return {
      set: (c) => n.port.postMessage(c),
      stop: () => {
        // Fade out before closing, so stopping doesn't click.
        n.port.postMessage({ volume: 0 });
        setTimeout(release, 120);
      },
      latency: () => {
        const inLat = (track.getSettings() as { latency?: number }).latency ?? 0;
        return (inLat + ctx.baseLatency + (ctx.outputLatency || 0)) * 1000;
      },
      sampleRate: ctx.sampleRate,
    };
  } catch (e) {
    release();
    throw e;
  }
}
