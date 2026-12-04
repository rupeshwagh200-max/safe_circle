# SafeCircle — API Contract (`/api/v1`)

All responses use `{ success: true, data: ... }` or `{ success: false, message, code, errors? }`.
Protected endpoints require `Authorization: Bearer <token>`.

## Health & Public Metadata
- `GET /api/v1/health` — Auth: Public. Returns service status, storage mode (`mongodb`/`memory`), Redis status, incident simulation flag, and pilot hours.
- `GET /api/v1/public/helplines` — Auth: Public. Returns `Active` helpline directory entries.
- `GET /api/v1/public/config` — Auth: Public. Returns enabled `supportedLanguages`, `supportedTopics`, `maxSessionMinutes`, `pilotHours`.

## Authentication & Onboarding
- `POST /api/v1/auth/otp/send` — Auth: Public (rate-limited). Body: `{ identifier }`. Dispatches OTP (pilot returns masked notice; never reveals internal secret in prod).
- `POST /api/v1/auth/otp/verify` — Auth: Public (rate-limited, lockout after 5 failures). Body: `{ identifier, otp, ageConsentAccepted: true, role?: 'talker' | 'listener-applicant' }`. Returns `{ token, user, consentRecordedAt }`.
- `POST /api/v1/auth/staff/mfa` — Auth: Public (rate-limited). Body: `{ role: 'trust-safety-admin' | 'operations-admin' | 'listener-reviewer' | 'analyst', mfaCode, identifier? }`. Returns `{ token, user }`.
- `POST /api/v1/auth/recovery` — Auth: Public. Body: `{ identifier }`. Always returns generic 200 message (never confirms account existence).
- `POST /api/v1/auth/recovery/confirm` — Auth: Public (rate-limited). Body: `{ token }`. Validates single-use recovery token and returns `{ token, user }`.
- `POST /api/v1/auth/logout` — Auth: Authenticated. Revokes JWT `jti` and records sign-out audit event.

## Users & Privacy
- `GET /api/v1/users/me` — Auth: Authenticated. Returns sanitized own profile (`UserAccount`).
- `GET /api/v1/users/me/export` — Auth: Authenticated. Generates own data export package (`account`, `supportRequests`, `sessions`, `privacyRequests`).
- `PATCH /api/v1/users/me/preferences` — Auth: Authenticated. Body: `{ preferredLanguages: string[], matchAlertsEnabled: boolean }`.
- `POST /api/v1/users/me/pseudonym/regenerate` — Auth: Authenticated. Assigns a new unique pseudonym; returns updated `UserAccount`.
- `GET /api/v1/users/me/privacy-requests` — Auth: Authenticated (own).
- `POST /api/v1/users/me/privacy-requests` — Auth: Authenticated. Body: `{ type: 'Export' | 'Deletion' }`. Automatically applies `Lawful Retention Hold` if unresolved `SafetyCase` references user's pseudonym.

## Support Requests & Matching
- `GET /api/v1/support-requests/active` — Auth: Authenticated (`talker`+). Returns caller's active `Pending` request.
- `POST /api/v1/support-requests` — Auth: `talker` (Active account). Body: `{ moodCheck?: { moods, privateNote }, language, topic }`. Rejects `Restricted`/`Suspended` accounts.
- `DELETE /api/v1/support-requests/:id` — Auth: Owner (`talker`). Idempotent cancellation (`FR-CORE-04`).
- `GET /api/v1/matching/offers` — Auth: `approved-listener` (or `operations-admin`). Returns limited-context `Offered` requests (strips `moodCheck.privateNote` and `contactIdentifier`).
- `POST /api/v1/matching/offers/:requestId/accept` — Auth: `approved-listener`. Enforces `listenerConcurrencyLimit` (`409 Conflict` if reached). Creates `ChatSession`.
- `POST /api/v1/matching/offers/:requestId/decline` — Auth: `approved-listener`. Returns request to queue without penalty.

## Chat Sessions & Feedback
- `GET /api/v1/sessions` — Auth: Authenticated. Returns sessions where caller is `talkerPseudonym` or `listenerPseudonym`.
- `GET /api/v1/sessions/:id` — Auth: Session participant only (`403` otherwise).
- `POST /api/v1/sessions/:id/messages` — Auth: Session participant. Body: `{ text, clientMessageId? }`. Supports `clientMessageId` idempotency; rejects if `state === 'Ended'`.
- `POST /api/v1/sessions/:id/end` — Auth: Session participant. Marks `Ended` (irreversible) and awards +20 non-monetary points once per unique `sessionId`.
- `POST /api/v1/sessions/:id/feedback` — Auth: Session participant (`Ended` session). Body: `{ skipped?: boolean, helpful?: boolean, rating?: number, comment?: string }`. Prevents duplicate helpful counts.

## Listener Training, Availability & Points
- `GET /api/v1/listeners/applications/me` — Auth: Authenticated (`listener-applicant` / `approved-listener`).
- `POST /api/v1/listeners/applications` — Auth: Authenticated. Body: `{ languages, topics, availabilityWindow, motivationSummary, modulesCompleted, answers: { q1, q2, q3 } }`. Server grades quiz (must be 3/3 + modulesCompleted to transition to `Pending`).
- `GET /api/v1/listeners/availability` — Auth: `approved-listener`. Returns `{ online, concurrencyLimit, activeSessionCount }`.
- `PATCH /api/v1/listeners/availability` — Auth: `approved-listener`. Body: `{ online: boolean }`.
- `GET /api/v1/listeners/points` — Auth: `approved-listener`. Returns `{ totalPoints, entries }`.

## Trust & Safety Cases
- `POST /api/v1/safety-cases` — Auth: Authenticated (`talker`, `approved-listener`). Body: `{ sessionId, reportedPseudonym, category, details? }`. Deduplicates open cases matching `(sessionId, category)`.
- `GET /api/v1/safety-cases` — Auth: `trust-safety-admin` (or `operations-admin`? Restricted: `analyst` and `listener-reviewer` receive `403` and audit log entry). Query: `?severity=High|Medium&status=Open|Triaged|Investigating|Resolved`.
- `GET /api/v1/safety-cases/:id` — Auth: `trust-safety-admin`. Logs `Permitted case evidence inspected` audit event.
- `PATCH /api/v1/safety-cases/:id` — Auth: `trust-safety-admin`. Body: `{ action: 'assign' | 'escalate' | 'suspend' | 'resolve', reason }`. `suspend` & `resolve` require non-empty `reason`.

## Admin Operations, Directory, Config & Audit
- `GET /api/v1/admin/metrics` — Auth: `operations-admin`, `trust-safety-admin`, `listener-reviewer`, `analyst`. Returns aggregate counts only (zero message transcripts).
- `GET /api/v1/admin/listener-applications` — Auth: `operations-admin`, `listener-reviewer`, `trust-safety-admin`. (`analyst` forbidden or read-only aggregate per role rules).
- `POST /api/v1/admin/listener-applications/:id/review` — Auth: `operations-admin`, `listener-reviewer`. Body: `{ decision: 'Approved' | 'Rejected', reason? }`.
- `GET /api/v1/admin/accounts` — Auth: `operations-admin`, `trust-safety-admin`. Returns pseudonymized directory (masks/omits `contactIdentifier`).
- `PATCH /api/v1/admin/accounts/:id/status` — Auth: `operations-admin`, `trust-safety-admin`, `support-admin`, `platform-super-admin`. Body: `{ status: 'Active' | 'Restricted' | 'Suspended', reason }`.
- `PATCH /api/v1/admin/accounts/:id/role` — Auth: `platform-super-admin`. Body: `{ role: 'talker' | 'listener-applicant' | 'approved-listener', reason }`.
- `GET /api/v1/admin/privacy-requests` — Auth: `operations-admin`, `trust-safety-admin`, `support-admin`, `platform-super-admin`.
- `PATCH /api/v1/admin/privacy-requests/:id` — Auth: `operations-admin`, `trust-safety-admin`, `platform-super-admin`. Enforces `Lawful Retention Hold`.
- `GET /api/v1/admin/audit-logs` — Auth: `operations-admin`, `trust-safety-admin`. Read-only paginated/filtered list.
- `GET /api/v1/admin/helplines` — Auth: `operations-admin`, `trust-safety-admin`.
- `POST /api/v1/admin/helplines` — Auth: `operations-admin`, `trust-safety-admin`. Body: `{ id?, jurisdiction, name, source, number, hours, isEmergency?, status? }`.
- `PATCH /api/v1/admin/config` — Auth: `operations-admin`. Updates languages, topics, `listenerConcurrencyLimit`, `maxSessionMinutes`, `incidentSimulationActive`.

## WebSocket (`/ws?token=<jwt>&sessionId=<id>`)
- Auth: Valid JWT in query string or `Sec-WebSocket-Protocol`; server verifies user is a participant of `sessionId`.
- Client -> Server: `{ type: 'chat:send', text, clientMessageId }`
- Server -> Client: `{ type: 'chat:message', message }` | `{ type: 'session:ended', session }` | `{ type: 'error', message, code }`
