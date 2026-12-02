import { describe, expect, it } from "vitest";
import { resolveClientMode, resolveServerMode, type RuntimeEnv } from "./runtime-config";

const base: RuntimeEnv = {
  isProduction: false,
  enableMock: undefined,
  supabaseUrl: undefined,
  supabaseKey: undefined,
  databaseUrl: undefined,
};

describe("runtime mode — mock data is never a silent fallback", () => {
  it("production with missing config is unavailable, not mock", () => {
    expect(resolveServerMode({ ...base, isProduction: true }).kind).toBe("unavailable");
    expect(resolveClientMode({ ...base, isProduction: true }).kind).toBe("unavailable");
  });

  it("production ignores the mock flag entirely", () => {
    const env = { ...base, isProduction: true, enableMock: "true" };
    expect(resolveServerMode(env).kind).toBe("unavailable");
    expect(resolveClientMode(env).kind).toBe("unavailable");
  });

  it("development without opt-in is unavailable (fails loudly, no fake data)", () => {
    expect(resolveServerMode(base).kind).toBe("unavailable");
    expect(resolveClientMode(base).kind).toBe("unavailable");
  });

  it("development with explicit opt-in uses mock", () => {
    const env = { ...base, enableMock: "true" };
    expect(resolveServerMode(env).kind).toBe("mock");
    expect(resolveClientMode(env).kind).toBe("mock");
  });

  it("only the exact string 'true' enables mock", () => {
    for (const v of ["1", "yes", "TRUE", "", "false"]) {
      expect(resolveServerMode({ ...base, enableMock: v }).kind).toBe("unavailable");
    }
  });

  it("uses Supabase whenever it is configured, even if mock is requested", () => {
    const server = {
      ...base,
      enableMock: "true",
      supabaseUrl: "https://x.supabase.co",
      supabaseKey: "sb_publishable_x",
    };
    expect(resolveServerMode(server).kind).toBe("supabase");
    const client = {
      ...base,
      enableMock: "true",
      supabaseUrl: "https://x.supabase.co",
      supabaseKey: "sb_publishable_x",
    };
    expect(resolveClientMode(client).kind).toBe("supabase");
  });

  it("server mode requires both Supabase URL and key", () => {
    const env = {
      ...base,
      isProduction: true,
      supabaseUrl: "https://x.supabase.co",
    };
    expect(resolveServerMode(env).kind).toBe("unavailable");
  });
});
