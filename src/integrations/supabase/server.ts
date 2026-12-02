import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

/**
 * Server-only Supabase client for explicitly allow-listed public catalogue
 * projections and aggregate availability slots.
 *
 * This client deliberately requires the service-role key because the
 * migrations deny anon/authenticated access to the underlying tables and
 * get_busy_slots RPC. Never import this module from browser code and never
 * expose the service-role key through a VITE_ variable.
 */
export function getServerSupabaseClient() {
  const url = process.env["SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Server catalogue is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server.",
    );
  }

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
