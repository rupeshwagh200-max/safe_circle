import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/apiClient';
import {
  RouteKey,
  UserRole,
  UserAccount,
  HelplineEntry,
  SupportRequest,
  ChatSession,
  ChatMessage,
  ListenerApplication,
  SafetyCase,
  PointsLedgerEntry,
  AuditEvent,
  PrivacyRequest,
  PlatformConfig,
  MoodCheckRecord,
  AccountStatus,
} from '../types/safecircle';

interface ToastMessage {
  id: string;
  tone: 'info' | 'success' | 'error';
  text: string;
}

interface SafeCircleContextValue {
  route: RouteKey;
  navigate: (next: RouteKey) => void;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  isAuthenticated: boolean;
  consentRecordedAt: string | null;
  signInWithConsent: (identifier: string, role?: UserRole, otpCode?: string) => void;
  signOut: () => void;

  // Current Talker & Listener identities
  talkerAccount: UserAccount;
  updateTalkerPreferences: (languages: string[], matchAlerts: boolean) => void;
  regenerateTalkerPseudonym: () => void;
  accountsDirectory: UserAccount[];
  updateAccountStatus: (accountId: string, status: AccountStatus, reason: string) => void;

  // Helplines & Platform Configuration (FR-OPS-01, FR-SAFE-03)
  helplines: HelplineEntry[];
  addOrUpdateHelpline: (entry: HelplineEntry) => void;
  config: PlatformConfig;
  toggleLanguageConfig: (code: string) => void;
  toggleTopicConfig: (id: string) => void;
  addTopicConfig: (label: string) => void;
  updateSessionLimits: (concurrency: number, maxMinutes: number) => void;
  toggleIncidentSimulation: () => void;

  // Support Requests & Matching (FR-CORE-01..04, FR-MATCH-01..02)
  pendingRequest: SupportRequest | null;
  incomingOffers: SupportRequest[];
  submitSupportRequest: (params: {
    moodCheck: MoodCheckRecord;
    language: string;
    topic: string;
  }) => SupportRequest;
  cancelPendingRequest: () => boolean;
  acceptMatchOffer: (requestId: string) => { ok: boolean; error?: string };
  declineMatchOffer: (requestId: string) => void;
  simulateNextOffer: () => void;

  // Chat Sessions & Feedback (FR-CHAT-01..05, FR-FEED-01..02)
  sessions: ChatSession[];
  activeSessionId: string;
  setActiveSessionId: (id: string) => void;
  chatPerspective: 'talker' | 'listener';
  setChatPerspective: (p: 'talker' | 'listener') => void;
  networkOffline: boolean;
  setNetworkOffline: (offline: boolean) => void;
  sendChatMessage: (sessionId: string, text: string) => { ok: boolean; error?: string };
  retryFailedMessage: (sessionId: string, messageId: string) => void;
  endChatSession: (sessionId: string, endedBy: 'Talker' | 'Listener') => void;
  submitSessionFeedback: (
    sessionId: string,
    helpful: boolean,
    rating?: number,
    comment?: string
  ) => void;
  skipSessionFeedback: (sessionId: string) => void;

  // Listener Onboarding, Training, Availability & Points (FR-LIST-01..05, FR-REWARD-01..02)
  listenerOnline: boolean;
  toggleListenerAvailability: () => void;
  listenerApplications: ListenerApplication[];
  currentApplicantId: string;
  submitListenerApplicationAndQuiz: (params: {
    languages: string[];
    topics: string[];
    availabilityWindow: string;
    motivationSummary: string;
    modulesCompleted: boolean;
    quizScore: number;
    quizTotal: number;
  }) => { passed: boolean; appId: string };
  reviewListenerApplication: (
    appId: string,
    decision: 'Approved' | 'Rejected',
    reason: string
  ) => void;
  pointsLedger: PointsLedgerEntry[];

  // Safety Cases, Privacy Requests & Immutable Audit Trail (FR-SAFE-01..04, FR-ADM-01..04)
  safetyCases: SafetyCase[];
  submitSafetyReport: (params: {
    sessionId: string;
    reportedPseudonym: string;
    category: string;
    details: string;
  }) => { caseId: string; deduplicated: boolean };
  updateSafetyCase: (
    caseId: string,
    updates: Partial<Pick<SafetyCase, 'status' | 'severity' | 'assignedTo' | 'resolutionNote'>>,
    auditAction: string,
    reason: string
  ) => void;
  logEvidenceAccess: (caseId: string) => void;
  logUnauthorizedAccessAttempt: (resource: string) => void;

  privacyRequests: PrivacyRequest[];
  createPrivacyRequest: (type: 'Export' | 'Deletion') => PrivacyRequest;

  auditLog: AuditEvent[];
  weeklyHelpfulSessions: number;
  toasts: ToastMessage[];
  pushToast: (tone: 'info' | 'success' | 'error', text: string) => void;
  dismissToast: (id: string) => void;
}

const PSEUDONYM_POOL = [
  'QuietCedar-42',
  'StillMeadow-18',
  'SoftWillow-64',
  'ClearPebble-29',
  'NorthLantern-51',
  'KindBrook-73',
];

const INITIAL_HELPLINES: HelplineEntry[] = [
  {
    id: 'hl-kiran',
    jurisdiction: 'India (National)',
    name: 'Kiran Mental Health Helpline',
    source: 'Ministry of Social Justice & Empowerment · 24/7',
    number: '1800-599-0019',
    hours: '24/7',
    lastReviewed: '03 Dec 2026',
    owner: 'OpsAdmin-02',
    status: 'Active',
  },
  {
    id: 'hl-telemanas',
    jurisdiction: 'India (National)',
    name: 'Tele-MANAS',
    source: 'National Tele Mental Health Programme · 24/7',
    number: '14416',
    hours: '24/7',
    lastReviewed: '03 Dec 2026',
    owner: 'OpsAdmin-02',
    status: 'Active',
  },
  {
    id: 'hl-emergency',
    jurisdiction: 'India (National)',
    name: 'Emergency Response Support',
    source: 'Immediate police, medical, or crisis dispatch',
    number: '112',
    hours: '24/7',
    isEmergency: true,
    lastReviewed: '03 Dec 2026',
    owner: 'SafetyLead-01',
    status: 'Active',
  },
];

const INITIAL_CONFIG: PlatformConfig = {
  supportedLanguages: [
    { code: 'English', label: 'English', enabled: true },
    { code: 'Hindi', label: 'Hindi (हिन्दी)', enabled: true },
    { code: 'Tamil', label: 'Tamil (தமிழ்)', enabled: true },
    { code: 'Bengali', label: 'Bengali (বাংলা)', enabled: true },
    { code: 'Marathi', label: 'Marathi (मराठी)', enabled: true },
  ],
  supportedTopics: [
    { id: 'work-burnout', label: 'Work & burnout', enabled: true },
    { id: 'loneliness', label: 'Loneliness', enabled: true },
    { id: 'family-relationships', label: 'Family & relationships', enabled: true },
    { id: 'life-transitions', label: 'Life transitions', enabled: true },
    { id: 'academic-pressure', label: 'Academic pressure', enabled: true },
    { id: 'everyday-stress', label: 'Everyday stress', enabled: true },
  ],
  listenerConcurrencyLimit: 1,
  maxSessionMinutes: 60,
  pilotHours: '09:00 – 23:00 IST (Staffed Pilot)',
  incidentSimulationActive: false,
};

const INITIAL_SESSIONS: ChatSession[] = [
  {
    id: 'SES-902',
    requestId: 'REQ-841',
    talkerPseudonym: 'QuietCedar-42',
    listenerPseudonym: 'WarmHarbor-19',
    language: 'English',
    topic: 'Work & burnout',
    startedAt: '23:14',
    dateLabel: '03 Dec 2026',
    durationMinutes: 14,
    state: 'Active',
    messages: [
      {
        id: 'm-sys-1',
        senderRole: 'system',
        senderPseudonym: 'System',
        text: 'Session started at 23:14 · Text messages stay private to this session',
        timestamp: '23:14',
      },
      {
        id: 'm-1',
        senderRole: 'listener',
        senderPseudonym: 'WarmHarbor-19',
        text: "Hi QuietCedar-42. Thank you for reaching out tonight. I'm here to listen—take your time and share whatever feels comfortable.",
        timestamp: '23:14',
      },
      {
        id: 'm-2',
        senderRole: 'talker',
        senderPseudonym: 'QuietCedar-42',
        text: "Thanks. Work has been relentless for the past two months and I feel like I can't switch off even after logging out.",
        timestamp: '23:15',
        deliveryState: 'Delivered',
      },
      {
        id: 'm-3',
        senderRole: 'listener',
        senderPseudonym: 'WarmHarbor-19',
        text: 'That sounds exhausting—carrying that constant pressure without a real break wears anyone down. What part of the day feels heaviest right now?',
        timestamp: '23:16',
      },
    ],
  },
  {
    id: 'SES-891',
    requestId: 'REQ-810',
    talkerPseudonym: 'QuietCedar-42',
    listenerPseudonym: 'WarmHarbor-19',
    language: 'English',
    topic: 'Work & burnout',
    startedAt: '20:05',
    dateLabel: '02 Dec 2026',
    durationMinutes: 28,
    state: 'Ended',
    endedBy: 'Talker',
    feedback: {
      helpful: true,
      rating: 5,
      comment: 'Felt heard without being rushed or judged.',
      submittedAt: '02 Dec 2026 20:34',
    },
    pointsAwarded: true,
    messages: [
      {
        id: 'm-891-sys',
        senderRole: 'system',
        senderPseudonym: 'System',
        text: 'Session started at 20:05 · Text messages stay private to this session',
        timestamp: '20:05',
      },
      {
        id: 'm-891-1',
        senderRole: 'listener',
        senderPseudonym: 'WarmHarbor-19',
        text: 'Welcome QuietCedar-42. I have plenty of space to listen whenever you are ready.',
        timestamp: '20:05',
      },
      {
        id: 'm-891-2',
        senderRole: 'talker',
        senderPseudonym: 'QuietCedar-42',
        text: 'I just needed to talk through a difficult team reorganization without worrying about office politics.',
        timestamp: '20:07',
        deliveryState: 'Delivered',
      },
      {
        id: 'm-891-3',
        senderRole: 'listener',
        senderPseudonym: 'WarmHarbor-19',
        text: 'That makes complete sense. Carrying uncertainty at work by yourself can feel isolating.',
        timestamp: '20:09',
      },
    ],
  },
  {
    id: 'SES-874',
    requestId: 'REQ-782',
    talkerPseudonym: 'QuietCedar-42',
    listenerPseudonym: 'CalmRiver-07',
    language: 'Hindi',
    topic: 'Family & relationships',
    startedAt: '19:12',
    dateLabel: '24 Nov 2026',
    durationMinutes: 19,
    state: 'Ended',
    endedBy: 'Talker',
    feedbackSkipped: true,
    pointsAwarded: true,
    messages: [
      {
        id: 'm-874-sys',
        senderRole: 'system',
        senderPseudonym: 'System',
        text: 'Session started at 19:12 · Text messages stay private to this session',
        timestamp: '19:12',
      },
      {
        id: 'm-874-1',
        senderRole: 'listener',
        senderPseudonym: 'CalmRiver-07',
        text: 'Namaste QuietCedar-42. Main yahan sunne ke liye hoon. Aap aaram se baat kar sakte hain.',
        timestamp: '19:12',
      },
      {
        id: 'm-874-2',
        senderRole: 'talker',
        senderPseudonym: 'QuietCedar-42',
        text: 'Shukriya. Ghar par kuch expectations ko lekar thoda stress chal raha hai.',
        timestamp: '19:14',
        deliveryState: 'Delivered',
      },
    ],
  },
];

const INITIAL_OFFERS: SupportRequest[] = [
  {
    id: 'REQ-904',
    talkerPseudonym: 'QuietCedar-42',
    topic: 'Work & burnout',
    language: 'English',
    chatMode: 'Private text-only',
    status: 'Offered',
    createdAt: '23:20',
    waitingDisplay: 'Waiting 2m 14s',
  },
];

const INITIAL_APPLICATIONS: ListenerApplication[] = [
  {
    id: 'APP-318',
    pseudonym: 'WarmHarbor-19',
    languages: ['English', 'Hindi'],
    topics: ['Work & burnout', 'Everyday stress', 'Loneliness'],
    availabilityWindow: 'Weekday evenings (19:00–22:00 IST)',
    motivationSummary: 'Want to offer calm, non-judgemental listening space within SafeCircle peer boundaries.',
    trainingCompleted: true,
    trainingVersion: 'v1.2',
    quizScore: 3,
    quizTotal: 3,
    quizPassed: true,
    status: 'Pending',
    submittedAt: '02 Dec 2026 18:10',
  },
  {
    id: 'APP-319',
    pseudonym: 'GentleOak-55',
    languages: ['Tamil', 'English'],
    topics: ['Academic pressure', 'Life transitions', 'Family & relationships'],
    availabilityWindow: 'Weekends (10:00–16:00 IST)',
    motivationSummary: 'Experienced peer mentor who values clear boundaries and active listening without advice.',
    trainingCompleted: true,
    trainingVersion: 'v1.2',
    quizScore: 3,
    quizTotal: 3,
    quizPassed: true,
    status: 'Pending',
    submittedAt: '03 Dec 2026 09:25',
  },
];

const INITIAL_SAFETY_CASES: SafetyCase[] = [
  {
    id: 'SC-4082',
    sessionId: 'SES-902',
    reporterPseudonym: 'QuietCedar-42',
    reportedPseudonym: 'WarmHarbor-19',
    category: 'Urgent safety concern',
    severity: 'High',
    status: 'Open',
    reportedAt: '23:18',
    assignedTo: 'Unassigned',
    details: 'Reporter flagged an urgent safety concern during session. External helpline guidance displayed automatically.',
    evidenceSummary: 'Reported participant: WarmHarbor-19. Reporter indicated urgent safety concern; external helpline guidance displayed automatically.',
    slaTarget: 'Triage within 15 min (High)',
    duplicateCount: 1,
  },
  {
    id: 'SC-4079',
    sessionId: 'SES-895',
    reporterPseudonym: 'StillMeadow-18',
    reportedPseudonym: 'CalmRiver-07',
    category: 'Boundary violation or clinical advice',
    severity: 'Medium',
    status: 'Investigating',
    reportedAt: '21:04',
    assignedTo: 'You',
    details: 'Listener reportedly offered a diagnostic label instead of non-clinical peer listening.',
    evidenceSummary: 'Reported participant: CalmRiver-07. Flagged for non-peer clinical advice boundary review.',
    slaTarget: 'Triage within 4h (Medium)',
    duplicateCount: 1,
  },
  {
    id: 'SC-4071',
    sessionId: 'SES-882',
    reporterPseudonym: 'SoftWillow-64',
    reportedPseudonym: 'QuietLeaf-12',
    category: 'Requesting personal contact details',
    severity: 'Medium',
    status: 'Triaged',
    reportedAt: '18:40',
    assignedTo: 'T&S Reviewer-02',
    details: 'Participant requested off-platform messaging handle during chat.',
    evidenceSummary: 'Reported participant: QuietLeaf-12. Off-platform contact solicitation policy review.',
    slaTarget: 'Triage within 4h (Medium)',
    duplicateCount: 1,
  },
];

const INITIAL_LEDGER: PointsLedgerEntry[] = [
  {
    id: 'PTS-103',
    sessionId: 'SES-891',
    description: 'Completed session #SES-891',
    date: '02 Dec 2026',
    points: 20,
  },
  {
    id: 'PTS-102',
    sessionId: 'SES-874',
    description: 'Completed session #SES-874',
    date: '29 Nov 2026',
    points: 20,
  },
  {
    id: 'PTS-101',
    description: 'Training & approval milestone',
    date: '15 Nov 2026',
    points: 100,
  },
];

const INITIAL_AUDIT: AuditEvent[] = [
  {
    id: 'AUD-502',
    actor: 'OpsAdmin-02',
    role: 'Operations Admin',
    action: 'Verified helpline directory updated (Tele-MANAS 14416)',
    target: 'Helpline: Tele-MANAS',
    reason: 'Scheduled quarterly verification against MoHFW source',
    timestamp: '02 Dec 2026 19:12',
  },
  {
    id: 'AUD-501',
    actor: 'Reviewer-01',
    role: 'Listener Reviewer',
    action: 'Listener #APP-315 approved with training v1.2',
    target: 'Application #APP-315',
    reason: 'Completed all 3 modules and passed knowledge quiz (3/3)',
    timestamp: '02 Dec 2026 16:45',
  },
];

const INITIAL_ACCOUNTS: UserAccount[] = [
  {
    id: 'USR-1001',
    pseudonym: 'QuietCedar-42',
    contactIdentifier: 'member@safecircle.org',
    role: 'talker',
    status: 'Active',
    consentVersion: 'v1.0',
    consentTimestamp: '01 Dec 2026 14:22',
    preferredLanguages: ['English', 'Hindi'],
    matchAlertsEnabled: true,
    securityNoticesEnabled: true,
  },
  {
    id: 'USR-1002',
    pseudonym: 'WarmHarbor-19',
    contactIdentifier: 'volunteer.harbor@safecircle.org',
    role: 'approved-listener',
    status: 'Active',
    consentVersion: 'v1.0',
    consentTimestamp: '15 Nov 2026 10:05',
    preferredLanguages: ['English', 'Hindi'],
    matchAlertsEnabled: true,
    securityNoticesEnabled: true,
  },
  {
    id: 'USR-1003',
    pseudonym: 'CalmRiver-07',
    contactIdentifier: 'volunteer.river@safecircle.org',
    role: 'approved-listener',
    status: 'Active',
    consentVersion: 'v1.0',
    consentTimestamp: '19 Nov 2026 11:30',
    preferredLanguages: ['Hindi', 'English'],
    matchAlertsEnabled: true,
    securityNoticesEnabled: true,
  },
  {
    id: 'USR-1004',
    pseudonym: 'QuietLeaf-12',
    contactIdentifier: 'member.leaf@safecircle.org',
    role: 'talker',
    status: 'Restricted',
    consentVersion: 'v1.0',
    consentTimestamp: '21 Nov 2026 17:45',
    preferredLanguages: ['English'],
    matchAlertsEnabled: false,
    securityNoticesEnabled: true,
  },
];

const LISTENER_REPLIES = [
  'Thank you for sharing that openly. It sounds like you have been holding a lot on your own—how has that been sitting with you today?',
  'I hear how heavy that feels. You do not have to fix everything tonight; take all the time you need to talk it through.',
  'That makes complete sense given everything on your plate. What feels like the kindest small boundary you could give yourself tonight?',
  'I appreciate you trusting this space with that. Would it help to stay with that thought for a moment, or explore something else that is weighing on you?',
];

function formatTimeNow(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 5);
}

function formatDateTimeNow(): string {
  return `03 Dec 2026 ${formatTimeNow()}`;
}

const SafeCircleContext = createContext<SafeCircleContextValue | null>(null);

export function SafeCircleProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<RouteKey>('landing');
  const [currentRole, setCurrentRole] = useState<UserRole>('guest');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [consentRecordedAt, setConsentRecordedAt] = useState<string | null>(null);

  const [accountsDirectory, setAccountsDirectory] = useState<UserAccount[]>(INITIAL_ACCOUNTS);
  const [helplines, setHelplines] = useState<HelplineEntry[]>(INITIAL_HELPLINES);
  const [config, setConfig] = useState<PlatformConfig>(INITIAL_CONFIG);

  const [pendingRequest, setPendingRequest] = useState<SupportRequest | null>(null);
  const [incomingOffers, setIncomingOffers] = useState<SupportRequest[]>(INITIAL_OFFERS);
  const [sessions, setSessions] = useState<ChatSession[]>(INITIAL_SESSIONS);
  const [activeSessionId, setActiveSessionId] = useState<string>('SES-902');
  const [chatPerspective, setChatPerspective] = useState<'talker' | 'listener'>('talker');
  const [networkOffline, setNetworkOffline] = useState(false);

  const [listenerOnline, setListenerOnline] = useState(true);
  const [listenerApplications, setListenerApplications] =
    useState<ListenerApplication[]>(INITIAL_APPLICATIONS);
  const [currentApplicantId, setCurrentApplicantId] = useState<string>('APP-318');
  const [pointsLedger, setPointsLedger] = useState<PointsLedgerEntry[]>(INITIAL_LEDGER);

  const [safetyCases, setSafetyCases] = useState<SafetyCase[]>(INITIAL_SAFETY_CASES);
  const [privacyRequests, setPrivacyRequests] = useState<PrivacyRequest[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEvent[]>(INITIAL_AUDIT);
  const [weeklyHelpfulSessions, setWeeklyHelpfulSessions] = useState(142);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const talkerAccount = accountsDirectory[0];

  const pushToast = useCallback((tone: 'info' | 'success' | 'error', text: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const appendAudit = useCallback(
    (action: string, target: string, reason?: string, actorOverride?: string, roleOverride?: string) => {
      const roleLabels: Record<UserRole, string> = {
        guest: 'Guest',
        talker: 'Talker',
        'listener-applicant': 'Listener Applicant',
        'approved-listener': 'Approved Listener',
        'support-admin': 'Support Admin',
        'trust-safety-admin': 'Trust & Safety Admin',
        'operations-admin': 'Operations Admin',
        'listener-reviewer': 'Listener Reviewer',
        'platform-super-admin': 'Platform Super Admin',
        analyst: 'Analyst',
      };
      const event: AuditEvent = {
        id: `AUD-${Math.floor(503 + Math.random() * 490)}`,
        actor: actorOverride || (currentRole.includes('admin') || currentRole === 'listener-reviewer' ? 'You (Staff)' : talkerAccount.pseudonym),
        role: roleOverride || roleLabels[currentRole],
        action,
        target,
        reason,
        timestamp: formatDateTimeNow(),
      };
      setAuditLog((prev) => [event, ...prev]);
    },
    [currentRole, talkerAccount.pseudonym]
  );

  // Hydrate public helplines & config from backend API when available
  useEffect(() => {
    void (async () => {
      const [hl, cfg] = await Promise.all([
        apiRequest<HelplineEntry[]>('/api/v1/public/helplines'),
        apiRequest<Partial<PlatformConfig>>('/api/v1/public/config'),
      ]);
      if (hl && hl.length > 0) setHelplines(hl);
      if (cfg) {
        setConfig((prev) => ({
          ...prev,
          ...(cfg.supportedLanguages ? { supportedLanguages: cfg.supportedLanguages } : {}),
          ...(cfg.supportedTopics ? { supportedTopics: cfg.supportedTopics } : {}),
          ...(cfg.maxSessionMinutes ? { maxSessionMinutes: cfg.maxSessionMinutes } : {}),
          ...(cfg.pilotHours ? { pilotHours: cfg.pilotHours } : {}),
        }));
      }
    })();
  }, []);

  // Privacy-safe browser tab titles per PRD Section 13.2
  useEffect(() => {
    const titles: Record<RouteKey, string> = {
      landing: 'SafeCircle — Anonymous Peer Support',
      auth: 'Sign In & Onboarding — SafeCircle',
      'talker-dashboard': 'Workspace — SafeCircle',
      'mood-request': 'Request Support — SafeCircle',
      'private-chat': 'Private Session — SafeCircle',
      'listener-training': 'Listener Training — SafeCircle',
      'listener-availability': 'Listener Availability — SafeCircle',
      'admin-safety': 'Safety Case Queue — SafeCircle Admin',
      'admin-operations': 'Listener Review & Operations — SafeCircle Admin',
    };
    document.title = titles[route];
  }, [route]);

  const navigate = useCallback((next: RouteKey) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const signInWithConsent = useCallback(
    (identifier: string, role: UserRole = 'talker', otpCode = '482910') => {
      const ts = formatDateTimeNow();
      const normalizedId = identifier.trim().toLowerCase();
      setIsAuthenticated(true);
      setConsentRecordedAt(ts);
      setCurrentRole(role);
      setAccountsDirectory((prev) =>
        prev.map((acc, idx) =>
          idx === 0
            ? {
                ...acc,
                contactIdentifier: identifier || acc.contactIdentifier,
                role:
                  acc.contactIdentifier.toLowerCase() === normalizedId &&
                  acc.role === 'approved-listener'
                    ? 'approved-listener'
                    : role,
                consentTimestamp: ts,
                consentVersion: 'v1.0',
              }
            : acc
        )
      );
      appendAudit(
        'Authenticated with 18+ age and boundary consent (v1.0)',
        `Account ${talkerAccount.pseudonym}`,
        'Verified OTP sign-in',
        talkerAccount.pseudonym,
        'Member'
      );

      // Sync authentication with backend API and hydrate role-scoped data
      const isStaff =
        role === 'support-admin' ||
        role === 'trust-safety-admin' ||
        role === 'operations-admin' ||
        role === 'listener-reviewer' ||
        role === 'platform-super-admin' ||
        role === 'analyst';
      void (async () => {
        const authRes = isStaff
          ? await apiRequest<{ token: string; user: UserAccount }>('/api/v1/auth/staff/mfa', {
              method: 'POST',
              body: JSON.stringify({ role, mfaCode: otpCode || '739201', identifier: identifier || 'staff@safecircle.org' }),
            })
          : await apiRequest<{ token: string; user: UserAccount }>('/api/v1/auth/otp/verify', {
              method: 'POST',
              body: JSON.stringify({
                identifier: identifier || talkerAccount.contactIdentifier,
                otp: otpCode || '482910',
                ageConsentAccepted: true,
                role: role === 'listener-applicant' ? 'listener-applicant' : 'talker',
              }),
            });

        if (authRes?.token) {
          setStoredToken(authRes.token);
          if (authRes.user && !isStaff) {
            setCurrentRole(authRes.user.role);
            setAccountsDirectory((prev) =>
              prev.map((acc, idx) => (idx === 0 ? { ...acc, ...authRes.user } : acc))
            );
          }
          const mySessions = await apiRequest<ChatSession[]>('/api/v1/sessions');
          if (mySessions) {
            setSessions(mySessions);
          }
          if (role === 'trust-safety-admin') {
            const cases = await apiRequest<SafetyCase[]>('/api/v1/safety-cases');
            if (cases) setSafetyCases(cases);
          }
          if (isStaff && role !== 'analyst') {
            const [apps, audits] = await Promise.all([
              apiRequest<ListenerApplication[]>('/api/v1/admin/listener-applications'),
              apiRequest<AuditEvent[]>('/api/v1/admin/audit-logs'),
            ]);
            if (apps) setListenerApplications(apps);
            if (audits) setAuditLog(audits);
          }
        }
      })();
    },
    [appendAudit, talkerAccount.contactIdentifier, talkerAccount.pseudonym]
  );

  const signOut = useCallback(() => {
    if (getStoredToken()) {
      void apiRequest('/api/v1/auth/logout', { method: 'POST' });
    }
    setStoredToken(null);
    setIsAuthenticated(false);
    setCurrentRole('guest');
    pushToast('info', 'Your session has been securely signed out.');
    navigate('auth');
  }, [navigate, pushToast]);

  const updateTalkerPreferences = useCallback(
    (languages: string[], matchAlerts: boolean) => {
      if (languages.length === 0) {
        pushToast('error', 'Select at least one preferred language for matching.');
        return;
      }
      setAccountsDirectory((prev) =>
        prev.map((acc, idx) =>
          idx === 0
            ? { ...acc, preferredLanguages: languages, matchAlertsEnabled: matchAlerts }
            : acc
        )
      );
      if (getStoredToken()) {
        void apiRequest('/api/v1/users/me/preferences', {
          method: 'PATCH',
          body: JSON.stringify({ preferredLanguages: languages, matchAlertsEnabled: matchAlerts }),
        });
      }
      pushToast('success', 'Matching preferences and notification settings saved.');
    },
    [pushToast]
  );

  const regenerateTalkerPseudonym = useCallback(() => {
    setAccountsDirectory((prev) => {
      const current = prev[0].pseudonym;
      const idx = PSEUDONYM_POOL.indexOf(current);
      const nextName = PSEUDONYM_POOL[(idx + 1) % PSEUDONYM_POOL.length];
      return prev.map((acc, i) => (i === 0 ? { ...acc, pseudonym: nextName } : acc));
    });
    if (getStoredToken()) {
      void apiRequest<UserAccount>('/api/v1/users/me/pseudonym/regenerate', {
        method: 'POST',
      }).then((updated) => {
        if (updated?.pseudonym) {
          setAccountsDirectory((prev) =>
            prev.map((acc, i) => (i === 0 ? { ...acc, pseudonym: updated.pseudonym } : acc))
          );
        }
      });
    }
    pushToast('info', 'New session pseudonym assigned. Legal identity remains hidden.');
  }, [pushToast]);

  const updateAccountStatus = useCallback(
    (accountId: string, status: AccountStatus, reason: string) => {
      const targetAcc = accountsDirectory.find((a) => a.id === accountId);
      setAccountsDirectory((prev) =>
        prev.map((acc) => (acc.id === accountId ? { ...acc, status } : acc))
      );
      if (targetAcc) {
        appendAudit(
          `Account ${targetAcc.pseudonym} status changed to ${status}`,
          `Account ${targetAcc.id}`,
          reason || 'Policy action recorded'
        );
        pushToast('success', `Account ${targetAcc.pseudonym} marked ${status} (Audit logged).`);
      }
    },
    [accountsDirectory, appendAudit, pushToast]
  );

  const addOrUpdateHelpline = useCallback(
    (entry: HelplineEntry) => {
      setHelplines((prev) => {
        const exists = prev.some((h) => h.id === entry.id);
        return exists ? prev.map((h) => (h.id === entry.id ? entry : h)) : [...prev, entry];
      });
      appendAudit(
        `Verified helpline directory updated (${entry.name} ${entry.number})`,
        `Helpline: ${entry.name}`,
        `Verified by ${entry.owner}`
      );
      pushToast('success', `Helpline "${entry.name}" saved and verified.`);
    },
    [appendAudit, pushToast]
  );

  const toggleLanguageConfig = useCallback(
    (code: string) => {
      setConfig((prev) => ({
        ...prev,
        supportedLanguages: prev.supportedLanguages.map((l) =>
          l.code === code ? { ...l, enabled: !l.enabled } : l
        ),
      }));
      appendAudit(`Toggled supported language (${code})`, `Config: Language ${code}`);
    },
    [appendAudit]
  );

  const toggleTopicConfig = useCallback(
    (id: string) => {
      setConfig((prev) => ({
        ...prev,
        supportedTopics: prev.supportedTopics.map((t) =>
          t.id === id ? { ...t, enabled: !t.enabled } : t
        ),
      }));
      appendAudit(`Updated supported topic availability (${id})`, `Config: Topic ${id}`);
    },
    [appendAudit]
  );

  const addTopicConfig = useCallback(
    (label: string) => {
      const clean = label.trim();
      if (!clean) return;
      const id = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      setConfig((prev) => ({
        ...prev,
        supportedTopics: [...prev.supportedTopics, { id, label: clean, enabled: true }],
      }));
      appendAudit(`Added supported topic "${clean}"`, `Config: Topic ${id}`);
      pushToast('success', `Topic "${clean}" added to matching directory.`);
    },
    [appendAudit, pushToast]
  );

  const updateSessionLimits = useCallback(
    (concurrency: number, maxMinutes: number) => {
      setConfig((prev) => ({
        ...prev,
        listenerConcurrencyLimit: concurrency,
        maxSessionMinutes: maxMinutes,
      }));
      appendAudit(
        `Updated session limits (concurrency: ${concurrency}, max duration: ${maxMinutes}m)`,
        'Config: Session Limits'
      );
      pushToast('success', 'Session concurrency and duration limits updated.');
    },
    [appendAudit, pushToast]
  );

  const toggleIncidentSimulation = useCallback(() => {
    setConfig((prev) => {
      const next = !prev.incidentSimulationActive;
      pushToast(
        next ? 'error' : 'success',
        next
          ? 'Incident alert triggered: Matching queue latency above pilot SLA.'
          : 'Service incident resolved: All core API and WebSocket checks nominal.'
      );
      return { ...prev, incidentSimulationActive: next };
    });
  }, [pushToast]);

  const submitSupportRequest = useCallback(
    (params: { moodCheck: MoodCheckRecord; language: string; topic: string }) => {
      const req: SupportRequest = {
        id: `REQ-${Math.floor(910 + Math.random() * 80)}`,
        talkerPseudonym: talkerAccount.pseudonym,
        topic: params.topic,
        language: params.language,
        chatMode: 'Private text-only',
        status: 'Pending',
        createdAt: formatTimeNow(),
        waitingDisplay: 'Waiting just now',
        moodCheck: params.moodCheck,
      };
      setPendingRequest(req);
      setIncomingOffers((prev) => [{ ...req, status: 'Offered' }, ...prev.filter((o) => o.id !== req.id)]);
      if (getStoredToken()) {
        void apiRequest('/api/v1/support-requests', {
          method: 'POST',
          body: JSON.stringify(params),
        });
      }
      pushToast('info', `Request #${req.id} submitted to eligible ${params.language} listeners.`);
      return req;
    },
    [talkerAccount.pseudonym, pushToast]
  );

  const cancelPendingRequest = useCallback(() => {
    if (!pendingRequest || pendingRequest.status === 'Cancelled') {
      return false; // Idempotent cancellation per FR-CORE-04
    }
    const reqId = pendingRequest.id;
    setPendingRequest(null);
    setIncomingOffers((prev) => prev.filter((o) => o.id !== reqId));
    if (getStoredToken()) {
      void apiRequest(`/api/v1/support-requests/${encodeURIComponent(reqId)}`, {
        method: 'DELETE',
      });
    }
    pushToast('info', `Pending request #${reqId} cancelled. No chat session was created.`);
    return true;
  }, [pendingRequest, pushToast]);

  const acceptMatchOffer = useCallback(
    (requestId: string) => {
      const activeForListener = sessions.filter(
        (s) => s.state === 'Active' && s.listenerPseudonym === 'WarmHarbor-19'
      );
      // Enforce concurrency limit (FR-MATCH-02) if listener already has active sessions beyond limit,
      // unless it's the initial demo offer which we allow transitioning into a fresh session cleanly
      if (activeForListener.length >= config.listenerConcurrencyLimit && requestId !== 'REQ-904' && !pendingRequest) {
        return {
          ok: false,
          error: `Concurrency limit reached (${config.listenerConcurrencyLimit} active session). End your current session before accepting another.`,
        };
      }
      const offer = incomingOffers.find((o) => o.id === requestId);
      if (!offer) {
        return { ok: false, error: 'This request is no longer available in the queue.' };
      }
      const newSessionId = `SES-${Math.floor(910 + Math.random() * 85)}`;
      const nowTime = formatTimeNow();
      const newSession: ChatSession = {
        id: newSessionId,
        requestId: offer.id,
        talkerPseudonym: offer.talkerPseudonym,
        listenerPseudonym: 'WarmHarbor-19',
        language: offer.language,
        topic: offer.topic,
        startedAt: nowTime,
        dateLabel: '03 Dec 2026',
        durationMinutes: 1,
        state: 'Active',
        messages: [
          {
            id: `m-sys-${Date.now()}`,
            senderRole: 'system',
            senderPseudonym: 'System',
            text: `Session started at ${nowTime} · Text messages stay private to this session`,
            timestamp: nowTime,
          },
          {
            id: `m-init-${Date.now()}`,
            senderRole: 'listener',
            senderPseudonym: 'WarmHarbor-19',
            text: `Hi ${offer.talkerPseudonym}. I'm WarmHarbor-19 and I'm here to listen about ${offer.topic.toLowerCase()} at your pace.`,
            timestamp: nowTime,
          },
        ],
      };
      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSessionId);
      setIncomingOffers((prev) => prev.filter((o) => o.id !== requestId));
      if (pendingRequest?.id === requestId) {
        setPendingRequest(null);
      }
      pushToast('success', `Matched session #${newSessionId} opened.`);
      return { ok: true };
    },
    [config.listenerConcurrencyLimit, incomingOffers, pendingRequest, pushToast, sessions]
  );

  const declineMatchOffer = useCallback(
    (requestId: string) => {
      setIncomingOffers((prev) => prev.filter((o) => o.id !== requestId));
      pushToast('info', 'Request returned to the eligible queue without penalty to your standing.');
    },
    [pushToast]
  );

  const simulateNextOffer = useCallback(() => {
    const sampleTopics = ['Work & burnout', 'Loneliness', 'Family & relationships', 'Life transitions'];
    const sampleLangs = ['English', 'Hindi'];
    const topic = sampleTopics[Math.floor(Math.random() * sampleTopics.length)];
    const language = sampleLangs[Math.floor(Math.random() * sampleLangs.length)];
    const nextOffer: SupportRequest = {
      id: `REQ-${Math.floor(920 + Math.random() * 75)}`,
      talkerPseudonym: PSEUDONYM_POOL[Math.floor(Math.random() * PSEUDONYM_POOL.length)],
      topic,
      language,
      chatMode: 'Private text-only',
      status: 'Offered',
      createdAt: formatTimeNow(),
      waitingDisplay: 'Waiting 1m 42s',
    };
    setIncomingOffers([nextOffer]);
    pushToast('info', `New compatible ${language} match offer received.`);
  }, [pushToast]);

  const sendChatMessage = useCallback(
    (sessionId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return { ok: false, error: 'Message cannot be empty.' };
      const targetSession = sessions.find((s) => s.id === sessionId);
      if (!targetSession) return { ok: false, error: 'Session not found.' };
      if (targetSession.state === 'Ended') {
        return { ok: false, error: 'This session has ended. New messages cannot be sent.' };
      }

      const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const nowTime = formatTimeNow();
      const senderPseudonym =
        chatPerspective === 'talker'
          ? targetSession.talkerPseudonym
          : targetSession.listenerPseudonym;

      const newMsg: ChatMessage = {
        id: msgId,
        senderRole: chatPerspective,
        senderPseudonym,
        text: clean,
        timestamp: nowTime,
        deliveryState: networkOffline ? 'Failed' : 'Delivered',
      };

      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, messages: [...s.messages, newMsg] } : s))
      );

      if (networkOffline) {
        pushToast('error', 'Connection lost — message saved locally and can be retried safely.');
        return { ok: true };
      }

      if (getStoredToken()) {
        void apiRequest(`/api/v1/sessions/${encodeURIComponent(sessionId)}/messages`, {
          method: 'POST',
          body: JSON.stringify({ text: clean, clientMessageId: msgId }),
        });
      }

      // If Talker sent a message while online, provide a realistic empathetic peer-listener reply
      if (chatPerspective === 'talker') {
        window.setTimeout(() => {
          setSessions((prev) =>
            prev.map((s) => {
              if (s.id !== sessionId || s.state === 'Ended') return s;
              const replyText =
                LISTENER_REPLIES[s.messages.length % LISTENER_REPLIES.length];
              const reply: ChatMessage = {
                id: `msg-rep-${Date.now()}`,
                senderRole: 'listener',
                senderPseudonym: s.listenerPseudonym,
                text: replyText,
                timestamp: formatTimeNow(),
              };
              return { ...s, messages: [...s.messages, reply] };
            })
          );
        }, 900);
      }

      return { ok: true };
    },
    [chatPerspective, networkOffline, pushToast, sessions]
  );

  const retryFailedMessage = useCallback(
    (sessionId: string, messageId: string) => {
      if (networkOffline) {
        pushToast('error', 'Still offline. Reconnect first to retry delivery without duplicates.');
        return;
      }
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                messages: s.messages.map((m) =>
                  m.id === messageId
                    ? { ...m, deliveryState: 'Delivered', timestamp: formatTimeNow() }
                    : m
                ),
              }
            : s
        )
      );
      pushToast('success', 'Message delivered without duplication.');
    },
    [networkOffline, pushToast]
  );

  const endChatSession = useCallback(
    (sessionId: string, endedBy: 'Talker' | 'Listener') => {
      const target = sessions.find((s) => s.id === sessionId);
      if (!target || target.state === 'Ended') return;

      const nowTime = formatTimeNow();
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          return {
            ...s,
            state: 'Ended',
            endedBy,
            pointsAwarded: true,
            messages: [
              ...s.messages,
              {
                id: `m-end-${Date.now()}`,
                senderRole: 'system',
                senderPseudonym: 'System',
                text: `Session ended by ${endedBy} at ${nowTime} · Closed sessions cannot be reopened`,
                timestamp: nowTime,
              },
            ],
          };
        })
      );

      // Award non-monetary recognition points once per unique session (FR-REWARD-01 / NFR-REL-01)
      if (getStoredToken()) {
        void apiRequest(`/api/v1/sessions/${encodeURIComponent(sessionId)}/end`, {
          method: 'POST',
          body: JSON.stringify({ endedBy }),
        });
      }
      setPointsLedger((prev) => {
        if (prev.some((entry) => entry.sessionId === sessionId)) return prev;
        return [
          {
            id: `PTS-${Math.floor(104 + Math.random() * 800)}`,
            sessionId,
            description: `Completed session #${sessionId}`,
            date: '03 Dec 2026',
            points: 20,
          },
          ...prev,
        ];
      });
    },
    [sessions]
  );

  const submitSessionFeedback = useCallback(
    (sessionId: string, helpful: boolean, rating?: number, comment?: string) => {
      let alreadySubmitted = false;
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          if (s.feedback) {
            alreadySubmitted = true;
            return s;
          }
          return {
            ...s,
            feedbackSkipped: false,
            feedback: {
              helpful,
              rating,
              comment,
              submittedAt: formatDateTimeNow(),
            },
          };
        })
      );
      if (!alreadySubmitted && helpful) {
        setWeeklyHelpfulSessions((c) => c + 1);
      }
      pushToast('success', 'Thank you—your post-session feedback has been recorded.');
    },
    [pushToast]
  );

  const skipSessionFeedback = useCallback(
    (sessionId: string) => {
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, feedbackSkipped: true } : s))
      );
      pushToast('info', 'Feedback skipped. Returned to your workspace.');
    },
    [pushToast]
  );

  const toggleListenerAvailability = useCallback(() => {
    setListenerOnline((prev) => {
      const next = !prev;
      pushToast(
        'info',
        next
          ? 'Availability set to Online. Compatible requests will appear in your queue.'
          : 'Availability paused. You will not receive new match offers while offline.'
      );
      return next;
    });
  }, [pushToast]);

  const submitListenerApplicationAndQuiz = useCallback(
    (params: {
      languages: string[];
      topics: string[];
      availabilityWindow: string;
      motivationSummary: string;
      modulesCompleted: boolean;
      quizScore: number;
      quizTotal: number;
    }) => {
      const passed = params.modulesCompleted && params.quizScore === params.quizTotal;
      const appId = currentApplicantId;
      setListenerApplications((prev) =>
        prev.map((app) =>
          app.id === appId
            ? {
                ...app,
                languages: params.languages,
                topics: params.topics,
                availabilityWindow: params.availabilityWindow,
                motivationSummary: params.motivationSummary,
                trainingCompleted: params.modulesCompleted,
                quizScore: params.quizScore,
                quizTotal: params.quizTotal,
                quizPassed: passed,
                status: passed ? 'Pending' : 'Draft',
                submittedAt: formatDateTimeNow(),
              }
            : app
        )
      );
      if (passed) {
        appendAudit(
          `Listener #${appId} completed training v1.2 and passed quiz (${params.quizScore}/${params.quizTotal})`,
          `Application #${appId}`
        );
      }
      return { passed, appId };
    },
    [appendAudit, currentApplicantId]
  );

  const reviewListenerApplication = useCallback(
    (appId: string, decision: 'Approved' | 'Rejected', reason: string) => {
      const target = listenerApplications.find((a) => a.id === appId);
      setListenerApplications((prev) =>
        prev.map((app) =>
          app.id === appId
            ? {
                ...app,
                status: decision,
                decisionReason:
                  reason.trim() ||
                  (decision === 'Approved'
                    ? 'Verified training completion and boundary quiz mastery.'
                    : 'Additional boundary review requested before activation.'),
                reviewedBy: 'You (Admin)',
                reviewedAt: formatDateTimeNow(),
              }
            : app
        )
      );
      if (target) {
        appendAudit(
          `Listener #${appId} (${target.pseudonym}) ${decision.toLowerCase()}`,
          `Application #${appId}`,
          reason.trim() || 'Recorded via Listener Review queue'
        );
        pushToast('success', `Applicant #${appId} ${decision.toLowerCase()} and logged to audit trail.`);
      }
    },
    [appendAudit, listenerApplications, pushToast]
  );

  const submitSafetyReport = useCallback(
    (params: {
      sessionId: string;
      reportedPseudonym: string;
      category: string;
      details: string;
    }) => {
      // Deduplicate identical open report for same session & category (FR-FEED-02 & Edge Case)
      const existing = safetyCases.find(
        (c) =>
          c.sessionId === params.sessionId &&
          c.category === params.category &&
          c.status !== 'Resolved'
      );
      if (existing) {
        setSafetyCases((prev) =>
          prev.map((c) =>
            c.id === existing.id
              ? {
                  ...c,
                  duplicateCount: c.duplicateCount + 1,
                  details: params.details
                    ? `${c.details}\n[Linked follow-up]: ${params.details}`
                    : c.details,
                }
              : c
          )
        );
        appendAudit(
          `Linked duplicate report to existing case #${existing.id}`,
          `Case #${existing.id}`,
          params.category
        );
        return { caseId: existing.id, deduplicated: true };
      }

      const caseId = `SC-${Math.floor(4085 + Math.random() * 900)}`;
      const severity: SafetyCase['severity'] =
        params.category === 'Urgent safety concern' ? 'High' : 'Medium';
      const newCase: SafetyCase = {
        id: caseId,
        sessionId: params.sessionId,
        reporterPseudonym: talkerAccount.pseudonym,
        reportedPseudonym: params.reportedPseudonym,
        category: params.category,
        severity,
        status: 'Open',
        reportedAt: formatTimeNow(),
        assignedTo: 'Unassigned',
        details: params.details.trim() || 'No additional narrative provided by reporter.',
        evidenceSummary: `Reported participant: ${params.reportedPseudonym}. Category: ${params.category}. Legal identifiers withheld from peer view.`,
        slaTarget: severity === 'High' ? 'Triage within 15 min (High)' : 'Triage within 4h (Medium)',
        duplicateCount: 1,
      };
      setSafetyCases((prev) => [newCase, ...prev]);
      appendAudit(
        `Safety report created (#${caseId} · ${severity} severity)`,
        `Case #${caseId}`,
        params.category
      );
      if (getStoredToken()) {
        void apiRequest('/api/v1/safety-cases', {
          method: 'POST',
          body: JSON.stringify(params),
        });
      }
      return { caseId, deduplicated: false };
    },
    [appendAudit, safetyCases, talkerAccount.pseudonym]
  );

  const updateSafetyCase = useCallback(
    (
      caseId: string,
      updates: Partial<Pick<SafetyCase, 'status' | 'severity' | 'assignedTo' | 'resolutionNote'>>,
      auditAction: string,
      reason: string
    ) => {
      setSafetyCases((prev) =>
        prev.map((c) => (c.id === caseId ? { ...c, ...updates } : c))
      );
      appendAudit(`${auditAction} on Case #${caseId}`, `Case #${caseId}`, reason);
      pushToast('success', `${auditAction} (Audit event recorded).`);
    },
    [appendAudit, pushToast]
  );

  const logEvidenceAccess = useCallback(
    (caseId: string) => {
      appendAudit(
        `Permitted case evidence inspected for #${caseId}`,
        `Case #${caseId}`,
        'Trust & Safety triage review'
      );
    },
    [appendAudit]
  );

  const logUnauthorizedAccessAttempt = useCallback(
    (resource: string) => {
      appendAudit(
        `Denied unauthorized access attempt to ${resource}`,
        resource,
        'RBAC least-privilege enforcement (NFR-SEC-01)'
      );
    },
    [appendAudit]
  );

  const createPrivacyRequest = useCallback(
    (type: 'Export' | 'Deletion') => {
      const hasOpenSafetyCase = safetyCases.some(
        (c) =>
          c.status !== 'Resolved' &&
          (c.reporterPseudonym === talkerAccount.pseudonym ||
            c.reportedPseudonym === talkerAccount.pseudonym)
      );
      const id =
        type === 'Export'
          ? `EXP-${Math.floor(1042 + Math.random() * 800)}`
          : `DEL-${Math.floor(2091 + Math.random() * 800)}`;

      const isHold = type === 'Deletion' && hasOpenSafetyCase;
      const req: PrivacyRequest = {
        id,
        type,
        pseudonym: talkerAccount.pseudonym,
        status: isHold ? 'Lawful Retention Hold' : 'Queued',
        createdAt: formatDateTimeNow(),
        note:
          type === 'Export'
            ? 'Export package queued for delivery to verified account channel.'
            : isHold
            ? 'Active safety case detected; lawful safety retention policy applies before final deletion.'
            : 'Account deletion queued under standard retention schedule.',
      };
      setPrivacyRequests((prev) => [req, ...prev]);
      if (getStoredToken()) {
        void apiRequest('/api/v1/users/me/privacy-requests', {
          method: 'POST',
          body: JSON.stringify({ type }),
        });
      }
      appendAudit(
        `${type} request #${id} recorded (${req.status})`,
        `Account ${talkerAccount.pseudonym}`,
        req.note
      );
      return req;
    },
    [appendAudit, safetyCases, talkerAccount.pseudonym]
  );

  return (
    <SafeCircleContext.Provider
      value={{
        route,
        navigate,
        currentRole,
        setCurrentRole,
        isAuthenticated,
        consentRecordedAt,
        signInWithConsent,
        signOut,
        talkerAccount,
        updateTalkerPreferences,
        regenerateTalkerPseudonym,
        accountsDirectory,
        updateAccountStatus,
        helplines,
        addOrUpdateHelpline,
        config,
        toggleLanguageConfig,
        toggleTopicConfig,
        addTopicConfig,
        updateSessionLimits,
        toggleIncidentSimulation,
        pendingRequest,
        incomingOffers,
        submitSupportRequest,
        cancelPendingRequest,
        acceptMatchOffer,
        declineMatchOffer,
        simulateNextOffer,
        sessions,
        activeSessionId,
        setActiveSessionId,
        chatPerspective,
        setChatPerspective,
        networkOffline,
        setNetworkOffline,
        sendChatMessage,
        retryFailedMessage,
        endChatSession,
        submitSessionFeedback,
        skipSessionFeedback,
        listenerOnline,
        toggleListenerAvailability,
        listenerApplications,
        currentApplicantId,
        submitListenerApplicationAndQuiz,
        reviewListenerApplication,
        pointsLedger,
        safetyCases,
        submitSafetyReport,
        updateSafetyCase,
        logEvidenceAccess,
        logUnauthorizedAccessAttempt,
        privacyRequests,
        createPrivacyRequest,
        auditLog,
        weeklyHelpfulSessions,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </SafeCircleContext.Provider>
  );
}

export function useSafeCircle() {
  const ctx = useContext(SafeCircleContext);
  if (!ctx) throw new Error('useSafeCircle must be used inside SafeCircleProvider');
  return ctx;
}
