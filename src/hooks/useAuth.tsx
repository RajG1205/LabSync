import { useContext } from "react";
import { AuthContext, type AuthState } from "./auth-context";

export type { AuthState } from "./auth-context";

/** Reads the shared auth state. Must be used beneath <AuthProvider> (mounted in the root route). */
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
