import { getRepository } from '../repositories/index.js';
import type { AuditEvent, UserRole } from '../models/types.js';
import { formatDateTimeNow, generateShortId } from '../utils/time.js';

const ROLE_LABELS: Record<UserRole, string> = {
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

export async function recordAudit(params: {
  actor: string;
  role: UserRole | string;
  action: string;
  target: string;
  reason?: string;
}): Promise<AuditEvent> {
  const roleLabel =
    params.role in ROLE_LABELS ? ROLE_LABELS[params.role as UserRole] : params.role;
  const event: AuditEvent = {
    id: generateShortId('AUD'),
    actor: params.actor,
    role: roleLabel,
    action: params.action,
    target: params.target,
    ...(params.reason ? { reason: params.reason } : {}),
    timestamp: formatDateTimeNow(),
  };
  return getRepository().appendAuditEvent(event);
}
