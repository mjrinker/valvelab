"use client";

import { displayRating, displayValue } from "@/lib/schematic/format";
import { usePrefs } from "@/lib/prefs";
import { panelLabel } from "@/lib/schematic/panel";
import type { Part, Schematic } from "@/lib/schematic/types";
import { linkedName, linkedParts } from "@/lib/schematic/gangs";
import { symbolFor } from "@/lib/schematic/symbols";
import { KIND_INFO, VARIABLE_CAP, supplierLinks, tubeInfo } from "@/lib/knowledge";
import { computeNets, describePin, pinNames } from "@/lib/schematic/geometry";

export function PartInfo({ part, schematic }: { part: Part; schematic: Schematic }) {
  const prefs = usePrefs();
  const sym = symbolFor(part);
  const info = part.kind === "capacitor" && part.low ? VARIABLE_CAP : KIND_INFO[part.kind];
  const mates = linkedParts(part, schematic.parts);
  const tube = ["triode", "pentode", "rectifier"].includes(part.kind) ? tubeInfo(part.value) : undefined;
  const { nets, netOfPin } = computeNets(schematic);
  const netById = new Map(nets.map((n) => [n.id, n]));
  const physical = !["ground", "junction", "netlabel"].includes(part.kind);

  return (
    <div className="space-y-4 text-sm text-stone-700">
      <div>
        <div className="text-xs uppercase tracking-wide text-stone-500">{sym.name}</div>
        <h3 className="text-xl font-bold text-stone-900">
          {part.kind === "netlabel" ? part.label : part.ref}{" "}
          {part.value && <span className="font-semibold text-amber-700">{displayValue(part, prefs)}</span>}
        </h3>
        {part.rating && <div className="text-stone-500">{displayRating(part.rating, prefs)}</div>}
        {part.value && !part.low && displayValue(part, prefs) !== part.value && <div className="text-xs text-stone-500">Printed on the drawing as “{part.value}”</div>}
        {panelLabel(part) && <div className="mt-0.5 text-xs font-bold uppercase tracking-wide text-stone-600">Panel: {panelLabel(part)}</div>}
      </div>

      {mates.length > 1 && (
        <Section title="Linked">
          <p>
            One part with {mates.filter((p) => p.id !== part.id).map((p) => p.ref ?? "another symbol").join(" and ")}: a {linkedName(mates).replace(/^\w/, (c) => c.toLowerCase())}. They {part.kind === "pot" ? "turn" : "switch"} together.
          </p>
        </Section>
      )}

      {part.role && (
        <Section title="In this circuit">
          <p>{part.role}</p>
        </Section>
      )}

      {part.voltages && Object.keys(part.voltages).length > 0 && (
        <Section title="Typical DC voltages">
          <ul className="space-y-0.5">
            {Object.entries(part.voltages).map(([pin, v]) => (
              <li key={pin}>
                <span className="text-stone-500">{pin === "net" ? "This node" : `${sym.pinLabels?.[pin] ?? pin}${part.pinNums?.[pin] ? ` (pin ${part.pinNums[pin]})` : ""}`}:</span>{" "}
                <span className="font-semibold text-sky-800">{v}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {tube && (
        <Section title={`Tube: ${tube.name}`}>
          <p className="text-stone-500">{tube.type}{tube.maxPlateDiss ? ` · max plate dissipation ${tube.maxPlateDiss}W` : ""}</p>
          <p className="mt-1"><span className="font-medium">Pinout:</span> {tube.pinout}</p>
          {tube.subs && <p className="mt-1"><span className="font-medium">Substitutes:</span> {tube.subs}</p>}
        </Section>
      )}

      {physical && (
        <Section title="Connections">
          <ul className="space-y-1">
            {pinNames(part).map((pin) => {
              const net = netById.get(netOfPin.get(`${part.id}.${pin}`) ?? "");
              const others = (net?.pins ?? [])
                .filter((r) => r !== `${part.id}.${pin}`)
                .map((r) => describePin(schematic, r))
                .filter((d) => d !== "junction");
              const uniq = [...new Set(others)];
              return (
                <li key={pin}>
                  <span className="font-medium">{sym.pinLabels?.[pin] ?? `Lead ${pin}`}{part.pinNums?.[pin] ? (/^\d+$/.test(part.pinNums[pin]) ? ` (pin ${part.pinNums[pin]})` : ` (${part.pinNums[pin]} lead)`) : ""}</span>
                  <span className="text-stone-500"> → {uniq.length ? uniq.join(", ") : "not connected"}</span>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {info && (
        <Section title="What it does">
          <p>{info.what}</p>
          {info.tips?.map((t) => (
            <p key={t} className="mt-1.5 pl-3 border-l-2 border-stone-300">{t}</p>
          ))}
        </Section>
      )}

      {info?.danger && (
        <div className="rounded-md bg-red-50 border border-red-200 p-3 text-red-800">
          <span className="font-bold">⚠ Danger: </span>
          {info.danger}
        </div>
      )}

      {physical && (
        <Section title="Buying">
          {info?.buying && <p className="mb-2">{info.buying}</p>}
          <div className="flex flex-wrap gap-2">
            {supplierLinks(part, mates.length > 1 ? linkedName(mates) : sym.name).map((l) => (
              <a key={l.name} href={l.url} target="_blank" rel="noreferrer" className="rounded-full border border-stone-300 px-3 py-1 text-xs font-medium hover:bg-stone-100">
                {l.name} ↗
              </a>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-stone-500">{title}</h4>
      {children}
    </section>
  );
}
