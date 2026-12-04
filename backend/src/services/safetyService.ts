import type { SafetyCase, UserRole } from '../models/types.js';
import { getRepository } from '../repositories/index.js';
import { Errors } from '../utils/AppError.js';
import { formatTimeNow, generateShortId } from '../utils/time.js';
import { trackEvent } from './analyticsService.js';
import { recordAudit } from './auditService.js';

export async function submitSafetyReport(params: {
  reporterPseudonym: string;
  reporterRole: UserRole;
  sessionId: string;
  reportedPseudonym: string;
  category: string;
  details: string;
}): Promise<{ safetyCase: SafetyCase; deduplicated: boolean }> {
  const repo = getRepository();

  const existing = await repo.findOpenSafetyCase(params.sessionId, params.category);
  if (existing) {
    const updatedDetails = params.details
      ? `${existing.details}\n[Linked follow-up]: ${params.details}`
      : existing.details;
    const updated = await repo.updateSafetyCase(existing.id, {
      duplicateCount: existing.duplicateCount + 1,
      details: updatedDetails,
    });
    await recordAudit({
      actor: params.reporterPseudonym,
      role: params.reporterRole,
      action: `Linked duplicate report to existing case #${existing.id}`,
      target: `Case #${existing.id}`,
      reason: params.category,
    });
    return { safetyCase: updated!, deduplicated: true };
  }

  const severity: SafetyCase['severity'] =
    params.category === 'Urgent safety concern' ? 'High' : 'Medium';
  const caseId = generateShortId('SC');

  const newCase: SafetyCase = {
    id: caseId,
    sessionId: params.sessionId,
    reporterPseudonym: params.reporterPseudonym,
    reportedPseudonym: params.reportedPseudonym,
    category: params.category,
    severity,
    status: 'Open',
    reportedAt: formatTimeNow(),
    assignedTo: 'Unassigned',
    details: params.details || 'No additional narrative provided by reporter.',
    evidenceSummary: `Reported participant: ${params.reportedPseudonym}. Category: ${params.category}. Legal identifiers withheld from peer view.`,
    slaTarget:
      severity === 'High' ? 'Triage within 15 min (High)' : 'Triage within 4h (Medium)',
    duplicateCount: 1,
  };

  await repo.createSafetyCase(newCase);
  await trackEvent('safety_report_created', {
    category: params.category,
    severity_initial: severity,
  });
  await recordAudit({
    actor: params.reporterPseudonym,
    role: params.reporterRole,
    action: `Safety report created (#${caseId} · ${severity} severity)`,
    target: `Case #${caseId}`,
    reason: params.category,
  });

  return { safetyCase: newCase, deduplicated: false };
}

export async function listSafetyCases(filter?: {
  severity?: string;
  status?: string;
}): Promise<SafetyCase[]> {
  const all = await getRepository().listSafetyCases();
  return all.filter((c) => {
    if (filter?.status && c.status !== filter.status) return false;
    if (filter?.severity && c.severity !== filter.severity) return false;
    return true;
  });
}

export async function inspectSafetyCase(
  caseId: string,
  actor: string,
  role: UserRole
): Promise<SafetyCase> {
  const found = await getRepository().findSafetyCaseById(caseId);
  if (!found) throw Errors.notFound('Safety case not found.');

  await recordAudit({
    actor,
    role,
    action: `Permitted case evidence inspected for #${caseId}`,
    target: `Case #${caseId}`,
    reason: 'Trust & Safety triage review',
  });

  return found;
}

export async function updateSafetyCase(params: {
  caseId: string;
  action: 'assign' | 'escalate' | 'suspend' | 'resolve';
  reason: string;
  actor: string;
  role: UserRole;
}): Promise<SafetyCase> {
  const repo = getRepository();
  const activeCase = await repo.findSafetyCaseById(params.caseId);
  if (!activeCase) throw Errors.notFound('Safety case not found.');

  const reasonText = params.reason || 'Routine Trust & Safety triage step';
  let updates: Partial<SafetyCase> = {};
  let auditAction = '';

  if (params.action === 'assign') {
    updates = {
      assignedTo: params.actor,
      status: activeCase.status === 'Open' ? 'Investigating' : activeCase.status,
    };
    auditAction = 'Case assigned to reviewer';
  } else if (params.action === 'escalate') {
    updates = { severity: 'High', status: 'Investigating', slaTarget: 'Triage within 15 min (High)' };
    auditAction = 'Case escalated to High severity';
  } else if (params.action === 'suspend') {
    const matchedAccount = await repo.findUserByPseudonym(activeCase.reportedPseudonym);
    if (matchedAccount) {
      await repo.updateUser(matchedAccount.id, { status: 'Suspended' });
      await recordAudit({
        actor: params.actor,
        role: params.role,
        action: `Account ${matchedAccount.pseudonym} status changed to Suspended`,
        target: `Account ${matchedAccount.id}`,
        reason: reasonText,
      });
    }
    updates = {
      status: 'Investigating',
      resolutionNote: `Account suspended: ${reasonText}`,
    };
    auditAction = `Participant ${activeCase.reportedPseudonym} suspended`;
  } else if (params.action === 'resolve') {
    updates = {
      status: 'Resolved',
      resolutionNote: reasonText,
    };
    auditAction = 'Case resolved & archived';
  }

  const updated = await repo.updateSafetyCase(params.caseId, updates);
  if (params.action === 'resolve') {
    await trackEvent('safety_case_resolved', { resolution_category: activeCase.category });
  }
  await recordAudit({
    actor: params.actor,
    role: params.role,
    action: `${auditAction} on Case #${params.caseId}`,
    target: `Case #${params.caseId}`,
    reason: reasonText,
  });

  return updated!;
}
