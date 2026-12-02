import { createContext } from "react";

export type SupabaseUser = {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
};
export type SupabaseSession = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  user: SupabaseUser;
};
export type AuthState = {
  session: SupabaseSession | null;
  user: SupabaseUser | null;
  loading: boolean;
  unavailable: boolean;
  signOut: () => Promise<void>;
};
export const AuthContext = createContext<AuthState | null>(null);
