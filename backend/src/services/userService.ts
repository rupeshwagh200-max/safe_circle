import type { PrivacyRequest, UserAccount } from '../models/types.js';
import { getRepository } from '../repositories/index.js';
import { Errors } from '../utils/AppError.js';
import { formatDateTimeNow, generateShortId } from '../utils/time.js';
import { trackEvent } from './analyticsService.js';
import { recordAudit } from './auditService.js';
import { generateUniquePseudonym } from './authService.js';

export async function getCurrentUser(userId: string): Promise<UserAccount> {
  const user = await getRepository().findUserById(userId);
  if (!user) throw Errors.notFound('User account not found.');
  return user;
}

export async function updatePreferences(
  userId: string,
  preferredLanguages: string[],
  matchAlertsEnabled: boolean
): Promise<UserAccount> {
  const repo = getRepository();
  const cfg = await repo.getConfig();
  const enabledCodes = new Set(
    cfg.supportedLanguages.filter((l) => l.enabled).map((l) => l.code)
  );
  for (const lang of preferredLanguages) {
    if (!enabledCodes.has(lang)) {
      throw Errors.badRequest(`Language "${lang}" is not currently enabled for matching.`);
    }
  }
  const updated = await repo.updateUser(userId, { preferredLanguages, matchAlertsEnabled });
  if (!updated) throw Errors.notFound('User account not found.');
  return updated;
}

export async function regeneratePseudonym(userId: string): Promise<UserAccount> {
  const repo = getRepository();
  const current = await repo.findUserById(userId);
  if (!current) throw Errors.notFound('User account not found.');

  let nextName = await generateUniquePseudonym();
  if (nextName === current.pseudonym) {
    nextName = await generateUniquePseudonym();
  }
  const updated = await repo.updateUser(userId, { pseudonym: nextName });
  if (!updated) throw Errors.notFound('User account not found.');

  await recordAudit({
    actor: updated.pseudonym,
    role: updated.role,
    action: `Session pseudonym regenerated (${current.pseudonym} -> ${updated.pseudonym})`,
    target: `Account ${updated.id}`,
  });

  return updated;
}

export async function listMyPrivacyRequests(pseudonym: string): Promise<PrivacyRequest[]> {
  return getRepository().listPrivacyRequests(pseudonym);
}

export async function createPrivacyRequest(
  userId: string,
  type: 'Export' | 'Deletion'
): Promise<PrivacyRequest> {
  const repo = getRepository();
  const user = await repo.findUserById(userId);
  if (!user) throw Errors.notFound('User account not found.');

  const safetyCases = await repo.listSafetyCases();
  const hasOpenSafetyCase = safetyCases.some(
    (c) =>
      c.status !== 'Resolved' &&
      (c.reporterPseudonym === user.pseudonym || c.reportedPseudonym === user.pseudonym)
  );

  const isHold = type === 'Deletion' && hasOpenSafetyCase;
  const req: PrivacyRequest = {
    id: generateShortId(type === 'Export' ? 'EXP' : 'DEL'),
    type,
    pseudonym: user.pseudonym,
    status: isHold ? 'Lawful Retention Hold' : 'Queued',
    createdAt: formatDateTimeNow(),
    note:
      type === 'Export'
        ? 'Export package queued for delivery to verified account channel.'
        : isHold
        ? 'Active safety case detected; lawful safety retention policy applies before final deletion.'
        : 'Account deletion queued under standard retention schedule.',
  };

  await repo.createPrivacyRequest(req);
  if (type === 'Deletion') {
    await trackEvent('account_deletion_requested', { request_channel: 'web' });
  }
  await recordAudit({
    actor: user.pseudonym,
    role: user.role,
    action: `${type} request #${req.id} recorded (${req.status})`,
    target: `Account ${user.pseudonym}`,
    reason: req.note,
  });

  return req;
}

export async function exportUserData(userId: string) {
  const repo = getRepository();
  const user = await repo.findUserById(userId);
  if (!user) throw Errors.notFound('User account not found.');

  const [supportRequests, sessions, privacyRequests] = await Promise.all([
    repo.listSupportRequests({ talkerPseudonym: user.pseudonym }),
    repo.listSessionsForParticipant(user.pseudonym),
    repo.listPrivacyRequests(user.pseudonym),
  ]);

  await recordAudit({
    actor: user.pseudonym,
    role: user.role,
    action: 'Generated user data export package',
    target: `Account ${user.id}`,
  });

  return {
    generatedAt: new Date().toISOString(),
    account: user,
    supportRequests,
    sessions,
    privacyRequests,
  };
}
