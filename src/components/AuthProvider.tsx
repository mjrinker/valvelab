"use client";

import { useSyncPrefs } from "@/lib/prefs";
import { isNetworkError } from "@/lib/offline/net";
import { forgetPresets, syncPresets, waitingPresets } from "@/lib/sim/saved";
import { clearCopies, storeFor, syncPending } from "@/lib/offline/store";
import { listCopies } from "@/lib/offline/copies";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/config";
import { localDesignStore, migrateLocalDesigns, type DesignStore } from "@/lib/designs";

interface AuthState {
  /** Supabase env vars are present; sign-in is possible */
  configured: boolean;
  /** Still determining whether someone is signed in */
  loading: boolean;
  user: User | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Number of browser-saved designs moved to the account on the last sign-in */
  migrated: number;
}

/**
 * Who was last signed in here. Checking a sign-in needs the network, so without it
 * this says whose offline copies to show. It grants nothing: the account itself
 * still needs the real sign-in.
 */
const LAST_USER = "valvelab.user.v1";
function remember(u: User | null) {
  if (!u) return localStorage.removeItem(LAST_USER);
  const { full_name, avatar_url } = u.user_metadata ?? {};
  localStorage.setItem(LAST_USER, JSON.stringify({ id: u.id, email: u.email, user_metadata: { full_name, avatar_url } }));
}
function remembered(): User | null {
  try {
    return JSON.parse(localStorage.getItem(LAST_USER) ?? "null");
  } catch {
    return null;
  }
}

const AuthContext = createContext<AuthState>({
  configured: false,
  loading: false,
  user: null,
  signIn: async () => {},
  signOut: async () => {},
  migrated: 0,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [migrated, setMigrated] = useState(0);
  useSyncPrefs(user?.id);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let active = true;
    const settle = (u: User | null) => {
      if (!active) return;
      settled = true;
      setUser(u);
      setLoading(false);
    };
    let settled = false;
    // Offline, the check below can take a long time to give up.
    const giveUp = setTimeout(() => !settled && remembered() && settle(remembered()), navigator.onLine ? 5000 : 0);
    supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (!data.user && isNetworkError(error)) return settle(remembered());
        remember(data.user ?? null);
        settle(data.user ?? null);
      })
      .catch((e) => {
        console.error(e);
        settle(isNetworkError(e) ? remembered() : null);
      });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      // No session yet can also mean it couldn't be renewed offline: getUser() above settles that.
      if (session?.user || event === "SIGNED_OUT") {
        remember(session?.user ?? null);
        settle(session?.user ?? null);
      }
      if (event === "SIGNED_IN" && session?.user) {
        // Defer: Supabase calls must not run inside this callback.
        setTimeout(() => {
          migrateLocalDesigns()
            .then((n) => n && setMigrated(n))
            .catch((e) => console.error("Could not move browser designs to account", e));
        }, 0);
      }
    });
    return () => {
      active = false;
      clearTimeout(giveUp);
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    const next = window.location.pathname + window.location.search;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
  }, []);

  const signOut = useCallback(async () => {
    if (user) {
      if (!navigator.onLine) return window.alert("You’re offline. Connect to the internet to sign out.");
      await Promise.all([syncPending(user.id).catch(console.error), syncPresets(user.id)]);
      const waiting = (await listCopies(user.id).catch(() => [])).filter((c) => c.dirty);
      const names = [...waiting.map((c) => c.design.name), ...waitingPresets()];
      if (names.length && !window.confirm(`These have changes that haven’t reached your account: ${names.join(", ")}. Sign out and lose those changes?`)) return;
    }
    const { error } = (await getSupabase()?.auth.signOut()) ?? {};
    if (error && isNetworkError(error)) return window.alert("Couldn’t sign out. Check your connection and try again.");
    // Whoever uses this device next shouldn't find them.
    if (user) await clearCopies(user.id, true).catch(console.error);
    forgetPresets();
    remember(null);
    setUser(null);
  }, [user]);

  return (
    <AuthContext.Provider value={{ configured: supabaseConfigured, loading, user, signIn, signOut, migrated }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

/** The design store to use right now: the account when signed in, otherwise this browser. */
export function useDesignStore(): { ready: boolean; store: DesignStore } {
  const { loading, user } = useAuth();
  return { ready: !loading, store: user ? storeFor(user.id) : localDesignStore };
}
