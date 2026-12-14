"use server";

import { updateTag } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";

/**
 * After a maintainer edits a catalog entry (the edit itself goes straight to the
 * database through an admin-only function), drop the cached copies so the change
 * shows up for everyone. Only maintainers may call this.
 */
export async function refreshCatalogEntry(slug: string): Promise<{ ok: boolean; error?: string }> {
  if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(slug)) return { ok: false, error: "Bad slug" };
  if (!supabaseConfigured) return { ok: false, error: "Accounts aren't configured" };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("is_admin");
  if (error || data !== true) return { ok: false, error: "Only maintainers can refresh the catalog" };
  updateTag("catalog");
  updateTag(`amp:${slug}`);
  return { ok: true };
}
