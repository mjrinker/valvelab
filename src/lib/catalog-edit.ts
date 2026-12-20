"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import type { AmpEntry } from "@/data/types";
import type { Layout } from "@/lib/layout/types";
import { getSupabase } from "@/lib/supabase/client";
import { refreshCatalogEntry } from "@/app/actions/catalog";

/** A live catalog entry as served, with the revision an edit must be based on. */
export interface CatalogRef {
  amp: AmpEntry;
  /** 0 = bundled fallback copy: not editable */
  revision: number;
}

/**
 * Maintainer edits to a live catalog entry. Saves go to the database through
 * admin-only functions (which reject edits based on an outdated revision), then
 * the cached pages are refreshed and the current page re-renders with the new data.
 */
export function useCatalogEdit(ref: CatalogRef | undefined) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editable = !!ref && ref.revision > 0 && !!getSupabase();

  const finish = useCallback(
    async (err: { message: string } | null) => {
      if (err) {
        setError(err.message);
        setBusy(false);
        return false;
      }
      const r = await refreshCatalogEntry(ref!.amp.slug);
      if (!r.ok) setError(r.error ?? "Saved, but the page couldn't be refreshed");
      else setError(null);
      router.refresh();
      setBusy(false);
      return true;
    },
    [ref, router],
  );

  /** Save a whole edited entry. */
  const save = useCallback(
    async (entry: AmpEntry, summary: string) => {
      if (!ref) return false;
      setBusy(true);
      const { error } = await getSupabase()!.rpc("admin_save_amp", {
        p_slug: ref.amp.slug,
        p_entry: entry,
        p_base_revision: ref.revision,
        p_summary: summary,
      });
      return finish(error);
    },
    [ref, finish],
  );

  /** Change some fields of one part (sends only the changes). A null removes the field. */
  const updatePart = useCallback(
    async (partId: string, set: Record<string, string | null>, summary: string) => {
      if (!ref) return false;
      setBusy(true);
      const { error } = await getSupabase()!.rpc("admin_update_part", {
        p_slug: ref.amp.slug,
        p_part_id: partId,
        p_set: set,
        p_base_revision: ref.revision,
        p_summary: summary,
      });
      return finish(error);
    },
    [ref, finish],
  );

  /** Replace the wiring layout (sends only the layout). */
  const saveLayout = useCallback(
    async (layout: Layout, summary: string) => {
      if (!ref) return false;
      setBusy(true);
      const { error } = await getSupabase()!.rpc("admin_save_layout", {
        p_slug: ref.amp.slug,
        p_layout: layout,
        p_base_revision: ref.revision,
        p_summary: summary,
      });
      return finish(error);
    },
    [ref, finish],
  );

    /** Mark the entry verified or back to needs review (sends only the flag, not the entry). */
  const setVerified = useCallback(
    async (verified: boolean) => {
      if (!ref) return false;
      setBusy(true);
      const { error } = await getSupabase()!.rpc("admin_set_verification", {
        p_slug: ref.amp.slug,
        p_verified: verified,
        p_base_revision: ref.revision,
      });
      return finish(error);
    },
    [ref, finish],
  );

  /** Apply a reviewer's suggested value/rating to the part and mark the report fixed. */
  const applySuggestion = useCallback(
    async (reviewId: string, note?: string) => {
      if (!ref) return false;
      setBusy(true);
      const { error } = await getSupabase()!.rpc("apply_part_suggestion", { p_review_id: reviewId, p_note: note ?? null });
      return finish(error);
    },
    [ref, finish],
  );

  return { editable, busy, error, save, saveLayout, updatePart, setVerified, applySuggestion };
}
