import { getPubSub } from '../config/redis.js';
import type { ChatMessage, ChatSession, MoodCheckRecord, SupportRequest } from '../models/types.js';
import { getRepository } from '../repositories/index.js';
import { Errors } from '../utils/AppError.js';
import { sanitizeOfferForListener } from '../utils/sanitize.js';
import { formatDateLabel, formatDateTimeNow, formatTimeNow, generateShortId } from '../utils/time.js';
import { SESSION_COMPLETION_POINTS } from '../constants/domain.js';
import { trackEvent } from './analyticsService.js';

export async function getActiveSupportRequest(talkerPseudonym: string): Promise<SupportRequest | null> {
  const all = await getRepository().listSupportRequests({ talkerPseudonym });
  return all.find((r) => r.status === 'Pending' || r.status === 'Offered') || null;
}

export async function createSupportRequest(params: {
  userId: string;
  language: string;
  topic: string;
  moodCheck?: Omit<MoodCheckRecord, 'recordedAt'> & { recordedAt?: string };
}): Promise<SupportRequest> {
  const repo = getRepository();
  const user = await repo.findUserById(params.userId);
  if (!user) throw Errors.notFound('User account not found.');
  if (user.status === 'Suspended' || user.status === 'Restricted') {
    throw Errors.forbidden('Your account is currently restricted from creating support requests.');
  }

  const cfg = await repo.getConfig();
  const langOk = cfg.supportedLanguages.some((l) => l.code === params.language && l.enabled);
  if (!langOk) throw Errors.badRequest(`Language "${params.language}" is not enabled.`);

  const topicOk = cfg.supportedTopics.some((t) => t.label === params.topic && t.enabled);
  if (!topicOk) throw Errors.badRequest(`Topic "${params.topic}" is not enabled.`);

  const req: SupportRequest = {
    id: generateShortId('REQ'),
    talkerPseudonym: user.pseudonym,
    topic: params.topic,
    language: params.language,
    chatMode: 'Private text-only',
    status: 'Offered',
    createdAt: formatTimeNow(),
    createdAtMs: Date.now(),
    waitingDisplay: 'Waiting just now',
    ...(params.moodCheck
      ? {
          moodCheck: {
            moods: params.moodCheck.moods,
            privateNote: params.moodCheck.privateNote,
            recordedAt: params.moodCheck.recordedAt || formatTimeNow(),
          },
        }
      : {}),
  };

  const created = await repo.createSupportRequest(req);
  if (params.moodCheck && params.moodCheck.moods.length > 0) {
    await trackEvent('mood_check_completed', {
      response_category: params.moodCheck.moods[0],
      locale: params.language,
    });
  }
  await trackEvent('support_request_created', {
    topic_id: params.topic,
    language: params.language,
    request_id: created.id,
  });
  return created;
}

export async function cancelSupportRequest(
  requestId: string,
  talkerPseudonym: string
): Promise<{ cancelled: boolean; request: SupportRequest }> {
  const repo = getRepository();
  const existing = await repo.findSupportRequestById(requestId);
  if (!existing) throw Errors.notFound('Support request not found.');
  if (existing.talkerPseudonym !== talkerPseudonym) {
    throw Errors.forbidden('You can only cancel your own support request.');
  }
  if (existing.status === 'Cancelled') {
    return { cancelled: false, request: existing };
  }
  if (existing.status === 'Matched') {
    throw Errors.conflict('Request has already been matched into a session.');
  }
  const updated = await repo.updateSupportRequest(requestId, { status: 'Cancelled' });
  return { cancelled: true, request: updated! };
}

export async function listListenerOffers(userId: string) {
  const repo = getRepository();
  const user = await repo.findUserById(userId);
  if (!user) throw Errors.notFound('User account not found.');
  if (user.status !== 'Active' || !user.listenerOnline) {
    return [];
  }
  const app = await repo.findApplicationByPseudonym(user.pseudonym);
  const preferredTopics = new Set(app?.topics || []);

  const offered = await repo.listSupportRequests({ status: 'Offered' });
  const compatible = offered
    .filter(
      (o) =>
        o.talkerPseudonym !== user.pseudonym &&
        (user.preferredLanguages.length === 0 || user.preferredLanguages.includes(o.language))
    )
    .sort((a, b) => {
      // Rank by topic match first, then oldest waiting request (FR-MATCH-01)
      const aTopicScore = preferredTopics.has(a.topic) ? 1 : 0;
      const bTopicScore = preferredTopics.has(b.topic) ? 1 : 0;
      if (aTopicScore !== bTopicScore) return bTopicScore - aTopicScore;
      return (a.createdAtMs || 0) - (b.createdAtMs || 0);
    });
  return compatible.map(sanitizeOfferForListener);
}

export async function acceptOffer(
  requestId: string,
  listenerUserId: string
): Promise<ChatSession> {
  const repo = getRepository();
  const listener = await repo.findUserById(listenerUserId);
  if (!listener) throw Errors.notFound('Listener account not found.');
  if (listener.status !== 'Active') {
    throw Errors.forbidden('Account is not active.');
  }

  const cfg = await repo.getConfig();
  const listenerSessions = await repo.listSessionsForParticipant(listener.pseudonym);
  const activeCount = listenerSessions.filter(
    (s) => s.state === 'Active' && s.listenerPseudonym === listener.pseudonym
  ).length;

  if (activeCount >= cfg.listenerConcurrencyLimit) {
    throw Errors.conflict(
      `Concurrency limit reached (${cfg.listenerConcurrencyLimit} active session). End your current session before accepting another.`
    );
  }

  const offer = await repo.findSupportRequestById(requestId);
  if (!offer) {
    throw Errors.notFound('This request does not exist.');
  }
  if (offer.status !== 'Offered' && offer.status !== 'Pending') {
    throw Errors.conflict('This request is no longer available in the queue.');
  }
  if (offer.talkerPseudonym === listener.pseudonym) {
    throw Errors.conflict('Cannot match with your own support request.');
  }

  // Atomic claim ensures two simultaneous listener accepts cannot both win (FR-MATCH-02)
  const claimed = await repo.claimSupportRequestForMatch(requestId);
  if (!claimed) {
    throw Errors.conflict('This request has already been claimed by another listener.');
  }

  const nowTime = formatTimeNow();
  const session: ChatSession = {
    id: generateShortId('SES'),
    requestId: claimed.id,
    talkerPseudonym: claimed.talkerPseudonym,
    listenerPseudonym: listener.pseudonym,
    language: claimed.language,
    topic: claimed.topic,
    startedAt: nowTime,
    dateLabel: formatDateLabel(),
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
        senderPseudonym: listener.pseudonym,
        text: `Hi ${claimed.talkerPseudonym}. I'm ${listener.pseudonym} and I'm here to listen about ${claimed.topic.toLowerCase()} at your pace.`,
        timestamp: nowTime,
      },
    ],
  };

  const createdSession = await repo.createSession(session);
  await trackEvent('match_accepted', { match_id: claimed.id });
  await trackEvent('chat_session_started', { session_id: createdSession.id, mode: 'Private text-only' });
  return createdSession;
}

export async function declineOffer(requestId: string): Promise<{ declined: boolean; penalty: false }> {
  const offer = await getRepository().findSupportRequestById(requestId);
  if (!offer || offer.status !== 'Offered') {
    throw Errors.notFound('Offer not found in active queue.');
  }
  // Request remains Offered for other eligible listeners; zero penalty to listener standing
  return { declined: true, penalty: false };
}

function assertParticipant(session: ChatSession, pseudonym: string): 'talker' | 'listener' {
  if (session.talkerPseudonym === pseudonym) return 'talker';
  if (session.listenerPseudonym === pseudonym) return 'listener';
  throw Errors.forbidden('You are not a participant in this private chat session.');
}

export async function listMySessions(pseudonym: string): Promise<ChatSession[]> {
  return getRepository().listSessionsForParticipant(pseudonym);
}

export async function getSessionById(sessionId: string, pseudonym: string): Promise<ChatSession> {
  const session = await getRepository().findSessionById(sessionId);
  if (!session) throw Errors.notFound('Chat session not found.');
  assertParticipant(session, pseudonym);
  return session;
}

export async function sendMessage(params: {
  sessionId: string;
  senderUserId: string;
  text: string;
  clientMessageId?: string;
}): Promise<{ message: ChatMessage; deduplicated: boolean }> {
  const repo = getRepository();
  const user = await repo.findUserById(params.senderUserId);
  if (!user) throw Errors.notFound('User account not found.');
  if (user.status === 'Suspended') {
    throw Errors.forbidden('Suspended accounts cannot send messages.');
  }

  const session = await repo.findSessionById(params.sessionId);
  if (!session) throw Errors.notFound('Chat session not found.');
  const senderRole = assertParticipant(session, user.pseudonym);

  if (session.state === 'Ended') {
    throw Errors.conflict('This session has ended. New messages cannot be sent.');
  }

  if (params.clientMessageId) {
    const existing = session.messages.find((m) => m.clientMessageId === params.clientMessageId);
    if (existing) {
      return { message: existing, deduplicated: true };
    }
  }

  const msg: ChatMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...(params.clientMessageId ? { clientMessageId: params.clientMessageId } : {}),
    senderRole,
    senderPseudonym: user.pseudonym,
    text: params.text.trim(),
    timestamp: formatTimeNow(),
    deliveryState: 'Delivered',
  };

  await repo.appendMessage(session.id, msg);
  await getPubSub().publish(
    `ws:session:${session.id}`,
    JSON.stringify({ type: 'chat:message', sessionId: session.id, message: msg })
  );

  return { message: msg, deduplicated: false };
}

export async function endSession(
  sessionId: string,
  callerPseudonym: string,
  endedByOverride?: 'Talker' | 'Listener'
): Promise<ChatSession> {
  const repo = getRepository();
  const session = await repo.findSessionById(sessionId);
  if (!session) throw Errors.notFound('Chat session not found.');
  const participantRole = assertParticipant(session, callerPseudonym);

  if (session.state === 'Ended') {
    return session;
  }

  const endedBy = endedByOverride || (participantRole === 'talker' ? 'Talker' : 'Listener');
  const nowTime = formatTimeNow();
  const endMsg: ChatMessage = {
    id: `m-end-${Date.now()}`,
    senderRole: 'system',
    senderPseudonym: 'System',
    text: `Session ended by ${endedBy} at ${nowTime} · Closed sessions cannot be reopened`,
    timestamp: nowTime,
  };

  await repo.appendMessage(session.id, endMsg);
  const updated = await repo.updateSession(session.id, {
    state: 'Ended',
    endedBy,
    pointsAwarded: true,
  });

  await repo.awardPointsOnce({
    id: generateShortId('PTS'),
    listenerPseudonym: session.listenerPseudonym,
    sessionId: session.id,
    description: `Completed session #${session.id}`,
    date: formatDateLabel(),
    points: SESSION_COMPLETION_POINTS,
  });

  await getPubSub().publish(
    `ws:session:${session.id}`,
    JSON.stringify({ type: 'session:ended', sessionId: session.id, session: updated })
  );

  await trackEvent('chat_session_ended', { end_reason: endedBy });

  return updated!;
}

export async function submitFeedback(params: {
  sessionId: string;
  callerPseudonym: string;
  skipped: boolean;
  helpful?: boolean;
  rating?: number;
  comment?: string;
}): Promise<ChatSession> {
  const repo = getRepository();
  const session = await repo.findSessionById(params.sessionId);
  if (!session) throw Errors.notFound('Chat session not found.');
  assertParticipant(session, params.callerPseudonym);

  if (session.state !== 'Ended') {
    throw Errors.badRequest('Post-session feedback can only be submitted after the session ends.');
  }
  if (session.feedback) {
    throw Errors.conflict('Feedback has already been submitted for this session.');
  }

  if (params.skipped) {
    const updated = await repo.updateSession(session.id, { feedbackSkipped: true });
    return updated!;
  }

  const updated = await repo.updateSession(session.id, {
    feedbackSkipped: false,
    feedback: {
      helpful: Boolean(params.helpful),
      ...(params.rating ? { rating: params.rating } : {}),
      ...(params.comment ? { comment: params.comment } : {}),
      submittedAt: formatDateTimeNow(),
    },
  });
  await trackEvent('feedback_submitted', {
    helpful_flag: Boolean(params.helpful),
    ...(params.rating ? { rating: params.rating } : {}),
  });
  return updated!;
}
