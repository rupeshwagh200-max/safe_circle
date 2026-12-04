# SafeCircle — Business Rules

All rules enforced server-side in Services:

- **BR-001 (18+ Consent Gate):** No member session token is issued unless `ageConsentAccepted === true`; `consentVersion` (`v1.0`) and `consentTimestamp` are persisted and audit-logged.
- **BR-002 (Identity Isolation / FR-USER-02):** `contactIdentifier` is strictly isolated from peer, matching, chat, and operations views. Only system-generated pseudonyms appear in requests, sessions, safety reports, and admin tables.
- **BR-003 (Brute-Force Lockout):** More than 5 consecutive invalid OTP or MFA verification attempts lock authentication for the identifier/window with HTTP `429`.
- **BR-004 (Suspended/Restricted Account Guard):** `Suspended` accounts cannot create support requests, accept offers, or send chat messages (`403 Forbidden`).
- **BR-005 (Non-Diagnostic Mood Check / FR-SAFE-05):** Mood check records (`moods`, `privateNote`) are optional personal reflections, never scored clinically, and `privateNote` is never exposed to volunteer listeners.
- **BR-006 (Idempotent Cancellation / FR-CORE-04):** Cancelling an already-cancelled or non-existent pending request returns cleanly without side effects or creating a chat session.
- **BR-007 (Listener Approval & Concurrency / FR-LIST-03, FR-MATCH-02):** Only `approved-listener` accounts can toggle availability or accept offers. Accepting an offer fails (`409`) if the listener already has `>= config.listenerConcurrencyLimit` `Active` sessions. Declining an offer carries zero penalty and returns the request to the queue.
- **BR-008 (Irreversible Session End / FR-CHAT-03):** Once a `ChatSession` transitions to `Ended`, it cannot be reopened and all subsequent message sends are rejected (`409 Conflict`).
- **BR-009 (Message Idempotency):** Retrying a message with the same `clientMessageId` updates/returns the existing message without creating duplicates.
- **BR-010 (Single Feedback & Points Award / FR-FEED-01, FR-REWARD-01, NFR-REL-01):** Feedback may be recorded once per ended session (preventing double-counting `weeklyHelpfulSessions`). Non-monetary recognition points (+20) are awarded at most once per unique `sessionId` and have zero monetary redemption.
- **BR-011 (Training & Quiz Gate / FR-LIST-02):** Listener applications transition to `Pending` admin review only when `modulesCompleted === true` and quiz score is `3/3` (server-graded from submitted answers).
- **BR-012 (Safety Report Deduplication / FR-FEED-02):** Submitting a safety report for `(sessionId, category)` while an unresolved (`status !== 'Resolved'`) case already exists increments `duplicateCount` and appends follow-up details to the existing case rather than creating duplicates. Urgent safety concern auto-assigns `High` severity (`Triage within 15 min`).
- **BR-013 (Audit Policy on Safety & Account Actions):** Viewing a safety case logs `Permitted case evidence inspected`. Suspending an account or resolving a safety case requires a non-empty `reason` (`400 Bad Request` otherwise).
- **BR-014 (Least-Privilege RBAC / NFR-SEC-01):** `analyst` and `listener-reviewer` are denied access to Safety Case endpoints (`403`) and every denied attempt is written to `AuditEvent`. `analyst` is read-only across all admin operations endpoints and never receives chat message transcripts (`FR-ADM-03`).
- **BR-015 (Lawful Retention Hold / FR-USER-03):** An account `Deletion` request involving a pseudonym referenced in an unresolved `SafetyCase` is placed on `Lawful Retention Hold` rather than `Queued`.
