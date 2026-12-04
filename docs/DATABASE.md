# SafeCircle — Database Design

Matches `src/types/safecircle.ts` and `AdminOperationsPage.tsx` (MongoDB + Redis topology).

## MongoDB Collections

1. **`users` (`UserAccount`)**
   - `id` (string, unique index), `pseudonym` (string, unique index), `contactIdentifier` (string, unique index, excluded from peer/public DTOs), `role` (enum `UserRole`), `status` (`Active` | `Restricted` | `Suspended`), `consentVersion`, `consentTimestamp`, `preferredLanguages` (`string[]`), `matchAlertsEnabled` (boolean), `securityNoticesEnabled` (boolean, always true), `listenerOnline` (boolean, default false), `createdAt`, `updatedAt`.
2. **`support_requests` (`SupportRequest`)**
   - `id` (string, unique index), `talkerPseudonym` (string, indexed), `topic` (string), `language` (string), `chatMode` (`'Private text-only'`), `status` (`Pending` | `Offered` | `Matched` | `Cancelled` | `Expired`, indexed), `moodCheck` (`{ moods: string[], privateNote: string, recordedAt: string }` — `privateNote` never exposed to listeners), `createdAt` (ISO/display), `waitingDisplay`.
3. **`chat_sessions` (`ChatSession`)**
   - `id` (string, unique index), `requestId` (string, indexed), `talkerPseudonym` (string, indexed), `listenerPseudonym` (string, indexed), `language`, `topic`, `startedAt`, `dateLabel`, `durationMinutes`, `state` (`Active` | `Ended`, indexed), `endedBy` (`Talker` | `Listener`), `messages` (embedded array of `ChatMessage` with optional `clientMessageId` for idempotency), `feedback` (`{ helpful, rating, comment, submittedAt }`), `feedbackSkipped` (boolean), `pointsAwarded` (boolean).
4. **`listener_applications` (`ListenerApplication`)**
   - `id` (string, unique index), `userId` (string, indexed), `pseudonym` (string, indexed), `languages` (`string[]`), `topics` (`string[]`), `availabilityWindow`, `motivationSummary`, `trainingCompleted` (boolean), `trainingVersion`, `quizScore`, `quizTotal`, `quizPassed` (boolean), `status` (`Draft` | `Pending` | `Approved` | `Rejected`, indexed), `submittedAt`, `decisionReason`, `reviewedBy`, `reviewedAt`.
5. **`safety_cases` (`SafetyCase`)**
   - `id` (string, unique index), `sessionId` (string, indexed), `reporterPseudonym` (string), `reportedPseudonym` (string, indexed), `category` (string), `severity` (`High` | `Medium` | `Low`, indexed), `status` (`Open` | `Triaged` | `Investigating` | `Resolved`, indexed), `reportedAt`, `assignedTo`, `details`, `evidenceSummary`, `resolutionNote`, `slaTarget`, `duplicateCount` (number).
   - **Compound Index:** `{ sessionId: 1, category: 1, status: 1 }` for deduplicating active reports.
6. **`points_ledger` (`PointsLedgerEntry`)**
   - `id` (string, unique index), `listenerPseudonym` (string, indexed), `sessionId` (string, sparse unique index per listener to guarantee one award per unique session), `description`, `date`, `points` (number).
7. **`audit_events` (`AuditEvent`) — Append-Only WORM**
   - `id` (string, unique index), `actor`, `role`, `action`, `target`, `reason`, `timestamp`, `createdAt` (indexed descending).
   - No update or delete methods exposed in repository.
8. **`privacy_requests` (`PrivacyRequest`)**
   - `id` (string, unique index), `type` (`Export` | `Deletion`), `pseudonym` (string, indexed), `status` (`Queued` | `Lawful Retention Hold` | `Completed`), `createdAt`, `note`.
9. **`helplines` (`HelplineEntry`)**
   - `id` (string, unique index), `jurisdiction`, `name`, `source`, `number`, `hours`, `isEmergency` (boolean), `lastReviewed`, `owner`, `status` (`Active` | `Review due` | `Retired`).
10. **`platform_config` (`PlatformConfig`)**
    - Singleton key `'default'`: `supportedLanguages`, `supportedTopics`, `listenerConcurrencyLimit`, `maxSessionMinutes`, `pilotHours`, `incidentSimulationActive`.

## Redis Keys / Channels
- `otp:<identifierHash>` (TTL 5m): hashed OTP + attempt counter.
- `ratelimit:auth:<key>` (TTL 15m): brute-force attempt tracking.
- `ws:session:<sessionId>` (Pub/Sub channel): cross-instance chat broadcast.
- `presence:listeners` (Set): online approved listener pseudonyms.

## Soft Deletion & Retention
- Account deletion requests create a `PrivacyRequest` and check open `SafetyCase` records. If an active safety investigation exists, status is set to `Lawful Retention Hold`; otherwise `Queued` for scheduled purge while preserving immutable `AuditEvent` records with pseudonymized identifiers.
