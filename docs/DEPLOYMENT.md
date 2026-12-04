# SafeCircle — Deployment & Operations

## Environment Variables (`backend/.env.example`)
- `PORT` (default `4000`)
- `NODE_ENV` (`development` | `production` | `test`)
- `CORS_ORIGIN` (comma-separated allowed origins, e.g. `http://localhost:3000`)
- `JWT_SECRET` (required in production; >= 32 chars)
- `JWT_EXPIRES_IN` (default `12h`)
- `OTP_HMAC_SECRET` (required in production)
- `DEMO_OTP_CODE` (optional dev/pilot override, e.g. `482910`; disabled in strict prod unless explicitly set)
- `DEMO_STAFF_MFA_CODE` (optional dev/pilot override, e.g. `739201`)
- `MONGODB_URI` (optional; if omitted, uses in-memory store for local dev/testing)
- `REDIS_URL` (optional; if omitted, uses in-memory Pub/Sub & rate-limit store)
- `PILOT_HOURS` (default `09:00 – 23:00 IST (Staffed Pilot)`)

## Commands
- Install backend deps: `npm --prefix backend install`
- Dev server: `npm --prefix backend run dev`
- Typecheck: `npm --prefix backend run lint`
- Build: `npm --prefix backend run build`
- Start prod: `npm --prefix backend start`
- Run tests: `npm --prefix backend test`

## Health & Observability
- `GET /api/v1/health` returns `{ status: 'ok' | 'degraded', storage, redis, uptimeSeconds, incidentSimulationActive }`.
- Structured JSON request/error logs omit PII, tokens, OTPs, and private chat message text.
- Backup targets (per `AdminOperationsPage.tsx`): RPO <= 24h, RTO <= 8h.
