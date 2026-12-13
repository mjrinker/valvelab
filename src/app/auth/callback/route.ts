import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";

/**
 * Google redirects here (via Supabase) after sign-in with a one-time code.
 * We exchange it for a session, which is stored in cookies, then send the
 * user back to where they started.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  // Only allow same-site relative paths, so this can't be used as an open redirect.
  const nextParam = searchParams.get("next") ?? "/designs";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/designs";

  if (code && supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  return NextResponse.redirect(new URL("/designs?auth_error=1", origin));
}
