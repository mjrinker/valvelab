/**
 * Supabase connection settings. Both values are safe to expose to the browser:
 * access to data is enforced by Row Level Security in the database.
 *
 * The key may arrive under either name: the Supabase dashboard calls it the
 * "publishable key", while the Vercel Marketplace integration may set it as
 * NEXT_PUBLIC_SUPABASE_ANON_KEY. (Each must be referenced literally so Next.js
 * can inline it at build time.)
 */
/**
 * Use only the origin (https://<ref>.supabase.co). Dashboard pages also show
 * longer URLs such as .../rest/v1/, which would send sign-in to the wrong
 * endpoint ("No API key found in request").
 */
function toOrigin(raw: string | undefined): string {
  const v = raw?.trim();
  if (!v) return "";
  try {
    return new URL(v).origin;
  } catch {
    return v.replace(/\/+$/, "");
  }
}

export const SUPABASE_URL = toOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_KEY = (
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ""
).trim();

/** False in local dev without env vars: the app then works fully offline (browser storage only). */
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);
