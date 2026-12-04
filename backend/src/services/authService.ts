import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import {
  AUTH_LOCKOUT_MS,
  CONSENT_VERSION,
  MAX_AUTH_FAILURES,
  OTP_TTL_MS,
  PSEUDONYM_ADJECTIVES,
  PSEUDONYM_NOUNS,
  PSEUDONYM_POOL,
  RECOVERY_TTL_MS,
} from '../constants/domain.js';
import type { AuthTokenPayload, UserAccount, UserRole } from '../models/types.js';
import { getRepository } from '../repositories/index.js';
import { Errors } from '../utils/AppError.js';
import { formatDateTimeNow, generateShortId } from '../utils/time.js';
import { trackEvent } from './analyticsService.js';
import { recordAudit } from './auditService.js';

function hashSecretCode(identifier: string, code: string): string {
  return crypto
    .createHmac('sha256', env.otpHmacSecret)
    .update(`${identifier.toLowerCase()}:${code}`)
    .digest('hex');
}

function constantTimeEquals(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function issueToken(payload: Omit<AuthTokenPayload, 'jti'>): string {
  return jwt.sign({ ...payload, jti: crypto.randomUUID() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export async function generateUniquePseudonym(): Promise<string> {
  const repo = getRepository();
  for (const candidate of PSEUDONYM_POOL) {
    if (!(await repo.findUserByPseudonym(candidate))) {
      return candidate;
    }
  }
  for (let i = 0; i < 20; i++) {
    const adj = PSEUDONYM_ADJECTIVES[crypto.randomInt(0, PSEUDONYM_ADJECTIVES.length)];
    const noun = PSEUDONYM_NOUNS[crypto.randomInt(0, PSEUDONYM_NOUNS.length)];
    const num = crypto.randomInt(10, 99);
    const candidate = `${adj}${noun}-${num}`;
    if (!(await repo.findUserByPseudonym(candidate))) {
      return candidate;
    }
  }
  return `Member-${crypto.randomInt(1000, 9999)}`;
}

export async function sendOtp(identifier: string): Promise<{
  sent: true;
  message: string;
  previewCode?: string;
}> {
  const repo = getRepository();
  const key = identifier.trim().toLowerCase();
  const existing = await repo.getOtpChallenge(key);
  const now = Date.now();

  if (existing?.lockedUntil && existing.lockedUntil > now) {
    throw Errors.rateLimited(
      'Too many invalid attempts. Authentication is temporarily rate-limited for account protection.'
    );
  }

  const code = env.demoOtpCode || String(crypto.randomInt(100000, 999999));
  await repo.saveOtpChallenge(key, {
    identifier: key,
    codeHash: hashSecretCode(key, code),
    expiresAt: now + OTP_TTL_MS,
    failedAttempts: existing?.failedAttempts || 0,
    lockedUntil: null,
  });

  return {
    sent: true,
    message: `Verification code sent to ${identifier}.`,
    ...(!env.isProd && env.demoOtpCode ? { previewCode: code } : {}),
  };
}

export async function verifyOtp(params: {
  identifier: string;
  otp: string;
  ageConsentAccepted: true;
  role: 'talker' | 'listener-applicant';
}): Promise<{
  token: string;
  user: UserAccount;
  consentRecordedAt: string;
}> {
  const repo = getRepository();
  const key = params.identifier.trim().toLowerCase();
  const now = Date.now();

  let challenge = await repo.getOtpChallenge(key);
  // Allow pilot preview OTP code even if user skipped pressing "Send code" first
  if (!challenge && env.demoOtpCode) {
    challenge = {
      identifier: key,
      codeHash: hashSecretCode(key, env.demoOtpCode),
      expiresAt: now + OTP_TTL_MS,
      failedAttempts: 0,
      lockedUntil: null,
    };
  }

  if (!challenge || challenge.expiresAt < now) {
    throw Errors.unauthorized('Verification code expired or not requested. Request a new code.');
  }

  if (challenge.lockedUntil && challenge.lockedUntil > now) {
    throw Errors.rateLimited(
      'Too many invalid attempts. Authentication is temporarily rate-limited for account protection.'
    );
  }

  const providedHash = hashSecretCode(key, params.otp);
  if (!constantTimeEquals(providedHash, challenge.codeHash)) {
    const failures = challenge.failedAttempts + 1;
    const lockedUntil = failures >= MAX_AUTH_FAILURES ? now + AUTH_LOCKOUT_MS : null;
    await repo.saveOtpChallenge(key, {
      ...challenge,
      failedAttempts: failures,
      lockedUntil,
    });
    if (lockedUntil) {
      throw Errors.rateLimited(
        'Too many invalid attempts. Authentication is temporarily rate-limited for account protection.'
      );
    }
    throw Errors.unauthorized('Invalid verification code.');
  }

  // Reset failures on success
  await repo.saveOtpChallenge(key, {
    ...challenge,
    failedAttempts: 0,
    lockedUntil: null,
    expiresAt: now,
  });

  const ts = formatDateTimeNow();
  let isNewAccount = false;
  let user = await repo.findUserByContact(key);
  if (!user) {
    isNewAccount = true;
    const newUser: UserAccount = {
      id: generateShortId('USR'),
      pseudonym: await generateUniquePseudonym(),
      contactIdentifier: key,
      role: params.role,
      status: 'Active',
      consentVersion: CONSENT_VERSION,
      consentTimestamp: ts,
      preferredLanguages: ['English'],
      matchAlertsEnabled: true,
      securityNoticesEnabled: true,
      listenerOnline: false,
    };
    user = await repo.createUser(newUser);
  } else {
    const nextRole: UserRole =
      user.role === 'approved-listener' ? 'approved-listener' : params.role;
    const updated = await repo.updateUser(user.id, {
      consentVersion: CONSENT_VERSION,
      consentTimestamp: ts,
      role: nextRole,
    });
    if (updated) user = updated;
  }

  if (isNewAccount) {
    await trackEvent('account_registered', {
      role_intent: params.role,
      consent_version: CONSENT_VERSION,
    });
  }
  await trackEvent('age_consent_confirmed', { consent_version: CONSENT_VERSION });

  await recordAudit({
    actor: user.pseudonym,
    role: user.role,
    action: `Authenticated with 18+ age and boundary consent (${CONSENT_VERSION})`,
    target: `Account ${user.pseudonym}`,
    reason: 'Verified OTP sign-in',
  });

  const token = issueToken({
    sub: user.id,
    pseudonym: user.pseudonym,
    role: user.role,
    staffMfa: false,
  });

  return { token, user, consentRecordedAt: ts };
}

export async function staffMfaSignIn(params: {
  role:
    | 'support-admin'
    | 'trust-safety-admin'
    | 'operations-admin'
    | 'listener-reviewer'
    | 'platform-super-admin'
    | 'analyst';
  mfaCode: string;
  identifier?: string;
}): Promise<{
  token: string;
  user: UserAccount;
}> {
  const expectedMfa = env.demoStaffMfaCode;
  if (expectedMfa) {
    const expectedHash = hashSecretCode(`staff:${params.role}`, expectedMfa);
    const actualHash = hashSecretCode(`staff:${params.role}`, params.mfaCode);
    if (!constantTimeEquals(expectedHash, actualHash)) {
      throw Errors.unauthorized('Invalid 6-digit MFA authenticator code.');
    }
  } else if (env.isProd) {
    throw Errors.unauthorized('Staff MFA verifier is not configured.');
  }

  const staffLabels: Record<typeof params.role, string> = {
    'support-admin': 'SupportAdmin-01',
    'trust-safety-admin': 'SafetyLead-01',
    'operations-admin': 'OpsAdmin-02',
    'listener-reviewer': 'Reviewer-01',
    'platform-super-admin': 'SuperAdmin-01',
    analyst: 'Analyst-01',
  };

  const pseudonym = staffLabels[params.role];
  const ts = formatDateTimeNow();
  const user: UserAccount = {
    id: `STAFF-${params.role}`,
    pseudonym,
    contactIdentifier: params.identifier || 'staff@safecircle.org',
    role: params.role,
    status: 'Active',
    consentVersion: CONSENT_VERSION,
    consentTimestamp: ts,
    preferredLanguages: ['English'],
    matchAlertsEnabled: false,
    securityNoticesEnabled: true,
  };

  await recordAudit({
    actor: pseudonym,
    role: params.role,
    action: `Staff MFA verified for ${params.role}`,
    target: `Portal ${params.role}`,
    reason: 'IAM MFA verification',
  });

  const token = issueToken({
    sub: user.id,
    pseudonym: user.pseudonym,
    role: user.role,
    staffMfa: true,
  });

  return { token, user };
}

export async function requestRecovery(identifier: string): Promise<{
  message: string;
  previewRecoveryToken?: string;
}> {
  // Never confirm whether a specific email or phone is registered (FR-AUTH-05)
  const repo = getRepository();
  const key = identifier.trim().toLowerCase();
  const existing = await repo.findUserByContact(key);
  let previewRecoveryToken: string | undefined;

  if (existing && existing.status !== 'Suspended') {
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = hashSecretCode('recovery', rawToken);
    await repo.saveRecoveryChallenge(tokenHash, {
      identifier: key,
      expiresAt: Date.now() + RECOVERY_TTL_MS,
    });
    if (!env.isProd) {
      previewRecoveryToken = rawToken;
    }
  }

  return {
    message:
      'If an eligible account matches that identifier, recovery instructions have been dispatched.',
    ...(previewRecoveryToken ? { previewRecoveryToken } : {}),
  };
}

export async function confirmRecovery(rawToken: string): Promise<{
  token: string;
  user: UserAccount;
}> {
  const repo = getRepository();
  const tokenHash = hashSecretCode('recovery', rawToken.trim());
  const challenge = await repo.consumeRecoveryChallenge(tokenHash);
  if (!challenge || challenge.expiresAt < Date.now()) {
    throw Errors.unauthorized('Invalid or expired recovery token.');
  }

  const user = await repo.findUserByContact(challenge.identifier);
  if (!user) {
    throw Errors.unauthorized('Invalid or expired recovery token.');
  }

  await recordAudit({
    actor: user.pseudonym,
    role: user.role,
    action: 'Account recovered via verified recovery token',
    target: `Account ${user.id}`,
  });

  const token = issueToken({
    sub: user.id,
    pseudonym: user.pseudonym,
    role: user.role,
    staffMfa: false,
  });

  return { token, user };
}

export async function revokeSessionToken(jti?: string, expSec?: number): Promise<void> {
  if (!jti) return;
  const expiresAtMs = expSec ? expSec * 1000 : Date.now() + 12 * 60 * 60 * 1000;
  await getRepository().revokeToken(jti, expiresAtMs);
}
