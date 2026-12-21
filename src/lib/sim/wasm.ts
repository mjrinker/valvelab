/**
 * Loads the WebAssembly build of the amp solver (wasm/ampsolver, Rust). The module
 * is embedded as base64 (src/lib/sim/ampsolver-wasm.ts, made by `npm run build:wasm`)
 * so it loads the same way in the browser, a worker and Node, with no bundler setup.
 */
import { AMPSOLVER_WASM } from "./ampsolver-wasm";

export interface SolverWasm {
  alloc(n: number): number;
  dealloc(p: number, n: number): void;
  init(cfg: number, len: number): number;
  free_solver(h: number): void;
  load_step(h: number, buf: number): void;
  set_supply(h: number, i: number, u: number): void;
  step(h: number, vin: number): number;
  process(h: number, input: number, output: number, n: number): void;
  y_ptr(h: number): number;
  rest(h: number): void;
  counter(h: number, which: number): number;
  state_len(h: number): number;
  save_state(h: number, buf: number): void;
  load_state(h: number, buf: number): void;
  /** A view of `n` f64s at byte address `p` (made fresh: memory can grow) */
  f64(p: number, n: number): Float64Array;
}

let loading: Promise<SolverWasm | null> | null = null;

function decode(b64: string): Uint8Array {
  if (typeof atob === "function") {
    const s = atob(b64);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  return Uint8Array.from(Buffer.from(b64, "base64"));
}

/** The module itself, for the audio thread to instantiate. */
export const solverWasmBytes = () => decode(AMPSOLVER_WASM);

/** The WebAssembly solver, or null where WebAssembly isn't available. */
export function loadSolverWasm(): Promise<SolverWasm | null> {
  if (!loading) {
    loading = (async () => {
      if (typeof WebAssembly === "undefined") return null;
      try {
        const { instance } = await WebAssembly.instantiate(solverWasmBytes() as BufferSource, {});
        const e = instance.exports as unknown as Omit<SolverWasm, "f64"> & { memory: WebAssembly.Memory };
        return { ...e, f64: (p: number, n: number) => new Float64Array(e.memory.buffer, p, n) } as SolverWasm;
      } catch {
        return null;
      }
    })();
  }
  return loading;
}
