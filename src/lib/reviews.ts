"use client";

import { useCallback, useEffect, useState } from "react";
import type { Part, Schematic } from "@/lib/schematic/types";
import { getSupabase } from "@/lib/supabase/client";

/** What a reviewer says is wrong with a part. */
export type IssueField = "value" | "rating" | "connection" | "missing" | "layout" | "other";

export const ISSUE_FIELDS: { id: IssueField; label: string }[] = [
  { id: "value", label: "Wrong value" },
  { id: "rating", label: "Wrong rating (watts / volts)" },
  { id: "connection", label: "Connected wrong" },
  { id: "missing", label: "Shouldn't be here / something missing nearby" },
  { id: "layout", label: "Wrong in the wiring diagram (placement or wires)" },
  { id: "other", label: "Something else" },
];

export interface Reviewer {
  display_name: string | null;
  avatar_url: string | null;
}

export interface PartReview {
  id: string;
  amp_slug: string;
  part_id: string;
  user_id: string;
  status: "ok" | "issue";
  field: IssueField | null;
  suggestion: string | null;
  comment: string | null;
  updated_at: string;
  profiles: Reviewer | null;
  /** Set by a maintainer: the entry was corrected, or the drawing was right after all */
  resolution: "fixed" | "declined" | null;
  resolution_note: string | null;
  resolved_at: string | null;
}

/** An issue nobody has dealt with yet. */
export const isOpenIssue = (r: PartReview) => r.status === "issue" && !r.resolution;

export interface Signoff {
  id: string;
  amp_slug: string;
  user_id: string;
  verdict: "approve" | "changes";
  comment: string | null;
  updated_at: string;
  profiles: Reviewer | null;
}

/** Parts worth reviewing: everything a builder buys or wires, plus the voltage labels. */
export function reviewableParts(s: Schematic): Part[] {
  return s.parts.filter((p) => p.kind !== "junction" && p.kind !== "ground");
}

/** Review state of one part from everyone's reviews. */
export type PartReviewState = "issue" | "mine" | "others" | "none";

export function partState(reviews: PartReview[] | undefined, userId: string | undefined): PartReviewState {
  if (!reviews?.length) return "none";
  if (reviews.some(isOpenIssue)) return "issue";
  if (userId && reviews.some((r) => r.user_id === userId)) return "mine";
  return "others";
}

export const REVIEW_COLORS: Record<Exclude<PartReviewState, "none">, string> = {
  issue: "#dc2626",
  mine: "#16a34a",
  others: "#0d9488",
};

const PART_REVIEW_COLS =
  "id, amp_slug, part_id, user_id, status, field, suggestion, comment, updated_at, resolution, resolution_note, resolved_at, profiles!part_reviews_user_id_fkey(display_name, avatar_url)";
const SIGNOFF_COLS = "id, amp_slug, user_id, verdict, comment, updated_at, profiles(display_name, avatar_url)";

/**
 * Loads and edits the community reviews of one catalog amp.
 * Reading works signed out; writing needs a signed-in user (RLS enforces own-rows-only).
 */
export function useReviews(ampSlug: string, enabled: boolean) {
  const [byPart, setByPart] = useState<Map<string, PartReview[]>>(new Map());
  const [signoffs, setSignoffs] = useState<Signoff[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const available = !!getSupabase();

  const load = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    const [pr, so] = await Promise.all([
      supabase.from("part_reviews").select(PART_REVIEW_COLS).eq("amp_slug", ampSlug).order("updated_at", { ascending: false }),
      supabase.from("amp_signoffs").select(SIGNOFF_COLS).eq("amp_slug", ampSlug).order("updated_at", { ascending: false }),
    ]);
    setLoaded(true);
    if (pr.error || so.error) {
      setError((pr.error ?? so.error)!.message);
      return;
    }
    setError(null);
    const m = new Map<string, PartReview[]>();
    for (const r of pr.data as unknown as PartReview[]) m.set(r.part_id, [...(m.get(r.part_id) ?? []), r]);
    setByPart(m);
    setSignoffs(so.data as unknown as Signoff[]);
  }, [ampSlug]);

  useEffect(() => {
    // Fetch once review mode is first opened; cheap enough to keep afterwards.
    if (!enabled || loaded) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after its fetch resolves
    load().catch((e) => !cancelled && setError(String(e)));
    return () => {
      cancelled = true;
    };
  }, [enabled, loaded, load]);
  const loading = enabled && available && !loaded;

  const run = useCallback(
    async (op: () => PromiseLike<{ error: { message: string } | null }>) => {
      const { error } = await op();
      if (error) {
        setError(error.message);
        return false;
      }
      await load();
      return true;
    },
    [load],
  );

  const savePartReview = useCallback(
    (userId: string, partId: string, r: { status: "ok" | "issue"; field?: IssueField | null; suggestion?: string; comment?: string }) =>
      run(() =>
        getSupabase()!
          .from("part_reviews")
          .upsert(
            {
              amp_slug: ampSlug,
              part_id: partId,
              user_id: userId,
              status: r.status,
              field: r.status === "issue" ? (r.field ?? "other") : null,
              suggestion: r.status === "issue" ? r.suggestion?.trim() || null : null,
              comment: r.comment?.trim() || null,
            },
            { onConflict: "amp_slug,part_id,user_id" },
          ),
      ),
    [ampSlug, run],
  );

  const deletePartReview = useCallback(
    (userId: string, partId: string) =>
      run(() => getSupabase()!.from("part_reviews").delete().eq("amp_slug", ampSlug).eq("part_id", partId).eq("user_id", userId)),
    [ampSlug, run],
  );

  const saveSignoff = useCallback(
    (userId: string, verdict: "approve" | "changes", comment: string) =>
      run(() =>
        getSupabase()!
          .from("amp_signoffs")
          .upsert({ amp_slug: ampSlug, user_id: userId, verdict, comment: comment.trim() || null }, { onConflict: "amp_slug,user_id" }),
      ),
    [ampSlug, run],
  );

  const deleteSignoff = useCallback(
    (userId: string) => run(() => getSupabase()!.from("amp_signoffs").delete().eq("amp_slug", ampSlug).eq("user_id", userId)),
    [ampSlug, run],
  );

  const resolve = useCallback(
    (reviewId: string, resolution: "fixed" | "declined" | null, note?: string) =>
      run(() => getSupabase()!.rpc("resolve_part_review", { p_id: reviewId, p_resolution: resolution, p_note: note ?? null })),
    [run],
  );

  return { available, loading, loaded, error, byPart, signoffs, reload: load, savePartReview, deletePartReview, saveSignoff, deleteSignoff, resolve };
}

export type ReviewsApi = ReturnType<typeof useReviews>;

/** Whether the signed-in user is a maintainer (profiles.is_admin). */
export function useIsAdmin(userId: string | undefined): boolean {
  const [admin, setAdmin] = useState<{ user: string; is: boolean } | null>(null);
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase || !userId) return;
    let cancelled = false;
    supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => !cancelled && setAdmin({ user: userId, is: !!data?.is_admin }));
    return () => {
      cancelled = true;
    };
  }, [userId]);
  return !!userId && admin?.user === userId && admin.is;
}

/** Every reported issue across the catalog, newest first (maintainer inbox). */
export async function fetchAllIssues(): Promise<{ data: PartReview[]; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { data: [], error: "Accounts aren't configured" };
  const { data, error } = await supabase
    .from("part_reviews")
    .select(PART_REVIEW_COLS)
    .eq("status", "issue")
    .order("updated_at", { ascending: false })
    .limit(1000);
  return { data: (data ?? []) as unknown as PartReview[], error: error?.message ?? null };
}

export async function fetchAllSignoffs(): Promise<Signoff[]> {
  const { data } = (await getSupabase()?.from("amp_signoffs").select(SIGNOFF_COLS).limit(5000)) ?? { data: [] };
  return (data ?? []) as unknown as Signoff[];
}

export async function resolveIssue(reviewId: string, resolution: "fixed" | "declined" | null, note?: string): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return "Accounts aren't configured";
  const { error } = await supabase.rpc("resolve_part_review", { p_id: reviewId, p_resolution: resolution, p_note: note ?? null });
  return error?.message ?? null;
}
