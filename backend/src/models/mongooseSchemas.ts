import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    pseudonym: { type: String, required: true, unique: true, index: true },
    contactIdentifier: { type: String, required: true, unique: true, index: true },
    role: { type: String, required: true },
    status: { type: String, required: true, default: 'Active' },
    consentVersion: { type: String, required: true },
    consentTimestamp: { type: String, required: true },
    preferredLanguages: { type: [String], default: ['English'] },
    matchAlertsEnabled: { type: Boolean, default: true },
    securityNoticesEnabled: { type: Boolean, default: true },
    listenerOnline: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const SupportRequestSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    talkerPseudonym: { type: String, required: true, index: true },
    topic: { type: String, required: true },
    language: { type: String, required: true },
    chatMode: { type: String, required: true, default: 'Private text-only' },
    status: { type: String, required: true, index: true },
    createdAt: { type: String, required: true },
    waitingDisplay: { type: String, required: true },
    moodCheck: {
      moods: [String],
      privateNote: String,
      recordedAt: String,
    },
  },
  { timestamps: false }
);

const ChatMessageSchema = new Schema(
  {
    id: { type: String, required: true },
    clientMessageId: { type: String },
    senderRole: { type: String, required: true },
    senderPseudonym: { type: String, required: true },
    text: { type: String, required: true },
    timestamp: { type: String, required: true },
    deliveryState: { type: String },
  },
  { _id: false }
);

const ChatSessionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    requestId: { type: String, required: true, index: true },
    talkerPseudonym: { type: String, required: true, index: true },
    listenerPseudonym: { type: String, required: true, index: true },
    language: { type: String, required: true },
    topic: { type: String, required: true },
    startedAt: { type: String, required: true },
    dateLabel: { type: String, required: true },
    durationMinutes: { type: Number, required: true },
    state: { type: String, required: true, index: true },
    endedBy: { type: String },
    messages: { type: [ChatMessageSchema], default: [] },
    feedback: {
      helpful: Boolean,
      rating: Number,
      comment: String,
      submittedAt: String,
    },
    feedbackSkipped: { type: Boolean },
    pointsAwarded: { type: Boolean },
  },
  { timestamps: false }
);

const ListenerApplicationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, index: true },
    pseudonym: { type: String, required: true, index: true },
    languages: { type: [String], default: [] },
    topics: { type: [String], default: [] },
    availabilityWindow: { type: String, required: true },
    motivationSummary: { type: String, required: true },
    trainingCompleted: { type: Boolean, required: true },
    trainingVersion: { type: String, required: true },
    quizScore: { type: Number, required: true },
    quizTotal: { type: Number, required: true },
    quizPassed: { type: Boolean, required: true },
    status: { type: String, required: true, index: true },
    submittedAt: { type: String, required: true },
    decisionReason: { type: String },
    reviewedBy: { type: String },
    reviewedAt: { type: String },
  },
  { timestamps: false }
);

const SafetyCaseSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    sessionId: { type: String, required: true, index: true },
    reporterPseudonym: { type: String, required: true },
    reportedPseudonym: { type: String, required: true, index: true },
    category: { type: String, required: true },
    severity: { type: String, required: true, index: true },
    status: { type: String, required: true, index: true },
    reportedAt: { type: String, required: true },
    assignedTo: { type: String, required: true },
    details: { type: String, required: true },
    evidenceSummary: { type: String, required: true },
    resolutionNote: { type: String },
    slaTarget: { type: String, required: true },
    duplicateCount: { type: Number, required: true, default: 1 },
  },
  { timestamps: false }
);
SafetyCaseSchema.index({ sessionId: 1, category: 1, status: 1 });

const PointsLedgerSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    listenerPseudonym: { type: String, index: true },
    sessionId: { type: String, sparse: true },
    description: { type: String, required: true },
    date: { type: String, required: true },
    points: { type: Number, required: true },
  },
  { timestamps: false }
);
PointsLedgerSchema.index({ listenerPseudonym: 1, sessionId: 1 }, { unique: true, sparse: true });

const AuditEventSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    actor: { type: String, required: true },
    role: { type: String, required: true },
    action: { type: String, required: true },
    target: { type: String, required: true },
    reason: { type: String },
    timestamp: { type: String, required: true },
  },
  { timestamps: true }
);

const PrivacyRequestSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    type: { type: String, required: true },
    pseudonym: { type: String, required: true, index: true },
    status: { type: String, required: true },
    createdAt: { type: String, required: true },
    note: { type: String, required: true },
  },
  { timestamps: false }
);

const HelplineSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    jurisdiction: { type: String, required: true },
    name: { type: String, required: true },
    source: { type: String, required: true },
    number: { type: String, required: true },
    hours: { type: String, required: true },
    isEmergency: { type: Boolean },
    lastReviewed: { type: String, required: true },
    owner: { type: String, required: true },
    status: { type: String, required: true },
  },
  { timestamps: false }
);

const PlatformConfigSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    supportedLanguages: [{ code: String, label: String, enabled: Boolean, _id: false }],
    supportedTopics: [{ id: String, label: String, enabled: Boolean, _id: false }],
    listenerConcurrencyLimit: { type: Number, required: true },
    maxSessionMinutes: { type: Number, required: true },
    pilotHours: { type: String, required: true },
    incidentSimulationActive: { type: Boolean, required: true },
  },
  { timestamps: false }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const SupportRequestModel =
  mongoose.models.SupportRequest || mongoose.model('SupportRequest', SupportRequestSchema);
export const ChatSessionModel =
  mongoose.models.ChatSession || mongoose.model('ChatSession', ChatSessionSchema);
export const ListenerApplicationModel =
  mongoose.models.ListenerApplication || mongoose.model('ListenerApplication', ListenerApplicationSchema);
export const SafetyCaseModel =
  mongoose.models.SafetyCase || mongoose.model('SafetyCase', SafetyCaseSchema);
export const PointsLedgerModel =
  mongoose.models.PointsLedger || mongoose.model('PointsLedger', PointsLedgerSchema);
export const AuditEventModel =
  mongoose.models.AuditEvent || mongoose.model('AuditEvent', AuditEventSchema);
export const PrivacyRequestModel =
  mongoose.models.PrivacyRequest || mongoose.model('PrivacyRequest', PrivacyRequestSchema);
export const HelplineModel =
  mongoose.models.Helpline || mongoose.model('Helpline', HelplineSchema);
export const PlatformConfigModel =
  mongoose.models.PlatformConfig || mongoose.model('PlatformConfig', PlatformConfigSchema);
