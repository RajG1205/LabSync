# LabSync deployment guide

## 1. Prerequisites

- Node.js 20.19+ or 22.12+ (use the version supported by the selected hosting provider and the lockfile).
- npm (the repository includes `package-lock.json`).
- A Supabase project with the SQL migrations in `legacy/supabase-migrations` applied in filename order.
- A verified Resend sending domain if the contact email feature is enabled.
- A Groq API key if hosted AI recommendations are enabled.

## 2. Configure environment variables

Copy `.env.example` to `.env` locally, then fill values from the relevant provider dashboards. Configure the same values as encrypted environment secrets in the hosting provider. Never commit `.env`.

Required Supabase variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` (or legacy `VITE_SUPABASE_ANON_KEY`)
- `SUPABASE_URL`
- `SUPABASE_JWKS_URL`
- `SUPABASE_PUBLISHABLE_KEY` (or `SUPABASE_ANON_KEY`)
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; required for catalogue and busy-slot server functions)

The browser must use only the publishable/anon key. The server-side catalogue/availability client requires `SUPABASE_SERVICE_ROLE_KEY` because the migration history revokes anon/authenticated access to the underlying catalogue tables and `get_busy_slots(uuid)` RPC. The server functions return only explicit public catalogue fields and aggregate busy-slot data. Never prefix the service-role key with `VITE_`, never import the server client into browser code, and never send the key to the client.

Optional server-only integrations:

- `GROQ_API_KEY`, `GROQ_MODEL`
- `CONTACT_RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`
- `AI_RATE_LIMIT_PER_MINUTE`, `AI_RATE_LIMIT_PER_DAY`, `AI_GLOBAL_DAILY_BUDGET`

Keep both mock-data flags false in production:

- `LABSYNC_ENABLE_MOCK_DATA=false`
- `VITE_LABSYNC_ENABLE_MOCK_DATA=false`

## 3. Install and validate

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

Or run the aggregate check: `npm run check`.

## 4. Supabase database setup

1. Back up the project before applying migrations.
2. Apply every SQL migration under `legacy/supabase-migrations` in lexicographic filename order using the Supabase SQL editor or your controlled migration process.
3. Confirm each migration completes successfully.
4. Verify RLS is enabled on profiles, user_roles, bookings, equipment, institutions, and maintenance_windows.
5. Verify the `get_busy_slots(uuid)` RPC exists and is executable by `service_role`. The final migration intentionally drops `equipment_public` and `institutions_public`; the application reads allow-listed catalogue columns through server-only service-role functions, so do not expect those views to exist.
6. Create test accounts for member, lab_manager, and admin roles and validate access boundaries.
7. Do not run test or seed SQL against production unless explicitly intended.

## 5. Hosting configuration

The Vite/Nitro configuration targets a Node server (`node-server` preset). Deploy to a Node-compatible host. Set the build command to `npm run build`; use `npm run start` to run the generated server. Configure the host's start command and port handling according to its Node runtime contract.

## 6. Post-deployment smoke tests

- Open the landing page and all public routes.
- Register, sign in, refresh, and sign out.
- Verify role-protected dashboard/admin routes.
- Search and open equipment records.
- Check busy-slot display.
- Submit a booking and verify status transitions and overlap protection.
- Submit contact form with Resend configured and verify delivery.
- Test AI recommendations with and without the provider key.
- Check 404 and error-boundary behavior.
- Inspect browser console, server logs, network responses, and Supabase logs.
- Test mobile and desktop layouts.

## 7. Security notes

- Rotate credentials previously present in the original uploaded archive.
- Keep service-role, Groq, and Resend keys server-side only.
- Configure Supabase Auth allowed redirect URLs for the deployed domain.
- Configure HTTPS, domain, security headers, and provider-level rate limits at the host/CDN.
- AI/contact rate limits are currently process-local. They provide a best-effort single-instance control, not a distributed quota. For multi-instance production, enable provider/CDN rate limiting or move quota state to a shared store before scaling horizontally.
- Configure the hosting reverse proxy to overwrite `x-real-ip` with the actual client address. LabSync deliberately ignores `x-forwarded-for` because its left-most value can be client-controlled. If the host cannot guarantee a trusted `x-real-ip`, all requests use a shared fallback quota key.
- Set `NODE_ENV=production`, disable mock data, and configure the Supabase Auth Site URL plus exact production redirect URLs before launch.
