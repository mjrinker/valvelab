"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { ResolutionBadge, ResolveControls } from "./ReviewResolution";
import { getAmpSummary } from "@/data/catalog-client";
import { getSupabase } from "@/lib/supabase/client";
import { refreshCatalogEntry } from "@/app/actions/catalog";
import { ISSUE_FIELDS, fetchAllIssues, fetchAllSignoffs, isOpenIssue, resolveIssue, useIsAdmin, type PartReview, type Signoff } from "@/lib/reviews";

type Filter = "open" | "resolved" | "all";

const fieldLabel = (r: PartReview) => ISSUE_FIELDS.find((f) => f.id === r.field)?.label ?? "Issue";

/** Plain-text list of an amp's open issues, to paste into a fix request (e.g. to Claude) or a commit message. */
function fixList(slug: string, issues: PartReview[]) {
  const amp = getAmpSummary(slug);
  const lines = issues.map(
    (r) =>
      `- ${r.part_id}: ${fieldLabel(r).toLowerCase()}${r.suggestion ? `; reporter says it should be ${r.suggestion}` : ""}${r.comment ? `. Notes: "${r.comment.replace(/\s+/g, " ")}"` : ""}`,
  );
  return [
    `Reported issues in ValveLab catalog entry ${slug}${amp ? ` (${amp.maker} ${amp.name})` : ""}, file src/data/amps/<maker>/*.amp.ts:`,
    ...lines,
    "",
    "Check each one against the original source documents listed in the entry before changing anything. Fix the ones that are right, run `npm run validate -- " +
      slug +
      "`, and note which were wrong so they can be declined.",
  ].join("\n");
}

export default function AdminReviews() {
  const { configured, loading, user, signIn } = useAuth();
  const admin = useIsAdmin(user?.id);
  const [issues, setIssues] = useState<PartReview[] | null>(null);
  const [signoffs, setSignoffs] = useState<Signoff[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");
  const [copied, setCopied] = useState<string | null>(null);

  const [liveAmps, setLiveAmps] = useState<{ slug: string; name: string; verification: string; revision: number; committed_revision: number }[]>([]);
  const pending = liveAmps.filter((a) => a.revision > a.committed_revision);
  const [conflicts, setConflicts] = useState<{ id: number; amp_slug: string; revision: number; base_revision: number | null; live_revision: number; created_at: string }[]>([]);

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const [res, so, amps, conf] = await Promise.all([
      fetchAllIssues(),
      fetchAllSignoffs(),
      supabase?.from("amps").select("slug, name, verification, revision, committed_revision"),
      supabase?.from("amp_import_conflicts").select("id, amp_slug, revision, base_revision, live_revision, created_at").is("resolved_at", null),
    ]);
    setIssues(res.data);
    setError(res.error ?? amps?.error?.message ?? conf?.error?.message ?? null);
    setSignoffs(so);
    setLiveAmps(amps?.data ?? []);
    setConflicts(conf?.data ?? []);
  }, []);

  useEffect(() => {
    if (!admin) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after its fetch resolves
    load();
  }, [admin, load]);

  const groups = useMemo(() => {
    const shown = (issues ?? []).filter((r) => (filter === "all" ? true : filter === "open" ? isOpenIssue(r) : !!r.resolution));
    const m = new Map<string, PartReview[]>();
    for (const r of shown) m.set(r.amp_slug, [...(m.get(r.amp_slug) ?? []), r]);
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [issues, filter]);

  /** Entries with approvals and no open issues: candidates for "verified". */
  const ready = useMemo(() => {
    const open = new Set((issues ?? []).filter(isOpenIssue).map((r) => r.amp_slug));
    const by = new Map<string, Signoff[]>();
    for (const s of signoffs) by.set(s.amp_slug, [...(by.get(s.amp_slug) ?? []), s]);
    return [...by.entries()]
      .map(([slug, ss]) => ({ slug, approvals: ss.filter((s) => s.verdict === "approve").length, changes: ss.filter((s) => s.verdict === "changes").length }))
      .filter((x) => x.approvals > 0 && x.changes === 0 && !open.has(x.slug) && (liveAmps.find((a) => a.slug === x.slug)?.verification ?? getAmpSummary(x.slug)?.verification) !== "verified")
      .sort((a, b) => b.approvals - a.approvals);
  }, [issues, signoffs, liveAmps]);

  if (!configured) return <p className="text-stone-600">Accounts aren&apos;t configured on this copy of ValveLab.</p>;
  if (loading) return <p className="text-stone-500">Loading…</p>;
  if (!user)
    return (
      <button onClick={signIn} className="rounded-md bg-stone-900 px-3 py-2 font-semibold text-white">
        Sign in
      </button>
    );
  if (!admin) return <p className="text-stone-600">The reviews inbox is for maintainers.</p>;

  const openCount = (issues ?? []).filter(isOpenIssue).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Reviews inbox</h1>
        <p className="mt-1 max-w-3xl text-stone-600">
          Issues reported by reviewers across the catalog. Open one (it jumps to the part in review mode) and check the original document. If the
          reporter is right, <strong>Apply</strong> their suggested value or rating, or <strong>Edit this part</strong> yourself (wiring changes:
          open it in the editor and <strong>Save to catalog</strong>). Either marks it fixed. If the drawing was right, <strong>Decline</strong> it
          with a note. Reporters see your answer on the part.
        </p>
      </div>

      {error && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-red-800">{error}</p>}

      {conflicts.length > 0 && (
        <section className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-950">
          <h2 className="font-bold">Incoming updates that clash with edits made here</h2>
          <p className="text-sm">
            A migration (usually a transcription agent revising an entry) was written against an older revision than the live one, so it wasn&apos;t
            applied. Take it to replace the live entry (your edits since are lost), or dismiss it and keep the live entry.
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {conflicts.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-2">
                <Link href={`/amps/${c.amp_slug}`} className="font-semibold underline">
                  {c.amp_slug}
                </Link>
                <span>
                  incoming r{c.revision} (based on r{c.base_revision ?? "?"}), live r{c.live_revision}
                </span>
                {(["take", "dismiss"] as const).map((act) => (
                  <button
                    key={act}
                    onClick={async () => {
                      const { error } = await getSupabase()!.rpc("resolve_import_conflict", { p_id: c.id, p_take: act === "take" });
                      if (error) setError(error.message);
                      else if (act === "take") await refreshCatalogEntry(c.amp_slug);
                      await load();
                    }}
                    className="rounded border border-red-300 bg-white px-2 py-0.5 text-xs font-semibold hover:bg-red-100"
                  >
                    {act === "take" ? "Take incoming" : "Dismiss"}
                  </button>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}

      {pending.length > 0 && (
        <section className="rounded-lg border border-sky-200 bg-sky-50 p-4 text-sky-950">
          <h2 className="font-bold">Edits not yet in the repo</h2>
          <p className="text-sm">
            These entries were changed here since their last migration. They&apos;re live already; to record them in the repo (so a fresh database
            rebuilds the same way and transcribers start from the live version), run <code>npm run catalog:pull</code> and commit, or ask Claude to.
          </p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {pending.map((a) => (
              <li key={a.slug}>
                <Link href={`/amps/${a.slug}`} className="font-semibold underline">
                  {a.name}
                </Link>{" "}
                r{a.committed_revision} → r{a.revision}
              </li>
            ))}
          </ul>
        </section>
      )}

      {ready.length > 0 && (
        <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
          <h2 className="font-bold">Ready to verify</h2>
          <p className="text-sm">
            Approved with no open issues. Open one and use <strong>Mark verified</strong> (maintainer tools in review mode).
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {ready.map((x) => (
              <li key={x.slug}>
                <Link href={`/amps/${x.slug}#review`} className="font-semibold underline">
                  {getAmpSummary(x.slug)?.name ?? x.slug}
                </Link>{" "}
                · {x.approvals} approval{x.approvals === 1 ? "" : "s"}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex items-center gap-2 text-sm">
        {(
          [
            ["open", `Open (${openCount})`],
            ["resolved", "Resolved"],
            ["all", "All"],
          ] as const
        ).map(([f, label]) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3 py-1 font-semibold ${filter === f ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white"}`}
          >
            {label}
          </button>
        ))}
        <button onClick={load} className="ml-auto text-stone-600 underline">
          Refresh
        </button>
      </div>

      {issues === null ? (
        <p className="text-stone-500">Loading…</p>
      ) : groups.length === 0 ? (
        <p className="text-stone-500">{filter === "open" ? "No open issues. 🎉" : "Nothing here yet."}</p>
      ) : (
        groups.map(([slug, rs]) => {
          const amp = getAmpSummary(slug);
          const open = rs.filter(isOpenIssue);
          return (
            <section key={slug} className="rounded-lg border border-stone-200 bg-white p-4">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="text-lg font-bold">
                  <Link href={`/amps/${slug}#review`} className="hover:underline">
                    {amp ? `${amp.maker} ${amp.name}` : slug}
                  </Link>
                </h2>
                <span className="text-xs text-stone-500">{slug}</span>
                {open.length > 0 && (
                  <button
                    onClick={async () => {
                      await navigator.clipboard.writeText(fixList(slug, open));
                      setCopied(slug);
                      setTimeout(() => setCopied(null), 2000);
                    }}
                    className="ml-auto rounded-md border border-stone-300 px-2 py-1 text-xs font-semibold hover:bg-stone-100"
                    title="Copy the open issues as a fix list you can paste into a request to Claude or a commit message"
                  >
                    {copied === slug ? "Copied" : "Copy fix list"}
                  </button>
                )}
              </div>
              <ul className="mt-3 grid gap-3 md:grid-cols-2">
                {rs.map((r) => (
                  <li key={r.id} className="rounded-md border border-stone-200 p-3 text-sm">
                    <div className="flex items-baseline gap-2">
                      <Link href={`/amps/${slug}#review=${encodeURIComponent(r.part_id)}`} className="text-base font-bold hover:underline">
                        {r.part_id}
                      </Link>
                      <span className="text-red-800">{fieldLabel(r)}</span>
                      <span className="ml-auto text-xs text-stone-500">{new Date(r.updated_at).toLocaleDateString()}</span>
                    </div>
                    {r.suggestion && <div>Should be: <strong>{r.suggestion}</strong></div>}
                    {r.comment && <div className="mt-0.5 whitespace-pre-wrap text-stone-600">{r.comment}</div>}
                    <div className="mt-1 text-xs text-stone-500">Reported by {r.profiles?.display_name || "a reviewer"}</div>
                    <ResolutionBadge review={r} />
                    <ResolveControls
                      review={r}
                      onResolve={async (res, note) => {
                        const err = await resolveIssue(r.id, res, note);
                        if (err) setError(err);
                        await load();
                      }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
