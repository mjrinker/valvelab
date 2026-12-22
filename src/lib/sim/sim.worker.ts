/// <reference lib="webworker" />
/** Runs the amp simulation off the main thread. */
import type { Schematic } from "../schematic/types";
import type { SimSettings } from "./netlist";
import { buildPhased, prepareLive, renderCircuit, type LiveAmp } from "./render";
import { finish, peakOf } from "./dsp";
import { cabFilters, DEFAULT_CAB } from "./speakers";

export type SimRequest = {
  type: "render";
  schematic: Schematic;
  settings: SimSettings;
  samples: Float32Array;
  fs: number;
  inputPeak: number;
  cabinet: boolean;
  /** Bring the result to a standard loudness rather than the amp's own */
  even: boolean;
  /** Render without oversampling: about 1.5x as fast, a little harsher when clipping */
  quick: boolean;
};

/** Gets a circuit ready to play live. */
export type LiveRequest = { type: "live"; schematic: Schematic; settings: SimSettings; fs: number; cabinet: boolean };

export type SimMessage =
  | { type: "live"; amp: LiveAmp }
  | { type: "progress"; done: number; total: number }
  | { type: "done"; audio: Float32Array; cut: number; peakVolts: number; seconds: number; supplies: { name: string; volts: number; target?: number }[]; warnings: string[]; problems: string[] }
  | { type: "error"; message: string };

const post = (m: SimMessage, transfer: Transferable[] = []) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m, transfer);

self.onmessage = async (e: MessageEvent<SimRequest | LiveRequest>) => {
  const r = e.data;
  try {
    if (r.type === "live") {
      post({ type: "live", amp: await prepareLive(r.schematic, r.settings, r.fs, r.cabinet) });
      return;
    }
    const circuit = await buildPhased(r.schematic, r.settings);
    let last = 0;
    const res = await renderCircuit(circuit, r.samples, r.fs, {
      oversample: r.quick ? 1 : 2,
      inputPeak: r.inputPeak,
      onProgress: (done, total) => {
        const now = Date.now();
        if (now - last > 150 || done === total) {
          last = now;
          post({ type: "progress", done, total });
        }
      },
    });
    const { audio, cut } = finish(res.out, r.fs, r.cabinet ? cabFilters(r.settings.cab ?? DEFAULT_CAB, r.fs) : null, r.even);
    post({ type: "done", audio, cut, peakVolts: peakOf(res.out), seconds: res.seconds, supplies: res.supplies, warnings: circuit.warnings, problems: [...res.silent, ...circuit.problems] }, [audio.buffer]);
  } catch (err) {
    post({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};
