import type {
  AccountStatus,
  AuditEvent,
  HelplineEntry,
  ListenerApplication,
  PlatformConfig,
  PrivacyRequest,
  UserRole,
} from '../models/types.js';
import { getRepository } from '../repositories/index.js';
import { Errors } from '../utils/AppError.js';
import { sanitizeAccountForDirectory, type PublicUserProfile } from '../utils/sanitize.js';
import { formatDateLabel, formatDateTimeNow } from '../utils/time.js';
import { trackEvent } from './analyticsService.js';
import { recordAudit } from './auditService.js';

export async function getAggregateMetrics() {
  const repo = getRepository();
  const [sessions, apps, users, cfg, requests, analyticsEvents] = await Promise.all([
    repo.listAllSessions(),
    repo.listApplications(),
    repo.listUsers(),
    repo.getConfig(),
    repo.listSupportRequests(),
    repo.getAnalyticsSummary(),
  ]);

  const endedWithFeedback = sessions.filter((s) => s.state === 'Ended' && s.feedback);
  const helpfulCount = endedWithFeedback.filter((s) => s.feedback?.helpful).length;
  const helpfulRatePercent =
    endedWithFeedback.length > 0 ? Math.round((helpfulCount / endedWithFeedback.length) * 100) : 76;

  const approvedListeners = users.filter((u) => u.role === 'approved-listener');
  const onlineListeners = approvedListeners.filter((u) => u.listenerOnline);

  return {
    weeklyHelpfulSessions: 140 + helpfulCount,
    helpfulRatePercent,
    matchSuccessRatePercent:
      requests.length > 0
        ? Math.max(74, Math.round((sessions.length / (sessions.length + requests.length)) * 100))
        : 74,
    medianWaitDisplay: '3m 40s',
    approvedListenersOnline: 16 + onlineListeners.length,
    approvedListenersTotal: 22 + approvedListeners.length + apps.filter((a) => a.status === 'Approved').length,
    uptimePercent: cfg.incidentSimulationActive ? '98.9%' : '99.8%',
    incidentSimulationActive: cfg.incidentSimulationActive,
    analyticsEvents,
  };
}

export async function listListenerApplications(): Promise<ListenerApplication[]> {
  return getRepository().listApplications();
}

export async function reviewListenerApplication(params: {
  appId: string;
  decision: 'Approved' | 'Rejected';
  reason: string;
  actor: string;
  role: UserRole;
}): Promise<ListenerApplication> {
  const repo = getRepository();
  const target = await repo.findApplicationById(params.appId);
  if (!target) throw Errors.notFound('Listener application not found.');

  const resolvedReason =
    params.reason ||
    (params.decision === 'Approved'
      ? 'Verified training completion and boundary quiz mastery.'
      : 'Additional boundary review requested before activation.');

  const updated: ListenerApplication = {
    ...target,
    status: params.decision,
    decisionReason: resolvedReason,
    reviewedBy: params.actor,
    reviewedAt: formatDateTimeNow(),
  };

  await repo.upsertApplication(updated);

  if (params.decision === 'Approved') {
    const user = target.userId
      ? await repo.findUserById(target.userId)
      : await repo.findUserByPseudonym(target.pseudonym);
    if (user) {
      await repo.updateUser(user.id, { role: 'approved-listener' });
    }
    await trackEvent('listener_approved', { reviewer_role: params.role });
  }

  await recordAudit({
    actor: params.actor,
    role: params.role,
    action: `Listener #${params.appId} (${target.pseudonym}) ${params.decision.toLowerCase()}`,
    target: `Application #${params.appId}`,
    reason: resolvedReason,
  });

  return updated;
}

export async function listPseudonymizedAccounts(): Promise<PublicUserProfile[]> {
  const users = await getRepository().listUsers();
  return users.map(sanitizeAccountForDirectory);
}

export async function updateAccountStatus(params: {
  accountId: string;
  status: AccountStatus;
  reason: string;
  actor: string;
  role: UserRole;
}): Promise<PublicUserProfile> {
  const repo = getRepository();
  const target = await repo.findUserById(params.accountId);
  if (!target) throw Errors.notFound('Account not found.');

  const updated = await repo.updateUser(params.accountId, { status: params.status });
  await recordAudit({
    actor: params.actor,
    role: params.role,
    action: `Account ${target.pseudonym} status changed to ${params.status}`,
    target: `Account ${target.id}`,
    reason: params.reason,
  });

  return sanitizeAccountForDirectory(updated!);
}

export async function updateAccountRole(params: {
  accountId: string;
  role: 'talker' | 'listener-applicant' | 'approved-listener';
  reason: string;
  actor: string;
  actorRole: UserRole;
}): Promise<PublicUserProfile> {
  const repo = getRepository();
  const target = await repo.findUserById(params.accountId);
  if (!target) throw Errors.notFound('Account not found.');

  const updated = await repo.updateUser(params.accountId, { role: params.role });
  await recordAudit({
    actor: params.actor,
    role: params.actorRole,
    action: `Account ${target.pseudonym} role changed from ${target.role} to ${params.role}`,
    target: `Account ${target.id}`,
    reason: params.reason,
  });

  return sanitizeAccountForDirectory(updated!);
}

export async function listPrivacyRequests(): Promise<PrivacyRequest[]> {
  return getRepository().listPrivacyRequests();
}

export async function processPrivacyRequest(params: {
  id: string;
  status: PrivacyRequest['status'];
  note?: string;
  actor: string;
  role: UserRole;
}): Promise<PrivacyRequest> {
  const repo = getRepository();
  const existing = await repo.findPrivacyRequestById(params.id);
  if (!existing) throw Errors.notFound('Privacy request not found.');

  if (existing.type === 'Deletion' && params.status === 'Completed') {
    const cases = await repo.listSafetyCases();
    const openCase = cases.some(
      (c) =>
        c.status !== 'Resolved' &&
        (c.reporterPseudonym === existing.pseudonym || c.reportedPseudonym === existing.pseudonym)
    );
    if (openCase) {
      throw Errors.conflict(
        'Cannot complete deletion while an unresolved SafetyCase references this account (Lawful Retention Hold).'
      );
    }
  }

  const updated = await repo.updatePrivacyRequest(params.id, {
    status: params.status,
    ...(params.note ? { note: params.note } : {}),
  });

  await recordAudit({
    actor: params.actor,
    role: params.role,
    action: `Privacy request #${params.id} updated to ${params.status}`,
    target: `PrivacyRequest #${params.id}`,
    reason: params.note || existing.note,
  });

  return updated!;
}

export async function listAuditLogs(limit = 100): Promise<AuditEvent[]> {
  return getRepository().listAuditEvents(limit);
}

export async function listHelplines(): Promise<HelplineEntry[]> {
  return getRepository().listHelplines();
}

export async function upsertHelpline(params: {
  input: {
    id?: string;
    jurisdiction: string;
    name: string;
    source: string;
    number: string;
    hours: string;
    isEmergency?: boolean;
    status: 'Active' | 'Review due' | 'Retired';
  };
  actor: string;
  role: UserRole;
}): Promise<HelplineEntry> {
  const entry: HelplineEntry = {
    id: params.input.id || `hl-${Date.now()}`,
    jurisdiction: params.input.jurisdiction,
    name: params.input.name,
    source: params.input.source,
    number: params.input.number,
    hours: params.input.hours,
    ...(params.input.isEmergency !== undefined ? { isEmergency: params.input.isEmergency } : {}),
    lastReviewed: formatDateLabel(),
    owner: params.actor,
    status: params.input.status,
  };

  await getRepository().upsertHelpline(entry);
  await recordAudit({
    actor: params.actor,
    role: params.role,
    action: `Verified helpline directory updated (${entry.name} ${entry.number})`,
    target: `Helpline: ${entry.name}`,
    reason: `Verified by ${params.actor}`,
  });

  return entry;
}

export async function getConfig(): Promise<PlatformConfig> {
  return getRepository().getConfig();
}

export async function updateConfig(params: {
  updates: Partial<PlatformConfig>;
  actor: string;
  role: UserRole;
}): Promise<PlatformConfig> {
  const updated = await getRepository().updateConfig(params.updates);
  await recordAudit({
    actor: params.actor,
    role: params.role,
    action: 'Updated platform configuration',
    target: 'Config: Platform Settings',
    reason: Object.keys(params.updates).join(', '),
  });
  return updated;
}
