# SafeCircle — Testing Strategy

- **Test Runner:** Vitest + Supertest (for HTTP API integration tests) and Node `ws` client (for WebSocket isolation tests) inside `backend/tests/`.
- **Storage Mode in Tests:** Tests run against a clean in-memory repository reset per suite/test (`NODE_ENV=test`), avoiding external DB flakiness while testing identical service/repository contracts.
- **Test Priorities:**
  1. **Authentication & Brute-Force Protection:** OTP send/verify, 18+ consent enforcement, 5-attempt lockout (`429`), staff MFA, non-enumerating recovery endpoint.
  2. **Least-Privilege RBAC & Object-Level Authorization:** `analyst` / `listener-reviewer` denied safety queue (`403` + audit log), non-participants denied chat session access (`403`), `contactIdentifier` omitted from peer/offer/admin DTOs.
  3. **Core Business Rules:**
     - Idempotent support request cancellation (`FR-CORE-04`).
     - Listener concurrency limit enforcement (`409 Conflict`, `FR-MATCH-02`).
     - Ended session write rejection (`409`) & message retry idempotency (`clientMessageId`).
     - Single feedback count & single +20 points award per unique `sessionId` (`NFR-REL-01`).
     - Listener quiz server-side grading (`3/3` required) & admin approval unlocking `approved-listener`.
     - Safety report deduplication (`duplicateCount` increment) & `Lawful Retention Hold` on deletion request during active case.
  4. **Validation & Error Formatting:** Consistent `{ success: false, message, code, errors }` envelope across 400/401/403/404/409/422/429 responses.
- **Commands:** `npm --prefix backend test` (unit + integration).
