# SafeCircle — Changelog

## [2026-12-04]

### Added
- Created `/docs` AI Context System (15 docs including `MEMORY.md`).
- Implemented modular TypeScript Express + WebSocket (`ws`) backend under `backend/src/` with MongoDB (Mongoose) + Redis (`ioredis` Pub/Sub) repositories and automatic in-memory fallback.
- Implemented Auth (OTP + 18+ consent, 5-attempt lockout, `jti` logout revocation, Staff MFA, recovery confirm), Users & Privacy (identity isolation, data export, `Lawful Retention Hold` enforcement), Support Requests & Atomic Matching, Private Chat (REST + WebSocket + idempotency), Listener Training/Quiz/Points, Trust & Safety Queue (deduplication + Section 15 RBAC roles), Immutable Audit Trail, Section 17 De-identified Analytics, Background Worker, and Admin Operations/Helplines/Config.
- Added integration test suites in `backend/tests/integration/` and wired frontend API sync (`src/lib/apiClient.ts`, `SafeCircleContext.tsx`, `vite.config.ts`).
