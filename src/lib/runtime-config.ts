export type RuntimeEnv = {
  isProduction: boolean;
  enableMock: string | undefined;
  supabaseUrl: string | undefined;
  supabaseKey: string | undefined;
  databaseUrl?: string | undefined;
};
export type RuntimeMode =
  { kind: "supabase" } | { kind: "mock" } | { kind: "unavailable"; reason: string };

export const SERVICE_UNAVAILABLE_MESSAGE =
  "LabSync is temporarily unavailable. The service is not fully configured. Please try again later.";

export class ServiceUnavailableError extends Error {
  readonly code = "SERVICE_UNAVAILABLE";
  constructor(
    message: string = SERVICE_UNAVAILABLE_MESSAGE,
    readonly detail?: string,
  ) {
    super(message);
    this.name = "ServiceUnavailableError";
  }
}

export function resolveClientMode(env: RuntimeEnv): RuntimeMode {
  if (env.supabaseUrl && env.supabaseKey) return { kind: "supabase" };
  if (env.enableMock === "true" && !env.isProduction) return { kind: "mock" };
  return {
    kind: "unavailable",
    reason: env.isProduction
      ? "Supabase is not configured for this production build."
      : "Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, or explicitly enable development demo data.",
  };
}

export function resolveServerMode(env: RuntimeEnv): RuntimeMode {
  if (env.supabaseUrl && env.supabaseKey) return { kind: "supabase" };
  if (env.enableMock === "true" && !env.isProduction) return { kind: "mock" };
  return {
    kind: "unavailable",
    reason: env.isProduction
      ? "Supabase is not configured for production."
      : "Set SUPABASE_URL (or VITE_SUPABASE_URL) and VITE_SUPABASE_PUBLISHABLE_KEY, or explicitly enable development demo data.",
  };
}

export function isProductionRuntime(): boolean {
  return (
    import.meta.env.PROD === true ||
    (typeof process !== "undefined" && process.env?.["NODE_ENV"] === "production")
  );
}

export function serverRuntimeMode(): RuntimeMode {
  const viteEnv = import.meta.env as Record<string, string | undefined>;
  return resolveServerMode({
    isProduction: isProductionRuntime(),
    enableMock: process.env["LABSYNC_ENABLE_MOCK_DATA"],
    supabaseUrl: process.env["SUPABASE_URL"] || viteEnv["VITE_SUPABASE_URL"],
    supabaseKey:
      process.env["SUPABASE_PUBLISHABLE_KEY"] ||
      process.env["SUPABASE_ANON_KEY"] ||
      viteEnv["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
      viteEnv["VITE_SUPABASE_ANON_KEY"],
    databaseUrl: process.env["DATABASE_URL"],
  });
}
export function clientRuntimeMode(): RuntimeMode {
  const viteEnv = import.meta.env as Record<string, string | undefined>;
  const proc =
    typeof process !== "undefined" ? process.env : ({} as Record<string, string | undefined>);
  return resolveClientMode({
    isProduction: isProductionRuntime(),
    enableMock: viteEnv["VITE_LABSYNC_ENABLE_MOCK_DATA"] || proc["LABSYNC_ENABLE_MOCK_DATA"],
    supabaseUrl: viteEnv["VITE_SUPABASE_URL"] || proc["SUPABASE_URL"],
    supabaseKey:
      viteEnv["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
      viteEnv["VITE_SUPABASE_ANON_KEY"] ||
      proc["SUPABASE_PUBLISHABLE_KEY"] ||
      proc["SUPABASE_ANON_KEY"],
  });
}
