# PROJECT MEMORY

## Current State
- **Backend status:** Complete MVP backend implemented in `backend/src/` and verified (lint, build, live server boot, and all integration test suites passing).
- **Current module:** Final verification complete.
- **Current implementation phase:** Phase 1 Controlled MVP Backend Complete.

## Completed
- `/docs` AI Context System (15 files including `MEMORY.md`, `API_CONTRACT.md`, `DATABASE.md`, `SECURITY.md`, `BUSINESS_RULES.md`, `TESTING.md`, `DEPLOYMENT.md`).
- Express + TypeScript + WebSocket (`ws`) modular monolith under `backend/src/` with MongoDB (Mongoose) + Redis (`ioredis` Pub/Sub) repositories and automatic in-memory fallback.
- Auth (OTP + 18+ consent, 5-attempt lockout, JWT `jti` revocation on logout, Staff MFA, single-use recovery confirm).
- Users & Privacy (identity isolation, preferences, pseudonym regeneration, data export package, `Lawful Retention Hold` enforcement).
- Support Requests & Atomic Matching (limited context, topic/language ranking, concurrency limit, atomic claim, background expiry worker).
- Private 1:1 Chat (REST + `/ws` Pub/Sub, `clientMessageId` idempotency, irreversible close, single feedback & +20 points ledger).
- Listener Training, Quiz Grading, Availability & Points.
- Trust & Safety (report deduplication, least-privilege RBAC across all Section 15 roles, audit rationale checks).
- Immutable Audit Trail, De-identified Section 17 Analytics, Helplines & Platform Config.
- Frontend integration (`src/lib/apiClient.ts`, `SafeCircleContext.tsx`, `vite.config.ts`).

## In Progress
- None (ready for production DB/Redis env wiring and deployment).

## Important Decisions
- TypeScript in `backend/` matching root `tsconfig.json` (`DEC-001`).
- Dual Repository Pattern (MongoDB/Redis + automatic in-memory fallback) (`DEC-002`).
- Passwordless OTP + Staff MFA + HS256 JWT with `jti` revocation (`DEC-003`).
- Standardized `/api/v1` envelopes (`DEC-004`) and `ws` `/ws` real-time hub (`DEC-005`).

## Important Constraints
- Never expose `contactIdentifier` in peer, matching, chat, or admin directory DTOs (`FR-USER-02`).
- Never place message text, direct identifiers, or detailed mood notes in analytics or logs (`FR-ADM-03`, Section 17).
- Non-clinical, non-emergency service (`FR-SAFE-05`); points are strictly non-monetary (`FR-REWARD-01`).
- Audit events are append-only (`FR-ADM-04`).

## Known Issues
- Live MongoDB and Redis daemons are not running in this local workspace; tests and local fallback use `MemoryStore` + `InMemoryPubSub` until `MONGODB_URI` and `REDIS_URL` are configured.

## Next Actions
- Configure production `MONGODB_URI`, `REDIS_URL`, `JWT_SECRET`, and `OTP_HMAC_SECRET` in deployment environment.
- Push updated backend + docs to GitHub.

## Important Files
- `backend/src/app.ts`, `backend/src/server.ts` — Express app & HTTP+WS bootstrap + background worker.
- `backend/src/repositories/` — `storeInterface.ts`, `memoryStore.ts`, `mongoStore.ts`, `seed.ts`.
- `backend/src/middlewares/authMiddleware.ts` — JWT verification, `jti` revocation check, least-privilege RBAC.
- `backend/src/services/` — `authService.ts`, `userService.ts`, `matchingChatService.ts`, `listenerService.ts`, `safetyService.ts`, `adminService.ts`, `auditService.ts`, `analyticsService.ts`.
- `backend/src/jobs/backgroundWorker.ts` — Stale request expiry & auth artifact cleanup.
- `backend/src/integrations/websocketHub.ts` — Isolated 1:1 WebSocket gateway.
