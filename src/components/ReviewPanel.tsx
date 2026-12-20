"use client";

import { displayValue } from "@/lib/schematic/format";
import { usePrefs, type ReviewOrder } from "@/lib/prefs";
import { supplySections } from "@/lib/schematic/sections";
import { useMemo, useState } from "react";
import type { Part, Schematic } from "@/lib/schematic/types";
import { computeNets, describePin, splitRef } from "@/lib/schematic/geometry";
import { symbolFor } from "@/lib/schematic/symbols";
import { useAuth } from "./AuthProvider";
import { ResolutionBadge, ResolveControls } from "./ReviewResolution";
import AdminPartEditor, { AdminVerifyToggle } from "./AdminPartEditor";
import type { CatalogRef } from "@/lib/catalog-edit";
import {
  ISSUE_FIELDS,
  isOpenIssue,
  useIsAdmin,
  REVIEW_COLORS,
  partState,
  reviewableParts,
  type IssueField,
  type PartReview,
  type ReviewsApi,
} from "@/lib/reviews";

/**
 * The order parts come up in review mode (a reader preference). The default follows
 * the signal path left to right (input toward the speaker), then the B+ rail (filter
 * caps, dropping resistors) and the rest of the power supply right to left, toward the
 * AC plug. Within a column of parts, top to bottom.
 */
export function reviewOrder(s: Schematic, order: ReviewOrder = "signal-then-power-back"): Part[] {
  const COL = 40; // parts within this many drawing units count as one column
  const ROW = 40;
  const col = (p: Part) => Math.round(p.x / COL);
  const ltr = (a: Part, b: Part) => col(a) - col(b) || a.y - b.y || a.x - b.x;
  const rtl = (a: Part, b: Part) => col(b) - col(a) || a.y - b.y || b.x - a.x;
  const parts = [...reviewableParts(s)];
  if (order === "columns") return parts.sort(ltr);
  if (order === "rows") return parts.sort((a, b) => Math.round(a.y / ROW) - Math.round(b.y / ROW) || a.x - b.x || a.y - b.y);
  if (order === "alpha") {
    const name = (p: Part) => p.ref || p.label || symbolFor(p).name;
    return parts.sort((a, b) => name(a).localeCompare(name(b), undefined, { numeric: true, sensitivity: "base" }) || ltr(a, b));
  }
  const sections = supplySections(s);
  const power = new Set(sections.power);
  const rail = new Set(sections.rail);
  // A net label goes with what it's wired to: a B+ label drawn at a plate load is
  // reviewed with the signal path, the one at the filter cap with the rail.
  const byId = new Map(s.parts.map((p) => [p.id, p]));
  const pid = (r: string) => r.slice(0, r.indexOf("."));
  const neighbours = (id: string, seen = new Set<string>([id])): string[] =>
    s.wires.flatMap((w) => {
      const other = pid(w.a) === id ? pid(w.b) : pid(w.b) === id ? pid(w.a) : null;
      if (!other || seen.has(other)) return [];
      seen.add(other);
      return byId.get(other)?.kind === "junction" ? neighbours(other, seen) : [other];
    });
  for (const p of parts)
    if (p.kind === "netlabel" && power.has(p.id) && neighbours(p.id).some((n) => !power.has(n) && byId.get(n)?.kind !== "ground")) {
      power.delete(p.id);
      rail.delete(p.id);
    }
  const signal = parts.filter((p) => !power.has(p.id)).sort(ltr);
  const railParts = parts.filter((p) => rail.has(p.id));
  const restParts = parts.filter((p) => power.has(p.id) && !rail.has(p.id));
  if (order === "signal-then-power-back") return [...signal, ...railParts.sort(rtl), ...restParts.sort(rtl)];
  // Forward: from the AC plug through the rectifier and out along the B+ rail.
  const supply = [...restParts.sort(ltr), ...railParts.sort(ltr)];
  return order === "power-then-signal" ? [...supply, ...signal] : [...signal, ...supply];
}

const partName = (p: Part) => p.ref || p.label || symbolFor(p).name;

function who(r: { profiles: { display_name: string | null } | null }) {
  return r.profiles?.display_name || "A reviewer";
}

function when(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function ReviewPanel({
  schematic,
  api,
  catalog,
  selectedPart,
  onSelectPart,
  wiring,
}: {
  schematic: Schematic;
  api: ReviewsApi;
  catalog?: CatalogRef;
  selectedPart?: string;
  onSelectPart: (id: string | null) => void;
  /** Reviewing against the wiring diagram: new reports default to a wiring issue */
  wiring?: boolean;
}) {
  const prefs = usePrefs();
  const { user, configured, signIn } = useAuth();
  const admin = useIsAdmin(user?.id);
  const order = useMemo(() => reviewOrder(schematic, prefs.reviewOrder), [schematic, prefs.reviewOrder]);
  const uid = user?.id;

  const mineCount = order.filter((p) => api.byPart.get(p.id)?.some((r) => r.user_id === uid)).length;
  const states = order.map((p) => partState(api.byPart.get(p.id), uid));
  const issues = order.filter((_, i) => states[i] === "issue");
  const anyChecked = states.filter((s) => s !== "none").length;

  /** Next part after `from` (wrapping) that the current user hasn't reviewed. */
  const nextUnchecked = (from?: string) => {
    const start = from ? order.findIndex((p) => p.id === from) + 1 : 0;
    for (let k = 0; k < order.length; k++) {
      const p = order[(start + k) % order.length];
      if (!api.byPart.get(p.id)?.some((r) => r.user_id === uid)) return p.id;
    }
    return null;
  };

  if (!api.available || !configured) {
    return (
      <div className="space-y-2 text-sm">
        <h3 className="text-lg font-bold">Review mode</h3>
        <p className="text-stone-600">Community review needs accounts, which aren&apos;t set up on this copy of ValveLab.</p>
      </div>
    );
  }

  const part = selectedPart ? order.find((p) => p.id === selectedPart) : undefined;

  return (
    <div className="space-y-4 text-sm">
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-lg font-bold">Review mode</h3>
          {api.loading && <span className="text-xs text-stone-500">Loading…</span>}
        </div>
        <ProgressBar total={order.length} states={states} />
        <p className="mt-1 text-xs text-stone-600">
          {anyChecked} of {order.length} parts checked by someone
          {issues.length ? <> · <span className="font-semibold text-red-700">{issues.length} with reported issues</span></> : null}
          {uid ? <> · {mineCount} by you</> : null}
        </p>
        {api.error && <p className="mt-2 rounded-md border border-red-200 bg-red-50 p-2 text-red-800">Couldn&apos;t reach the review service: {api.error}</p>}
      </div>

      {part ? (
        <PartReviewCard
          key={`${part.id}:${api.byPart.get(part.id)?.find((r) => r.user_id === uid)?.updated_at ?? ""}`}
          part={part}
          schematic={schematic}
          reviews={api.byPart.get(part.id) ?? []}
          api={api}
          userId={uid}
          signIn={signIn}
          admin={admin}
          catalog={catalog}
          wiring={wiring}
          onPrev={() => {
            const i = order.findIndex((p) => p.id === part.id);
            onSelectPart(order[(i - 1 + order.length) % order.length].id);
          }}
          onNext={() => onSelectPart(nextUnchecked(part.id) ?? null)}
          onDone={() => onSelectPart(nextUnchecked(part.id))}
          onClose={() => onSelectPart(null)}
        />
      ) : (
        <>
          <div className="rounded-md border border-stone-200 bg-stone-50 p-3 space-y-2">
            <p>
              Check this drawing against your own copy of the original schematic, one part at a time. Tap a part (or start below), compare its
              reference, value, rating and connections, then mark it <strong>Looks right</strong> or <strong>Report an issue</strong>.
            </p>
            {uid ? (
              <button
                onClick={() => onSelectPart(nextUnchecked())}
                disabled={mineCount === order.length}
                className="rounded-md bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {mineCount === 0 ? "Start reviewing" : mineCount === order.length ? "You've checked every part" : "Continue reviewing"}
              </button>
            ) : (
              <button onClick={signIn} className="rounded-md bg-stone-900 px-3 py-1.5 font-semibold text-white hover:bg-stone-700">
                Sign in with Google to review
              </button>
            )}
          </div>

          <Legend />

          {issues.length > 0 && (
            <div>
              <h4 className="mb-1 font-bold">Reported issues</h4>
              <ul className="space-y-1">
                {issues.map((p) => {
                  const rs = (api.byPart.get(p.id) ?? []).filter(isOpenIssue);
                  return (
                    <li key={p.id}>
                      <button onClick={() => onSelectPart(p.id)} className="w-full rounded-md border border-red-200 bg-red-50 p-2 text-left text-red-900 hover:border-red-400">
                        <span className="font-bold">{partName(p)}</span> {displayValue(p, prefs)}
                        {rs.map((r) => (
                          <span key={r.id} className="block text-xs">
                            {ISSUE_FIELDS.find((f) => f.id === r.field)?.label}
                            {r.suggestion ? `: should be ${r.suggestion}` : ""}
                          </span>
                        ))}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {admin && catalog && (
            <AdminVerifyToggle
              key={catalog.revision}
              catalog={catalog}
              approvals={api.signoffs.filter((x) => x.verdict === "approve").length}
              openIssues={issues.length}
            />
          )}
          <SignoffSection key={api.signoffs.find((x) => x.user_id === uid)?.updated_at ?? ""} api={api} userId={uid} signIn={signIn} mineCount={mineCount} total={order.length} />
        </>
      )}
    </div>
  );
}

function ProgressBar({ total, states }: { total: number; states: string[] }) {
  const n = (s: string) => states.filter((x) => x === s).length;
  const seg = (s: "mine" | "others" | "issue") => (total ? (n(s) / total) * 100 : 0);
  return (
    <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-stone-200" role="img" aria-label="Review progress">
      <div style={{ width: `${seg("mine")}%`, background: REVIEW_COLORS.mine }} />
      <div style={{ width: `${seg("others")}%`, background: REVIEW_COLORS.others }} />
      <div style={{ width: `${seg("issue")}%`, background: REVIEW_COLORS.issue }} />
    </div>
  );
}

export function Legend() {
  const items: [string, string][] = [
    [REVIEW_COLORS.mine, "Checked by you"],
    [REVIEW_COLORS.others, "Checked by others"],
    [REVIEW_COLORS.issue, "Issue reported"],
    ["var(--sch-ink)", "Not checked yet"],
  ];
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-600">
      {items.map(([c, l]) => (
        <li key={l} className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full border border-stone-300" style={{ background: c }} />
          {l}
        </li>
      ))}
    </ul>
  );
}

function PartReviewCard({
  part,
  schematic,
  reviews,
  api,
  userId,
  signIn,
  admin,
  catalog,
  wiring,
  onPrev,
  onNext,
  onDone,
  onClose,
}: {
  part: Part;
  schematic: Schematic;
  reviews: PartReview[];
  api: ReviewsApi;
  userId?: string;
  signIn: () => void;
  admin: boolean;
  catalog?: CatalogRef;
  wiring?: boolean;
  onPrev: () => void;
  onNext: () => void;
  onDone: () => void;
  onClose: () => void;
}) {
  const prefs = usePrefs();
  const { netOfPin, nets } = useMemo(() => computeNets(schematic), [schematic]);
  const mine = reviews.find((r) => r.user_id === userId);
  const others = reviews.filter((r) => r.user_id !== userId);
  const [mode, setMode] = useState<"view" | "issue">("view");
  const [field, setField] = useState<IssueField>(mine?.field ?? (wiring ? "layout" : "value"));
  const [suggestion, setSuggestion] = useState(mine?.suggestion ?? "");
  const [comment, setComment] = useState(mine?.comment ?? "");
  const [busy, setBusy] = useState(false);


  /** What each pin connects to, for comparing against the source drawing. */
  const connections = useMemo(() => {
    const netById = new Map(nets.map((n) => [n.id, n]));
    const out: { pin: string; to: string[] }[] = [];
    for (const [ref, nid] of netOfPin) {
      const [pid, pin] = splitRef(ref);
      if (pid !== part.id) continue;
      const n = netById.get(nid);
      if (!n) continue;
      const to =
        n.name === "Ground"
          ? ["Ground"]
          : [...new Set(n.pins.filter((r) => splitRef(r)[0] !== part.id).map((r) => describePin(schematic, r)).filter((d) => d !== "junction"))];
      out.push({ pin, to });
    }
    return out;
  }, [netOfPin, nets, part.id, schematic]);

  const save = async (status: "ok" | "issue") => {
    if (!userId) return;
    setBusy(true);
    const ok = await api.savePartReview(userId, part.id, { status, field, suggestion, comment });
    setBusy(false);
    if (ok) {
      setMode("view");
      if (status === "ok") onDone();
    }
  };

  const remove = async () => {
    if (!userId) return;
    setBusy(true);
    await api.deletePartReview(userId, part.id);
    setBusy(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1">
        <button onClick={onPrev} className="rounded-md border border-stone-300 px-2 py-1 hover:bg-stone-100" title="Previous part">
          ←
        </button>
        <button onClick={onNext} className="rounded-md border border-stone-300 px-2 py-1 hover:bg-stone-100" title="Next part you haven't checked">
          Next unchecked →
        </button>
        <button onClick={onClose} className="ml-auto text-xs text-stone-500 hover:text-stone-800">
          Overview
        </button>
      </div>

      {!userId ? (
        <button onClick={signIn} className="w-full rounded-md bg-stone-900 px-3 py-2 font-semibold text-white hover:bg-stone-700">
          Sign in with Google to review this part
        </button>
      ) : mode === "issue" ? (
        <div className="space-y-2 rounded-md border border-red-200 bg-red-50 p-3 text-red-950">
          <div className="font-bold">Report an issue with {partName(part)}</div>
          <label className="block">
            <span className="text-xs font-semibold">What&apos;s wrong?</span>
            <select value={field} onChange={(e) => setField(e.target.value as IssueField)} className="mt-0.5 w-full rounded border border-stone-300 bg-white px-2 py-1 text-stone-900">
              {ISSUE_FIELDS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold">What should it be? (optional)</span>
            <input
              value={suggestion}
              maxLength={200}
              onChange={(e) => setSuggestion(e.target.value)}
              placeholder={field === "value" ? "e.g. 82K" : field === "rating" ? "e.g. 1W" : field === "connection" ? "e.g. pin 2 goes to C3, not R4" : ""}
              className="mt-0.5 w-full rounded border border-stone-300 bg-white px-2 py-1 text-stone-900"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold">Details (optional): which document and page you checked</span>
            <textarea
              value={comment}
              maxLength={2000}
              rows={3}
              onChange={(e) => setComment(e.target.value)}
              className="mt-0.5 w-full rounded border border-stone-300 bg-white px-2 py-1 text-stone-900"
            />
          </label>
          <div className="flex gap-2">
            <button disabled={busy} onClick={() => save("issue")} className="rounded-md bg-red-700 px-3 py-1.5 font-semibold text-white hover:bg-red-800 disabled:opacity-50">
              Submit issue
            </button>
            <button onClick={() => setMode("view")} className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-stone-800">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {mine && (
            <div className={`rounded-md border p-2 ${mine.status === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900"}`}>
              <div className="font-semibold">
                {mine.status === "ok" ? "✓ You marked this as right" : `You reported: ${ISSUE_FIELDS.find((f) => f.id === mine.field)?.label}`}
              </div>
              {mine.suggestion && <div>Should be: {mine.suggestion}</div>}
              {mine.comment && <div className="text-xs whitespace-pre-wrap">{mine.comment}</div>}
              <ResolutionBadge review={mine} />
              {admin && <ResolveControls review={mine} onResolve={(r, n) => api.resolve(mine.id, r, n)} />}
              <button disabled={busy} onClick={remove} className="mt-1 text-xs underline">
                Withdraw
              </button>
            </div>
          )}
          <div className="flex gap-2">
            <button
              disabled={busy || mine?.status === "ok"}
              onClick={() => save("ok")}
              className="flex-1 rounded-md bg-emerald-700 px-3 py-2 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              ✓ Looks right
            </button>
            <button onClick={() => setMode("issue")} className="flex-1 rounded-md border border-red-300 bg-white px-3 py-2 font-semibold text-red-800 hover:bg-red-50">
              Report an issue
            </button>
          </div>
        </div>
      )}

      <div className="rounded-md border border-stone-200 p-3">
        <div className="text-xs uppercase tracking-wide text-stone-500">{symbolFor(part).name}</div>
        <div className="text-xl font-bold">
          {partName(part)} {part.value && <span className="font-semibold">{displayValue(part, prefs)}</span>}
        </div>
        {part.value && displayValue(part, prefs) !== part.value && <div className="text-xs text-stone-500">Printed as “{part.value}”: check this against the source</div>}
        {part.rating && <div className="text-stone-600">Rating: {part.rating}</div>}
        {part.voltages && Object.keys(part.voltages).length > 0 && (
          <div className="text-stone-600">
            Voltages: {Object.entries(part.voltages).map(([k, v]) => (k === "net" ? v : `${k} ${v}`)).join(", ")}
          </div>
        )}
        {connections.length > 0 && (
          <div className="mt-2">
            <div className="text-xs font-semibold text-stone-500">Connections in this drawing</div>
            <ul className="mt-0.5 space-y-0.5 text-xs">
              {connections.map((c, i) => {
                const d = describePin(schematic, `${part.id}.${c.pin}`);
                const name = d === partName(part) ? (part.kind === "netlabel" ? "Label" : `Lead ${i + 1}`) : d.replace(`${partName(part)} `, "");
                return (
                <li key={c.pin}>
                  <span className="font-semibold">{name}</span> →{" "}
                  {c.to.length ? c.to.join(", ") : <em>nothing</em>}
                </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {admin && catalog && (
        <AdminPartEditor
          key={`${part.id}:${catalog.revision}`}
          catalog={catalog}
          part={catalog.amp.schematic.parts.find((p) => p.id === part.id) ?? part}
          reviews={reviews}
        />
      )}

      <div>
        <h4 className="mb-1 font-bold">Other reviewers</h4>
        {others.length === 0 ? (
          <p className="text-stone-500">No one else has checked this part yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {others.map((r) => (
              <li key={r.id} className="rounded-md border border-stone-200 p-2">
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small remote avatar */}
                  {r.profiles?.avatar_url && <img src={r.profiles.avatar_url} alt="" width={20} height={20} className="h-5 w-5 rounded-full" referrerPolicy="no-referrer" />}
                  <span className="font-semibold">{who(r)}</span>
                  <span className="ml-auto text-xs text-stone-500">{when(r.updated_at)}</span>
                </div>
                {r.status === "ok" ? (
                  <div className="text-emerald-800">✓ Looks right</div>
                ) : (
                  <div className="text-red-800">
                    {ISSUE_FIELDS.find((f) => f.id === r.field)?.label}
                    {r.suggestion ? `: should be ${r.suggestion}` : ""}
                  </div>
                )}
                {r.comment && <div className="mt-0.5 text-xs text-stone-600 whitespace-pre-wrap">{r.comment}</div>}
                <ResolutionBadge review={r} />
                {admin && <ResolveControls review={r} onResolve={(res, n) => api.resolve(r.id, res, n)} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function SignoffSection({
  api,
  userId,
  signIn,
  mineCount,
  total,
}: {
  api: ReviewsApi;
  userId?: string;
  signIn: () => void;
  mineCount: number;
  total: number;
}) {
  const mine = api.signoffs.find((s) => s.user_id === userId);
  const [verdict, setVerdict] = useState<"approve" | "changes">(mine?.verdict ?? "approve");
  const [comment, setComment] = useState(mine?.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  const approvals = api.signoffs.filter((s) => s.verdict === "approve").length;
  const changes = api.signoffs.length - approvals;

  return (
    <div className="space-y-2 border-t border-stone-200 pt-3">
      <h4 className="font-bold">Overall sign-off</h4>
      <p className="text-xs text-stone-600">
        {approvals} approval{approvals === 1 ? "" : "s"}
        {changes ? `, ${changes} asking for changes` : ""}. Once reviewers agree the drawing matches the originals, a maintainer marks the entry verified.
      </p>
      {userId ? (
        mine && !editing ? (
          <div className={`rounded-md border p-2 ${mine.verdict === "approve" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
            <div className="font-semibold">{mine.verdict === "approve" ? "✓ You approved this entry" : "You asked for changes"}</div>
            {mine.comment && <div className="text-xs whitespace-pre-wrap">{mine.comment}</div>}
            <div className="mt-1 flex gap-3 text-xs">
              <button className="underline" onClick={() => setEditing(true)}>
                Change
              </button>
              <button className="underline" disabled={busy} onClick={async () => (setBusy(true), await api.deleteSignoff(userId), setBusy(false))}>
                Withdraw
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2 rounded-md border border-stone-200 p-3">
            {mineCount < total && (
              <p className="text-xs text-amber-800">You&apos;ve checked {mineCount} of {total} parts. Check them all before approving.</p>
            )}
            <div className="flex flex-col gap-1">
              <label className="flex items-center gap-2">
                <input type="radio" checked={verdict === "approve"} onChange={() => setVerdict("approve")} />
                Matches the original documents
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" checked={verdict === "changes"} onChange={() => setVerdict("changes")} />
                Needs changes
              </label>
            </div>
            <textarea
              value={comment}
              maxLength={2000}
              rows={2}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Which documents did you compare against? (optional)"
              className="w-full rounded border border-stone-300 bg-white px-2 py-1"
            />
            <div className="flex gap-2">
              <button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  if (await api.saveSignoff(userId, verdict, comment)) setEditing(false);
                  setBusy(false);
                }}
                className="rounded-md bg-stone-900 px-3 py-1.5 font-semibold text-white hover:bg-stone-700 disabled:opacity-50"
              >
                Submit sign-off
              </button>
              {editing && (
                <button onClick={() => setEditing(false)} className="rounded-md border border-stone-300 px-3 py-1.5">
                  Cancel
                </button>
              )}
            </div>
          </div>
        )
      ) : (
        <button onClick={signIn} className="text-amber-700 underline">
          Sign in to sign off
        </button>
      )}
      {api.signoffs.filter((s) => s.user_id !== userId).length > 0 && (
        <ul className="space-y-1">
          {api.signoffs
            .filter((s) => s.user_id !== userId)
            .map((s) => (
              <li key={s.id} className="text-xs">
                <span className="font-semibold">{who(s)}</span>{" "}
                {s.verdict === "approve" ? <span className="text-emerald-800">approved</span> : <span className="text-amber-800">asked for changes</span>} ·{" "}
                {when(s.updated_at)}
                {s.comment && <span className="block text-stone-600">{s.comment}</span>}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
