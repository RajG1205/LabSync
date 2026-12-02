import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createRemoteJWKSet, jwtVerify } from "jose";

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;
function getJwks() {
  const url =
    process.env["SUPABASE_JWKS_URL"] ||
    (process.env["SUPABASE_URL"]
      ? `${process.env["SUPABASE_URL"].replace(/\/$/, "")}/auth/v1/.well-known/jwks.json`
      : undefined);
  if (!url) throw new Error("Missing SUPABASE_JWKS_URL or SUPABASE_URL.");
  jwks ??= createRemoteJWKSet(new URL(url));
  return jwks;
}

/**
 * Verifies Supabase Auth JWT signatures against the project JWKS endpoint.
 * Authorization decisions must still be enforced by SQL/RLS and role checks.
 */
export const requireSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const request = getRequest();
    const header = request?.headers.get("authorization");
    if (!header?.startsWith("Bearer ")) throw new Error("Unauthorized: Bearer token required.");
    const token = header.slice("Bearer ".length).trim();
    if (!token) throw new Error("Unauthorized: empty bearer token.");

    const { payload } = await jwtVerify(token, getJwks(), {
      algorithms: ["RS256", "ES256", "EdDSA"],
    });
    if (typeof payload.sub !== "string" || !payload.sub) {
      throw new Error("Unauthorized: Supabase Auth token has no subject.");
    }

    return next({
      context: {
        userId: payload.sub,
        claims: payload,
        authorization: `Bearer ${token}`,
      },
    });
  },
);
