/**
 * Supabase connection settings. Both values are safe to expose to the browser:
 * access to data is enforced by Row Level Security in the database.
 *
 * The key may arrive under either name: the Supabase dashboard calls it the
 * "publishable key", while the Vercel Marketplace integration may set it as
 * NEXT_PUBLIC_SUPABASE_ANON_KEY. (Each must be referenced literally so Next.js
 * can inline it at build time.)
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** False in local dev without env vars: the app then works fully offline (browser storage only). */
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);
