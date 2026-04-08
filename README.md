# Virtual Event Platform (Education Loan Events)

Enterprise-oriented, **multi-tenant** virtual event stack for education finance programs in India: tenant-isolated data, **in-platform live** sessions (LiveKit-backed video and chat), registration + dynamic lead capture, analytics hooks, and a **premium, restrained** public UX (path-based routing: `/t/[tenantSlug]`).

## Monorepo layout

- `database/` — MySQL schema + core RBAC seed
- `backend/` — Express + TypeScript + `mysql2` (no Prisma), modular routes/services, JWT + refresh (opaque token + cookie), RBAC, audit logging
- `frontend/` — Next.js App Router + TypeScript + Tailwind + React Query + Zustand + React Hook Form + Zod

## Prerequisites

- Node.js 20+
- MySQL 8+

## Database setup

```bash
mysql -u root -p -e "CREATE DATABASE virtual_event CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p virtual_event < database/001_schema.sql
mysql -u root -p virtual_event < database/002_seed_core.sql
# If upgrading an older database that used external meeting URLs:
# mysql -u root -p virtual_event < database/003_platform_live.sql
# Optional: same-origin branding URLs for 3D booths/lobby (after first `npm run dev` so /spatial-demo/* exists):
# mysql -u root -p virtual_event < database/004_spatial_branding_urls.sql
```

## Backend setup

```bash
cd backend
cp ../.env.example .env   # then edit: set JWT secrets and DB credentials
npm install
npm run dev               # http://localhost:4000  (health: GET /health)
```

### Demo dataset

After schema + core seed:

```bash
cd backend
npm run seed
```

**Dummy credentials** (all use password `Password123!` after `npm run seed`):

| Role | Email | Use for |
| --- | --- | --- |
| Super admin | `superadmin@platform.local` | Cross-tenant / platform console |
| Tenant admin | `admin@wefundyourfuture.in` | Tenant + event management, `/console/t` |
| Event manager | `events@wefundyourfuture.in` | Same tenant; `EVENT_MANAGER` role |
| Student | `student.demo@example.com` | Public flows / registration tests |

**Demo URLs** (after `npm run seed`): tenant `wefundyourfuture`, event `virtual-education-loan-expo-india`.

- Tenant hub: `http://localhost:3000/t/wefundyourfuture`
- Event landing: `http://localhost:3000/t/wefundyourfuture/e/virtual-education-loan-expo-india`
- Spatial venue: `http://localhost:3000/t/wefundyourfuture/e/virtual-education-loan-expo-india/spatial`
- Sign-in: `http://localhost:3000/auth/login`

## Frontend setup

```bash
cd frontend
cp ../.env.example .env.local   # set NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
npm install
npm run dev                       # http://localhost:3000
```

Try: `http://localhost:3000/t/wefundyourfuture`

### Frontend troubleshooting

If dev or build fails with a missing `.next` chunk (for example `Cannot find module './vendor-chunks/next.js'`), the build output is usually stale or incomplete. From `frontend/` run `npm run clean` (deletes `.next`), then start again with `npm run dev` or `npm run build`.

**Browser shows “Failed to fetch” (or login/API never works):** the frontend could not reach the API (not the same as a 401/403 from the server).

1. Start the API: `cd backend && npm run dev` — confirm `GET http://localhost:4000/health` returns `{"ok":true}` in the browser or curl.
2. Set `frontend/.env.local`: `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1` — restart `npm run dev` after changing env (Next inlines this at build/start).
3. **CORS:** `backend/.env` `CORS_ORIGIN` must include the exact origin you use in the address bar (e.g. `http://localhost:3000` *or* `http://127.0.0.1:3000`). Mixing `localhost` vs `127.0.0.1` without both listed causes fetch to fail. For another host (LAN IP), add it to `CORS_ORIGIN` as a comma-separated entry.

## API surface

All routes are under ` /api/v1 ` as specified (auth, admin, tenant, events tree, partners, speakers, media, tracking, public reads, etc.). See `backend/src/routes/v1.routes.ts` for wiring.

## Security notes

- Use strong JWT secrets and HTTPS in production (`COOKIE_SECURE=true` with TLS).
- CORS is configurable via `CORS_ORIGIN` (comma-separated).
- Rate limits are applied on selected auth/tracking/registration/lead routes.
- This repo scaffold is intended as a foundation—run your own threat modeling, penetration testing, and secret management.

## Phase-2 readiness (intentional placeholders)

Architecture leaves room for realtime occupancy, slot booking, queues, WhatsApp, email automation, and calendar sync without breaking tenant isolation.

## License

Proprietary / internal use unless you add your own license.
