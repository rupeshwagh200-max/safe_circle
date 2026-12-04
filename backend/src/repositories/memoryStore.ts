import type {
  AnalyticsEvent,
  AuditEvent,
  ChatMessage,
  ChatSession,
  HelplineEntry,
  ListenerApplication,
  PlatformConfig,
  PointsLedgerEntry,
  PrivacyRequest,
  SafetyCase,
  SupportRequest,
  UserAccount,
} from '../models/types.js';
import type {
  OtpChallengeRecord,
  RecoveryChallengeRecord,
  SafeCircleRepository,
} from './storeInterface.js';
import {
  SEED_ACCOUNTS,
  SEED_APPLICATIONS,
  SEED_AUDIT,
  SEED_CONFIG,
  SEED_HELPLINES,
  SEED_LEDGER,
  SEED_PRIVACY_REQUESTS,
  SEED_REQUESTS,
  SEED_SAFETY_CASES,
  SEED_SESSIONS,
} from './seed.js';

function clone<T>(value: T): T {
  return structuredClone(value);
}

export class MemoryStore implements SafeCircleRepository {
  private users: UserAccount[] = [];
  private otpChallenges = new Map<string, OtpChallengeRecord>();
  private recoveryChallenges = new Map<string, RecoveryChallengeRecord>();
  private revokedTokens = new Map<string, number>();
  private analyticsCounts = new Map<string, number>();
  private supportRequests: SupportRequest[] = [];
  private sessions: ChatSession[] = [];
  private applications: ListenerApplication[] = [];
  private pointsLedger: PointsLedgerEntry[] = [];
  private safetyCases: SafetyCase[] = [];
  private privacyRequests: PrivacyRequest[] = [];
  private auditEvents: AuditEvent[] = [];
  private helplines: HelplineEntry[] = [];
  private config: PlatformConfig = clone(SEED_CONFIG);

  async init(): Promise<void> {
    await this.resetForTest();
  }

  async resetForTest(): Promise<void> {
    this.users = clone(SEED_ACCOUNTS);
    this.otpChallenges.clear();
    this.recoveryChallenges.clear();
    this.revokedTokens.clear();
    this.analyticsCounts.clear();
    this.supportRequests = clone(SEED_REQUESTS);
    this.sessions = clone(SEED_SESSIONS);
    this.applications = clone(SEED_APPLICATIONS);
    this.pointsLedger = clone(SEED_LEDGER);
    this.safetyCases = clone(SEED_SAFETY_CASES);
    this.privacyRequests = clone(SEED_PRIVACY_REQUESTS);
    this.auditEvents = clone(SEED_AUDIT);
    this.helplines = clone(SEED_HELPLINES);
    this.config = clone(SEED_CONFIG);
  }

  async findUserById(id: string): Promise<UserAccount | null> {
    const u = this.users.find((x) => x.id === id);
    return u ? clone(u) : null;
  }

  async findUserByContact(contactIdentifier: string): Promise<UserAccount | null> {
    const norm = contactIdentifier.trim().toLowerCase();
    const u = this.users.find((x) => x.contactIdentifier.toLowerCase() === norm);
    return u ? clone(u) : null;
  }

  async findUserByPseudonym(pseudonym: string): Promise<UserAccount | null> {
    const u = this.users.find((x) => x.pseudonym === pseudonym);
    return u ? clone(u) : null;
  }

  async listUsers(): Promise<UserAccount[]> {
    return clone(this.users);
  }

  async createUser(user: UserAccount): Promise<UserAccount> {
    this.users.push(clone(user));
    return clone(user);
  }

  async updateUser(id: string, updates: Partial<UserAccount>): Promise<UserAccount | null> {
    const idx = this.users.findIndex((x) => x.id === id);
    if (idx === -1) return null;
    this.users[idx] = { ...this.users[idx], ...clone(updates) };
    return clone(this.users[idx]);
  }

  async getOtpChallenge(key: string): Promise<OtpChallengeRecord | null> {
    const rec = this.otpChallenges.get(key);
    return rec ? clone(rec) : null;
  }

  async saveOtpChallenge(key: string, record: OtpChallengeRecord): Promise<void> {
    this.otpChallenges.set(key, clone(record));
  }

  async saveRecoveryChallenge(tokenHash: string, record: RecoveryChallengeRecord): Promise<void> {
    this.recoveryChallenges.set(tokenHash, clone(record));
  }

  async consumeRecoveryChallenge(tokenHash: string): Promise<RecoveryChallengeRecord | null> {
    const rec = this.recoveryChallenges.get(tokenHash);
    if (!rec) return null;
    this.recoveryChallenges.delete(tokenHash);
    return clone(rec);
  }

  async revokeToken(jti: string, expiresAtMs: number): Promise<void> {
    this.revokedTokens.set(jti, expiresAtMs);
  }

  async isTokenRevoked(jti: string): Promise<boolean> {
    return this.revokedTokens.has(jti);
  }

  async purgeExpiredAuthArtifacts(nowMs: number): Promise<void> {
    for (const [jti, exp] of this.revokedTokens.entries()) {
      if (exp < nowMs) this.revokedTokens.delete(jti);
    }
    for (const [hash, rec] of this.recoveryChallenges.entries()) {
      if (rec.expiresAt < nowMs) this.recoveryChallenges.delete(hash);
    }
  }

  async listSupportRequests(filter?: {
    status?: SupportRequest['status'];
    talkerPseudonym?: string;
  }): Promise<SupportRequest[]> {
    return clone(
      this.supportRequests.filter((r) => {
        if (filter?.status && r.status !== filter.status) return false;
        if (filter?.talkerPseudonym && r.talkerPseudonym !== filter.talkerPseudonym) return false;
        return true;
      })
    );
  }

  async findSupportRequestById(id: string): Promise<SupportRequest | null> {
    const r = this.supportRequests.find((x) => x.id === id);
    return r ? clone(r) : null;
  }

  async createSupportRequest(req: SupportRequest): Promise<SupportRequest> {
    this.supportRequests.unshift(clone(req));
    return clone(req);
  }

  async updateSupportRequest(
    id: string,
    updates: Partial<SupportRequest>
  ): Promise<SupportRequest | null> {
    const idx = this.supportRequests.findIndex((x) => x.id === id);
    if (idx === -1) return null;
    this.supportRequests[idx] = { ...this.supportRequests[idx], ...clone(updates) };
    return clone(this.supportRequests[idx]);
  }

  async claimSupportRequestForMatch(requestId: string): Promise<SupportRequest | null> {
    const idx = this.supportRequests.findIndex(
      (x) => x.id === requestId && (x.status === 'Offered' || x.status === 'Pending')
    );
    if (idx === -1) return null;
    this.supportRequests[idx] = { ...this.supportRequests[idx], status: 'Matched' };
    return clone(this.supportRequests[idx]);
  }

  async listSessionsForParticipant(pseudonym: string): Promise<ChatSession[]> {
    return clone(
      this.sessions.filter(
        (s) => s.talkerPseudonym === pseudonym || s.listenerPseudonym === pseudonym
      )
    );
  }

  async listAllSessions(): Promise<ChatSession[]> {
    return clone(this.sessions);
  }

  async findSessionById(id: string): Promise<ChatSession | null> {
    const s = this.sessions.find((x) => x.id === id);
    return s ? clone(s) : null;
  }

  async createSession(session: ChatSession): Promise<ChatSession> {
    this.sessions.unshift(clone(session));
    return clone(session);
  }

  async appendMessage(sessionId: string, message: ChatMessage): Promise<ChatSession | null> {
    const idx = this.sessions.findIndex((x) => x.id === sessionId);
    if (idx === -1) return null;
    this.sessions[idx] = {
      ...this.sessions[idx],
      messages: [...this.sessions[idx].messages, clone(message)],
    };
    return clone(this.sessions[idx]);
  }

  async updateSession(id: string, updates: Partial<ChatSession>): Promise<ChatSession | null> {
    const idx = this.sessions.findIndex((x) => x.id === id);
    if (idx === -1) return null;
    this.sessions[idx] = { ...this.sessions[idx], ...clone(updates) };
    return clone(this.sessions[idx]);
  }

  async listApplications(): Promise<ListenerApplication[]> {
    return clone(this.applications);
  }

  async findApplicationById(id: string): Promise<ListenerApplication | null> {
    const app = this.applications.find((a) => a.id === id);
    return app ? clone(app) : null;
  }

  async findApplicationByPseudonym(pseudonym: string): Promise<ListenerApplication | null> {
    const app = this.applications.find((a) => a.pseudonym === pseudonym);
    return app ? clone(app) : null;
  }

  async upsertApplication(app: ListenerApplication): Promise<ListenerApplication> {
    const idx = this.applications.findIndex((a) => a.id === app.id);
    if (idx === -1) {
      this.applications.unshift(clone(app));
    } else {
      this.applications[idx] = clone(app);
    }
    return clone(app);
  }

  async listPointsForListener(pseudonym: string): Promise<PointsLedgerEntry[]> {
    return clone(
      this.pointsLedger.filter(
        (p) => !p.listenerPseudonym || p.listenerPseudonym === pseudonym
      )
    );
  }

  async awardPointsOnce(
    entry: PointsLedgerEntry
  ): Promise<{ created: boolean; entry: PointsLedgerEntry }> {
    if (entry.sessionId) {
      const existing = this.pointsLedger.find(
        (p) =>
          p.sessionId === entry.sessionId &&
          p.listenerPseudonym === entry.listenerPseudonym
      );
      if (existing) {
        return { created: false, entry: clone(existing) };
      }
    }
    this.pointsLedger.unshift(clone(entry));
    return { created: true, entry: clone(entry) };
  }

  async listSafetyCases(): Promise<SafetyCase[]> {
    return clone(this.safetyCases);
  }

  async findSafetyCaseById(id: string): Promise<SafetyCase | null> {
    const c = this.safetyCases.find((x) => x.id === id);
    return c ? clone(c) : null;
  }

  async findOpenSafetyCase(sessionId: string, category: string): Promise<SafetyCase | null> {
    const c = this.safetyCases.find(
      (x) => x.sessionId === sessionId && x.category === category && x.status !== 'Resolved'
    );
    return c ? clone(c) : null;
  }

  async createSafetyCase(safetyCase: SafetyCase): Promise<SafetyCase> {
    this.safetyCases.unshift(clone(safetyCase));
    return clone(safetyCase);
  }

  async updateSafetyCase(id: string, updates: Partial<SafetyCase>): Promise<SafetyCase | null> {
    const idx = this.safetyCases.findIndex((x) => x.id === id);
    if (idx === -1) return null;
    this.safetyCases[idx] = { ...this.safetyCases[idx], ...clone(updates) };
    return clone(this.safetyCases[idx]);
  }

  async listPrivacyRequests(pseudonym?: string): Promise<PrivacyRequest[]> {
    if (!pseudonym) return clone(this.privacyRequests);
    return clone(this.privacyRequests.filter((r) => r.pseudonym === pseudonym));
  }

  async findPrivacyRequestById(id: string): Promise<PrivacyRequest | null> {
    const item = this.privacyRequests.find((r) => r.id === id);
    return item ? clone(item) : null;
  }

  async createPrivacyRequest(req: PrivacyRequest): Promise<PrivacyRequest> {
    this.privacyRequests.unshift(clone(req));
    return clone(req);
  }

  async updatePrivacyRequest(
    id: string,
    updates: Partial<PrivacyRequest>
  ): Promise<PrivacyRequest | null> {
    const idx = this.privacyRequests.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    this.privacyRequests[idx] = { ...this.privacyRequests[idx], ...clone(updates) };
    return clone(this.privacyRequests[idx]);
  }

  async recordAnalyticsEvent(event: AnalyticsEvent): Promise<void> {
    this.analyticsCounts.set(event.name, (this.analyticsCounts.get(event.name) || 0) + 1);
  }

  async getAnalyticsSummary(): Promise<Record<string, number>> {
    return Object.fromEntries(this.analyticsCounts.entries());
  }

  async listAuditEvents(limit = 100): Promise<AuditEvent[]> {
    return clone(this.auditEvents.slice(0, limit));
  }

  async appendAuditEvent(event: AuditEvent): Promise<AuditEvent> {
    this.auditEvents.unshift(clone(event));
    return clone(event);
  }

  async listHelplines(): Promise<HelplineEntry[]> {
    return clone(this.helplines);
  }

  async upsertHelpline(entry: HelplineEntry): Promise<HelplineEntry> {
    const idx = this.helplines.findIndex((h) => h.id === entry.id);
    if (idx === -1) {
      this.helplines.push(clone(entry));
    } else {
      this.helplines[idx] = clone(entry);
    }
    return clone(entry);
  }

  async getConfig(): Promise<PlatformConfig> {
    return clone(this.config);
  }

  async updateConfig(updates: Partial<PlatformConfig>): Promise<PlatformConfig> {
    this.config = { ...this.config, ...clone(updates) };
    return clone(this.config);
  }
}
