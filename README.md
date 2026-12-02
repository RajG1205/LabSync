<div align="center">
  <img src="public/brand/labsync-logo-lockup.svg" alt="LabSync logo" width="240" />

  <h1>LabSync</h1>

  <p>
    <strong>Research laboratory equipment discovery, availability tracking, and booking platform.</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" />
    <img src="https://img.shields.io/badge/TanStack_Start-SSR-FF4154?style=flat-square" alt="TanStack Start" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL_%26_Auth-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <a href="#key-features">Features</a> ·
    <a href="#technology-stack">Tech Stack</a> ·
    <a href="#architecture-overview">Architecture</a> ·
    <a href="#installation-and-local-setup">Setup</a> ·
    <a href="#environment-variables">Environment</a> ·
    <a href="#database-and-security">Database &amp; Security</a> ·
    <a href="#deployment">Deployment</a> ·
    <a href="#about-the-creator">Creator</a>
  </p>
</div>

---

## Overview

Research institutions, universities, and specialized laboratories maintain high-value analytical and fabrication instruments, yet information about their technical capabilities, availability, pricing tiers, and booking procedures is frequently fragmented across departments and spreadsheets.

**LabSync** addresses this coordination gap by providing a unified web platform for discovering laboratory instruments, inspecting real-time availability, receiving AI-assisted equipment recommendations, and submitting validated booking requests.

The platform is built for:

- **Researchers and Students** searching for instruments (such as SEM, TEM, XRD, FTIR, HPLC, or CNC systems) across institutions and requesting time slots.
- **Laboratory Managers** overseeing instrument availability, maintenance windows, and booking approvals.
- **Facility Administrators** managing institutional catalogues, user roles, and operational oversight.

---

## Key Features

### Core Implemented Capabilities

- **Laboratory Equipment Discovery & Filtering:** Browse and search instruments across participating institutions with filtering by category, status, and institutional location.
- **Detailed Instrument Specifications:** View technical specifications, capabilities, resolution, manufacturer/model details, institutional metadata, and tiered pricing (`student`, `researcher`, `startup`, `industry`).
- **Availability Calendar & Busy Slots:** Inspect occupied booking slots and scheduled maintenance windows per instrument via `getPublicBusySlots` without exposing private booking details of other users.
- **Validated Booking Workflow:** Submit time-slot reservations (`starts_at`, `ends_at`, `purpose`, `requester_tier`) with database-enforced validation, overlap prevention, maintenance-window checks, and server-side price calculation.
- **Role-Based Access Control (RBAC):** Authenticated routes and database policies differentiate `member`, `lab_manager`, and `admin` roles across `/dashboard`, `/bookings`, `/facility`, and `/admin`.
- **Responsive Design System:** Built with Tailwind CSS v4 and Radix UI primitives, including dedicated public informational routes (`/about`, `/how-it-works`, `/security`, `/privacy`, `/cookies`, `/terms`, `/help`).
- **Cookie Consent & Privacy Preferences:** Configurable consent banner and preference storage (`CookieConsent`) persisting choices in `localStorage` and the `labsync_consent` cookie across `necessary`, `functional`, `analytics`, and `marketing` categories.

### Optional Credentialed Integrations

The following features are implemented in the codebase and activate automatically when their server-side credentials are configured; otherwise, they fall back to safe, clearly labelled alternatives:

- **AI-Assisted Equipment Recommendations (`/recommend`):**
  - *With `GROQ_API_KEY`:* Sends experiment goals to the Groq Chat Completions API (`openai/gpt-oss-120b` by default) to return structured JSON recommendations (`essential`, `supporting`, `optional`) and sample preparation notes, subject to per-client and global rate limits.
  - *Without `GROQ_API_KEY`:* Uses a deterministic local keyword-matching fallback (`keywordRecommend` in [src/lib/ai/keyword-fallback.ts](src/lib/ai/keyword-fallback.ts)).
- **Contact & Enquiry Delivery (`/contact`):**
  - *With `CONTACT_RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL`:* Validates input with Zod, applies honeypot and per-client rate limiting, and delivers emails via the Resend HTTP API.
  - *Without Resend credentials:* Returns `{ status: "unavailable" }` so the UI offers a direct `mailto:` fallback rather than simulating delivery.

---

## Technology Stack

| Layer | Technologies | Purpose |
|---|---|---|
| **Frontend** | React 19, TypeScript 5.8, TanStack Router, TanStack React Query, React Hook Form, Zod | Type-safe file-based routing, client state/caching, and schema-validated forms |
| **Backend & Server Functions** | TanStack Start (`createServerFn`), Nitro (`node-server` preset), `jose` | SSR rendering, RPC-style server functions, and JWKS JWT verification |
| **Database & Auth** | Supabase (`@supabase/supabase-js`), PostgreSQL, RLS, `btree_gist`, PL/pgSQL | Authentication, row-level authorization, exclusion constraints, and triggers |
| **AI Integration** | Groq Chat Completions API (optional, server-side), keyword fallback | Experiment-to-instrument category recommendations |
| **Email Delivery** | Resend HTTP API (optional, server-side) | Contact and enquiry email delivery |
| **UI & Styling** | Tailwind CSS v4, Radix UI, Lucide React, Recharts, `react-day-picker`, Sonner | Accessible component primitives, charts, date selection, and notifications |
| **Testing & Tooling** | Vitest, `@electric-sql/pglite`, ESLint, Prettier, TypeScript (`tsc`) | Unit tests, in-process PostgreSQL RLS/trigger security tests, linting, formatting |
| **Runtime & Build** | Node.js (20.19+ / 22.12+), Vite 8 | Development server and production SSR bundle (`.output/server/index.mjs`) |

---

## Architecture Overview

LabSync is structured as a full-stack TanStack Start application compiled by Vite and Nitro into a Node.js SSR server (`src/server.ts`).

```mermaid
flowchart TD
    Browser["Browser Client (React 19 + TanStack Router)"]
    SupaClient["Browser Supabase Client (Publishable / Anon Key)"]
    ServerFn["TanStack Start Server Functions (Nitro node-server)"]
    AuthMW["Auth Middleware (jose JWKS JWT Verify)"]
    SupaServer["Server Supabase Client (Service Role Key, No Session)"]
    SupaDB["Supabase PostgreSQL (RLS + btree_gist + Triggers)"]
    Groq["Groq API (Optional AI Recommendations)"]
    Resend["Resend API (Optional Contact Delivery)"]

    Browser -->|"Public catalogue, busy slots, AI, contact"| ServerFn
    Browser -->|"Auth & user-scoped booking mutations"| SupaClient
    SupaClient -->|"JWT + RLS enforced"| SupaDB
    ServerFn -->|"Allow-listed catalogue & get_busy_slots RPC"| SupaServer
    SupaServer --> SupaDB
    ServerFn -->|"GROQ_API_KEY configured"| Groq
    ServerFn -->|"CONTACT_RESEND_API_KEY configured"| Resend
    AuthMW -.->|"Available for protected server fns"| ServerFn
```

### Key Architectural Boundaries

- **Dual Supabase Client Isolation:**
  - Browser code ([src/integrations/supabase/client.ts](src/integrations/supabase/client.ts)) uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_ANON_KEY`).
  - Server-only functions ([src/integrations/supabase/server.ts](src/integrations/supabase/server.ts)) use `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` with session persistence and token auto-refresh disabled. This is required because the database migrations revoke `anon` and `authenticated` table access to underlying catalogue tables and `get_busy_slots(uuid)`, exposing only allow-listed projections through [src/lib/catalog.functions.ts](src/lib/catalog.functions.ts).
- **JWT Verification Middleware:** [src/integrations/supabase/auth-middleware.ts](src/integrations/supabase/auth-middleware.ts) exports `requireSupabaseAuth`, which validates Bearer tokens against `SUPABASE_JWKS_URL` (or `<SUPABASE_URL>/auth/v1/.well-known/jwks.json`) using `jose` (`RS256`, `ES256`, `EdDSA`). The four active public server functions (`getPublicCatalog`, `getPublicBusySlots`, `recommendEquipment`, `submitContact`) do not require a user session, while authenticated user mutations (bookings, profile updates, approvals) execute directly via the browser Supabase client under PostgreSQL RLS.
- **Rate Limiting & Trusted Client Identity:** Both AI recommendations and contact submissions derive client identity from `x-real-ip` ([src/lib/request-identity.server.ts](src/lib/request-identity.server.ts)), deliberately ignoring `x-forwarded-for` to prevent client-spoofed quota bypasses. Rate limits are process-local in single-instance deployments.

---

## Project Structure

```text
LabSync/
├── legacy/
│   └── supabase-migrations/   # Ordered PostgreSQL schema, RLS, and booking integrity migrations
├── public/
│   ├── brand/                 # LabSync SVG logos, lockups, and favicon assets
│   ├── favicon.ico
│   ├── favicon.svg
│   └── robots.txt
├── src/
│   ├── components/            # Shared UI components, layout, CookieConsent, FounderSection
│   │   ├── ds/                # Design system primitives and status badges
│   │   └── ui/                # Radix UI + Tailwind component primitives
│   ├── db/                    # In-process PGlite database security tests
│   ├── hooks/                 # AuthProvider, useAuth, useCatalog, useRole, use-mobile
│   ├── integrations/
│   │   └── supabase/          # Browser/server Supabase clients, JWKS middleware, mock client, types
│   ├── lib/
│   │   ├── ai/                # AI schema, Groq provider, rate-limit quota, keyword fallback
│   │   ├── contact/           # Contact schema, Resend delivery, limiter
│   │   ├── mock/              # Development-only seed data and in-memory mock DB
│   │   ├── catalog.functions.ts
│   │   ├── ai.functions.ts
│   │   ├── contact.functions.ts
│   │   ├── founder.ts         # Creator metadata
│   │   └── runtime-config.ts  # Client/server runtime mode resolution
│   ├── routes/                # TanStack Router file-based routes
│   │   └── _authenticated/    # Protected routes: dashboard, bookings, facility, admin
│   ├── router.tsx             # Router configuration
│   ├── routeTree.gen.ts       # Generated route tree (committed)
│   ├── server.ts              # Custom SSR server entry
│   ├── start.ts               # TanStack Start entry
│   └── styles.css             # Global Tailwind v4 styles
├── DEPLOYMENT_GUIDE.md        # Detailed deployment checklist
├── RELEASE_READINESS.md       # Release-readiness and verification notes
├── LICENSE                    # MIT License
├── package.json
└── vite.config.ts             # Vite + TanStack Start + Nitro (node-server) configuration
```

---

## Installation and Local Setup

### 1. Prerequisites

- **Node.js:** `20.19+` or `22.12+`
- **npm:** Included with Node.js (repository ships with `package-lock.json`)
- **Supabase Project:** Required for authentication, database storage, and live catalogue/booking operations
- **Optional API Keys:** Groq API key (for hosted LLM recommendations) and Resend API key + verified domain (for contact form email delivery)

### 2. Clone the Repository

```bash
git clone <repository-url>
cd LabSync
```

### 3. Install Dependencies

```bash
npm install
```

*(For clean CI or reproducible installs, use `npm ci`.)*

### 4. Configure Environment Variables

Create a `.env` file in the project root (never commit `.env` to version control). Use the template below with your own project credentials:

```env
# Supabase project configuration (client-safe)
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY

# Server-side Supabase configuration
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_JWKS_URL=https://YOUR_PROJECT_REF.supabase.co/auth/v1/.well-known/jwks.json
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_ONLY_SERVICE_ROLE_KEY

# AI recommendation provider (server-side only, optional)
GROQ_API_KEY=YOUR_GROQ_API_KEY
GROQ_MODEL=openai/gpt-oss-120b
AI_RATE_LIMIT_PER_MINUTE=5
AI_RATE_LIMIT_PER_DAY=30
AI_GLOBAL_DAILY_BUDGET=500

# Development demo mode only; keep false in production
LABSYNC_ENABLE_MOCK_DATA=false
VITE_LABSYNC_ENABLE_MOCK_DATA=false

# Contact form delivery (server-side only, optional)
CONTACT_RESEND_API_KEY=YOUR_RESEND_API_KEY
CONTACT_TO_EMAIL=you@example.com
CONTACT_FROM_EMAIL=LabSync <contact@your-verified-domain.example>
```

### 5. Supabase Project & Database Setup

1. Create a project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Retrieve your **Project URL**, **Publishable Key** (or legacy anon key), and **Service Role Key** from **Project Settings > API**.
3. Apply every `.sql` migration file under [legacy/supabase-migrations/](legacy/supabase-migrations/) in lexicographic filename order via the Supabase SQL Editor or your migration pipeline.
4. Confirm RLS is enabled on `profiles`, `user_roles`, `bookings`, `equipment`, `institutions`, and `maintenance_windows`, and verify that `get_busy_slots(uuid)` is executable by `service_role`.

### 6. Run Locally

```bash
npm run dev
```

Vite starts the local development server (default `http://localhost:3000/`).

### 7. Build and Run Production Bundle Locally

```bash
npm run build
npm run start
```

- `npm run build` outputs the client assets and Nitro server bundle to `.output/`.
- `npm run start` runs `node .output/server/index.mjs`.

### 8. Run Validation Checks

```bash
npm run check
```

This runs `typecheck`, `lint`, `test`, and `build` sequentially.

---

## Environment Variables

| Variable | Purpose | Status | Scope |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL for browser client | Required (unless dev mock mode) | Client-side |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key for browser client (fallback: `VITE_SUPABASE_ANON_KEY`) | Required (unless dev mock mode) | Client-side |
| `VITE_SUPABASE_ANON_KEY` | Legacy alias for `VITE_SUPABASE_PUBLISHABLE_KEY` | Optional | Client-side |
| `SUPABASE_URL` | Supabase project URL for server functions and JWKS fallback | Required (unless dev mock mode) | Server-only |
| `SUPABASE_JWKS_URL` | JWKS endpoint used by `jose` in `requireSupabaseAuth` to verify Supabase Auth JWTs | Optional (defaults to `<SUPABASE_URL>/auth/v1/.well-known/jwks.json`) | Server-only |
| `SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_ANON_KEY` | Server runtime mode check fallback | Optional | Server-only |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged key for server-only public catalogue and `get_busy_slots` RPC | **Required** in Supabase mode | **Server-only secret** |
| `GROQ_API_KEY` | API key for Groq Chat Completions (`/recommend`) | Optional (falls back to keyword matching) | **Server-only secret** |
| `GROQ_MODEL` | Groq model identifier (defaults to `openai/gpt-oss-120b`) | Optional | Server-only |
| `AI_RATE_LIMIT_PER_MINUTE` | Per-client AI request limit per minute (default `5`) | Optional | Server-only |
| `AI_RATE_LIMIT_PER_DAY` | Per-client AI request limit per day (default `30`) | Optional | Server-only |
| `AI_GLOBAL_DAILY_BUDGET` | Global daily AI request cap (default `500`) | Optional | Server-only |
| `CONTACT_RESEND_API_KEY` | Resend API key for contact form email delivery | Optional (falls back to `mailto:`) | **Server-only secret** |
| `CONTACT_TO_EMAIL` | Destination inbox for contact form submissions | Required if Resend enabled | Server-only |
| `CONTACT_FROM_EMAIL` | Verified sender address for Resend emails | Required if Resend enabled | Server-only |
| `LABSYNC_ENABLE_MOCK_DATA` | Enables in-memory mock data on server (`true`/`false`; ignored in production) | Optional (keep `false` in prod) | Server-only |
| `VITE_LABSYNC_ENABLE_MOCK_DATA` | Enables in-memory mock data on client (`true`/`false`; ignored in production) | Optional (keep `false` in prod) | Client-side |
| `NODE_ENV` | Set to `production` in production deployments | Required in production | Server-only |

> **Important:** Never prefix `SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, or `CONTACT_RESEND_API_KEY` with `VITE_`.

---

## Database and Security

Database integrity and authorization are enforced in PostgreSQL across the migrations in [legacy/supabase-migrations/](legacy/supabase-migrations/):

- **Row Level Security (RLS):** Enabled across `profiles`, `user_roles`, `bookings`, `equipment`, `institutions`, and `maintenance_windows`.
- **Role-Based Access Control:** Roles (`member`, `lab_manager`, `admin`) are stored in `user_roles` and checked via `public.has_role(...)`.
- **User Profile Provisioning:** New authenticated users are provisioned with profile records and default role assignments via database triggers.
- **Booking Validation (`validate_booking()` Trigger):** Runs as `SECURITY DEFINER` with a per-equipment advisory transaction lock (`pg_advisory_xact_lock`) and enforces:
  - End time strictly after start time, no past start times on insert, and maximum single-booking duration of 12 hours.
  - Minimum 10-character experiment purpose.
  - New bookings always start as `status = 'pending'` and `sample_status = 'submitted'`.
  - Closed state machine for status transitions; requesters may only cancel their own pending/approved bookings and cannot self-approve (separation of duties).
  - Immutability of core booking fields (`equipment_id`, `user_id`, `booking_code`, `starts_at`, `ends_at`, `requester_tier`, `price`) after creation.
- **Concurrency-Safe Overlap Protection:** Enforced by the `bookings_no_overlap` `EXCLUDE USING gist` constraint (`btree_gist`) on `(equipment_id, tstzrange(starts_at, ends_at, '[)'))` for `pending` and `approved` bookings.
- **Maintenance Window Restrictions:** Bookings cannot overlap `maintenance_windows`, and maintenance windows cannot be created over active bookings.
- **Server-Side Price Calculation:** `validate_booking()` computes `NEW.price` directly from `equipment` tier rates (`rate_student`, `rate_researcher`, `rate_startup`, `rate_industry`) and booking duration, overriding any client-supplied price.
- **Service-Role Isolation:** Public catalogue and `get_busy_slots(uuid)` queries execute exclusively inside server functions using the non-persisting service-role client.

> **Verification Status Note:** As documented in [RELEASE_READINESS.md](RELEASE_READINESS.md), no third-party penetration test or production certification is claimed. Always validate migrations, RLS policies, and auth flows against your target Supabase project before launch.

---

## Testing and Quality Assurance

Available scripts defined in [package.json](package.json):

| Command | Script | Description |
|---|---|---|
| `npm test` | `vitest run` | Runs unit tests (AI quota/fallback, contact schema/delivery, rate limiter, trusted request identity, cookie consent, DB error mapping, mock client) and database security tests |
| `npm run typecheck` | `tsc --noEmit` | Verifies TypeScript types across client and server code |
| `npm run lint` | `eslint .` | Checks code style and React hooks rules |
| `npm run format` | `prettier --write .` | Formats source files with Prettier |
| `npm run check` | `typecheck && lint && test && build` | Full validation pipeline |

### Verification Status

- **Verified locally:** `npm run typecheck` (0 errors), `npm run lint` (0 errors, 10 `react-refresh/only-export-components` warnings), `npm run build` (generates `.output/server/index.mjs`), and `npm run dev`.
- **Known test runner issue:** `npm test` (`vitest run`) currently fails at startup with `TypeError: defineCacheKeyGenerator is not a function` in `@tanstack/start-plugin-core`'s `configureVitest` hook under the installed `vite` (`^8.1.5`) and `vitest` (`^4.1.10`) versions.
- **Not externally verified:** Live hosted Supabase Auth/RLS execution, Groq API calls, and Resend email delivery.

### Database Security Tests

[src/db/booking-security.test.ts](src/db/booking-security.test.ts) applies the SQL migrations in [legacy/supabase-migrations/](legacy/supabase-migrations/) to an in-process PostgreSQL instance (`@electric-sql/pglite` with `btree_gist`) and executes queries as the `authenticated` role with RLS enabled to verify overlap rejection, state-machine rules, immutability, and price enforcement at the database layer.

---

## Deployment

LabSync is configured in [vite.config.ts](vite.config.ts) with `nitro({ preset: "node-server" })`, producing a portable Node.js server suitable for **Render**, **Railway**, **Fly.io**, **DigitalOcean App Platform**, or a standard Linux VPS with Node.js 20.19+ / 22.12+.

### Deployment Steps

1. **Apply Database Migrations:** Run all SQL files in [legacy/supabase-migrations/](legacy/supabase-migrations/) on your production Supabase project in filename order.
2. **Configure Host Environment Variables:** Add all required variables from the [Environment Variables](#environment-variables) table into your host's encrypted secret manager, with `NODE_ENV=production` and both mock-data flags set to `false`.
3. **Configure Supabase Auth URLs:** In **Supabase Dashboard > Authentication > URL Configuration**, set your production **Site URL** and add your deployed domain's callback URLs to **Redirect URLs**.
4. **Build and Start Commands:**
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm run start`
5. **HTTPS & Reverse Proxy Headers:** Serve over HTTPS and configure your reverse proxy to overwrite `x-real-ip` with the true client IP so server-side rate limiters key requests accurately.
6. **Post-Deployment Smoke Tests:** Follow the verification checklist in [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) (public routes, auth sign-in/out, role-protected routes, busy-slot display, booking creation/cancellation, AI recommendations, and contact form delivery).

---

## Security and Responsible Use

- **Secret Management:** Keep `SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, and `CONTACT_RESEND_API_KEY` strictly on the server. Rotate any credentials that may have been exposed in local archives or shared environments.
- **Rate Limiting:** Built-in AI and contact limiters are process-local. For horizontally scaled multi-instance deployments, enforce edge/CDN rate limiting or back quotas with a shared store.
- **Data Access Restrictions:** Public catalogue endpoints return allow-listed fields only; booking records and user profiles are scoped by PostgreSQL RLS policies.
- **Reporting Vulnerabilities:** If you discover a security issue, please report it privately to the maintainer via the contact email listed below rather than opening a public issue.

---

## Roadmap

### Implemented Capabilities

- Full-stack TanStack Start + Nitro SSR architecture
- Supabase Auth, PostgreSQL schema, RLS policies, and `btree_gist` booking integrity
- Equipment catalogue, institution metadata, and busy-slot availability calendar
- Role-protected dashboards for members, lab managers, and admins
- Groq-powered AI equipment recommendations with deterministic keyword fallback
- Resend-powered contact workflow with honeypot and rate limiting
- In-process PGlite database security test suite

### Potential Future Improvements

- Distributed rate-limit backing store (e.g., Redis) for multi-instance deployments
- Automated end-to-end browser test suite (e.g., Playwright) covering auth and booking flows
- Expanded institutional onboarding and facility management analytics
- Calendar export (`.ics`) and booking notification webhooks

---

## Contributing

Contributions are welcome. To contribute:

1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/your-feature-name`).
3. Follow the existing TypeScript, ESLint, and Prettier conventions.
4. Run `npm run check` to verify typechecking, linting, tests, and the production build.
5. Commit your changes with clear messages and open a pull request describing the motivation and scope of your changes.

---

## License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for the full license text (Copyright (c) 2026 Raj Rajesh Gupta).

---

## About the Creator

**Raj Gupta** is a Computer Science Engineering student specializing in Artificial Intelligence and Machine Learning, with an interest in building practical software systems that solve real-world problems.

LabSync brings together his interests in software engineering, AI-assisted workflows, database-driven applications, and building useful technology for research infrastructure—turning fragmented laboratory access workflows into a structured, reliable web platform.

- **GitHub:** [github.com/RajG1205](https://github.com/RajG1205)
- **LinkedIn:** [linkedin.com/in/raj-gupta-ai](https://www.linkedin.com/in/raj-gupta-ai/)
- **Email:** [rajwinrg21@gmail.com](mailto:rajwinrg21@gmail.com)

Always interested in building meaningful technology and collaborating with people who enjoy solving challenging engineering problems.
