# LabSync release-readiness report

## Scope

This report covers the Supabase-based LabSync source archive. The existing UI, visual styles, route structure, and product workflows were intentionally left unchanged. RAG-related functionality has been removed as requested.

## Remediation in this revision

- The server-only Supabase client now requires `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. It no longer falls back to a publishable/anon key for catalogue and busy-slot operations whose grants require `service_role`.
- The service-role client disables session persistence, automatic token refresh, and URL session detection.
- The server-side catalogue and busy-slot calls remain isolated behind TanStack server functions and return the existing allow-listed data projections.
- AI and contact rate limiting no longer trusts the client-controlled left-most `x-forwarded-for` header. It uses `x-real-ip`, which must be overwritten by the trusted hosting reverse proxy.
- Added unit tests for trusted client identity extraction and malformed header handling.
- Updated deployment instructions to match the actual migration state: `equipment_public` and `institutions_public` are dropped by the final historical migration; the application uses server-only service-role functions instead.
- Updated `.env.example` to identify the service-role key as required for those server functions.
- Kept RAG removed and did not add a replacement RAG implementation.
- No UI component, style sheet, visual token, route layout, or animation was intentionally changed.

## Verification performed for this revision

| Check | Result |
|---|---|
| ZIP extraction and source inventory | Passed |
| No `.env` included in release source | Passed |
| `.env.example` contains placeholder values only | Passed |
| RAG script/schema/documentation reference scan | Passed |
| Server client requires service-role key | Passed (source inspection) |
| Server client disables persisted auth state | Passed (source inspection) |
| `x-forwarded-for` is not trusted by AI/contact limiters | Passed (source inspection) |
| Trusted identity unit tests added | Added; not executed |
| `npm ci --offline` | Blocked: required package tarball not present in npm cache |
| `npm run typecheck` | Blocked: dependencies absent (`vite/client` types unavailable) |
| `npm run lint` | Blocked: ESLint dependency absent |
| `npm test` | Blocked: Vitest dependency absent |
| `npm run build` | Blocked: Vite dependency absent |
| Live Supabase Auth / database / RLS | Not performed; no live project access |
| Browser functional / responsive / accessibility checks | Not performed |

The command failures above are environment/dependency availability failures, not passing test results. A clean install and full runtime verification are still required.

## Deployment configuration requirements

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` (or legacy anon key)
- `SUPABASE_URL`
- `SUPABASE_JWKS_URL`
- `SUPABASE_PUBLISHABLE_KEY` (or legacy anon key)
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; required by catalogue/availability functions)
- `NODE_ENV=production`
- Both mock-data flags set to `false`

Optional integrations:
- `GROQ_API_KEY` and `GROQ_MODEL`
- `CONTACT_RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL`

Never prefix the service-role, Groq, or Resend keys with `VITE_`. Do not commit `.env`. Rotate any credentials previously included in an uploaded archive.

## Remaining production gates

1. Configure environment variables in the hosting provider's encrypted secret manager.
2. Apply all SQL migrations to a disposable Supabase project in filename order.
3. Verify profile provisioning, RLS isolation, role permissions, booking creation/cancellation/approval, overlap prevention, and `get_busy_slots` execution as `service_role`.
4. Run `npm ci`, `npm run check`, and the production build on Node 22 LTS or another supported runtime with registry access.
5. Launch the built server and exercise authentication, catalogue, booking, contact, and AI workflows.
6. Perform browser-based responsive, accessibility, and visual regression checks.
7. For multi-instance production, replace process-local rate limits with a shared store or enforce equivalent limits at the trusted hosting edge.
8. Configure the reverse proxy to overwrite `x-real-ip`. If it cannot guarantee a trusted value, the application falls back to a shared quota key.

## Release decision

**Not certified as deployment-ready yet.** Source-level fixes in this revision address the identified Supabase credential fallback, stale migration documentation, and client-controlled forwarded-IP handling. Full tests, production build, live Supabase verification, and browser testing remain outstanding because the required dependencies and live infrastructure were not available in this environment.
