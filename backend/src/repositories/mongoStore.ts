import {
  AuditEventModel,
  ChatSessionModel,
  HelplineModel,
  ListenerApplicationModel,
  PlatformConfigModel,
  PointsLedgerModel,
  PrivacyRequestModel,
  SafetyCaseModel,
  SupportRequestModel,
  UserModel,
} from '../models/mongooseSchemas.js';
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
  SEED_REQUESTS,
  SEED_SAFETY_CASES,
  SEED_SESSIONS,
} from './seed.js';

function stripMongo<T>(doc: unknown): T {
  const obj = doc as Record<string, unknown>;
  const { _id: _omitId, __v: _omitV, createdAt: _ca, updatedAt: _ua, ...rest } = obj;
  return rest as T;
}

export class MongoStore implements SafeCircleRepository {
  private otpChallenges = new Map<string, OtpChallengeRecord>();
  private recoveryChallenges = new Map<string, RecoveryChallengeRecord>();
  private revokedTokens = new Map<string, number>();
  private analyticsCounts = new Map<string, number>();

  async init(): Promise<void> {
    if ((await UserModel.countDocuments()) === 0) {
      await UserModel.insertMany(SEED_ACCOUNTS);
    }
    if ((await HelplineModel.countDocuments()) === 0) {
      await HelplineModel.insertMany(SEED_HELPLINES);
    }
    if ((await PlatformConfigModel.countDocuments()) === 0) {
      await PlatformConfigModel.create({ key: 'default', ...SEED_CONFIG });
    }
    if ((await SupportRequestModel.countDocuments()) === 0) {
      await SupportRequestModel.insertMany(SEED_REQUESTS);
    }
    if ((await ChatSessionModel.countDocuments()) === 0) {
      await ChatSessionModel.insertMany(SEED_SESSIONS);
    }
    if ((await ListenerApplicationModel.countDocuments()) === 0) {
      await ListenerApplicationModel.insertMany(SEED_APPLICATIONS);
    }
    if ((await SafetyCaseModel.countDocuments()) === 0) {
      await SafetyCaseModel.insertMany(SEED_SAFETY_CASES);
    }
    if ((await PointsLedgerModel.countDocuments()) === 0) {
      await PointsLedgerModel.insertMany(SEED_LEDGER);
    }
    if ((await AuditEventModel.countDocuments()) === 0) {
      await AuditEventModel.insertMany(SEED_AUDIT);
    }
  }

  async findUserById(id: string): Promise<UserAccount | null> {
    const doc = await UserModel.findOne({ id }).lean();
    return doc ? stripMongo<UserAccount>(doc) : null;
  }

  async findUserByContact(contactIdentifier: string): Promise<UserAccount | null> {
    const doc = await UserModel.findOne({
      contactIdentifier: contactIdentifier.trim().toLowerCase(),
    }).lean();
    return doc ? stripMongo<UserAccount>(doc) : null;
  }

  async findUserByPseudonym(pseudonym: string): Promise<UserAccount | null> {
    const doc = await UserModel.findOne({ pseudonym }).lean();
    return doc ? stripMongo<UserAccount>(doc) : null;
  }

  async listUsers(): Promise<UserAccount[]> {
    const docs = await UserModel.find({}).lean();
    return docs.map((d) => stripMongo<UserAccount>(d));
  }

  async createUser(user: UserAccount): Promise<UserAccount> {
    const created = await UserModel.create(user);
    return stripMongo<UserAccount>(created.toObject());
  }

  async updateUser(id: string, updates: Partial<UserAccount>): Promise<UserAccount | null> {
    const updated = await UserModel.findOneAndUpdate({ id }, { $set: updates }, { new: true }).lean();
    return updated ? stripMongo<UserAccount>(updated) : null;
  }

  async getOtpChallenge(key: string): Promise<OtpChallengeRecord | null> {
    return this.otpChallenges.get(key) || null;
  }

  async saveOtpChallenge(key: string, record: OtpChallengeRecord): Promise<void> {
    this.otpChallenges.set(key, record);
  }

  async saveRecoveryChallenge(tokenHash: string, record: RecoveryChallengeRecord): Promise<void> {
    this.recoveryChallenges.set(tokenHash, record);
  }

  async consumeRecoveryChallenge(tokenHash: string): Promise<RecoveryChallengeRecord | null> {
    const rec = this.recoveryChallenges.get(tokenHash);
    if (!rec) return null;
    this.recoveryChallenges.delete(tokenHash);
    return rec;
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
    const query: Record<string, unknown> = {};
    if (filter?.status) query.status = filter.status;
    if (filter?.talkerPseudonym) query.talkerPseudonym = filter.talkerPseudonym;
    const docs = await SupportRequestModel.find(query).lean();
    return docs.map((d) => d as unknown as SupportRequest);
  }

  async findSupportRequestById(id: string): Promise<SupportRequest | null> {
    const doc = await SupportRequestModel.findOne({ id }).lean();
    return doc ? (doc as unknown as SupportRequest) : null;
  }

  async createSupportRequest(req: SupportRequest): Promise<SupportRequest> {
    await SupportRequestModel.create(req);
    return req;
  }

  async updateSupportRequest(
    id: string,
    updates: Partial<SupportRequest>
  ): Promise<SupportRequest | null> {
    const doc = await SupportRequestModel.findOneAndUpdate({ id }, { $set: updates }, { new: true }).lean();
    return doc ? (doc as unknown as SupportRequest) : null;
  }

  async claimSupportRequestForMatch(requestId: string): Promise<SupportRequest | null> {
    const doc = await SupportRequestModel.findOneAndUpdate(
      { id: requestId, status: { $in: ['Offered', 'Pending'] } },
      { $set: { status: 'Matched' } },
      { new: true }
    ).lean();
    return doc ? (doc as unknown as SupportRequest) : null;
  }

  async listSessionsForParticipant(pseudonym: string): Promise<ChatSession[]> {
    const docs = await ChatSessionModel.find({
      $or: [{ talkerPseudonym: pseudonym }, { listenerPseudonym: pseudonym }],
    }).lean();
    return docs.map((d) => stripMongo<ChatSession>(d));
  }

  async listAllSessions(): Promise<ChatSession[]> {
    const docs = await ChatSessionModel.find({}).lean();
    return docs.map((d) => stripMongo<ChatSession>(d));
  }

  async findSessionById(id: string): Promise<ChatSession | null> {
    const doc = await ChatSessionModel.findOne({ id }).lean();
    return doc ? stripMongo<ChatSession>(doc) : null;
  }

  async createSession(session: ChatSession): Promise<ChatSession> {
    await ChatSessionModel.create(session);
    return session;
  }

  async appendMessage(sessionId: string, message: ChatMessage): Promise<ChatSession | null> {
    const doc = await ChatSessionModel.findOneAndUpdate(
      { id: sessionId },
      { $push: { messages: message } },
      { new: true }
    ).lean();
    return doc ? stripMongo<ChatSession>(doc) : null;
  }

  async updateSession(id: string, updates: Partial<ChatSession>): Promise<ChatSession | null> {
    const doc = await ChatSessionModel.findOneAndUpdate({ id }, { $set: updates }, { new: true }).lean();
    return doc ? stripMongo<ChatSession>(doc) : null;
  }

  async listApplications(): Promise<ListenerApplication[]> {
    const docs = await ListenerApplicationModel.find({}).lean();
    return docs.map((d) => stripMongo<ListenerApplication>(d));
  }

  async findApplicationById(id: string): Promise<ListenerApplication | null> {
    const doc = await ListenerApplicationModel.findOne({ id }).lean();
    return doc ? stripMongo<ListenerApplication>(doc) : null;
  }

  async findApplicationByPseudonym(pseudonym: string): Promise<ListenerApplication | null> {
    const doc = await ListenerApplicationModel.findOne({ pseudonym }).lean();
    return doc ? stripMongo<ListenerApplication>(doc) : null;
  }

  async upsertApplication(app: ListenerApplication): Promise<ListenerApplication> {
    const doc = await ListenerApplicationModel.findOneAndUpdate(
      { id: app.id },
      { $set: app },
      { new: true, upsert: true }
    ).lean();
    return stripMongo<ListenerApplication>(doc);
  }

  async listPointsForListener(pseudonym: string): Promise<PointsLedgerEntry[]> {
    const docs = await PointsLedgerModel.find({
      $or: [{ listenerPseudonym: pseudonym }, { listenerPseudonym: { $exists: false } }],
    }).lean();
    return docs.map((d) => stripMongo<PointsLedgerEntry>(d));
  }

  async awardPointsOnce(
    entry: PointsLedgerEntry
  ): Promise<{ created: boolean; entry: PointsLedgerEntry }> {
    if (entry.sessionId) {
      const existing = await PointsLedgerModel.findOne({
        sessionId: entry.sessionId,
        listenerPseudonym: entry.listenerPseudonym,
      }).lean();
      if (existing) {
        return { created: false, entry: stripMongo<PointsLedgerEntry>(existing) };
      }
    }
    await PointsLedgerModel.create(entry);
    return { created: true, entry };
  }

  async listSafetyCases(): Promise<SafetyCase[]> {
    const docs = await SafetyCaseModel.find({}).lean();
    return docs.map((d) => stripMongo<SafetyCase>(d));
  }

  async findSafetyCaseById(id: string): Promise<SafetyCase | null> {
    const doc = await SafetyCaseModel.findOne({ id }).lean();
    return doc ? stripMongo<SafetyCase>(doc) : null;
  }

  async findOpenSafetyCase(sessionId: string, category: string): Promise<SafetyCase | null> {
    const doc = await SafetyCaseModel.findOne({
      sessionId,
      category,
      status: { $ne: 'Resolved' },
    }).lean();
    return doc ? stripMongo<SafetyCase>(doc) : null;
  }

  async createSafetyCase(safetyCase: SafetyCase): Promise<SafetyCase> {
    await SafetyCaseModel.create(safetyCase);
    return safetyCase;
  }

  async updateSafetyCase(id: string, updates: Partial<SafetyCase>): Promise<SafetyCase | null> {
    const doc = await SafetyCaseModel.findOneAndUpdate({ id }, { $set: updates }, { new: true }).lean();
    return doc ? stripMongo<SafetyCase>(doc) : null;
  }

  async listPrivacyRequests(pseudonym?: string): Promise<PrivacyRequest[]> {
    const docs = await PrivacyRequestModel.find(pseudonym ? { pseudonym } : {}).lean();
    return docs.map((d) => stripMongo<PrivacyRequest>(d));
  }

  async findPrivacyRequestById(id: string): Promise<PrivacyRequest | null> {
    const doc = await PrivacyRequestModel.findOne({ id }).lean();
    return doc ? stripMongo<PrivacyRequest>(doc) : null;
  }

  async createPrivacyRequest(req: PrivacyRequest): Promise<PrivacyRequest> {
    await PrivacyRequestModel.create(req);
    return req;
  }

  async updatePrivacyRequest(
    id: string,
    updates: Partial<PrivacyRequest>
  ): Promise<PrivacyRequest | null> {
    const doc = await PrivacyRequestModel.findOneAndUpdate({ id }, { $set: updates }, { new: true }).lean();
    return doc ? stripMongo<PrivacyRequest>(doc) : null;
  }

  async recordAnalyticsEvent(event: AnalyticsEvent): Promise<void> {
    this.analyticsCounts.set(event.name, (this.analyticsCounts.get(event.name) || 0) + 1);
  }

  async getAnalyticsSummary(): Promise<Record<string, number>> {
    return Object.fromEntries(this.analyticsCounts.entries());
  }

  async listAuditEvents(limit = 100): Promise<AuditEvent[]> {
    const docs = await AuditEventModel.find({}).sort({ createdAt: -1 }).limit(limit).lean();
    return docs.map((d) => stripMongo<AuditEvent>(d));
  }

  async appendAuditEvent(event: AuditEvent): Promise<AuditEvent> {
    await AuditEventModel.create(event);
    return event;
  }

  async listHelplines(): Promise<HelplineEntry[]> {
    const docs = await HelplineModel.find({}).lean();
    return docs.map((d) => stripMongo<HelplineEntry>(d));
  }

  async upsertHelpline(entry: HelplineEntry): Promise<HelplineEntry> {
    const doc = await HelplineModel.findOneAndUpdate(
      { id: entry.id },
      { $set: entry },
      { new: true, upsert: true }
    ).lean();
    return stripMongo<HelplineEntry>(doc);
  }

  async getConfig(): Promise<PlatformConfig> {
    const doc = await PlatformConfigModel.findOne({ key: 'default' }).lean();
    return doc ? stripMongo<PlatformConfig>(doc) : SEED_CONFIG;
  }

  async updateConfig(updates: Partial<PlatformConfig>): Promise<PlatformConfig> {
    const doc = await PlatformConfigModel.findOneAndUpdate(
      { key: 'default' },
      { $set: updates },
      { new: true, upsert: true }
    ).lean();
    return stripMongo<PlatformConfig>(doc);
  }
}
