import type { Part } from "./types";

/**
 * Parts made of several sections worked by one knob or lever: switches with any number
 * of poles and throws ("mswitch"), and dual or triple pots. The sections move together
 * but aren't connected to each other.
 */

export const MAX_POLES = 12;
export const MAX_THROWS = 24;
export const MAX_GANGS = 3;

const whole = (n: number | undefined, fallback: number, max: number) => (Number.isFinite(n) ? Math.min(max, Math.max(1, Math.round(n!))) : fallback);

export const potGangs = (p: Pick<Part, "gangs">) => whole(p.gangs, 1, MAX_GANGS);

/** A pot section's pins. The first section's are the same as a single pot's. */
export const potPins = (i: number) => {
  const n = i ? String(i + 1) : "";
  return { cw: `cw${n}`, ccw: `ccw${n}`, w: `w${n}` };
};

export function switchShape(p: Pick<Part, "poles" | "throws" | "centerOff">): { poles: number; throws: number; centerOff: boolean } {
  const throws = whole(p.throws, 2, MAX_THROWS);
  return { poles: whole(p.poles, 2, MAX_POLES), throws, centerOff: throws === 2 && !!p.centerOff };
}

/** Pole 1's common is "A" and its throws "A1", "A2"…; pole 2's "B", "B1"… */
export const poleName = (i: number) => String.fromCharCode(65 + i);

/** "SPST", "DPDT", "SP3T", "4P5T", "DPDT, center off" */
export function switchType(p: Pick<Part, "poles" | "throws" | "centerOff">): string {
  const { poles, throws, centerOff } = switchShape(p);
  const n = (x: number) => (x === 1 ? "S" : x === 2 ? "D" : String(x));
  return `${n(poles)}P${n(throws)}T${centerOff ? ", center off" : ""}`;
}

/** What the switch can be set to, and the throw (from 0) each position connects; null is open. */
export function switchPositions(p: Part): { label: string; to: number | null }[] {
  const { throws, centerOff } = switchShape(p);
  if (throws === 1) return [{ label: "Off", to: null }, { label: "On", to: 0 }];
  const list: { label: string; to: number | null }[] = Array.from({ length: throws }, (_, i) => ({ label: p.throwNames?.[i]?.trim() || `Position ${i + 1}`, to: i }));
  if (centerOff) list.splice(1, 0, { label: "Center (off)", to: null });
  return list;
}

/** Pins in groups that connect to each other inside the part; all of them together for most parts. */
export function pinSections(p: Part, pins: string[]): string[][] {
  if (p.kind === "pot" && potGangs(p) > 1) return Array.from({ length: potGangs(p) }, (_, i) => Object.values(potPins(i)));
  if (p.kind === "mswitch") {
    const { poles, throws } = switchShape(p);
    return Array.from({ length: poles }, (_, i) => [poleName(i), ...Array.from({ length: throws }, (_, t) => `${poleName(i)}${t + 1}`)]);
  }
  return [pins];
}

/** A plain switch's pins as the same switch's in the general form. */
const GENERAL: Partial<Record<Part["kind"], Record<string, string>>> = {
  switch: { "1": "A", "2": "A1" },
  spdt: { C: "A", A: "A1", B: "A2" },
};
export const generalPin = (kind: Part["kind"], pin: string) => GENERAL[kind]?.[pin] ?? pin;

/** Any switch as the general kind, drawn the same and with its pins in the same places. */
export function asMultiSwitch(p: Part): Part {
  if (p.kind !== "switch" && p.kind !== "spdt") return p;
  const rename = (r?: Record<string, string>) => r && Object.fromEntries(Object.entries(r).map(([k, v]) => [generalPin(p.kind, k), v]));
  return { ...p, kind: "mswitch", poles: 1, throws: p.kind === "switch" ? 1 : 2, ...(p.pinNums && { pinNums: rename(p.pinNums) }), ...(p.voltages && { voltages: rename(p.voltages) }) };
}
