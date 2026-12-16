"use client";

import { useSyncPrefs } from "@/lib/prefs";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/config";
import { accountDesignStore, localDesignStore, migrateLocalDesigns, type DesignStore } from "@/lib/designs";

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
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data.user ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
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
    await getSupabase()?.auth.signOut();
    setUser(null);
  }, []);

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
  return { ready: !loading, store: user ? accountDesignStore : localDesignStore };
}
