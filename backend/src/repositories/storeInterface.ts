import type {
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

export interface OtpChallengeRecord {
  identifier: string;
  codeHash: string;
  expiresAt: number;
  failedAttempts: number;
  lockedUntil: number | null;
}

export interface SafeCircleRepository {
  init(): Promise<void>;
  resetForTest?(): Promise<void>;

  // Users
  findUserById(id: string): Promise<UserAccount | null>;
  findUserByContact(contactIdentifier: string): Promise<UserAccount | null>;
  findUserByPseudonym(pseudonym: string): Promise<UserAccount | null>;
  listUsers(): Promise<UserAccount[]>;
  createUser(user: UserAccount): Promise<UserAccount>;
  updateUser(id: string, updates: Partial<UserAccount>): Promise<UserAccount | null>;

  // OTP challenges & lockouts
  getOtpChallenge(key: string): Promise<OtpChallengeRecord | null>;
  saveOtpChallenge(key: string, record: OtpChallengeRecord): Promise<void>;

  // Support Requests
  listSupportRequests(filter?: { status?: SupportRequest['status']; talkerPseudonym?: string }): Promise<SupportRequest[]>;
  findSupportRequestById(id: string): Promise<SupportRequest | null>;
  createSupportRequest(req: SupportRequest): Promise<SupportRequest>;
  updateSupportRequest(id: string, updates: Partial<SupportRequest>): Promise<SupportRequest | null>;

  // Chat Sessions
  listSessionsForParticipant(pseudonym: string): Promise<ChatSession[]>;
  listAllSessions(): Promise<ChatSession[]>;
  findSessionById(id: string): Promise<ChatSession | null>;
  createSession(session: ChatSession): Promise<ChatSession>;
  appendMessage(sessionId: string, message: ChatMessage): Promise<ChatSession | null>;
  updateSession(id: string, updates: Partial<ChatSession>): Promise<ChatSession | null>;

  // Listener Applications
  listApplications(): Promise<ListenerApplication[]>;
  findApplicationById(id: string): Promise<ListenerApplication | null>;
  findApplicationByPseudonym(pseudonym: string): Promise<ListenerApplication | null>;
  upsertApplication(app: ListenerApplication): Promise<ListenerApplication>;

  // Points Ledger
  listPointsForListener(pseudonym: string): Promise<PointsLedgerEntry[]>;
  awardPointsOnce(entry: PointsLedgerEntry): Promise<{ created: boolean; entry: PointsLedgerEntry }>;

  // Safety Cases
  listSafetyCases(): Promise<SafetyCase[]>;
  findSafetyCaseById(id: string): Promise<SafetyCase | null>;
  findOpenSafetyCase(sessionId: string, category: string): Promise<SafetyCase | null>;
  createSafetyCase(safetyCase: SafetyCase): Promise<SafetyCase>;
  updateSafetyCase(id: string, updates: Partial<SafetyCase>): Promise<SafetyCase | null>;

  // Privacy Requests
  listPrivacyRequests(pseudonym?: string): Promise<PrivacyRequest[]>;
  createPrivacyRequest(req: PrivacyRequest): Promise<PrivacyRequest>;

  // Audit Events (Append-Only)
  listAuditEvents(limit?: number): Promise<AuditEvent[]>;
  appendAuditEvent(event: AuditEvent): Promise<AuditEvent>;

  // Helplines & Config
  listHelplines(): Promise<HelplineEntry[]>;
  upsertHelpline(entry: HelplineEntry): Promise<HelplineEntry>;
  getConfig(): Promise<PlatformConfig>;
  updateConfig(updates: Partial<PlatformConfig>): Promise<PlatformConfig>;
}
