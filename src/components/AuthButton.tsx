"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { useIsAdmin } from "@/lib/reviews";

export default function AuthButton() {
  const { configured, loading, user, signIn, signOut } = useAuth();
  const admin = useIsAdmin(user?.id);
  if (!configured) return null;
  if (loading) return <span className="ml-auto h-8 w-24 rounded-md bg-stone-800 animate-pulse" />;
  if (!user)
    return (
      <button onClick={signIn} className="ml-auto flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-sm font-semibold text-stone-900 hover:bg-stone-200">
        <GoogleMark /> Sign in with Google
      </button>
    );
  const name = (user.user_metadata?.full_name as string | undefined) ?? user.email ?? "Account";
  const avatar = user.user_metadata?.avatar_url as string | undefined;
  return (
    <div className="ml-auto flex items-center gap-2 text-sm">
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- tiny external avatar; next/image would need remote config
        <img src={avatar} alt="" className="h-7 w-7 rounded-full" referrerPolicy="no-referrer" />
      ) : null}
      <span className="hidden sm:inline text-stone-300 max-w-40 truncate">{name}</span>
      {admin && (
        <Link href="/admin/reviews" className="rounded-md bg-amber-500 px-2.5 py-1 font-semibold text-stone-900 hover:bg-amber-400">
          Reviews inbox
        </Link>
      )}
      <button onClick={signOut} className="rounded-md border border-stone-600 px-2.5 py-1 text-stone-200 hover:bg-stone-800">
        Sign out
      </button>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
