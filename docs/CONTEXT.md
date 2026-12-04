# SafeCircle — Project Context

- **Project name:** SafeCircle
- **Project purpose:** Anonymous peer-to-peer emotional support web platform for adults aged 18+, connecting Talkers with trained, approved volunteer Listeners in private, text-only sessions using system-generated pseudonyms (non-clinical, non-emergency).
- **Target users & roles:**
  - `guest` (unauthenticated visitor viewing landing info & verified helplines)
  - `talker` (authenticated 18+ member requesting and participating in support sessions)
  - `listener-applicant` (authenticated member completing training modules & quiz for review)
  - `approved-listener` (admin-approved volunteer toggling availability, accepting/declining offers, earning non-monetary points)
  - `trust-safety-admin` (MFA-verified staff triaging safety cases, inspecting permitted evidence, suspending accounts)
  - `operations-admin` (MFA-verified staff reviewing listener applications, managing accounts/privacy queue, configuring languages/topics/limits/helplines)
  - `listener-reviewer` (MFA-verified staff reviewing listener applications only; denied safety queue)
  - `analyst` (MFA-verified staff viewing aggregate non-transcript metrics only; read-only)
- **Core modules:**
  1. Auth, OTP/MFA Verification, Consent & Pseudonymous User Identity
  2. Preferences, Privacy Requests (Export / Deletion with Lawful Retention Hold) & Account Governance
  3. Mood Reflection, Support Request Queue & 1:1 Listener Matching
  4. Private Text-Only Chat (REST + WebSocket) & Post-Session Feedback
  5. Listener Training, Quiz, Approval Workflow, Availability & Non-Monetary Points Ledger
  6. Trust & Safety Reporting (with Deduplication), Case Queue & Immutable Append-Only Audit Trail
  7. Platform Config (Languages, Topics, Limits, Incident Flag), Verified Helplines & Health Monitoring
- **Technology stack:**
  - Frontend: React 19, Vite 8, TypeScript, Tailwind CSS v4
  - Backend: Node.js, TypeScript, Express, WebSocket (`ws`), Zod validation, JWT (`jsonwebtoken`)
  - Data stores: MongoDB (Mongoose) + Redis (`ioredis` Pub/Sub) with in-memory repository fallback for zero-dependency local dev/testing
- **Backend architecture:** Layered REST (`/api/v1`) + WebSocket (`/ws`) modular architecture (`routes -> controllers -> services -> repositories -> models/stores`).
- **Authentication strategy:** Passwordless OTP verification + 18+ consent v1.0 for members; MFA 6-digit verification for privileged staff; JWT bearer tokens (`accessToken`) with server-derived identity.
- **Authorization strategy:** Least-privilege RBAC middleware + strict object-level ownership checks + identity isolation (contact identifiers never exposed in peer/chat DTOs).
- **Current implementation status:** Frontend UI complete (in-memory state in `src/context/SafeCircleContext.tsx`); backend documentation and incremental module implementation starting.
- **Current development phase:** Phase 1 — Backend Architecture, Documentation & Incremental Implementation.
- **Important constraints:**
  - Never expose `contactIdentifier` (email/phone) in peer, chat, or public DTOs (`FR-USER-02`).
  - Never expose private chat transcripts in aggregate operations/analyst endpoints (`FR-ADM-03`).
  - SafeCircle is non-clinical and non-emergency; never store diagnostic scores or claim emergency dispatch (`FR-SAFE-05`).
  - Audit trail is append-only (`FR-ADM-04`).
