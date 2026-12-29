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
/** And back: the pin this kind of switch calls "A1" */
export const ownPin = (kind: Part["kind"], pin: string) => Object.entries(GENERAL[kind] ?? {}).find(([, g]) => g === pin)?.[0] ?? pin;

/** Any switch as the general kind, drawn the same and with its pins in the same places. */
export function asMultiSwitch(p: Part): Part {
  if (p.kind !== "switch" && p.kind !== "spdt") return p;
  const rename = (r?: Record<string, string>) => r && Object.fromEntries(Object.entries(r).map(([k, v]) => [generalPin(p.kind, k), v]));
  return { ...p, kind: "mswitch", poles: 1, throws: p.kind === "switch" ? 1 : 2, ...(p.pinNums && { pinNums: rename(p.pinNums) }), ...(p.voltages && { voltages: rename(p.voltages) }) };
}

/** The value of each section of a pot, first to last */
export const potValues = (p: Pick<Part, "gangs" | "value" | "values">): (string | undefined)[] => Array.from({ length: potGangs(p) }, (_, i) => (i ? p.values?.[i - 1] || p.value : p.value));

/* ---------- Linked symbols ---------- */

/** What a part can be linked with: a pot with pots, any switch with any switch. */
const linkFamily = (p: Part) => (p.kind === "pot" ? "pot" : ["switch", "spdt", "mswitch"].includes(p.kind) ? "switch" : null);
export const canLink = (p: Part) => linkFamily(p) !== null;

const positionCount = (p: Part) => (p.kind === "mswitch" ? switchPositions(p).length : 2);
/** Switches worked by one lever have the same number of positions. (On/off goes with either of two throws.) */
export const linksWith = (a: Part, b: Part) =>
  a.id !== b.id && canLink(a) && linkFamily(a) === linkFamily(b) && (a.kind === "pot" || (positionCount(a) === positionCount(b) && !!switchShape(a).centerOff === !!switchShape(b).centerOff));

const inOrder = (x: Part, y: Part) => (x.ref ?? "~").localeCompare(y.ref ?? "~", undefined, { numeric: true });

/** The symbols drawn separately that are one part with this one, itself included, in order (VR1a, VR1b). */
export function linkedParts(p: Part, parts: Part[]): Part[] {
  if (!p.link || !canLink(p)) return [p];
  const all = parts.filter((q) => q.id === p.id || (q.link === p.link && linkFamily(q) === linkFamily(p)));
  return all.length > 1 ? all.sort(inOrder) : [p];
}

/** "VR1a" → "VR1" */
export const baseRef = (ref: string) => ref.replace(/(\d)[a-z]$/i, "$1");

/** Their name as one part: "VR1", or "VR1, VR3" if they're numbered apart. */
export const linkedRef = (mates: Part[]) => (mates.length < 2 ? (mates[0]?.ref ?? "?") : [...new Set(mates.map((p) => baseRef(p.ref ?? "?")))].join(", "));

/** What the linked symbols add up to: "Potentiometer (dual)", "Switch (DPDT)" */
export function linkedName(mates: Part[]): string {
  if (mates[0].kind === "pot") {
    const n = mates.reduce((sum, p) => sum + potGangs(p), 0);
    return `Potentiometer (${n === 2 ? "dual" : n === 3 ? "triple" : `${n} sections`})`;
  }
  const shapes = mates.map((p) => switchShape(asMultiSwitch(p)));
  return `Switch (${switchType({ poles: Math.min(MAX_POLES, shapes.reduce((sum, s) => sum + s.poles, 0)), throws: Math.max(...shapes.map((s) => s.throws)), centerOff: shapes.some((s) => s.centerOff) })})`;
}

/** Make two symbols (and whatever each is already linked with) one part, numbered VR1a, VR1b… */
export function linkParts(parts: Part[], aId: string, bId: string, key: string): Part[] {
  const [a, b] = [parts.find((p) => p.id === aId), parts.find((p) => p.id === bId)];
  if (!a || !b || !linksWith(a, b)) return parts;
  const mates = [...linkedParts(a, parts), ...linkedParts(b, parts).filter((p) => !linkedParts(a, parts).includes(p))];
  // The lower number names them all
  const base = mates.map((p) => baseRef(p.ref ?? "")).filter((r) => /\d$/.test(r)).sort((x, y) => x.localeCompare(y, undefined, { numeric: true }))[0];
  const order = [...mates].sort(inOrder);
  return parts.map((p) => {
    const i = order.findIndex((q) => q.id === p.id);
    return i < 0 ? p : { ...p, link: key, ...(base && order.length <= 26 && { ref: `${base}${String.fromCharCode(97 + i)}` }) };
  });
}

/** Take one symbol out, giving it `ref`. The rest stay linked; one left alone loses its letter. */
export function unlinkPart(parts: Part[], id: string, ref: string | undefined): Part[] {
  const p = parts.find((q) => q.id === id);
  if (!p?.link) return parts;
  const rest = linkedParts(p, parts).filter((q) => q.id !== id);
  const drop = (q: Part, name: string | undefined): Part => {
    const { link: _link, ...plain } = q; // eslint-disable-line @typescript-eslint/no-unused-vars -- left out
    return { ...plain, ref: name };
  };
  return parts.map((q) => (q.id === id ? drop(q, ref ?? q.ref) : rest.length === 1 && q.id === rest[0].id ? drop(q, q.ref && baseRef(q.ref)) : q));
}

/** Gives a switch the same positions as the one it's linked with, if it doesn't have them already. */
export function matchPositions(p: Part, like: Part): Part {
  if (p.kind === "pot" || like.kind === "pot" || positionCount(p) === positionCount(like) && switchShape(p).centerOff === switchShape(like).centerOff) return p;
  const { throws, centerOff } = switchShape(asMultiSwitch(like));
  return { ...asMultiSwitch(p), throws: Math.max(2, throws), centerOff: centerOff || undefined };
}
