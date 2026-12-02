import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { SupabaseSession } from "./auth-context";
import { supabase } from "@/integrations/supabase/client";
import { AuthContext, type AuthState } from "./auth-context";

/**
 * Owns the single Supabase Auth subscription for the whole app. Every
 * `useAuth()` consumer reads from this context instead of creating its own
 * onAuthStateChange listener + getSession() call.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<SupabaseSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    try {
      const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
        if (!active) return;
        setSession(next);
        setLoading(false);
      });
      unsubscribe = () => sub.subscription.unsubscribe();

      supabase.auth
        .getSession()
        .then(({ data }) => {
          if (!active) return;
          setSession(data.session ?? null);
          setLoading(false);
        })
        .catch(() => {
          if (!active) return;
          setSession(null);
          setLoading(false);
        });
    } catch {
      // Backend not configured / unavailable: render signed-out instead of crashing the app shell.
      setUnavailable(true);
      setSession(null);
      setLoading(false);
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } finally {
      setSession(null);
      // Drop cached per-user data so the next user never sees it.
      queryClient.removeQueries({ queryKey: ["user-roles"] });
      for (const key of ["my-bookings", "all-bookings", "maintenance-windows"]) {
        queryClient.removeQueries({ queryKey: [key] });
      }
    }
  }, [queryClient]);

  const value = useMemo<AuthState>(
    () => ({ session, user: session?.user ?? null, loading, unavailable, signOut }),
    [session, loading, unavailable, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
