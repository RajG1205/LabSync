import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "./client";

// Attach the Supabase Auth access token to TanStack server-function requests.
export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(
  async ({ next }) => {
    let token: string | undefined;
    try {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token;
    } catch {
      // Public server functions can still run; protected handlers reject missing tokens.
    }
    return next({ headers: token ? { Authorization: `Bearer ${token}` } : {} });
  },
);
