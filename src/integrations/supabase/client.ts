import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { getMockSupabaseClient } from "./mock-client";
import { clientRuntimeMode, ServiceUnavailableError } from "@/lib/runtime-config";

const env = import.meta.env as Record<string, string | undefined>;
const supabaseUrl = env["VITE_SUPABASE_URL"];
const supabaseKey = env["VITE_SUPABASE_PUBLISHABLE_KEY"] || env["VITE_SUPABASE_ANON_KEY"];

export const isMockSupabase = clientRuntimeMode().kind === "mock";

function makeClient() {
  const mode = clientRuntimeMode();
  if (mode.kind === "mock") return getMockSupabaseClient() as never;
  if (mode.kind === "unavailable") throw new ServiceUnavailableError(undefined, mode.reason);
  if (!supabaseUrl || !supabaseKey) {
    throw new ServiceUnavailableError(undefined, "Missing Supabase URL or publishable key.");
  }
  return createClient<Database>(supabaseUrl, supabaseKey);
}

let instance: ReturnType<typeof makeClient> | undefined;
export const supabase = new Proxy({} as ReturnType<typeof makeClient>, {
  get(_target, property, receiver) {
    instance ??= makeClient();
    return Reflect.get(instance, property, receiver);
  },
});
