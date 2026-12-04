# SafeCircle — System Architecture

Derived from `AdminOperationsPage.tsx` (Service Health & Production Topology) and `src/` modules.

## High-Level Topology

```text
React Frontend (Vite / SPA)
   │  REST (/api/v1/*) + WebSocket (/ws)
   ▼
Edge / Reverse Proxy (TLS 1.3 / Cloudflare WAF in prod)
   │
   ▼
Express API + WebSocket Server (backend/src/app.ts, server.ts)
   ├── Middlewares: Helmet, CORS, Rate Limiter, Request Logger, JWT Auth, RBAC, Zod Validator, Error Handler
   ├── Routes -> Controllers -> Services -> Repositories
   └── WebSocket Chat Hub (1:1 session room isolation + Redis Pub/Sub adapter)
   │
   ▼
Data & State Layer (Repository Pattern)
   ├── MongoDB (Mongoose): Users, SupportRequests, ChatSessions, ListenerApplications, SafetyCases,
   │                       PointsLedger, PrivacyRequests, Helplines, PlatformConfig, AuditEvents (WORM)
   ├── Redis (ioredis): Listener online presence, matching queue notifications, WebSocket Pub/Sub, OTP/rate-limit state
   └── In-Memory Fallback Store: Automatic zero-config adapter when MONGODB_URI / REDIS_URL are omitted (local dev/tests)
```

## Request Data Flow

```text
Client Request
   ↓
Rate Limit / Security Headers / JSON Parser
   ↓
Route (/api/v1/...)
   ↓
Auth Middleware (JWT verify) -> RBAC Middleware -> Zod Validation Middleware
   ↓
Controller (extract req params/user, call service, set HTTP status)
   ↓
Service (enforce business rules, ownership checks, audit emission)
   ↓
Repository (MongoDB / Redis / In-Memory persistence)
   ↓
Response (or centralized Error Middleware)
```

## Key Architectural Guarantees
1. **Identity Isolation:** `contactIdentifier` is stored only on `UserAccount` and stripped from peer, chat, queue, and analyst DTOs.
2. **1:1 Session Isolation:** WebSocket subscriptions and REST chat endpoints verify that the authenticated user's pseudonym matches `talkerPseudonym` or `listenerPseudonym` (or permitted staff role for safety evidence summaries only).
3. **Append-Only Audit Trail:** `AuditEvent` repository exposes `append()` and `list()` only — no update or delete operations exist.
4. **Deployment:** Single Node.js process serving REST API + WebSocket upgrade; horizontally scalable via Redis Pub/Sub when `REDIS_URL` is configured.
