export type UserRole =
  | 'guest'
  | 'talker'
  | 'listener-applicant'
  | 'approved-listener'
  | 'support-admin'
  | 'trust-safety-admin'
  | 'operations-admin'
  | 'listener-reviewer'
  | 'platform-super-admin'
  | 'analyst';

export type AccountStatus = 'Active' | 'Restricted' | 'Suspended';

export interface UserAccount {
  id: string;
  pseudonym: string;
  contactIdentifier: string;
  role: UserRole;
  status: AccountStatus;
  consentVersion: string;
  consentTimestamp: string;
  preferredLanguages: string[];
  matchAlertsEnabled: boolean;
  securityNoticesEnabled: boolean;
  listenerOnline?: boolean;
}

export interface HelplineEntry {
  id: string;
  jurisdiction: string;
  name: string;
  source: string;
  number: string;
  hours: string;
  isEmergency?: boolean;
  lastReviewed: string;
  owner: string;
  status: 'Active' | 'Review due' | 'Retired';
}

export interface MoodCheckRecord {
  moods: string[];
  privateNote: string;
  recordedAt: string;
}

export interface SupportRequest {
  id: string;
  talkerPseudonym: string;
  topic: string;
  language: string;
  chatMode: 'Private text-only';
  status: 'Pending' | 'Offered' | 'Matched' | 'Cancelled' | 'Expired';
  createdAt: string;
  createdAtMs?: number;
  waitingDisplay: string;
  moodCheck?: MoodCheckRecord;
}

export type MessageDeliveryState = 'Delivered' | 'Sending' | 'Failed';

export interface ChatMessage {
  id: string;
  clientMessageId?: string;
  senderRole: 'talker' | 'listener' | 'system';
  senderPseudonym: string;
  text: string;
  timestamp: string;
  deliveryState?: MessageDeliveryState;
}

export interface SessionFeedback {
  helpful: boolean;
  rating?: number;
  comment?: string;
  submittedAt: string;
}

export interface ChatSession {
  id: string;
  requestId: string;
  talkerPseudonym: string;
  listenerPseudonym: string;
  language: string;
  topic: string;
  startedAt: string;
  dateLabel: string;
  durationMinutes: number;
  state: 'Active' | 'Ended';
  endedBy?: 'Talker' | 'Listener';
  messages: ChatMessage[];
  feedback?: SessionFeedback;
  feedbackSkipped?: boolean;
  pointsAwarded?: boolean;
}

export interface ListenerApplication {
  id: string;
  userId?: string;
  pseudonym: string;
  languages: string[];
  topics: string[];
  availabilityWindow: string;
  motivationSummary: string;
  trainingCompleted: boolean;
  trainingVersion: string;
  quizScore: number;
  quizTotal: number;
  quizPassed: boolean;
  status: 'Draft' | 'Pending' | 'Approved' | 'Rejected';
  submittedAt: string;
  decisionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface SafetyCase {
  id: string;
  sessionId: string;
  reporterPseudonym: string;
  reportedPseudonym: string;
  category: string;
  severity: 'High' | 'Medium' | 'Low';
  status: 'Open' | 'Triaged' | 'Investigating' | 'Resolved';
  reportedAt: string;
  assignedTo: string;
  details: string;
  evidenceSummary: string;
  resolutionNote?: string;
  slaTarget: string;
  duplicateCount: number;
}

export interface PointsLedgerEntry {
  id: string;
  listenerPseudonym?: string;
  sessionId?: string;
  description: string;
  date: string;
  points: number;
}

export interface AuditEvent {
  id: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  reason?: string;
  timestamp: string;
}

export interface PrivacyRequest {
  id: string;
  type: 'Export' | 'Deletion';
  pseudonym: string;
  status: 'Queued' | 'Lawful Retention Hold' | 'Completed';
  createdAt: string;
  note: string;
}

export interface PlatformConfig {
  supportedLanguages: { code: string; label: string; enabled: boolean }[];
  supportedTopics: { id: string; label: string; enabled: boolean }[];
  listenerConcurrencyLimit: number;
  maxSessionMinutes: number;
  pilotHours: string;
  incidentSimulationActive: boolean;
}

export interface AuthTokenPayload {
  sub: string;
  jti?: string;
  exp?: number;
  pseudonym: string;
  role: UserRole;
  staffMfa?: boolean;
}

export interface AnalyticsEvent {
  name: string;
  timestamp: string;
  properties: Record<string, string | number | boolean>;
}
