import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { initRepository, getRepository } from '../../src/repositories/index.js';

const app = createApp();

describe('Auth, Users, Public & Consent APIs', () => {
  beforeAll(async () => {
    await initRepository();
  });

  beforeEach(async () => {
    await getRepository().resetForTest?.();
  });

  it('serves health, active helplines, and public config', async () => {
    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body.data.status).toBe('ok');

    const helplines = await request(app).get('/api/v1/public/helplines');
    expect(helplines.status).toBe(200);
    expect(helplines.body.data.length).toBeGreaterThanOrEqual(3);

    const cfg = await request(app).get('/api/v1/public/config');
    expect(cfg.status).toBe(200);
    expect(cfg.body.data.supportedLanguages.length).toBeGreaterThan(0);
  });

  it('requires 18+ consent and locks out after 5 invalid OTP attempts', async () => {
    await request(app).post('/api/v1/auth/otp/send').send({ identifier: 'newuser@safecircle.org' }).expect(200);

    const noConsent = await request(app).post('/api/v1/auth/otp/verify').send({
      identifier: 'newuser@safecircle.org',
      otp: '482910',
      ageConsentAccepted: false,
    });
    expect(noConsent.status).toBe(400);
    expect(noConsent.body.code).toBe('VALIDATION_ERROR');

    for (let i = 0; i < 4; i++) {
      const bad = await request(app).post('/api/v1/auth/otp/verify').send({
        identifier: 'newuser@safecircle.org',
        otp: '000000',
        ageConsentAccepted: true,
      });
      expect(bad.status).toBe(401);
    }

    const locked = await request(app).post('/api/v1/auth/otp/verify').send({
      identifier: 'newuser@safecircle.org',
      otp: '000000',
      ageConsentAccepted: true,
    });
    expect(locked.status).toBe(429);
    expect(locked.body.code).toBe('RATE_LIMITED');
  });

  it('authenticates member, updates preferences, regenerates pseudonym, and enforces Lawful Retention Hold', async () => {
    const verify = await request(app).post('/api/v1/auth/otp/verify').send({
      identifier: 'member@safecircle.org',
      otp: '482910',
      ageConsentAccepted: true,
      role: 'talker',
    });
    expect(verify.status).toBe(200);
    const token = verify.body.data.token as string;
    expect(verify.body.data.user.pseudonym).toBe('QuietCedar-42');

    // Empty languages rejected
    await request(app)
      .patch('/api/v1/users/me/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ preferredLanguages: [], matchAlertsEnabled: true })
      .expect(400);

    const prefs = await request(app)
      .patch('/api/v1/users/me/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ preferredLanguages: ['English'], matchAlertsEnabled: false })
      .expect(200);
    expect(prefs.body.data.preferredLanguages).toEqual(['English']);

    // Deletion triggers Lawful Retention Hold because SC-4082 involves QuietCedar-42
    const delReq = await request(app)
      .post('/api/v1/users/me/privacy-requests')
      .set('Authorization', `Bearer ${token}`)
      .send({ type: 'Deletion' })
      .expect(201);
    expect(delReq.body.data.status).toBe('Lawful Retention Hold');

    // Export request queues normally
    const expReq = await request(app)
      .post('/api/v1/users/me/privacy-requests')
      .set('Authorization', `Bearer ${token}`)
      .send({ type: 'Export' })
      .expect(201);
    expect(expReq.body.data.status).toBe('Queued');

    // Regenerate pseudonym
    const regen = await request(app)
      .post('/api/v1/users/me/pseudonym/regenerate')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(regen.body.data.pseudonym).not.toBe('QuietCedar-42');
  });

  it('authenticates staff MFA and returns generic recovery response', async () => {
    await request(app)
      .post('/api/v1/auth/staff/mfa')
      .send({ role: 'trust-safety-admin', mfaCode: '999999' })
      .expect(401);

    const ok = await request(app)
      .post('/api/v1/auth/staff/mfa')
      .send({ role: 'trust-safety-admin', mfaCode: '739201' })
      .expect(200);
    expect(ok.body.data.user.role).toBe('trust-safety-admin');
    expect(ok.body.data.token).toBeTruthy();

    const rec = await request(app)
      .post('/api/v1/auth/recovery')
      .send({ identifier: 'unknown@example.com' })
      .expect(200);
    expect(rec.body.data.message).toContain('If an eligible account');
  });
});
