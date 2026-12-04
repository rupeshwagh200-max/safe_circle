# SafeCircle — Validation Rules

All untrusted payloads (`body`, `params`, `query`) are validated with Zod schemas in `backend/src/validators/`.

- **Auth & Consent:**
  - `identifier`: trimmed non-empty string, 3–254 chars (email or phone format).
  - `otp` / `mfaCode`: string matching `/^\d{6}$/`.
  - `ageConsentAccepted`: literal `true` required for member OTP sign-in.
  - `role`: enum (`talker`, `listener-applicant` for members; `trust-safety-admin`, `operations-admin`, `listener-reviewer`, `analyst` for staff MFA).
- **Preferences & Privacy:**
  - `preferredLanguages`: non-empty string array (`min(1)`), each matching enabled platform languages.
  - `matchAlertsEnabled`: boolean.
  - `privacyRequest.type`: enum `'Export' | 'Deletion'`.
- **Support Request:**
  - `language`: non-empty string matching an enabled language in `PlatformConfig`.
  - `topic`: non-empty string matching an enabled topic in `PlatformConfig`.
  - `moodCheck.moods`: optional string array (max 10 items, each <= 40 chars).
  - `moodCheck.privateNote`: optional string (max 1000 chars).
- **Chat & Feedback:**
  - `text`: trimmed non-empty string, 1–2000 chars.
  - `clientMessageId`: optional string (max 100 chars).
  - `feedback`: `{ skipped?: boolean, helpful?: boolean, rating?: int 1..5, comment?: string max 1000 }`.
- **Listener Application:**
  - `languages`: non-empty string array.
  - `availabilityWindow`: trimmed string 3–120 chars.
  - `motivationSummary`: trimmed string 10–1000 chars.
  - `modulesCompleted`: boolean (`true` required to submit for review).
  - `answers`: `{ q1: string, q2: string, q3: string }`.
- **Safety Case & Admin:**
  - `category`: enum of approved safety categories (`Boundary violation or clinical advice`, `Harassment or disrespectful language`, `Requesting personal contact details`, `Urgent safety concern`).
  - `details`: optional string max 2000 chars.
  - `safetyCase.action`: `'assign' | 'escalate' | 'suspend' | 'resolve'`; non-empty `reason` (max 1000 chars) required for `suspend` and `resolve`.
  - `helpline`: `{ name (2..120), number (2..30), source (2..200), jurisdiction?, hours?, isEmergency?, status? }`.
  - `sessionLimits`: `listenerConcurrencyLimit` int `1..3`, `maxSessionMinutes` int `15..120`.
