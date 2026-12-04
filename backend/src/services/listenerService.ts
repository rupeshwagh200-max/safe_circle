import { TRAINING_VERSION } from '../constants/domain.js';
import type { ListenerApplication, PointsLedgerEntry } from '../models/types.js';
import { getRepository } from '../repositories/index.js';
import { Errors } from '../utils/AppError.js';
import { formatDateTimeNow, generateShortId } from '../utils/time.js';
import { trackEvent } from './analyticsService.js';
import { recordAudit } from './auditService.js';

export async function getMyApplication(pseudonym: string): Promise<ListenerApplication | null> {
  return getRepository().findApplicationByPseudonym(pseudonym);
}

export async function submitApplicationAndQuiz(params: {
  userId: string;
  languages: string[];
  topics: string[];
  availabilityWindow: string;
  motivationSummary: string;
  modulesCompleted: boolean;
  answers: { q1: string; q2: string; q3: string };
}): Promise<{ passed: boolean; application: ListenerApplication }> {
  const repo = getRepository();
  const user = await repo.findUserById(params.userId);
  if (!user) throw Errors.notFound('User account not found.');

  const score =
    (params.answers.q1 === 'correct' ? 1 : 0) +
    (params.answers.q2 === 'correct' ? 1 : 0) +
    (params.answers.q3 === 'correct' ? 1 : 0);
  const quizTotal = 3;
  const passed = params.modulesCompleted && score === quizTotal;

  const existing = await repo.findApplicationByPseudonym(user.pseudonym);
  const appId = existing?.id || generateShortId('APP');

  const app: ListenerApplication = {
    id: appId,
    userId: user.id,
    pseudonym: user.pseudonym,
    languages: params.languages,
    topics: params.topics,
    availabilityWindow: params.availabilityWindow,
    motivationSummary: params.motivationSummary,
    trainingCompleted: params.modulesCompleted,
    trainingVersion: TRAINING_VERSION,
    quizScore: score,
    quizTotal,
    quizPassed: passed,
    status: existing?.status === 'Approved' ? 'Approved' : passed ? 'Pending' : 'Draft',
    submittedAt: formatDateTimeNow(),
  };

  await repo.upsertApplication(app);

  if (passed) {
    await trackEvent('listener_application_submitted', {
      application_id: appId,
      training_version: TRAINING_VERSION,
    });
    await recordAudit({
      actor: user.pseudonym,
      role: user.role,
      action: `Listener #${appId} completed training ${TRAINING_VERSION} and passed quiz (${score}/${quizTotal})`,
      target: `Application #${appId}`,
    });
  }

  return { passed, application: app };
}

export async function getAvailability(userId: string): Promise<{
  online: boolean;
  concurrencyLimit: number;
  activeSessionCount: number;
  languages: string[];
}> {
  const repo = getRepository();
  const user = await repo.findUserById(userId);
  if (!user) throw Errors.notFound('User account not found.');

  const cfg = await repo.getConfig();
  const sessions = await repo.listSessionsForParticipant(user.pseudonym);
  const activeSessionCount = sessions.filter(
    (s) => s.state === 'Active' && s.listenerPseudonym === user.pseudonym
  ).length;

  return {
    online: Boolean(user.listenerOnline),
    concurrencyLimit: cfg.listenerConcurrencyLimit,
    activeSessionCount,
    languages: user.preferredLanguages,
  };
}

export async function setAvailability(
  userId: string,
  online: boolean
): Promise<{ online: boolean }> {
  const repo = getRepository();
  const updated = await repo.updateUser(userId, { listenerOnline: online });
  if (!updated) throw Errors.notFound('User account not found.');
  return { online: Boolean(updated.listenerOnline) };
}

export async function getPointsSummary(pseudonym: string): Promise<{
  totalPoints: number;
  entries: PointsLedgerEntry[];
}> {
  const entries = await getRepository().listPointsForListener(pseudonym);
  const totalPoints = entries.reduce((sum, e) => sum + e.points, 0);
  return { totalPoints, entries };
}
