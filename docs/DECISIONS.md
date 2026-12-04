# SafeCircle — Architecture Decision Log

## DEC-001
- **Decision:** Implement the backend in TypeScript inside `backend/` using Node.js, Express, `ws`, Zod, and `tsx`.
- **Why:** The existing repository already uses TypeScript (`tsconfig.json`, `src/types/safecircle.ts`), `express`, `dotenv`, and `tsx`. Sharing domain conventions prevents type drift between frontend and backend.
- **Alternatives considered:** Plain JavaScript (`backend/src/*.js`); Fastify.
- **Impact:** Strong compile-time contracts (`tsc --noEmit`), clean Vitest + Supertest integration, consistent with existing `package.json`.
- **Date:** 2026-12-04

## DEC-002
- **Decision:** Use the Repository Pattern with Mongoose (MongoDB) + `ioredis` (Redis) adapters AND an automatic in-memory fallback store when `MONGODB_URI` / `REDIS_URL` are not set.
- **Why:** `AdminOperationsPage.tsx` specifies MongoDB & Redis stores + Redis Pub/Sub for production, while local development and automated CI test environments may not have MongoDB/Redis daemons running.
- **Alternatives considered:** SQLite only; requiring Docker/MongoDB to run any test.
- **Impact:** Production deployments use MongoDB/Redis seamlessly; local dev and Vitest suites run instantaneously with zero external setup.
- **Date:** 2026-12-04

## DEC-003
- **Decision:** Use passwordless OTP (6-digit code) + 18+ consent for members and 6-digit MFA for staff, issuing signed HS256 JWTs (`accessToken`), with `crypto.scryptSync` / HMAC-SHA256 hashing for OTP/MFA codes.
- **Why:** Matches `AuthOnboardingPage.tsx` flows (`handleSendCode`, `handleVerify`, `handleStaffSignIn`, `handleRecoverySubmit`) without introducing unnecessary password complexity or extra hashing packages.
- **Alternatives considered:** Cookie sessions; bcrypt passwords.
- **Impact:** Stateless API auth compatible with both REST headers (`Authorization: Bearer <token>`) and WebSocket handshake (`?token=`).
- **Date:** 2026-12-04

## DEC-004
- **Decision:** Standardize all REST endpoints under `/api/v1` with `{ success: true, data }` and `{ success: false, message, code, errors? }` envelopes.
- **Why:** Satisfies Master Prompt API Design Rules (Section 20) and Error Handling rules (Section 12) consistently across all endpoints.
- **Alternatives considered:** Unwrapped raw payloads.
- **Impact:** Uniform frontend API client handling and predictable error parsing.
- **Date:** 2026-12-04

## DEC-005
- **Decision:** Use `ws` on the same HTTP server (`/ws`) for real-time 1:1 session messaging, backed by an internal Pub/Sub interface (in-memory EventEmitter or Redis Pub/Sub).
- **Why:** Lightweight, zero protocol overhead, shares the HTTP server port for easy deployment, and preserves the exact `AdminOperationsPage.tsx` Redis Pub/Sub + WebSocket architecture.
- **Alternatives considered:** Socket.IO; REST polling only.
- **Impact:** Supports real-time message delivery, disconnect/reconnect idempotency, and horizontal scaling.
- **Date:** 2026-12-04
