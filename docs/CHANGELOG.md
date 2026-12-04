# SafeCircle — Changelog

## [2026-12-04]

### Added
- Created `/docs` AI Context System (14 architecture, contract, database, security, validation, and decision docs).
- Implemented modular TypeScript Express + WebSocket (`ws`) backend under `backend/src/` with MongoDB (Mongoose) + Redis (`ioredis` Pub/Sub) repositories and automatic in-memory fallback.
- Implemented Auth (OTP + 18+ consent, 5-attempt lockout, Staff MFA, non-enumerating recovery), Users & Privacy (identity isolation, Lawful Retention Hold), Support Requests & Matching, Private Chat (REST + WebSocket + idempotency), Listener Training/Quiz/Points, Trust & Safety Queue (deduplication + RBAC), Immutable Audit Trail, and Admin Operations/Helplines/Config.
- Added integration test suite in `backend/tests/integration/` covering all modules.
- Added `src/lib/apiClient.ts`, Vite `/api` + `/ws` proxy config, and `SafeCircleContext.tsx` API synchronization.
