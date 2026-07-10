<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# FleetOps (taxi_platform_v1) — project rules

Real-time dispatch platform. MVP skin = London taxi fleet; the core is domain-agnostic (will be re-skinned for field-sales teams and warehouse-transfer logistics). Owner: Red (BlackPoint).

## Architecture rules — NON-NEGOTIABLE
1. **Generic core, taxi skin.** Domain types are `Unit` (vehicle/agent) and `Job` (booking/task) in `lib/types.ts`. UI copy may say "Drivers"/"Bookings"; types, props and file names stay neutral.
2. **Design tokens only.** All colors/radii live as CSS variables in `app/globals.css` (Tailwind v4 `@theme`). ZERO hardcoded hex/rgba in components (one accepted exception: the WebGL route line in `MapEngine.tsx`). Light theme is default (`:root`); dark under `[data-theme='dark']`; toggle in Topbar persists to localStorage.
3. **Data flows down.** Components receive data via props/context. Only providers talk to the data source. Mock seeds in `lib/mock-data.ts`.
4. **Server Components by default**; `"use client"` only where interaction demands it.
5. **DATABASE IS NOT YOURS.** Schema changes and RLS are applied by the DB owner (Cowork chat "Claudio") as versioned Supabase migrations. NEVER create/alter tables, NEVER write RLS, NEVER use a service_role key. If a change needs schema, STOP and ask Red to route it through Claudio.

## Stack facts
- Next.js 16 App Router + TypeScript strict + Tailwind CSS v4 + Framer Motion. NOTE: Next 16 renamed `middleware` → `proxy` — route protection lives in `proxy.ts` (root), not `middleware.ts`.
- Auth: Supabase Auth via `@supabase/ssr` (cookie-based). Browser client `lib/supabase.ts` (`createBrowserClient`), server client `lib/supabase-server.ts` (`createServerClient`). `(auth)` route group = public pages (sign-in/up, forgot/update-password) + `/auth/confirm` callback; `(console)` route group = protected shell. `AuthProvider` holds the session; `SimulationProvider` only runs/writes while a session exists.
- Map: `maplibre-gl` + `react-map-gl/maplibre`, MapTiler styles `dataviz` / `dataviz-dark` via `NEXT_PUBLIC_MAPTILER_KEY`. Car markers: `public/car-black.png` (light) / `car-white.png` (dark), north-oriented, rotated by `unit.bearing`.
- Supabase project `hidcqkbpmanqhewnrgjj` (eu-west-2). Env in `.env.local` (gitignored; template in `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_MAPTILER_KEY`.
- Tables (snake_case; mapped to camelCase via `lib/mappers.ts`): `orgs` (seed slug `demo-taxi`), `units`, `jobs`, `ops_events`, `bases`, `unit_positions`. Realtime enabled on units/jobs/ops_events. All rows carry `org_id`.
- `SimulationContext.tsx` is the single WRITER: leader-locked per browser (Web Locks API), incoming queue capped at 5, job serial continues from max code in DB. Do not remove these guards.
- Routes (all under `(console)`, protected): `/` Live Dispatch · `/fleet` · `/jobs` · `/logs` · `/registry` (telemetry + manual ADD UNIT via MapTiler geocoding) · `/settings` (telemetry speed, alarms, seed/reset).
- `bases` are read-only rank markers on the map (square badge, distinct from car markers); available units drift to the nearest base and idle there. `lib/geocode.ts` = MapTiler geocoding helper (London-biased, re-ranks to nearest-central result).

## Working agreement
- Before coding: write a task list and keep it updated while you work; finish with a status report (done/deviations/build result).
- Verify before declaring done: `npm run build` must pass with zero TS errors; no main-window scroll at 1280/1440px on any route.
- Commit and push (`origin main`) at the end of every completed block of work. `.env.local` must never be committed.
- Repo history/decisions live in `~/Desktop/BlackPoint/HISTORIAL.md` and `~/Desktop/BlackPoint/FleetOps/` (prompts, docs). Phase plan: F2b auth (Supabase Auth + protected console + bases) ✅ done → RLS v2 (Claudio) → F3 AI dispatch → F4 driver mobile app.
