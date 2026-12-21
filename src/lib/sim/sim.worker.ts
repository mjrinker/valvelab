/// <reference lib="webworker" />
/** Runs the amp simulation off the main thread. */
import type { Schematic } from "../schematic/types";
import type { SimSettings } from "./netlist";
import { buildPhased, renderCircuit } from "./render";
import { finish, peakOf } from "./dsp";

export type SimRequest = {
  type: "render";
  schematic: Schematic;
  settings: SimSettings;
  samples: Float32Array;
  fs: number;
  inputPeak: number;
  cabinet: boolean;
  /** Render without oversampling: about 1.5x as fast, a little harsher when clipping */
  quick: boolean;
};

export type SimMessage =
  | { type: "progress"; done: number; total: number }
  | { type: "done"; audio: Float32Array; peakVolts: number; seconds: number; supplies: { name: string; volts: number; target?: number }[]; warnings: string[] }
  | { type: "error"; message: string };

const post = (m: SimMessage, transfer: Transferable[] = []) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m, transfer);

self.onmessage = async (e: MessageEvent<SimRequest>) => {
  const r = e.data;
  if (r.type !== "render") return;
  try {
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
    const audio = finish(res.out, r.fs, r.cabinet);
    post({ type: "done", audio, peakVolts: peakOf(res.out), seconds: res.seconds, supplies: res.supplies, warnings: circuit.warnings }, [audio.buffer]);
  } catch (err) {
    post({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};
